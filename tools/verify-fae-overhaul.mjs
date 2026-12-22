import assert from 'node:assert/strict';
import {addItem,createPlayer,chooseClass,migratePlayer} from '../src/player.js';
import {equipGearEntry} from '../src/equipmentProgressionSystem.js';
import {getAbilityById} from '../src/data.js';
import {assignAbilityToSlot,unlockActiveAbility} from '../src/abilityLoadoutSystem.js';
import {getAbilityMastery} from '../src/abilityMasterySystem.js';
import {selectAbilityMorph} from '../src/abilityMorphSystem.js';
import {resolveSubclassAbility,SUBCLASS_SKILL_PLANS} from '../src/subclassVariants.js';
import {attack,getPlayerMovementMultiplier,updateCombat,updateEnemies,updateSummons,useAbility} from '../src/combat.js';
import {makeEnemy} from '../src/overworldUtils.js';
import {getEnemyTargetId} from '../src/coopEnemyScaling.js';
import {createProceduralSideZoneWorld} from '../src/sideZoneSystem.js';
import {beginGroveMove,updateGroveCombat} from '../src/blightedGroveCombat.js';
import {getFaeCombatLabel} from '../src/subclassCombat.js';
import {activeFaeWings,faeCompanionTier,FAE_WINGS} from '../src/faeTuning.js';
import {sanitizeForSave} from '../src/gameSave.js';
import {normalizeProfileSave} from '../src/saveProfiles.js';
import {abilitySummary} from '../src/uiInformation.js';
import {synchronizeSummonEvolution} from '../src/summonEvolution.js';

const ironroot='thornbinderBriarHook',wildshape='thornbinderRosebiteBurst',lash='thornbinderThornLash';
const summon='thornbinderSummonThornlings',storm='thornbinderThornstorm';
const ids=Object.keys(SUBCLASS_SKILL_PLANS).filter(id=>id.startsWith('thornbinder'));
const aim={combatAimX:1,combatAimY:0,hasAim:true};
const log=()=>{};
let now=100;
Object.defineProperty(performance,'now',{configurable:true,value:()=>now*1000});
const scene=()=>({mode:'dungeon',width:50,height:25,tiles:Array.from({length:25},()=>Array.from({length:50},()=>({passable:true}))),
  objects:[],enemies:[],effects:[],drops:[]});
function setup(chosen, weapon='rootStaff'){
  now=100;
  const p=createPlayer('Fae'),w=scene();
  chooseClass(p,'thornbinder');
  for(const skill of Object.values(p.skillState.skills))skill.level=20;
  migratePlayer(p);
  if(weapon){
    assert(addItem(p,weapon,1));
    assert(equipGearEntry(p,p.inventory.findIndex(entry=>entry.id===weapon)));
  }
  for(const [i,id] of chosen.entries()){
    unlockActiveAbility(p,id,{autoAssignEmpty:false});
    getAbilityMastery(p,id,true).level=20;
    assert(assignAbilityToSlot(p,i,id).ok);
    assert(selectAbilityMorph(p,id,'fae',now).ok);
  }
  Object.assign(p,{id:'fae',x:320,y:330,spiritAwakened:true});
  updateCombat(p,w,{},0,now,log);p.spirit=p.maxSpirit=1000;
  return {p,w};
}
function enemy(w,x=465,y=330,hp=10000){
  const e={id:'enemy'+w.enemies.length,x,y,hp,maxHp:hp,kind:'rat',radius:12,combatTargetKind:'player',combatTargetId:'fae'};
  w.enemies.push(e);return e;
}
const cast=(f,index)=>useAbility(index,f.p,f.w,log,now,aim);
function step(f,seconds,input=aim){
  const dt=1/60;
  for(let i=0;i<Math.round(seconds/dt);i++){
    now+=dt;
    updateCombat(f.p,f.w,input,dt,now,log);
    updateSummons(dt,f.p,f.w,log,now);
    f.w.effects=f.w.effects.filter(e=>(e.age+=dt)<e.ttl);
  }
}

for(const gear of ['rootStaff','hunterBow','dullUtilityDagger',null]){
  for(const id of ids){
    const f=setup([id],gear), e=enemy(f.w);
    const item=f.p.equipment.weapon;
    const beforeSpirit=f.p.spirit;
    assert(cast(f,0),`${id} / ${gear}`);
    const a=resolveSubclassAbility(f.p,id);
    assert.equal(a.costType,'spirit');
    assert.equal(f.p.equipment.weapon,item);
    assert(f.p.spirit<beforeSpirit);
    assert.match(abilitySummary(a,f.p),/Spirit/);
    if(id==='thornbinderBriarstride')assert(f.p.x>320);
    if(a.faeMark)assert(e.hp<e.maxHp);
  }
}
console.log(`PASS ${ids.length} Fae morphs cast and spend Spirit with a staff, bow, dagger and unarmed`);

const spellDamage=(id,wings)=>{
  const f=setup([wildshape,id]),e=enemy(f.w);
  if(wings)assert(cast(f,0));
  assert(cast(f,1));
  step(f,.73);
  return e.maxHp-e.hp;
};
const direct=spellDamage(ironroot,false),winged=spellDamage(ironroot,true);
assert(direct>0&&Math.abs(winged/direct-1.25)<.05,[direct,winged]);
assert.equal(spellDamage(storm,false),spellDamage(storm,true));
const minionDamage=wings=>{
  const f=setup([wildshape,summon]),e=enemy(f.w,395);
  if(wings)assert(cast(f,0));
  assert(cast(f,1));
  step(f,2);
  return e.maxHp-e.hp;
};
const minion=minionDamage(false);
assert(minion>0);
assert.equal(minionDamage(true),minion,'Wings cannot buff companions');
const weaponDamage=wings=>{
  const f=setup([wildshape],'dullUtilityDagger');
  if(wings){
    assert(cast(f,0));
    assert(!attack(f.p,f.w,log,now,aim),'a weapon cannot swing during the Wings cast');
    step(f,.8);
  }
  const e=enemy(f.w,f.p.x+22,f.p.y);
  assert(attack(f.p,f.w,log,now,aim));
  assert.equal(f.p.combatState.attackMove.weaponType,'dagger');
  step(f,.6);
  return e.maxHp-e.hp;
};
const originalRandom=Math.random;
Math.random=()=>.99;
const basic=weaponDamage(false),wingedBasic=weaponDamage(true);
Math.random=originalRandom;
assert(basic>0);
assert.equal(wingedBasic,Math.ceil(basic*1.25));
{
  const f=setup([wildshape,ironroot]);
  const prior=getPlayerMovementMultiplier(f.p);
  assert(cast(f,0));
  assert.equal(getPlayerMovementMultiplier(f.p),prior*1.2);
  assert.equal(getFaeCombatLabel(f.p,now),'Wings Unbound 17s');
  assert(!f.p.thornbinderFormVisual);
  assert.equal(activeFaeWings(f.p,now).until,now+FAE_WINGS.duration);
  assert.equal(f.p.cooldowns[wildshape],undefined);
  const attacker=makeEnemy('hollowling','threat','Threat',f.p.x/32+.6,f.p.y/32,{hp:900,damage:38});
  Object.assign(attacker,{aggro:4,attackCooldown:0,combatTargetKind:'player',combatTargetId:getEnemyTargetId(f.p)});
  f.w.enemies.push(attacker);
  const hp=f.p.hp;
  for(let i=0;i<84;i++){
    now+=1/60;updateEnemies(1/60,f.p,f.w,log,now);
  }
  assert(f.p.hp<hp&&activeFaeWings(f.p,now),'An actual attack punishes a stationary winged player');
  f.w.enemies=[];
  const saved=normalizeProfileSave(sanitizeForSave({...f.p,cooldownClockSeconds:now}));
  assert(!saved.buffs.faeWings);
  assert.equal(saved.cooldowns[wildshape],now);
  assert.equal(f.p.cooldowns[wildshape],undefined,'Saving only stamps the snapshot');
  assert.equal(saved.abilityMorphs[wildshape],'fae');
  assert.deepEqual(saved.loadout.abilitySlots,f.p.loadout.abilitySlots);
  now=116.99;updateCombat(f.p,f.w,{},.01,now,log);
  assert(activeFaeWings(f.p,now));assert(!cast(f,0));
  now=117;assert(!cast(f,0),'Recovery starts at expiry even when input runs before the update');
  assert.equal(f.p.cooldowns[wildshape],117);
  assert(!activeFaeWings(f.p,now));
  assert.equal(getPlayerMovementMultiplier(f.p),prior);
  now=123.99;assert(!cast(f,0));
  now=124;assert(cast(f,0));assert(activeFaeWings(f.p,now));
  now+=.02;updateCombat(f.p,scene(),{},.02,now,log);
  assert(!activeFaeWings(f.p,now));
  assert.equal(f.p.cooldowns[wildshape],now,'An interrupted form starts recovery immediately');
}
console.log('PASS Wings movement, direct damage, 17-second duration, 7-second post-form recovery, save and interruption handling');

{
  const f=setup([wildshape]);assert(cast(f,0));
  now=120;updateCombat(f.p,f.w,{},.05,now,log);
  assert.equal(f.p.cooldowns[wildshape],117,'A delayed update still uses the scheduled end time');
  assert(!f.p.thornbinderFormVisual);
  const snapshot=sanitizeForSave({...f.p,cooldownClockSeconds:now});
  now=500;const loaded=normalizeProfileSave(snapshot);
  assert.equal(loaded.cooldowns[wildshape],497,'Reloading preserves the four seconds of recovery left');
  assert(!useAbility(0,loaded,f.w,log,503.99,aim));
  assert(useAbility(0,loaded,f.w,log,504,aim));
}

{
  const f=setup([wildshape,ironroot,'thornbinderLivingBriar'],'dullUtilityDagger'), p=f.p;
  const ally=createPlayer('Acolyte');
  chooseClass(ally,'gravecaller');Object.assign(ally,{x:352,y:335,hp:35,maxHp:100});
  p.coop={players:[ally]};p.hp=p.maxHp*.3;
  const onLane=enemy(f.w,505,350),offLane=enemy(f.w,480,378);
  assert(cast(f,1));
  assert(f.w.effects.some(e=>e.phase==='laneTell'));
  step(f,.10);assert.equal(onLane.hp,onLane.maxHp);
  step(f,.65);assert(onLane.hp<onLane.maxHp);assert.equal(offLane.hp,offLane.maxHp);
  assert(cast(f,0));
  const distantHp=onLane.hp;
  assert(!attack(p,f.w,log,now,aim),'finish the cast before the dagger combo');
  step(f,.8);
  for(let i=0;i<3;i++){
    assert(attack(p,f.w,log,now,aim));p.y+=1;
    assert.equal(p.combatState.attackMove.weaponType,'dagger');
    step(f,.63);
  }
  assert.equal(onLane.hp,distantHp);
  assert.equal(ally.hp,35);
  assert(!f.w.effects.some(e=>e.phase==='mend'||e.phase==='volley'));
  assert(!p.thornbinderFormVisual&&activeFaeWings(p,now),'Normal attacks leave the Wings window active');
  assert.equal(p.cooldowns[wildshape],undefined);assert(!cast(f,0));
  assert(cast(f,2));
  assert(f.w.effects.some(e=>e.phase==='mend'&&e.endX===ally.x));
  step(f,.9);
  assert(ally.hp>35&&ally.floatingTexts.some(e=>String(e.text).includes('Fae Mend')));
}
console.log('PASS aimed piercing lane, ordinary attacks during Wings, and Living Briar ally-directed healing');

{
  const f=setup([summon,ironroot]),p=f.p,w=f.w;
  const close=enemy(w,450,410),priority=enemy(w,605,330);
  close.combatTargetKind=priority.combatTargetKind=null;
  assert(cast(f,0));
  let previous;
  for(const mastery of [1,5,10,20,50]){
    getAbilityMastery(p,summon,true).level=mastery;
    synchronizeSummonEvolution(p.summons[0],p);
    const tier=faeCompanionTier(p.summons[0]);
    if(previous){
      assert(tier.cadence>previous.cadence);
      assert(tier.healingRange>previous.healingRange);
      assert(tier.pursuit>previous.pursuit);
    }
    previous=tier;
  }
  step(f,.5);assert.equal(close.hp,close.maxHp,'No unattended pull');
  assert(cast(f,1));step(f,1.4);
  assert(p.summons.some(s=>s.targetEnemyId===priority.id));
  assert(priority.hp<priority.maxHp);
  assert.equal(close.hp,close.maxHp);
  priority.hp=0;step(f,1);assert(p.summons.some(s=>s.targetEnemyId===close.id));
  p.x=1100;step(f,1.5);assert(p.summons.every(s=>!s.targetEnemyId&&Math.hypot(s.x-p.x,s.y-p.y)<180));
}
console.log('PASS all five mastery tiers, player-focused pursuit, post-kill reacquisition and disengage regroup');

{
  const f=setup([summon]),p=f.p;
  const ally=createPlayer('Wounded partner');
  chooseClass(ally,'gravecaller');
  Object.assign(ally,{x:345,y:340,hp:35,maxHp:100});
  p.coop={players:[ally]};
  assert(cast(f,0));
  for(const minion of p.summons)Object.assign(minion,{x:660,y:335,healPulseTimer:0});
  step(f,.7);
  assert(f.w.effects.some(effect=>effect.phase==='mend'&&Math.abs(effect.endX-ally.x)<1));
  step(f,.85);
  assert(ally.hp>35,'The healer moves back into range before sending its pulse');
}
console.log('PASS the healing companion moves into range of a wounded co-op partner');

for(const mastery of [5,10]){
  const id='thornbinderSummonElderThornbeast',f=setup([id]);
  getAbilityMastery(f.p,id,true).level=mastery;
  assert(cast(f,0));
  const elder=f.p.summons[0];
  const primary=enemy(f.w,elder.x+14,elder.y);
  primary.combatTargetKind='summon';primary.combatTargetId=elder.id;
  const nearby=enemy(f.w,primary.x+35,primary.y);
  elder.elderDevourCooldown=0;
  step(f,.14);
  assert(primary.hp<primary.maxHp);
  assert.equal(nearby.hp<nearby.maxHp,mastery>=10,'The stage-three elder cleave unlocks at mastery 10');
}
console.log('PASS the evolved Elder cleaves nearby foes through its ordinary summon hit');

{
  const f=setup([wildshape]);
  f.w=createProceduralSideZoneWorld({type:'hollowGrove',playerCount:1});
  const boss=f.w.enemies.find(e=>e.groveMother);
  Object.assign(f.p,f.w.bossRoomCenter);
  f.w.bossArena.phase='active';
  boss.arenaDormant=false;
  assert(cast(f,0));
  const attack=beginGroveMove(boss,f.w,f.p,'seeds');
  const hp=f.p.hp;
  updateGroveCombat(boss,f.w,f.p,attack.tell-.001,now);
  assert.equal(f.p.hp,hp,'The authored warning still gives the player time to move');
  updateGroveCombat(boss,f.w,f.p,.002,now+.002);
  assert(f.p.hp<hp&&activeFaeWings(f.p,now+.002),'Wings provide no protection inside a live boss warning');
}
console.log('PASS standing in the Mother of Briars warning during Wings Unbound still costs health');
