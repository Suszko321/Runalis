const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(path.resolve(process.env.RUNALIS_NODE_MODULES || 'node_modules', 'playwright'));
const launch = require('./browser-game-smoke.cjs');
const base = process.env.RUNALIS_URL || 'http://127.0.0.1:8791';
const preview = process.env.RUNALIS_BELLWADE_BOSS_PREVIEW;

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1360, height: 800 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/src/main.js*', r => r.fulfill({ contentType: 'text/javascript',
      body: fs.readFileSync(path.join(__dirname, '../src/main.js'), 'utf8') + '\nwindow.bossArtGame=()=>currentGame;' }));
    await launch(page, base);
    await page.waitForFunction(() => window.bossArtGame()?.started);
    const result = await page.evaluate(async () => {
      const { createDungeonWorld } = await import('/src/dungeonSystem.js');
      const { makeEnemy } = await import('/src/overworldUtils.js');
      const { BELLWADE_ROOM } = await import('/src/bellwadeQuestData.js');
      const { updateBellwadeCombat } = await import('/src/bellwadeCombat.js');
      const { handleBellwadeInteraction, recordBellwadeBossDefeat, resolveBellwadeChoice, updateBellwade }
        = await import('/src/bellwadeQuest.js');
      const { bellwadeDialogue } = await import('/src/bellwadeDialogue.js');
      const { drawBloomActor, drawLysaActor, sampleBloomFrame } = await import('/src/bellwadeBossSprites.js');
      const { bellwadeReducedMotion } = await import('/src/bellwadeBossEffects.js');
      const { asset } = await import('/src/spriteArt.js');
      const { draw } = await import('/src/render.js');
      const { prepareWorldArt } = await import('/src/worldArtLoading.js');
      const { createPlayer,chooseClass } = await import('/src/player.js');
      const { updateCombat,useAbility } = await import('/src/combat.js');
      const { getAbilityMastery } = await import('/src/abilityMasterySystem.js');
      const { unlockActiveAbility,assignAbilityToSlot } = await import('/src/abilityLoadoutSystem.js');
      const game = window.bossArtGame();
      const player = game.player;
      game.paused = true;
      const frames = {};
      const hits = {};
      const { createWorld } = await import('/src/world.js');
      const surface = game.world = createWorld();
      Object.assign(player, { x: 229.1*32, y: 95*32, poiArrival: null });
      surface.continentRuntime.refresh(game);
      const townLysa = surface.objects.find(o => o.id === 'bellwade-resident-lysa');
      assertInPage(townLysa?.shirt === '#ba8a63' && !townLysa.factionId && !townLysa.equipment?.weapon);
      const townCamera = { x: townLysa.x - game.canvas.width / 2, y: townLysa.y - game.canvas.height / 2 };
      await prepareWorldArt(() => draw(game.ctx, surface, player, townCamera));
      frames['lysa-town'] = game.canvas.toDataURL('image/png');
      const createRoom = (roomId, round) => {
        const world = game.world = createDungeonWorld({ dungeonId: 'bellwadeOldMill' });
        const room = BELLWADE_ROOM[roomId];
        world.dungeonState.bellwadeBattle = roomId;
        for (const object of world.objects) {
          if (object.bellwadeNpc === 'tavin' || object.bellwadeNpc === 'collectorLysa') object.depleted = true;
        }
        world.bossArena = { phase: 'active', x: room.x * 32, y: room.y * 32, w: room.w * 32, h: room.h * 32 };
        const boss = makeEnemy(roomId === 'sluice' ? 'brute' : 'cultist', 'bellwade-art-fixture',
          roomId === 'sluice' ? 'The Drowned Bloom' : 'Lysa Venn, the Dawn’s Tithe', room.cx, room.cy, {
            hp: 720, maxHp: 720, damage: 20, isBoss: true, bellwadeBoss: roomId,
            bellwadeRound: round, bellwadeStationIndex: 0
          });
        world.enemies = [boss];
        Object.assign(player, { x: boss.x + 112, y: boss.y, hp: player.maxHp, poiArrival: null, invulnerableUntil: 0,
          floatingTexts: [] });
        const camera = { x: boss.x + 65 - game.canvas.width / 2, y: boss.y - 35 - game.canvas.height / 2 };
        const render = () => draw(game.ctx, world, player, camera);
        const capture = async name => {
          await prepareWorldArt(render);
          render();
          frames[name] = game.canvas.toDataURL('image/png');
        };
        const tick = dt => updateBellwadeCombat(boss, world, player, dt, performance.now() / 1000, game);
        return { boss, world, tick, capture };
      };
      for (const missed of [false, true]) {
        const scene = createRoom('sluice', 0);
        scene.tick(.64);
        if (!missed) await scene.capture('root-warning');
        if (missed) player.y += 85;
        const before = player.hp;
        scene.tick(.31);
        hits[missed ? 'miss' : 'hit'] = before - player.hp;
        for (const fx of scene.world.effects) fx.age = .08;
        await scene.capture(missed ? 'root-miss' : 'root-hit');
        if (!missed) {
          scene.tick(.47);
          scene.world.effects = [];
          await scene.capture('root-recovery');
          scene.boss.hp = 0;
          recordBellwadeBossDefeat(scene.world, player, scene.boss);
          const ending=scene.world.effects.find(fx=>fx.outcome==='collapse');
          assertInPage(ending && !scene.world.bossArena);
          ending.age = .52;
          await scene.capture('tavin-defeat');
        }
      }
      const surge = createRoom('sluice', 1);
      surge.tick(.85);
      await surge.capture('surge-warning');
      surge.tick(.53);
      for (const fx of surge.world.effects) fx.age = .09;
      await surge.capture('surge-release');
      const names = createRoom('sluice', 2);
      for (let i = 0; i < 30; i++) names.tick(.04);
      assertInPage(names.boss.bellwadeAttack.shapes.length===0 && sampleBloomFrame(names.boss,1)===6);
      await names.capture('finish-the-names');
      const channel = createRoom('collector', 0);
      channel.tick(.72);
      await channel.capture('tithe-warning');
      channel.tick(.42);
      for (const fx of channel.world.effects) fx.age = .09;
      await channel.capture('tithe-release');
      for (const use of ['drain', 'interrupt', 'fire']) {
        const scene = createRoom('collector', 1);
        const vessel = scene.world.objects.find(o => o.bellwadeStation === 0);
        if (use !== 'drain') {
          scene.tick(.95);
          if (use === 'interrupt') await scene.capture('vessel-warning');
        }
        if (use === 'fire') {
          scene.tick(.5);
          assertInPage(vessel.activated&&scene.world.effects.some(fx=>fx.move==='vessel'));
          assertInPage(!scene.world.effects.some(fx=>fx.kind==='bellwadeVesselDrain'));
        }
        else {
          Object.assign(player, { x: vessel.x + 23, y: vessel.y + 7 });
          handleBellwadeInteraction(game, vessel);
          assertInPage(vessel.activated);
          const drain=scene.world.effects.find(fx=>fx.kind==='bellwadeVesselDrain');
          assertInPage(drain&&Number.isFinite(drain.sourceX)===(use==='interrupt'));
          assertInPage(!scene.world.effects.some(fx=>fx.move==='vessel'));
        }
        for (const fx of scene.world.effects) fx.age = .1;
        await scene.capture('vessel-' + use);
        if (use === 'interrupt') {
          scene.tick(.5);
          assertInPage(scene.boss.bellwadeAttack.vesselInterrupted);
        } else if(use==='fire'){
          scene.boss.hp=0;
          (player.story.flags.bellwade??={}).hatchOpen=true;
          recordBellwadeBossDefeat(scene.world,player,scene.boss);
          updateBellwade(game);
          const blackout=scene.world.effects.find(fx=>fx.outcome==='blackout');
          assertInPage(blackout&&scene.world.objects.filter(o=>o.bellwadeArt==='vessel').every(o=>o.depleted));
          blackout.age=.35;
          await scene.capture('lysa-defeat');
        }
      }

      const mercy = createRoom('sluice', 0);
      const tavin = mercy.world.objects.find(o=>o.bellwadeNpc==='tavin');
      Object.assign(mercy.world.dungeonState,{bellwadeBattle:null});
      mercy.world.bossArena=null;
      mercy.world.enemies=[];
      player.story.flags.bellwade={wardPlan:true};
      tavin.depleted=false;
      const optionText = actor => JSON.stringify(bellwadeDialogue(tavin,actor,mercy.world));
      assertInPage(!optionText({...player,classId:'gravecaller'}).includes('offerCare'));
      assertInPage(optionText(player).includes('offerCare'));
      Object.assign(player,{x:tavin.x+37,y:tavin.y+20});
      resolveBellwadeChoice('confirmMercy',player,mercy.world,tavin.npcId);
      updateBellwade(game);
      assertInPage(player.story.flags.bellwade.tavin==='spared'&&tavin.depleted&&!mercy.world.enemies.length);
      const release=mercy.world.effects.find(fx=>fx.outcome==='mercy');
      assertInPage(release);
      release.age=.41;
      await mercy.capture('tavin-mercy-hand');
      release.age=.76;
      await mercy.capture('tavin-mercy-roots');

      const artCanvas=document.createElement('canvas');
      artCanvas.width=artCanvas.height=160;
      const art=artCanvas.getContext('2d',{willReadFrequently:true});
      const verifyAtlas = (name,width,height,cols,rows,pivot) => {
        const a=asset(name);
        assertInPage(a.ready&&a.image.width===width*cols&&a.image.height===height*rows);
        const cell=document.createElement('canvas');cell.width=width;cell.height=height;
        const ctx=cell.getContext('2d',{willReadFrequently:true});
        const drawn=new Set();
        for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
          ctx.clearRect(0,0,width,height);
          ctx.drawImage(a.image,col*width,row*height,width,height,0,0,width,height);
          const data=ctx.getImageData(0,0,width,height).data;
          let bottom=-1;
          for(let i=3;i<data.length;i+=4){
            assertInPage(data[i]===0||data[i]===255);
            if(!data[i])continue;
            const x=((i-3)/4)%width,y=Math.floor((i-3)/4/width);
            assertInPage(x>0&&x<width-1&&y>0&&y<height-1);
            bottom=Math.max(bottom,y);
          }
          assertInPage(bottom>=0&&(!pivot||bottom>=pivot-3&&bottom<=pivot));
          drawn.add(cell.toDataURL());
        }
        return drawn.size===cols*rows;
      };
      assertInPage(verifyAtlas('bellwade-drowned-bloom',112,100,5,2,92));
      assertInPage(verifyAtlas('bellwade-ritual-kit',24,24,3,1));
      assertInPage(verifyAtlas('bellwade-impact-debris',16,16,4,1));
      function drawFacing(callback) {
        art.clearRect(0,0,160,160);
        callback();
        return artCanvas.toDataURL();
      }
      const bloom=(dirX, stride)=>drawFacing(()=>drawBloomActor(art,{dirX,bellwadeMoving:true,bellwadeStride:stride},80,106,80,2));
      assertInPage(new Set([bloom(-1,0),bloom(1,0),bloom(1,14)]).size===3);
      for(const elapsed of [.5,1.23]){
        const views=[[1,0],[-1,0],[0,-1],[0,1]].map(([dirX,dirY])=>drawFacing(()=>drawLysaActor(art,
          {x:80,y:106,dirX,dirY,bellwadeAttack:{key:'channel',tell:1.12,recover:.72,elapsed}}, {x:0,y:0},2)));
        assertInPage(new Set(views).size===4);
      }
      const crowded=createRoom('sluice',0);
      const member=createPlayer('Fae partner');
      chooseClass(member,'thornbinder',undefined,{startingSubclass:'fae'});
      Object.assign(member,{active:true,joined:true,slot:2,playerNumber:2,spiritAwakened:true,
        x:crowded.boss.x+47,y:crowded.boss.y+29});
      const summonId='thornbinderSummonThornlings', now=performance.now()/1000;
      unlockActiveAbility(member,summonId,{autoAssignEmpty:false});
      getAbilityMastery(member,summonId,true).level=20;
      assertInPage(assignAbilityToSlot(member,0,summonId).ok);
      const input={hasAim:true,combatAimX:1,combatAimY:0};
      updateCombat(member,crowded.world,input,0,now,()=>{});
      member.spirit=member.maxSpirit=1000;
      assertInPage(useAbility(0,member,crowded.world,()=>{},now,input)&&member.summons.length===3);
      player.coop.players=[member];
      member.summons.forEach((s,i)=>Object.assign(s,{x:member.x+i*26,y:member.y-30+i%2*38}));
      crowded.tick(.76);
      await prepareWorldArt(()=>game.drawSplitScreen([player,member]));
      assertInPage(game.currentSplitLayout.viewports.length===2);
      frames['root-split']=game.canvas.toDataURL('image/png');
      player.coop.players=[];
      window.reviewReducedBellwade=()=>{
        const scene=createRoom('sluice',0);
        let shakes=0;
        const original=game.shake;
        game.shake=()=>shakes++;
        scene.tick(1);
        game.shake=original;
        return {
          reduced:bellwadeReducedMotion(),
          shakes,
          posture:sampleBloomFrame({bellwadeMoving:true,bellwadeStride:14},2)
        };
      };
      function assertInPage(condition) { if (!condition) throw Error('Bellwade fixture state differs'); }
      return { frames, hits };
    });
    if (preview) {
      fs.mkdirSync(preview, { recursive: true });
      for (const [name, value] of Object.entries(result.frames)) {
        fs.writeFileSync(path.join(preview, name + '.png'), Buffer.from(value.split(',')[1], 'base64'));
      }
    }
    assert(result.hits.hit > 0);
    assert.equal(result.hits.miss, 0);
    assert.deepEqual(await page.evaluate(()=>window.reviewReducedBellwade()),{reduced:false,shakes:1,posture:3});
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.deepEqual(await page.evaluate(()=>window.reviewReducedBellwade()),{reduced:true,shakes:0,posture:0});
    assert.deepEqual(errors, []);
    console.log('PASS Bellwade atlas cells, endings, town continuity, Lysa facings, Root Wake hit/miss and crowded split-screen, vessel states and reduced motion');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
