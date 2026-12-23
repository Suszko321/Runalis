// Exercise the full base catalogue through the normal cast gate. Review
// gated skills separately from successful casts, without changing saves.
const {chromium}=require(process.env.RUNALIS_PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:process.env.RUNALIS_BROWSER||'msedge'});
 try{
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  await page.goto((process.env.RUNALIS_URL||'http://127.0.0.1:8768')+'/');
  await page.waitForFunction(()=>document.querySelector('#profileList')?.childElementCount);
  const firstPerson=process.argv.includes('--first-person');
  const report=await page.evaluate(async(firstPerson)=>{
   const {createOrbit,steerOrbit}=await import('/src/orbitCamera.js');
   const {createPlayer,chooseClass,migratePlayer}=await import('/src/player.js');
   const {ABILITIES,ITEMS}=await import('/src/data.js');
   const {unlockActiveAbility}=await import('/src/abilityLoadoutSystem.js');
   const {useAbility,updateCombat}=await import('/src/combat.js');
   const {spellMeshes}=await import('/src/spellMeshes.js');
   const {drawThirdPerson}=await import('/src/perspectiveView.js');
   const {applyBloodline}=await import('/src/bloodlineSystem.js');
   const {spendSkillTreeNode,selectWaveriderCorePact}=await import('/src/skillTreeSystem.js');
   const {requiredSkillEquipment}=await import('/src/equipmentBoundSkills.js');
   const {prepareWorldArt}=await import('/src/worldArtLoading.js');
   const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;
   const game={canvas,ctx:canvas.getContext('2d'),keys:new Set(),orbit:createOrbit()};
   game.orbit.firstPerson=firstPerson;
   const report={casts:[],gated:{},errors:[]};
   for(const a of ABILITIES){
    try{
     const p=game.player=createPlayer('Skill review');
     chooseClass(p,a.classId||'oathkeeper');p.skillState.combat.level=33;
     for(const s of Object.values(p.skillState.skills))s.level=33;
     if(a.bloodline)applyBloodline(p,a.bloodline);
     migratePlayer(p);
     if(a.classId==='lightbringer')p.classId=a.classId;
     if(a.summonType==='seaNymph'){
      for(const node of ['hydromancy_root','hydromancy_torrent_initiate','hydromancy_flow_discipline'])spendSkillTreeNode(p,node);
      selectWaveriderCorePact(p,a.id);
     }
     Object.assign(p,{x:480,y:480,spiritAwakened:true,hp:200,maxHp:400,spirit:5000,maxSpirit:5000,stamina:5000,maxStamina:5000});
     const item=requiredSkillEquipment(a);
     if(item&&ITEMS[item])p.equipment[ITEMS[item].slot]=item;
     unlockActiveAbility(p,a.id,{autoAssignEmpty:false});
     p.loadout.abilitySlots=[a.id,null,null,null,null];
     const foe={id:'review',name:'Target',kind:'rat',x:555,y:448,radius:10,hp:100000,maxHp:100000,xp:0};
     const w=game.world={mode:'dungeon',width:34,height:34,tiles:Array.from({length:34},()=>Array.from({length:34},()=>({passable:true,biome:'grass'}))),objects:[],enemies:[foe],effects:[],drops:[]};
     const input=game.input={ability0Held:true};
     const now=performance.now()/1000;
     updateCombat(p,w,{},0,now,()=>{});
     steerOrbit(game,null,1/60,0,0);
     game.orbit.lock=foe;game.orbit.yaw=Math.atan2(75,32);
     steerOrbit(game,null,1/60,-1,0);
     if(Math.abs(input.combatAimX-75/Math.hypot(75,32))>.0001)throw Error('lost aim while strafing');
     if(a.classId==='lightbringer')p.lightbringer={lumens:3};
     if(a.id==='bloodCommunion'){
      const {registerBleedPool}=await import('/src/bleedingSystem.js');
      registerBleedPool(foe,p,{bleeds:[{until:now+5,born:now,power:2}]});
     }
     const log=[];
     const used=useAbility(0,p,w,s=>log.push(s),now,input);
     if(!used){report.gated[a.id]=log.at(-1)||'no cast';continue;}
     const axes=[new Set(),new Set(),new Set()];
     const mesh={face(...args){
      for(const pt of args.slice(0,4))pt.forEach((n,i)=>{
       if(!Number.isFinite(n))throw Error('nonfinite skill geometry');
       axes[i].add(n);
      });
     }};
     const checkMesh=()=>spellMeshes(game,{batch:()=>mesh},{light(){}});
     checkMesh();
     if(!report.casts.length)await prepareWorldArt(()=>drawThirdPerson(game));
     for(let frame=1;frame<=10;frame++){
      steerOrbit(game,null,1/60,1,0);
      updateCombat(p,w,input,1/60,now+frame/60,()=>{});
      if(frame===1||frame===10){
       checkMesh();
       if(!drawThirdPerson(game)||!Number.isFinite(p.x+p.y+input.combatAimX+input.combatAimY))throw Error('invalid frame');
      }
     }
     if(axes.some(values=>values.size<2))throw Error('missing 3D geometry');
     report.casts.push(a.id);
    }catch(e){report.errors.push([a.id,e.stack?.slice(0,220)]);}
   }
   return report;
  },firstPerson);
  console.log(firstPerson?'First-person casts':'Shoulder casts',report.casts.length,report.gated,report.errors.slice(0,6));
  assert.deepEqual(report.gated,{});assert.deepEqual(report.errors,[]);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
