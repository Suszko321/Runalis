import assert from 'node:assert/strict';
import {CLASS_SUBCLASSES} from '../src/subclassData.js';
import {getLevelingSkills,isClassAvailable} from '../src/classData.js';
import {createPlayer,chooseClass} from '../src/player.js';
import {getAbilityMorphOptions,getSelectedAbilityMorph,selectAbilityMorph} from '../src/abilityMorphSystem.js';
import {getAbilityMastery,grantAbilityMasteryXp,masteryXpRequired} from '../src/abilityMasterySystem.js';
import {renderAbilityMorphChoices} from '../src/abilityMorphUi.js';
import {assignAbilityToSlot,unlockActiveAbility} from '../src/abilityLoadoutSystem.js';
import {resolveSubclassAbility} from '../src/subclassVariants.js';
import {grantSharedCombatKillXp,recordEnemyCombatContribution} from '../src/combatProgression.js';
import {getCombatLevelProgress} from '../src/skills.js';
import {createCaravanOpeningWorld} from '../src/act1OpeningSystem.js';
import {createSaveState,migrateSaveState} from '../src/gameSave.js';
import {useAbility} from '../src/combat.js';
import {spendSkillTreeNode} from '../src/skillTreeSystem.js';

const lash='thornbinderThornLash';
const stride='thornbinderBriarstride';
const original='base';
function recruit(classId,startingSubclass){
  const player=createPlayer(`${classId} recruit`);
  player.caravanTraining=true;
  assert(chooseClass(player,classId,undefined,{startingSubclass}));
  return player;
}
const levels=(p,id)=>Object.fromEntries(getAbilityMorphOptions(p,id).map(o=>[o.id,o.requiredMastery]));
for(const [classId,families] of Object.entries(CLASS_SUBCLASSES).filter(([id])=>isClassAvailable(id))){
  const id=getLevelingSkills(classId)[0];
  for(const starting of [null,...families]){
    const p=recruit(classId,starting);
    assert.deepEqual(p.loadout.abilitySlots.filter(Boolean),getLevelingSkills(classId).length<5?['block']:[]);
    assert.equal(getSelectedAbilityMorph(p,id),null,'Unlearned skill has no active form');
    assert(unlockActiveAbility(p,id));
    const firstAlternate=starting?original:families[0];
    const lastAlternate=starting?families.find(form=>form!==starting):families[1];
    assert.deepEqual(levels(p,id),{[starting||original]:1,[firstAlternate]:5,[lastAlternate]:10});
    assert.deepEqual(levels(p,'block'),{base:1});
    for(const [mastery,unlocked] of [[4,1],[5,2],[9,2],[10,3]]){
      getAbilityMastery(p,id,true).level=mastery;
      assert.equal(getSelectedAbilityMorph(p,id),starting,'Mastery only unlocks alternatives');
      assert.equal(getAbilityMorphOptions(p,id).filter(form=>form.unlocked).length,unlocked);
    }
  }
}
assert(!recruit('thornbinder','sinner').startingSubclass);
const hellstalker=recruit('fellhunter','hellstalker');
hellstalker.maxSpirit=hellstalker.spirit=0;
unlockActiveAbility(hellstalker,getLevelingSkills(hellstalker)[0]);
assert(hellstalker.spiritAwakened && hellstalker.spirit>0);

function victory(actor,world){
  const reward=getCombatLevelProgress(actor.skillState).next;
  const enemy={...world.enemies[0],id:`fixture-${actor.combatLevel}`,baseCombatXp:reward};
  recordEnemyCombatContribution(enemy,actor,'blade',enemy.hp,{source:'weapon'});
  grantSharedCombatKillXp(actor,enemy,reward);
}
const fae=recruit('thornbinder','fae');
const world=createCaravanOpeningWorld(fae);
Object.assign(fae,world.spawn,{dirX:1,dirY:0});
victory(fae,world);
assert.equal(fae.combatLevel,2);
assert.equal(fae.loadout.abilitySlots[0],lash);
assert.equal(resolveSubclassAbility(fae,lash).subclassId,'fae');
assert.equal(fae.abilityMorphs[lash],undefined);
world.opening.stage='signature';
assert(useAbility(0,fae,world,()=>{},30,{combatAimX:1,combatAimY:0,hasAim:true,ability0Held:true}));
assert.equal(fae.activeChannel?.subclassId??fae.activeChannel?.ability?.subclassId,'fae');
fae.activeChannel=null;
getAbilityMastery(fae,lash,true).level=4;
const firstMorphPrompt=renderAbilityMorphChoices(fae,lash);
assert.match(firstMorphPrompt,/Original unlocks at Mastery 5/);
assert.match(firstMorphPrompt,/Original<\/b><small>[^<]+Mastery 5 required/);
assert(!selectAbilityMorph(fae,lash,'base',100).ok);
const announcements=[];
grantAbilityMasteryXp(fae,lash,masteryXpRequired(4),100,line=>announcements.push(line));
assert(announcements.some(line=>line.includes('Original morph unlocked')));
assert.equal(getSelectedAbilityMorph(fae,lash),'fae');
assert(selectAbilityMorph(fae,lash,'base',100).ok);
assert(assignAbilityToSlot(fae,4,lash).ok);
const oldSlots=[...fae.loadout.abilitySlots];
const loaded=migrateSaveState(createSaveState({player:fae,world})).player;
assert.equal(loaded.startingSubclass,'fae');
assert.equal(getSelectedAbilityMorph(loaded,lash),null);
assert.deepEqual(loaded.loadout.abilitySlots,oldSlots);
victory(loaded,world);
assert.equal(getSelectedAbilityMorph(loaded,stride),'fae');
assert.equal(loaded.loadout.abilitySlots[4],lash);
assert.equal(getSelectedAbilityMorph(loaded,lash),null);
assert(spendSkillTreeNode(loaded,'warding_root').ok);
assert(spendSkillTreeNode(loaded,'warding_block').ok);
assert.equal(getSelectedAbilityMorph(loaded,'thornbinderBriarHook'),'fae');

const existing=recruit('thornbinder',null);
for(const [id,form,mastery] of [[lash,'fae',5],[stride,'petalknight',10]]){
  assert(unlockActiveAbility(existing,id));
  getAbilityMastery(existing,id,true).level=mastery;
  assert(selectAbilityMorph(existing,id,form,100).ok);
}
const restored=migrateSaveState(createSaveState({player:existing,world})).player;
assert.deepEqual(restored.abilityMorphs,existing.abilityMorphs);
assert.deepEqual(restored.loadout.abilitySlots,existing.loadout.abilitySlots);
assert(!restored.startingSubclass);

const princess=createPlayer('Princess recruit');
princess.hiddenClassUnlocks.princess=true;
assert(chooseClass(princess,'princess',undefined,{startingSubclass:'petalknight'}));
assert(unlockActiveAbility(princess,lash));
assert.deepEqual(levels(princess,lash),{base:1,fae:1,petalknight:10});
assert(selectAbilityMorph(princess,lash,'base',100).ok);
const savedPrincess=migrateSaveState(createSaveState({player:princess,world})).player;
assert.equal(savedPrincess.classVariant,'princess');
assert.equal(getSelectedAbilityMorph(savedPrincess,lash),null);
assert(unlockActiveAbility(savedPrincess,stride));
assert.equal(getSelectedAbilityMorph(savedPrincess,stride),'fae');
console.log('PASS selectable classes, per-skill mastery gates and announcements, caravan cast, tree grants, hotbar and saved manual choices, legacy mixed morphs, and Princess.');
