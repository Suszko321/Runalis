import {applyShoulderMotion} from './shoulderMotion.js';
import {castingAbility} from './combatMoves.js';
import {STAMINA_ACTIONS} from './combatActions.js';

// The walk strips originally used held-input time. In perspective, sample
// them by displacement so a wall stops the feet and a backstep reverses
// the cycle without rotating the torso away from the lock target.
export function shoulderActor(game,c){
 const {orbit:v,player:p,input}=game;
 const now=performance.now()/1000,action=p.actionState,weapon=p.combatState;
 if(!v.heroLook)v.heroLook={dirX:c.sin,dirY:-c.cos};
 const casting=castingAbility(p,now);
 if(weapon?.attacking)v.heroLook={dirX:weapon.attackDirX,dirY:weapon.attackDirY};
 else if(action?.dashing&&!v.lock)v.heroLook={dirX:action.dashDirX,dirY:action.dashDirY};
 else if(casting||v.lock||weapon?.heavyChargeActive||input.attackHeld||input.blockHeld){
  v.heroLook={dirX:input.combatAimX??p.dirX,dirY:input.combatAimY??p.dirY};
 }else if(input.moveX||input.moveY)v.heroLook={dirX:input.moveX,dirY:input.moveY};
 const track=v.steps??={x:p.x,y:p.y,cycle:0,last:-1};
 const dx=p.x-track.x,dy=p.y-track.y,distance=Math.hypot(dx,dy);
 if(distance>.02&&distance<50&&!action?.dashing&&!weapon?.attacking){
  const sign=dx*v.heroLook.dirX+dy*v.heroLook.dirY< -distance*.55?-1:1;
  track.cycle+=distance*sign/(action?.sprinting?29:21);
  track.last=now;
 }
 track.x=p.x;track.y=p.y;
 return {...p,...v.heroLook,walkTime:track.cycle,isMoving:!!(input.moveX||input.moveY)&&now-track.last<.08,
  visualAction:(casting||!p.visualAction?.abilityId)?p.visualAction:null};
}

// A single planted root for the body and every equipment layer. Keep the
// original class and weapon keyframes, including their actual hit windows.
export function shoulderPose(pose,actor){
 const dash=actor.actionState;
 const gait=pose.state==='walk'||pose.state==='run';
 if(gait){
  pose.bob=Math.floor(pose.gaitKey||0)%2?-1:0;
  pose.rootOffsetX=0;pose.rootRotation=0;
  pose.rootScaleX=pose.rootScaleY=1;
 }else if(pose.state==='dash'){
  const t=Math.max(0,Math.min(1,1-dash.dashTimer/STAMINA_ACTIONS.dash.duration));
  const dip=[1,3,5,5,4,2,1][Math.floor(t*6)];
  pose.bob=dip;pose.rootRotation=(dash.dashDirX||0)*dip*.026;
  pose.rootOffsetX=Math.round((dash.dashDirX||0)*dip*.8);
  pose.rootScaleY=1-dip*.019;
 }else if(pose.state==='idle'){
  pose.rootRotation=0;pose.rootScaleX=pose.rootScaleY=1;
 }
 applyShoulderMotion(pose,actor,performance.now()/1000);
 // Rotate around the planted foot instead of the centre of the coat.
 if(pose.state!=='death'&&pose.state!=='dead'){
  pose.rootOffsetX=Math.round((pose.rootOffsetX||0)+18*Math.sin(pose.rootRotation||0));
  pose.rootOffsetY=Math.round(18-(18+Math.round(pose.bob||0))*pose.rootScaleY*Math.cos(pose.rootRotation||0));
 }
}
