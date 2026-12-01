const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
const {resolve,extname,sep}=require('node:path');
const {chromium,webkit,devices}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');

const root=process.cwd(),base='http://runalis.test/';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const terrain='/assets/art/sprites/terrain-core.png';
const architecture='/assets/environment/orrakai/architecture.png';
const civic='/assets/environment/orrakai/civic.png';
const background='/assets/art/sprites/bosses-zephyr.png';

async function stage(page,delays,failures=new Set()){
  const errors=[];
  let injectDelays=false;
  await page.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}));
  page.on('pageerror',error=>errors.push(error.message));
  await page.route(base+'**',async route=>{
    const path=new URL(route.request().url()).pathname;
    const file=resolve(root,'.'+(path==='/'?'/index.html':decodeURIComponent(path)));
    if(!file.startsWith(root+sep)||failures.has(path))return route.fulfill({status:404});
    if(injectDelays&&delays.has(path)){
      const entry=delays.get(path);
      entry.requested=true;
      await entry.promise;
    }
    let body;
    try{body=await readFile(file);}catch{return route.fulfill({status:404});}
    if(path==='/src/main.js')body=Buffer.concat([body,Buffer.from('\nwindow.artReviewGame=()=>currentGame;')]);
    return route.fulfill({contentType:mime[extname(file)]||'application/octet-stream',body});
  });
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.locator('#mainMenu:not([inert])').waitFor();
  await page.evaluate(async()=>{
    const {writeProfiles}=await import('/src/gameSave.js');
    const {createPlayer,chooseClass}=await import('/src/player.js');
    const {veyreignPoint}=await import('/src/veyreignSurfaceLayout.js');
    const player=createPlayer('Veyreign Art Review');
    chooseClass(player,'gravecaller');
    player.characterCreationComplete=true;
    player.story.flags.opening={introPlayed:true,maraConversationComplete:true};
    Object.assign(player,veyreignPoint(0,-4));
    player.currentPosition={x:player.x,y:player.y};
    writeProfiles({artReview:{id:'artReview',name:player.name,updated:1,state:{
      version:18,geographyVersion:1,player,worldMode:'overworld',worldName:'Runalis',worldRegionId:'hearthmereFrontier'
    }}});
  });
  injectDelays=true;
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('[data-load="artReview"]').click();
  return errors;
}

function heldLoad(){
  const entry={requested:false};
  entry.promise=new Promise(resolve=>entry.release=resolve);
  return entry;
}

const waitForReady=page=>page.waitForFunction(()=>window.artReviewGame?.()?.started&&
  !document.querySelector('#loadingScreen.active'));

async function verifyPanning(page){
  const result=await page.evaluate(async()=>{
    const {drawVeyreignSurfaceGround}=await import('/src/veyreignSurfaceArt.js');
    const {veyreignPoint}=await import('/src/veyreignSurfaceLayout.js');
    const {asset}=await import('/src/spriteArt.js');
    const {orrakaiArtReady}=await import('/src/orrakaiRenderer.js');
    const c=document.createElement('canvas');c.width=850;c.height=670;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.imageSmoothingEnabled=false;
    const world=artReviewGame().world;
    const focus=veyreignPoint(-8,-12);
    // An unadorned cobble patch, the flagstone processional walk and a burial bed.
    const samples=[veyreignPoint(-9,-8),veyreignPoint(0,-7),veyreignPoint(-16,-14)];
    const read=(dx,dy)=>{
      const camera={x:focus.x-c.width/2+dx,y:focus.y-c.height/2+dy};
      ctx.clearRect(0,0,c.width,c.height);
      drawVeyreignSurfaceGround(ctx,world,camera);
      return samples.map(({x,y})=>Array.from(ctx.getImageData(x-Math.round(camera.x)-10,y-Math.round(camera.y)-10,20,20).data));
    };
    const first=read(0,0),second=read(13.75,27.25),third=read(-34.5,11.25);
    return {
      differences:first.map((patch,i)=>patch.reduce((diff,v,j)=>Math.max(diff,Math.abs(v-second[i][j]),Math.abs(v-third[i][j])),0)),
      raster:first.every(patch=>new Set(patch).size>12),
      atlases:asset('terrain-core').ready&&orrakaiArtReady()
    };
  });
  // Engines may round a blended channel by one unit between canvas reads.
  assert(result.raster&&result.atlases&&result.differences.every(channelDelta=>channelDelta<=1),JSON.stringify(result));
}

(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch(engine===chromium?{channel:'msedge',headless:true}:{headless:true});
    try{
      const context=await browser.newContext({...devices['iPhone 13'],viewport:{width:844,height:390}});
      const page=await context.newPage();
      const delays=new Map([terrain,architecture,civic,background].map(path=>[path,heldLoad()]));
      const errors=await stage(page,delays);
      const loading=page.locator('#loadingScreen.active');
      await loading.waitFor();
      await page.waitForFunction(()=>!!window.artReviewGame?.()?.world);
      await page.waitForTimeout(250);
      assert.equal(await page.evaluate(()=>artReviewGame().started),false);
      assert(await loading.isVisible());
      for(const path of [terrain,architecture,civic,background])assert(delays.get(path).requested,path);
      delays.get(terrain).release();
      delays.get(architecture).release();
      await page.waitForTimeout(250);
      assert(await loading.isVisible(),'A delayed civic atlas keeps the preview covered');
      delays.get(civic).release();
      await waitForReady(page);
      // Unused background art remains held when the finished world is visible.
      await verifyPanning(page);
      assert.deepEqual(errors,[]);
      delays.get(background).release();
      await context.close();
      console.log(`PASS ${engine.name()} mobile viewport: delayed scene art stayed covered, unused art did not delay entry, and all three sampled textures stayed fixed through camera pans`);

      const missing=await browser.newPage();
      const missingErrors=await stage(missing,new Map(),new Set([civic]));
      await waitForReady(missing);
      assert.deepEqual(missingErrors,[]);
      await missing.close();
      console.log(`PASS ${engine.name()}: a terminal missing atlas leaves the rest of the save playable`);
    }finally{await browser.close();}
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
