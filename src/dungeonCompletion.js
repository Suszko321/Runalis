import {ZARYNTH_CAPITAL} from './act2CampaignData.js';
import {TILE} from './data.js';
import {findNearestActorPassablePoint} from './world.js';
import {syncBossReturnPortals} from './bossReturnPortals.js';
import {isMalakarDungeon,malakarReturnAllowed} from './malakarEncounter.js';
import {isBellwadeMill} from './bellwadeQuestData.js';

const PORTAL_ID='dungeonBossReturnPortal';
const alive=enemy=>enemy&&!enemy.dead&&!enemy.remove&&enemy.alive!==false&&Number(enemy.hp)>0;
const finalFloor=world=>Number(world.floor||1)>=Number(world.totalFloors||world.dungeonState?.totalFloors||1);

// One identity belongs to the dungeon's final encounter. Minibosses, floor
// guardians and summoned bosses cannot complete the run or unlock final rewards.
export function syncDungeonCompletion(world){
  if(world?.mode!=='dungeon')return;
  if(isBellwadeMill(world))return;
  const state=world.dungeonState||(world.dungeonState={cleared:false});
  const encounterEnemies=finalFloor(world)?world.enemies||[]
    :state.floorStates?.[world.totalFloors||state.totalFloors]?.enemies||[];
  {
    const boss=encounterEnemies.find(e=>e.isDungeonMainBoss)
      ||encounterEnemies.find(e=>e.isBoss&&!e.lastwatchBoss&&!e.miniBoss&&(!state.mainBossEnemyId||e.id===state.mainBossEnemyId));
    if(boss){
      state.mainBossEnemyId=boss.id;
      const required=encounterEnemies.filter(e=>e.isDungeonMainBoss&&!e.summonedBy&&!e.summonedByBoss);
      state.requiredBossIds=[...new Set([...(state.requiredBossIds||[]),...(required.length?required:[boss]).map(e=>e.id)])];
      if(encounterEnemies.some(e=>state.requiredBossIds.includes(e.id)&&alive(e))){state.cleared=false;state.finalBossDefeated=false;}
    }
  }
  if(isMalakarDungeon(world)){
    // Keep exits belong only to the completed sanctum. This also removes old
    // miniboss portals and authored surface sigils from earlier floors.
    world.objects=(world.objects||[]).filter(o=>o.kind!=='dungeonExit'||malakarReturnAllowed(world)&&o.id===PORTAL_ID);
    syncBossReturnPortals(world);
    if(!malakarReturnAllowed(world))return;
  }
  for(const object of world.objects||[]){
    if(object.kind==='dungeonExit'){
      if(object.act2SurfaceExit||object.unsealedExit){object.locked=world.bossArena?.phase==='active';continue;}
      if(world.dungeonState?.ironMire&&object.id==='ironMireSurface'){object.locked=false;continue;}
      if(object.bossVictoryPortal)continue;
      object.locked=!state.cleared;
      if(state.cleared)object.name=object.returnPortal?'Return to Entrance':'Return to Surface';
    }
    if(object.unlockOnDungeonClear||object.kind==='dungeonChest'&&object.chestType==='boss')object.locked=!state.cleared;
  }
  if(!state.cleared){
    world.objects=(world.objects||[]).filter(o=>!o.returnPortal||o.bossVictoryPortal);
    syncBossReturnPortals(world);
    return;
  }
  if(!finalFloor(world)||world.dungeonId===ZARYNTH_CAPITAL){syncBossReturnPortals(world);return;}
  const portal=(world.objects||[]).find(o=>o.id===PORTAL_ID);
  if(portal){syncBossReturnPortals(world);return;}
  const center=state.returnPortalPoint||world.bossRoomCenter
    ||(world.enemies||[]).find(e=>e.id===state.mainBossEnemyId)
    ||(world.objects||[]).find(o=>String(o.id).startsWith('dungeonBossMarker'))||world.exit||world.spawn;
  if(!center)return;
  const point=state.returnPortalPoint||findNearestActorPassablePoint(world,center.x,center.y+TILE*2,12);
  state.returnPortalPoint={x:point.x,y:point.y};
  world.objects=world.objects||[];
  world.objects.push({id:PORTAL_ID,kind:'dungeonExit',name:'Return to Entrance',...point,
    r:24,locked:false,returnPortal:true,forceLabel:true,labelPriority:8});
  syncBossReturnPortals(world);
}

export function completeDungeonAfterBoss(world,enemy){
  if(isBellwadeMill(world)||enemy?.lastwatchBoss)return false;
  if(world?.mode!=='dungeon'||!finalFloor(world)||!enemy?.isBoss||enemy.miniBoss||alive(enemy))return false;
  if(isMalakarDungeon(world)&&world.dungeonState?.malakar?.mode!=='victory')return false;
  if(enemy.veyreignLord&&!enemy.veyreignFeral)return false;
  syncDungeonCompletion(world);
  const state=world.dungeonState;
  if(!(state.requiredBossIds||[state.mainBossEnemyId]).includes(enemy.id)||state.cleared||(world.enemies||[]).some(e=>(state.requiredBossIds||[]).includes(e.id)&&alive(e)))return false;
  state.finalBossDefeated=true;
  state.cleared=true;
  const center=world.bossRoomCenter||{x:enemy.homeX??enemy.x,y:enemy.homeY??enemy.y};
  state.returnPortalPoint=findNearestActorPassablePoint(world,center.x,center.y+TILE*2,12);
  syncDungeonCompletion(world);
  world.effects=world.effects||[];
  world.effects.push({kind:'enemyPulse',layer:'front',...state.returnPortalPoint,color:'#73d18a',radius:54,ttl:.8,age:0});
  return true;
}
