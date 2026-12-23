import assert from 'node:assert/strict';
import {bindingsFor,bindControl,resetControls,skillKeys} from '../src/controlBindings.js';
import {getKeyboardAbilitySlot,getAbilityBindingLabel,getGuardBinding} from '../src/abilityBindings.js';
import {createControllerManager,getControllerInput,gameplayControllerInput} from '../src/inputController.js';
import {createOrbit,cyclePerspective,perspectiveName,setPerspective,toggleView} from '../src/orbitCamera.js';

const store=new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value)}});
const player={},legacy={inputBindings:{guardKey:'v',guardButton:14,abilityKeys:['z','r','x','4','f']}};
const before=JSON.stringify(legacy);
const game={player,world:{},orbit:createOrbit()};
assert.equal(perspectiveName(game),'Third Person');
for(const mode of ['First Person','Topdown','Third Person']){
 cyclePerspective(game);
 assert.equal(perspectiveName(game),mode);
 assert.equal(perspectiveName({orbit:createOrbit()}),mode);
}
setPerspective(game,'Topdown');toggleView(game,'f7');toggleView(game,'f7');
assert.equal(perspectiveName(game),'Topdown');
game.onlineSession={role:'guest'};cyclePerspective(game);
assert.equal(perspectiveName(game),'Topdown');
console.log('PASS perspective order, persistence, F7 return and multiplayer fallback');

assert.equal(getGuardBinding(legacy,'guardKey')[0],'v');
assert.equal(getKeyboardAbilitySlot('z',legacy),0);
for(const key of ['tab','escape','1','4','<img>','']){
 assert.equal(bindControl(player,'keyboard','attack',key),null);
}
for(const value of [8,9,12,-1,16,null])assert.equal(bindControl(player,'controller','attack',value),null);
assert(bindControl(player,'keyboard','forward','i').persisted);
assert.equal(bindingsFor(legacy).keyboard.guard,'v');
assert.equal(bindingsFor(legacy).keyboard.ability0,'z');
assert.equal(bindControl(player,'keyboard','attack','q').swapped,'ability0');
assert.equal(getKeyboardAbilitySlot('q',player),-1);
assert.equal(getKeyboardAbilitySlot(' ',player),0);
for(const [i,id] of skillKeys.entries())assert.equal(getKeyboardAbilitySlot(String(i+1),player),i,id);
console.log('PASS reserved shortcuts, keyboard swap, number aliases and previous character bindings');

const manager=createControllerManager(),slot=manager.slots[0];slot.connected=true;
function sample(...held){
 slot.prevButtons=slot.buttons;
 slot.buttons=Array.from({length:17},(_,i)=>held.includes(i));
 const raw=getControllerInput(manager);
 return {raw,pad:gameplayControllerInput(manager,raw,player)};
}
assert.equal(bindControl(player,'controller','attack',0).swapped,'interact');
const action=sample(0);
assert(action.raw.confirmPressed&&action.raw.interactPressed);
assert(action.pad.attackPressed&&action.pad.attackHeld&&!action.pad.interactPressed&&!action.pad.confirmPressed);
assert(!sample(0).pad.attackPressed);
assert(sample().pad.attackReleased);
assert(sample(5).pad.interactHeld);
assert.equal(bindControl(player,'controller','ability0',11).swapped,'guard');
assert.equal(getAbilityBindingLabel(player,0),'Space / R3');
assert(sample(7).pad.blockHeld);
assert(sample(11).pad.ability0Pressed);
assert(sample(11).pad.ability0Held);
assert(sample().pad.ability0Released);
assert(resetControls('controller'));
assert.equal(getAbilityBindingLabel(player,0),'Space / RT');
assert.equal(bindingsFor(legacy).controller.guard,14);
assert(resetControls('keyboard'));
assert.equal(getAbilityBindingLabel(player,0),'Q / RT');
assert.equal(JSON.stringify(legacy),before);
console.log('PASS remapped interaction, guard, attack and skill edges, physical menu controls and independent resets');
