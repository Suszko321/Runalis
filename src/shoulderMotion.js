// One timeline drives the wrist, torso, weapon and depth-tested trail.
// Release coincides with the simulation's first active frame, even in hit stop.
const unit=x=>Math.max(0,Math.min(1,x));
export const STRIKE_CONTACT=.57;
function ease(t){t=unit(t);return t*t*(3-2*t);}
export function strikeMotion(move,elapsed,charged=false){
 const duration=move.duration||.5,start=move.activeStart??duration*.32;
 const end=Math.max(start+.01,move.activeEnd??duration*.58);
 const heavy=move.comboType==='heavy'||move.finisher===true;
 const sign=move.swingDirection||(String(move.id).includes('_2')?-1:1);
 const launch=start*(heavy ? .68 : .53);
 const draw=charged?1:ease(elapsed/Math.max(.001,launch));
 const drive=unit((elapsed-launch)/Math.max(.001,start-launch));
 const swing=elapsed<start ? STRIKE_CONTACT*drive*drive :
  STRIKE_CONTACT+(1-STRIKE_CONTACT)*(1-(1-unit((elapsed-start)/(end-start)))**2);
 const recovery=unit((elapsed-end)/Math.max(.01,duration-end));
 const rest=1-ease((recovery-(heavy ? .29 : .08))/(heavy ? .71 : .92));
 const load=draw*(1-swing)*rest,follow=swing*rest;
 const hit=Math.sin(Math.PI*swing)*rest;
 return {sign,heavy,draw,swing,load,follow,hit,rest};
}

export function applyShoulderMotion(pose,actor,now){
 const s=actor.combatState,a=actor.visualAction;
 if(['death','dead','dash','hit','guardBroken'].includes(pose.state))return;
 const hold=pose.state==='heavyCharge';
 const attack=pose.state==='attack'&&s?.attackMove;
 const action=a&&a.startedAt<=now&&now<a.startedAt+a.duration;
 const skill=action&&['ranged','melee'].includes(a.animationFamily);
 const ranged=['bow','crossbow','grimoire','spiritFocus','eldritch'].includes(pose.weaponType);
 const dx=actor.dirX||0;
 if(attack||hold||skill){
  const duration=a?.duration||.55;
  const move=attack||{duration,activeStart:duration*(a?.releasePoint||.36),activeEnd:duration*.65,
   comboType:hold||a?.chargeLevel>0?'heavy':'light'};
  const m=strikeMotion(move,hold?0:attack?s.attackElapsed:now-a.startedAt,!!attack&&move.comboType==='heavy');
  if(hold)m.load=ease(pose.chargeProgress||0);
  const {heavy,sign,load,follow,hit}=m;
  const power=heavy?1.35:1;
  pose.rootRotation=(ranged?-.055*load+.087*hit:sign*((heavy?-.14:-.094)*load+.13*follow)+dx*.085*hit)*power;
  pose.rootOffsetX=dx*(hit*4-load*2)+sign*(follow*2-load);
  pose.rootScaleY=1-(heavy ? .067 : .025)*load-.057*power*follow+.017*hit;
  pose.rootScaleX=1+.018*load-.036*hit;
  pose.bob=Math.round((heavy?2:1)*follow);
  pose.cloakSway=sign*(load*2-hit*4-follow)*power;
  pose.step=(hit*2+follow)*power;
  pose.attackProgress=attack?unit(s.attackElapsed/move.duration):pose.attackProgress;
  if(!ranged){
   pose.strike=m;
   pose.weaponRotation=sign*(load*1.2-follow*1.56);
  }else{
   pose.weaponRotation+=power*(-.21*load+.32*follow);
   pose.weaponRecoil=power*hit*2;
  }
 }else if(action||actor.activeChannel||actor.abilityCharge?.active){
  const ritual=/summon|ward|heal|ritual|aegis|revive/i.test([a?.abilityId,a?.kind,a?.animationFamily].join(' '));
  const charge=actor.abilityCharge,channel=actor.activeChannel;
  const t=charge?.active?unit(charge.progress||0)*.35:action?unit((now-a.startedAt)/a.duration):.46;
  const release=charge?.active ? .36 : unit(a?.releasePoint||pose.visualReleasePoint||.4);
  const build=ease(t/Math.max(.1,release*.73));
  const pulse=channel ? .8+.12*Math.sin(now*8) : ease((t-release*.73)/.16)*(1-ease((t-release-.13)/Math.max(.1,.87-release)));
  const gather=build*(1-ease((t-release*.73)/.18));
  const tilt=dx||-.54;
  pose.rootRotation+=tilt*(-.14*gather+(ritual?-.1:.17)*pulse);
  pose.rootOffsetX+=dx*(pulse*3-gather*2);
  pose.rootScaleY*=1-.054*gather+(ritual ? .034 : -.031)*pulse;
  pose.weaponRotation+=tilt*(-.35*gather+.47*pulse);
  pose.armSwing+=pulse*4-gather*3;
  pose.cloakSway+=pulse*3;
  pose.headLift=(pose.headLift||0)+gather-pulse;
  pose.castProgress=channel?.abilityId?Math.max(.49,release+.03):t;
 }
}

// Incoming targets are clamped to each arm's reach by sampleMeleeRig.
// A quick cross-body cut, overhead slam and a straight thrust use different
// wrist paths. Keep the support hand attached on polearms and great weapons.
export function strikeWrist(pose,facing,side,bob){
 const {sign,heavy,load,follow,hit}=pose.strike;
 const profile=facing==='left'||facing==='right',dir=facing==='left'?-1:1;
 const reach=pose.family==='thrust'||pose.weaponType==='spear';
 const blunt=['hammer','mace','axe'].includes(pose.weaponType);
 const over=heavy&&pose.weaponType!=='scythe';
 const across=profile?dir:side*sign;
 const x0=facing==='left'?3:side*12;
 let x=x0,y=-5+bob,angle=side*.3;
 if(reach){
  x+=profile?dir*(15*hit+9*follow-6*load):-side*(6*hit+5*follow);
  y-=load*(heavy?22:12)+hit*13+follow*8;
  angle+=across*(-.74*load+(profile?1.33:.27)*(follow+hit*.46));
 }else if(over){
  x+=profile?dir*(14*hit+9*follow-6*load):side*(-6*load+3*hit-8*follow);
  y-=31*load+10*hit+4*follow;
  angle+=across*(-.62*load+1.09*hit+(blunt?1.96:1.67)*follow);
 }else{
  x+=profile?dir*(16*hit+9*follow-8*load):across*(7*load-13*follow);
  y-=load*(blunt?21:15)+12*hit+5*follow;
  angle+=across*(1.21*load-1.88*follow);
 }
 return {x,y,angle};
}
