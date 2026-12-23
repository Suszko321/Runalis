import {motionActor} from './creatureMotion.js';

// Session seconds only. The simulation continues to own removal, revival,
// cooldowns and rewards. No clocks or references are added to saved actors.
const vitals=new WeakMap(),falls=new WeakMap(),known=new WeakMap();
const clamp=t=>Math.max(0,Math.min(1,t));
const recoil=[.38,1,.92,.58,.26,.08,0];

export function vitalityPose(view,now=performance.now()/1000){
 const actor=motionActor(view);
 let state=vitals.get(actor);
 if(!state){
  state={hp:actor.hp,hit:-Infinity,fall:null};
  vitals.set(actor,state);
 }
 const dead=actor.dead||actor.adventurerDowned||actor.hp<=0;
 if(dead){
  state.fall??=now;
  state.hit=-Infinity;
 }else{
  const stamp=actor.lastHitAt,until=actor.visualHitUntil;
  // HP also covers traps, PvP and other hits that don't set a flash.
  // Summon hitFlash can stay set for life, so never use it as a clock.
  if(state.fall==null&&(actor.hp<state.hp||
    (stamp>0&&stamp!==state.stamp&&stamp<=now&&now-stamp<.2)||
    (until>now&&until!==state.until)))state.hit=now;
  state.fall=null;
 }
 state.hp=actor.hp;state.stamp=actor.lastHitAt;state.until=actor.visualHitUntil;
 const test=view.reviewAnimation,time=view.reviewAnimationTime||0;
 const age=test==='hurt'||test==='stagger'?time:now-state.hit;
 const death=test==='death'?time:state.fall===null?null:Math.max(0,now-state.fall);
 const hurt=death==null&&age>=0&&age<.24;
 return {death,hurt,recoil:hurt?recoil[Math.min(6,Math.floor(age*26))]:0,progress:clamp(age/.24)};
}

export function nativeFallDuration(a){
 if(a.veyreignFeral||a.ironMireForeman)return 1.4;
 if(a.orchardCustodian||a.groveMother||a.batBeast||a.kind==='vampireBat')return 1.05;
 return 0;
}

export function isFallen(a){
 return !a.malakarSolo&&!a.caravanEcho&&!a.dismissed&&(a.dead||a.hp<=0);
}

export function rememberFall(world,a,owner=null,now=performance.now()/1000){
 if(!world||!a||!isFallen(a)||!Number.isFinite(a.x)||!Number.isFinite(a.y))return;
 let list=falls.get(world);
 if(list&&known.get(a)?.list===list)return;
 const native=nativeFallDuration(a);
 const duration=native||(a.isBoss||a.worldBoss||a.bossType?1.18:.86);
 const record={actor:a,owner,started:now,duration,native,mode:world.mode,floor:world.floor,area:world.dungeonId};
 if(!list){list=[];falls.set(world,list);}
 if(list.length>=64)list.shift();
 list.push(record);
 known.set(a,{list,started:now});
}
export function fallAge(view,now=performance.now()/1000){
 const start=known.get(motionActor(view))?.started;
 return start==null?null:Math.max(0,now-start);
}

// Reap once per rendered world, including while paused behind the defeat UI.
// Keep one record across split views, and cancel it on a revive or map change.
export function worldFalls(world,now=performance.now()/1000){
 const list=falls.get(world);
 if(!list)return [];
 let n=0;
 for(const r of list){
  if(!isFallen(r.actor)){
   known.delete(r.actor);
   continue;
  }
  if(now-r.started>=r.duration||world.mode!==r.mode||world.floor!==r.floor||world.dungeonId!==r.area)continue;
  list[n++]=r;
 }
 list.length=n;
 return list;
}
export function observeLivingActor(view){
 const actor=motionActor(view);
 if(known.has(actor)&&!isFallen(actor))known.delete(actor);
}

// Supplemental planted motion for the older two-step and single-strike
// strips. Keep their real contact frame and add a gather and a follow-through.
export function summonGesture(ctx,s,x,y,now=performance.now()/1000){
 const {hurt,recoil}=vitalityPose(s,now);
 const side=s.dirX<0?-1:1;
 let dx=0,dy=0,angle=0;
 if(hurt){
  const weight=s.kind==='reefGolem'?.6:s.faeSpiritRole?1.25:1;
  dx=-side*recoil*4*weight;dy=-recoil*2*weight;angle=-side*recoil*.13*weight;
 }else{
  const preview=s.reviewAnimation==='attack'||s.reviewAnimation==='cast';
  const time=preview?s.reviewAnimationTime:now-(s.attackAnimationUntil||0)+.23;
  const stamp=s.reviewAnimation?preview:!!s.attackAnimationUntil;
  if(stamp&&time>=-.12&&time<.26){
   const k=Math.max(0,Math.min(6,Math.floor((time+.09)*20)));
   const strike=[-.4,-.2,.9,1,.64,.28,.06][k];
   dx=side*strike*3;angle=side*strike*.065;
   dy=-[0,1,3,2,1,0,0][k];
  }else if(s.moving||['walk','run'].includes(s.reviewAnimation)){
   const phase=s.reviewAnimation?(s.reviewAnimationTime||0)*2:(s.walkTime||0)*.4;
   const k=Math.floor(phase*8)%8;
   dy=[0,-1,-2,-1,0,-1,-2,-1][k];
   angle=[-.022,0,.022,.012,.022,0,-.022,-.012][k];
  }
 }
 if(dx||dy||angle){
  ctx.translate(x+Math.round(dx),y+16+Math.round(dy));ctx.rotate(angle);ctx.translate(-x,-y-16);
 }
}
