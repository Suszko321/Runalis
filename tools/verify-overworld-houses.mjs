import {createSteamhallWorld} from '../src/steamhallSite.js';
import assert from 'node:assert/strict';
import {createWorld,isActorPositionPassable,moveActorWithCollision} from '../src/world.js';
import {createCapitalHubWorld} from '../src/hubSystem.js';
import {createSaintOrvane} from '../src/saintOrvane.js';
import {createDungeonWorld} from '../src/dungeonSystem.js';
import {createPlayer} from '../src/player.js';
import {selectInteractionTarget} from '../src/interactionTargets.js';
import {houseDoor,insideHouse} from '../src/houseLayout.js';
import {updateAct1Campaign} from '../src/act1CampaignRuntime.js';
import {BELLWADE_GATE} from '../src/bellwadeQuestData.js';
import {ZARYNTH_CAPITAL} from '../src/act2CampaignData.js';

const player=createPlayer('House paths');
player.story.flags.malakarDefeated=true;
const world=createWorld({player});

function checkHouse(w,b,id){
 const door=houseDoor(w,b.doorId);
 assert(door,id+' door');
 const outside={x:door.x,y:door.front+19};
 w.continentRuntime?.activate([outside],player,true);
 assert(!w.objects.some(o=>o.id.startsWith('terrain-detail-')&&insideHouse(b,o)),id+' clear of streamed scenery');
 assert(isActorPositionPassable(w,outside.x,outside.y,12),id+' approach');
 assert(!insideHouse(b,outside),id+' exterior roof');
 const openByDefault=door.opened;
 if(!openByDefault){
  assert.equal(selectInteractionTarget(w,outside)?.id,door.id,id+' front interaction');
  const before={...outside};
  moveActorWithCollision(before,w,0,-80,12);
  assert(!insideHouse(b,before),id+' closed door');
 }
 door.opened=true;
 assert(!insideHouse(b,outside),id+' open from outside');
 const a={...outside};
 moveActorWithCollision(a,w,0,-77,12);
 assert(insideHouse(b,a),id+' crossed the open front');
 for(const [x,y] of [[b.x+.5,b.y+1.5],[b.x+b.w-.5,b.y+1.5],[b.x+1.5,b.y+.5]]){
  assert(!isActorPositionPassable(w,x*32,y*32,12),id+' solid side/back wall');
 }
 assert(!insideHouse(b,{x:a.x,y:door.front-25}),id+' in threshold');
 moveActorWithCollision(a,w,0,77,12);
 assert(!insideHouse(b,a)&&a.y>door.front,id+' exit');
 moveActorWithCollision(a,w,0,-77,12);
 assert(insideHouse(b,a),id+' immediate re-entry');
 if(b.layout&&b.layout!=='clinic'&&b.w>=5&&b.h>=5){
  const back=(b.y+1.5)*32;
  moveActorWithCollision(a,w,0,back-a.y,12);
  assert(Math.abs(a.y-back)<1,id+' clear aisle alongside furniture');
  for(const column of [b.x+1,b.x+b.w-2]){
   assert(!isActorPositionPassable(w,(column+.5)*32,back,12),id+' solid furniture');
  }
 }
 if(!openByDefault){
  door.opened=false;
  Object.assign(a,{x:door.x,y:door.front-35});
  assert.equal(selectInteractionTarget(w,a)?.id,door.id,id+' reopened from inside after load');
 }
 door.opened=openByDefault;
}

const homes=world.continentRuntime.allObjects.filter(o=>o.house);
assert.equal(homes.length,13);
assert(!homes.some(o=>o.id==='steamhall-hall'),'The estate hall is no longer on the continent');
const estate=createSteamhallWorld();
const hall=estate.objects.find(o=>o.id==='steamhall-hall');
assert(hall?.house,'Steamhall uses the shared physical house');
checkHouse(estate,hall.house,hall.id);
for(const home of homes)checkHouse(world,home.house,home.id);
assert(world.continentRuntime.findObject('echoryn-orchard-farmhouse')?.house===undefined);
assert(world.continentRuntime.findObject('continent-northern-ridge-survey-house').ruined);
world.bellwadeGate=BELLWADE_GATE;
assert(!isActorPositionPassable(world,BELLWADE_GATE.x+10,BELLWADE_GATE.y+20,12),'doors do not change the crossing gate');

const hub=createCapitalHubWorld();
assert.equal(hub.buildings.length,8);
checkHouse(hub,hub.buildings.find(b=>b.id==='home'),'Corin’s Workshop');

const orvane=createSaintOrvane();
const wards=orvane.objects.filter(o=>o.house);
assert.equal(wards.length,8);
for(const o of wards)checkHouse(orvane,o.house,o.id);

const zarynth=createDungeonWorld({dungeonId:ZARYNTH_CAPITAL});
const capitalHouse=zarynth.objects.find(o=>o.house);
assert(capitalHouse,'Zarynth City surface residence');
checkHouse(zarynth,capitalHouse.house,capitalHouse.id);

const campaignGame={world,player,log:()=>{}};
updateAct1Campaign(campaignGame);
for(const id of ['greyhavenHomeA','greyhavenHomeB'])assert(!world.continentRuntime.findObject(id)?.house);
player.story.flags.order={restored:true};
updateAct1Campaign(campaignGame,.3);
for(const id of ['greyhavenHomeA','greyhavenHomeB']){
 const o=world.continentRuntime.findObject(id);
 assert(o.house,id+' after restoration');
 checkHouse(world,o.house,id);
}
console.log('PASS 26 doors across the continent, including Steamhall, Orrakai, Saint Orvane, Zarynth City and restored Greyhaven. Bellwade barrier remains solid.');
