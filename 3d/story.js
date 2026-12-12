import { content } from './content.js';

export const saveKey = 'runalis-3d-oathkeeper-v1';
const {quest, nodes, enemies, clues, classId} = content;
const gear = ['oathsteelMace','ironwoodShield'];
export function fresh() {
  return {version:1, questId:quest.id, classId, level:3, stage:quest.stages[0].id, zone:'upstairs',
    flags:[], kills:[], clues:[], equipment:null, karma:{}, relationships:{}, rewards:{}, lantern:null};
}

export function readSave(raw) {
  if (raw === null) return fresh();
  const s = JSON.parse(raw);
  const list = (a, test) => Array.isArray(a) && a.length <= 120 && new Set(a).size === a.length && a.every(test);
  if (s?.version !== 1 || s.questId !== quest.id || !Object.hasOwn(content.classes,s.classId) || s.level !== 3 ||
      (s.subclassId!=null && !content.classes[s.classId].paths.includes(s.subclassId)) ||
      !['upstairs','shop','town','road','arena'].includes(s.zone) ||
      !(s.stage === 'complete' || quest.stages.some(t => t.id === s.stage)) ||
      !list(s.flags, v => typeof v === 'string' && v.length < 100) ||
      !list(s.kills, id => enemies.some(e => e.id === id)) || !list(s.clues, id => clues.some(c => c.id === id)) ||
      (s.equipment !== null && !gear.includes(s.equipment)) ||
      (s.lantern !== null && !(Array.isArray(s.lantern) && s.lantern.length === 2 &&
        s.lantern.every(v => Number.isFinite(v) && Math.abs(v) <= 90))) ||
      ![s.karma,s.relationships,s.rewards].every(v => v && typeof v === 'object' && !Array.isArray(v)))
    throw new Error('Unknown or damaged 3D save. It has been left untouched.');
  return s;
}

export function objectives(s) {
  const has = key => s.flags.includes('mercy.' + key);
  switch (s.stage) {
    case 'speakWithMara': return {maraVell:'maraMercyOpening'};
    case 'findWardenMael': return {wardenMael:'wardenMercyIntroduction'};
    case 'aidPlagueTents': {
      const todo = {};
      if (!has('medicineDelivered')) todo.orrakaiSickVillager = 'orrakaiSickVillagerAid';
      if (!has('cleanWaterDelivered')) {
        if (has('cleanWaterHeld')) todo.orrakaiWaterDistribution = 'orrakaiWaterDistributionAid';
        else todo.orrakaiWellStoresAttendant = 'orrakaiWellStoresAid';
      }
      if (!has('guardReportHeard')) todo.orrakaiLowerGateGuard = 'orrakaiLowerGateGuardAid';
      return todo;
    }
    case 'reportToWardenMael': return {wardenMael:'wardenMercyAidReport'};
    case 'speakWithCaelen': return {lightwardenCaelen:'lightwardenCaelenIntroduction'};
    case 'investigateOldWell': {
      const todo = {};
      for (const e of enemies) if (!s.kills.includes(e.id)) todo[e.id] = 'fight';
      for (const c of clues) {
        if (!s.clues.includes(c.id) && (s.kills.length === enemies.length ||
            (c.id === 'oldWellBrokenLantern' && s.lantern))) todo[c.id] = 'inspect';
      }
      return todo;
    }
    case 'returnOldWellEvidence': return {wardenMael:'wardenOldWellReturn', lightwardenCaelen:'callworthEvidence'};
    case 'witnessHealingRite':
      if (has('riteFinished')) return {act1MarkedVillager:'act1Marked'};
      return {covenantHealingRite:has('riteStarted') ? 'watch' : 'act1Rite'};
    case 'confrontEvidence': return {lightwardenCaelen:'act1Confront',wardenMael:'act1Confront'};
    case 'returnToMara': return {maraVell:'act1MaraEvening'};
    default: return {};
  }
}

export function choices(s,id) {
  return (nodes[id].options || []).filter(o => !o.requiresItems &&
    (!o.requiresQuestStage || o.requiresQuestStage.stageId === s.stage) &&
    (o.requiresFlags || []).every(f => s.flags.includes(f)) &&
    !(o.excludesFlags || []).some(f => s.flags.includes(f)));
}

function apply(s, option) {
  s.flags = [...new Set([...s.flags, ...(option.flagsSet || [])])].filter(f => !option.flagsCleared?.includes(f));
  for (const key of ['karma','relationships']) {
    for (const [name,value] of Object.entries(option[key] || {})) s[key][name] = (s[key][name] || 0) + value;
  }
}

function advance(s) {
  const index = quest.stages.findIndex(t => t.id === s.stage);
  if (index < 0) return;
  s.stage = quest.stages[index+1]?.id || 'complete';
  if (s.stage === 'complete') {
    const {xp,items,storyFlags} = quest.rewards;
    s.rewards = {...xp,...Object.fromEntries(items)};
    apply(s,{flagsSet:storyFlags});
    if (s.flags.includes('mercy.paymentRequested')) {
      s.rewards.ashCoin = 20;
      apply(s,{flagsSet:['mercy.paymentPaid']});
    }
  }
}

export function answer(s, option) {
  apply(s,option);
  if (s.stage === 'aidPlagueTents' || s.stage === 'investigateOldWell') {
    if (!Object.keys(objectives(s)).length) advance(s);
    return;
  }
  if (s.flags.includes('mercy.markedHeard') && !s.flags.includes('mercy.riteWitnessed'))
    apply(s,{flagsSet:['mercy.riteWitnessed']});
  const stage = quest.stages.find(t => t.id === s.stage);
  const objective = stage?.objectives[0];
  if (objective && (objective.type === 'talk' ? objective.npcId === option.completesTalkObjective :
      s.flags.includes(objective.flag))) advance(s);
}

export function inspect(s, id) {
  if (objectives(s)[id] !== 'inspect') return;
  const clue = clues.find(c => c.id === id);
  s.clues.push(id);
  answer(s,{flagsSet:clue.storyFlags});
  return clue;
}

export function defeat(s, id, x, z) {
  if (objectives(s)[id] !== 'fight') return;
  s.kills.push(id);
  if (id === 'oldWellLastDawnRitualist') s.lantern = [x,z];
  if (s.kills.length === enemies.length) apply(s,{flagsSet:['mercy.oldWellEncounterCleared']});
}

export function loadout(s) {
  const {items} = content;
  const weapon = items[s.equipment === gear[0] ? gear[0] : 'oathkeepersMace'];
  const shield = items[s.equipment === gear[1] ? gear[1] : 'crackedVowShield'];
  const traits=content.paths[s.subclassId]?.traits || {};
  return {damage:Math.round((10 + weapon.baseDamage + weapon.power)*(traits.damage||1)),
    stamina:100 + (shield.stamina || 0), speed:1+(traits.moveSpeedPct||0)/100, armour:traits.armour||0,
    maxSpirit:40+(traits.maxSpirit||0), thorns:traits.thornsPct||0, blockCost:10-(traits.blockCostReductionPct||0)/10,
    iron:shield.id === gear[1], steel:weapon.id === gear[0]};
}
