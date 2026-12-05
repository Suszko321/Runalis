// Publish the same motion pose to every camera and to guests, never to saves.
const motions=new WeakMap();
const walk={golem:{stride:195,period:1.44},hunter:{stride:205,period:1.32}};
// Original full-body cells. The Golem's passing pose plants the opposite
// foot, while the Hunter has two distinct contacts around its passing pose.
const gait={golem:[1,1,3,2,2,2,3,1],hunter:[1,1,2,3,3,3,2,1]};
const fairyFlight=[0,3,1,3,0,2];
const fairyPeriod=.96;
function faeSpiritTravelFrame(role,phase){
  const frames=role==='fairy'?fairyFlight:gait[role];
  return frames[Math.floor(phase*frames.length)%frames.length];
}
export function faeSpiritReviewFrame(role,time){
  return faeSpiritTravelFrame(role,Math.max(0,time)/(walk[role]?.period??fairyPeriod));
}

export function beginFaeSpiritMotion(s,world){
  const profile=walk[s.faeSpiritRole];
  if(!profile&&s.faeSpiritRole!=='fairy')return null;
  let motion=motions.get(s);
  if(!motion||motion.world!==world){
    motion={world,phase:0,flap:0,lead:0,settle:0,attack:0,facing:s.dirX<-.25?-1:1,turn:0,nextFacing:0};
    motions.set(s,motion);delete s.faeSpiritPose;
  }
  return {x:s.x,y:s.y,motion,profile,attackStamp:s.attackAnimationUntil||0};
}

export function finishFaeSpiritMotion(s,before,dt){
  if(!before||!(dt>0))return;
  const {motion:m,profile}=before,step=Math.min(.05,dt);
  const dx=s.x-before.x,dy=s.y-before.y,distance=Math.hypot(dx,dy);
  const recalled=distance>Math.max(24,step*900);
  const travelling=s.moving&&distance>step*12&&!recalled;
  if(profile&&travelling){
    m.lead+=distance;
    if(m.lead>=5){
      m.phase=(m.phase+Math.min(distance/profile.stride,step/profile.period))%1;
      m.settle=.12;
    }
  }else{
    m.lead=0;
    m.settle=recalled?0:Math.max(0,m.settle-step);
    if(!m.settle)m.phase=0;
  }

  const attacked=(s.attackAnimationUntil||0)>before.attackStamp;
  m.attack=attacked ? .34 : Math.max(0,m.attack-step);
  const side=attacked&&Math.abs(s.dirX)>=.25?Math.sign(s.dirX):
    travelling&&Math.abs(dx)>=distance*.25?Math.sign(dx):m.facing;
  if(side===m.facing){m.turn=0;m.nextFacing=0;}
  else{
    if(m.nextFacing!==side){m.nextFacing=side;m.turn=0;}
    m.turn+=step;
    if(attacked||m.turn>=.14){m.facing=side;m.turn=0;m.nextFacing=0;}
  }

  if(!profile)m.flap=(m.flap+step/fairyPeriod)%1;
  const travel=profile?(m.settle?faeSpiritTravelFrame(s.faeSpiritRole,m.phase):0):faeSpiritTravelFrame('fairy',m.flap);
  const frame=m.attack>0?(m.attack>.18?4:5):travel;
  if(s.faeSpiritPose?.frame!==frame||s.faeSpiritPose?.facing!==m.facing)s.faeSpiritPose={frame,facing:m.facing};
}
