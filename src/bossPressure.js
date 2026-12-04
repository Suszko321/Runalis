import {isBossEnemy,clearBossDisablingConditions} from './enemyControl.js';
import {getEnemyTargetablePlayers} from './coopEnemyScaling.js';
import {moveActorWithCollision,hasLineOfSight} from './world.js';
import {damageNearbyParty} from './bossSystem.js';
import {beginEnemyAttackPresentation,syncEnemyAttackPresentation,releaseEnemyAttackPresentation,cancelEnemyAttackPresentation} from './enemyAttackPresentation.js';
import {telegraphContainsPoint} from './enemyTelegraphGeometry.js';
import {questNpcRefugeAt} from './questNpcRefuges.js';

// Ephemeral footwork/basic strikes never enter a character or encounter save.
const states=new WeakMap();
function state(e){
 let s=states.get(e);
 if(!s){s={speed:Math.max(85,Math.min(150,e.speed||100)),nextAttack:0,attack:null};states.set(e,s);}
 return s;
}
export const getBossBasicAttack=e=>states.get(e)?.attack||null;
export function cancelBossBasicAttack(e){
 const s=states.get(e);if(!s?.attack)return;
 if(e.telegraph===s.attack.tell)e.telegraph=null;
 s.attack=null;cancelEnemyAttackPresentation(e);
}
function eligible(e,w){
 return isBossEnemy(e)&&e.hp>0&&!e.dead&&!e.remove&&!e.arenaDormant&&e.veyreignTransform==null&&
  (!w.bossArena||w.bossArena.phase==='active');
}
export function updateBossBasicAttack(e,w,p,dt,now){
 const s=states.get(e),a=s?.attack;if(!a)return false;
 if(!eligible(e,w)||!getEnemyTargetablePlayers(p).length){cancelBossBasicAttack(e);return false;}
 if(!(dt>0))return true;
 clearBossDisablingConditions(e);
 a.elapsed+=dt;a.tell.time=Math.max(0,a.tell.maxTime-a.elapsed);
 if(!a.released)syncEnemyAttackPresentation(e,a.tell,now);
 if(!a.released&&a.elapsed>=a.tell.maxTime){
  a.released=true;releaseEnemyAttackPresentation(e,now);
  damageNearbyParty(e,p,w,a.tell.geometry.radius+32,(e.damage||e.dmg||8)*.7,
   t=>telegraphContainsPoint(a.tell.geometry,t.x,t.y,t.radius||t.r||12),'Basic Strike',now);
 }
 if(a.elapsed>=a.tell.maxTime+.32){cancelBossBasicAttack(e);s.nextAttack=now+.7;}
 return true;
}
export function updateBossPressure(e,w,p,dt,now,canAttack=true){
 if(!eligible(e,w))return false;
 if(updateBossBasicAttack(e,w,p,dt,now))return true;
 const players=getEnemyTargetablePlayers(p).filter(t=>t.joined!==false&&!questNpcRefugeAt(w,t));
 const target=players.reduce((best,t)=>!best||Math.hypot(t.x-e.x,t.y-e.y)<Math.hypot(best.x-e.x,best.y-e.y)?t:best,null);
 if(!target||!(dt>0))return false;
 clearBossDisablingConditions(e);
 const s=state(e),dx=target.x-e.x,dy=target.y-e.y,d=Math.hypot(dx,dy)||1;
 e.speed=s.speed;
 const range=Math.max(62,Math.min(105,(e.radius||e.r||20)+48));
 e.dirX=dx/d;e.dirY=dy/d;e.aggro=e.isInCombat=true;
 if(canAttack&&d<=range&&now>=s.nextAttack&&hasLineOfSight(w,e.x,e.y,target.x,target.y)){
  const geometry={shape:'cone',x:e.x,y:e.y,radius:range,angle:Math.atan2(dy,dx),halfAngle:1};
  const tell={kind:'bossBasic',pose:'slash',label:'Basic Strike',x:target.x,y:target.y,maxTime:.55,time:.55,recovery:.32,geometry};
  s.attack={elapsed:0,released:false,tell};e.telegraph=tell;e.enemyState='preparing';
  beginEnemyAttackPresentation(e,tell,now);return true;
 }
 if(d>range*.8){
  const amount=Math.min(d-range*.8,s.speed*dt),before={x:e.x,y:e.y};
  moveActorWithCollision(e,w,dx/d*amount,dy/d*amount);
  // Slide around a blocked approach using the same collision footprint.
  if(Math.hypot(e.x-before.x,e.y-before.y)<.01)moveActorWithCollision(e,w,-dy/d*amount,dx/d*amount);
  e.enemyState='chasing';
 }else e.enemyState='ready';
 return true;
}
