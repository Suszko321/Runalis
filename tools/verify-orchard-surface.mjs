import assert from 'node:assert/strict';
import {createPlayer} from '../src/player.js';
import {createWorld,isActorPositionPassable,isCameraPassable,moveActorWithCollision} from '../src/world.js';
import {clearStep,prepareContacts} from '../src/worldContacts.js';
import {installCampaignWorld} from '../src/act1CampaignRuntime.js';
import {applyPoiWorldState,recordPoiClue,resolvePoi} from '../src/poiStateSystem.js';
import {isQuestObjectVisible} from '../src/questInteractables.js';
import {objectInInteractionRange} from '../src/interactionRange.js';
import {TILE} from '../src/data.js';

const w=createWorld(),rt=w.continentRuntime,p=createPlayer('Orchard survey');
const at=(x,y)=>({x:(x+.5)*TILE,y:(y+.5)*TILE});
const nav=rt.findObject('nav-hearthmereFrontier-ashenOrchard');
const active=id=>w.objects.find(o=>o.id===id&&!o.depleted);
const outcome=()=>w.objects.filter(o=>o.id?.startsWith('orchardAfter')&&!o.depleted);
installCampaignWorld(w);
p.quests.active.act1HearthmereAshes={currentStageId:'theWoundSpreads',
 objectives:[{type:'investigatePoi',poiId:'ashenOrchard',required:3}]};

// Arrive with no progress change between the two residency updates.
function travel(actor,to){
 Object.assign(actor,{x:to.x,y:to.y});
 rt.activate([actor],actor,true);
 applyPoiWorldState(actor,w);
}
travel(p,w.spawn);
assert(!w.objects.includes(nav));
travel(p,nav);
assert(w.objects.includes(nav)&&!active('orchardSluiceShortcut'));
assert.equal(outcome().length,0);
assert.equal(applyPoiWorldState(p,w),false,'a stationary scene should stay cached');
recordPoiClue(p,'ashenOrchard','ancientSluice');
applyPoiWorldState(p,w);
assert(active('orchardSluiceShortcut'));
console.log('PASS streamed arrival and sluice reveal');

const local=o=>o.x>=85*TILE&&o.x<130*TILE&&o.y>=76*TILE&&o.y<112*TILE;
const sites=w.objects.filter(o=>local(o)&&!o.depleted&&!o.decorative&&o.interactable!==false);
const npcs=sites.filter(o=>o.npcId);
const clues=sites.filter(o=>o.kind==='poiInvestigation');
assert.equal(npcs.length,9);
assert.equal(clues.length,12);
assert.equal(sites.length,36);
for(const o of clues)assert(isQuestObjectVisible(o,p)&&o.orchardArt===o.id,o.id);
for(const a of sites)for(const b of sites){
 if(a===b)continue;
 const clearance=2*TILE+TILE*((a.wanderRadiusTiles||0)+(b.wanderRadiusTiles||0));
 assert(Math.hypot(a.x-b.x,a.y-b.y)>=clearance,`${a.id} crowds ${b.id}`);
}
for(const o of [...npcs,...w.enemies.filter(local)]){
 assert(isActorPositionPassable(w,o.x,o.y,o.radius||12),o.id+' has no footing');
}
for(const id of ['echoryn-orchard-farmhouse','echoryn-orchard-shed','echoryn-irrigation-head']){
 assert(!rt.findObject(id),'duplicate construction '+id);
}
assert(!isActorPositionPassable(w,at(112,99).x,at(112,99).y,12));
assert(isCameraPassable(w,at(112,99).x,at(112,99).y));
console.log('PASS Orchard workstations and terrace');

// Traverse the actual terrain and local fixture grid at half-tile intervals.
// Both camera modes must reach all approaches using the shorter classic reach.
for(const shoulderView of [false,true]){
 Object.assign(p,at(105,93));
 prepareContacts({world:w,player:p,orbit:{},input:{shoulderView}},isQuestObjectVisible);
 const visited=new Set(),queue=[at(89,93)];
 for(let k=0;k<queue.length;k++){
  const a=queue[k];
  Object.assign(p,a);
  for(const [dx,dy] of [[16,0],[-16,0],[0,16],[0,-16]]){
   const x=p.x+dx,y=p.y+dy,key=x+65536*y;
   if(visited.has(key)||!local({x,y})||!isActorPositionPassable(w,x,y,12)||
      !clearStep(w,p,x,y,isActorPositionPassable))continue;
   queue.push({x,y});visited.add(key);
  }
 }
 for(const o of sites){
  const approaches=queue.filter(a=>objectInInteractionRange(a,o));
  assert(approaches.length>=4,'cramped or inaccessible '+o.id);
 }
 function walk(points){
  Object.assign(p,at(...points[0]));
  for(const pair of points.slice(1)){
   const t=at(...pair);
   moveActorWithCollision(p,w,t.x-p.x,t.y-p.y,12);
   assert(Math.hypot(p.x-t.x,p.y-t.y)<1,'obstruction on approach to '+pair);
  }
 }
 walk([[89,93],[105,93],[110,93],[110,90]]);
 walk([[110,90],[110,93],[126,93]]);
 walk([[105,93],[105,107],[113,107],[119,103],[119,99]]);
 walk([[98,93],[98,88],[94,87],[94,85]]);
 console.log('PASS',shoulderView?'perspective':'classic',sites.length,'approaches and four walks');
}

const markers=w.objects.filter(o=>o.id?.startsWith('orchardAfter'));
assert.equal(markers.length,7);
for(const marker of markers){
 const player=createPlayer(marker.id);
 resolvePoi(player,'ashenOrchard',marker.poiStateCondition.resolutionAny[0]);
 travel(player,w.spawn);
 travel(player,nav);
 assert.deepEqual(outcome().map(o=>o.id),[marker.id]);
 assert(Math.hypot(marker.x-active('ashenOrchardCellarEntrance').x,marker.y-active('ashenOrchardCellarEntrance').y)>90);
}
console.log('PASS independent return visits for all seven resolutions');
