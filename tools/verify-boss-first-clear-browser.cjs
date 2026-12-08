const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const launch=require('./browser-game-smoke.cjs');

(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:1080,height:650}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.pads=[];navigator.getGamepads=()=>pads;
      window.pad=(i,pressed=-1)=>{pads[i]={id:'Spoils test pad '+i,index:i,connected:true,mapping:'standard',
        axes:[0,0,0,0],buttons:Array.from({length:17},(_,j)=>({pressed:j===pressed,value:Number(j===pressed)}))};};
    });
    await page.route('**/src/main.js*',route=>route.fulfill({contentType:'text/javascript',
      body:fs.readFileSync('src/main.js','utf8')+'\nwindow.spoilsGame=()=>currentGame;'}));
    await launch(page,process.env.RUNALIS_URL||'http://127.0.0.1:18783');
    await page.waitForFunction(()=>spoilsGame()?.started&&!document.querySelector('#loadingScreen.active'));
    await page.evaluate(async()=>{
      const {createPlayer,chooseClass}=await import('/src/player.js');
      const {createSaveState,readProfiles,writeProfiles}=await import('/src/gameSave.js');
      const g=spoilsGame(),p=createPlayer('Spoils newcomer');
      chooseClass(p,'thornbinder');
      Object.assign(p,g.world.spawn,{profileId:'spoilsNewcomer',act1OpeningPending:false});
      p.story.flags.opening={introPlayed:true,maraConversationComplete:true};
      writeProfiles({...readProfiles(),spoilsNewcomer:{id:p.profileId,name:p.name,updated:1,state:createSaveState({...g,player:p})}});
      pad(0);pad(1,9);
    });
    const picker=page.locator('[data-coop-load]:not([disabled])').filter({hasText:'Spoils newcomer'});
    await picker.waitFor();
    await page.evaluate(()=>pad(1));await picker.click();
    await page.waitForFunction(()=>spoilsGame().player.coop.players.length===1);
    const fixture=await page.evaluate(async()=>{
      const {updateEnemies}=await import('/src/combat.js');
      const {recordEnemyCombatContribution}=await import('/src/combatProgression.js');
      const {flushBossRewardSaves}=await import('/src/bossRewardSystem.js');
      const g=spoilsGame(),p=g.player,b=p.coop.players[0],id='couch-first-clear';
      g.world.mode='travelRoute';g.world.safeZone=false;
      const boss={id,name:'Fixture Warden',kind:'gravebound',x:p.x+44,y:p.y+20,hp:0,maxHp:80,isBoss:true,xp:20};
      p.completedBossFirstKills={[id]:true};
      recordEnemyCombatContribution(boss,p,'blunt',40,{source:'weapon'});
      recordEnemyCombatContribution(boss,b,'warding',40,{source:'weapon'});
      g.world.enemies.push(boss);
      updateEnemies(.016,p,g.world,g.log,performance.now()/1000,g);
      flushBossRewardSaves(g);
      const chest=g.world.objects.find(o=>o.firstClearBossId===id);
      b.x=chest.x;b.y=chest.y;
      p.x=chest.x-8;p.y=chest.y;
      return [p.bossFirstClearRewards[id].state,b.bossFirstClearRewards[id].state];
    });
    assert.deepEqual(fixture,['claimed','pending']);
    await page.evaluate(()=>pad(0,0));await page.waitForTimeout(100);await page.evaluate(()=>pad(0));
    assert.equal(await page.evaluate(()=>spoilsGame().player.coop.players[0].bossFirstClearRewards['couch-first-clear'].state),'pending');
    await page.evaluate(()=>pad(1,0));
    await page.waitForFunction(()=>spoilsGame().player.coop.players[0].bossFirstClearRewards['couch-first-clear'].state==='claimed');
    await page.evaluate(()=>pad(1));
    const saved=await page.evaluate(async()=>{
      const {readProfiles}=await import('/src/gameSave.js');
      const guest=readProfiles().spoilsNewcomer.state.player,a=guest.bossFirstClearRewards['couch-first-clear'];
      return [a.state,guest.inventory.filter(item=>item.id===a.itemId&&item.gearRarity===a.gearRarity).length];
    });
    assert.deepEqual(saved,['claimed',1]);assert.deepEqual(errors,[]);
    console.log('PASS split-screen combat death, veteran denied, Player 2 opens the chest with A and persists one item');

    await page.evaluate(async()=>{
      const {recordBossFirstClear,flushBossRewardSaves}=await import('/src/bossRewardSystem.js');
      const g=spoilsGame(),b=g.player.coop.players[0],id='couch-recover';
      recordBossFirstClear(g.world,{id,isBoss:true,name:'Recovery Warden',x:b.x,y:b.y},[b]);
      flushBossRewardSaves(g);
      g.world.objects=g.world.objects.filter(object=>object.firstClearBossId!==id);
      const stone={id:'couchRecoveryStone',kind:'navStone',name:'Recovery Nav Stone',region:'Fixture',x:b.x,y:b.y,r:20};
      g.world.objects.push(stone);g.world.navStones=[stone];
    });
    await page.evaluate(()=>pad(1,0));
    await page.waitForFunction(()=>spoilsGame().player.coop.players[0].bossFirstClearRewards['couch-recover'].state==='claimed');
    await page.evaluate(()=>pad(1));
    assert.deepEqual(errors,[]);
    console.log('PASS Player 2 recovers the saved reward by interacting with a Nav Stone after leaving the chest behind');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
