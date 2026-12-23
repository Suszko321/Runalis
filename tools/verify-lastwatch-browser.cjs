const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const launch=require('./browser-game-smoke.cjs');
const base=process.env.RUNALIS_URL||'http://127.0.0.1:18785';

(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1360,height:800}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   window.previewPads=[];navigator.getGamepads=()=>previewPads;
   window.pad=(i,pressed=-1)=>{previewPads[i]={index:i,id:'Lastwatch controller '+i,connected:true,mapping:'standard',
    axes:[0,0,0,0],buttons:Array.from({length:17},(_,j)=>({pressed:j===pressed,value:Number(j===pressed)}))};};
  });
  await page.route('**/src/main.js*',route=>route.fulfill({contentType:'text/javascript',
   body:fs.readFileSync('src/main.js','utf8')+'\nwindow.watchGame=()=>currentGame;'}));
  const ready=()=>page.waitForFunction(()=>watchGame()?.started&&!document.querySelector('#loadingScreen.active'));
  await launch(page,base);
  await ready();
  await page.evaluate(async()=>{
   const g=watchGame(),{exitCapitalHub}=await import('/src/hubSystem.js');
   g.player.story.flags.lastwatch={admitted:true,courtyardCleared:true,briefed:true,lichDefeated:true,southOpen:true,ending:'guild'};
   exitCapitalHub(g);
  });
  const place=([tx,ty],guest=false)=>page.evaluate(([tx,ty,guest])=>{
   const g=watchGame(),actor=guest?g.player.coop.players[0]:g.player;
   const x=(tx+.5)*32,y=(ty+.5)*32;
   Object.assign(actor,{x,y,currentPosition:{x,y},moveTarget:null,vx:0,vy:0});
   if(!guest)Object.assign(g.camera,{x:x-g.canvas.width/2,y:y-g.canvas.height/2});
   g.world.continentRuntime?.refresh(g);
  },[tx,ty,guest]);
  const picture=async name=>{
   if(!process.env.RUNALIS_LASTWATCH_PREVIEW)return;
   await page.waitForTimeout(250);
   await page.screenshot({path:path.join(process.env.RUNALIS_LASTWATCH_PREVIEW,name+'.png')});
  };
  const walk=async(key,y)=>{
   await page.keyboard.down(key);
   try{
    await page.waitForFunction(([key,y])=>key==='s'?watchGame().player.y>=y:watchGame().player.y<=y,[key,y],{timeout:8000});
   }finally{await page.keyboard.up(key);}
  };
  const interactWith=async name=>{
   await page.evaluate(name=>{
    const g=watchGame();
    const o=g.world.objects.find(o=>o.id===name||o.name===name)||g.world.continentRuntime?.findObject(name);
    if(!o)throw Error('Missing '+name);
    const x=o.x,y=o.y+22;g.orbit.yaw=0;g.orbit.lock=null;
    Object.assign(g.player,{x,y,currentPosition:{x,y},moveTarget:null});
    Object.assign(g.camera,{x:x-g.canvas.width/2,y:y-g.canvas.height/2});
    g.world.continentRuntime?.refresh(g);
   },name);
   await page.evaluate(async name=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const g=watchGame(),{nearestObject}=await import('/src/gameInteraction.js'),o=nearestObject(g);
    if(o?.id!==name&&o?.name!==name)throw Error('Expected '+name+' under reticle, saw '+o?.name+' at yaw '+g.orbit.yaw);
   },name);
   await page.keyboard.press('e');
  };
  const toggle=(gate,open)=>page.evaluate(async([gate,open])=>{
   const {setLastwatchGateOpen}=await import('/src/lastwatchLayout.js');
   return setLastwatchGateOpen(watchGame().world,gate,open);
  },[gate,open]);
  const reload=async()=>{
   const id=await page.evaluate(()=>{const g=watchGame();if(!g.save(false))throw Error('Profile save failed');return g.profileId;});
   await page.reload();await page.locator('[data-load="'+id+'"]').click();await ready();
  };

  await place([53,67]);await page.waitForFunction(()=>watchGame().world.objects.some(o=>o.poiId==='oldWellRitualSite'));
  await place([110,90]);await page.waitForFunction(()=>watchGame().world.objects.some(o=>o.id==='ashenOrchardCellarEntrance'));
  await place([73,142]);await picture('north-approach');
  assert(await toggle('north',false));
  await page.keyboard.down('s');await page.waitForTimeout(900);await page.keyboard.up('s');
  assert(await page.evaluate(()=>watchGame().player.y<145*32));
  await picture('north-closed');
  assert(await toggle('north',true));await walk('s',151.5*32);
  await place([79,161]);await picture('parade-yard');
  await reload();
  assert.equal(await page.evaluate(()=>Math.floor(watchGame().player.y/32)),161);
  await place([78,173]);await picture('south-gate');
  assert(await toggle('south',false));
  await page.keyboard.down('s');await page.waitForTimeout(900);await page.keyboard.up('s');
  assert(await page.evaluate(()=>watchGame().player.y<175*32));
  assert(await toggle('south',true));await walk('s',180.2*32);

  await place([85.5,166]);await picture('burial-stair');
  await interactWith('thornrootDungeonEntrance');
  await page.waitForFunction(()=>watchGame().world.name==='Lastwatch Crypts'&&watchGame().world.floor===1);
  await picture('vestibule');
  await interactWith('Stairs to the Ossuary');
  await page.waitForFunction(()=>watchGame().world.floor===2);
  await page.evaluate(()=>{
   const g=watchGame(),o=g.world.objects.find(o=>o.lastwatchArt==='ossuary');
   Object.assign(g.player,{x:o.x,y:o.y+100,moveTarget:null});
  });
  await picture('ossuary');
  await interactWith('Stairs to the Officers’ Level');
  await page.waitForFunction(()=>watchGame().world.floor===3);
  await page.evaluate(()=>{
   const g=watchGame(),p=g.world.lastwatchVault.anchor;
   Object.assign(g.player,p,{moveTarget:null});
   Object.assign(g.camera,{x:p.x-g.canvas.width/2,y:p.y-g.canvas.height/2});
  });
  await picture('commanders-vault');
  await reload();
  assert.deepEqual(await page.evaluate(async()=>{
   const g=watchGame(),{readProfiles}=await import('/src/gameSave.js'),saved=readProfiles()[g.profileId]?.state;
   return {mode:g.world.mode,floor:g.world.floor,vault:!!g.world.lastwatchVault,cleared:!!g.world.dungeonState?.cleared,
    storedMode:saved?.worldMode,storedFloor:saved?.worldFloor};
  }),{mode:'dungeon',floor:3,vault:true,cleared:false,storedMode:'dungeon',storedFloor:3});
  await interactWith('Stairs to Fort Lastwatch');
  await page.waitForFunction(()=>watchGame().world.mode==='overworld'&&Math.floor(watchGame().player.x/32)===85);
  console.log('PASS running Edge game, upstream sites, both local gate collisions, courtyard reload, three crypt floors, vault reload and unsealed return');

  await page.evaluate(async()=>{
   const g=watchGame(),{createPlayer,chooseClass}=await import('/src/player.js');
   const {createSaveState,readProfiles,writeProfiles}=await import('/src/gameSave.js');
   const {enterCapitalHub}=await import('/src/hubSystem.js');
   enterCapitalHub(g);
   const p=createPlayer('Lastwatch partner');chooseClass(p,'waverider');
   p.act1OpeningPending=false;p.story.flags.opening={introPlayed:true,maraConversationComplete:true};
   Object.assign(p,g.world.spawn,{profileId:'watchPartner'});
   if(!writeProfiles({...readProfiles(),watchPartner:{id:'watchPartner',name:p.name,updated:1,state:createSaveState({...g,player:p})}}))
    throw Error('Partner save failed');
   localStorage.setItem('runalis.coopCamera','forced');
   pad(0);pad(1);
  });
  await page.waitForTimeout(180);await page.evaluate(()=>pad(1,9));
  await page.locator('#couchCoopJoinOverlay.active').waitFor();
  const partner=page.locator('[data-coop-load]:not([disabled])').filter({hasText:'Lastwatch partner'});
  await partner.waitFor();await page.evaluate(()=>pad(1));await partner.click();
  await page.waitForFunction(()=>watchGame().player.coop.players.length===1);
  await page.evaluate(async()=>{const {exitCapitalHub}=await import('/src/hubSystem.js');exitCapitalHub(watchGame());});
  await place([73,143]);await place([85.5,166],true);await picture('split-gate-and-stair');
  assert.equal(await page.evaluate(()=>watchGame().coopCameraShared),false);
  const vote=index=>page.locator('[data-entry-vote="'+index+':true"]').click();
  await place([87,166.15]);
  await place([86,166],true);
  await page.evaluate(()=>pad(0,0));await page.waitForTimeout(120);await page.evaluate(()=>pad(0));
  await page.waitForFunction(()=>watchGame().partyEntryReady);
  await vote(0);assert.equal(await page.evaluate(()=>watchGame().world.mode),'overworld');await vote(1);
  await page.waitForFunction(()=>watchGame().world.name==='Lastwatch Crypts');
  await picture('split-vestibule');
  assert.deepEqual(errors,[]);
  console.log('PASS forced split camera, separated gate and stair views, and unanimous crypt entry with simulated controllers');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
