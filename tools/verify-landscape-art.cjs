// Requires RUNALIS_NODE_MODULES and the 2D development server.
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const assert=require('node:assert/strict');
const url=process.env.RUNALIS_URL||'http://127.0.0.1:8768';

(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    const page=await browser.newPage({reducedMotion:'reduce'}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route(url+'/relief',r=>r.fulfill({contentType:'text/html',body:'<canvas width="832" height="704"></canvas>'}));
    await page.goto(url+'/relief');
    const report=await page.evaluate(async()=>{
      const {sceneryRects,estateRects,provinceRects,material}=await import('/src/highlandArt.js');
      const {landmarkRects}=await import('/src/landmarkArt.js');
      const {prepareWorldArt}=await import('/src/worldArtLoading.js');
      const {drawDungeonRelief}=await import('/src/dungeonRelief.js');
      const canvas=document.querySelector('canvas'),c=canvas.getContext('2d',{willReadFrequently:true});
      const set=['scenery','estate','landmarks','province','road','heath','slabs','river','gorge','arcade','crag'];
      await prepareWorldArt(()=>set.forEach(material));
      for(const name of set)if(!material(name))throw Error('Missing '+name);
      let cutouts=0;
      for(const [key,layout] of [['scenery',sceneryRects],['estate',estateRects],['landmarks',landmarkRects],['province',provinceRects]]){
       const sheet=material(key),seen=[];
       for(const [name,[x,y,w,h]] of Object.entries(layout)){
        if(x<0||y<0||x+w>sheet.width||y+h>sheet.height)throw Error('Out of bounds '+name);
        if(seen.some(([l,t,r,b])=>x<r&&x+w>l&&y<b&&y+h>t))throw Error('Atlas overlap '+name);
        seen.push([x,y,x+w,y+h]);
        c.clearRect(0,0,w,h);
        c.drawImage(sheet,x,y,w,h,0,0,w,h);
        if(!c.getImageData(0,0,w,h).data.some((n,i)=>i%4===3&&n===255))throw Error('Blank cutout '+name);
       }
       cutouts+=seen.length;
      }
      const tiles=Array.from({length:36},(_,j)=>Array.from({length:48},(_,i)=>({
        biome:j<13||i<6||j>27||i===16&&j>19?'wall':'ruin'
      })));
      const world={mode:'dungeon',tiles};
      function render(x,y){
        c.clearRect(0,0,canvas.width,canvas.height);
        drawDungeonRelief(c,world,{x,y});
        return c.getImageData(244-x,211-y,485,456).data;
      }
      // Compare an identical world-space window across both cache boundaries.
      for(const theme of ['grave','mine','thorn','holy','cosmic','demon']){
        world.theme=theme;
        const still=render(0,0),pan=render(113,75);
        if(still.some((value,i)=>value!==pan[i]))throw Error('Camera drift in '+theme);
        if(pan.some((value,i)=>i%4===3&&!value))throw Error('Unpainted terrain in '+theme);
        tiles[16][16].biome='wall';
        const closed=render(113,75);
        if(!closed.some((value,i)=>value!==pan[i]))throw Error('Stale wall in '+theme);
        tiles[16][16].biome='ruin';
        if(render(113,75).some((value,i)=>value!==pan[i]))throw Error('Stale floor in '+theme);
      }
      // Keep wide-screen terrain between fixed-camera frames.
      const {drawTiles,fallbackGroundStats}=await import('/src/terrainRenderer.js');
      const room={mode:'dungeon',theme:'grave',width:96,height:80,tiles:Array.from({length:80},(_,j)=>
        Array.from({length:96},(_,i)=>({biome:(i+j)%13?'ruin':'wall',variant:1})))};
      canvas.width=1366;canvas.height=768;
      const drawGround=()=>drawTiles(c,room,{x:730,y:763});
      await prepareWorldArt(drawGround);
      const warm=fallbackGroundStats(room).builds;
      drawGround();
      if(!warm||fallbackGroundStats(room).builds!==warm)throw Error('Stationary camera rebuilt dungeon chunks');
      return {sheets:set.length,cutouts,warm};
    });
    assert.deepEqual(errors,[]);
    console.log('PASS',report,'six dungeon families, camera alignment and changed tiles');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
