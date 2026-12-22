import assert from 'node:assert/strict';
import {moveActorWithCollision as move,hasLineOfSight,isActorPositionPassable} from '../src/world.js';
import {prepareContacts,settleContacts,companionSlot,hitsCover} from '../src/worldContacts.js';
import {strikeMotion,applyShoulderMotion} from '../src/shoulderMotion.js';
import {sampleMeleeRig} from '../src/meleeRig.js';
import {courtFittings} from '../src/veyreignHall.js';

const p={x:150,y:181,hp:35,dirX:0,dirY:-1,summons:[]};
const w={tiles:Array.from({length:24},()=>Array.from({length:28},()=>({biome:'grass',passable:true}))),width:28,height:24,objects:[],enemies:[]};
const setup=()=>prepareContacts({world:w,player:p,input:{shoulderView:true}});
const settle=()=>settleContacts(w,isActorPositionPassable,hasLineOfSight);
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const minion={x:150,y:181,hp:10,radius:11,companionIndex:0};
p.summons.push(minion);
setup();settle();
assert(distance(p,minion)>=23,'spawn separation');
assert(companionSlot(w,p,minion).x<p.x);
assert(companionSlot(w,p,{...minion,companionIndex:1}).x>p.x);
move(minion,w,-80,0);
assert(minion.x>p.x&&distance(p,minion)>=23,'companion cannot cross owner');
for(let i=0;i<12;i++){
 move(p,w,6,0);settle();
 assert(distance(p,minion)>=23,'yielding companion');
}
assert(p.x>200,'the player can pass a yielding companion');
p.summons.length=0;
const foe={x:300,y:181,hp:10,radius:15};w.enemies.push(foe);
setup();move(p,w,360,0);
assert(p.x<=273&&p.x>250,'dash cannot tunnel through a foe');
move(foe,w,-124,0);assert(foe.x-p.x>=27);
foe.hp=0;
w.objects=[{kind:'npc',x:381,y:181},{kind:'worldDressing',propType:'supplyWagon',x:570,y:181}];
setup();move(p,w,230,0);
assert(p.x<=359&&p.x>340,'NPC body');
assert(!hitsCover(w,300,181,490,181),'NPC is not static cover');
assert(hitsCover(w,480,181,721,181),'wagon stops a fast projectile');
w.objects.shift();setup();move(p,w,360,0);
assert(p.x>480&&p.x<530,'rotated wagon');
w.dungeonState={veyreign:{}};w.rooms=[{x:0,y:0,w:24,h:20,id:'entry'}];w.floor=1;
assert.equal(courtFittings(w).length,4);
setup();assert(hitsCover(w,60,80,180,80),'banquet furniture');
assert(!hitsCover(w,384,80,384,560),'open central aisle');
for(const weaponType of ['sword','mace','axe','hammer','dagger','staff','scythe','spear','bow','grimoire','spiritFocus','unarmed']){
 const pose=(comboType,t)=>{
  const move={duration:.65,activeStart:.24,activeEnd:.38,comboType,kind:'arc'};
  const actor={dirX:0,dirY:-1,combatState:{attacking:true,attackMove:move,attackElapsed:t}};
  const pose={state:'attack',weaponType,weaponRotation:0};
  applyShoulderMotion(pose,actor,1);
  for(const facing of ['up','down','left','right']){
   const {primary,support,weaponAngle}=sampleMeleeRig(pose,facing);
   assert([...primary.hand,...support.hand,weaponAngle,pose.rootRotation].every(Number.isFinite));
  }
  assert.equal(strikeMotion(move,.24).swing,.57);
  return pose;
 };
 assert.notEqual(pose('heavy',.14).rootRotation,pose('light',.14).rootRotation);
 for(const t of [.24,.38,.52,.65])pose('heavy',t);
}
console.log('PASS solo contacts, projectile cover, Veyreign aisle and light/heavy pose timing');
