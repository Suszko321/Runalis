// Exercise the real shoulder render pass in an isolated scene. No profiles or
// saves are mutated. A nearer-than-player enemy must affect the final pixels.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.RUNALIS_PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const browser=await chromium.launch({channel:process.env.RUNALIS_BROWSER||'msedge'});
 try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto((process.env.RUNALIS_URL||'http://127.0.0.1:8768')+'/');
  await page.waitForFunction(()=>document.querySelector('#profileList')?.childElementCount);
  const report=await page.evaluate(async()=>{
   const {createPlayer,chooseClass}=await import('/src/player.js');
   const {createOrbit,cameraFrame}=await import('/src/orbitCamera.js');
   const {drawThirdPerson}=await import('/src/perspectiveView.js');
   const {prepareWorldArt}=await import('/src/worldArtLoading.js');
   const canvas=document.createElement('canvas');canvas.width=800;canvas.height=450;
   const ctx=canvas.getContext('2d'),p=createPlayer('Observer');
   chooseClass(p,'gravecaller');Object.assign(p,{x:480,y:480,dirX:0,dirY:-1,hp:200});
   const w={mode:'dungeon',width:34,height:34,objects:[],enemies:[],effects:[],drops:[],
    tiles:Array.from({length:34},(_,j)=>Array.from({length:34},(_,i)=>
     i<9||i>20||j<6||j>22?{passable:false,biome:'wall'}:{passable:true,biome:'grass'}))};
   const g={player:p,world:w,canvas,ctx,keys:new Set(),input:{},orbit:createOrbit()};
   g.orbit.hint=0;
   const draw=()=>{if(!drawThirdPerson(g))throw Error('Missing WebGL');};
   await prepareWorldArt(draw);
   const foe={id:'visible',name:'',kind:'basicBeast',archetype:'basicBeast',x:548,y:528,radius:10,hp:80,maxHp:80,xp:0};
   w.enemies=[foe];await prepareWorldArt(draw);w.enemies=[];
   const {spellMeshes}=await import('/src/spellMeshes.js');
   function measure(){
    const result={ghost:0,clay:0,thorn:0,art:0,maxReach:0,maxZ:0,minZ:Infinity};
    spellMeshes(g,{batch(canvas){return {face(a,b,c,d,u,v){
     for(const [,y,z] of [a,b,c,d]){
      result.maxReach=Math.max(result.maxReach,p.y-y);
      if(!Number.isFinite(z))throw Error('Non-finite height');
      result.maxZ=Math.max(result.maxZ,z);result.minZ=Math.min(result.minZ,z);
     }
     if(canvas.width===8&&canvas.height===3){
      if(v<1/3)result.ghost++;else if(v<2/3)result.clay++;
     }else if(canvas.width===4&&Math.floor(v*canvas.height)===7)result.thorn++;
     else if(canvas.solidColors){
      // A six-faced body must have both depth and height. The material
      // channels contain a single RGB value for each complete face.
      if(!Number.isFinite(u+v)||arguments[6]!==u||arguments[7]!==v)throw Error('Textured skill fragment');
      result.art++;
     }
    }}}},{light(){}});
    return result;
   }
   p.activeChannel={profile:'host',range:220,dirX:0,dirY:-1,elapsed:.6,abilityId:'gravecallerMurmuringHost'};
   const host=measure();p.activeChannel=null;
   const urn={kind:'combatTechnique',abilityId:'gravecallerFuneralUrn',profile:'urn',x:p.x,y:p.y-12,
    endX:p.x,endY:p.y-185,ttl:.325,age:.325};
   w.effects=[urn];
   const flight=measure();
   urn.age=.6;urn.ttl=.05;
   const landing=measure();
   for(const kind of ['waterTorrent','thornbinderThornLash']){
    w.effects=[{kind,x:p.x,y:p.y-8,dirX:0,dirY:-1,range:192,width:28,age:.21,ttl:.08}];
    const late=measure();
    if(late.minZ<10||late.maxZ<32||late.maxReach<176)throw Error(kind+' fell short '+JSON.stringify(late));
   }
   w.effects=[{kind:'abilityPresentation',abilityId:'thornbinderThornLash',subclassId:'petalknight',
    particleShape:'leaf',colors:['#eb8399','#ffc6a8','#974555'],x:p.x,y:p.y,age:.2,ttl:.55}];
   const petals=measure();
   const stormVisual={owner:p,radius:125,active:true,elapsed:2,startedAt:0};
   w.effects=['behind','front'].map(layer=>({kind:'subclassAbility',subclassId:'petalknight',geometry:'petalStorm',
    x:p.x-800,y:p.y,ttl:7,age:2,stormVisual,layer}));
   const storm=measure();
   if(storm.maxZ<42||storm.thorn||storm.art<300)throw Error('Petal Storm did not follow caster '+JSON.stringify(storm));
   if(!host.ghost||host.minZ<10||host.maxZ<=43||flight.clay<64||flight.maxZ<80||
      landing.maxZ>flight.maxZ-25||petals.thorn||!petals.art)
    throw Error(JSON.stringify({host,flight,landing,petals}));
   w.effects=[];
   const area=cameraFrame(g).project(foe.x,foe.y,18);
   const sample=()=>ctx.getImageData(Math.round(area.x)-36,Math.round(area.y)-34,72,47).data;
   function changed(a,b){
    let n=0;
    for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>45)n++;
    return n;
   }
   draw();const empty=sample();
   w.enemies=[foe];draw();
   const occupied=sample();
   p.abilityCharge={active:true,progress:.9,level:2,aimX:0,aimY:-1,abilityId:'graveSpark'};
   draw();const charging=sample();
   w.enemies=[];draw();
   const seenCharging=changed(charging,sample());
   p.abilityCharge=null;
   w.enemies=[{...foe,archetype:'basicBeast',kind:'unregisteredVariant'}];
   draw();const fallback=changed(empty,sample());
   w.enemies=Array.from({length:104},(_,i)=>({...foe,id:'crowd'+i,x:366+(i%13)*18,y:410-Math.floor(i/13)*19}));
   draw();
   const pages=g.orbit.renderer.pages;
   const counts=pages.map(ctx=>{
    const pixels=ctx.getImageData(0,0,1024,1024).data;
    let n=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>128)n++;
    return n;
   });
   // At eye height the centre should show open space until a target approaches.
   // A charge must not hide that target or remove the equipped hand.
   g.orbit.firstPerson=true;g.orbit.yaw=0;
   w.enemies=[];draw();
   const hand=()=>ctx.getImageData(560,340,160,109).data;
   const centre=()=>ctx.getImageData(350,190,100,100).data;
   const exploring=hand();
   p.abilityCharge={active:true,progress:.9,level:2,aimX:0,aimY:-1,abilityId:'graveSpark'};
   draw();const casting=hand(),unoccupied=centre();
   w.enemies=[{...foe,x:p.x,y:p.y-72}];draw();
   const results={seen:changed(empty,occupied),fallback,seenCharging,counts,
    firstPersonEnemy:changed(unoccupied,centre()),firstPersonHand:changed(exploring,casting)};

   // Compare the same strip of sky through a pine in front of, alongside
   // and behind the player. A foreground tree must leave the view clear.
   g.orbit.firstPerson=false;p.abilityCharge=null;
   const forest=g.world={...w,mode:'overworld',enemies:[],
    tiles:w.tiles.map(row=>row.map(()=>({passable:true,biome:'grass'})))};
   const tree={kind:'pine',x:p.x+26,y:p.y-46,size:1.15};
   const strip=()=>ctx.getImageData(345,36,110,80).data;
   await prepareWorldArt(draw);
   const clear=strip();
   forest.echorynTreeBuckets=new Map([['0,0',[tree]]]);
   await prepareWorldArt(draw);
   const ahead=changed(clear,strip());
   tree.y=p.y-9;draw();
   const beside=changed(clear,strip());
   tree.y=p.y+150;draw();
   const behind=changed(clear,strip());
   if(g.orbit.range!==180)throw Error('tree shortened camera distance');
   forest.echorynTreeBuckets.clear();
   forest.objects=[{...tree,kind:'worldDressing',propType:'continentPine',
    id:'forest-pine',y:p.y-46,decorative:true,interactable:false,artWidth:125,artHeight:190}];
   draw();const pine=changed(clear,strip());
   forest.objects[0].y=p.y+150;draw();
   return {...results,ahead,beside,behind,pine,nearPine:changed(clear,strip())};
  });
  assert.deepEqual(errors,[]);
  assert(report.seen>40&&report.fallback>40&&report.seenCharging>40,JSON.stringify(report));
  assert(report.counts.length>=2&&report.counts.every(x=>x>100),JSON.stringify(report));
  assert(report.firstPersonEnemy>100&&report.firstPersonHand>100,JSON.stringify(report));
  assert(report.ahead>1000&&report.beside>report.ahead*.12&&report.beside<report.ahead*.88,JSON.stringify(report));
  assert(report.pine>1000&&report.behind<10&&report.nearPine<10,JSON.stringify(report));
  console.log('PASS forest visibility, host, urn, petals, foreground enemy, charge visibility and crowd overflow',report);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
