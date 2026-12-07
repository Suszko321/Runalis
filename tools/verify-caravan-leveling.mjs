import assert from 'node:assert/strict';
import {getSelectableClassDefinitions,getLevelingSkills,getCoreSkills} from '../src/classData.js';
import {getSelectedAbilityMorph,getMorphMasteryLevel,selectAbilityMorph} from '../src/abilityMorphSystem.js';
import {resolveSubclassAbility} from '../src/subclassVariants.js';
import {ABILITY_GAMEPAD_LABELS} from '../src/abilityBindings.js';
import {createPlayer,chooseClass,migratePlayer} from '../src/player.js';
import {getAbilityById} from '../src/data.js';
import {grantSharedCombatKillXp,recordEnemyCombatContribution} from '../src/combatProgression.js';
import {getCombatLevelProgress} from '../src/skills.js';
import {clearAbilitySlot,assignAbilityToSlot,unlockActiveAbility} from '../src/abilityLoadoutSystem.js';
import {canUseAbility,useAbility,updateEnemies} from '../src/combat.js';
import {applyEnemyHealthDamage} from '../src/combatPower.js';
import {subscribeAbilityAudio} from '../src/abilityAudio.js';
import {SKILL_TREE_NODES,getAvailableSkillTreePoints,getSkillTreeLayout,getSpentSkillTreePoints,respecSkillTree,spendSkillTreeNode} from '../src/skillTreeSystem.js';
import {advanceCaravanCinematic,beginCaravanCinematic,caravanCinematicScene,createCaravanOpeningWorld,updateAct1Opening} from '../src/act1OpeningSystem.js';
import {caravanRallies,fallAtCaravan} from '../src/caravanAssault.js';
import {createSaveState,migrateSaveState} from '../src/gameSave.js';

function victory(actor, enemy, xp) {
  recordEnemyCombatContribution(enemy,actor,'blade',enemy.hp,{source:'weapon'});
  grantSharedCombatKillXp(actor,enemy,xp);
}
for (const cls of getSelectableClassDefinitions({includeHidden:true})) {
  const player=createPlayer(cls.name);
  player.caravanTraining=true;
  chooseClass(player,cls.id);
  const world=createCaravanOpeningWorld(player);
  Object.assign(player,world.spawn,{dirX:1,dirY:0});
  const kit=getLevelingSkills(cls.id);
  const core=getCoreSkills(cls.id);
  assert(kit.length===4||kit.length===5);
  assert.equal(new Set(kit).size,kit.length);
  assert(!Object.values(SKILL_TREE_NODES).some(node=>kit.includes(node.unlocksAbility)),cls.id+' automatic skills must not be sold');
  assert.deepEqual(player.loadout.abilitySlots.filter(Boolean),kit.length<5?['block']:[]);
  const expectedSlots=[...player.loadout.abilitySlots];
  for (let level=2;level<=kit.length+1;level++) {
    const reward=getCombatLevelProgress(player.skillState).next;
    const enemy={...world.enemies[0],id:'fixture'+level,baseCombatXp:reward};
    victory(player,enemy,reward);
    assert.equal(player.combatLevel,level);
    assert.deepEqual(player.knownAbilities.filter(id=>kit.includes(id)),kit.slice(0,level-1));
    const slot=core[level-2].slot;
    expectedSlots[slot]=kit[level-2];
    assert.equal(player.loadout.abilitySlots[slot],kit[level-2]);
    assert.equal(getSpentSkillTreePoints(player),0);
    assert(getAvailableSkillTreePoints(player)>=level-1);
    if(level===2){
      world.opening.stage='signature';
      const audio=[];
      const stop=subscribeAbilityAudio(event=>audio.push(event));
      try {
        // The basic attack supplies normal resources. No boosted stats or mastery.
        const aim={combatAimX:1,combatAimY:0,hasAim:true,ability0Held:true};
        assert(useAbility(slot,player,world,console.error,30,aim),cls.id+' signature');
        assert(audio.some(e=>e.stage==='cast'&&e.abilityId===kit[0]));
        assert(world.effects.length||player.combatEffects?.length||player.summons?.length||player.activeChannel);
      } finally {stop();}
    }
  }
  assert.deepEqual(player.loadout.abilitySlots,expectedSlots);
  assert.deepEqual(player.abilityMorphs,{});
  player.activeChannel=null;
  player.hp=player.maxHp*.6;
  player.stamina=player.maxStamina;
  player.spirit=player.maxSpirit;
  assert(canUseAbility(player,getAbilityById(kit[2]),console.error,75),cls.id+' third Core Skill');
  clearAbilitySlot(player,0);
  assert(assignAbilityToSlot(player,0,kit[1]).ok);
  const customized=[...player.loadout.abilitySlots];
  player.story.flags.opening={caravanStage:'signature'};
  const loaded=migrateSaveState(createSaveState({player,world}));
  assert.deepEqual(loaded.player.loadout.abilitySlots,customized);
  assert.equal(loaded.worldRuntime.opening.stage,'signature');
  assert.deepEqual(loaded.enemies.map(e=>e.caravanStage),['signature']);
  assert.equal(getSpentSkillTreePoints(loaded.player),0);
  assert.equal(loaded.player.combatLevel,kit.length+1);
  if(cls.id==='oathkeeper'){
    player.gold=5;
    assert(spendSkillTreeNode(player,'blade_root').ok);
    assert(spendSkillTreeNode(player,'blade_divine_leap').ok);
    assert(respecSkillTree(player).ok);
    migratePlayer(player);
    assert(player.knownAbilities.includes(kit[0]));
    assert.deepEqual(player.loadout.abilitySlots,customized);
    assert.equal(getSpentSkillTreePoints(player),0);
  }
  console.log('PASS',cls.name,kit.map(id=>getAbilityById(id).name).join(' / '));
}

const princess=createPlayer('Fae recruit');
princess.caravanTraining=true;
assert.equal(chooseClass(princess,'princess'),false);
princess.hiddenClassUnlocks.princess=true;
assert(chooseClass(princess,'princess'));
assert.equal(princess.classId,'thornbinder');
assert.equal(princess.className,'Princess');
assert.deepEqual(princess.loadout.abilitySlots,[null,null,null,null,null]);
const princessWorld=createCaravanOpeningWorld(princess);
Object.assign(princess,princessWorld.spawn,{dirX:1,dirY:0});
const princessKit=getLevelingSkills(princess);
const princessSlots=[0,1,3,4,2];
assert.deepEqual(princessSlots.map(slot=>ABILITY_GAMEPAD_LABELS[slot]),['RT','Y','LB','LT','X']);
princess.skillTree.bloodlineBonusPoints=30;
const princessTree=getSkillTreeLayout('warding',princess).nodes;
assert(!princessTree.some(node=>!node.core&&princessKit.includes(node.unlocksAbility)));
assert.equal(princessTree.find(node=>node.id==='warding_wild_bloom').unlocksAbility,'thornbinderLivingBriar');
assert(spendSkillTreeNode(princess,'warding_root').ok);
assert(spendSkillTreeNode(princess,'warding_block').ok);
assert.equal(getSelectedAbilityMorph(princess,'thornbinderBriarHook'),'fae');
assert(spendSkillTreeNode(princess,'warding_wild_bloom').ok);
assert.equal(getSelectedAbilityMorph(princess,'thornbinderLivingBriar'),'fae');
assert(spendSkillTreeNode(princess,'warding_thorns').ok);
assert(spendSkillTreeNode(princess,'warding_thornling_grove').ok);
assert(!spendSkillTreeNode(princess,'technique_thornbinderThornstorm').ok);
assert(!princessKit.some(id=>princess.knownAbilities.includes(id)));
for (let level=2;level<=7;level++) {
  const reward=getCombatLevelProgress(princess.skillState).next;
  victory(princess,{...princessWorld.enemies[0],id:'princess-fixture'+level,baseCombatXp:reward},reward);
  assert.equal(princess.combatLevel,level);
  assert.deepEqual(princess.knownAbilities.filter(id=>princessKit.includes(id)),princessKit.slice(0,level-1));
  const id=princessKit[level-2];
  if (!id) continue;
  assert.equal(princess.loadout.abilitySlots[princessSlots[level-2]],id);
  assert.equal(getSelectedAbilityMorph(princess,id),'fae');
  assert.equal(getMorphMasteryLevel(princess,id),1);
  if(level===2){
    princessWorld.opening.stage='signature';
    assert(useAbility(0,princess,princessWorld,console.error,30,{combatAimX:1,combatAimY:0,hasAim:true,ability0Held:true}));
    assert.equal(princess.activeChannel?.subclassId??princess.activeChannel?.ability?.subclassId,'fae');
    princess.activeChannel=null;
  } else if(level===3){
    princess.spirit=princess.maxSpirit;
    assert(useAbility(1,princess,princessWorld,()=>{},40,{combatAimX:1,combatAimY:0,hasAim:true}));
    assert.deepEqual(princess.summons.map(summon=>summon.faeSpiritRole).sort(),['fairy','golem','hunter']);
  }
}
assert.equal(resolveSubclassAbility(princess,princessKit[1]).name,'Summon Fae Spirits');
assert(princess.knownAbilities.includes('block'));
assert(selectAbilityMorph(princess,princessKit[2],'base').ok);
assert(clearAbilitySlot(princess,0));
const savedPrincess=migrateSaveState(createSaveState({player:princess,world:princessWorld})).player;
assert.equal(savedPrincess.className,'Princess');
assert.equal(savedPrincess.classVariant,'princess');
assert.equal(savedPrincess.loadout.abilitySlots[0],null);
assert.equal(getSelectedAbilityMorph(savedPrincess,princessKit[2]),null);
assert.equal(getSelectedAbilityMorph(savedPrincess,princessKit[1]),'fae');
assert.deepEqual(savedPrincess.loadout.abilitySlots,princess.loadout.abilitySlots);
console.log('PASS Princess code gate, Fae progression, hotbar, tree and save round trip');

const fresh=createPlayer('Fresh Oathkeeper');
fresh.caravanTraining=true;
chooseClass(fresh,'oathkeeper');
fresh.skillTree.bloodlineBonusPoints=10;
assert(spendSkillTreeNode(fresh,'blade_root').ok);
assert(spendSkillTreeNode(fresh,'blade_divine_leap').ok);
assert(!fresh.knownAbilities.includes('oathkeeperDivineLeap'),'Mobility passive must never teach Divine Leap');
assert(!spendSkillTreeNode(fresh,'blade_last_rite').ok);
const reopened=JSON.parse(JSON.stringify(fresh));
migratePlayer(reopened);
assert(!reopened.knownAbilities.includes('oathkeeperDivineLeap'),'New passive purchases must stay passive on reload');

const legacy=createPlayer('Legacy Oathkeeper');
legacy.caravanTraining=true;
chooseClass(legacy,'oathkeeper');
legacy.skillTree={version:17,spent:{blade_root:1,blade_divine_leap:1,blade_last_rite:1},bloodlineBonusPoints:10};
legacy.skillTreeProgress=legacy.skillTree.spent;
legacy.abilityMastery={oathkeeperLastRite:{level:4,xp:25}};
migratePlayer(legacy);
assert.equal(legacy.combatLevel,1);
assert(legacy.knownAbilities.includes('oathkeeperLastRite')&&legacy.knownAbilities.includes('oathkeeperDivineLeap'));
assert.equal(legacy.abilityMastery.oathkeeperLastRite.level,4);
assert.equal(legacy.skillTree.spent.blade_last_rite,undefined);
assert.equal(getSpentSkillTreePoints(legacy),3,'Retire the unlock-only cost and keep the existing passive investment');
assert.equal(getAvailableSkillTreePoints(legacy),7);
legacy.gold=5;
assert(respecSkillTree(legacy).ok);
assert(legacy.knownAbilities.includes('oathkeeperLastRite')&&legacy.knownAbilities.includes('oathkeeperDivineLeap'));
console.log('PASS exclusive level-up unlocks, passive purchase/reload, legacy refunds and respec.');

const veteran=createPlayer('Returning Fellhunter');
chooseClass(veteran,'mercenary');
for (const [slot,id] of ['fellhunterThrowingDaggers','fellhunterSmokeBomb','fellhunterCaltrops','fellhunterMarkedShot'].entries()) {
  unlockActiveAbility(veteran,id,{autoAssignEmpty:false});
  assert(assignAbilityToSlot(veteran,slot,id).ok);
}
assert(assignAbilityToSlot(veteran,4,'block').ok);
const existing=[...veteran.loadout.abilitySlots];
victory(veteran,{id:'veteran-reward',x:veteran.x,y:veteran.y,hp:10,baseCombatXp:1800},1800);
assert(veteran.combatLevel>=5);
assert.deepEqual(veteran.loadout.abilitySlots,existing);
assert(getLevelingSkills('mercenary').every(id=>veteran.knownAbilities.includes(id)));
console.log('PASS multi-level award with a full custom hotbar and a legacy class alias.');

function journey() {
  const player=createPlayer('The road to Orrakai');
  player.caravanTraining=true;
  chooseClass(player,'oathkeeper');
  const world=createCaravanOpeningWorld(player);
  Object.assign(player,world.spawn);
  return {player,world,camera:{x:0,y:0},canvas:{width:900,height:600}};
}
function clearRaiders(game,all=true) {
  const victims=game.world.enemies.filter(e=>!e.dead && e.hp>0);
  for (const e of all?victims:victims.slice(0,1)) {
    recordEnemyCombatContribution(e,game.player,'blade',e.hp,{source:'weapon'});
    e.hp=0;
  }
  updateEnemies(.016,game.player,game.world,()=>{},30);
  updateAct1Opening(game,.016);
}
for (const stage of ['weapon','signature','crossing','shieldLine','reliquary','sealGuard','breach','apparition','lastToll']) {
  const game=journey();
  game.player.story.flags.opening={caravanStage:stage};
  game.world=createCaravanOpeningWorld(game.player);
  const gold=game.player.gold;
  game.player.hp=0;
  updateAct1Opening(game,.02);
  assert.equal(game.world.opening.stage,'rescued');
  assert.equal(game.player.story.flags.opening.caravanFellAt,stage);
  const save=migrateSaveState(createSaveState(game));
  assert.equal(save.worldRuntime.opening.stage,'rescued');
  assert.equal(save.enemies.length,0);
  fallAtCaravan(game);
  updateAct1Opening(game,1.7);
  assert.equal(game.world.mode,'act1Opening');
  assert.equal(caravanCinematicScene(game),'defeat');
  assert(advanceCaravanCinematic(game,'defeat'));
  assert.equal(game.world.mode,'maraHouse');
  assert(game.player.hp>0 && game.player.quests.active.mercy_in_orrakai);
  assert.equal(game.player.gold,gold);
  if(stage==='weapon'){
    migratePlayer(game.player);
    assert.equal(game.player.combatLevel,1);
    assert(!game.player.knownAbilities.includes('oathkeeperDivineLeap'));
  }
}
{
  const game=journey(), {x,y}=game.player, name=game.player.name, chosen=game.player.classId;
  assert.equal(caravanCinematicScene(game),null,'Older saves do not replay the introduction');
  assert(beginCaravanCinematic(game));
  updateAct1Opening(game,30);
  assert.equal(game.world.opening.elapsed,0,'Playback freezes the playable encounter');
  assert.equal(caravanCinematicScene(game),'journey');
  assert(advanceCaravanCinematic(game,'journey'));
  assert(!advanceCaravanCinematic(game,'journey'));
  const save=migrateSaveState(createSaveState(game));
  assert.equal(caravanCinematicScene({world:save.worldRuntime,player:save.player}),'ambush');
  assert(advanceCaravanCinematic(game,'ambush'));
  assert.equal(caravanCinematicScene(game),null);
  assert.deepEqual([game.player.x,game.player.y,game.player.name,game.player.classId],[x,y,name,chosen]);
}
const assault=journey();
clearRaiders(assault);
clearRaiders(assault);
assert.equal(assault.world.opening.stage,'crossing');
updateAct1Opening(assault,60);
assert.equal(assault.world.opening.stage,'crossing');
const pilgrim=assault.world.objects.find(o=>o.id==='pilgrimMother');
Object.assign(assault.player,{x:pilgrim.x,y:pilgrim.y,hp:5});
updateAct1Opening(assault,.04);
const healed=assault.player.hp;
assert(healed>5);
updateAct1Opening(assault,.04);
assert.equal(assault.player.hp,healed);
function reachRally(game) {
  const {x,y}=caravanRallies[game.world.opening.stage];
  Object.assign(game.player,{x,y});
  updateAct1Opening(game,.02);
}
reachRally(assault);
clearRaiders(assault,false);
const checkpoint=migrateSaveState(createSaveState(assault));
assert.equal(checkpoint.worldRuntime.opening.stage,'shieldLine');
assert.deepEqual(checkpoint.enemies.map(e=>e.id),['caravanBow']);
assert(!checkpoint.worldObjects.some(o=>o.id==='pilgrimMother'));
assault.world=checkpoint.worldRuntime;
assault.player=checkpoint.player;
clearRaiders(assault);
reachRally(assault);
assert.equal(assault.world.enemies.filter(e=>e.caravanStage==='sealGuard').length,2);
clearRaiders(assault,false);
assert(assault.world.enemies.some(e=>e.id==='caravanCaptain' && e.hp>0));
const captainCheckpoint=migrateSaveState(createSaveState(assault));
assert.deepEqual(captainCheckpoint.enemies.map(e=>e.id),['caravanLancer','caravanCaptain']);
clearRaiders(assault);
assert.equal(assault.world.opening.stage,'breach');
updateAct1Opening(assault,4.1);
const echo=assault.world.enemies.find(e=>e.caravanEcho);
assert(echo?.isBoss);
assert.equal(applyEnemyHealthDamage(echo,echo.maxHp*10),echo.maxHp-1);
assert.equal(echo.hp,1);
updateEnemies(.016,assault.player,assault.world,()=>{},31);
assert(!echo.dead && !echo.bossRewardClaimed);
updateAct1Opening(assault,5.1);
assert.equal(assault.world.opening.stage,'lastToll');
updateAct1Opening(assault,3.6);
updateAct1Opening(assault,1.7);
assert.equal(caravanCinematicScene(assault),'defeat');
assert(advanceCaravanCinematic(assault,'defeat'));
assert.equal(assault.world.mode,'maraHouse');
assert(!assault.player.bossKills?.caravanReliquaryEcho);
assert(!assault.player.completedDungeons?.['The Zarynth Road']);
const distant=journey();
distant.player.story.flags.opening={caravanStage:'apparition'};
distant.world=createCaravanOpeningWorld(distant.player);
updateAct1Opening(distant,22.1);
assert.equal(distant.world.opening.stage,'lastToll');
console.log('PASS nine defeat routes, early level preservation, both exploration rallies, one-time aid, surviving enemies after reload, apparition health floor and guaranteed last toll.');
