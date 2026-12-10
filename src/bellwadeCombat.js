import {TILE} from './data.js';
import {selectBossAttackTarget} from './bossCombatTargets.js';
import {damageNearbyParty} from './bossSystem.js';
import {malakarShapeHits} from './malakarCombat.js';
import {cancelEnemyAttackPresentation,beginEnemyAttackPresentation,releaseEnemyAttackPresentation} from './enemyAttackPresentation.js';
import {moveActorWithCollision} from './world.js';
import {playSfx} from './audioSystem.js';
import {BELLWADE_TALLY,BELLWADE_STATIONS} from './bellwadeQuestData.js';
import {bellwadeReducedMotion} from './bellwadeBossEffects.js';

const lane=(x,y,angle,length,width)=>({type:'lane',x,y,angle,length,width});
const effects={
 root:{name:'Root Wake',tell:.93,recover:.82,color:'#d1ad69',power:1},
 surge:{name:'Sluice Surge',tell:1.36,recover:.75,color:'#84cad1',power:1.18},
 names:{name:'Finish the Names',tell:1.7,recover:.65,color:'#dcc88a',power:0},
 channel:{name:'Tithe Channel',tell:1.12,recover:.72,color:'#e3b582',power:1},
 vessel:{name:'Break the Vessel',tell:1.42,recover:.88,color:'#ec9669',power:1.22}
};
const steps=(enemy,dest,dt,speed,world)=>{
 const {x,y}=enemy;
 const dx=dest.x-enemy.x,dy=dest.y-enemy.y,distance=Math.hypot(dx,dy);
 if(distance<2)return;
 const d=Math.min(distance,speed*dt);
 enemy.dirX=dx/distance;enemy.dirY=dy/distance;
 moveActorWithCollision(enemy,world,enemy.dirX*d,enemy.dirY*d,enemy.radius);
 const moved=Math.hypot(enemy.x-x,enemy.y-y);
 enemy.bellwadeMoving=moved>.01;
 enemy.bellwadeStride=(enemy.bellwadeStride||0)+moved;
};
const maxLane=640;
const practiceShapes=[
 lane(23*TILE,21.7*TILE,0,7*TILE,31),
 lane(35.1*TILE,23*TILE,-Math.PI/2,3.2*TILE,42)
];

export function updateBellwadePassage(w,p,dt){
 const inPassage=a=>a.x>=20*TILE&&a.x<=39*TILE&&a.y>=18*TILE&&a.y<=25*TILE;
 if(w.bossArena?.phase==='active')return;
 const party=[p,...(p.coop?.players||[])].filter(a=>a.active!==false&&a.joined!==false&&a.hp>0);
 if(!party.some(inPassage)){w.bellwadePractice=null;return;}
 const hazard=w.bellwadePractice||={elapsed:0,turn:0,released:false};
 hazard.elapsed+=dt;
 const move=hazard.turn%2?'surge':'root';
 const shape=practiceShapes[hazard.turn%2];
 if(!hazard.shown){
  hazard.shown=true;
  w.effects.push({kind:'bellwadePracticeTell',bellwadeHazard:true,layer:'ground',x:shape.x,y:shape.y,shapes:[shape],
   color:effects[move].color,move,duration:1.45,ttl:1.45,age:0});
 }
 if(!hazard.released&&hazard.elapsed>=1.45){
  const source={x:shape.x,y:shape.y,damage:7,name:'Old Mill Sluice'};
  damageNearbyParty(source,p,w,400,7,t=>inPassage(t)&&malakarShapeHits(shape,t),effects[move].name);
  w.effects.push({kind:'bellwadeImpact',bellwadeHazard:true,layer:'ground',x:shape.x,y:shape.y,shapes:[shape],
   color:effects[move].color,move,duration:.28,ttl:.28,age:0});
  hazard.released=true;
 }
 if(hazard.elapsed>=5.6){hazard.turn++;hazard.elapsed=0;hazard.shown=hazard.released=false;}
}

function startMove(e,w,p,now){
 const round=e.bellwadeRound||0,tavin=e.bellwadeBoss==='sluice',arena=w.bossArena;
 const target=selectBossAttackTarget(e,p,round)||p,angle=Math.atan2(target.y-e.y,target.x-e.x);
 const vessel=w.objects.find(o=>o.bellwadeStation===e.bellwadeStationIndex);
 const key=tavin?['root','surge','names'][round%3]:(round%2&&!vessel?.activated?'vessel':'channel');
 const attack={...effects[key],key,elapsed:0,released:false,shapes:[]};
 if(key==='root'||key==='channel')attack.shapes.push(lane(e.x,e.y,angle,Math.min(maxLane,Math.hypot(target.x-e.x,target.y-e.y)+110),key==='root'?49:56));
 if(key==='surge'){
  const index=Math.max(0,Math.min(2,Math.floor((target.x-arena.x)/arena.w*3)));
  attack.shapes.push(lane(arena.x+arena.w*(index+.5)/3,arena.y,Math.PI/2,arena.h,arena.w*.26));
 }
 if(key==='vessel'&&vessel){
  const targetAngle=Math.atan2(target.y-vessel.y,target.x-vessel.x);
  attack.shapes.push(lane(vessel.x,vessel.y,targetAngle,maxLane,65),
    {type:'circle',x:vessel.x,y:vessel.y,radius:76});
  attack.station=vessel.bellwadeStation;
 }
 e.bellwadeAttack=attack;e.bellwadeRound=round+1;
 e.dirX=Math.cos(angle);e.dirY=Math.sin(angle);
 beginEnemyAttackPresentation(e,{kind:'bellwade-'+key,pose:key==='root'?'slam':'cast',maxTime:attack.tell,
  time:attack.tell,recovery:attack.recover,x:target.x,y:target.y},now);
 if(key==='names')e.bellwadeWords=['Ivo Bell. The keeper’s twins. The fields beside the ford.','Mera’s household. The west orchard. The twins.','The west bank. All the houses above the spring.'][Math.floor(round/3)%3];
 return attack;
}

export function updateBellwadeCombat(e,w,p,dt,now,game){
 if(!e.bellwadeBoss||e.dead||e.hp<=0)return false;
 if(w.bossArena?.phase!=='active')return true;
 const tavin=e.bellwadeBoss==='sluice';
 e.bellwadeMoving=false;
 e.aggro=e.isInCombat=true;
 const round=e.bellwadeRound||0;
 if(e.bellwadeRest>0){
  e.bellwadeRest-=dt;
  if(!tavin){
   e.bellwadeStationIndex=Math.floor(round/2)%BELLWADE_STATIONS.length;
   const station=BELLWADE_STATIONS[e.bellwadeStationIndex];
   const cx=w.bossArena.x+w.bossArena.w/2,cy=w.bossArena.y+w.bossArena.h/2;
   steps(e,{x:station.x+Math.sign(cx-station.x)*27,y:station.y+Math.sign(cy-station.y)*25},dt,e.speed*2,w);
  }else if(round%3!==0){
   const target=selectBossAttackTarget(e,p,round)||p;
   if(Math.hypot(e.x-target.x,e.y-target.y)>112)steps(e,target,dt,e.speed,w);
  }
  return true;
 }
 const a=e.bellwadeAttack||startMove(e,w,p,now);
 a.elapsed+=dt;
 if(a.key==='names')steps(e,{x:BELLWADE_TALLY.x,y:BELLWADE_TALLY.y+TILE},dt,120,w);
 if(!a.released&&a.elapsed>=a.tell){
  a.released=true;
  const vessel=w.objects.find(o=>o.bellwadeStation===a.station&&a.key==='vessel');
  if(vessel?.activated)a.vesselInterrupted=true;
  if(a.shapes.length&&!(vessel?.activated)){
   damageNearbyParty(e,p,w,1400,e.damage*a.power,t=>a.shapes.some(s=>malakarShapeHits(s,t)),a.name,now);
   w.effects.push({kind:'bellwadeImpact',bellwadeHazard:true,layer:'ground',x:e.x,y:e.y,shapes:a.shapes,
    color:a.color,move:a.key,duration:.34,ttl:.34,age:0});
   releaseEnemyAttackPresentation(e,now);playSfx(a.key==='surge'?'water':'bossSlam',{volume:.43});
   if(!bellwadeReducedMotion())game?.shake?.(2,.09);
   if(vessel){vessel.activated=true;vessel.interactable=false;}
  }
 }
 if(a.elapsed>=a.tell+a.recover){
  e.bellwadeAttack=null;e.bellwadeWords=null;e.bellwadeRest=a.key==='names'?.8:.64;
  cancelEnemyAttackPresentation(e);
 }
 return true;
}
