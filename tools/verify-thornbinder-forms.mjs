import assert from 'node:assert/strict';
import {ITEMS,getAbilityById} from '../src/data.js';
import {createPlayer,chooseClass,addItem,migratePlayer} from '../src/player.js';
import {equipGearEntry,unequipGearEntry} from '../src/equipmentProgressionSystem.js';
import {assignAbilityToSlot,unlockActiveAbility} from '../src/abilityLoadoutSystem.js';
import {getAbilityMastery} from '../src/abilityMasterySystem.js';
import {selectAbilityMorph,getSelectedAbilityMorph} from '../src/abilityMorphSystem.js';
import {getLevelingSkills} from '../src/classData.js';
import {applyDefensiveDamage} from '../src/combatActions.js';
import {onPlayerTookDamage} from '../src/classPassives.js';
import {attack,useAbility,updateAbilityInput,updateCombat} from '../src/combat.js';
import {IRONROOT_SLAM,WILDSHAPE} from '../src/thornbinderFormProfiles.js';
import {createSaveState,migrateSaveState} from '../src/gameSave.js';
import {moveActorWithCollision} from '../src/world.js';

let now=100;
Object.defineProperty(globalThis,'performance',{value:{now:()=>now*1000},configurable:true});
const aim={combatAimX:1,combatAimY:0,hasAim:true};
const forms=['base','fae','petalknight'];
const log=()=>{};

function fixture(family) {
  now=100;
  const p=createPlayer('Thornbinder test');
  chooseClass(p,'thornbinder');
  p.skillState.combat.level=99;
  migratePlayer(p);
  Object.assign(p,{x:320,y:320,dirX:1,dirY:0,spiritAwakened:true});
  const w={mode:'dungeon',width:40,height:30,tiles:Array.from({length:30},()=>Array.from({length:40},()=>({passable:true,biome:'grass'}))),
    enemies:[],effects:[],objects:[],drops:[]};
  updateCombat(p,w,{},0,now,log);
  p.maxSpirit=p.spirit=1000;
  p.maxStamina=p.stamina=1000;
  p.hp=p.maxHp;
  p.loadout.abilitySlots=[null,null,null,null,null];
  for(const [slot,id] of [IRONROOT_SLAM,WILDSHAPE].entries()){
    unlockActiveAbility(p,id,{autoAssignEmpty:false});
    assert(assignAbilityToSlot(p,slot,id).ok);
    getAbilityMastery(p,id,true).level=20;
    assert(selectAbilityMorph(p,id,family,now).ok);
  }
  return {p,w,family};
}

function equip(p,id) {
  if(!id)assert(!p.equipment.weapon||unequipGearEntry(p,'weapon'));
  else if(p.equipment.weapon!==id){
    assert(addItem(p,id,1),id);
    assert(equipGearEntry(p,p.inventory.findIndex(entry=>entry.id===id)),id);
  }
  assert.equal(p.equipment.weapon,id);
}

let enemyId=0;
function foe(c,x,y,extra={}) {
  const e={id:'foe-'+(++enemyId),kind:'rat',name:'Test foe',x:c.p.x+x,y:c.p.y+y,hp:10000,maxHp:10000,radius:12,attackCooldown:5,...extra};
  c.w.enemies.push(e);
  return e;
}

function advance(c,seconds,input={}) {
  for(let i=0;i<Math.ceil(seconds/.025);i++){
    now+=.025;
    updateCombat(c.p,c.w,{...aim,...input},.025,now,log);
  }
}

function skillInput(c,input,dt=.025) {
  now+=dt;
  const frame={...aim,...input};
  const result=updateAbilityInput(c.p,c.w,frame,dt,now,log);
  updateCombat(c.p,c.w,frame,dt,now,log);
  return result;
}

function chargeSlam(c,seconds=0) {
  assert(skillInput(c,{ability0Pressed:true,ability0Held:true}));
  for(let i=0;i<Math.ceil(seconds/.025);i++)skillInput(c,{ability0Held:true});
  assert(skillInput(c,{ability0Released:true}));
}

function basic(c) {
  advance(c,.025,{attackPressed:true,attackHeld:true});
  advance(c,.075,{attackHeld:true});
  advance(c,.45);
}

const weapons=new Map();
for(const item of Object.values(ITEMS)){
  if(item.slot==='weapon'&&item.weaponType&&!item.endgameExclusive&&!weapons.has(item.weaponType))weapons.set(item.weaponType,item.id);
}
const allTypes=new Set(Object.values(ITEMS).filter(i=>i.slot==='weapon').map(i=>i.weaponType));
assert.deepEqual(new Set(weapons.keys()),allTypes);
weapons.set('unarmed',null);

for(const family of forms)for(const [weapon,id] of weapons){
  const c=fixture(family);
  equip(c.p,id);
  const equipment=JSON.stringify([c.p.equipment,c.p.equippedGear,c.p.inventory]);
  const front=foe(c,59,0), side=foe(c,family==='fae'?169:56,family==='fae'?10:-32), rear=foe(c,-42,0);
  chargeSlam(c,.8);
  advance(c,.45);
  assert(front.hp<front.maxHp&&side.hp<side.maxHp,`${family}/${weapon} must hit both enemies`);
  assert.equal(rear.hp,rear.maxHp);
  assert(!c.p.combatState.attacking);
  assert.equal(JSON.stringify([c.p.equipment,c.p.equippedGear,c.p.inventory]),equipment);

  const wild=fixture(family);
  equip(wild.p,id);
  const loadout=JSON.stringify([wild.p.equipment,wild.p.equippedGear,wild.p.inventory]);
  const close=foe(wild,55,4);
  const far=foe(wild,190,5);
  const hp=[close.hp,far.hp];
  assert(useAbility(1,wild.p,wild.w,log,now,aim));
  assert.equal(close.hp,hp[0]);
  for(const step of [1,2,3]){
    basic(wild);
    assert.equal(wild.p.combatState.attacking,false);
    assert.equal(wild.p.combatState.heavyChargeActive,false);
    assert.equal((wild.p.combatState.projectiles||[]).length,0);
    assert.equal(wild.w.effects.filter(f=>f.kind==='thornbinderForm'&&f.step===step&&['swing','volley'].includes(f.phase)).length,family==='fae'?3:1);
    assert(moveActorWithCollision(wild.p,wild.w,2,0));
  }
  assert(close.hp<hp[0]);
  assert.equal(far.hp<hp[1],family==='fae');
  assert.equal(wild.p.thornbinderFormVisual,null);
  assert.equal(JSON.stringify([wild.p.equipment,wild.p.equippedGear,wild.p.inventory]),loadout);
  assert(attack(wild.p,wild.w,log,now,aim),'Normal attacks resume immediately');
}
console.log(`PASS ${forms.length*weapons.size} form / weapon-family combinations for both skills, shieldless, with unarmed, movement and gear preservation`);

const quick=fixture('base');
const near=foe(quick,66,21), outside=foe(quick,73,-65);
chargeSlam(quick);
assert(near.hp<near.maxHp);
assert.equal(outside.hp,outside.maxHp);
assert(!near.staggerTimer);
const full=fixture('base');
const charged=foe(full,66,21), wider=foe(full,73,-65), boss=foe(full,65,-8,{bossType:'malakar'}),elite=foe(full,70,-38,{elite:true});
chargeSlam(full,.8);
assert(charged.maxHp-charged.hp>near.maxHp-near.hp);
assert(wider.hp<wider.maxHp&&charged.staggerTimer>0&&wider.staggerTimer>0);
assert(boss.hp<boss.maxHp&&!boss.staggerTimer);
assert(elite.hp<elite.maxHp&&!elite.staggerTimer);
const mid=fixture('base'),midTarget=foe(mid,70,5);
chargeSlam(mid,.37);
assert(mid.w.effects.find(f=>f.phase==='slam').level===1&&midTarget.staggerTimer>0);
const wallSlam=fixture('base');
for(const row of wallSlam.w.tiles)row[12].passable=false;
const behindStone=foe(wallSlam,91,0);
chargeSlam(wallSlam);
assert.equal(behindStone.hp,behindStone.maxHp);
const wedge=wallSlam.w.effects.find(f=>f.phase==='slam');
assert(wedge.edgeRanges[8]<wedge.range);
const wall=fixture('fae');
for(const row of wall.w.tiles)row[13].passable=false;
const covered=foe(wall,150,0),exposed=foe(wall,69,0);
chargeSlam(wall);
advance(wall,.5);
assert.equal(covered.hp,covered.maxHp);
assert(exposed.hp<exposed.maxHp);
console.log('PASS tap versus full charge, wider wedge, boss and elite stagger resistance, and terrain occlusion');

const petal=fixture('petalknight'),striker=foe(petal,50,0);
assert(useAbility(1,petal.p,petal.w,log,now,aim));
assert(!applyDefensiveDamage(petal.p,50,log,striker,petal.w,now).blocked);
onPlayerTookDamage(petal.p,50,striker,petal.w,log,now);
advance(petal,.025);
assert.equal(striker.hp,striker.maxHp);
assert(!skillInput(petal,{ability1Pressed:true,ability1Held:true}),'Wildshape hold guards instead of recasting');
for(let i=0;i<5;i++)applyDefensiveDamage(petal.p,80,log,striker,petal.w,now);
advance(petal,.025,{ability1Held:true});
assert.equal(striker.maxHp-striker.hp,30);
assert.equal(petal.w.effects.filter(f=>f.phase==='reflect').length,3);
assert(skillInput(petal,{ability0Pressed:true,ability0Held:true}));
assert(applyDefensiveDamage(petal.p,40,log,striker,petal.w,now).blocked);
assert(skillInput(petal,{ability0Released:true}));
assert(petal.w.effects.find(f=>f.phase==='slam').empowered);
const late=fixture('petalknight'),lateStriker=foe(late,48,0);
assert(assignAbilityToSlot(late.p,4,'block').ok);
advance(late,.4,{ability4Held:true});
assert(applyDefensiveDamage(late.p,25,log,lateStriker,late.w,now).blocked);
advance(late,.025);
assert(useAbility(0,late.p,late.w,log,now,aim));
assert(!late.w.effects.find(f=>f.phase==='slam').empowered);
console.log('PASS Petalknight shieldless guard, timed slam empowerment, and capped guard-only reflection');

for(const solo of [true,false]){
  const c=fixture('fae');
  c.p.hp=Math.floor(c.p.maxHp*.46);
  const ally=createPlayer('Wounded ally');
  Object.assign(ally,{x:350,y:370,hp:25,active:true,maxHp:100,lifeState:'alive'});
  if(!solo)c.p.coop={players:[ally]};
  const ownerHp=c.p.hp,allyHp=ally.hp;
  foe(c,70,0);foe(c,115,14);foe(c,170,-17);
  assert(useAbility(1,c.p,c.w,log,now,aim));
  basic(c);basic(c);
  assert(!c.w.effects.some(f=>f.phase==='mend'));
  basic(c);
  advance(c,.65);
  assert.equal(c.w.effects.filter(f=>f.phase==='mend').length,1);
  assert.equal(c.p.hp>ownerHp,solo);
  assert.equal(ally.hp>allyHp,!solo);
}
const swapped=fixture('base');
assert(useAbility(1,swapped.p,swapped.w,log,now,aim));
basic(swapped);
equip(swapped.p,'hunterBow');
basic(swapped);basic(swapped);
assert.deepEqual(swapped.w.effects.filter(f=>f.phase==='swing').map(f=>f.step),[1,2,3]);
const expired=fixture('base');
assert(useAbility(1,expired.p,expired.w,log,now,aim));
advance(expired,7.1);
assert(!expired.p.thornbinderFormVisual);
assert(attack(expired.p,expired.w,log,now,aim));
console.log('PASS one healing flight to a wounded ally or solo caster, weapon changes and timeout');

const saved=fixture('fae');
assert(useAbility(1,saved.p,saved.w,log,now,aim));
const reloaded=migrateSaveState(createSaveState({player:saved.p,world:saved.w})).player;
assert.equal(getAbilityById(IRONROOT_SLAM).name,'Ironroot Slam');
assert.equal(getAbilityById(WILDSHAPE).name,'Wildshape');
assert(getLevelingSkills('thornbinder').includes(WILDSHAPE));
for(const [slot,id] of [IRONROOT_SLAM,WILDSHAPE].entries()){
  assert.equal(reloaded.loadout.abilitySlots[slot],id);
  assert.equal(getSelectedAbilityMorph(reloaded,id),'fae');
  assert.equal(getAbilityMastery(reloaded,id).level,20);
}
assert(!reloaded.thornbinderFormVisual);
console.log('PASS legacy Thornbinder IDs, unlock slot, mastery, morph and hotbar survive a save round trip');
