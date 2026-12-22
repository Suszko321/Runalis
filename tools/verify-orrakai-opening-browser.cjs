const assert = require('node:assert/strict');
const {readFile} = require('node:fs/promises');
const {resolve, extname, sep} = require('node:path');
const {chromium} = require(process.env.RUNALIS_NODE_MODULES + '/playwright');

const origin = 'http://orrakai-opening.test/';
const root = process.cwd();
const mercy = 'mercy_in_orrakai';
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};

async function setup(page, errors) {
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => Object.defineProperty(navigator,'standalone',{value:true}));
  await page.route(origin+'**',async route => {
    const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
    const file = resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
    if (!file.startsWith(root+sep)) return route.fulfill({status:403});
    let body;
    try { body = await readFile(file); } catch { return route.fulfill({status:404}); }
    if (pathname==='/src/main.js') body = Buffer.concat([body,Buffer.from('\nwindow.openingGame=()=>currentGame;')]);
    return route.fulfill({contentType:mime[extname(file)]||'application/octet-stream',body});
  });
  await page.goto(origin,{waitUntil:'domcontentloaded'});
  await page.evaluate(async () => {
    const {writeProfiles} = await import('/src/gameSave.js');
    const {createPlayer,chooseClass} = await import('/src/player.js');
    const {startQuest} = await import('/src/dialogueSystem.js');
    const {createMaraHouseWorld} = await import('/src/act1OpeningSystem.js');
    const {createCapitalHubWorld} = await import('/src/hubSystem.js');
    const profiles = {};
    for (const id of ['earlyMael','opening']) {
      const player = createPlayer(id);
      chooseClass(player,'oathkeeper');
      player.characterCreationComplete = true;
      player.story.flags.opening = {introPlayed:true};
      player.dialogueSettings = {...player.dialogueSettings,instantText:true};
      startQuest(player,'mercy_in_orrakai');
      const world = id==='opening' ? createMaraHouseWorld() : createCapitalHubWorld();
      Object.assign(player,world.spawn,{currentZone:world.name,orrakaiLayoutRevision:world.orrakaiRevision});
      profiles[id] = {id,name:id,updated:1,state:{version:18,player,worldMode:world.mode,worldName:world.name}};
    }
    writeProfiles(profiles);
  });
}

async function load(page,id,mode) {
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator(`[data-load="${id}"]`).click();
  await page.waitForFunction(mode => openingGame()?.started && openingGame().world.mode===mode,mode);
}

async function talk(page,npcId) {
  return page.evaluate(async npcId => {
    const {talk} = await import('/src/gameInteraction.js');
    const game = openingGame();
    const npc = game.world.objects.find(object => object.npcId===npcId);
    if (!npc) throw Error('Missing NPC '+npcId);
    Object.assign(game.player,{x:npc.x,y:npc.y+23,moveTarget:null});
    talk(game,npc);
    return game.dialogue.fullText;
  },npcId);
}

async function choices(page,ids) {
  return page.evaluate(async ids => {
    const game = openingGame();
    const {chooseDialogueOption,updateDialogue,updateDialogueInput} = await import('/src/dialogueSystem.js');
    const seen = {};
    for (let steps=0;game.dialogue.active&&steps<120;steps++) {
      const dialogue = game.dialogue;
      updateDialogue(dialogue,10);
      const index = dialogue.options.findIndex(option => option.id===(ids[0]||'leave')&&!option.disabled);
      if (index>=0) {
        if (ids.length) seen[ids.shift()] = index;
        if (!chooseDialogueOption(dialogue,dialogue.actor||game.player,game.world,index)) throw Error('Choice rejected');
      } else if (dialogue.options.length && ids.length) {
        throw Error(`Missing choice ${ids[0]} in ${dialogue.currentNodeId}`);
      } else {
        updateDialogueInput(dialogue,{confirmPressed:true,confirmHeld:false},dialogue.actor||game.player,game.world);
      }
    }
    if (ids.length || game.dialogue.active) throw Error('Dialogue stuck: '+game.dialogue.currentNodeId);
    return seen;
  },ids);
}

async function stage(page,stageId) {
  await page.waitForFunction(([id,stage]) => openingGame().player.quests.active[id]?.currentStageId===stage,[mercy,stageId]);
}

async function objectiveProgress(page) {
  return page.evaluate(id => openingGame().player.quests.active[id].objectives.map(objective => objective.current),mercy);
}

async function useObject(page,id) {
  await page.evaluate(async id => {
    const {interact,nearestObject} = await import('/src/gameInteraction.js');
    const game = openingGame();
    const object = game.world.objects.find(object => object.id===id);
    if (!object) throw Error('Missing object '+id);
    Object.assign(game.player,{x:object.x,y:object.y,moveTarget:null});
    if (nearestObject(game)?.id!==id) throw Error('Cannot reach '+id+' / '+nearestObject(game)?.id);
    interact(game);
  },id);
}

async function crossShop(page) {
  const startingX = await page.evaluate(() => openingGame().player.x);
  await page.keyboard.down('a');
  try { await page.waitForFunction(x => openingGame().player.x < x-174,startingX,{timeout:4500}); }
  finally { await page.keyboard.up('a'); }
  await page.keyboard.down('s');
  try { await page.waitForFunction(() => openingGame().player.y > 43*32,{},{timeout:4500}); }
  finally { await page.keyboard.up('s'); }
}

async function walkRoad(page, points) {
  await page.evaluate(async points => {
    const {moveActorWithCollision} = await import('/src/world.js');
    const game = openingGame();
    for (const [tileX,tileY] of points) {
      const x = tileX*32, y = tileY*32;
      moveActorWithCollision(game.player,game.world,x-game.player.x,y-game.player.y);
      if (Math.hypot(x-game.player.x,y-game.player.y)>8) throw Error(`Road blocked at ${tileX}, ${tileY} from ${game.player.x/32}, ${game.player.y/32}`);
    }
    game.world.continentRuntime.activate([game.player],game.player,true);
    game.camera.x = game.player.x-game.canvas.width/2;
    game.camera.y = game.player.y-game.canvas.height/2;
  },points);
}

async function seeForkLabels(page, labels) {
  const visible = await page.evaluate(async labels => {
    const seen = new Set();
    const prototype = CanvasRenderingContext2D.prototype;
    const fillText = prototype.fillText;
    prototype.fillText = function(text,x,y,...rest) {
      if (this.canvas.id==='game'&&x>0&&x<this.canvas.width&&y>0&&y<this.canvas.height&&labels.includes(text)) seen.add(text);
      return fillText.call(this,text,x,y,...rest);
    };
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    prototype.fillText = fillText;
    return [...seen].sort();
  },labels);
  assert.deepEqual(visible,labels.sort());
}

(async () => {
  const browser = await chromium.launch({channel:'msedge',headless:true});
  const errors = [];
  try {
    const page = await browser.newPage({viewport:{width:1280,height:720}});
    await setup(page,errors);
    await load(page,'earlyMael','capital');
    assert.match(await talk(page,'wardenMael'),/Mara is waiting upstairs/);
    await choices(page,[]);
    await stage(page,'speakWithMara');
    assert.equal(await page.locator('#trackedQuestHud b').textContent(),'Speak with Mara upstairs');

    await load(page,'opening','maraHouse');
    await page.waitForFunction(() => openingGame().dialogue.npcId==='maraVell');
    await choices(page,['where','caravan','who','next']);
    await stage(page,'findWardenMael');
    await useObject(page,'maraHouseDoor');
    await page.waitForFunction(() => openingGame().world.mode==='capital');
    await crossShop(page);
    await talk(page,'wardenMael');
    const briefing = await choices(page,['mara','continue','grateful','unknown','searching','noCoin','acceptAid']);
    assert.equal(briefing.continue,0);
    await stage(page,'aidPlagueTents');
    await page.waitForFunction(async id => {
      const {readProfiles} = await import('/src/gameSave.js');
      return readProfiles().opening?.state?.player?.quests.active[id]?.currentStageId==='aidPlagueTents';
    },mercy);
    await page.evaluate(() => removeEventListener('beforeunload',openingGame().beforeUnload));
    await load(page,'opening','capital');
    await stage(page,'aidPlagueTents');
    await choices(page,[]);
    assert.deepEqual(await objectiveProgress(page),[0,0,0]);
    assert.ok(await page.evaluate(() => openingGame().player.story.flags.caravan_cargo_unknown));

    await talk(page,'orrakaiLowerGateGuard'); await choices(page,['record']);
    assert.deepEqual(await objectiveProgress(page),[0,0,1]);
    await page.waitForFunction(() => document.querySelector('.orrakai-opening-lead')?.textContent.includes('Missing hunter'));
    assert.match(await page.locator('#trackedQuestHud .done').textContent(),/South Road Guard/);
    await talk(page,'orrakaiSickVillager'); await choices(page,['deliver']);
    await talk(page,'orrakaiWellStoresAttendant'); await choices(page,['collect']);
    await page.evaluate(() => { if (!openingGame().save(false)) throw Error('Partial save failed'); });
    await load(page,'opening','capital');
    await stage(page,'aidPlagueTents');
    assert.deepEqual(await objectiveProgress(page),[1,0,1]);
    assert.ok(await page.evaluate(() => openingGame().player.story.flags.mercy.cleanWaterHeld));
    for (const choice of ['sick','refugees']) {
      await talk(page,'orrakaiWaterDistribution'); await choices(page,[choice]);
      await stage(page,'reportToWardenMael');
      assert.equal(await page.locator('#trackedQuestHud b').textContent(),'Return to Mael');
      await talk(page,'wardenMael');
      assert.equal((await choices(page,['finish'])).finish,0);
      await stage(page,'speakWithCaelen');
      assert.equal(await page.locator('#trackedQuestHud b').textContent(),'Speak with Cardinal Callworth');
      const payoff = await talk(page,'orrakaiRefugeeParent');
      assert.equal(payoff.includes('brought us the spare flask'),choice==='refugees');
      await choices(page,[]);
      if (choice==='sick') {
        await page.evaluate(() => removeEventListener('beforeunload',openingGame().beforeUnload));
        await load(page,'opening','capital');
      }
    }
    await talk(page,'lightwardenCaelen'); await choices(page,['mael','control','accept']);
    await stage(page,'investigateOldWell');
    await useObject(page,'orrakaiSouthGate');
    await page.waitForFunction(() => openingGame().world.mode==='overworld');
    assert.match(await talk(page,'orrakaiRoadScout'),/glowing Nav Stone.*broken wagon/);
    await choices(page,[]);
    await walkRoad(page,[[14.5,13.5],[20,20],[26.5,28.5],[31,32]]);
    await seeForkLabels(page,['↓ Old Well · Lower Road']);
    // The eastern warning is now an authored watchfire, not a second sign.
    assert.ok(await page.evaluate(()=>{
      const {world,camera,canvas}=openingGame();
      const fire=world.objects.find(o=>o.id==='act1TowerRoadWatchfire'&&o.propType==='campfire');
      return fire&&fire.x>camera.x&&fire.x<camera.x+canvas.width&&fire.y>camera.y&&fire.y<camera.y+canvas.height;
    }),'The watchfire is in view at the lower road fork');
    if (process.env.RUNALIS_FORK_SCREENSHOT) await page.screenshot({path:process.env.RUNALIS_FORK_SCREENSHOT});
    await walkRoad(page,[[32,34],[32,42],[37,52]]);
    await seeForkLabels(page,['↘ Old Well','Patrols →']);
    await walkRoad(page,[[42,55],[44,57],[49,63],[52,66]]);
    assert.ok(await page.evaluate(() => openingGame().world.enemies.some(enemy => enemy.id==='oldWellLastDawnFighter' && enemy.hp>0)));
    assert.deepEqual(errors,[]);
    const mobile = await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
    await setup(mobile,errors);
    await load(mobile,'earlyMael','capital');
    const mobileHud = mobile.locator('#trackedQuestHud.orrakai-opening-objective');
    await mobileHud.waitFor({state:'visible'});
    assert.ok(await mobileHud.evaluate(hud => {
      const frame = document.querySelector('#unitFramesHud .player-unit-frame');
      const details = hud.getBoundingClientRect(), stats = frame.getBoundingClientRect();
      return Math.abs(details.left-stats.left)<2&&details.top>=stats.bottom&&details.bottom<innerHeight;
    }));
    assert.deepEqual(errors,[]);
    console.log('PASS opening redirect, keyboard shop crossing, briefing autosave, partial reload, tracked errands, both flask outcomes, Callworth handoff, visible fork signs, Old Well route and mobile-landscape tracker');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
