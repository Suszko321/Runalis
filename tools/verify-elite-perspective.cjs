const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
(async()=>{
 const browser=await chromium.launch({channel:process.env.RUNALIS_BROWSER||'msedge'});
 try{
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto((process.env.RUNALIS_URL||'http://127.0.0.1:8768')+'/');
  const report=await page.evaluate(async()=>{
   const {createPlayer,chooseClass}=await import('./src/player.js');
   const {createOrbit}=await import('./src/orbitCamera.js');
   const {drawThirdPerson}=await import('./src/perspectiveView.js');
   const {prepareWorldArt}=await import('./src/worldArtLoading.js');
   const {ELITE_MODIFIERS}=await import('./src/encounterData.js');
   const canvas=document.createElement('canvas');canvas.width=800;canvas.height=450;
   const ctx=canvas.getContext('2d',{willReadFrequently:true}),p=createPlayer('Review');
   chooseClass(p,'gravecaller');Object.assign(p,{x:880,y:880,dirX:0,dirY:-1,hp:200});
   const w={mode:'overworld',width:60,height:60,objects:[],enemies:[],effects:[],drops:[],
    tiles:Array.from({length:60},()=>Array.from({length:60},()=>({passable:true,biome:'grass'})))};
   const g={player:p,world:w,canvas,ctx,keys:new Set(),input:{shoulderView:true},orbit:createOrbit()};
   const enemy={id:'example',name:'Grave Watch',x:880,y:680,hp:100,maxHp:150,kind:'hollowling',archetype:'hollowling',dirX:0,dirY:1,r:15};
   w.enemies=[enemy];
   const glyphs=[],paint=ctx.drawImage.bind(ctx);
   ctx.drawImage=(image,...args)=>{
    if(image.width===11&&image.height===11)glyphs.push(image.toDataURL());
    paint(image,...args);
   };
   const labels=[],write=ctx.fillText.bind(ctx);
   ctx.fillText=(s,...args)=>{labels.push(s);write(s,...args);};
   const render=()=>{glyphs.length=labels.length=0;if(!drawThirdPerson(g))throw Error('Missing perspective view');};
   g.orbit.firstPerson=true;
   await prepareWorldArt(render);
   const instant=performance.now();
   Object.defineProperty(performance,'now',{value:()=>instant});
   const panel=document.createElement('canvas');panel.width=1280;panel.height=1080;
   const out=panel.getContext('2d');
   const ids=Object.keys(ELITE_MODIFIERS),samples=[];
   function compare(before,after){
    let n=0;
    for(let i=0;i<before.length;i+=4)
     if(Math.abs(before[i]-after[i])+Math.abs(before[i+1]-after[i+1])+Math.abs(before[i+2]-after[i+2])>22)n++;
    return n;
   }
   for(let view=0;view<2;view++){
    g.orbit.firstPerson=!view;
    for(const [i,id] of ids.entries()){
     enemy.eliteModifier=null;enemy.eliteModifiers=[];enemy.eliteGuardActive=false;enemy.eliteHealing=false;
     enemy.y=687;render();
     const before=ctx.getImageData(255,118,290,220).data;
     enemy.eliteModifiers=[id];enemy.eliteModifier=id;
     enemy.eliteGuardActive=id==='bulwark';enemy.eliteGuardX=0;enemy.eliteGuardY=1;
     enemy.eliteHealing=id==='regenerator';enemy.networkPresentation={eliteState:{healProgress:.79,guardCharge:2}};
     render();
     const pixels=compare(before,ctx.getImageData(255,118,290,220).data);
     if(!view)out.drawImage(canvas,240,35,320,360,i%4*320,Math.floor(i/4)*360,320,360);
     enemy.y=350;render();
     const read=glyphs.length===1&&!labels.some(s=>s.includes(ELITE_MODIFIERS[id].name));
     const glyph=glyphs[0];
     samples.push({id,view,pixels,read,glyph});
    }
   }
   w.enemies=[['freezer','artillery','waller'],['regenerator','shocker'],['vortex','molten']].map((ids,i)=>({...enemy,
    id:'group'+i,x:880+(i-1)*185,y:395,eliteHealing:false,eliteModifier:ids[0],eliteModifiers:ids}));
   g.orbit.firstPerson=true;render();
   out.drawImage(canvas,0,0,800,450,0,720,640,360);
   const stacked=glyphs.slice();
   g.orbit.firstPerson=false;render();
   out.drawImage(canvas,0,0,800,450,640,720,640,360);
   const hazards=document.createElement('canvas');hazards.width=1280;hazards.height=1080;
   const output=hazards.getContext('2d');
   w.networkGuest=true;
   const testKinds=['waller','shocker','artillery','vortex','freezer','shatter','molten','moltenDeath','bulwark','collapse','chamber','regenerator'];
   const phases=[];
   for(const [index,kind] of testKinds.entries()){
    const modifier=({shatter:'freezer',moltenDeath:'molten',collapse:'vortex',chamber:'waller'})[kind]||kind;
    const e={...enemy,x:p.x,y:p.y-220,eliteModifiers:[modifier],eliteModifier:modifier,eliteHealing:kind==='regenerator',
     networkPresentation:{eliteState:{healProgress:.83,guardCharge:1}}};
    w.enemies=[e,{...e,x:p.x+103,y:e.y+45,id:'ally',eliteModifier:null,eliteModifiers:[],eliteHealing:false}];
    const h={kind,x:p.x,y:p.y-81,owner:e,age:.75,warning:1,duration:.5,radius:100,tracking:.2,locked:true,tier:3,opening:'south'};
    if(kind==='shocker')h.geometry={shape:'line',x:e.x,y:e.y,endX:p.x,endY:p.y+60,width:24};
    if(kind==='bulwark')h.geometry={shape:'cone',x:e.x,y:e.y,angle:Math.PI/2,halfAngle:.9,radius:240};
    w.networkPresentation={eliteEncounters:{actors:[p],hazards:kind==='regenerator'?[]:[h]}};
    for(const active of [false,true]){
     h.age=active?1.14:.76;
     if(kind==='regenerator'&&active){e.eliteHealing=false;e.networkPresentation.eliteState={healReleased:true,healReleaseProgress:.4};}
     g.orbit.firstPerson=!active;
     render();phases.push(labels.slice());
     if(active)output.drawImage(canvas,0,0,800,450,index%3*426,Math.floor(index/3)*270,426,270);
    }
   }
   const portrait=document.createElement('canvas');
   portrait.width=canvas.width=390;portrait.height=canvas.height=844;
   w.networkGuest=false;w.enemies=[enemy];enemy.eliteModifiers=['regenerator','freezer'];enemy.eliteModifier='regenerator';
   enemy.y=650;enemy.eliteHealing=false;enemy.eliteGuardActive=false;
   g.orbit.firstPerson=false;render();
   portrait.getContext('2d').drawImage(canvas,0,0);
   const mobile=glyphs.length;
   const {drawEncounterEnemy}=await import('./src/render.js');
   const classicIds=[...ids,'swift','frozen','burning','vampiric','summoner','fleeing','blink','armoured','charger','poisoned'];
   canvas.width=900;canvas.height=480;
   ctx.fillStyle='#3f4036';ctx.fillRect(0,0,900,480);glyphs.length=0;
   for(const [i,id] of classicIds.entries()){
    const e={...enemy,x:75+i%6*150,y:130+Math.floor(i/6)*160,eliteModifier:id,eliteModifiers:[]};
    drawEncounterEnemy(ctx,e,w,{x:0,y:0});
   }
   const classic=new Set(glyphs).size;
   return {samples,stacked,phases,mobile,classic,classicPng:canvas.toDataURL(),portrait:portrait.toDataURL(),hazards:hazards.toDataURL(),png:panel.toDataURL()};
  });
  fs.mkdirSync('tmp/elite-review',{recursive:true});
  fs.writeFileSync('tmp/elite-review/classic.png',Buffer.from(report.classicPng.split(',')[1],'base64'));
  fs.writeFileSync('tmp/elite-review/views.png',Buffer.from(report.png.split(',')[1],'base64'));
  fs.writeFileSync('tmp/elite-review/hazards.png',Buffer.from(report.hazards.split(',')[1],'base64'));
  fs.writeFileSync('tmp/elite-review/portrait.png',Buffer.from(report.portrait.split(',')[1],'base64'));
  console.log(report.stacked.length,report.phases.length,'hazard phases');
  assert(report.phases[4].some(s=>s.includes('Locked')));
  assert(report.phases[22].some(s=>s.includes('Healing')));
  assert.deepEqual(errors,[]);
  assert.equal(report.samples.length,16);
  assert(report.samples.every(s=>s.read&&s.pixels>20));
  assert.equal(new Set(report.samples.map(s=>s.glyph)).size,8);
  assert.equal(report.stacked.length,7);
  for(const sample of report.samples.filter(s=>s.view===0&&s.id!=='bulwark'))assert(report.stacked.includes(sample.glyph),sample.id);
  assert.equal(report.mobile,2);
  assert.equal(report.classic,18);
  console.log('PASS first-person and shoulder icons, distant stacks, classic and portrait');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
