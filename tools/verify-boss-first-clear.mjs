import assert from 'node:assert/strict';
import {ITEMS} from '../src/data.js';
import {createPlayer,chooseClass,addItem} from '../src/player.js';
import {instanceGearItem,isGear,GEAR_BAG_CAPACITY,GEAR_RARITIES} from '../src/gearRarity.js';
import {normalizeProfileSave} from '../src/saveProfiles.js';
import {sanitizeForSave} from '../src/gameSave.js';
import {canonicalBossRewardId,bossRewardProfile,bossRewardExclusiveGear} from '../src/bossRewardData.js';
import {bossSpoilsAtNavStone,claimBossFirstClear,recordBossFirstClear,rollBossFirstClear,repeatBossXp} from '../src/bossRewardSystem.js';
import {createDungeonWorld} from '../src/dungeonSystem.js';
import {createProceduralSideZoneWorld} from '../src/sideZoneSystem.js';
import {summonAct2Guardian} from '../src/act2World.js';
import {createWorld,isActorPositionPassable} from '../src/world.js';
import {updateEnemies} from '../src/combat.js';
import {recordEnemyCombatContribution} from '../src/combatProgression.js';
import {createEnemyLootDrops} from '../src/lootSystem.js';
import {rollUniversalGear} from '../src/gearItemization.js';
import {selectInteractionTarget} from '../src/interactionTargets.js';

const actor=(id,level=1)=>{
  const p=createPlayer(id);chooseClass(p,'oathkeeper');
  Object.assign(p,{profileId:id,x:180,y:180,active:true,joined:true,combatLevel:level});
  p.skillState.combat.level=level;
  return p;
};
const arena=(dungeonId='hollowRootCellar')=>({mode:'dungeon',dungeonId,width:20,height:20,
  tiles:Array.from({length:20},()=>Array.from({length:20},()=>({passable:true,biome:'grass'}))),
  enemies:[],objects:[],drops:[],effects:[],dungeonState:{},floor:1,totalFloors:1});
const game=(player,world,save=()=>true)=>({player,world,save,log(){}});
const save=p=>normalizeProfileSave(JSON.parse(JSON.stringify(sanitizeForSave(p))));
const cornerRoll=(value,choice)=>{let first=true;return()=>{if(first){first=false;return value;}return choice;};};
const catalogue=new Map();
function verifyEnemy(e,w){
  const id=canonicalBossRewardId(e,w);
  if(!id)return;
  const profile=bossRewardProfile(e,w,id);
  for(const level of [1,65,100])for(const roll of [0,.55,.95,.99999]){
    const reward=rollBossFirstClear(e,w,{combatLevel:level},id,cornerRoll(roll,.48));
    const item=ITEMS[reward.itemId];
    assert(isGear(item),id);
    assert(reward.itemLevel<=profile.levels[1],id);
    if(profile.levels[1]<50)assert(GEAR_RARITIES[reward.gearRarity].rank<4,id);
    const above=instanceGearItem(item,{...reward,itemLevel:100,rarityRollVersion:1});
    const within=instanceGearItem(item,{...reward,rarityRollVersion:1});
    for(const key of ['baseDamage','armour','power','spirit','value'])assert.equal(above[key],within[key],id);
  }
  catalogue.set(id,e.name);
}
const continental=createWorld({skipPublishedOverride:true});
for(const e of continental.continentRuntime.allEnemies)verifyEnemy(e,continental);
assert.equal(catalogue.size,33,'33 authored surface boss and hunt identities');
const dungeons={hollowRootCellar:'root',ashenOrchard:'thorn',mirrorGrove:'thorn',pilgrimBridge:'ruin',watcherRidge:'ruin',
  thornrootHollow:'thorn',oldHollowDungeon:'grave',ironMireDungeon:'mine',redSealKeep:'demon',castleVeyr:'ruin',
  dawnspireRoot:'demon',demonCultLair:'demon',confessionVaults:'holy',lightBeneathNames:'holy',shatteredChoir:'holy',
  ascensionSpire:'ascension',lastStandBastion:'mine',forgottenOssuary:'grave',unfinishedHour:'cosmic',zarynthCapital:'root'};
for(const [dungeonId,theme] of Object.entries(dungeons)){
  const options={dungeonId,theme,seed:'first-clear-audit'};
  const start=createDungeonWorld(options);
  for(let floor=1;floor<=start.totalFloors;floor++){
    const w=floor===1?start:createDungeonWorld({...options,floor});
    if(w.dungeonState.malakar)w.dungeonState.malakar.mode='victory';
    for(const e of w.enemies)verifyEnemy(e.veyreignLord?{...e,veyreignFeral:true}:e,w);
    if(floor===start.totalFloors&&['lastStandBastion','forgottenOssuary','unfinishedHour','zarynthCapital'].includes(dungeonId)){
      verifyEnemy(summonAct2Guardian(w),w);
    }
  }
}
const sideZones=['hollowGrove','abandonedMine','ashenFarmstead','graveyardCellar','failedPurificationSite','confessionVault','choirReliquary','lightstormScar','namelessVault','worldrootRift'];
for(const type of sideZones){
  const w=createProceduralSideZoneWorld({type});
  for(const e of w.enemies)verifyEnemy(e,w);
}
for(const id of ['theHollowElk','dungeon:mirrorGrove:boss','alderVerranCustodian','drownedIronForeman','motherOfBriars',
  'alistairVeyreign','malakar','seraphelTheUncrowned','zephyrLight','lastStandBastion','forgottenOssuary',
  'unfinishedHour','rootCrownedBehemoth','span-eater','hush-cantor'])assert(catalogue.has(id),id);
console.log(`PASS ${catalogue.size} distinct reward identities in the authored surface, dungeon and side-zone fixtures`);

const well=arena(),early={id:'ward-one',name:'Solgate Grave Warden',x:225,y:195,isBoss:true};
const id=canonicalBossRewardId(early,well);
assert.equal(rollBossFirstClear(early,well,{combatLevel:1},id,cornerRoll(.72,.5)).gearRarity,'uncommon');
for(const level of [7,100])assert.equal(rollBossFirstClear(early,well,{combatLevel:level},id,cornerRoll(.72,.5)).gearRarity,'rare');
assert.deepEqual(rollBossFirstClear(early,well,{combatLevel:7},id,cornerRoll(.9,.5)),
  rollBossFirstClear(early,well,{combatLevel:100},id,cornerRoll(.9,.5)));
assert.equal(canonicalBossRewardId({isBoss:true,bossType:'hollowElk',id:'other-matron'},arena('thornrootHollow')),'dungeon:thornrootHollow:boss');
for(const flag of ['summonedByBoss','summonedBy','illusion','rewardSuppressed','caravanEcho','trainingDummy']){
  assert.equal(canonicalBossRewardId({...early,[flag]:true},well),null);
}
assert.equal(canonicalBossRewardId({...early,veyreignLord:true},well),null);
assert.equal(canonicalBossRewardId({...early,veyreignLord:true,veyreignFeral:true},well),'alistairVeyreign');
const malakarWorld=arena('demonCultLair'), prim={...early,malakarSolo:true,bossId:'malakarSolgateDemonLord'};
malakarWorld.dungeonState.malakar={mode:'dying'};
assert.equal(canonicalBossRewardId(prim,malakarWorld),null);
malakarWorld.dungeonState.malakar.mode='victory';
assert.equal(canonicalBossRewardId({...prim,name:'Lesser Primordial'},malakarWorld),'malakar');
assert.equal(canonicalBossRewardId({...prim,name:'The Primordial Malakar'},malakarWorld),'malakar');
console.log('PASS capped rarity odds, fixed stats, reused attack types, summon and phase exclusions, and story aliases');

const veteran=actor('Veteran'), newcomer=actor('First-timer');
veteran.completedBossFirstKills={[early.id]:true};
newcomer.slot=2;
const result=recordBossFirstClear(well,early,[veteran,newcomer],()=>{});
assert.deepEqual([...result.first],[newcomer]);
const first=structuredClone(newcomer.bossFirstClearRewards[id]);
const chest=well.objects[0];
assert(isActorPositionPassable(well,chest.x,chest.y,12));
Object.assign(veteran,{x:chest.x,y:chest.y});Object.assign(newcomer,{x:chest.x,y:chest.y});
assert.equal(selectInteractionTarget(well,veteran),null);
assert.equal(selectInteractionTarget(well,newcomer),chest);
for(let i=0;i<GEAR_BAG_CAPACITY;i++)addItem(newcomer,'ironGreaves');
assert(!claimBossFirstClear(game(newcomer,well),id));
assert.deepEqual(newcomer.bossFirstClearRewards[id],first);
const restored=save(newcomer), reset=arena();
assert.equal(bossSpoilsAtNavStone(restored,reset),id);
restored.inventory=[];
assert(!claimBossFirstClear(game(restored,reset,()=>false),id));
assert.deepEqual(restored.bossFirstClearRewards[id],first);
assert.equal(restored.inventory.length,0);
assert(claimBossFirstClear(game(restored,reset),id));
assert(!claimBossFirstClear(game(restored,reset),id));
assert.equal(restored.inventory[0].id,first.itemId);
assert.equal(restored.inventory[0].gearRarity,first.gearRarity);
const after=save(restored);
assert(!recordBossFirstClear(reset,{...early,id:'other-seed-warden'},[after],()=>{}).first.size);
assert.equal(after.bossFirstClearRewards[id].state,'claimed');
assert(!reset.objects.length);
assert(!recordBossFirstClear(malakarWorld,prim,[{...actor('legacy'),completedBossFirstKills:{malakarSolgateDemonLord:true}}],()=>{}).first.size);
console.log('PASS veteran/newcomer ownership, full bag, written-vs-pending claim, rollback, reload, reset and old records');

const live=arena(),p=actor('Solo'),partner=actor('Couch guest');
p.coop={players:[partner]};partner.slot=2;
const encounter={...early,id:'live-warden',kind:'gravebound',hp:0,maxHp:120,xp:80,baseCombatXp:80};
live.enemies=[encounter];
const random=Math.random;
try {
  Math.random=()=>.99999;
  recordEnemyCombatContribution(encounter,p,'blunt',65,{source:'weapon'});
  recordEnemyCombatContribution(encounter,partner,'blunt',55,{source:'weapon'});
  updateEnemies(.016,p,live,()=>{},1);
  assert.equal(p.bossFirstClearRewards[id].state,'pending');
  assert.equal(partner.bossFirstClearRewards[id].state,'pending');
  assert.equal(live.objects.filter(o=>o.firstClearBossId===id).length,1);
  assert.equal(live.drops.filter(drop=>isGear(ITEMS[drop.itemId])).length,0,'ordinary drop roll failed');
} finally {Math.random=random;}
const repeated=recordBossFirstClear(live,encounter,[p,partner],()=>{});
assert(repeatBossXp(repeated,80)<=28);
assert.equal(rollUniversalGear(encounter,p,()=>.1,live,repeated),null);
const ordinary=rollUniversalGear(encounter,p,()=>0,live,repeated);
assert(ordinary&&!bossRewardExclusiveGear.has(ordinary.item));
const goldBefore=p.gold,coreBefore=p.inventory.find(e=>e.id==='bossCore')?.qty;
createEnemyLootDrops({...encounter,enemyWorldLootGenerated:false},p,live,()=>{},repeated);
assert.equal(p.gold,goldBefore);
assert.equal(p.inventory.find(e=>e.id==='bossCore')?.qty,coreBefore);
console.log('PASS live combat death with failed ordinary gear roll, both contributors, and repeat loot caps');
