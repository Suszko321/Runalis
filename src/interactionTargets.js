import {hasPendingBossReward} from './bossRewardSystem.js';
import {objectInInteractionRange,INTERACTION_RANGE} from './interactionRange.js';
import {isRetiredTowerObject} from './retiredTowers.js';
import {isQuestObjectVisible} from './questInteractables.js';
import {hasLineOfSight} from './world.js';
import {insideSteamhallHall} from './steamhallSite.js';
import {insideKeepBounds} from './lastDawnKeepLayout.js';

const TILE_STAIR_APPROACH = 40;
const TRAVEL_KINDS = new Set([
  'navStone',
  'dungeonEntrance', 'dungeonExit', 'dungeonStairs',
  'sideZoneEntrance', 'sideZoneExit',
  'capitalGate', 'capitalExit', 'arenaGate',
  'travelRouteGate', 'travelRouteExit', 'travelRouteReturnGate',
  'gothicCastle', 'castle', 'castleVeyr', 'demonCultLair', 'cultLair', 'demonLair'
]);

export function isTravelInteraction(object) {
  if (!object) return false;
  return ['enter','exit'].includes(object.steamhallAction) || object.townStairs || TRAVEL_KINDS.has(object.kind) || object.campaignAction === 'maraHome' ||
    (object.kind === 'dungeonDoor' && (object.sideRoomTarget ||
      (Number.isFinite(Number(object.targetX)) && Number.isFinite(Number(object.targetY))))) ||
    (!!object.poiId && isCastleVeyrPoi(object));
}

export function canReachSurfaceRoom(world,actor,object,range=INTERACTION_RANGE){
  return !object.surfaceRoom || objectInInteractionRange(actor,object,range) &&
    insideKeepBounds(actor.x,actor.y,object.surfaceRoom) &&
    hasLineOfSight(world,actor.x,actor.y,object.x,object.y);
}

export function takesPriorityOverTrade(object) {
 return isTravelInteraction(object)||object?.steamhallStation||object?.id==='steamhall-hall-front-door';
}

export function canReachSteamhallStation(world,actor,object){
 return objectInInteractionRange(actor,object)&&(!object.steamhallInterior||insideSteamhallHall(actor))&&
  hasLineOfSight(world,actor.x,actor.y,object.x,object.y);
}

export function selectInteractionTarget(world, actor, range = INTERACTION_RANGE) {
  if (!actor) return null;
  let best = null;
  let bestDistance = Infinity;
  let bestPriority = -Infinity;

  for (const object of world?.objects || []) {
    if (!objectInInteractionRange(actor,object,range) || object.presentationRetired || isRetiredTowerObject(object)) continue;
    if(object.firstClearBossId&&!hasPendingBossReward(actor,object.firstClearBossId))continue;
    if (object.hiredAdventurer && (actor.isMoving||object.simulatedInCombat)) continue;
    if (!isQuestObjectVisible(object,actor)) continue;
    if (!canReachSurfaceRoom(world,actor,object,range)) continue;
    if(object.steamhallStation&&!canReachSteamhallStation(world,actor,object))continue;
    if(object.kind==='houseDoor'){
      const inside=actor.y<object.front-18;
      const y=inside?object.front-20:object.y;
      if(object.opened||!hasLineOfSight(world,actor.x,actor.y,object.x,y))continue;
    }

    const d = Math.hypot(object.x - actor.x, object.y - actor.y);
    // Give a player standing directly on a stair landing the travel action.
    if(object.townStairs&&d<=TILE_STAIR_APPROACH&&hasLineOfSight(world,actor.x,actor.y,object.x,object.y))return object;
    const priority = getInteractionPriority(object);

    if (
      (!world.orrakaiRevision || object.kind==='houseDoor' || hasLineOfSight(world,actor.x,actor.y,object.x,object.y)) &&
      (d < bestDistance - 1 || (Math.abs(d - bestDistance) <= 8 && priority > bestPriority))
    ) {
      best = object;
      bestDistance = d;
      bestPriority = priority;
    }
  }

  return best;
}

function getInteractionPriority(object) {
  if (!object) return 0;
  if (object.townStairs) return 54;
  if (object.kind === 'npc') return 80;
  if (object.kind === 'poiInvestigation') return 62;
  if (object.kind === 'dungeonKey' || object.kind === 'dungeonChest' || object.kind === 'dungeonDoor' || object.kind === 'dungeonPuzzle' || object.kind === 'dungeonEvent') return 60;
  if (object.kind === 'dungeonEntrance' || object.kind === 'navStone') return 55;
  if (object.kind === 'sideZoneEntrance' || object.kind === 'sideZoneExit' || object.kind === 'dungeonStairs') return 54;
  if (object.kind === 'capitalExit') return 52;
  if (object.kind === 'capitalGate' || object.kind === 'travelRouteGate' || object.kind === 'travelRouteExit' || object.kind === 'travelRouteReturnGate') return 50;
  if (['marketStall', 'blacksmithService', 'alchemistService', 'guildClerk', 'bankService', 'classTrainerService', 'arenaGate', 'noticeBoard'].includes(object.kind)) return 44;
  if (object.kind === 'signpost') return 28;
  if (object.poiId || object.decorative) return 25;
  return 35;
}

export function isCastleVeyrPoi(object) {
  const id = String(object?.id || '').toLowerCase();
  const name = String(object?.name || '').toLowerCase();
  const poiId = String(object?.poiId || '').toLowerCase();
  const dungeonId = String(object?.dungeonId || '').toLowerCase();

  return (
    id.includes('castleveyr') ||
    id.includes('castle_veyr') ||
    id.includes('castle-veyr') ||
    name.includes('castle veyr') ||
    poiId.includes('castleveyr') ||
    poiId.includes('castle_veyr') ||
    poiId.includes('castle-veyr') ||
    dungeonId.includes('castleveyr') ||
    dungeonId.includes('castle_veyr') ||
    dungeonId.includes('castle-veyr')
  );
}
