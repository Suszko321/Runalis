// Camera-space copies are short-lived. All stride and attack clocks belong
// to the simulated actor, and only the chosen facing is camera-relative.
const projections=new WeakMap(),sides=new WeakMap(),steps=new WeakMap();
export function bindActorView(view,actor,c){
 projections.set(view,{actor,cos:c.cos,sin:c.sin});
 if(Math.abs(view.dirX)>.23)sides.set(actor,Math.sign(view.dirX));
 return view;
}
export function motionActor(view){return projections.get(view)?.actor||view;}
export function facingInView(view,fallback){
 const actor=projections.get(view)?.actor;
 return actor?sides.get(actor)||fallback:fallback;
}
export function directionInView(view,x,y){
 const c=projections.get(view);
 return c?{dirX:x*c.cos+y*c.sin,dirY:-x*c.sin+y*c.cos}:{dirX:x,dirY:y};
}

const wrap=t=>t-Math.floor(t);
const profiles={
 wolf:[94,2.45],miniDemon:[70,2.65],thornbeast:[85,2.1],
 lich:[88,2.45],greaterLich:[112,2.05]
};
export function beginCreatureStep(s){
 if(!Object.hasOwn(profiles,s.kind)||s.faeSpiritRole)return;
 let m=steps.get(s);
 if(!m){
  m={phase:0,settle:0,recovery:0,facing:s.dirX<0?-1:1,turn:0};
  steps.set(s,m);
 }
 m.x=s.x;m.y=s.y;m.stamp=s.attackAnimationUntil;m.prep=0;
 return m;
}

// Preview only the last part of a known cooldown, while the target is in
// reach. Contact and the return to guard always require a real hit signal.
export function prepareCreatureStrike(s,dx,dy,distance,radius){
 const m=steps.get(s);
 if(!m||distance>(s.attackRange||34)+(radius||0))return;
 const time=s.attackCooldown||0;
 if(time>.21)return;
 m.aimX=dx/(distance||1);m.aimY=dy/(distance||1);
 if(time>0)m.prep=1-time/.21;
}
export function finishCreatureStep(s,m,dt){
 if(!m||!(dt>0))return;
 const step=Math.min(dt,.1),dist=Math.hypot(s.x-m.x,s.y-m.y);
 const [stride,rate]=profiles[s.kind];
 if(dist>Math.max(32,step*1400))m.settle=0;
 else if(s.moving&&dist>step*8){
  m.phase=wrap(m.phase+Math.min(dist/stride,step*rate));m.settle=.09;
 }else m.settle=Math.max(0,m.settle-step);
 if(!m.settle)m.phase=0;
 if((s.attackAnimationUntil||0)>(m.stamp||0))m.recovery=.26;
 else m.recovery=Math.max(0,m.recovery-step);
 const dir=s.dirX||0;
 if(Math.abs(dir)<.24||Math.sign(dir)===m.facing)m.turn=0;
 else if((m.turn+=step)>=.07){m.facing=Math.sign(dir);m.turn=0;}
}

export function creaturePose(s,legacy){
 const m=steps.get(motionActor(s)),review=s.reviewAnimation;
 const walk=review?['walk','run'].includes(review):m?m.settle>0:legacy?.moving??s.moving;
 const t=s.reviewAnimationTime||0;
 const phase=review?wrap(t*2):m?.phase??legacy?.phase??wrap((s.walkTime||0)*.36);
 // Floating point integration can land a few ulps short of a footfall.
 let frame=walk?Math.floor(wrap(phase+1e-9)*8):0;
 let facing=facingInView(s,review?(s.dirX<0?-1:1):m?.facing??legacy?.facing??(s.dirX<0?-1:1));
 if(review){
  if(review==='attack'||review==='cast')frame=8+Math.floor(wrap(t*2)*8);
 }else if(m){
  if(m.recovery>0)frame=12+Math.min(3,Math.floor((.26-m.recovery)/.065));
  else if(m.prep>0)frame=8+Math.min(3,Math.floor(m.prep*4));
  if(frame>=8&&m.aimX!=null){
   const dir=directionInView(s,m.aimX,m.aimY);
   if(Math.abs(dir.dirX)>.15)facing=Math.sign(dir.dirX);
  }
 }else{
  const left=(s.attackAnimationUntil||0)-performance.now()/1000;
  if(left>0||legacy?.attack)frame=12+Math.max(0,Math.min(3,Math.floor((.22-left)/.055)));
 }
 return {frame,facing};
}

// End anticipation at the actual telegraph release, even for fast enemies.
// A long charge holds extension before spending its recovery on the last poses.
export function enemySequence(enemy,attack,phase,moving){
 if(enemy.dead||enemy.remove||enemy.hp<=0)return 0;
 const review=enemy.reviewAnimation,t=enemy.reviewAnimationTime||0;
 if(review==='attack')return 8+Math.floor(wrap(t*2)*8);
 if(attack){
  if(attack.phase==='anticipation')return 8+Math.min(3,Math.floor(attack.progress*4));
  const recovery=(attack.elapsed-attack.windup-(attack.executionDuration||0))/Math.max(.01,attack.recovery);
  return 12+Math.min(3,Math.floor(Math.max(0,recovery)*4));
 }
 if(review)return ['walk','run'].includes(review)?Math.floor(wrap(t*2)*8):0;
 return moving?Math.floor(phase*8):0;
}

// Distance clock for the bespoke encounter rigs without a simulation stride.
// Multiple views of the same position cannot advance it a second time.
const travels=new WeakMap();
export function encounterTravel(view,now=performance.now()/1000){
 const actor=motionActor(view);
 let track=travels.get(actor);
 if(!track){track={x:actor.x,y:actor.y,phase:0,until:0};travels.set(actor,track);}
 const distance=Math.hypot(actor.x-track.x,actor.y-track.y);
 if(distance>.05&&distance<64){
  track.phase=wrap(track.phase+distance/82);track.until=now+.11;
 }else if(distance>=64||now>=track.until){
  track.phase=0;track.until=0;
 }
 track.x=actor.x;track.y=actor.y;
 return {moving:now<track.until,phase:track.phase,step:Math.floor(track.phase*8)};
}
