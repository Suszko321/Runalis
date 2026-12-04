import assert from 'node:assert/strict';
import {TILE} from '../src/data.js';
import {createPlayer} from '../src/player.js';
import {createWorld,isActorPositionPassable,moveActorWithCollision} from '../src/world.js';
import {createCapitalHubWorld} from '../src/hubSystem.js';
import {getPoi} from '../src/worldContent.js';
import {ACT1_WORLD_MAP} from '../src/worldMapData.js';
import {WAYSIDE_GRAVES,WAYSIDE_BURIAL_PLOTS,isInsideWaysideGraves} from '../src/orrakaiWaysideGraves.js';
import {createDialogueState,openDialogue,updateDialogue,updateDialogueInput,chooseDialogueOption,updatePoiDiscovery} from '../src/dialogueSystem.js';
import {nearestObject} from '../src/gameInteraction.js';
import {populationPositionSafe} from '../src/encounterPopulation.js';
import {createSaveState,applySaveToGame} from '../src/gameSave.js';

const {id,tileX,tileY,name} = WAYSIDE_GRAVES;
const world = createWorld();
const player = createPlayer('Wayside review');
const game = {world,player,dialogue:createDialogueState(),canvas:{width:1100,height:650},camera:{x:0,y:0},log(){},logLines:[]};
const runtime = world.continentRuntime;
const point = (dx,dy) => ({x:(tileX+.5+dx)*TILE,y:(tileY+.5+dy)*TILE});
const open = ({x,y}) => isActorPositionPassable(world,x,y,12);

assert.equal(getPoi(id).kind,'graveyard');
assert.equal(ACT1_WORLD_MAP.markers.find(place=>place.id===id).name,name);
assert(!ACT1_WORLD_MAP.markers.some(place=>place.id==='frontierRoadGate'));
for(const old of ['hearthmere-pilgrim-road-gate','frontierRoadQuartermaster','frontierRoadWatch','frontierRoadNoticeBoard']){
  assert(!runtime.findObject(old),old+' was retired in the overworld');
}
assert(!runtime.allObjects.some(o=>o.majorPoiId==='frontierRoadGate'));
assert.equal(createCapitalHubWorld().objects.find(o=>o.id==='orrakaiFrontierRoadGate').routeId,'pilgrimRoad');
assert(!runtime.findObject('infinite-tower-entrance'));
assert(runtime.findObject('site-lantern-rest'));
const local = runtime.allObjects.filter(o=>isInsideWaysideGraves(o.x,o.y));
assert(!local.some(o=>o.kind.endsWith('Entrance')||o.kind.endsWith('Gate')||o.kind==='worldCache'));
assert(!runtime.allEnemies.some(e=>isInsideWaysideGraves(e.x,e.y)));
assert(!populationPositionSafe(world,[],point(0,0).x,point(0,0).y));

for(const [dx,dy] of [[-6,4],[6,4],[-9,-1],[10,2],[1,-7],[0,-4],...WAYSIDE_BURIAL_PLOTS]){
  assert(!open(point(dx,dy)),`stone footprint at ${dx},${dy} blocks walking`);
}
Object.assign(player,point(0,7));
runtime.activate([player],player);
assert(!updatePoiDiscovery(player,world).includes(id),'approach is outside arrival range');
moveActorWithCollision(player,world,0,-7*TILE,12);
assert(Math.abs(player.y-point(0,0).y)<1,'south entrance connects to the main aisle');
assert.deepEqual(updatePoiDiscovery(player,world),[id]);
assert.deepEqual(updatePoiDiscovery(player,world),[]);
moveActorWithCollision(player,world,12*TILE,0,12);
assert(Math.abs(player.x-point(12,0).x)<1,'east opening is usable');

const keeper = runtime.findObject('merrenHoltGravekeeper');
Object.assign(player,{x:keeper.x-38,y:keeper.y});
assert.equal(nearestObject(game)?.id,keeper.id);
for(const [choice,phrase] of [['old-road',/watch used to muster/],['names',/names we never learned/]]){
  game.dialogue=createDialogueState();
  assert(openDialogue(game.dialogue,keeper,player,world));
  updateDialogue(game.dialogue,100);
  const option=game.dialogue.options.findIndex(o=>o.id===choice);
  assert(option>=0&&chooseDialogueOption(game.dialogue,player,world,option));
  updateDialogue(game.dialogue,100);
  assert(updateDialogueInput(game.dialogue,{confirmPressed:true},player,world));
  updateDialogue(game.dialogue,100);
  assert.match(game.dialogue.fullText,phrase);
}

const legacyGate = point(0,-4);
Object.assign(player,legacyGate,{gold:123,moveTarget:point(0,5)});
player.discoveredPois.pilgrimRoadGate={id:'pilgrimRoadGate',name:'Frontier Road Gate'};
const snapshot=JSON.parse(JSON.stringify(createSaveState(game)));
assert(applySaveToGame(game,snapshot));
assert.equal(game.player.gold,123);
assert.equal(game.player.discoveredPois[id]?.name,name);
assert(game.player.discoveredPois.pilgrimRoadGate);
assert(isActorPositionPassable(game.world,game.player.x,game.player.y,12));
assert(Math.hypot(game.player.x-legacyGate.x,game.player.y-legacyGate.y)<=3*TILE);
assert.equal(game.world.mode,'overworld');
console.log('PASS Wayside Graves discovery, wall and grave footprints, both paths, gravekeeper dialogue, old gate landing and nearby services.');
