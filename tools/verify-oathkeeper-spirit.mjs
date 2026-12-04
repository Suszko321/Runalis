import assert from 'node:assert/strict';
import {ABILITIES,getAbilityById} from '../src/data.js';
import {createPlayer,chooseClass} from '../src/player.js';
import {unlockActiveAbility} from '../src/abilityLoadoutSystem.js';
import {resolveSubclassAbility} from '../src/subclassVariants.js';
import {applyAbilityMastery} from '../src/abilityMasterySystem.js';
import {updateAbilityChannel} from '../src/abilityChannelSystem.js';
import {updateAbilityInput,useAbility} from '../src/combat.js';
import {getSkillTreeBonuses,spendSkillTreeNode} from '../src/skillTreeSystem.js';

const now = 100;
const aim = {combatAimX:1,combatAimY:0,hasAim:true};
const tiles = Array.from({length:32},()=>Array.from({length:32},()=>({passable:true,biome:'grass'})));
function fixture(id, morph='base') {
  const player = createPlayer('Spirit budget');
  chooseClass(player,'oathkeeper');
  player.equipment.weapon = 'oathkeepersMace';
  unlockActiveAbility(player,id,{autoAssignEmpty:false});
  if (morph !== 'base') {
    player.abilityMastery = {[id]:{level:10,xp:0}};
    player.abilityMorphs = {[id]:morph};
  }
  Object.assign(player,{x:320,y:320,stamina:0});
  player.hp = player.maxHp * .65;
  player.loadout.abilitySlots = [id,null,null,null,'block'];
  const world = {mode:'dungeon',width:32,height:32,tiles,objects:[],effects:[],drops:[],
    enemies:[{id:'target',name:'Target',kind:'rat',x:370,y:320,hp:10000,maxHp:10000,radius:12}]};
  return {player,world,ability:applyAbilityMastery(player,resolveSubclassAbility(player,getAbilityById(id)))};
}

const abilities=ABILITIES.filter(ability=>ability.classId==='oathkeeper');
for (const {id} of abilities) for (const form of ['base','holyknight','sinner']) {
  const {player,world,ability} = fixture(id,form);
  const key = id+' '+form;
  assert.equal(ability.costType,'spirit',key);
  assert.ok(ability.cost>0,key);
  player.spirit=ability.cost-1;
  const messages=[];
  assert.equal(useAbility(0,player,world,text=>messages.push(text),now,aim),false,key);
  assert.ok(messages.includes('Not enough spirit.'),key);
  assert.equal(player.spirit,ability.cost-1,key);
  assert.equal(player.x,320,key);
  assert.equal(player.cooldowns[id],undefined,key);
  player.spirit=ability.cost+(ability.channelProfile ? 20 : 0);
  assert.ok(useAbility(0,player,world,()=>{},now,aim),key);
  assert.equal(player.spirit,ability.channelProfile ? 20 : 0,key);
  assert.equal(player.stamina,0,key);
  if(ability.channelProfile){
    const channel=player.activeChannel;
    assert.equal(channel.costType,'spirit',key);
    assert.ok(channel.costPerSecond>0,key);
    updateAbilityChannel(player,{...aim,ability0Held:true},.25,now+.25,{world});
    assert.equal(player.spirit,20-channel.costPerSecond*.25,key);
    player.spirit=0;
    updateAbilityChannel(player,{...aim,ability0Held:true},.25,now+.5,{world});
    assert.equal(player.activeChannel,null,key);
  }
}

{
  const {player,world,ability} = fixture('oathkeeperDivineLeap');
  assert.equal(ability.cost,14);
  const fullCost=Math.ceil(ability.cost*ability.chargeCostMultiplier[2]);
  for(const [spirit,accepted] of [[fullCost-1,false],[fullCost,true]]){
    player.spirit=spirit;
    assert.ok(updateAbilityInput(player,world,{...aim,ability0Pressed:true,ability0Held:true},0,now,()=>{}));
    assert.equal(player.spirit,spirit);
    assert.equal(updateAbilityInput(player,world,{...aim,ability0Released:true},ability.maxChargeTime,now+1,()=>{}),accepted);
    assert.equal(player.spirit,accepted?0:spirit);
    assert.equal(player.stamina,0);
    assert.equal(player.x>320,accepted);
  }
}

{
  const id='oathkeeperLastRite';
  const {player,world,ability}=fixture(id);
  player.skillTree.bloodlineBonusPoints=100;
  for(const node of ['blade_root','blade_combo','blade_radiant_smite','blade_sunbreaker','blade_last_sanctuary']){
    assert.ok(spendSkillTreeNode(player,node).ok,node);
  }
  const expected=Math.ceil(ability.cost*(1-getSkillTreeBonuses(player).lastRiteCostReductionPct/100));
  assert.ok(expected<ability.cost);
  player.spirit=expected;
  assert.ok(useAbility(0,player,world,()=>{},now,aim));
  assert.equal(player.spirit,0);
}

assert.equal(getAbilityById('block').costType,'stamina');
console.log(`PASS ${abilities.length*3} Oathkeeper forms spend Spirit, including channel upkeep, charged Divine Leap and discounted Last Rite`);
