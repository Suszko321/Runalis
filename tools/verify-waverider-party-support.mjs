import assert from 'node:assert/strict';
import {createPlayer,chooseClass,migratePlayer} from '../src/player.js';
import {useAbility,updateCombat,updateSummons,updateEnemies} from '../src/combat.js';
import {beginBasicEnemyAttack} from '../src/enemyAttackPresentation.js';
import {normalizeProfileSave} from '../src/saveProfiles.js';
import {unlockActiveAbility} from '../src/abilityLoadoutSystem.js';
import {getAbilityMastery} from '../src/abilityMasterySystem.js';
import {selectAbilityMorph} from '../src/abilityMorphSystem.js';
import {getLivingPartySupportTargets} from '../src/partySupport.js';
import {supportSeaNymph} from '../src/waveriderSummonCombat.js';
import {applyTargetDamage} from '../src/enemyBehaviors.js';
import {getAbilityById} from '../src/data.js';

let now=100;
const aim={hasAim:true,combatAimX:1,combatAimY:0};
Object.defineProperty(globalThis,'performance',{value:{now:()=>now*1000},configurable:true});
const pet=(id,x=344)=>({id,kind:'wolf',kindTag:'summon',displayName:id,alive:true,x,y:320,hp:20,maxHp:100,buffs:{},armour:0});
function fixture(){
 const party=Array.from({length:4},(_,i)=>{
  const p=createPlayer('P'+(i+1));chooseClass(p,'waverider');migratePlayer(p);
  return Object.assign(p,{id:'P'+i,x:320+i*8,y:320,hp:20,maxHp:100,spirit:1000,maxSpirit:1000,stamina:1000,maxStamina:1000,summons:[pet('pet-'+i)]});
 });
 party[0].coop={players:party.slice(1)};
 for(const p of party.slice(1))Object.defineProperty(p,'questOwner',{value:party[0],enumerable:false});
 const world={mode:'dungeon',width:32,height:24,tiles:Array.from({length:24},()=>Array.from({length:32},()=>({passable:true,biome:'grass'}))),enemies:[],effects:[],objects:[],drops:[]};
 return {party,world};
}
function cast(p,w,id,morph){
 now+=60;
 p.spirit=1000;p.stamina=1000;
 unlockActiveAbility(p,id,{autoAssignEmpty:false});
 if(morph){getAbilityMastery(p,id,true).level=20;assert(selectAbilityMorph(p,id,morph,now).ok);}
 const logs=[];assert(useAbility(id,p,w,message=>logs.push(message),now,aim),logs.join('; '));
}
for(const id of ['hydromancerBubbleWard','hydromancerMendingCurrent','hydromancerDelugeCrown','waveriderTideMirror']){
 const {party,world}=fixture();
 cast(party[1],world,id,'cryomancer');
 const duration=party[1].buffs.defense.timer;
 for(const actor of party)assert(actor.buffs.defense?.cryo,id+' granted armor');
 for(let i=1;i<=Math.ceil(duration*20)+1;i++){
  now+=.05;
  for(const actor of party)updateCombat(actor,world,aim,.05,now,()=>{});
  if(i===1)for(const actor of party)assert(Math.abs(actor.buffs.defense.timer-(duration-.05))<1e-6,id+' should count down once');
 }
 for(const actor of party)assert(!actor.buffs.defense,id+' should expire without taking damage');
 if(id==='hydromancerBubbleWard'){
  cast(party[1],world,'hydromancerMendingCurrent','cryomancer');
  assert(party[1].buffs.defense.reduction<.24,'Expired armor cannot increase the next ward');
 }
 console.log('PASS',id,'expires on all four players');
}
const foe={id:'foe',kind:'rat',name:'Rat',x:350,y:320,hp:1000,maxHp:1000,damage:30,r:10};
for(let slot=0;slot<4;slot++)for(const morph of [null,'sunken','cryomancer'])for(const id of ['hydromancerMendingCurrent','hydromancerBubbleWard']){
 const {party,world}=fixture(),caster=party[slot],pets=party.map(p=>p.summons[0]);
 const before=party.map(p=>p.spirit);
 cast(caster,world,id,morph);
 assert(caster.spirit<1000,'Only the caster pays the spell cost');
 for(const [i,p] of party.entries()){
  if(i!==slot){assert.equal(p.spirit,before[i]);assert(!p.cooldowns[id]);}
  for(const recipient of [p,pets[i]]){
   if(id==='hydromancerMendingCurrent')assert(recipient.hp>20&&recipient.hp<=100,`P${slot+1} ${morph} heals ${recipient.id}`);
   else {
    assert(morph==='cryomancer'?recipient.buffs.defense?.timer>0:recipient.buffs.bubbleWard?.until>now,`${morph} wards ${recipient.id}`);
    if(recipient.kindTag==='summon'){
     const result=applyTargetDamage(foe,recipient,30,world,()=>{},{now});
     assert(result.hpDamage<30,`${morph} ward reduces actual summon damage`);
    }
   }
  }
 }
 if(morph!=='cryomancer'&&id==='hydromancerMendingCurrent')assert.equal(pets[slot].hp,party[slot].hp,'Summon receives caster healing scaling exactly as a player');
}
console.log('PASS P1–P4 original, Sunken and Cryomancer healing/wards reach all four players and their summons; payer and damage absorption verified');

for(const exclusion of ['range','dead','removed','dismissed','inactive','ownerInactive','ownerDowned']){
 const {party,world}=fixture(),target=party[1].summons[0];
 if(exclusion==='range')target.x=1000;
 if(exclusion==='dead'){target.hp=0;target.alive=false;}
 if(exclusion==='removed')target.remove=true;
 if(exclusion==='dismissed')target.dismissed=true;
 if(exclusion==='inactive')target.active=false;
 if(exclusion==='ownerInactive')party[1].active=false;
 if(exclusion==='ownerDowned')party[1].lifeState='downed';
 const hp=target.hp;cast(party[3],world,'hydromancerMendingCurrent');cast(party[3],world,'hydromancerBubbleWard');
 assert.equal(target.hp,hp,exclusion);assert(!target.buffs.bubbleWard,exclusion);
}
{
 const {party,world}=fixture(),p=party[0],target=p.summons[0];
 party[1].summons.push(target);assert.equal(getLivingPartySupportTargets(p).filter(a=>a===target).length,1);
 cast(p,world,'hydromancerMendingCurrent');assert.equal(target.hp,p.hp,'Duplicate reference is healed once');
 p.cooldowns={};target.hp=target.maxHp-1;cast(p,world,'hydromancerMendingCurrent');assert.equal(target.hp,target.maxHp,'Healing caps at max HP');
 const originalExpiry=now+100;target.buffs.bubbleWard={until:originalExpiry,flatAbsorb:999};p.cooldowns={};cast(p,world,'hydromancerBubbleWard');
 assert(target.buffs.bubbleWard.flatAbsorb>=999&&target.buffs.bubbleWard.until>=originalExpiry,'A stronger active ward is retained');
}
console.log('PASS range, lifecycle/owner exclusions, duplicate references, overheal cap and stronger active wards');

for(let slot=0;slot<4;slot++)for(const morph of ['base','sunken','cryomancer']){
 const {party,world}=fixture(),p=party[slot];
 const nymph={...pet('nymph',328),kind:'seaNymph',summonMorph:morph,hp:100,attackCooldown:0};p.summons.push(nymph);
 const targets=getLivingPartySupportTargets(p).filter(t=>t!==nymph);
 for(const target of targets){
  for(const t of getLivingPartySupportTargets(p)){t.hp=t.maxHp;t.buffs={bubbleWard:{until:now+100,flatAbsorb:12}};}
  target.hp=10;nymph.attackCooldown=0;nymph.nymphHealCooldown=0;
  assert(supportSeaNymph(nymph,p,world,now,getAbilityById('waveriderSummonSeaNymph'),()=>{},1));
  assert(target.hp>10&&target.hp<=target.maxHp,`P${slot+1} ${morph} nymph heals ${target.id}`);
  target.hp=target.maxHp;target.buffs={};nymph.attackCooldown=0;nymph.nymphWardCooldown=0;
  world.enemies=[{...foe,x:target.x+15,y:target.y}];
  assert(supportSeaNymph(nymph,p,world,now,getAbilityById('waveriderSummonSeaNymph'),()=>{},1));
  assert(target.buffs.bubbleWard?.until>now,`P${slot+1} ${morph} nymph wards ${target.id}`);
 }
 const outside=pet('outside',1000),removed=pet('removed');removed.remove=true;p.summons.push(outside,removed);
 for(const t of getLivingPartySupportTargets(p))t.hp=t.maxHp;
 outside.hp=removed.hp=1;nymph.attackCooldown=0;nymph.nymphHealCooldown=0;nymph.nymphWardCooldown=1;
 assert(!supportSeaNymph(nymph,p,world,now,getAbilityById('waveriderSummonSeaNymph'),()=>{},1));
 assert.equal(outside.hp,1);assert.equal(removed.hp,1);
}
console.log('PASS P1–P4 Sea Nymphs in all forms heal and shield each allied player/summon with normal triage, range and exclusions');

{
 const {party,world}=fixture(),p=party[0],s=p.summons[0];
 s.hp=s.maxHp;s.buffs.defense={timer:1,reduction:.3};
 updateSummons(.4,p,world,()=>{},now);assert.equal(s.buffs.defense.timer,.6);
 updateSummons(.7,p,world,()=>{},now);assert.equal(s.buffs.defense.timer,0);
 const result=applyTargetDamage(foe,s,30,world,()=>{},{now});assert.equal(result.hpDamage,30,'Expired summon defense stops absorbing damage');
}
console.log('PASS summon morph wards tick once in simulation and expire before subsequent damage');

{
 const {party,world}=fixture(),p=party[0],s=p.summons[0];
 cast(p,world,'hydromancerBubbleWard','cryomancer');s.hp=s.maxHp;
 const reduced=s.buffs.defense.reduction;
 const enemy={...foe,id:'basic',subclassSilencedUntil:now+100,attackCooldown:0,attackRate:1,speed:0,aggro:3};world.enemies=[enemy];
 assert(beginBasicEnemyAttack(enemy,s,now,60));
 updateEnemies(.5,p,world,()=>{},now);
 assert.equal(s.maxHp-s.hp,Math.ceil(enemy.damage*(1-reduced)),'Basic enemy strikes respect the summon morph ward');
 const saved=normalizeProfileSave(p);
 assert(!saved.summons[0].buffs.defense&&s.buffs.defense,'Reload clears temporary summon defense without mutating the live shield');
}
console.log('PASS basic enemy strike mitigation and non-mutating session shield cleanup on load');
