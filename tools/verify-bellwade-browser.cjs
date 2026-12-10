const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const launch=require('./browser-game-smoke.cjs');
const base=process.env.RUNALIS_URL||'http://127.0.0.1:18785';

(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:875}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   window.pads=[];navigator.getGamepads=()=>pads;
   window.pad=(i,pressed=-1)=>{pads[i]={index:i,id:'Bellwade test controller '+i,connected:true,mapping:'standard',
     axes:[0,0,0,0],buttons:Array.from({length:17},(_,j)=>({pressed:j===pressed,value:Number(j===pressed)}))};};
  });
  await page.route('**/src/main.js*',route=>route.fulfill({contentType:'text/javascript',
   body:fs.readFileSync('src/main.js','utf8')+'\nwindow.bellGame=()=>currentGame;'}));
  await launch(page,base);
  await page.waitForFunction(()=>bellGame()?.started&&!document.querySelector('#loadingScreen.active'));
  await page.evaluate(async()=>{
   const g=bellGame(),{exitCapitalHub}=await import('/src/hubSystem.js');
   const {createPlayer,chooseClass}=await import('/src/player.js');
   const {createSaveState,readProfiles,writeProfiles}=await import('/src/gameSave.js');
   exitCapitalHub(g);
   const p=createPlayer('Bellwade partner');chooseClass(p,'thornbinder');
   Object.assign(p,g.world.spawn,{profileId:'bellwadePartner',act1OpeningPending:false});
   p.story.flags.opening={introPlayed:true,maraConversationComplete:true};
   writeProfiles({...readProfiles(),bellwadePartner:{id:p.profileId,name:p.name,updated:1,state:createSaveState({...g,player:p})}});
  });
  const visit=async(x,y,shot)=>{
   await page.evaluate(([x,y])=>{
    const g=bellGame();Object.assign(g.player,{x:x*32,y:y*32});
    Object.assign(g.camera,{x:g.player.x-g.canvas.width/2,y:g.player.y-g.canvas.height/2});
    g.world.continentRuntime.refresh(g);
   },[x,y]);
   await page.waitForTimeout(400);
   if(process.env.RUNALIS_BELLWADE_PREVIEW)await page.screenshot({path:require('node:path').join(process.env.RUNALIS_BELLWADE_PREVIEW,shot+'.png')});
  };
  await visit(219.5,101.5,'west-approach');
  await page.keyboard.down('d');
  await page.waitForFunction(()=>bellGame().player.x>221*32);
  await page.keyboard.up('d');
  await visit(215,99,'west-yards');
  await visit(231,101,'market');
  await page.waitForFunction(()=>bellGame().player.discoveredPois?.bellwade);
  assert.equal(await page.evaluate(()=>bellGame().player.poiArrival),undefined,'discovering Bellwade does not show an arrival banner');
  await visit(226.5,90.5,'chapel-ward');
  await visit(230,114.5,'millrace');
  await visit(241,98.5,'gatehouse');
  await visit(249,101,'crossing');
  const scene=await page.evaluate(async()=>{
   const {drawBellwadeGround}=await import('/src/bellwadeArt.js'),g=bellGame(),canvas=document.createElement('canvas');
   const ctx=canvas.getContext('2d');
   drawBellwadeGround(ctx,g.world,{x:218*32,y:91*32},{startX:218,endX:219,startY:91,endY:92});
   return {meadowAlpha:ctx.getImageData(16,16,1,1).data[3],
    wagons:g.world.objects.filter(o=>o.bellwadeArt==='roadWagon'&&!o.depleted).length,
    closed:!!g.world.bellwadeGate};
  });
  assert.deepEqual(scene,{meadowAlpha:0,wagons:4,closed:true});
  assert.deepEqual(errors,[]);

  await page.evaluate(async()=>{
   const {enterCapitalHub}=await import('/src/hubSystem.js'),{setStoryFlag}=await import('/src/storyProgress.js');
   const g=bellGame();
   setStoryFlag(g.player,'bellwade.bridgeOpen');setStoryFlag(g.player,'bellwade.bridgeHow','force');
   enterCapitalHub(g);
   localStorage.setItem('runalis.coopCamera','forced');
   pad(0);pad(1);
  });
  await page.waitForTimeout(150);
  await page.evaluate(()=>pad(1,9));
  const profile=page.locator('[data-coop-load]:not([disabled])').filter({hasText:'Bellwade partner'});
  await profile.waitFor();
  await page.evaluate(()=>pad(1));await profile.click();
  await page.waitForFunction(()=>bellGame().player.coop.players.length===1);
  const result=await page.evaluate(async()=>{
   const g=bellGame(),a=g.player,b=a.coop.players[0];
   const {exitCapitalHub}=await import('/src/hubSystem.js');
   exitCapitalHub(g);
   const {moveActorWithCollision}=await import('/src/world.js');
   const {updatePoiDiscovery}=await import('/src/dialogueSystem.js');
   Object.assign(a,{x:219.5*32,y:101.5*32});Object.assign(b,{x:265.5*32,y:100.5*32});
   g.world.continentRuntime.refresh(g);
   let town=false,crossing=false;
   for(let i=0;i<368;i++){
    moveActorWithCollision(a,g.world,4,0,12);moveActorWithCollision(b,g.world,-4,0,12);
    if(i%16===0){g.world.continentRuntime.refresh(g);updatePoiDiscovery(a,g.world);updatePoiDiscovery(b,g.world);}
    town||=!!a.discoveredPois?.bellwade;crossing||=!!b.discoveredPois?.pilgrimBridge;
   }
   const passed=a.x/32>265&&b.x/32<220;
   Object.assign(a,{x:229.5*32,y:109.5*32});Object.assign(b,{x:230.5*32,y:116.5*32});
   for(let i=0;i<56;i++){
    moveActorWithCollision(a,g.world,0,4,12);moveActorWithCollision(b,g.world,0,-4,12);
   }
   return {passed,town,crossing,lower:a.y/32>116&&b.y/32<110};
  });
  assert.deepEqual(result,{passed:true,town:true,crossing:true,lower:true});
  await visit(230,112,'split');
  assert.equal(await page.evaluate(()=>bellGame().coopCameraShared),false);
  await page.setViewportSize({width:940,height:470});
  await visit(230,112,'split-compact');
  assert.equal(await page.evaluate(()=>bellGame().coopCameraShared),false);
  assert.deepEqual(errors,[]);
  console.log('PASS regional meadow, staged blockade, discovery without an arrival banner, and local split-screen crossing and opposing mill-lane travel');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
