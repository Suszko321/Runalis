import {hasPendingBossReward} from './bossRewardSystem.js';
import {objectInInteractionRange,interactionReach,interactionSight} from './interactionRange.js';
import {isRetiredTowerObject} from './retiredTowers.js';
import {isQuestObjectVisible} from './questInteractables.js';
import {floorHeight} from './surfaceElevation.js';
import {hasLineOfSight,isPassable} from './world.js';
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

export function canReachSurfaceRoom(world,actor,object,range=interactionReach(actor)){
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

// A threshold or switch may be set into a solid facade. Trace to the
// near edge of its own tile, never across any intervening solid tile.
function unobstructed(world,p,o){
  if(isPassable(world,o.x,o.y))return hasLineOfSight(world,p.x,p.y,o.x,o.y);
  const dx=p.x-o.x,dy=p.y-o.y;
  const edge=(v,d)=>d===0?Infinity:((Math.floor(v/32)+(d>0?1:0))*32-v)/d;
  const t=Math.min(1,Math.min(edge(o.x,dx),edge(o.y,dy))+.001);
  return hasLineOfSight(world,p.x,p.y,o.x+dx*t,o.y+dy*t);
}

// Rank the projected body against the same crosshair we draw. Measure the
// gap to a vertical span, so short chests and tall NPCs are both usable.
function sightDistance(actor,o,d,{frame:c,reticle},floor){
  // A recessed door is still ahead after the player steps onto its landing.
  const targetY=o.y+(o.aimOffsetY||0);
  const forward=(o.x-actor.x)*c.sin-(targetY-actor.y)*c.cos;
  if(forward<d*.18&&d>20)return Infinity;
  const height=o.kind==='npc'?58:/Door|Entrance|Gate|Stairs/.test(o.kind)?76:36;
  const mid=c.project(o.x,targetY,floor+height*.5);
  if(mid.depth<=3)return d<20?72:Infinity;
  const dx=Math.abs(mid.x-reticle.x)/mid.scale;
  const dy=Math.max(0,Math.abs(mid.y-reticle.y)/mid.scale-height*.5);
  if(d>20&&(dx>Math.max(26,d*.57)||dy>52))return Infinity;
  return dx+dy*.72+d*.09+(forward<=0?40:0);
}

export function selectInteractionTarget(world, actor, range = interactionReach(actor)) {
  if (!actor) return null;
  const sight=interactionSight(actor);
  const aimed=sight&&sight.world===world;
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
    if(!aimed&&object.townStairs&&d<=TILE_STAIR_APPROACH&&hasLineOfSight(world,actor.x,actor.y,object.x,object.y))return object;
    const priority = getInteractionPriority(object);
    const score=aimed?sightDistance(actor,object,d,sight,floorHeight(world,object.x,object.y)):d;
    if(!Number.isFinite(score))continue;

    if (
      (!aimed&&!world.orrakaiRevision || object.kind==='houseDoor' || unobstructed(world,actor,object)) &&
      (score < bestDistance - 1 || (Math.abs(score - bestDistance) <= (aimed?1:8) && priority > bestPriority))
    ) {
      best = object;
      bestDistance = score;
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
