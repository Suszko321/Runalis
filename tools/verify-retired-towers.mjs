import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createPlayer,chooseClass} from '../src/player.js';
import {normalizeGameState} from '../src/saveProfiles.js';
import {createSaveState,applySaveToGame,migrateSaveState,emergencySlimProfileCollection} from '../src/gameSave.js';
import {createWorld,isActorPositionPassable} from '../src/world.js';
import {createCapitalHubWorld} from '../src/hubSystem.js';
import {createRegionWorld} from '../src/regionWorlds.js';
import {CONTINENT_VERSION,CONTINENT_REGIONS} from '../src/continentDefinition.js';
import {ECHORYN_ROADS} from '../src/echorynGeography.js';
import {nearestObject} from '../src/gameInteraction.js';
const hub=createCapitalHubWorld(),surface=createWorld();
const retired=o=>/^tower(?:Entrance|Stairs|Exit|RewardChest)$/.test(o.kind);
assert(!fs.existsSync('src/towerSystem.js'));
for(const w of [hub,surface,...CONTINENT_REGIONS.map(r=>createRegionWorld(r.id))])assert(!(w.continentRuntime?.allObjects||w.objects).some(retired));
assert(!ECHORYN_ROADS.some(r=>r.id==='tower-road'||r.points.some(([x,y])=>x===44&&y===27)));
for(const kind of ['towerEntrance','towerStairs','towerExit','towerRewardChest'])assert.equal(nearestObject({player:{x:100,y:100},world:{objects:[{id:kind,kind,x:100,y:100}],enemies:[]}}),null);
const legacy=(back,coop=false)=>{
 const p=createPlayer('Legacy tower explorer');chooseClass(p,'oathkeeper');p.act1OpeningPending=false;p.gold=1234;p.inventory.push({id:'towerFragment',qty:7});p.story.flags.keptProgress=true;
 p.tower={currentFloor:20,highestFloor:40,rewardsClaimed:{20:true}};p.infiniteDungeons={hearthmereFrontier:{highestFloor:40}};
 p.skillState.skills.blade.xp=175;
 p.worldMemory={...p.worldMemory,instanceEncounters:{'tower:hearthmereFrontier:20':{claimed:true},'side:kept':{cleared:true}}};
 p.discoveredLocations={infiniteTower:{id:'infiniteTower'},watcherRidge:{id:'watcherRidge'}};
 if(coop)p.coop={enabled:true,players:[{...createPlayer('Second explorer'),slot:2,playerNumber:2,gold:777,inventory:[{id:'towerFragment',qty:3}],tower:{highestFloor:30}}]};
 return {player:p,worldMode:'tower',worldName:'The Root Below Floor 20',worldFloor:20,worldInfiniteDungeonRegionId:'hearthmereFrontier',worldTiles:[[{biome:'wall'}]],worldObjects:[{id:'towerRewardChest',kind:'towerRewardChest',claimed:false}],worldDrops:[{itemId:'bossCore',qty:99}],overworldState:back,geographyVersion:CONTINENT_VERSION};
};
const recovery=emergencySlimProfileCollection({legacy:{id:'legacy',state:legacy(null,true)}}).legacy.state;
assert.notEqual(recovery.worldMode,'tower');assert(!recovery.player.tower);assert(migrateSaveState(recovery).retiredTowerRelocated);
fs.mkdirSync('tmp',{recursive:true});fs.writeFileSync('tmp/retired-tower-fixture.json',JSON.stringify(legacy(null,true)));
let cases=0;
for(const [name,back,coop]of [
 ['capital return',{mode:'capital',name:'Orrakai',regionId:'hearthmereFrontier',returnPoint:{...hub.spawn}},false],
 ['surface return',{mode:'overworld',name:'Runalis',regionId:'hearthmereFrontier',geographyVersion:CONTINENT_VERSION,returnPoint:{...surface.spawn}},false],
 ['missing return',null,false],
 ['invalid return',{mode:'overworld',returnPoint:{x:1e9,y:1e9},geographyVersion:CONTINENT_VERSION},false],
 ['blocked return',{mode:'overworld',returnPoint:{x:0,y:0},geographyVersion:CONTINENT_VERSION},false],
 ['party recovery',null,true]
]){
 const original=legacy(back,coop),before=JSON.stringify(original),normalized=normalizeGameState(original),m=migrateSaveState(normalized);
 assert.equal(JSON.stringify(original),before,'Migration must not mutate its input');
 assert(!['tower','infiniteDungeon'].includes(m.worldMode));assert.equal(m.player.gold,1234);assert(m.player.inventory.some(e=>e.id==='towerFragment'&&e.qty===7));assert(m.player.story.flags.keptProgress);
 if(['missing return','invalid return','blocked return'].includes(name))assert.equal(m.worldMode,'capital');
 assert.equal(m.player.skillState.skills.blade.xp,175);assert(!m.player.inventory.some(e=>e.id==='bossCore'&&e.qty===99));
 assert(!m.player.tower&&!m.player.infiniteDungeons);assert(!m.player.worldMemory.instanceEncounters['tower:hearthmereFrontier:20']);assert(m.player.worldMemory.instanceEncounters['side:kept']);assert(m.player.discoveredLocations.watcherRidge);assert(!m.player.discoveredLocations.infiniteTower);
 for(const a of [m.player,...(m.player.coop?.players||[])])assert(isActorPositionPassable(m.worldRuntime,a.x,a.y,a.radius||12),name+' landing');
 if(name==='capital return'||name==='surface return')assert(Math.hypot(m.player.x-back.returnPoint.x,m.player.y-back.returnPoint.y)<64,name);
 const game={player:createPlayer('Host'),world:createCapitalHubWorld(),canvas:{width:844,height:390},camera:{x:0,y:0},log(){},logLines:[]};assert(applySaveToGame(game,original));
 if(coop){assert.equal(game.player.coop.players.length,1);assert.equal(game.player.coop.players[0].gold,777);assert(isActorPositionPassable(game.world,game.player.coop.players[0].x,game.player.coop.players[0].y,12));}
 const saved=createSaveState(game);assert(!saved.player.tower&&!saved.player.infiniteDungeons);assert(!('worldInfiniteDungeonRegionId'in saved));
 const once=game.logLines.filter(s=>s.includes('Towers are retired')).length;assert.equal(once,1);
 const again=migrateSaveState(saved);assert(!again.retiredTowerRelocated);assert.equal(again.logLines.filter(s=>s.includes('Towers are retired')).length,1);cases++;
 console.log('PASS '+name);
}
console.log(`PASS: ${cases} legacy/party migrations, fresh regional entrances, preserved rewards/progress, safe arrivals, one-time message and clean round-trip saves.`);
