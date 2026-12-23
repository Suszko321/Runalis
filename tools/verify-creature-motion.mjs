import assert from 'node:assert/strict';
import {beginCreatureStep,bindActorView,creaturePose,enemySequence,finishCreatureStep,prepareCreatureStrike} from '../src/creatureMotion.js';
import {beginEnemyAttackPresentation,sampleEnemyAttackPresentation,releaseEnemyAttackPresentation} from '../src/enemyAttackPresentation.js';
import {beginGravecallerMotion,finishGravecallerMotion,gravecallerMotionPose} from '../src/gravecallerSummonMotion.js';
import {beginWaveriderMotion,finishWaveriderMotion,waveriderMotionPose} from '../src/waveriderSummonMotion.js';
import {beginPetalSummonMotion,finishPetalSummonMotion,petalSummonPose} from '../src/petalknightSummonArt.js';

const turn=(s,cos=-1,sin=0)=>bindActorView({...s,dirX:s.dirX*cos+s.dirY*sin,dirY:s.dirY*cos-s.dirX*sin},s,{cos,sin});
const make=kind=>({kind,x:300,y:100,dirX:1,dirY:0,moving:true,hp:99,attackRange:44,attackCooldown:0});
const all=Array.from({length:8},(_,i)=>i);
for(const kind of ['wolf','miniDemon','thornbeast','lich','greaterLich']){
 const ends=[];
 for(const hz of [30,60,120]){
  const s=make(kind),walk=new Set(),attack=new Set();
  for(let i=0;i<hz;i++){
   const m=beginCreatureStep(s);
   s.x+=132/hz;finishCreatureStep(s,m,1/hz);
   const view=turn(s),pose=creaturePose(view);
   assert.equal(pose.frame,creaturePose(s).frame);assert.equal(pose.facing,-1);
   walk.add(pose.frame);
  }
  assert.deepEqual([...walk].sort(),all);ends.push(creaturePose(s).frame);
  for(let i=0;i<hz;i++){
   const m=beginCreatureStep(s);
   s.attackCooldown=Math.max(0,.2-i/hz);
   prepareCreatureStrike(s,0,-42,42,10);
   if(i===Math.round(.2*hz))s.attackAnimationUntil=5;
   finishCreatureStep(s,m,1/hz);
   const view=turn(s,0,1),before=JSON.stringify(s);
   const pose=creaturePose(view);
   if(i===Math.round(.2*hz))assert.equal(pose.frame,12);
   if(pose.frame>=8){attack.add(pose.frame);assert.equal(pose.facing,-1);}
   assert.deepEqual(creaturePose(view),pose);assert.equal(JSON.stringify(s),before);
  }
  assert.deepEqual([...attack],all.map(i=>i+8));assert.equal(creaturePose(s).frame,0);
  const recall=beginCreatureStep(s);s.x+=900;finishCreatureStep(s,recall,1/hz);
  assert.equal(creaturePose(s).frame,0);
 }
 assert.equal(new Set(ends).size,1);
}
for(const [kind,start,end,pose] of [
 ['greaterLich',beginGravecallerMotion,finishGravecallerMotion,gravecallerMotionPose],
 ['reefGolem',beginWaveriderMotion,finishWaveriderMotion,waveriderMotionPose],
 ['thornbeast',beginPetalSummonMotion,finishPetalSummonMotion,petalSummonPose]
]){
 const s=make(kind);if(kind==='thornbeast')Object.assign(s,{summonMorph:'petalknight',evolutionStage:'thornling'});
 const frames=new Set();
 for(let tick=0;tick<90;tick++){
  const old=start(s);s.x+=2;end(s,old,1/60);
  const projected=pose(turn(s));frames.add(projected.frame);
  assert.equal(projected.frame,pose(s).frame);assert.equal(projected.facing,-1);
 }
 assert(frames.size>=3,kind);
}
const e=make('ashWolf'),tell={kind:'bite',maxTime:.4,time:.4,x:e.x+70,y:e.y,recovery:.32};
beginEnemyAttackPresentation(e,tell,1);
const cycle=[];
for(let i=0;i<8;i++){
 if(i===4)releaseEnemyAttackPresentation(e,1.4);
 const view=turn(e);
 const attack=sampleEnemyAttackPresentation(view,i<4?1.05+i*.1:1.44+(i-4)*.08);
 assert.equal(attack.dirX,-1);
 cycle.push(enemySequence(view,attack,0,false));
}
assert.deepEqual(cycle,all.map(i=>i+8));
assert.equal(sampleEnemyAttackPresentation(turn(e),2),null);
console.log('PASS 8 travel and 8 attack frames, 30/60/120 Hz, view rotation, contact, rest, recall and redraw stability');
