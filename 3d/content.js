// Live Server reads the current catalogues. Pages snapshots this small subset at build time.
import { STORY_QUESTS } from '../src/questData.js';
import { STORY_DIALOGUE_TRIGGERS } from '../src/dialogueData.js';
import { CAMPAIGN_DIALOGUES, MERCY_ID } from '../src/act1CampaignData.js';
import { updateOldWellQuest } from '../src/oldWellSystem.js';
import { getCoreSkills, RUNALIS_CLASSES } from '../src/classData.js';
import { ITEMS, ABILITIES } from '../src/data.js';

const quest = STORY_QUESTS[MERCY_ID];
const dialogue = { ...STORY_DIALOGUE_TRIGGERS, ...CAMPAIGN_DIALOGUES };
const nodes = {};
function include(id) {
  if (!id || nodes[id]) return;
  const node = nodes[id] = dialogue[id];
  if (!node) throw new Error('Missing dialogue ' + id);
  include(node.nextNodeId);
  for (const option of node.options || []) include(option.nextNodeId);
}
[
  'maraMercyOpening', 'wardenMercyIntroduction', 'orrakaiSickVillagerAid', 'orrakaiWellStoresAid',
  'orrakaiWaterDistributionAid', 'orrakaiLowerGateGuardAid', 'wardenMercyAidReport',
  'lightwardenCaelenIntroduction', 'wardenOldWellReturn', 'callworthEvidence',
  'act1Rite', 'act1Marked', 'act1Confront', 'act1MaraEvening'
].forEach(include);
const world = { mode:'overworld', objects:[], enemies:[] };
const stage = quest.stages.find(s => s.id === 'investigateOldWell');
updateOldWellQuest({world, player:{quests:{active:{[quest.id]:{currentStageId:stage.id, objectives:stage.objectives}}}}});
const items = Object.fromEntries(['oathkeepersMace','crackedVowShield','oathsteelMace','ironwoodShield']
  .map(id => [id, ITEMS[id]]));
const hero = RUNALIS_CLASSES.oathkeeper;
const skills = getCoreSkills(hero.id).filter(s => s.level <= 3).map(({id,level}) => {
  const {name,cd,cost,damage} = ABILITIES.find(a => a.id === id);
  return {id,level,name,cd,cost,damage};
});
export const content = {
  quest, nodes, items, skills, classId:hero.id, className:hero.name,
  enemies:world.enemies.map(({id,name,hp,damage,attackRate}) => ({id,name,hp,damage,attackRate})),
  clues:world.objects.filter(o => o.clueId).map(({id,name,message,storyFlags}) => ({id,name,message,storyFlags}))
};
