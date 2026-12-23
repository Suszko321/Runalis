const {chromium}=require(process.env.RUNALIS_PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({channel:process.env.RUNALIS_BROWSER||'msedge'});
 try{
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto((process.env.RUNALIS_URL||'http://127.0.0.1:8768')+'/');
  const report=await page.evaluate(async()=>{
   const {asset,drawEnemySprite}=await import('/src/spriteArt.js');
   const {drawSummonAsset}=await import('/src/codeAssets.js');
   const {createOrbit}=await import('/src/orbitCamera.js');
   const {drawThirdPerson}=await import('/src/perspectiveView.js');
   const {prepareWorldArt}=await import('/src/worldArtLoading.js');
   const {beginCreatureStep,finishCreatureStep}=await import('/src/creatureMotion.js');
   const {createPlayer,chooseClass}=await import('/src/player.js');
   const names=['lich-acolyte','lich-deathknight','grave-evolution-lich','grave-evolution-lich-specter','grave-evolution-lich-knight',
    ...['bones','lich','imp','thorn','wolf','guard','wraith'].map(k=>'stride-'+k)];
   const canvas=document.createElement('canvas');canvas.width=224;canvas.height=194;
   const pen=canvas.getContext('2d',{willReadFrequently:true});pen.runalisPoseAtlas=true;
   await Promise.all(names.map(n=>asset(n).settled));
   for(const name of names){
    const a=asset(name);
    if(!a.ready||a.image.width%16)throw Error('Missing strip '+name);
    const w=a.image.width/16,h=a.image.height/(name.startsWith('grave-')?4:1);
    const sheet=document.createElement('canvas');sheet.width=a.image.width;sheet.height=a.image.height;
    const ctx=sheet.getContext('2d');ctx.drawImage(a.image,0,0);
    const {data}=ctx.getImageData(0,0,sheet.width,sheet.height);
    for(let i=3;i<data.length;i+=4){
     const x=(i>>2)%w,y=Math.floor((i>>2)/sheet.width)%h;
     if(data[i]&&(data[i]!==255||x===0||y===0||x===w-1||y===h-1))throw Error('Soft or clipped '+name);
    }
   }
   const pets=[
    ['greaterLich','acolyte','lich'],['greaterLich','base','lich'],['greaterLich','deathknight','lich'],
    ['lich','base','skeletonServant'],['thornbeast','base','thornling'],['wolf','base','wolf'],['miniDemon','base','miniDemon']
   ].map(([kind,summonMorph,evolutionStage])=>({kind,summonMorph,evolutionStage}));
   const foes=[{kind:'ashWolf'},{kind:'stalkerWolf'},{kind:'gravebound',name:'Mound Risen'},{kind:'gravebound',name:'Knight'},{kind:'wraith'},{kind:'veyrWraith'}];
   let renders=0;
   for(const unit of [...pets,...foes])for(const dirX of [-1,1])for(const level of unit.summonMorph?[1,5,10,20,50]:[1]){
    const s={...unit,hp:50,maxHp:50,x:0,y:0,dirX,dirY:0,summonVisualMastery:level};
    const frames=new Set();
    for(let i=0;i<16;i++){
     s.reviewAnimation=i<8?'walk':'attack';s.reviewAnimationTime=((i%8)+.5)/16;
     pen.clearRect(0,0,224,194);
     if(unit.summonMorph)drawSummonAsset(pen,s,{},112,156);
     else drawEnemySprite(pen,s,112,156);
     const frame=canvas.toDataURL();
     if(frames.has(frame))throw Error('Duplicate frame '+[unit.kind,unit.summonMorph,level,i]);
     frames.add(frame);renders++;
    }
   }
   canvas.width=800;canvas.height=450;
   const player=createPlayer('Motion');chooseClass(player,'gravecaller');
   Object.assign(player,{x:480,y:480,dirX:0,dirY:-1});
   const s={...pets[0],hp:90,x:480,y:360,dirX:1,dirY:0,moving:true,summonVisualMastery:20};
   player.summons=[s];
   const world={mode:'dungeon',width:36,height:36,objects:[],drops:[],effects:[],enemies:[],
    tiles:Array.from({length:36},()=>Array.from({length:36},()=>({passable:true,biome:'grass'})))};
   const game={canvas,ctx:pen,orbit:createOrbit(),keys:new Set(),input:{shoulderView:true},world,player};
   const draw=()=>{if(!drawThirdPerson(game))throw Error('Missing WebGL');};
   await prepareWorldArt(draw);game.orbit.yaw=0;
   for(const firstPerson of [false,true]){
    game.orbit.firstPerson=firstPerson;
    const frames=new Set();
    for(let i=0;i<8;i++){
     const step=beginCreatureStep(s);s.x+=14;finishCreatureStep(s,step,1/15);s.x-=14;
     draw();
     // The actual pose sheet excludes background scenery, screen location and camera motion.
     frames.add(game.orbit.renderer.sheet.toDataURL());
    }
    if(frames.size!==8)throw Error('Lost motion after camera transform '+frames.size);
   }
   return {atlasCount:names.length,renders};
  });
  assert.equal(report.renders,1312);assert.deepEqual(errors,[]);
  console.log('PASS',report,'plus distinct moving specter frames in shoulder and first person');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
