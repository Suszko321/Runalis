// Live Server reads the current catalogues. Pages snapshots this small subset at build time.
import { GUILD_HUNTS } from '../src/guildHuntData.js';
import { SKILL_TREE_NODES } from '../src/skillTreeSystem.js';
import { resolveSubclassAbility } from '../src/subclassVariants.js';
import { MAX_ABILITY_RANK, ABILITY_RANK_BONUS, ABILITY_RANK_RECOVERY_BONUS } from '../src/abilityRanks.js';
import { atlas, project } from './atlas.js';
import { STORY_QUESTS } from '../src/questData.js';
import { STORY_DIALOGUE_TRIGGERS } from '../src/dialogueData.js';
import { CAMPAIGN_DIALOGUES, MERCY_ID } from '../src/act1CampaignData.js';
import { updateOldWellQuest } from '../src/oldWellSystem.js';
import { getCoreSkills, RUNALIS_CLASSES } from '../src/classData.js';
import { CLASS_SUBCLASSES, SUBCLASSES } from '../src/subclassData.js';
import { ITEMS, ABILITIES, RECIPES } from '../src/data.js';
import { FIELD_CONVERSATIONS } from '../src/campaignFieldConversations.js';
import { ORCHARD_DIALOGUES } from '../src/ashenOrchardData.js';
import { ACT2_DIALOGUES } from '../src/act2DialogueData.js';
import { SERAPH_DOMAINS, ACT2_QUESTS } from '../src/act2CampaignData.js';
import { SERAPH_TRIALS } from '../src/seraphTrialData.js';
import { STEAMHALL_QUESTS } from '../src/steamhallData.js';
import { createWorld } from '../src/world.js';
import { installCampaignWorld } from '../src/act1CampaignRuntime.js';
import { bellwadeDialogue } from '../src/bellwadeDialogue.js';
import { lastwatchDialogue } from '../src/lastwatchDialogue.js';
import { APPEARANCE_SHADES } from '../src/appearancePalette.js';
import { BOUND_DEAD_FORMS, LICH_FORMS } from '../src/lichSummonSystem.js';
import { WAVERIDER_SUMMONS, WAVERIDER_SUMMON_ABILITIES } from '../src/waveriderSummonData.js';

// Evaluate the live conditional conversations at the points reached in the 3D routes.
function routeDialogue() {
  const bell=(bellwadeNpc,name,bellwade={},classId='oathkeeper')=>bellwadeDialogue(
    {bellwadeNpc,name},{classId,hp:100,story:{flags:{bellwade}}},{});
  const fort=(lastwatchNpc,name,lastwatch={})=>lastwatchDialogue(
    {lastwatchNpc,name},{story:{flags:{lastwatch}}},{});
  const bram=bell('bram','Bram Tolliver');
  const cast={bram,nella:bell('nella','Nella Pike'),sella:bell('sella','Sella Marr',{tally:true}),
    ivo:bell('ivo','Ivo Bell',{tally:true,ledger:true}),maera:bell('maera','Maera Fen'),
    renn:fort('renn','Renn Vale'),alda:fort('alda','Captain Alda Rusk',{courtyardCleared:true}),
    report:fort('alda','Captain Alda Rusk',{lichDefeated:true})};
  for (const id of ['oathkeeper','thornbinder']) {
    const tavin=bell('tavin','Tavin',{wardPlan:true},id);
    cast[id+'Tavin']=tavin;
    [cast[id+'Voice'],cast.withdraw]=tavin.bellwadeNodes;
  }
  return Object.fromEntries(Object.entries(cast).map(([id,{speaker,text,runtimeChoices}])=>
    [id,{speaker,text,options:runtimeChoices.map(({id,label,response})=>({id,label,response}))}]));
}

function campaignCatalog() {
  const map = createWorld();
  installCampaignWorld(map);
  const notes = {};
  const finds = {};
  const kinds={herb:'emberleaf',reed:'riverReed',riverReed:'riverReed',emberleaf:'emberleaf',gravecap:'gravecap',campfire:'campfire',navStone:'navStone'};
  // The opening is hand modelled. Fit its outpost resources to the foot of the ramp.
  const gate={'nav-hearthmereFrontier-outpost':[2.4,36.2],outpostCampfire:[-5.8,37.4],outpostReed1:[-4,41],
    outpostHerb1:[-9,38],outpostHerb2:[-9,34]};
  for (const o of map.continentRuntime.allObjects) {
    if (Object.hasOwn(kinds,o.kind)) {
      const [x,z]=gate[o.id]||project([o.x/32,o.y/32]);
      if(x>-64 && x<2168 && z>-61 && z<666 && Math.abs(x-atlas.sites.choirRavine.east)>10)
        finds[o.id]={x,z,kind:kinds[o.kind],name:o.name,seconds:o.respawnTime||0};
    }
    if (o.kind === 'poiInvestigation' && ['ashenOrchard','caravanWreck','lastDawnOrders','brokenChapel'].includes(o.poiId))
      notes[o.id] = {name:o.name, text:o.message};
  }
  // Sample single encounters away from roads and story entrances. Positions and
  // identities remain those of the 2D spawns, with stats capped for level three.
  const wilds={};
  function nearRoad(x,z) {
    return atlas.roads.some(r=>r.points.some(([ax,az],i)=>{
      if(!i) return false;
      const dx=r.points[i-1][0]-ax,dz=r.points[i-1][1]-az;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
      return Math.hypot(x-ax-t*dx,z-az-t*dz)<16;
    }));
  }
  for(const e of map.continentRuntime.allEnemies) {
    if(e.isElite || !['hollowling','gravebound','wraith','veyrWraith','gravePriest'].includes(e.kind)) continue;
    const [x,z]=project([e.x/32,e.y/32]);
    if(x<45 || x>2150 || z< -48 || z>650 || Math.abs(x-atlas.sites.choirRavine.east)<30 ||
      Object.values(atlas.sites).some(a=>Math.hypot(x-a.east,z-a.south)<25+a.length/2) ||
      Object.values(wilds).some(a=>Math.hypot(x-a.x,z-a.z)<30) || nearRoad(x,z)) continue;
    const ghost=!['hollowling','gravebound'].includes(e.kind);
    wilds[e.id]={id:e.id,name:e.name,x,z,role:ghost?'priest':'fighter',wild:true,
      loot:ghost?'paleEssence':'boneShard',hp:Math.min(115,e.hp),damage:Math.min(e.damage,15),attackRate:e.attackRate};
  }
  return {wilds,finds,notes, fields:FIELD_CONVERSATIONS, ashes:STORY_QUESTS.act1HearthmereAshes,
    domains:SERAPH_DOMAINS, trials:SERAPH_TRIALS, estate:STEAMHALL_QUESTS, act2:ACT2_QUESTS,
    dialogue:{...routeDialogue(),...ACT2_DIALOGUES, orchardTamsin:ORCHARD_DIALOGUES.orchardTamsin, act1Malakar:CAMPAIGN_DIALOGUES.act1Malakar}};
}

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
const items = Object.fromEntries(['oathkeepersMace','crackedVowShield','oathsteelMace','ironwoodShield','fieldRations','emberleaf','riverReed','gravecap','thornCharm','bitterStew','boneShard','paleEssence','roughLegwraps','shrineTonic','rootStaff','noviceBlade','blackIronSword','hunterBow','ashwoodBow','briarStaff','tideglassRapier','graveScythe','reinforcedLeatherCap','rivetedIronCuirass','apprenticeRobe','rivetedIronGreaves','reinforcedLeatherLeggings']
  .map(id => [id, ITEMS[id]]));
const hero = RUNALIS_CLASSES.oathkeeper;
const startingSkills = classId => getCoreSkills(classId).filter(s => s.level <= 3).map(({id,level}) => {
  const {name,cd,cost,damage} = ABILITIES.find(a => a.id === id);
  return {id,level,name,cd,cost,damage};
});
const classes = Object.fromEntries(['oathkeeper','fellhunter','thornbinder','waverider','gravecaller','lightbringer']
  .map(id=>[id,{name:RUNALIS_CLASSES[id].name,skills:startingSkills(id),paths:CLASS_SUBCLASSES[id]}]));
const trees=['blade','archery','warding','hydromancy','spirit','lightbringer'];
const forms={};
for (const [i,[classId,c]] of Object.entries(classes).entries()) {
  c.root=SKILL_TREE_NODES[trees[i]+'_root'];
  c.core=getCoreSkills(classId);
  const knownAbilities=c.core.map(a=>a.id);
  for (const id of [null,...c.paths]) {
    const player={classId,knownAbilities,startingSubclass:id,subclassId:id};
    forms[id||classId]=c.core.map(skill=>{
      const a=resolveSubclassAbility(player,skill.id);
      return {...skill,name:a.name,cost:a.cost||0,damage:a.damage||0,cd:a.cd||0};
    });
  }
}
export const content = {
  forms,contracts:GUILD_HUNTS.filter(h=>['roadlings','ash-wolves','roadless','orchard-rot'].includes(h.key)),
  ranks:{max:MAX_ABILITY_RANK,bonus:ABILITY_RANK_BONUS,recovery:ABILITY_RANK_RECOVERY_BONUS},
  atlas, recipes:[RECIPES.bitterStew,RECIPES.thornCharm,RECIPES.roughLegwraps,RECIPES.shrineTonic],
  shades:APPEARANCE_SHADES.map(s=>s.value.slice(1)),
  summons:{bound:BOUND_DEAD_FORMS,lich:LICH_FORMS,water:WAVERIDER_SUMMONS,calls:WAVERIDER_SUMMON_ABILITIES,
    other:Object.fromEntries(['gravecallerSummonLich','thornbinderSummonThornlings','thornbinderSummonElderThornbeast'].map(id=>{
      const {name,cost,cd}=ABILITIES.find(a=>a.id===id);
      return [id,{name,cost,cd}];
    }))},
  classes, paths:SUBCLASSES,
  campaign:campaignCatalog(),
  quest, nodes, items, skills:classes.oathkeeper.skills, classId:hero.id, className:hero.name,
  enemies:world.enemies.map(({id,name,hp,damage,attackRate}) => ({id,name,hp,damage,attackRate})),
  clues:world.objects.filter(o => o.clueId).map(({id,name,message,storyFlags}) => ({id,name,message,storyFlags}))
};
