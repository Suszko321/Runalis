const {chromium} = require(process.env.RUNALIS_NODE_MODULES + '/playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({channel:'msedge', headless:true});
  const page = await browser.newPage({viewport:{width:1280,height:800}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.route('**/src/main.js*', route => route.fulfill({
      contentType:'text/javascript',
      body:fs.readFileSync('src/main.js','utf8') + '\nwindow.openingGame=()=>currentGame;'
    }));
    await page.goto(process.env.RUNALIS_URL || 'http://127.0.0.1:8774');
    await page.locator('#newGameBtn').click();
    await page.locator('[data-creator-class="oathkeeper"]').click();
    await page.locator('[data-creator-proceed]').click();
    await page.locator('[data-creator-start]').click();
    for(const scene of ['journey','ambush'])await page.locator(`#caravanCinematic[data-scene="${scene}"] [data-caravan-continue]`).click();
    await page.locator('#caravanCinematic').waitFor({state:'detached'});
    await page.waitForSelector('#trackedQuestHud.caravan-objective');
    assert.equal(await page.evaluate(()=>openingGame().player.loadout.abilitySlots[0]),null);
    const startX = await page.evaluate(()=>openingGame().player.x);
    await page.keyboard.down('d');
    await page.waitForFunction(x=>openingGame().player.x > x+10,startX);
    await page.keyboard.up('d');
    await page.keyboard.press('q');
    assert.equal(await page.evaluate(()=>openingGame().world.opening.stage),'weapon');
    for(let i=0;i<25 && await page.evaluate(()=>openingGame().world.opening.stage==='weapon');i++){
      await page.keyboard.press('Space',{delay:120});
      await page.waitForTimeout(220);
    }
    await page.waitForFunction(()=>openingGame().world.opening.stage==='signature',null,{timeout:8000});
    assert.deepEqual(await page.evaluate(()=>{
      const p=openingGame().player;
      return [p.combatLevel,p.loadout.abilitySlots[0],p.story.flags.opening.caravanStage];
    }),[2,'oathkeeperDivineLeap','signature']);
    await page.locator('.level-glow').waitFor();
    assert.match(await page.locator('#unitFramesHud').innerText(),/Learned Divine Leap/);
    assert(await page.evaluate(async()=>{
      const {getAvailableSkillTreePoints}=await import('/src/skillTreeSystem.js');
      return getAvailableSkillTreePoints(openingGame().player)>0;
    }));
    await page.locator('[data-ability-id="oathkeeperDivineLeap"].new-hotbar-skill').waitFor();
    await page.evaluate(()=>openingGame().save(false));
    await page.reload();
    await page.locator('#continueGameBtn').click();
    await page.waitForFunction(()=>window.openingGame?.()?.world.opening?.stage==='signature');
    assert.equal(await page.evaluate(()=>openingGame().player.combatLevel),2);
    assert.equal(await page.evaluate(()=>openingGame().world.enemies.some(e=>e.caravanStage==='weapon')),false);
    // Wait until the target approaches, then release the learned move through its real input.
    await page.waitForFunction(()=>{const g=openingGame(),e=g.world.enemies.find(e=>e.caravanStage==='signature');return e && Math.hypot(e.x-g.player.x,e.y-g.player.y)<115;});
    await page.keyboard.press('q',{delay:250});
    await page.waitForFunction(()=>openingGame().player.abilityMastery.oathkeeperDivineLeap?.lifetimeSuccessfulUses>0);
    for(let i=0;i<35 && await page.evaluate(()=>openingGame().world.opening.stage==='signature');i++){
      await page.keyboard.press('Space',{delay:100});await page.waitForTimeout(200);
    }
    await page.waitForFunction(()=>openingGame().world.opening.stage==='crossing');
    async function walk(key,condition) {
      await page.keyboard.down(key);
      try { await page.waitForFunction(condition,null,{timeout:10000}); }
      finally { await page.keyboard.up(key); }
    }
    await walk('s',()=>openingGame().player.y>=18*32);
    await walk('d',()=>openingGame().player.story.flags.opening.caravanPilgrimsSafe);
    await walk('w',()=>openingGame().player.y<=12.7*32);
    await walk('d',()=>openingGame().world.opening.stage==='shieldLine');
    // Resolve the two larger battles through the normal death/reward loop. The
    // checkpoint and finale tests do not depend on bot aim or character balance.
    await page.evaluate(()=>{for(const e of openingGame().world.enemies)e.hp=0;});
    await page.waitForFunction(()=>openingGame().world.opening.stage==='reliquary');
    await walk('s',()=>openingGame().player.y>=14.5*32);
    await walk('d',()=>openingGame().world.opening.stage==='sealGuard');
    await page.evaluate(()=>{openingGame().world.enemies.find(e=>e.id==='caravanCantor').hp=0;});
    await page.waitForFunction(()=>openingGame().world.enemies.some(e=>e.id==='caravanCaptain' && e.hp>0));
    await page.evaluate(()=>{for(const e of openingGame().world.enemies)e.hp=0;});
    await page.waitForFunction(()=>openingGame().world.opening.stage==='breach');
    await page.waitForFunction(()=>openingGame().world.opening.stage==='apparition');
    await page.locator('#trackedQuestHud').filter({hasText:'Echo of Seraphel'}).waitFor();
    await page.evaluate(()=>{const g=openingGame();g.world.enemies.find(e=>e.caravanEcho).hp=1;});
    await page.waitForFunction(()=>openingGame().world.opening.stage==='lastToll');
    await page.locator('#caravanCinematic[data-scene="defeat"] [data-caravan-continue]').click();
    await page.waitForFunction(()=>openingGame().world.mode==='maraHouse' && openingGame().dialogue.active);
    assert.equal(await page.evaluate(()=>openingGame().player.story.flags.opening.caravanFellAt),'lastToll');
    assert(!await page.locator('#deathScreenOverlay.active').count());
    assert(await page.evaluate(()=>openingGame().player.quests.active.mercy_in_orrakai));
    await page.evaluate(async()=>{
      const g=openingGame(),{closeDialogue}=await import('/src/dialogueSystem.js');
      closeDialogue(g.dialogue,{immediate:true});g.player.story.flags.opening.maraConversationComplete=true;
    });
    await page.keyboard.press('Tab');
    await page.locator('[data-tab="skills"]').click();
    await page.locator('[data-skill-tree-select="blade"]').click();
    await page.locator('.guide-tree .available[data-select-skill-tree-node="blade_root"]').click();
    await page.locator('[data-skill-tree-node="blade_root"]').click();
    assert(await page.evaluate(()=>openingGame().player.skillGuide.purchased));
    // Supply just the points and mastery needed to exercise the later tutorial steps.
    await page.evaluate(()=>{openingGame().player.skillTree.bloodlineBonusPoints=3;openingGame().renderOwnedUI();});
    await page.locator('[data-select-skill-tree-node="blade_oathguard"]').click();
    await page.locator('[data-skill-tree-node="blade_oathguard"]').click();
    await page.locator('[data-place-tree-skill="oathkeeperBastionBash"]').click();
    await page.locator('.guide-hotbar [data-assign-selected-slot="2"]').click();
    assert.equal(await page.evaluate(()=>openingGame().player.loadout.abilitySlots[2]),'oathkeeperBastionBash');
    await page.evaluate(async()=>{
      const g=openingGame(),{getAbilityMastery}=await import('/src/abilityMasterySystem.js');
      getAbilityMastery(g.player,'oathkeeperBastionBash',true).level=5;g.renderOwnedUI();
    });
    await page.locator('[data-select-ability-id="oathkeeperBastionBash"]').click();
    await page.locator('.guide-morph [data-ability-morph="holyknight"]:enabled').click();
    assert.deepEqual(await page.evaluate(()=>openingGame().player.skillGuide),{purchased:true,assigned:true,morphed:true});
    assert.equal(await page.locator('.guide-morph').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS New Game, class creator, weapon kill, first level and point, glowing signature slot, live cast, pilgrim rescue, both rallies, Seraphel’s last toll, Mara recovery, guided purchase, assignment and morph.');
  } catch(error) {
    console.error(errors,await page.evaluate(()=>{const g=window.openingGame?.();return g && {mode:g.world.mode,stage:g.world.opening,player:[g.player.classId,g.player.hp,g.player.x,g.player.y,g.player.dirX,g.player.dirY,g.player.loadout,g.player.knownAbilities],enemies:g.world.enemies.map(e=>[e.id,e.x,e.y,e.hp]),log:g.logLines?.slice(0,8)};}));
    throw error;
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
