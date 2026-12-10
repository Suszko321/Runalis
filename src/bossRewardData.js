import {CONTINENT_REGIONS} from './continentDefinition.js';
import {SERAPH_DOMAINS} from './act2CampaignData.js';
import {DUNGEON_ENCOUNTERS,FRONTIER_ENCOUNTERS,dungeonEncounterProfile} from './encounterData.js';

const aliases = {
  malakar:['malakarSolgateDemonLord','demonLord','Lesser Primordial','The Primordial Malakar','Malakar, Breaker of Final Sieges'],
  alistairVeyreign:['veyreign-lord','Alistair Veyreign, Vampire Lord','Allistair Veyreign','Greater Vampire'],
  seraphelTheUncrowned:['seraphel','Seraphel, the Uncrowned'],
  zephyrLight:['Zephyr Light'],
  theVeyrWarden:['veyrWarden','The Veyr Warden'],
  theHollowElk:['worldBossHollowElk','hollowElk','The Blighted Elk'],
  redSealExecutioner:['worldBossRedSealExecutioner','Last Dawn Executioner'],
  graveMawBear:['worldBossGraveMawBear','Grave-Maw Bear'],
  briarTitan:['worldBossBriarTitan','Briar Titan'],
  motherOfBriars:['groveMother','Mother of Briars'],
  alderVerranCustodian:['orchardCustodian','Alder Verran, the Grafted Custodian'],
  drownedIronForeman:['ironMireForeman','Garran Voss, the Drowned Iron Foreman'],
  'ochre-hart':['eastern-roamer-ochre-hart','The Ochre Hart'],
  'chain-tollman':['eastern-roamer-chain-tollman','The Chain Tollman'],
  'span-eater':['eastern-roamer-span-eater','The Span Eater'],
  'hush-cantor':['eastern-roamer-hush-cantor','Cantor of the Hush'],
  chapelUnnamedWitness:['The Unnamed Witness'],
};
const normalizedAliases=new Map(Object.entries(aliases).flatMap(([id,variants])=>
  [id,...variants].map(value=>[value.toLowerCase(),id])));

// Authored encounters whose current exterior/contract spawn is flagged as an elite.
const namedChallenges=new Set([
  'castleVeyrGatekeeper','emberVeilSealkeeper','oldHollowGatekeeper',
  'elite-red-seal-manhunter','eastern-hunt-gleaners-0','eastern-hunt-ferrymen-0','eastern-hunt-weighhouse-0',
]);

export const rewardDungeonId=world=>world?.dungeonId||world?.poiId||world?.entranceId||world?.dungeonState?.dungeonId;

export function canonicalBossRewardId(enemy,world) {
  if (!enemy || enemy.rewardSuppressed || enemy.summonedBy || enemy.summonedByBoss ||
      enemy.illusion || enemy.isIllusion || enemy.caravanEcho || enemy.trainingDummy || enemy.friendly ||
      enemy.controlledMinion || (enemy.veyreignLord && !enemy.veyreignFeral)) return null;
  if (enemy.malakarSolo && world?.dungeonState?.malakar?.mode!=='victory') return null;
  const area=rewardDungeonId(world);
  // Boss types select combat patterns and may be borrowed by another encounter.
  const known=[enemy.bossId,enemy.id,enemy.bossName,enemy.name].map(value=>normalizedAliases.get(String(value).toLowerCase())).find(Boolean);
  if (enemy.malakarSolo) return 'malakar';
  if (enemy.veyreignLord) return 'alistairVeyreign';
  if (enemy.bossRewardId) return enemy.bossRewardId;
  if (enemy.miniBoss && area) {
    // A generated warden or guardian keeps its identity across seeds, rooms and floors.
    return `dungeon:${area}:${enemy.bossRewardRole==='warden'||enemy.roomRole==='boss'?'warden':'guardian'}`;
  }
  if (known) return known;
  if (enemy.isBoss || enemy.worldBoss || enemy.bossId || enemy.bossType || enemy.isDungeonMainBoss ||
      enemy.guardRole==='miniBoss' || namedChallenges.has(enemy.id)) {
    return enemy.bossId || (area && ['dungeon','sideZone'].includes(world.mode) ? `dungeon:${area}:boss` : enemy.sourceEntityId || enemy.id || enemy.bossType);
  }
  return null;
}

const authoredAreas={
  bellwadeDrownedBloom:[6,11],bellwadeDawnsTithe:[8,13],
  lastwatchSepulchralLich:[7,12],
  motherOfBriars:[7,13],alderVerranCustodian:[3,8],drownedIronForeman:[12,20],
  alistairVeyreign:[20,30],malakar:[24,34],theVeyrWarden:[20,30],
  seraphelTheUncrowned:[35,48],zephyrLight:[52,65],
  rootCrownedBehemoth:[29,33],
  castleVeyrGatekeeper:[18,26],emberVeilSealkeeper:[22,28],oldHollowGatekeeper:[16,22],
  chapelUnnamedWitness:[7,11],theHollowElk:[9,15],briarTitan:[15,23],graveMawBear:[16,24],redSealExecutioner:[22,28],
  watcherRidgeCacheWarden:[14,20],ashenOrchardKeeper:[3,8],mirrorGroveWhiteWolf:[8,13],
  pilgrimBridgeWarden:[6,10],watcherAboveTheRoad:[14,20],
};
const terrainPools={
  road:['rustySword','hunterBow','crackedIronCap','patchedTunic','leatherVest','patchedRoadLeathers','scavengedIronHelm','roadwardenCoat','ironOathRing','pilgrimsIronblade'],
  wood:['rootStaff','briarStaff','mirrorRootStaff','heartrootStaff','thornCharm','thornheartStaffLegendary'],
  crypt:['graveScythe','gravecap','graveclothGreaves','necromancerRobe','blackIronSword','veyrCourtCoat','moonlitReliquary'],
  cult:['cultistMantle','sealglassPrism','ashboundMantle'],
  mire:['waterSaintCharm','tideglassRapier','ironGreaves','ironwoodShield','watcherGlassCharm'],
  holy:['wardedChest','pilgrimsIronblade','ironOathRing','dawncarverLens','dawnwardAegis'],
};
const signature={
  motherOfBriars:['roseReaper','roseboundCodex','blackbriarCrown'],
  briarTitan:['roseReaper','roseboundCodex','thornhookStaff','blackbriarCrown'],
  alistairVeyreign:['gravebellMaul','mortuaryGrimoire','veyrRapier','veyrSilkMantle','veyrGraveLens','veyrglassBlade'],
  theVeyrWarden:['gravebellMaul','mortuaryGrimoire','veyrGraveLens','veyrglassBlade'],
  malakar:['cindervowBow','ashenScripture','redSealScythe','redSealConductor','demonseedScythe'],
  seraphelTheUncrowned:['dawnwardSpear','dawnLitany','everdawnCarver','sunfractureGauntlet'],
  zephyrLight:['zephyrglassAmulet','uncrownedPrism','seraphsBrokenWing'],
  redSealExecutioner:['redSealScythe','redSealRing','redSealConductor'],
  graveMawBear:['graveboundHelm'],
};
export const bossRewardExclusiveGear=new Set([
  ...Object.values(signature).flat(), 'orrakaiFoundersSignet','lightstormWard',
]);
export const ENCOUNTER_CACHE_SUPPLIES=Object.freeze([['ashCoin',6],['ironScrap',1]]);

export function bossRewardProfile(enemy,world,id=canonicalBossRewardId(enemy,world)) {
  const area=rewardDungeonId(world);
  const region=(enemy.sourceRegionId||enemy.encounterRegion||world?.regionId||'').replace(/Route$/,'');
  const instance=['dungeon','sideZone'].includes(world?.mode), domain=SERAPH_DOMAINS[id];
  const levels=(enemy.bellwadeBoss&&authoredAreas[id]) || (instance&&DUNGEON_ENCOUNTERS[area]) || (domain&&[domain.level,domain.level+2]) || authoredAreas[id] ||
    (instance ? dungeonEncounterProfile({...world,floor:1,totalFloors:1}).levels :
      FRONTIER_ENCOUNTERS[enemy.encounterRegion]?.levels || FRONTIER_ENCOUNTERS[region]?.levels ||
      CONTINENT_REGIONS.find(entry=>entry.id===region)?.levels || [3,10]);
  const theme=[id,area,region,enemy.kind,world?.theme].join(' ');
  const pool=/mire|river|drown|tide|marsh/i.test(theme)?'mire':
    /demon|dawnspire|dawnstithe|cult|malakar|sealkeeper|redseal/i.test(theme)?'cult':
    /choir|pilgrim|chapel|zephyr|bastion|seraphel|unfinished/i.test(theme)?'holy':
    /grave|veyr|hollow|ossuary|crypt|warden|blight/i.test(theme)?'crypt':
    /wood|briar|wolf|grove|elk|orchard|hart/i.test(theme)?'wood':'road';
  const upper=levels[1],minor=enemy.miniBoss||enemy.guardRole==='miniBoss';
  const rarities=upper<=9&&minor?['common','uncommon']:
    upper<=13?['common','uncommon','rare']:upper<=24?['uncommon','rare']:['rare','legendary'];
  return {levels,rarities,pool:[...new Set([...(signature[id]||[]),...terrainPools[pool],...terrainPools.road])],signature:signature[id]};
}
