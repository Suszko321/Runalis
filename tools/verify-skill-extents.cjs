// Run against the local root application. Measure submitted solids, including
// their tips, since a non-empty mesh alone cannot detect a cropped spell.
const {chromium}=require(process.env.RUNALIS_PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({channel:process.env.RUNALIS_BROWSER||'msedge'});
 try{
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/src/main.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
  await page.goto((process.env.RUNALIS_URL||'http://127.0.0.1:8768')+'/');
  const result=await page.evaluate(async capture=>{
   const {createDungeonWorld}=await import('/src/dungeonSystem.js');
   const {createPlayer,chooseClass}=await import('/src/player.js');
   const {spellMeshes}=await import('/src/spellMeshes.js');
   const {drawEncounterEnemy}=await import('/src/render.js');
   const {drawThirdPerson}=await import('/src/perspectiveView.js');
   const {createOrbit}=await import('/src/orbitCamera.js');
   const {prepareWorldArt}=await import('/src/worldArtLoading.js');
   const {drawVeyreignBat,royalBeastScale}=await import('/src/veyreignArt.js');
   const {storyOutfit}=await import('/src/storyOutfits.js');
   const p=createPlayer('Scale check');
   chooseClass(p,'oathkeeper');
   const w=createDungeonWorld({dungeonId:'castleVeyr',floor:5,playerCount:1});
   const lord=w.enemies.find(e=>e.veyreignLord);
   const {x,y}=lord;
   Object.assign(p,{x,y:y+310,dirX:0,dirY:-1});
   Object.assign(lord,{dirX:0,dirY:1,arenaDormant:false});
   const canvas=document.createElement('canvas');
   canvas.width=800;canvas.height=500;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   const game={world:w,player:p,ctx,canvas,orbit:createOrbit(),input:{},keys:new Set()};
   const frames={};
   function save(name){if(capture)frames[name]=canvas.toDataURL();}
   function bounds(effect,ceiling=Infinity){
    const size={left:Infinity,right:-Infinity,top:-Infinity};
    const batch={face(...args){
     for(const [a,b,z] of args.slice(0,4)){
      if(!Number.isFinite(a+b+z))throw Error('invalid vertex');
      size.left=Math.min(size.left,a-p.x);
      size.right=Math.max(size.right,a-p.x);
      size.top=Math.max(size.top,z);
     }
    }};
    const world={mode:'dungeon',enemies:[],effects:effect?[{x:p.x,y:p.y,age:.1,ttl:.5,...effect}]:[]};
    spellMeshes({player:p,world},{batch:()=>batch},{light(){},ceilingAt:()=>ceiling});
    return size;
   }
   const smite=bounds({kind:'oathkeeperJudgmentSmite',radius:68});
   const vault=bounds({kind:'combatTechnique',classId:'fellhunter',abilityId:'fellhunterVaultingShot',profile:'vault',phase:'impact',dirX:1,dirY:0});
   const shaft={kind:'combatTechnique',profile:'pillar',phase:'impact',radius:95};
   const pillars=[133,214,254,Infinity].map(h=>bounds(shaft,h).top);
   const blade={phase:'orbit',x:p.x,y:p.y-85,dirX:0,dirY:-1};
   const formation={ability:{oathBlades:true},until:performance.now()/1000+90,blades:[blade]};
   p.networkPresentation={techniqueState:{statuses:{oathBlades:formation}}};
   const orbit=bounds();
   formation.ability.oathBladeFamily='sinner';
   blade.y=p.y-95;
   const lowVault=bounds(null,133);
   delete formation.ability.oathBladeFamily;
   Object.assign(blade,{phase:'flight',x:p.x+185,y:p.y-15,dirX:1,dirY:0});
   const flight=bounds();
   blade.phase='return';
   const returning=bounds();
   delete p.networkPresentation;
   const cam={x:x-400,y:y-380};
   function draw(){
    ctx.clearRect(0,0,800,500);
    drawEncounterEnemy(ctx,lord,w,cam,{bodyOnly:true});
   }
   await prepareWorldArt(draw);
   draw();save('human');
   const normal=storyOutfit(lord).scale,offer=storyOutfit({npcId:'veyreignAlistair'}).scale;
   const samples=[];
   const render=async name=>{
    for(const firstPerson of [false,true]){
     game.orbit.firstPerson=firstPerson;
     game.orbit.pitch=.085;game.orbit.eyePitch=-.08;
     await prepareWorldArt(()=>{
      if(!drawThirdPerson(game))throw Error('WebGL unavailable');
     });
     save(name+(firstPerson?'-eye':'-shoulder'));
    }
   };
   await render('human');
   lord.veyreignFeral=true;lord.veyreignTransform=.4;
   const changing=storyOutfit(lord).scale;
   lord.veyreignTransform=2;
   await prepareWorldArt(draw);
   draw();save('changing');
   delete lord.veyreignTransform;
   draw();save('beast');
   const original=ctx.drawImage;
   ctx.drawImage=function(...args){samples.push(args.slice(-4));original.apply(this,args);};
   drawVeyreignBat(ctx,lord,400,380);
   ctx.drawImage=original;
   await render('beast');
   w.effects=[{...shaft,x:x+125,y:y+60,age:.1,ttl:.5}];
   await render('pillar');
   return {smite,vault,pillars,orbit,lowVault,flight,returning,normal,offer,changing,
    size:samples[0],compact:royalBeastScale(390,844),frames};
  },!!process.env.RUNALIS_CAPTURE);
  const {frames,...r}=result;
  for(const [name,data] of Object.entries(frames))require('fs').writeFileSync(process.env.RUNALIS_CAPTURE+'/'+name+'.png',Buffer.from(data.split(',')[1],'base64'));
  console.log(r);
  assert.deepEqual(errors,[]);
  assert(r.smite.top>90&&r.smite.top<110);
  assert(r.vault.right>=120);
  assert.deepEqual(r.pillars,[127,208,248,260]);
  assert(r.orbit.top>=125&&r.orbit.top<133);
  assert(r.lowVault.top>=117&&r.lowVault.top<133);
  for(const travel of [r.flight,r.returning])assert(travel.left>145&&travel.right>205);
  assert.deepEqual([r.normal,r.offer,r.changing],[4/3,4/3,4/3]);
  assert.equal(r.compact,2);
  assert(Math.abs(r.size[2]-448*2/3)<.01&&Math.abs(r.size[3]-320*2/3)<.01);
  console.log('PASS skill volume extents, flight and return, ceiling clearance and Veyreign forms');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
