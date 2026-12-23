const {chromium}=require(process.env.RUNALIS_PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:process.env.RUNALIS_BROWSER||'msedge'});
 try{
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto((process.env.RUNALIS_URL||'http://127.0.0.1:8768')+'/');
  const report=await page.evaluate(async()=>{
   const {drawSummons,drawEncounterEnemy,drawDefeatedActor}=await import('/src/render.js');
   const {createOrbit}=await import('/src/orbitCamera.js');
   const {drawThirdPerson}=await import('/src/perspectiveView.js');
   const {prepareWorldArt}=await import('/src/worldArtLoading.js');
   const {createPlayer,chooseClass}=await import('/src/player.js');
   const {rememberFall,worldFalls}=await import('/src/actorReactions.js');
   const {beginEnemyAttackPresentation,cancelEnemyAttackPresentation}=await import('/src/enemyAttackPresentation.js');
   const {ENEMY_KINDS}=await import('/src/enemyVisualProfiles.js');
   const canvas=document.createElement('canvas');canvas.width=800;canvas.height=450;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   const player=createPlayer('Reactions');chooseClass(player,'gravecaller');
   Object.assign(player,{x:480,y:480,dirX:0,dirY:-1});
   const world={mode:'dungeon',width:36,height:36,objects:[],drops:[],effects:[],enemies:[],
    tiles:Array.from({length:36},()=>Array.from({length:36},()=>({passable:true,biome:'grass'})))};
   const game={canvas,ctx,orbit:createOrbit(),keys:new Set(),input:{shoulderView:true},world,player};
   const draw=()=>{if(!drawThirdPerson(game))throw Error('Missing WebGL');};
   await prepareWorldArt(draw);game.orbit.yaw=0;
   const pets=[
    ...['base','acolyte','deathknight'].flatMap(m=>[['greaterLich',m,'lich'],['lich',m,'skeletonServant',{summonFamily:'boundDead'}]]),
    ['wolf'],['miniDemon'],['vampireBat'],
    ...['lesserHorror','starlessHorror','manyEyedHorror','oldHorror'].map(stage=>['eldritchHorror','base',stage]),
    ...['thornling','thornbeast','elderThornbeast','thornTitan'].flatMap(stage=>['base','fae','petalknight'].map(m=>['thornbeast',m,stage])),
    ...['golem','fairy','hunter'].map(faeSpiritRole=>['thornbeast','fae','thornling',{faeSpiritRole}]),
    ...['base','sunken','cryomancer'].flatMap(m=>[['reefGolem',m],['reefGolem',m,null,{reefFragment:true}],['seaNymph',m]])
   ].map(([kind,summonMorph='base',evolutionStage=kind,extra])=>({kind,summonMorph,evolutionStage,...extra}));
   const enemies=[...ENEMY_KINDS,'bandit'].map(kind=>({kind,archetype:kind}));
   enemies.push({kind:'shieldKnight',name:'Grave Guard',archetype:'shieldKnight'});
   const bosses=['veyrWarden','hollowElk','demonLord','seraphel','zephyrLight','redSealExecutioner','graveMawBear','briarTitan']
    .map(bossType=>({bossType,isBoss:true,kind:'boss',name:bossType,boss:{phase:1}}));
   const native=['batBeast','veyreignFeral','groveMother','orchardCustodian','ironMireForeman'].map(k=>({kind:'brute',[k]:true,isBoss:true}));
   const test=document.createElement('canvas');test.width=test.height=512;
   const pen=test.getContext('2d',{willReadFrequently:true});
   const special=[{lastwatchBoss:true},{lastwatchLane:true},{lastwatchCastellan:true},
    ...['lastStandBastion','forgottenOssuary','unfinishedHour','rootCrownedBehemoth'].map(act2Boss=>({act2Boss})),
    {bellwadeBoss:'sluice'},{bellwadeBoss:'collector'}].map(o=>({kind:'brute',isBoss:!o.lastwatchLane,...o}));
   const all=[...pets,...enemies,...bosses,...native,...special];
   // Explicitly exercise every lazy atlas before sampling a single frame.
   await prepareWorldArt(()=>{
    for(const seed of all){
     const a={...seed,x:240,y:305,hp:90,maxHp:90,dirX:1,dirY:0,summonVisualMastery:10};
     if(pets.includes(seed))drawSummons(pen,player,{x:0,y:0,perspective:true},[a]);
     else drawEncounterEnemy(pen,a,world,{x:0,y:0,perspective:true},{perspective:true,hideNameplate:true});
    }
   });
   const proof=document.createElement('canvas');proof.width=10*140;proof.height=all.length*150;
   const out=proof.getContext('2d');out.fillStyle='#242029';out.fillRect(0,0,proof.width,proof.height);
   let now=800;
   const clock=performance.now;performance.now=()=>now*1000;
   const camera={x:224,y:104,perspective:true},failures=[];
   // Compare all 15 Nymph variants in the real pose atlas with unclipped
   // renders. A cropped head still passes a nonempty or changing-frame check.
   const {SUMMON_VISUAL_MILESTONES}=await import('/src/summonEvolution.js');
   const nymphs=pets.filter(s=>s.kind==='seaNymph').flatMap(seed=>
    SUMMON_VISUAL_MILESTONES.map(summonVisualMastery=>({...seed,summonVisualMastery,x:480,y:360,hp:90,maxHp:90,alive:true,dirY:0})));
   function ink(c,x=0,y=0,w=c.canvas.width,h=c.canvas.height){
    const pixels=c.getImageData(x,y,w,h).data;
    let count=0;
    for(let i=3;i<pixels.length;i+=4)if(pixels[i]>32)count++;
    return count;
   }
   const atlas=game.orbit.renderer.pen;
   // At yaw zero the front face of each packed Nymph is at her world Y.
   // Read just its texture coordinates to exclude the hero and shadows.
   const batch=game.orbit.renderer.pass.batch(atlas.canvas),face=batch.face;
   let cells=[];
   batch.face=function(...args){
    const [a,,,d,u,v,r,b]=args;
    if(a[1]===nymphs[0].y&&d[1]===a[1])cells.push([u,v,r-u,b-v].map(n=>Math.round(n*atlas.canvas.width)));
    return face.apply(this,args);
   };
   pen.runalisPoseAtlas=true;
   for(const firstPerson of [false,true]){
    game.orbit.firstPerson=firstPerson;
    player.summons=nymphs;
    for(const distance of [120,400])for(const [reviewAnimation,reviewAnimationTime] of [
     ['idle',0],['walk',0],['walk',.6],['attack',.06],['cast',.16],['hurt',0]
    ]){
     const expected=[];
     for(const actor of nymphs){
      Object.assign(actor,{y:player.y-distance,dirX:firstPerson?-1:1,reviewAnimation,reviewAnimationTime});
      pen.clearRect(0,0,512,512);
      drawSummons(pen,player,{x:actor.x-256,y:actor.y-256,perspective:true},[actor]);
      const pixels=ink(pen);
      if(!pixels)throw Error('Empty Nymph '+actor.summonMorph);
      expected.push(pixels);
     }
     cells=[];draw();
     if(cells.length!==nymphs.length)throw Error('Missing Nymph cells');
     for(const [i,rect] of cells.entries()){
      const actual=ink(atlas,...rect);
      if(expected[i]!==actual)throw Error('Cropped Nymph '+JSON.stringify({firstPerson,distance,reviewAnimation,reviewAnimationTime,actor:nymphs[i],expected:expected[i],actual}));
     }
    }
   }
   batch.face=face;pen.runalisPoseAtlas=false;player.summons=[];game.orbit.firstPerson=false;
   function image(i,j){
    const {data}=pen.getImageData(0,0,512,512);
    let hash=0,count=0;
    for(let n=3;n<data.length;n+=4)if(data[n]>32){
     hash=(Math.imul(hash,31)+n+data[n-2])|0;count++;
    }
    if(count<14)return 0;
    const scale=all[i].veyreignFeral?.3:all[i].ironMireForeman?.47:all[i].isBoss?.72:.95;
    out.imageSmoothingEnabled=false;
    out.drawImage(test,256-68/scale,256-125/scale,136/scale,148/scale,140*j,i*150,136,148);
    return hash;
   }
   for(const [i,seed] of all.entries()){
    const a={...seed,x:480,y:360,hp:90,maxHp:90,dirX:1,dirY:0,alive:true,level:1,summonVisualMastery:10};
    const owner=pets.includes(seed)?player:null;
    const live=j=>{
     pen.clearRect(0,0,512,512);
     if(owner)drawSummons(pen,player,camera,[a]);
     else drawEncounterEnemy(pen,a,world,camera,{perspective:true,hideNameplate:true});
     return image(i,j);
    };
    const label=[seed.kind,seed.summonMorph,seed.faeSpiritRole||seed.evolutionStage||seed.bossType||seed.act2Boss||seed.bellwadeBoss||Object.keys(seed).at(-1)].join(' ');
    out.fillStyle='#ded09e';out.font='11px system-ui';out.fillText(label,3,i*150+14);
    const idle=live(0);
    now+=.089;
    a.reviewAnimation='walk';a.reviewAnimationTime=.16;a.moving=true;a.walkTime=.65;
    // Displace the original, keeping the camera centred on the same pixel.
    a.x+=12;camera.x+=12;
    if(a.bellwadeBoss){a.bellwadeMoving=true;a.bellwadeStride=12;}
    const walk=live(1);
    a.bellwadeMoving=false;
    a.x-=12;camera.x-=12;
    now+=.09;
    a.reviewAnimation='attack';a.reviewAnimationTime=.245;a.moving=false;
    if(a.bellwadeBoss)a.bellwadeAttack={key:'strike',elapsed:.4,tell:.4,recover:.4,released:true};
    if(a.ironMireForeman)a.ironMireAttack={key:'chain',elapsed:.45,tell:.4};
    if(a.orchardCustodian)a.orchardAttack={elapsed:.5,tell:.4,released:true};
    if(a.groveMother)a.groveAttack={elapsed:.5,tell:.4,released:true};
    if(!owner)beginEnemyAttackPresentation(a,{kind:'swing',time:0,maxTime:.4,x:a.x+50,y:a.y},now);
    const attack=live(2);
    delete a.bellwadeAttack;delete a.ironMireAttack;delete a.orchardAttack;delete a.groveAttack;
    cancelEnemyAttackPresentation(a);delete a.reviewAnimation;
    now+=.4;a.hp=58;a.lastHitAt=now;a.hitFlash=.12;
    const hurt=live(3);
    now+=.055;
    const flinch=live(4);
    now+=.45;a.hitFlash=0;a.dead=true;a.hp=0;a.alive=false;
    rememberFall(world,a,owner);
    const record=worldFalls(world).find(r=>r.actor===a);
    const frames=new Set();
    for(const [k,frac] of [.02,.27,.45,.61,.79].entries()){
     now=record.started+frac*record.duration;
     pen.clearRect(0,0,512,512);
     drawDefeatedActor(pen,record,a,world,camera);
     const hash=image(i,5+k);if(hash)frames.add(hash);
    }
    if(!idle||!walk||!attack||!hurt||!flinch||frames.size<3||idle===attack||idle===walk||idle===hurt&&idle===flinch)
      failures.push({label,i,idle,walk,attack,hurt,flinch,frames:frames.size});
    now+=2;
   }
   const specter={...pets[2],x:480,y:370,hp:0,alive:false,summonVisualMastery:10,dirX:1,dirY:0};
   rememberFall(world,specter,player);
   for(const firstPerson of [false,true]){
    game.orbit.firstPerson=firstPerson;
    const views=new Set();
    for(let j=0;j<4;j++){now+=.077;draw();views.add(game.orbit.renderer.sheet.toDataURL());}
    if(views.size<4)throw Error('Missing perspective fall '+firstPerson);
   }
   // Exercise the player's real visual path, including an eye-level fall.
   const {drawHumanActor}=await import('/src/humanRenderer.js');
   const {cameraFrame}=await import('/src/orbitCamera.js');
   now+=2;
   const heroFrames=new Set(),shoulderFrames=new Set(),heights=new Set();
   player.hp=0;player.dirX=1;player.dirY=0;
   for(let k=0;k<11;k++){
    pen.clearRect(0,0,512,512);drawHumanActor(pen,player,camera,{isPlayer:true});
    heroFrames.add(test.toDataURL());
    game.orbit.firstPerson=false;draw();shoulderFrames.add(game.orbit.renderer.sheet.toDataURL());
    game.orbit.firstPerson=true;heights.add(cameraFrame(game).z);
    now+=.07;
   }
   if(heroFrames.size<9||shoulderFrames.size<9||heights.size<6)throw Error('Player death poses '+[heroFrames.size,shoulderFrames.size,heights.size]);
   performance.now=clock;
   return {count:all.length,failures,proof:proof.toDataURL()};
  });
  if(!fs.existsSync('tmp'))fs.mkdirSync('tmp');
  fs.writeFileSync('tmp/actor-reactions.png',Buffer.from(report.proof.split(',')[1],'base64'));
  assert.deepEqual(errors,[]);assert.deepEqual(report.failures,[]);
  console.log('PASS',report.count,'actors, walk, attack, damage, recovery and defeat renders plus two perspective cameras');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
