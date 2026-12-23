import assert from 'node:assert/strict';
import {updateAct1Campaign} from '../src/act1CampaignRuntime.js';
import {createCapitalHubWorld} from '../src/hubSystem.js';
import {TILE} from '../src/data.js';
import {ensureOrrakaiStoryNpcPositions} from '../src/orrakaiLayout.js';
import {prepareContacts} from '../src/worldContacts.js';
import {isActorPositionPassable,hasLineOfSight,moveActorWithCollision} from '../src/world.js';
import {createPlayer} from '../src/player.js';
import {createSaveState,applySaveToGame} from '../src/gameSave.js';
import {nearestObject} from '../src/gameInteraction.js';
function reachable(w,start){const queue=[start],seen=new Set([start.join(',')]);for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy]of [[0,1],[0,-1],[1,0],[-1,0]]){const a=x+dx,b=y+dy,key=a+','+b;if(seen.has(key)||!isActorPositionPassable(w,(a+.5)*TILE,(b+.5)*TILE,12))continue;seen.add(key);queue.push([a,b]);}}return seen;}
for(const skipPublishedOverride of [false,true]){
 const w=createCapitalHubWorld({skipPublishedOverride}),mael=w.objects.find(o=>o.id==='warden'),cardinal=w.objects.find(o=>o.id==='lightwardenCaelenObject');
 updateAct1Campaign({player:createPlayer('Campaign placement'),world:w,log(){}});
 const visited=reachable(w,[49,43]);
 for(const npc of [mael,cardinal]){
  const tile=[Math.floor(npc.x/TILE),Math.floor(npc.y/TILE)];assert(visited.has(tile.join(',')),npc.name+' reachable with player radius');
  const nearby=w.objects.filter(o=>o!==npc&&o.kind==='npc'&&Math.hypot(o.x-npc.x,o.y-npc.y)<3*TILE);assert.equal(nearby.length,0,npc.name+' has clear space from other NPCs');
  assert(npc.forceLabel&&npc.stationary&&!npc.ambientWander);
  assert.equal(nearestObject({player:{x:npc.x+16,y:npc.y,r:12},world:w}).id,npc.id,'NPC is the nearest interactable from the approach');
 }
 const gate=w.objects.find(o=>o.id==='orrakaiSouthGate');
 assert(hasLineOfSight(w,w.spawn.x,w.spawn.y,mael.x,mael.y),'Mael visible from gate arrival');
 assert(Math.hypot(mael.x-w.spawn.x,mael.y-w.spawn.y)<4*TILE);
 assert(mael.x-gate.x>=2*TILE&&mael.y<gate.y-6*TILE,'Mael stands east of the road, clear of the arch');
 // The tile flood fill alone misses the rotated wagon, props and NPCs.
 // Walk both edges of the enlarged pavement with live contacts enabled.
 for(const row of [42.5,43.5]){
  const p={x:55.5*TILE,y:40.5*TILE,hp:100,radius:12};
  prepareContacts({world:w,player:p,input:{shoulderView:true}});
  const walk=(x,y)=>{
   moveActorWithCollision(p,w,x*TILE-p.x,y*TILE-p.y,p.radius);
   assert(Math.hypot(p.x-x*TILE,p.y-y*TILE)<1,'Blocked walk to '+[x,y]+' via row '+row);
  };
  walk(49.5,40.5);walk(49.5,row);walk(42.5,row);
  walk(42.5,40.5);walk(36.5,40.5);walk(36.5,37.5);
  walk(37.5,37.5);
  assert.equal(nearestObject({player:p,world:w}).id,'warden');
  walk(36.5,37.5);walk(36.5,44.5);
 }
 assert.equal(cardinal.npcId,'lightwardenCaelen');assert.equal(cardinal.dialogueId,'lightwardenCaelenMilestone');assert.equal(mael.npcId,'wardenMael');
 const sanctuary=w.buildings.find(b=>b.id==='shrine');assert.equal(Math.floor(cardinal.y/TILE),sanctuary.y+sanctuary.h);assert(cardinal.x>sanctuary.x*TILE&&cardinal.x<(sanctuary.x+sanctuary.w)*TILE);
 const old={...mael};mael.x=1;mael.y=1;mael.ambientWander=true;ensureOrrakaiStoryNpcPositions(w);assert.equal(mael.x,old.x);assert.equal(mael.y,old.y);const count=w.objects.length;ensureOrrakaiStoryNpcPositions(w);assert.equal(w.objects.length,count);
}
const world=createCapitalHubWorld(),player=createPlayer('Placement save check');Object.assign(player,world.spawn);const state=createSaveState({world,player});const game={player:createPlayer(),world:createCapitalHubWorld(),camera:{x:0,y:0},logLines:[]};applySaveToGame(game,state);const savedMael=game.world.objects.find(o=>o.id==='warden');assert.equal(savedMael.x,38.5*TILE);assert.equal(savedMael.y,37.5*TILE);assert.equal(game.world.objects.find(o=>o.id==='lightwardenCaelenObject').y,17.5*TILE);
console.log('PASS authored/published town placements, radius-aware routes, apothecary pavement, gate sightline, Covenant frontage, NPC separation, interaction targeting, stable identities, idempotence and saved-game reload');
