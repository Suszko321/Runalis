// Ground spirits take steps from actual travel. The small published pose is
// shared by each camera and the host's guest snapshots, never by saves.
const motions=new WeakMap();
const walk={golem:{stride:195,period:1.44},hunter:{stride:205,period:1.32}};
export const FAE_SPIRIT_GAIT=[1,1,2,3,3,2];

export function beginFaeSpiritMotion(s,world){
  const profile=walk[s.faeSpiritRole];
  if(!profile)return null;
  let motion=motions.get(s);
  if(!motion||motion.world!==world){
    motion={world,phase:0,lead:0,settle:0,attack:0,facing:s.dirX<-.25?-1:1,turn:0};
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
  if(travelling){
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
  if(side===m.facing)m.turn=0;
  else if(attacked||(m.turn+=step)>=.09){m.facing=side;m.turn=0;}

  const frame=m.attack>0?(m.attack>.18?4:5):m.settle?FAE_SPIRIT_GAIT[Math.floor(m.phase*FAE_SPIRIT_GAIT.length)]:0;
  if(s.faeSpiritPose?.frame!==frame||s.faeSpiritPose?.facing!==m.facing)s.faeSpiritPose={frame,facing:m.facing};
}
