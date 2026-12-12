const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const launch=require('./browser-game-smoke.cjs');
const base=process.env.RUNALIS_URL.replace(/\/$/,'');
const output='docs/geography';
(async()=>{
 const browser=await chromium.launch({channel:process.env.RUNALIS_BROWSER||'msedge',headless:true});
 try{
  fs.mkdirSync(output,{recursive:true});
  const page=await browser.newPage({viewport:{width:1360,height:850}});
  if(process.env.RUNALIS_LOCAL_FILES){
   const path=require('node:path');
   await page.route(base+'/**',route=>{
    const file=path.resolve('.'+decodeURIComponent(new URL(route.request().url()).pathname));
    if(file!==process.cwd()&&!file.startsWith(process.cwd()+path.sep))return route.abort();
    const target=file===process.cwd()?path.resolve('index.html'):file;
    return fs.existsSync(target)&&fs.statSync(target).isFile()?route.fulfill({path:target}):route.fulfill({status:404});
   });
  }
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  await page.route('**/src/main.js*',route=>route.fulfill({contentType:'text/javascript',
   body:fs.readFileSync('src/main.js','utf8')+'\nwindow.geoGame=()=>currentGame;'}));
  await launch(page,base);
  await page.waitForFunction(()=>geoGame()?.started&&!document.querySelector('#loadingScreen.active'));
  await page.evaluate(async()=>{
   const g=geoGame(),{exitCapitalHub}=await import('/src/hubSystem.js');
   const {setStoryFlag}=await import('/src/storyProgress.js');
   exitCapitalHub(g);g.player.guildHunting={...g.player.guildHunting,passage:true};setStoryFlag(g.player,'bellwade.bridgeOpen');
   g.player.dialogueSettings={instantText:true,showPlayerResponses:false};
   window.place=(x,y)=>{
    Object.assign(g.player,{x,y,currentPosition:{x,y},moveTarget:null,vx:0,vy:0});
    Object.assign(g.camera,{x:x-g.canvas.width/2,y:y-g.canvas.height/2});
    g.world.continentRuntime?.refresh(g);
   };
  });
  const view=(x,y)=>page.evaluate(([x,y])=>place((x+.5)*32,(y+.5)*32),[x,y]);
  const shot=async name=>{
   await page.waitForTimeout(750);
   await page.screenshot({path:output+'/'+name+'.png'});
   console.log(name,await page.evaluate(()=>[geoGame().player.x/32,geoGame().player.y/32,geoGame().world.regionId]));
  };
  const walk=async(key,axis,target,dir)=>{
   await page.keyboard.down(key);
   try{await page.waitForFunction(([axis,target,dir])=>dir*(geoGame().player[axis]/32-target)>=0,[axis,target,dir],{timeout:12000});}
   finally{await page.keyboard.up(key);}
  };
  const mode=name=>page.waitForFunction(name=>geoGame().world.mode===name&&!geoGame().orvaneLoading,name,{timeout:12000});
  for(const y of [8,430,775]){
   const x=await page.evaluate(async y=>{const t=await import('/src/easternTerrain.js');return Math.floor(t.riftAxis(y)-t.riftRadius(y))-3;},y);
   await view(x,y);await page.keyboard.down('d');await page.keyboard.press('Alt');await page.waitForTimeout(700);await page.keyboard.up('d');
   await shot('ravine-'+y);
   assert(await page.evaluate(x=>geoGame().player.x/32<x+5,x));
  }
  await view(3749,399);await shot('valley');await walk('d','x',3778,1);
  await view(3510,199);await shot('ridge');
  await view(3710,836);await shot('shore');
  await view(705,488);await shot('causeway');
  await view(777,190);await shot('saddle');
  // Drive the game's WASD input and collision at fixed steps between live thresholds.
  const road=async(id,reverse)=>page.evaluate(async([id,reverse])=>{
   const g=geoGame(),p=g.player,{CONTINENT_ROADS}=await import('/src/continentDefinition.js');
   let points=CONTINENT_ROADS.find(r=>r.id===id).points;
   if(id==='continental-pilgrim-road')points=points.slice(0,17);
   points=points.slice(0,-1).concat([id==='blackfen-crossing'?[995.5,199]:[987,196]]);
   if(reverse)points.reverse();
   const steer=(dx,dy)=>{
    const active=new Set();
    if(Math.abs(dx)>4)active.add(dx>0?'d':'a');
    if(Math.abs(dy)>4)active.add(dy>0?'s':'w');
    for(const key of 'wasd')if(g.keys.has(key)!==active.has(key)){
     window.dispatchEvent(new KeyboardEvent(active.has(key)?'keydown':'keyup',{key,code:'Key'+key.toUpperCase(),bubbles:true,cancelable:true}));
    }
   };
   for(const [x,y] of points){
    let ticks=0;const sx=p.x,sy=p.y,length=Math.hypot(x*32-sx,y*32-sy);
    while(Math.hypot(p.x-x*32,p.y-y*32)>7){
     if(++ticks>1200)throw Error('Stopped at '+[p.x/32,p.y/32,x,y]);
     const f=Math.min(1,(Math.hypot(p.x-sx,p.y-sy)+10)/length),dx=sx+(x*32-sx)*f-p.x,dy=sy+(y*32-sy)*f-p.y;
     steer(dx,dy);
     g.updateInputMovement();g.move(.03);
     if(ticks%30===0)g.world.continentRuntime.activate([p],p);
    }
   }
   steer(0,0);g.updateInputMovement();g.world.continentRuntime.refresh(g);
   Object.assign(g.camera,{x:p.x-g.canvas.width/2,y:p.y-g.canvas.height/2});
   return [id,reverse,p.x/32,p.y/32];
  },[id,reverse]);
  for(const id of ['continental-pilgrim-road','blackfen-crossing']){
   const north=id==='continental-pilgrim-road';
   await view(647.5,398.5);console.log(await road(id,false));
   await shot(north?'north':'south');
   if(north)await walk('d','x',995.25,1);
   await walk('w','y',194.55,-1);
   await page.keyboard.press('e');await mode('saintOrvane');
   await walk('s','y',92.5,1);await page.keyboard.press('e');await mode('overworld');
   if(north)await walk('a','x',987.3,-1);
   else await walk('s','y',201.7,1);
   console.log(await road(id,true));
  }

  await page.evaluate(async()=>{
   const g=geoGame();
   const {createPlayer,chooseClass}=await import('/src/player.js');
   const {writeProfiles,readProfiles,createSaveState}=await import('/src/gameSave.js');
   const crew=createPlayer('Survey crew');chooseClass(crew,'oathkeeper');
   Object.assign(crew,g.world.spawn,{profileId:'surveyCrew',act1OpeningPending:false});
   crew.story.flags.opening={introPlayed:true,maraConversationComplete:true};
   if(!writeProfiles({...readProfiles(),surveyCrew:{id:crew.profileId,name:crew.name,updated:1,state:createSaveState({...g,player:crew})}}))throw Error('Could not save the second profile');
   localStorage.setItem('runalis.coopCamera','forced');
   const pads=[];
   navigator.getGamepads=()=>pads;
   window.geoPad=(i,pressed=-1)=>{pads[i]={index:i,id:'Survey controller '+i,connected:true,mapping:'standard',
    axes:[0,0,0,0],buttons:Array.from({length:17},(_,j)=>({pressed:j===pressed,value:Number(j===pressed)}))};};
   geoPad(0);geoPad(1);
  });
  const joinCrew=async()=>{
   await page.waitForFunction(()=>geoGame().controllers.slots[1].connected&&!geoGame().controllers.slots[1].buttons[9]&&!geoGame().transitioning);
   await page.waitForTimeout(450);await page.evaluate(()=>geoPad(1,9));
  await page.locator('#couchCoopJoinOverlay.active').waitFor({timeout:8500});
  await page.evaluate(()=>geoPad(1));
  await page.locator('[data-coop-load]:not([disabled])').filter({hasText:'Survey crew'}).click();
  await page.waitForFunction(()=>geoGame().player.coop.players.length===1);
  };
  const leaveCrew=()=>page.evaluate(async()=>{
   const g=geoGame(),{leaveCouchCoopPlayer}=await import('/src/couchCoop.js');
   if(!leaveCouchCoopPlayer(g,g.player.coop.players[0]))throw Error('Could not save and leave');
  });
  for(const [x,y,id] of [[1478,484,'lastStandBastion'],[1822,645,'forgottenOssuary'],[2325,548,'unfinishedHour']]){
   await view(x,y+1);
   assert(await page.evaluate(async id=>{
    const g=geoGame();
    const entrance=g.world.objects.find(o=>o.dungeonId===id);
    const {objectInInteractionRange}=await import('/src/interactionRange.js');
    return !!entrance&&objectInInteractionRange(g.player,entrance);
   },id),id);
   await shot(id);
  }
  await view(995,194);
  await joinCrew();
  const interact=()=>page.evaluate(async()=>{const {interact}=await import('/src/gameInteraction.js');interact(geoGame());});
  page.setDefaultTimeout(9000);
  await interact();await page.locator('[data-entry-vote="1:false"]').click();
  await mode('overworld');await page.waitForTimeout(450);
  await interact();await page.locator('[data-entry-vote="0:true"]').click();
  await page.locator('[data-entry-vote="1:true"]').click();await mode('saintOrvane');
  await leaveCrew();await joinCrew();
  await page.evaluate(()=>{const g=geoGame();for(const [i,p] of [g.player,...g.player.coop.players].entries())Object.assign(p,{x:61.5*32+i*28,y:92.5*32});});
  await interact();await page.locator('[data-entry-vote="0:true"]').click();
  await page.locator('[data-entry-vote="1:true"]').click();await mode('overworld');
  await leaveCrew();await view(2903,430);await joinCrew();
  assert(await page.evaluate(async()=>{const {isActorPositionPassable}=await import('/src/world.js'),g=geoGame(),p=g.player.coop.players[0];return p.x<2908*32&&isActorPositionPassable(g.world,p.x,p.y,12);}));
  await leaveCrew();
  console.log('Couch vote decline, city entry, rejoin, exit and west lip rejoin passed');
  await view(995,195);await page.evaluate(()=>geoGame().save(false));
  await page.reload();await page.locator('[data-load="playerSmoke"]').click();
  await page.waitForFunction(()=>window.geoGame?.()?.started&&!document.querySelector('#loadingScreen.active'));
  assert(await page.evaluate(()=>Math.abs(geoGame().player.x/32-995.5)<1));
  console.log('City approach reload passed');
  await page.setViewportSize({width:2000,height:1000});
  await page.evaluate(async()=>{
   const g=geoGame();
   const {revealSurvey}=await import('/src/mapSurvey.js');
   const {CONTINENT_REGIONS}=await import('/src/continentDefinition.js');
   const points=[...CONTINENT_REGIONS,{x:2920,y:290},{x:3770,y:440}];
   const {worldEntityMemoryKey,worldEntityMemoryId}=await import('/src/worldExploration.js');
   const m=g.player.worldMemory;
   // Isolated cartography fixture, with locations from the actual world.
   m.surveys['overworld:runalis'].biomes={};
   m.surveys['overworld:runalis'].cells={};
   for(const site of g.world.authoredLocations.filter(o=>['continent-saint-orvane','continent-blackfen-landing','continent-zarynth-trade-ward','continent-lastStandBastion','continent-forgottenOssuary','continent-unfinishedHour'].includes(o.id))){
    m.locations[worldEntityMemoryKey(g.world,site)+':'+worldEntityMemoryId(site)]={name:site.name};
   }
   revealSurvey(g.player.worldMemory,g.world,points.map(({x,y})=>({x:x*32,y:y*32})));
   document.querySelector('[data-tab="map"]').click();
  });
  await page.locator('[data-map-zoom="reset"]').click();
  await shot('survey');
  // Only this browser screenshot exposes the full surface. No profile discoveries added by removing the mask.
  await page.locator('.survey-art g[mask]').first().evaluate(el=>el.style.display='none');
  await shot('world-map');
  await page.locator('.survey-surface').first().screenshot({path:output+'/atlas.png'});
  if(process.env.RUNALIS_LEGACY_GEOGRAPHY){
   await page.evaluate(async state=>{
    const {writeProfiles,readProfiles}=await import('/src/gameSave.js');
    if(!writeProfiles({...readProfiles(),legacySurvey:{id:'legacySurvey',name:'Legacy survey',updated:1,state}}))throw Error('Legacy fixture failed');
   },JSON.parse(fs.readFileSync(process.env.RUNALIS_LEGACY_GEOGRAPHY)));
   await page.reload();await page.locator('[data-load="legacySurvey"]').click();
   await page.waitForFunction(()=>window.geoGame?.()?.started&&!document.querySelector('#loadingScreen.active'));
   const result=await page.evaluate(async()=>{
    const {isActorPositionPassable}=await import('/src/world.js'),g=geoGame(),p=g.player;
    return {gold:p.gold,x:p.x/32,y:p.y/32,valid:isActorPositionPassable(g.world,p.x,p.y,12)};
   });
   console.log('Legacy recovery',result);
   assert(result.valid&&result.gold===173&&Math.hypot(result.x-1007.5,result.y-329.5)<36);
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})();
