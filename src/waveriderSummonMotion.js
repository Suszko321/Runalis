import {motionActor,facingInView} from './creatureMotion.js';
// Transient presentation only. The simulation samples travel once; rendering
// never advances a gait or changes an actor, including in split-screen views.
const motions=new WeakMap();
// Contact holds retain their quarter-cycle weight; new passing steps fill the
// transition on each side. Adding detail never increases the footfall rate.
const gait=[0,6,1,1,1,6,0,7,2,2,2,7];
const floating=[0,1,0,2];
const wrap=n=>((n%1)+1)%1;
const supported=s=>s?.kind==='reefGolem'||s?.kind==='seaNymph';
function state(s){
  let m=motions.get(s);
  if(!m){m={phase:0,moving:false,settle:0,facing:s.dirX<0?-1:1,turn:0,nextFacing:0};motions.set(s,m);}
  return m;
}

export function beginWaveriderMotion(s){
  if(!supported(s))return null;
  state(s);
  return {x:s.x,y:s.y,attackStamp:s.attackAnimationUntil||0};
}

export function finishWaveriderMotion(s,before,dt){
  if(!before||!(dt>0))return;
  const m=state(s),step=Math.min(.05,dt);
  const distance=Math.hypot(s.x-before.x,s.y-before.y);
  const recalled=distance>Math.max(24,step*1600);
  const travelling=s.moving&&distance>step*8&&!recalled;
  if(travelling){
    // Two deliberate footfalls per cycle. Shorter fragments have a quicker
    // gait; catch-up sprinting cannot race through the leg poses.
    const stride=s.reefFragment?144:164,maxRate=s.reefFragment?1.35:1.1;
    m.phase=wrap(m.phase+Math.min(distance/stride,step*maxRate));
    m.settle=.1;m.moving=true;
  }else{
    m.settle=recalled?0:Math.max(0,m.settle-step);
    m.moving=m.settle>0;
    if(!m.moving)m.phase=0;
  }
  // Keep a stable side on vertical paths and ignore brief sideways corrections.
  const desired=Math.abs(s.dirX||0)>=.25?Math.sign(s.dirX):m.facing;
  const attacked=(s.attackAnimationUntil||0)>before.attackStamp;
  if(desired===m.facing){m.turn=0;m.nextFacing=0;}
  else if(attacked){m.facing=desired;m.turn=0;m.nextFacing=0;}
  else{
    if(m.nextFacing!==desired){m.nextFacing=desired;m.turn=0;}
    m.turn+=step;
    if(m.turn>=.08){m.facing=desired;m.turn=0;m.nextFacing=0;}
  }
}

export function waveriderMotionPose(s,now=performance.now()/1000){
  const m=motions.get(motionActor(s)),review=typeof s.reviewAnimation==='string';
  const time=Math.max(0,Number(s.reviewAnimationTime)||0);
  const moving=review?['walk','run'].includes(s.reviewAnimation):m?m.moving:!!s.moving;
  let frame=0;
  if(s.kind==='seaNymph'){
    // The approved floating idle is also her glide. Starting/stopping travel
    // does not reset it or switch to an exaggerated, accelerated stride loop.
    frame=review?(moving?1+Math.floor(time/.6)%2:0):floating[Math.floor(now*4)%4];
  }else if(moving){
    // Network projections may have only the legacy clock. Convert its five
    // ticks per second back to seconds; local actors use measured travel.
    const phase=review?wrap(2/12+time*(s.reefFragment?1.2:.9))
      :m?m.phase:wrap((Number(s.walkTime)||0)/5*(s.reefFragment?1.2:.9));
    frame=gait[Math.floor(phase*gait.length)];
  }
  return {frame,moving,facing:review?(s.dirX<0?-1:1):facingInView(s,m?.facing||(s.dirX<0?-1:1))};
}
