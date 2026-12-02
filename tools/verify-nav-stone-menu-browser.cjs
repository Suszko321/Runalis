const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
const {resolve,extname,sep}=require('node:path');
const {chromium,webkit,devices}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const launchGame=require('./browser-game-smoke.cjs');
const root=process.cwd(),base='http://nav-menu.test';
(async()=>{
 for(const [engine,launch,settings] of [[chromium,{channel:'msedge',headless:true},{viewport:{width:1280,height:800}}],[webkit,{headless:true},{...devices['iPhone 13'],viewport:{width:844,height:390}}]]){
  const browser=await engine.launch(launch);
  try{
   const page=await browser.newPage(settings),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}));
   if(engine.name()==='webkit')await page.addInitScript(()=>Object.defineProperty(navigator,'maxTouchPoints',{value:5}));
   await page.route(base+'/**',async route=>{
    let name=decodeURIComponent(new URL(route.request().url()).pathname);if(name==='/')name='/index.html';
    const file=resolve(root,'.'+name);if(!file.startsWith(root+sep))return route.fulfill({status:403});
    try{
     let body=await readFile(file);if(name==='/src/main.js')body=Buffer.concat([body,Buffer.from('\nwindow.navGame=()=>currentGame;')]);
     return route.fulfill({body,contentType:{'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream'});
    }catch{return route.fulfill({status:404});}
   });
   await launchGame(page,base);await page.waitForFunction(()=>navGame()?.started);
   const targetId=await page.evaluate(async()=>{
    const g=navGame(),{createWorld}=await import('/src/world.js'),{addItem}=await import('/src/player.js');
    g.world=createWorld();g.overworldState=null;
    const source=g.world.navStones.find(s=>s.id==='nav-hearthmereFrontier-outpost');
    const target=g.world.navStones.find(s=>s.id==='nav-hearthmereFrontier-demonCultLair');
    Object.assign(g.player,{x:source.x,y:source.y});g.player.worldMemory={stones:{[target.id]:{...target}},elapsed:10,lastDanger:10};
    addItem(g.player,'fieldRations',2);g.mapSelectedStone=target.id;
    const {drawWorldInteractionIndicators}=await import('/src/objectRenderer.js');
    const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');
    drawWorldInteractionIndicators(ctx,{objects:[source]},{x:source.x-64,y:source.y-64},[g.player]);
    if(!ctx.getImageData(0,0,128,128).data.some((v,i)=>i%4===3&&v))throw Error('Nearby Nav Stone lacks its interaction badge');
    ctx.clearRect(0,0,128,128);drawWorldInteractionIndicators(ctx,{objects:[source]},{x:source.x-64,y:source.y-64},[{x:source.x+500,y:source.y}]);
    if(ctx.getImageData(0,0,128,128).data.some((v,i)=>i%4===3&&v))throw Error('Distant stone displays an interaction badge');
    return target.id;
   });
   if(engine.name()==='webkit')await page.locator('#mobileControls [data-hold="interact"]').tap();else await page.keyboard.press('e');
   await page.locator('.panel.open #map.active [data-world-map]').waitFor();
   assert(await page.evaluate(()=>!!navGame().player.worldMemory.stones['nav-hearthmereFrontier-outpost']));
   const travel=page.locator(`#map [data-nav-stone="${targetId}"]`);assert(await travel.isEnabled());
   if(engine.name()==='webkit')await travel.tap();else await travel.click();
   await page.waitForFunction(()=>!document.querySelector('.panel.open'));
   assert(await page.evaluate(id=>{const g=navGame(),s=g.world.navStones.find(s=>s.id===id);return g.player.x===s.x&&g.player.y===s.y;},targetId));
   console.log(`PASS ${engine.name()} near/far badge, ${engine.name()==='webkit'?'touch':'keyboard'} interaction opens map, discovery and real fast travel`);
   if(engine.name()==='chromium'){
    await page.evaluate(async()=>{
     const g=navGame(),{createPlayer}=await import('/src/player.js');
     g.player.slot=1;g.player.coop={enabled:true,players:Array.from({length:3},(_,i)=>{
      const actor=Object.assign(createPlayer('Map P'+(i+2)),{id:'nav-p'+i,slot:i+2,active:true,joined:true,x:g.player.x,y:g.player.y});
      Object.defineProperty(actor,'questOwner',{value:g.player,enumerable:false,configurable:true,writable:true});return actor;
     })};
    });
    for(let slot=1;slot<=4;slot++){
     await page.evaluate(async slot=>{
      const g=navGame(),actor=slot===1?g.player:g.player.coop.players[slot-2];
      const {interact}=await import('/src/gameInteraction.js');interact(g.getActorGameView(actor));
     },slot);
     const frame=page.frameLocator(`iframe.local-player-menu[data-owner-slot="${slot}"]`);
     await frame.locator('.panel.open #map.active [data-world-map]').waitFor();
     assert.equal(await page.locator('.panel.open').count(),0,'Actor menu must not steal the shared document');
     await page.evaluate(slot=>{const g=navGame();g.localMenus.close(slot===1?g.player:g.player.coop.players[slot-2]);},slot);
    }
    console.log('PASS P1–P4 Nav Stone interactions open their own split-screen map documents');
   }
   assert.deepEqual(errors,[]);await page.evaluate(()=>navGame().destroy());
  }finally{await browser.close();}
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
