import assert from 'node:assert/strict';
import {createPlayer,chooseClass} from '../src/player.js';
import {createOrbit,cameraFrame} from '../src/orbitCamera.js';
import {companionSlot,prepareContacts,settleContacts} from '../src/worldContacts.js';
import {hasLineOfSight,isActorPositionPassable,moveActorWithCollision} from '../src/world.js';
import {updateSummons} from '../src/combat.js';
import {findCompanionRoom} from '../src/summonPositioning.js';

const p=createPlayer('Trail review');
chooseClass(p,'gravecaller');
Object.assign(p,{id:'traveller',x:1300,y:2200,dirX:0,dirY:-1,hp:200});
const w={mode:'sideZone',width:128,height:128,objects:[],enemies:[],effects:[],drops:[],
 tiles:Array.from({length:128},()=>Array.from({length:128},()=>({passable:true,biome:'grass'})))};
const game={world:w,player:p,orbit:createOrbit(),input:{shoulderView:true},canvas:{width:1280,height:720}};
const v=game.orbit;
p.summons=Array.from({length:4},(_,i)=>({
 id:'trail-'+i,kind:'lich',sourceAbilityId:'summonLich',summonAbilityId:'summonLich',
 x:p.x+(i%2?80:-80),y:p.y+Math.floor(i/2)*70,hp:100,maxHp:100,radius:12,alive:true,
 damage:5,speed:160,attackRate:1,attackRange:42
}));
let now=performance.now()/1000;
function tick(count,move=0){
 for(let i=0;i<count;i++){
  prepareContacts(game);
  if(move)moveActorWithCollision(p,w,Math.sin(v.yaw)*move,-Math.cos(v.yaw)*move,12);
  updateSummons(1/60,p,w,()=>{},now+=1/60);
  settleContacts(w,isActorPositionPassable,hasLineOfSight);
 }
}
function checkFormation(){
 const c=cameraFrame(game);
 for(const s of p.summons){
  const back=(s.y-p.y)*c.cos-(s.x-p.x)*c.sin;
  assert(back>v.zoom-5,'A follower crossed the shoulder '+[s.id,back,v.zoom]);
  for(const h of [0,30,72]){
   const q=c.project(s.x,s.y,h);
   assert(q.depth<3||q.x+35*q.scale<0||q.x-35*q.scale>1280||q.y>720||q.y<0,'In view '+s.id);
  }
  assert(s.alive&&s.hp>0);
 }
}
// In both perspective views, looking back should reveal the same companions
// at their world positions, even if aiming also turns the player's face.
tick(36);
v.yaw=Math.PI/2;tick(1);
assert(companionSlot(w,p,p.summons[0]).x<p.x-180,'A short pause should still track the camera');
v.yaw=0;tick(150);
const parked=p.summons.map(s=>[s.x,s.y]);
for(const firstPerson of [false,true]){
 v.firstPerson=firstPerson;
 for(let frame=1;frame<=90;frame++){
  v.yaw=Math.PI*frame/90;
  p.dirX=Math.sin(v.yaw);p.dirY=-Math.cos(v.yaw);
  tick(1);
 }
 tick(60);
 const c=cameraFrame(game);
 for(const [i,s] of p.summons.entries()){
  const [x,y]=parked[i];
  assert(Math.hypot(s.x-x,s.y-y)<1,'Idle camera turn displaced '+s.id);
  const q=c.project(s.x,s.y,32);
  assert(q.depth>3&&q.x>0&&q.x<1280&&q.y>0&&q.y<720,'Missing follower when looking back: '+s.id);
 }
}
v.firstPerson=false;
v.zoom=245;tick(1);
assert.equal(companionSlot(w,p,p.summons[0]).trail.back,192,'Zooming should not pull parked followers away');
v.zoom=180;
tick(1,3);
assert(companionSlot(w,p,p.summons[0]).y<p.y,'First step must restore camera-relative travel');
tick(150,2);checkFormation();
console.log('PASS idle look-back in third and first person, then immediate travel recovery');

for(const [yaw,zoom] of [[0,180],[Math.PI/2,255],[Math.PI,115]]){
 v.zoom=zoom;v.range=zoom;v.yaw=yaw;
 tick(200);
 tick(80,3);
 checkFormation();
}
tick(120); // Let the formation settle before starting combat.
const leader=p.summons[0];
w.enemies=[{id:'rat',kind:'rat',x:p.x,y:p.y+145,radius:12,hp:10000,maxHp:10000,
 aggro:1,combatTargetKind:'player',combatTargetId:p.id}];
tick(165);
assert(w.enemies[0].hp<10000,'Companions did not respond to a threat in front of their owner');
w.enemies=[];tick(210);checkFormation();

// Leave a one-cell passage. The files must collapse into the corridor.
const i=Math.floor(p.x/32);
p.x=(i+.5)*32;
const firstRow=Math.ceil(p.y/32)+3;
for(const row of w.tiles.slice(firstRow))for(const x of [i-1,i+1])row[x]={passable:false,biome:'wall'};
tick(236,3);
tick(120);
for(const s of p.summons){
 assert(s.y>firstRow*32&&s.y<p.y&&Math.abs(s.x-p.x)<=6,'Lost follower at corridor entrance '+JSON.stringify([s.id,s.x,s.y,p.x,p.y]));
}
const slot=companionSlot(w,p,leader);
const room=findCompanionRoom(leader,p,w,slot,now);
assert(room.y<p.y-64&&Math.abs(room.x-p.x)<6&&isActorPositionPassable(w,room.x,room.y,12));
game.input.shoulderView=false;prepareContacts(game);
assert.equal(companionSlot(w,p,leader),null);
console.log('PASS four travelling summons at three zoom levels, combat response, regrouping, single-file fallback and classic view');
