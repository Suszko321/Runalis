import assert from 'node:assert/strict';
import {createPlayer,chooseClass,migratePlayer} from '../src/player.js';
import {getCoreSkills,RUNALIS_CLASSES} from '../src/classData.js';
import {assignAbilityToSlot,getAbilityAvailability} from '../src/abilityLoadoutSystem.js';
import {normalizeProfileSave} from '../src/saveProfiles.js';
import {sanitizeForSave} from '../src/gameSave.js';
import {getGuardBinding,getControllerGuardHeld,getKeyboardAbilitySlot} from '../src/abilityBindings.js';
import {createControllerManager,getControllerInput} from '../src/inputController.js';
import {updateAbilityInput,updateCombat} from '../src/combat.js';
import {isBlocking,applyDefensiveDamage} from '../src/combatActions.js';
import {getAbilityMastery} from '../src/abilityMasterySystem.js';
import {grantSharedCombatKillXp,recordEnemyCombatContribution} from '../src/combatProgression.js';
import {affinityMultiplier} from '../src/progressionProfiles.js';
import {upgradeAbilityRank} from '../src/skillTreeSystem.js';

function actor(classId='gravecaller') {
  const p=createPlayer('Guard tester');
  chooseClass(p,classId);
  Object.assign(p,{id:'guard-tester',x:260,y:320,dirX:1,dirY:0,spiritAwakened:true,stamina:200,maxStamina:200});
  return p;
}
function arena() {
  return {mode:'dungeon',width:30,height:22,
    tiles:Array.from({length:22},()=>Array.from({length:30},()=>({biome:'grass',passable:true}))),
    enemies:[],objects:[],effects:[],drops:[]};
}
function tick(p,w,input) {
  const t=performance.now()/1000;
  updateAbilityInput(p,w,input,.05,t);
  updateCombat(p,w,input,.05,t);
}

for (const id of Object.keys(RUNALIS_CLASSES).filter(id=>getCoreSkills(id).length===5)) {
  const p=actor(id);
  assert(getAbilityAvailability(p,'block').usable);
  assert.deepEqual(p.loadout.abilitySlots,Array(5).fill(null));
}
for (const slots of [['graveSpark','summonLich','bloodLance'],['graveSpark','summonLich','bloodLance','soulSiphon']]) {
  for (const version of [undefined,2,3]) {
    const p=normalizeProfileSave({name:'Legacy',classId:'gravecaller',loadout:{abilitySlots:slots},abilityLayoutVersion:version});
    migratePlayer(p);
    assert.deepEqual(p.loadout.abilitySlots,[...slots,...(slots.length===3?[null]:[]),'block']);
  }
}
const bindings={abilityKeys:['g','r','x','4','f'],guardMouse:3,guardButton:14};
const profile=actor();
profile.inputBindings=bindings;
const loaded=normalizeProfileSave(sanitizeForSave(profile));
assert.deepEqual(loaded.inputBindings,bindings);
assert.equal(getKeyboardAbilitySlot('g',loaded),0);
assert.deepEqual(getGuardBinding(loaded,'guardKey'),['v','V']);
assert.deepEqual(getGuardBinding(loaded,'guardMouse'),[3,'Mouse 4']);

const manager=createControllerManager();
for (const [i,button] of [11,14].entries()) {
  const slot=manager.slots[i];
  slot.connected=true;
  slot.buttons=Array(17).fill(false);
  slot.prevButtons=Array(17).fill(false);
  slot.buttons[button]=true;
}
const a=actor(), b=loaded;
assert(getControllerGuardHeld(a,getControllerInput(manager,0)));
assert(getControllerGuardHeld(b,getControllerInput(manager,1)));
assert(!getControllerGuardHeld(a,getControllerInput(manager,1)));
assert(!getControllerGuardHeld(b,getControllerInput(manager,0)));
for (const button of [0,1,6,9,10]) {
  manager.slots[0].buttons=Array.from({length:17},(_,i)=>i===button);
  const input=getControllerInput(manager,0);
  assert(!getControllerGuardHeld(a,input));
  if(button===6) assert(input.ability4Pressed&&input.ability4Held);
}

for (const p of [a,b]) {
  const w=arena();
  tick(p,w,{blockHeld:true,attackHeld:true,attackPressed:true});
  assert(isBlocking(p));
  assert(!p.attackCharge?.active);
  const before=p.stamina;
  const hit=applyDefensiveDamage(p,100);
  assert(hit.blocked);
  assert.equal(hit.hpDamage,38);
  assert(p.stamina<before);
  p.stamina=3;
  assert(applyDefensiveDamage(p,100).guardBroken);
  assert(!isBlocking(p));
}
for (let slot=0;slot<5;slot++) {
  const p=actor(),w=arena();
  assert(assignAbilityToSlot(p,slot,'block').ok);
  tick(p,w,{[`ability${slot}Held`]:true});
  assert(isBlocking(p));
  tick(p,w,{});
  assert(!isBlocking(p));
}
const p=actor(),w=arena(),e={id:'guard-foe',x:270,y:320,hp:100,maxHp:100,xp:80,level:1};
p.skillTree.bloodlineBonusPoints=100;
function blockCost() {
  p.stamina=200;
  tick(p,w,{blockHeld:true});
  const before=p.stamina;
  assert(applyDefensiveDamage(p,100,null,e,w).blocked);
  return before-p.stamina;
}
const initialCost=blockCost();
for(let rank=2;rank<=5;rank++) assert(upgradeAbilityRank(p,'block').ok);
assert(blockCost()<initialCost);
e.hp=0;
recordEnemyCombatContribution(e,p,'scythe',10,{source:'weapon',weaponType:'scythe'});
grantSharedCombatKillXp(p,e,80);
assert(getAbilityMastery(p,'block').xp>0);
assert.equal(affinityMultiplier(p,'defence'),1.25);
assert.equal(affinityMultiplier(actor('oathkeeper'),'defence'),1.5625);
console.log('PASS dedicated Block, legacy slots, saved rebinds, controller isolation, guard mitigation, ranks, Mastery and Defence XP');
