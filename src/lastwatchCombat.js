import {TILE} from './data.js';
import {activateManualDungeonArena,initializeDungeonArena} from './dungeonArenaSystem.js';
import {entryParty} from './partyEntrySystem.js';
import {makeEnemy} from './overworldUtils.js';
import {damageNearbyParty} from './bossSystem.js';
import {malakarShapeHits} from './malakarCombat.js';
import {selectBossAttackTarget} from './bossCombatTargets.js';
import {beginEnemyAttackPresentation,cancelEnemyAttackPresentation,releaseEnemyAttackPresentation} from './enemyAttackPresentation.js';
import {findNearestActorPassablePoint,hasLineOfSight,isActorPositionPassable,moveActorWithCollision} from './world.js';
import {playSfx} from './audioSystem.js';
import {LASTWATCH_LICH,lastwatchState} from './lastwatchQuestData.js';
import {lastwatchPoint as point} from './lastwatchLayout.js';

const living=a=>a&&a.hp>0&&!a.dead&&!a.remove&&!a.networkDisconnected&&!a.controllerDisconnected&&
 !['dead','downed','beingRevived','respawning'].includes(a.lifeState);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const add=(w,o)=>{w.objects.push(o);return o;};
const asEnemy=(kind,id,name,p,stats)=>makeEnemy(kind,id,name,p.x/TILE-.5,p.y/TILE-.5,{
 noRespawn:true,lastwatchTransient:true,homeX:p.x,homeY:p.y,level:7,combatLevel:7,...stats
});
const effect=(w,p,radius,color,ttl=.55)=>w.effects.push({kind:'enemyPulse',...p,radius,color,ttl,age:0,lastwatchEffect:true});
const scoped=(a,room)=>a.x>=room.x*TILE&&a.x<(room.x+room.w)*TILE&&a.y>=room.y*TILE&&a.y<(room.y+room.h)*TILE;

function vaultRoom(w){return w.rooms?.find(r=>r.id===w.lastwatchVault?.roomId);}

function makeLantern(w,id,p,hp,battle){
 const e=asEnemy('gravebound',id,'Funerary Lantern',p,{hp,maxHp:hp,r:13,radius:13,
  rewardSuppressed:true,lastwatchLantern:true,eliteInitialized:true,aggroRange:1});
 const o=add(w,{id:id+'-switch',kind:'questInteractable',name:'Break funerary lantern',
  ...p,r:16,lastwatchAction:'lantern',lastwatchTarget:id,lastwatchTransient:true,hideLabel:true,
  interactable:true,lastwatchArt:'ritualLantern'});
 w.enemies.push(e);battle.enemies.push(e);
 return {e,o,spent:false};
}

function risen(w,battle,p,index){
 const e=asEnemy('hollowling',battle.id+'-risen-'+index,'Reanimated Blighted Corpse',p,{
  hp:32,maxHp:32,damage:5,speed:50,aggroRange:220,rewardSuppressed:true,visualVictim:'soldier',
  arenaId:w.bossArena?.id,eliteInitialized:true
 });
 battle.enemies.push(e);w.enemies.push(e);
}

export function startLastwatchLich(game){
 const w=game.world,r=vaultRoom(w);
 if(!r||w.lastwatchBattle)return false;
 const party=entryParty(game.player),count=party.length;
 const hp=Math.round(520*[1,1.52,1.9,2.25][count-1]);
 const anchor=w.lastwatchVault.anchor;
 const boss=asEnemy('gravePriest',LASTWATCH_LICH,'The Sepulchral Lich',anchor,{
  hp,maxHp:hp,damage:15,speed:63,r:21,radius:21,level:9,combatLevel:9,xp:165,
  bossName:'The Sepulchral Lich',bossRewardId:LASTWATCH_LICH,isBoss:true,lastwatchBoss:true,
  eliteInitialized:true,lastwatchRest:1.1
 });
 const b=w.lastwatchBattle={kind:'lich',id:'lastwatch-vault',boss,enemies:[boss],lanterns:[],round:0,raised:0,room:r,
  previousArena:w.bossArena,previousGates:w.arenaGates,previousBarriers:w.arenaBarriers};
 w.enemies.push(boss);
 for(const [i,[dx,dy]] of [[-5,3],[5,3],[0,-5]].entries()){
  const p=point(r.cx+dx,r.cy+dy);
  b.lanterns.push(makeLantern(w,'lastwatch-lantern-'+i,findNearestActorPassablePoint(w,p.x,p.y,14),26+6*(count-1),b));
 }
 activateManualDungeonArena(w,{...r,id:b.id},party,boss);
 game.log?.('Cold flame catches in the funerary lanterns. Break the one the lich is channeling through.');
 playSfx('boss',{volume:.66});
 return true;
}

export function resetLastwatchLich(w){
 const b=w?.lastwatchBattle;
 if(b?.kind==='lich'){
  w.bossArena=b.previousArena||null;w.arenaGates=b.previousGates||[];w.arenaBarriers=b.previousBarriers||[];
 }
 if(!b&&!(w.enemies||[]).some(e=>e.lastwatchTransient)&&!(w.objects||[]).some(o=>o.lastwatchTransient))return false;
 delete w.lastwatchBattle;delete w.lastwatchGallery;
 w.enemies=w.enemies.filter(e=>!e.lastwatchTransient);
 w.objects=w.objects.filter(o=>!o.lastwatchTransient);
 w.effects=(w.effects||[]).filter(e=>!e.lastwatchEffect);
 return true;
}

function lane(w,o,target,max=430,width=62){
 const angle=Math.atan2(target.y-o.y,target.x-o.x),vx=Math.cos(angle),vy=Math.sin(angle);
 let length=0;
 for(let step=12;step<=max;step+=12){
  if(!isActorPositionPassable(w,o.x+vx*step,o.y+vy*step,3))break;
  length=step;
 }
 return {type:'lane',x:o.x,y:o.y,angle,length,width};
}

function telegraph(w,shape,ttl,color,kind,from){
 w.effects.push({kind:'lastwatchWarning',shape,...shape,ttl,duration:ttl,age:0,color,
  lastwatchEffect:true,lastwatchWarningKind:kind,layer:'ground',from});
}

function usePressure(w,b,e,target,now){
 const spent=b.lanterns.every(l=>l.spent||!living(l.e)),enraged=spent||e.hp<e.maxHp*.3;
 const aim=lane(w,e,target,465,enraged?77:62);
 const shapes=aim.length>36?[aim]:[{type:'circle',x:e.x,y:e.y,radius:82}];
 if(enraged&&b.round%2===0)shapes.push({type:'circle',x:target.x,y:target.y,radius:68});
 const length=enraged?1:1.23;
 for(const shape of shapes)telegraph(w,shape,length,'#dc9080','pressure');
 beginEnemyAttackPresentation(e,{kind:'lastwatch-cold-edict',pose:'cast',maxTime:length,time:length,recovery:.6,x:target.x,y:target.y},now);
 e.dirX=Math.cos(aim.angle);e.dirY=Math.sin(aim.angle);
 return {kind:'pressure',shapes,left:length};
}

function useRaising(w,b,e,lantern,now){
 const r=b.room,length=2.45,points=[point(r.cx-5,r.cy-3),point(r.cx+5,r.cy-3)]
  .map(p=>findNearestActorPassablePoint(w,p.x,p.y,13));
 lantern.o.lastwatchActive=true;lantern.o.hideLabel=false;lantern.spent=true;
 telegraph(w,{type:'circle',x:lantern.e.x,y:lantern.e.y,radius:39},length,'#a2ebdf','raising',
  {x:e.x,y:e.y});
 for(const p of points)telegraph(w,{type:'circle',x:p.x,y:p.y,radius:35},length,'#9dd8e0','raising');
 beginEnemyAttackPresentation(e,{kind:'lastwatch-raising',pose:'ritual',maxTime:length,time:length,recovery:.8,x:lantern.e.x,y:lantern.e.y},now);
 playSfx('quest',{volume:.59,frequency:460});
 return {kind:'raising',lantern,points,left:length};
}

export function updateLastwatchBoss(e,w,p,dt,now){
 const b=w.lastwatchBattle;
 if(b?.boss!==e)return true;
 e.aggro=e.isInCombat=true;
 if(e.lastwatchRest>0){
  e.lastwatchRest-=dt;
  const target=selectBossAttackTarget(e,p,b.round)||p;
  if(!e.lastwatchInterrupted&&distance(e,target)>120&&scoped(target,b.room)){
   const d=distance(e,target);
   moveActorWithCollision(e,w,(target.x-e.x)/d*dt*e.speed,(target.y-e.y)/d*dt*e.speed,e.radius);
  }
  return true;
 }
 e.lastwatchInterrupted=false;
 if(!b.attack){
  const l=b.lanterns.find(l=>!l.spent&&living(l.e)),target=selectBossAttackTarget(e,p,b.round)||p;
  b.round++;
  b.attack=l&&b.round%3===2?useRaising(w,b,e,l,now):usePressure(w,b,e,target,now);
  e.lastwatchCasting=b.attack.kind;
  return true;
 }
 const a=b.attack;a.left-=dt;
 if(a.kind==='raising'&&!living(a.lantern.e)){
  w.effects=w.effects.filter(f=>f.lastwatchWarningKind!=='raising');
  a.lantern.o.lastwatchActive=false;a.lantern.o.interactable=false;
  cancelEnemyAttackPresentation(e);
  e.lastwatchInterrupted=true;e.lastwatchRest=2.25;b.attack=null;
  e.lastwatchCasting=null;
  telegraph(w,{type:'circle',x:a.lantern.e.x,y:a.lantern.e.y,radius:32},.58,'#aeece1','snuffed');
  playSfx('bossSlam',{volume:.34});
  return true;
 }
 if(a.left>0)return true;
 if(a.kind==='pressure'){
  damageNearbyParty(e,p,w,980,e.damage,t=>scoped(t,b.room)&&
   a.shapes.some(s=>malakarShapeHits(s,t)&&hasLineOfSight(w,s.x,s.y,t.x,t.y)),'Cold Edict',now);
  for(const shape of a.shapes)telegraph(w,shape,.36,'#f39276','strike');
 }else{
  a.lantern.o.lastwatchActive=false;a.lantern.o.hideLabel=true;
  const adds=b.enemies.filter(x=>!x.lastwatchBoss&&!x.lastwatchLantern&&living(x)).length;
  for(const p of a.points.slice(0,Math.max(0,4-adds))){
   risen(w,b,p,b.raised++);
   telegraph(w,{type:'circle',...p,radius:35},.53,'#a4d4d2','risen');
  }
 }
 e.lastwatchRest=a.kind==='raising'?.95:1.05;
 e.lastwatchCasting=null;
 b.attack=null;releaseEnemyAttackPresentation(e,now);playSfx('bossSlam',{volume:.46});
 return true;
}

export function moveLastwatchCastellan(e,w,dt){
 if(!e.lastwatchCastellan||e.eliteHealing||e.lastwatchWithdrawn||e.hp>e.lastwatchRecoverAt)return false;
 const stair=point(85.4,166),d=distance(e,stair);
 e.lastwatchWithdrawal=(e.lastwatchWithdrawal||0)+dt;
 if(d<27||e.lastwatchWithdrawal>2.1){e.lastwatchWithdrawn=true;return false;}
 const x=e.x,y=e.y;
 moveActorWithCollision(e,w,(stair.x-x)/d*dt*105,(stair.y-y)/d*dt*105,e.radius);
 e.dirX=(stair.x-x)/d;e.dirY=(stair.y-y)/d;
 if(e.lastwatchWithdrawal===dt)effect(w,e,42,'#b4d1a7',.9);
 return true;
}

function projectVault(w,s){
 const r=vaultRoom(w);
 if(!r)return;
 let lich=w.objects.find(o=>o.id==='lastwatch-vault-lich');
 if(!lich){
  const p=w.lastwatchVault.anchor;
  lich=add(w,{id:'lastwatch-vault-lich',npcId:'lastwatch-vault-lich',kind:'npc',name:'The Sepulchral Lich',...p,
   r:24,lastwatchNpc:'lich',lastwatchArt:'lich',deferTalkObjective:true});
  const a=findNearestActorPassablePoint(w,p.x+82,p.y+42,10);
  add(w,{id:'lastwatch-rite',kind:'questInteractable',name:'Challenge the Sepulchral Lich',...a,r:21,
   lastwatchAction:'challenge',lastwatchArt:'plinth',forceLabel:true,hideLabel:false});
 }
 lich.depleted=!s.briefed||!!s.lichDefeated||!!w.lastwatchBattle;
 const marker=w.objects.find(o=>o.id==='lastwatch-rite');
 marker.depleted=lich.depleted||!!s.pact;
}

function updateGallery(game,s,dt){
 const w=game.world;
 if(w.floor!==2||!s.briefed||s.lichDefeated||s.pact||w.dungeonState.lastwatchGalleryClear)return;
 const lamp=w.objects.find(o=>o.lastwatchArt==='ossuary');
 if(!lamp)return;
 let g=w.lastwatchGallery;
 if(!g){
  if(!entryParty(game.player).some(a=>living(a)&&distance(a,lamp)<175))return;
  g=w.lastwatchGallery={id:'lastwatch-ossuary',enemies:[],timer:3.5,raised:false};
  g.lamp=makeLantern(w,'lastwatch-gallery-lantern',lamp,22,g);g.lamp.o.lastwatchActive=true;
  g.points=[{x:lamp.x-74,y:lamp.y-24},{x:lamp.x+74,y:lamp.y-24}];
  for(const p of g.points)telegraph(w,{type:'circle',...p,radius:35},g.timer,'#9dd8e0','lesson');
  game.log?.('The bodies stir when the funerary lantern lights. Break the lantern to stop them rising.');
  playSfx('quest',{volume:.5});
 }
 g.timer-=dt;
 if(!g.raised&&living(g.lamp.e)&&g.timer<=0){
  g.raised=true;
  for(const [i,p] of g.points.entries()){
   const spawn=findNearestActorPassablePoint(w,p.x,p.y,13);
   risen(w,g,spawn,i);
   telegraph(w,{type:'circle',...spawn,radius:35},.53,'#a4d4d2','risen');
  }
 }
 if(!living(g.lamp.e)&&g.enemies.every(e=>!living(e))||g.raised&&g.enemies.filter(e=>!e.lastwatchLantern).every(e=>!living(e))){
  w.dungeonState.lastwatchGalleryClear=true;resetLastwatchLich(w);w.lastwatchSaveNeeded=true;
 }
}

export function updateLastwatchCrypt(game,dt){
 const w=game.world,s=lastwatchState(game.player);
 if(w.lastwatchBattle?.kind==='lich'&&(game.coopPartyWipe||!entryParty(game.player).some(a=>living(a)&&scoped(a,w.lastwatchBattle.room)))){
  w.dungeonState.lastwatchRetry=true;
  resetLastwatchLich(w);
 }
 if(!w.bossArena&&w.floor===w.totalFloors&&!w.lastwatchBattle)initializeDungeonArena(w);
 projectVault(w,s);updateGallery(game,s,dt);
 for(const o of w.objects){
  if(o.lastwatchAction!=='lantern')continue;
  const b=w.lastwatchBattle||w.lastwatchGallery;
  const e=b?.enemies.find(e=>e.id===o.lastwatchTarget);
  o.interactable=living(e);o.activated=!living(e);
 }
}
