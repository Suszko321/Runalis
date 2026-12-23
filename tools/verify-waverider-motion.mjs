import assert from 'node:assert/strict';
import {beginWaveriderMotion,finishWaveriderMotion,waveriderMotionPose} from '../src/waveriderSummonMotion.js';
import {createPlayer,chooseClass,migratePlayer} from '../src/player.js';
import {spendSkillTreeNode,selectWaveriderCorePact} from '../src/skillTreeSystem.js';
import {assignAbilityToSlot} from '../src/abilityLoadoutSystem.js';
import {getAbilityMastery} from '../src/abilityMasterySystem.js';
import {selectAbilityMorph} from '../src/abilityMorphSystem.js';
import {useAbility,updateSummons} from '../src/combat.js';
import {WAVERIDER_SUMMONS,getWaveriderSummonChoice} from '../src/waveriderSummonData.js';

const morphs=['base','sunken','cryomancer'];
const actor=(kind='reefGolem',reefFragment=false)=>({kind,reefFragment,x:300,y:300,dirX:1,dirY:0,moving:false});
function step(s,dx,dy,dt=1/60){
  const before=beginWaveriderMotion(s);s.x+=dx;s.y+=dy;
  const snapshot=JSON.stringify(s);finishWaveriderMotion(s,before,dt);
  assert.equal(JSON.stringify(s),snapshot,'motion bookkeeping must not write to actors or saves');
}
const changes=frames=>frames.filter((v,i)=>!i||v!==frames[i-1]);
function planted(frames){
  const distinct=changes(frames);
  for(let i=1;i<distinct.length;i++)assert(!(distinct[i-1]===1&&distinct[i]===2||distinct[i-1]===2&&distinct[i]===1),'opposite strides need a planted passing pose');
  return distinct.filter(frame=>frame===1||frame===2).length;
}

for(const morph of morphs)for(const tier of [1,5,10,20,50])for(const fragment of [false,true]){
  const rates=[];
  for(const fps of [20,30,60,120]){
    const s={...actor('reefGolem',fragment),summonMorph:morph,summonVisualMastery:tier};s.moving=true;
    const frames=[0],speed=fragment?170:145;
    for(let tick=0;tick<fps*2;tick++){
      step(s,speed/fps,0,1/fps);frames.push(waveriderMotionPose(s,tick/fps).frame);
    }
    const count=planted(frames);rates.push(count);
    assert(count>=3&&count<=(fragment?6:5),`deliberate gait expected, got ${count} footfalls in two seconds`);
    assert.deepEqual([...new Set(frames)].sort(),[0,1,2,6,7],'both newly authored passing steps must appear in every gait');
    const pose=waveriderMotionPose(s,2),snapshot=JSON.stringify(s);
    for(let view=0;view<8;view++)assert.deepEqual(waveriderMotionPose(s,200+view),pose,'render calls and wall time must not advance local feet');
    assert.equal(JSON.stringify(s),snapshot);
    step(s,0,0,0);assert.deepEqual(waveriderMotionPose(s,900),pose,'zero simulation time preserves the pose');
    for(let i=0;i<4;i++)step(s,0,0,.05);
    assert.equal(waveriderMotionPose(s).frame,0,'blocked movement settles to planted feet');
    for(let i=0;i<20;i++)step(s,.1,0,.05);
    assert.equal(waveriderMotionPose(s).frame,0,'formation-sized corrections are not walking');
    for(let i=0;i<30;i++)step(s,145/60,0);
    step(s,1200,0);assert.equal(waveriderMotionPose(s).frame,0,'recall teleports reset the gait');
    const burst=[];
    for(let i=0;i<120;i++){step(s,20,0);burst.push(waveriderMotionPose(s).frame);}
    assert(planted(burst)<=(fragment?6:5),'catch-up travel must not create frantic footfalls');
  }
  assert(Math.max(...rates)-Math.min(...rates)<=1,'cadence must be stable across simulation frame rates');
}
console.log('PASS all golem morphs, five stages and fragments: planted steps, bounded cadence, 20/30/60/120fps, blocked movement, correction, recall, catch-up and render invariance');

for(const morph of morphs)for(const tier of [1,5,10,20,50]){
  const s={...actor('seaNymph'),summonMorph:morph,summonVisualMastery:tier};
  for(let tick=0;tick<240;tick++){
    s.moving=tick%60<30;step(s,s.moving?175/60:0,0);
    const now=tick/60,expected=[0,1,0,2][Math.floor(now*4)%4];
    assert.equal(waveriderMotionPose(s,now).frame,expected,'gliding must preserve the approved idle float, including start/stop');
  }
}
{
  const s=actor();s.moving=true;
  step(s,2,0);s.dirX=-.01;s.dirY=1;
  for(let i=0;i<15;i++)step(s,0,2);
  assert.equal(waveriderMotionPose(s).facing,1,'vertical motion preserves the previous side');
  s.dirX=-1;step(s,-2,0,.05);assert.equal(waveriderMotionPose(s).facing,1,'a brief side correction cannot flicker the whole sprite');
  step(s,-2,0,.05);assert.equal(waveriderMotionPose(s).facing,-1);
  const before=beginWaveriderMotion(s);s.dirX=1;s.attackAnimationUntil=1000;finishWaveriderMotion(s,before,.016);
  assert.equal(waveriderMotionPose(s).facing,1,'attacks face their target immediately');
  const projection={...actor(),moving:true};
  const frames=Array.from({length:121},(_,tick)=>{projection.walkTime=tick/60*5;return waveriderMotionPose(projection).frame;});
  assert(planted(frames)<=5,'unstamped network projections convert the legacy fivefold walk clock');
}
console.log('PASS nymph glides retain the idle cycle at every morph/stage; stable turns, immediate attack facing and network clock fallback');

for(const kind of ['reefGolem','seaNymph'])for(const morph of morphs){
  const p=createPlayer('Motion contract');chooseClass(p,'waverider');p.skillState.combat.level=40;
  for(const skill of Object.values(p.skillState.skills))skill.level=40;
  migratePlayer(p);Object.assign(p,{x:650,y:500,spiritAwakened:true,spirit:1000,maxSpirit:1000});
  const spec=WAVERIDER_SUMMONS[kind];
  for(const id of ['hydromancy_root','hydromancy_torrent_initiate','hydromancy_flow_discipline'])assert(spendSkillTreeNode(p,id).ok);
  if(kind==='seaNymph')assert(selectWaveriderCorePact(p,spec.id).ok);
  assert.equal(getWaveriderSummonChoice(p),spec.id);
  getAbilityMastery(p,spec.id,true).level=10;
  if(morph!=='base')assert(selectAbilityMorph(p,spec.id,morph).ok);
  assert(assignAbilityToSlot(p,0,spec.id).ok);
  const w={mode:'dungeon',width:80,height:40,tiles:Array.from({length:40},()=>Array.from({length:80},()=>({passable:true,biome:'grass'}))),objects:[],enemies:[],drops:[],effects:[]};
  let now=performance.now()/1000;
  assert(useAbility(0,p,w,()=>{},now,{combatAimX:1,combatAimY:0,hasAim:true}));
  const s=p.summons[0];Object.assign(s,{x:450,y:500});
  const frames=[],start=s.x;
  for(let i=0;i<180;i++){
    p.x+=190/60;now+=1/60;updateSummons(1/60,p,w,()=>{},now);
    frames.push(waveriderMotionPose(s,i/60).frame);
  }
  assert(s.x>start+100,'production companion AI actually travelled');
  if(kind==='reefGolem'){assert([1,2,6,7].every(frame=>frames.includes(frame)));assert(planted(frames)<=7);}
  else for(let i=0;i<frames.length;i++)assert.equal(frames[i],[0,1,0,2][Math.floor(i/60*4)%4]);
}
console.log('PASS real summon creation and follow updates drive all six parent morphs through the new presentation sampling');
