const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,webkit,devices}=require(path.join(process.env.RUNALIS_NODE_MODULES,'playwright'));
const root=path.resolve(__dirname,'..');
const mime={'.js':'text/javascript','.json':'application/json','.png':'image/png','.webp':'image/webp'};

async function verify(browser,mobile){
 const page=await browser.newPage(mobile?{...devices['iPhone 13'],viewport:{width:390,height:844}}:{viewport:{width:960,height:720}});
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route('http://runalis-road.test/**',route=>{
  const url=new URL(route.request().url());
  if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}canvas{display:block}</style><canvas></canvas>'});
  const file=path.resolve(root,'.'+url.pathname);
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
  return route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
 });
 await page.goto('http://runalis-road.test/');
 const result=await page.evaluate(async()=>{
  const {drawRoadSurface}=await import('/src/roadSurfaceArt.js');
  const {createContinentalWorld}=await import('/src/continentWorld.js');
  const {drawContinentalGround}=await import('/src/continentRenderer.js');
  const {draw}=await import('/src/render.js');
  const {createPlayer,chooseClass}=await import('/src/player.js');
  const {prepareWorldArt}=await import('/src/worldArtLoading.js');
  const context=(width,height)=>{
   const canvas=document.createElement('canvas');Object.assign(canvas,{width,height});
   return canvas.getContext('2d',{willReadFrequently:true});
  };
  const equals=(a,b)=>a.every((v,i)=>v===b[i]);
  const pixels=(ctx,x,y,w,h)=>ctx.getImageData(x,y,w,h).data;
  const main={id:'main',width:124,points:[[0,220],[540,220]]};
  const spur={id:'spur',width:58,points:[[90,86],[246,220]]};
  const diagonal={id:'diagonal',width:94,roadClass:'provincial',points:[[400,70],[284,220],[438,390]]};
  const tiles=Array.from({length:20},()=>Array.from({length:24},()=>({passable:true,biome:'grass'})));
  tiles[6][9]={passable:false,biome:'wall'};
  tiles[7][9]={passable:true,bridge:true};
  tiles[6][10]={passable:true,connector:'steps'};
  const roads=(routes,ox=0,oy=0,size=512)=>{
   const ctx=context(size,size);
   drawRoadSurface(ctx,{terrainFeatures:{roads:routes},tiles},ox,oy,size);
   return ctx;
  };
  const joined=roads([main,spur,diagonal]);
  const reverse=roads([diagonal,spur,main]);
  const shifted=roads([main,spur,diagonal],128,128,384);
  const junction=pixels(joined,224,175,39,72);
  const solid=junction.every((v,i)=>i%4!==3||v===255);
  const crackCount=pixels(joined,0,0,512,512).filter((v,i,a)=>i%4===0&&v===81&&a[i+1]===75&&a[i+2]===61).length;

  const world=createContinentalWorld(), player=createPlayer('Road review');
  chooseClass(player,'oathkeeper');
  const first=context(512,480),second=context(512,480);
  const cameraA={x:640*32-576,y:399*32-240},cameraB={x:cameraA.x+192,y:cameraA.y+16};
  await prepareWorldArt(()=>{drawContinentalGround(first,world,cameraA);drawContinentalGround(second,world,cameraB);});
  const stableAcrossBorder=equals(pixels(first,192,16,320,464),pixels(second,0,0,320,464));
  window.previewRoad=async(x,y)=>{
   const canvas=document.querySelector('canvas');
   canvas.width=innerWidth;canvas.height=innerHeight;
   Object.assign(player,{x:x*32,y:y*32});
   const camera={x:Math.round(player.x-canvas.width/2),y:Math.round(player.y-canvas.height/2)};
   world.continentRuntime.activate([player],player,true);
   await prepareWorldArt(()=>draw(canvas.getContext('2d'),world,player,camera));
  };
  return {
   solid,crackCount,stableAcrossBorder,
   sameOrder:equals(pixels(joined,0,0,512,512),pixels(reverse,0,0,512,512)),
   sameChunk:equals(pixels(joined,128,128,384,384),pixels(shifted,0,0,384,384)),
   respectsFeatures:[[300,210],[300,244],[326,210]].every(([x,y])=>pixels(joined,x,y,1,1)[3]===0)
  };
 });
 assert(result.crackCount>15,result);
 for(const key of ['solid','sameOrder','sameChunk','respectsFeatures','stableAcrossBorder'])assert(result[key],key);
 const preview=process.env.RUNALIS_ROAD_PREVIEW_DIR;
 for(const [name,x,y] of [['hollow-crossing',31,41],['orchard-crossing',96,80],['pilgrim-fork',265,100],['eastwatch',604,384]]){
  await page.evaluate(([x,y])=>window.previewRoad(x,y),[x,y]);
  if(preview)await page.locator('canvas').screenshot({path:path.join(preview,`${mobile?'mobile':'desktop'}-${name}.png`)});
 }
 assert.deepEqual(errors,[]);
 await page.close();
 console.log(`PASS ${mobile?'mobile WebKit':'desktop Edge'} road unions, cracks, protected terrain, chunk stitching and Eastwatch panning.`);
}

(async()=>{
 const edge=await chromium.launch({channel:'msedge',headless:true});
 try{await verify(edge,false);}finally{await edge.close();}
 const mobile=await webkit.launch({headless:true});
 try{await verify(mobile,true);}finally{await mobile.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
