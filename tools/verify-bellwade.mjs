import assert from 'node:assert/strict';
import {TILE} from '../src/data.js';
import {createWorld,isActorPositionPassable,moveActorWithCollision} from '../src/world.js';
import {createPlayer} from '../src/player.js';
import {createSaveState,applySaveToGame} from '../src/gameSave.js';
import {BELLWADE,PILGRIM_CROSSING,BELLWADE_BUILDINGS,insideBellwade,BELLWADE_RETIRED,BELLWADE_RACE,BELLWADE_DRAIN} from '../src/bellwadeLayout.js';
import {ACT1_WORLD_MAP} from '../src/worldMapData.js';
import {getPoi} from '../src/worldContent.js';
import {updatePoiDiscovery} from '../src/dialogueSystem.js';
import {populationPositionSafe} from '../src/encounterPopulation.js';
import {updateOldWellQuest} from '../src/oldWellSystem.js';
import {installCampaignWorld} from '../src/act1CampaignRuntime.js';
import {setStoryFlag} from '../src/storyProgress.js';

const p=(x,y)=>({x:(x+.5)*TILE,y:(y+.5)*TILE});
const world=createWorld();
const runtime=world.continentRuntime;
const a=createPlayer('Bellwade test'),b=createPlayer('Second traveller');
a.coop={players:[b]};b.active=true;
const game={world,player:a,camera:{},canvas:{width:1280,height:720},log(){},logLines:[]};
setStoryFlag(a,'bellwade.bridgeOpen');
setStoryFlag(a,'bellwade.bridgeHow','force');
installCampaignWorld(world);
function open(x,y){const at=p(x,y);return isActorPositionPassable(world,at.x,at.y,12);}
const exits=[[218,101],[267,100]];
const points={entrance:[222,100],market:[233,100],dyersYard:[215,97],ferriersYard:[216,110],chapel:[233,92],spring:[241,89],ward:[226,90],wardDoor:[226.5,91],
 shop:[239.5,95],yard:[240,92],ford:[245,95],mill:[230,112],outfall:[229,120],shelter:[242,97],crypt:[223,114],
 setup:[241,100],bridge:[250,100]};
function reach(from,byBridge){
 const queue=[from],seen=new Set([from.join(',')]);
 for(let i=0;i<queue.length;i++){
  const [x,y]=queue[i];
  // Half-tile steps include the centerline between the two doorway tiles.
  for(const [dx,dy]of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){
   const xx=x+dx,yy=y+dy,key=xx+','+yy;
   if(xx<BELLWADE.x-1||xx>267||yy<BELLWADE.y||yy>=BELLWADE.y+BELLWADE.h||seen.has(key))continue;
   if(!byBridge&&world.tiles[Math.floor(yy+.5)][Math.floor(xx+.5)].bridge)continue;
   if(open(xx,yy)){seen.add(key);queue.push([xx,yy]);}
  }
 }
 return seen;
}
for(const entrance of exits){
 const reachable=reach(entrance,true);
 for(const [id,target]of Object.entries(points))assert(reachable.has(target.join(',')),`${entrance} → ${id}`);
}
assert(!reach(exits[0],false).has(exits[1].join(',')),'The former ford cannot bypass the bridge');
assert(PILGRIM_CROSSING.w>19&&PILGRIM_CROSSING.h>5);
for(let y=PILGRIM_CROSSING.y;y<PILGRIM_CROSSING.y+PILGRIM_CROSSING.h;y++)
 for(let x=PILGRIM_CROSSING.x;x<PILGRIM_CROSSING.x+PILGRIM_CROSSING.w;x++)assert(open(x,y),`bridge ${x},${y}`);
assert.equal(world.tiles[91][218].bellwadeGround,'meadow');
assert.equal(world.tiles[91][218].biome,world.tiles[91][209].biome,'the cottage meadow uses the regional ground biome');
for(const path of [[[219,101],[264,101]],[[219,100],[264,100]],[[229,109],[229,116]],[[230,109],[230,116]]]){
 const [start,end]=path.map(([x,y])=>p(x,y));const actor={...start,radius:12};
 const dx=end.x-start.x,dy=end.y-start.y;
 for(let i=0;i<100;i++)moveActorWithCollision(actor,world,dx/100,dy/100,12);
 assert(Math.hypot(actor.x-end.x,actor.y-end.y)<1,`2-player clearance ${path}`);
}
const walls=BELLWADE_BUILDINGS.map(b=>[b.body.x,b.body.y+1]);
for(const [x,y]of walls)assert(!open(x,y),`building wall ${x},${y}`);
assert(BELLWADE_RACE.points.every((p,i,list)=>i===0||p[1]>list[i-1][1]));
assert(BELLWADE_DRAIN.points.at(-1)[1]<PILGRIM_CROSSING.y);
let separate=0;
for(let y=105;y<121;y++)for(let x=228;x<247;x++){
 if(world.tiles[y][x].bellwadeGround==='race'&&
    (world.tiles[y][x+1].bellwadeGround==='berm'||world.tiles[y][x+1].biome!=='water')&&
    world.tiles[y][x+2].bellwadeGround==='river')separate++;
}
assert(separate>=10,'The millrace is visibly separated from the Lantern before its outfall');
assert(!open(247,95),'Water past the ford remains solid');
assert(!populationPositionSafe(world,[],...Object.values(p(232,101))), 'No procedural hostile spawning in the village');
assert(!runtime.allEnemies.some(e=>insideBellwade(e.x,e.y)));
for(const id of BELLWADE_RETIRED)assert(!runtime.findObject(id),id);
for(const id of ['pilgrimCryptEntrance','pilgrimBridgeWarden','covenantConvoySurvivor','act1BridgeRedSealEvidence','ashenOrchardCellarEntrance','auth-bridge-masons-resource']) {
 const item=runtime.findObject(id);
 assert(item,id);
 assert(isActorPositionPassable(world,item.x,item.y,12),id);
}
assert(updateOldWellQuest(game));
assert(world.objects.some(o=>o.id==='oldWellPatrolEvidence'&&!insideBellwade(o.x,o.y)));
assert(runtime.allObjects.filter(o=>o.id.startsWith('bellwade-resident-')).every(o=>isActorPositionPassable(world,o.x,o.y,12)));
const bram=runtime.findObject('bellwade-resident-bram'),nella=runtime.findObject('bellwade-nella'),winch=runtime.findObject('bellwade-winch');
assert(Math.hypot(bram.x-winch.x,bram.y-winch.y)<TILE);
assert.equal(bram.equipment.chest,'knightChest');
assert(nella.x-bram.x>8*TILE,'neutral deck separates the watch and delegation');
assert(runtime.findObject('act1BridgeSign').x>=260*TILE,'Campaign wayfinding stays clear of the deck');
assert(!runtime.allObjects.some(o=>o.id.startsWith('bellwade-')&&o.kind.endsWith('Entrance')&&o.id!=='bellwade-mill-entrance'));
assert.equal(getPoi('pilgrimBridge').name,'Pilgrim Crossing');
assert.equal(ACT1_WORLD_MAP.markers.find(m=>m.id==='lanternSpan').name,'Pilgrim Crossing');
assert.equal(ACT1_WORLD_MAP.markers.find(m=>m.id==='bellwade').name,'Bellwade');
Object.assign(a,p(225,101));Object.assign(b,p(261,100));
runtime.refresh(game);
assert(updatePoiDiscovery(a,world).includes('bellwade'));
assert(world.objects.some(o=>o.id==='bellwade-bridge-north'));
Object.assign(a,p(224,88)); // a new ward wall
Object.assign(b,p(245,100));
const snapshot=JSON.parse(JSON.stringify(createSaveState(game)));
assert(applySaveToGame(game,snapshot));
assert(isActorPositionPassable(game.world,game.player.x,game.player.y,12));
assert(insideBellwade(game.player.x,game.player.y));
for(let i=0;i<2;i++)game.world.continentRuntime.refresh(game);
const ids=game.world.continentRuntime.allObjects.map(o=>o.id);
assert.equal(ids.filter(id=>id==='bellwade-mill').length,1);
console.log('PASS Bellwade roads, banks, deck, cutaway entrances, collision, discoveries, retained Act I content and save recovery');
