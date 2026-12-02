const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
const {resolve,sep}=require('node:path');
const {chromium,webkit,devices}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const root=process.cwd(),base='http://summon-ward.test';
(async()=>{
 for(const [engine,launch,settings] of [[chromium,{channel:'msedge',headless:true},{}],[webkit,{headless:true},{...devices['iPhone 13']} ]]){
  const browser=await engine.launch(launch);
  try{
   const page=await browser.newPage(settings),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route(base+'/**',async route=>{
    const name=new URL(route.request().url()).pathname;
    if(name==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><canvas width="256" height="256"></canvas>'});
    const file=resolve(root,'.'+name);if(!file.startsWith(root+sep))return route.fulfill({status:403});
    try{return route.fulfill({contentType:'text/javascript',body:await readFile(file)});}catch{return route.fulfill({status:404});}
   });
   await page.goto(base);
   const count=await page.evaluate(async()=>{
    const {drawSummonSupportVisuals}=await import('/src/combatVisualsRenderer.js');
    const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
    let clock=100;Object.defineProperty(performance,'now',{value:()=>clock*1000});
    const pixels=()=>ctx.getImageData(0,0,256,256).data.some((v,i)=>i%4===3&&v>0);
    let count=0;
    for(const radius of [10,14,26])for(const morph of ['base','sunken','cryomancer']){
     const summon={x:128,y:150,radius,visuals:{bubbleWardMorph:morph,bubbleWardUntil:104,bubbleWardFlatAbsorb:12}};
     const before=JSON.stringify(summon);
     ctx.clearRect(0,0,256,256);drawSummonSupportVisuals(ctx,summon,{x:0,y:0});
     if(!pixels())throw Error('Missing '+morph+' bubble at radius '+radius);
     const first=canvas.toDataURL();ctx.clearRect(0,0,256,256);drawSummonSupportVisuals(ctx,summon,{x:0,y:0});
     if(canvas.toDataURL()!==first||JSON.stringify(summon)!==before)throw Error('Additional view changed the shield');
     clock=105;ctx.clearRect(0,0,256,256);drawSummonSupportVisuals(ctx,summon,{x:0,y:0});
     if(pixels())throw Error('Expired shield still draws');
     clock=100;count++;
    }
    return count;
   });
   assert.equal(count,9);assert.deepEqual(errors,[]);
   console.log(`PASS ${engine.name()} nine summon bubble sizes/forms, repeat-view invariance and expiration`);
  }finally{await browser.close();}
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
