const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
const {resolve,sep}=require('node:path');
const {chromium,webkit,devices}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const root=process.cwd(),base='http://boss-pressure.test';
(async()=>{
 for(const [engine,launch,settings] of [[chromium,{channel:'msedge',headless:true},{}],[webkit,{headless:true},{...devices['iPhone 13'],viewport:{width:844,height:390}}]]){
  const browser=await engine.launch(launch);
  try{
   const page=await browser.newPage(settings),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route(base+'/**',async route=>{
    const name=decodeURIComponent(new URL(route.request().url()).pathname);
    if(name==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><canvas width="640" height="400"></canvas>'});
    const file=resolve(root,'.'+name);if(!file.startsWith(root+sep))return route.fulfill({status:403});
    try{return route.fulfill({body:await readFile(file),contentType:file.endsWith('.png')?'image/png':file.endsWith('.json')?'application/json':'text/javascript'});}catch{return route.fulfill({status:404});}
   });
   await page.goto(base);
   const report=await page.evaluate(async()=>{
    const {createDungeonWorld}=await import('/src/dungeonSystem.js');
    const {createPlayer}=await import('/src/player.js');
    const {updateEnemies}=await import('/src/combat.js');
    const {getBossBasicAttack}=await import('/src/bossPressure.js');
    const {drawWorldEffects}=await import('/src/combatVisualsRenderer.js');
    const {enemyTelegraphGeometry,telegraphContainsPoint}=await import('/src/enemyTelegraphGeometry.js');
    const w=createDungeonWorld({dungeonId:'ashenOrchard',floor:2}),e=w.enemies.find(e=>e.orchardCustodian);
    if(!e)throw Error('Authored Alder boss missing');
    w.enemies=[e];w.bossArena.phase='active';e.arenaDormant=false;e.orchardRecovery=3;
    const p=createPlayer('Alder browser review');p.x=e.x+230;p.y=e.y;
    let clock=100;Object.defineProperty(performance,'now',{value:()=>clock*1000});
    const step=seconds=>{for(let t=0;t<seconds-1e-8;t+=1/60){clock+=1/60;updateEnemies(1/60,p,w,()=>{},clock);}};
    const start=e.x;step(.4);const travel=e.x-start;if(!(travel>20))throw Error('Alder did not walk in the real arena');
    p.x=e.x+50;p.y=e.y;step(.05);
    const attack=getBossBasicAttack(e);if(!attack)throw Error('Alder has no basic tell');
    const geometry=enemyTelegraphGeometry(e,e.telegraph);
    if(!telegraphContainsPoint(geometry,p.x,p.y,p.r||12))throw Error('Warning misses its target');
    const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),camera={x:e.x-250,y:e.y-220};
    drawWorldEffects(ctx,w,camera,'behind');
    if(!ctx.getImageData(0,0,640,400).data.some((v,i)=>i%4===3&&v>0))throw Error('Basic warning is invisible');
    const pixels=canvas.toDataURL(),elapsed=attack.elapsed;
    ctx.clearRect(0,0,640,400);drawWorldEffects(ctx,w,camera,'behind');
    if(canvas.toDataURL()!==pixels||attack.elapsed!==elapsed)throw Error('Second viewport advances the attack');
    const hp=p.hp;p.x=e.x-120;step(.65);if(p.hp!==hp)throw Error('Dodging behind the committed cone failed');
    step(.4);if(getBossBasicAttack(e))throw Error('Basic attack failed to end');
    p.x=e.x+400;e.orchardRecovery=0;step(.02);
    if(!e.orchardAttack)throw Error('Signature attack did not resume');
    const anchored=e.x;step(.2);if(e.x!==anchored)throw Error('Boss moved while winding up its signature');
    return {name:e.name,travel,warningVisible:true,dodge:true,signatureResumed:true};
   });
   assert(report.travel>20);assert.deepEqual(errors,[]);
   console.log(`PASS ${engine.name()} authored Alder arena: pursuit, visible locked warning, dodge, repeated-view invariance and serial signature windup`);
  }finally{await browser.close();}
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
