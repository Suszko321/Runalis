import assert from 'node:assert/strict';
import {ABILITY_GAMEPAD_LABELS} from '../src/abilityBindings.js';
import {getCoreSkills,RUNALIS_CLASSES} from '../src/classData.js';
import {assignAbilityToSlot,clearAbilitySlot,unlockActiveAbility} from '../src/abilityLoadoutSystem.js';
import {getAbilityMastery} from '../src/abilityMasterySystem.js';
import {getSelectedAbilityMorph,selectAbilityMorph} from '../src/abilityMorphSystem.js';
import {getAbilityRank} from '../src/abilityRanks.js';
import {getAbilityEffectiveness} from '../src/skillExpertiseSystem.js';
import {getAbilityUseChargeProfile} from '../src/abilityChargeSystem.js';
import {readSkillScroll} from '../src/skillScrollSystem.js';
import {createPlayer,chooseClass,migratePlayer,refreshClassUnlocks} from '../src/player.js';
import {createSaveState,migrateSaveState} from '../src/gameSave.js';
import {CLASS_SKILL_TREE_LOCKS,getSkillTreeLayout,isSkillTreeNodeUnlocked,canSpendSkillTreeNode,
  spendSkillTreeNode,upgradeAbilityRank,getAvailableSkillTreePoints,getSpentSkillTreePoints,respecSkillTree,selectWaveriderCorePact} from '../src/skillTreeSystem.js';
import {resolveAbilityMorph} from '../src/subclassVariants.js';
import {useAbility,updateSummons} from '../src/combat.js';
import {getCombatTechniqueState} from '../src/combatExpansion.js';

const expected = {
  oathkeeper:'RT LB Y X LT', fellhunter:'RT LB Y X LT', gravecaller:'Y RT LB LT X',
  thornbinder:'RT LB Y LT X', waverider:'RT LB X LT Y', eldritch:'LB RT X Y', lightbringer:'RT LB X LT',
  princess:'RT Y LB LT X', classless:''
};
const lash = 'thornbinderThornLash';
const stride = 'thornbinderBriarstride';
const treeId = id => 'core_' + id;
const reef = 'waveriderSummonReefGolem', nymph = 'waveriderSummonSeaNymph';
const reload = player => migrateSaveState(createSaveState({player,world:{mode:'overworld'}})).player;
function create(id, subclass) {
  const player = createPlayer(id);
  if (id === 'lightbringer' || id === 'classless') {
    player.classId = id;
    return migratePlayer(player);
  }
  if (id === 'princess') player.hiddenClassUnlocks.princess = true;
  assert(chooseClass(player,id,undefined,{startingSubclass:subclass}));
  return player;
}

for (const id of [...Object.values(RUNALIS_CLASSES).filter(cls=>!cls.aliasFor).map(cls=>cls.id),'princess']) {
  const player = create(id);
  const skills = getCoreSkills(player);
  const tree = getSkillTreeLayout(CLASS_SKILL_TREE_LOCKS[player.classId],player);
  const coreNodes = tree.nodes.filter(node=>node.core);
  assert.equal(skills.map(skill=>ABILITY_GAMEPAD_LABELS[skill.slot]).join(' '),expected[id]);
  assert.deepEqual(coreNodes.map(node=>node.unlocksAbility),skills.map(skill=>skill.id));
  assert(coreNodes.every(node=>node.position.row===0 && node.cost===0 && !node.requires.length));
  assert(!tree.nodes.some(node=>!node.core&&skills.some(skill=>skill.id===node.unlocksAbility)));
  player.skillTree.bloodlineBonusPoints=20;
  for (const node of coreNodes) {
    assert(!player.knownAbilities.includes(node.unlocksAbility));
    assert.equal(canSpendSkillTreeNode(player,node.id).reason,`Earned at Combat Level ${node.core.level}`);
    assert.equal(spendSkillTreeNode(player,node.id).ok,false);
  }
}
const screenshotKits = {
  oathkeeper:['sinner',['Gravecleaver','Wraithstep','Swords of the Forsaken Vow','Reclaim the Forsaken','Requiem of the Unburied']],
  gravecaller:['acolyte',['Raise Specter','Necrotic Bolt','Ghostwalk','Funeral Urn','Soul Siphon']],
  thornbinder:['fae',['Thorn Lash','Briarstride','Summon Fae Spirits','Wildshape','Thornstorm']],
  waverider:['sunken',['Abyssal Torrent','Undercurrent Slip','Stillwater Mend','Pressure Shell','Summon Sunken Reef Golem']]
};
for (const [classId,[subclass,names]] of Object.entries(screenshotKits)) {
  const player=create(classId,subclass);
  assert.deepEqual(getCoreSkills(player).map(skill=>skill.level),[2,3,4,5,6]);
  for (const [i,skill] of getCoreSkills(player).entries()) {
    assert.equal(resolveAbilityMorph(player,skill.id,subclass).name,names[i]);
    player.skillState.combat.level=skill.level;
    assert(refreshClassUnlocks(player));
    assert.equal(player.loadout.abilitySlots[skill.slot],skill.id);
    assert.equal(getSelectedAbilityMorph(player,skill.id),subclass);
  }
}
const arena = () => ({mode:'dungeon',width:32,height:24,
  tiles:Array.from({length:24},()=>Array.from({length:32},()=>({passable:true,biome:'grass'}))),
  enemies:[],objects:[],effects:[],drops:[]});
function readyActor(id, subclass) {
  const player=create(id,subclass);
  player.skillState.combat.level=6;
  refreshClassUnlocks(player);
  Object.assign(player,{x:320,y:320,spirit:1000,maxSpirit:1000});
  return player;
}
function cast(player, world, id, time=100) {
  const logs=[];
  player.spirit=player.maxSpirit;
  assert(useAbility(id,player,world,line=>logs.push(line),time,{combatAimX:1,combatAimY:0,hasAim:true}),
    `${id}: ${logs.join('; ')}`);
}
const sinful=readyActor('oathkeeper','sinner');
cast(sinful,arena(),'oathkeeperHallowedBlades');
assert.equal(getCombatTechniqueState(sinful).statuses.oathBlades.blades.length,4);

const acolyte=readyActor('gravecaller','acolyte'), graveArena=arena();
assert(!acolyte.knownAbilities.includes('gravecallerSummonLich'));
acolyte.skillTree.bloodlineBonusPoints=20;
for(const id of ['spirit_root','spirit_harvest','spirit_minions','spirit_lich_ascension'])assert(spendSkillTreeNode(acolyte,id).ok);
cast(acolyte,graveArena,'summonLich');
cast(acolyte,graveArena,'gravecallerSummonLich');
assert.deepEqual(acolyte.summons.map(summon=>summon.kind),['lich','greaterLich']);
assert(upgradeAbilityRank(acolyte,'gravecallerSummonLich').ok);
acolyte.gold=5;
assert(respecSkillTree(acolyte).ok);
assert.deepEqual(acolyte.summons.map(summon=>summon.kind),['lich']);

const thorn=readyActor('thornbinder'), thornArena=arena();
thorn.skillTree.bloodlineBonusPoints=15;
for(const id of ['warding_root','warding_block','warding_thorns','warding_elder_beast']){
  assert(spendSkillTreeNode(thorn,id).ok);
}
cast(thorn,thornArena,'thornbinderSummonThornlings');
cast(thorn,thornArena,'thornbinderSummonElderThornbeast');
assert.equal(thorn.summons.filter(s=>s.sourceAbilityId==='thornbinderSummonThornlings'&&s.summonPath==='swarm').length,3);
assert.equal(thorn.summons.filter(s=>s.sourceAbilityId==='thornbinderSummonElderThornbeast'&&s.summonPath==='evolved').length,1);

const wave=readyActor('waverider','sunken'), waveArena=arena();
cast(wave,waveArena,reef);
assert.equal(wave.summons[0].summonMorph,'sunken');
cast(wave,waveArena,reef,101);
updateSummons(.1,wave,waveArena,()=>{},101.1);
assert(!selectWaveriderCorePact(wave,nymph,102).ok);
assert(selectWaveriderCorePact(wave,nymph,125).ok);
cast(wave,waveArena,nymph,126);
assert.deepEqual(wave.summons.map(s=>s.kind),['seaNymph']);

for (const form of [null,'fae','petalknight']) {
  let player = create('thornbinder',form);
  const skills = getCoreSkills(player);
  for (const skill of skills) {
    player.skillState.combat.level=skill.level;
    assert(refreshClassUnlocks(player));
    assert.equal(player.loadout.abilitySlots[skill.slot],skill.id);
    assert.equal(getSelectedAbilityMorph(player,skill.id),form);
    assert.equal(getAbilityRank(player,skill.id),1);
    assert.equal(getAbilityMastery(player,skill.id).level,1);
  }
  assert.equal(getSpentSkillTreePoints(player),0);
  assert(spendSkillTreeNode(player,'warding_root').ok);
  assert(spendSkillTreeNode(player,'warding_block').ok);
  player.skillTree.bloodlineBonusPoints=20;
  const before = getAvailableSkillTreePoints(player);
  const beforeRecovery = getAbilityUseChargeProfile(player,stride).rechargeTime;
  assert.equal(spendSkillTreeNode(player,treeId(stride)).rank,2);
  assert(getAbilityUseChargeProfile(player,stride).rechargeTime < beforeRecovery);
  for (let rank=2;rank<=5;rank++) assert.equal(spendSkillTreeNode(player,treeId(lash)).rank,rank);
  assert.equal(spendSkillTreeNode(player,treeId(lash)).ok,false);
  const nonCore = 'thornbinderBriarHook';
  for (let rank=2;rank<=5;rank++) assert.equal(upgradeAbilityRank(player,nonCore).rank,rank);
  assert.equal(upgradeAbilityRank(player,nonCore).ok,false);
  assert.equal(getAbilityEffectiveness(player,lash),1.2);
  assert.equal(getAvailableSkillTreePoints(player),before-9);
  const alternate = form ? 'base' : 'fae';
  getAbilityMastery(player,lash,true).level=5;
  assert(selectAbilityMorph(player,lash,alternate).ok);
  assert(clearAbilitySlot(player,0));
  player=reload(reload(player));
  assert.equal(getAbilityRank(player,lash),5);
  assert.equal(getAbilityMastery(player,lash).level,5);
  assert.equal(getSelectedAbilityMorph(player,lash),form ? null : alternate);
  assert.equal(player.loadout.abilitySlots[0],null);
  assert(isSkillTreeNodeUnlocked(player,treeId(lash)));
  player.gold=5;
  assert(respecSkillTree(player).ok);
  refreshClassUnlocks(player);
  assert(getCoreSkills(player).every(skill=>player.knownAbilities.includes(skill.id)));
  assert(!player.knownAbilities.includes(nonCore));
  assert.equal(getAbilityRank(player,lash),1);
  assert.equal(getAbilityMastery(player,lash).level,5);
  assert.equal(getSelectedAbilityMorph(player,lash),form ? null : alternate);
  assert.equal(player.loadout.abilitySlots[0],null);
}

const occupied = create('waverider');
assert(assignAbilityToSlot(occupied,0,'block').ok);
occupied.skillState.combat.level=2;
refreshClassUnlocks(occupied);
assert.equal(occupied.loadout.abilitySlots[0],'block');
assert(occupied.loadout.abilitySlots.slice(1).includes('hydromancerWaterTorrent'));

const pact = create('waverider','sunken');
assert(!unlockActiveAbility(pact,reef));
assert(selectWaveriderCorePact(pact,nymph).ok);
assert.equal(canSpendSkillTreeNode(pact,treeId(nymph)).reason,'Earned at Combat Level 6');
assert(!unlockActiveAbility(pact,nymph));
pact.skillState.combat.level=6;
refreshClassUnlocks(pact);
assert.equal(pact.loadout.abilitySlots[1],nymph);
assert.equal(getSelectedAbilityMorph(pact,nymph),'sunken');
assert(upgradeAbilityRank(pact,nymph).ok);
assert(!unlockActiveAbility(pact,reef));
pact.summons=[{sourceAbilityId:nymph,alive:true}];
assert.match(selectWaveriderCorePact(pact,reef,100).reason,/Dismiss/);
pact.summons=[];
pact.cooldowns[nymph]=95;
assert.match(selectWaveriderCorePact(pact,reef,100).reason,/recover/);
assert(selectWaveriderCorePact(pact,reef,150).ok);
assert.deepEqual(pact.knownAbilities.filter(id=>id===reef||id===nymph),[reef]);
assert.equal(pact.loadout.abilitySlots[1],reef);
assert(selectWaveriderCorePact(pact,nymph,150).ok);
assert.equal(getAbilityRank(reload(reload(pact)),nymph),2);
const legacyPact=create('waverider');
legacyPact.skillTree.version=19;
legacyPact.skillTree.spent={hydromancy_root:1,hydromancy_nymph_pact:1};
legacyPact.loadout.abilitySlots[3]=nymph;
const restoredPact=reload(reload(legacyPact));
assert.equal(restoredPact.loadout.abilitySlots[3],nymph);
assert(restoredPact.knownAbilities.includes(nymph));
assert(!('hydromancy_nymph_pact' in restoredPact.skillTree.spent));
assert.equal(getSpentSkillTreePoints(restoredPact),1);

const legacy = create('oathkeeper','sinner');
legacy.skillTree={version:18,spent:{blade_root:1,blade_divine_leap:1,blade_last_rite:1},
  abilityRanks:{oathkeeperLastRite:2},bloodlineBonusPoints:10};
legacy.skillTreeProgress=legacy.skillTree.spent;
getAbilityMastery(legacy,'oathkeeperLastRite',true).level=5;
for (const player of [reload(legacy),reload(reload(legacy))]) {
  assert.equal(player.skillTree.spent.blade_last_rite,undefined);
  assert.equal(getSpentSkillTreePoints(player),4,'Keep passive purchases and paid active ranks');
  assert.equal(getAvailableSkillTreePoints(player),6);
  assert.equal(getAbilityRank(player,'oathkeeperLastRite'),2);
  assert.equal(getAbilityMastery(player,'oathkeeperLastRite').level,5);
  assert(player.knownAbilities.includes('oathkeeperLastRite'));
}

const eldritch = create('eldritch');
eldritch.inventory=[{id:'wayfarerAidScroll',qty:1}];
assert.match(readSkillScroll(eldritch,0).reason,/Earned at Combat Level 4/);
assert.equal(eldritch.inventory[0].qty,1);
const classless = create('classless');
classless.skillState.skills.warding.level=5;
classless.inventory=[{id:'wayfarerAidScroll',qty:1}];
assert(readSkillScroll(classless,0).ok);
assert(unlockActiveAbility(classless,'guard',{autoAssignEmpty:false}));

const legacyPrincess = create('princess');
legacyPrincess.skillTree.spent.technique_thornbinderThornstorm=1;
legacyPrincess.skillTree.spent.warding_thornling_grove=1;
legacyPrincess.skillTree.bloodlineBonusPoints=10;
const restoredPrincess=reload(reload(legacyPrincess));
assert.equal(restoredPrincess.skillTree.spent.technique_thornbinderThornstorm,undefined);
assert.equal(restoredPrincess.skillTree.spent.warding_thornling_grove,1);
assert.equal(getSelectedAbilityMorph(restoredPrincess,'thornbinderThornstorm'),'fae');
assert(!restoredPrincess.loadout.abilitySlots.includes('thornbinderThornstorm'));

const priorCore = create('thornbinder','fae');
assert(unlockActiveAbility(priorCore,'thornbinderLivingBriar'));
priorCore.skillTree.version=19;
const imported=reload(reload(priorCore));
assert(imported.knownAbilities.includes('thornbinderLivingBriar'));
assert.equal(getSpentSkillTreePoints(imported),0);

const priorPaid = create('oathkeeper','sinner');
priorPaid.skillTree.version=19;
priorPaid.skillTree.spent={technique_oathkeeperHallowedBlades:1,blade_last_sanctuary:1};
const importedPaid=reload(reload(priorPaid));
assert(importedPaid.knownAbilities.includes('oathkeeperHallowedBlades'));
assert(importedPaid.knownAbilities.includes('oathkeeperHeavenbreakerJudgment'));
assert.equal(getSpentSkillTreePoints(importedPaid),3);

console.log('PASS screenshot morphs, Core tiers and slots, live summon casts, exclusive pacts, rank and Mastery, respec and two save round trips.');
