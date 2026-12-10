const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(path.resolve(process.env.RUNALIS_NODE_MODULES||'node_modules','playwright'));
const launch=require('./browser-game-smoke.cjs');
const url=process.env.RUNALIS_URL||'http://127.0.0.1:8791';
const out=process.env.RUNALIS_HOUSE_PREVIEW;

async function start(browser,mobile){
 const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1360,height:800},isMobile:mobile,hasTouch:mobile});
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(()=>{
  window.housePadButton=-1;
  window.housePadY=0;
  window.housePadEnabled=false;
  navigator.getGamepads=()=>housePadEnabled?[{index:0,id:'House test pad',connected:true,mapping:'standard',axes:[0,housePadY,0,0],
   buttons:Array.from({length:17},(_,i)=>({pressed:i===housePadButton,value:Number(i===housePadButton)}))}]:[];
 });
 await page.route('**/src/main.js*',route=>route.fulfill({contentType:'text/javascript',
  body:fs.readFileSync(path.join(__dirname,'../src/main.js'),'utf8')+'\nwindow.houseGame=()=>currentGame;'}));
 await launch(page,url);
 await page.waitForFunction(()=>window.houseGame()?.started);
 await page.evaluate(async()=>{
  const {exitCapitalHub}=await import('/src/hubSystem.js');
  const {insideHouse,houseDoor}=await import('/src/houseLayout.js');
  const {selectInteractionTarget}=await import('/src/interactionTargets.js');
  const g=houseGame();
  window.enterSurface=()=>{
   g.player.story.flags.malakarDefeated=true;
   g.player.story.flags.malakarTruthHeard=true;
   exitCapitalHub(g);
  };
  window.lookAtHouse=id=>{
   const w=g.world;
   const b=w.buildings?.find(b=>b.id===id)||w.continentRuntime.findObject(id)?.house;
   const d=houseDoor(w,b.doorId);
   Object.assign(g.player,{x:d.x,y:d.front+18,moveTarget:null,currentPosition:{x:d.x,y:d.front+18}});
   Object.assign(g.camera,{x:d.x-g.canvas.width/2,y:d.front-50-g.canvas.height/2});
   w.continentRuntime?.activate([g.player],g.player,true);
   window.houseReview={b,d,inside:()=>insideHouse(b,g.player),target:()=>selectInteractionTarget(w,g.player)};
  };
 });
 return {page,errors};
}

async function walk(page,key,predicate){
 await page.keyboard.down(key);
 try{await page.waitForFunction(predicate);}finally{await page.keyboard.up(key);}
}

async function capture(page,name){
 if(!out)return;
 await page.waitForTimeout(150);
 await page.screenshot({path:path.join(out,name+'.png')});
}

(async()=>{
 if(out)fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const {page,errors}=await start(browser,false);
  await page.evaluate(()=>lookAtHouse('home'));
  assert(await page.evaluate(()=>!houseReview.inside()&&houseReview.target()?.kind==='houseDoor'));
  await capture(page,'orrakai-approach');
  await page.keyboard.press('e');
  await page.waitForFunction(()=>houseReview.d.opened);
  assert(await page.evaluate(()=>!houseReview.inside()));
  await walk(page,'w',()=>houseReview.inside());
  await capture(page,'orrakai-interior');
  await walk(page,'s',()=>houseGame().player.y>houseReview.d.front+14);
  await walk(page,'w',()=>houseReview.inside());
  await page.evaluate(()=>{enterSurface();lookAtHouse('bellwade-dyers-cottage');});
  await capture(page,'bellwade-closed');
  await page.keyboard.press('e');
  await page.waitForFunction(()=>houseReview.d.opened);
  await capture(page,'bellwade-open-outside');
  await walk(page,'w',()=>houseReview.inside());
  await capture(page,'bellwade-interior');
  const saveCheck=await page.evaluate(async()=>{
   const {createSaveState,applySaveToGame}=await import('/src/gameSave.js');
   const {insideHouse}=await import('/src/houseLayout.js');
   const g=houseGame(),b=houseReview.b;
   const saved=JSON.parse(JSON.stringify(createSaveState(g)));
   const restored=applySaveToGame(g,saved)&&insideHouse(b,g.player);
   g.respawnAtLastSafeLocation();
   return {restored,respawnOutside:!insideHouse(b,g.player)};
  });
  assert.deepEqual(saveCheck,{restored:true,respawnOutside:true});
  await page.evaluate(()=>{lookAtHouse('continent-amberfields-grange');housePadEnabled=true;});
  await page.waitForTimeout(250);
  await page.evaluate(()=>housePadButton=0);
  await page.waitForFunction(()=>houseReview.d.opened);
  await page.evaluate(()=>{housePadButton=-1;housePadY=-1;});
  try{await page.waitForFunction(()=>houseReview.inside());}
  finally{await page.evaluate(()=>{housePadY=0;housePadEnabled=false;});}
  await capture(page,'amberfields-interior');
  const views=await page.evaluate(async()=>{
   const {drawHouseObject}=await import('/src/houseArt.js');
   const {insideHouse}=await import('/src/houseLayout.js');
   const {createPlayer}=await import('/src/player.js');
   const g=houseGame();
   lookAtHouse('bellwade-dyers-cottage');
   const a=g.world.continentRuntime.findObject('bellwade-dyers-cottage');
   const b=g.world.continentRuntime.findObject('bellwade-reed-house');
   const canvas=document.createElement('canvas');canvas.width=canvas.height=240;
   const ctx=canvas.getContext('2d');
   const at=(h,inside)=>({x:h.house.doorX,y:(h.house.y+h.house.h)*32+(inside?-47:15)});
   const roof=(o,actor)=>{
    ctx.clearRect(0,0,240,240);
    const camera={x:o.house.x*32-30,y:o.house.y*32-56};
    drawHouseObject(ctx,o,camera,g.world,actor,()=>{
     ctx.fillStyle='#fc01b1';ctx.fillRect(58,8,38,20);
    });
    return ctx.getImageData(62,11,1,1).data[3]===255;
   };
   const split=(first,second)=>{
    const p2=createPlayer('Other house');
    Object.assign(g.player,first);
    Object.assign(p2,second,{slot:2,joined:true,active:true});
    g.player.coop.players=[p2];
    g.world.continentRuntime.activate([g.player,p2],g.player,true);
    g.drawSplitScreen([g.player,p2]);
    return [roof(a,g.player),roof(a,p2),roof(b,g.player),roof(b,p2)];
   };
   const aInside=at(a,true),aOutside=at(a,false),bInside=at(b,true);
   if(!insideHouse(a.house,aInside))throw Error('Bad split fixture position');
   return [split(aInside,aOutside),split(aOutside,aInside),split(aInside,bInside),split(aInside,aInside)];
  });
  assert.deepEqual(views,[[false,true,true,true],[true,false,true,true],[false,true,true,false],[false,false,true,true]]);
  await capture(page,'bellwade-split');
  assert.deepEqual(errors,[]);
  await page.close();

  const touch=await start(browser,true);
  await touch.page.evaluate(()=>{enterSurface();lookAtHouse('bellwade-ferrier-home');});
  await touch.page.locator('[data-hold="interact"]').tap();
  await touch.page.waitForFunction(()=>houseReview.d.opened);
  await capture(touch.page,'touch-open');
  const stick=await touch.page.locator('#mobileStick').boundingBox();
  const cdp=await touch.page.context().newCDPSession(touch.page);
  const center={x:stick.x+stick.width/2,y:stick.y+stick.height/2,id:1};
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[center]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...center,y:center.y-41}]});
  try{await touch.page.waitForFunction(()=>houseReview.inside());}
  finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  assert.deepEqual(touch.errors,[]);
  console.log('PASS keyboard entry/exit/re-entry, controller and touch door interactions, touch entry, reload/respawn and four split-view house combinations');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
