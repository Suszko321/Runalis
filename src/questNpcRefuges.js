import {npcHasQuestInteraction} from './dialogueSystem.js';
import {getQuest} from './worldContent.js';
import {PLAYABLE_QUEST_IDS} from './questRoster.js';
import {INTERACTION_RANGE} from './interactionRange.js';
import {isQuestObjectVisible} from './questInteractables.js';
import {insideBellwadeConfrontation} from './bellwadeQuestData.js';

const refugesByWorld = new WeakMap();
const dialogueRefuges = new WeakMap();
let questNpcIds;

function authoredQuestNpcIds() {
  if (questNpcIds) return questNpcIds;
  questNpcIds = new Set();
  for (const id of PLAYABLE_QUEST_IDS) {
    const quest = getQuest(id);
    if (!quest) continue;
    if (quest.giverNpcId) questNpcIds.add(quest.giverNpcId);
    for (const objective of [...(quest.objectives || []), ...(quest.stages || []).flatMap(stage => stage.objectives || [])]) {
      if (objective.type === 'talk' && objective.npcId) questNpcIds.add(objective.npcId);
    }
  }
  return questNpcIds;
}

function isNonhostileNpc(npc) {
  return npc.kind === 'npc' && npc.interactable !== false && !npc.depleted && !npc.remove && !npc.dead &&
    !(npc.hp <= 0) && !npc.hostile && npc.disposition !== 'hostile' && npc.alignment !== 'hostile' && !npc.simulatedPlayer;
}

export function refreshQuestNpcRefuges(world, players, dialogue) {
  const refuges = [];
  refugesByWorld.set(world, refuges);
  if (world.safeZone || ['capital', 'hub', 'town', 'pvpArena'].includes(world.mode)) return refuges;

  for (const npc of world.objects || []) {
    if (!npc || !isNonhostileNpc(npc)) continue;
    const nearby = players.filter(actor => Math.hypot(actor.x - npc.x, actor.y - npc.y) <= 640 &&
      isQuestObjectVisible(npc, actor));
    if (!nearby.length) continue;
    // Registry links cover repeat visits. Contextual objectives and shared
    // quest ownership are resolved by the same rules as the quest markers.
    if (!npc.questProtected && !npc.guildContractVendor && !authoredQuestNpcIds().has(npc.npcId || npc.id) &&
        !nearby.some(actor => npcHasQuestInteraction(actor, npc, world))) continue;
    const radius = Math.max(112, INTERACTION_RANGE + (npc.r || npc.radius || 0) + 32);
    refuges.push({npc, x:npc.x, y:npc.y, radius});
  }

  // A dialogue can commit its last objective before the response closes.
  const previous = dialogueRefuges.get(dialogue);
  if (dialogue?.active && previous?.npc.id === dialogue.npcObjectId &&
      !refuges.some(refuge => refuge.npc === previous.npc) &&
      world.objects?.includes(previous.npc) && isNonhostileNpc(previous.npc)) {
    refuges.push({...previous, x:previous.npc.x, y:previous.npc.y});
  }
  if (dialogue) dialogueRefuges.set(dialogue, dialogue.active ? refuges.find(refuge => refuge.npc.id === dialogue.npcObjectId) : undefined);
  return refuges;
}

export function questNpcRefugeAt(world, point, margin = 0) {
  if (!point) return null;
  let closest = null;
  let minDistance = Infinity;
  for (const refuge of refugesByWorld.get(world) || []) {
    const distance = Math.hypot(point.x - refuge.x, point.y - refuge.y);
    if (distance >= refuge.radius + margin || distance >= minDistance) continue;
    closest = refuge;
    minDistance = distance;
  }
  return closest;
}

export function questNpcRefugeBlocksEnemy(world, enemy, target) {
  // Bram’s normal dialogue refuge overlaps the toll approach. Only the
  // deliberately engaged delegation can fight through it, within that approach.
  if (enemy?.bellwadeCullMember) return !insideBellwadeConfrontation(target);
  return !!questNpcRefugeAt(world, target);
}
