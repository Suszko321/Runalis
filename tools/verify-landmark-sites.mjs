import assert from 'node:assert/strict';
import {createContinentalWorld} from '../src/continentWorld.js';
import {createPlayer} from '../src/player.js';
import {landmarkRects} from '../src/landmarkArt.js';
import {ACT1_WORLD_MAP} from '../src/worldMapData.js';
import {isActorPositionPassable} from '../src/world.js';
import {CONTINENT_ROADS} from '../src/continentDefinition.js';
import {routeDistance} from '../src/echorynGeography.js';
import {fortGates,boomCeiling} from '../src/surfaceElevation.js';
import {fortressCell} from '../src/overworldForts.js';
import {TILE} from '../src/data.js';

const player=createPlayer('Survey');
player.story.flags.malakarDefeated=true;
const world=createContinentalWorld({skipPublishedOverride:true,player});
const {allObjects:objects,landmarks,activate}=world.continentRuntime;
const {sites,covered,blocksAt,replaced}=landmarks;
const portals=objects.filter(o=>['sideZoneEntrance','dungeonEntrance'].includes(o.kind));
const markers=objects.filter(o=>o.kind==='poiMarker');
const models=[...sites,...landmarks.compounds];
for(const o of [...portals,...markers]){
 assert(covered.has(o.id),'Missing structure at '+o.id);
 const fort=['castleVeyrOverworldEntrance','veyreign-black-ascent','emberVeilLairEntrance','lastDawnKeepApproach'].includes(o.id);
 const prefix=o.id.startsWith('continent-')&&o.id.endsWith('-marker')&&o.id.slice(0,-6);
 assert(fort||models.some(s=>s.id===o.id||prefix&&s.id.startsWith(prefix)),'Missing physical model at '+o.id);
 if(fort&&portals.includes(o))assert(fortressCell(Math.floor(o.x/TILE),Math.floor(o.y/TILE)),o.id);
}
for(const [anchor,u,v,width,h,z] of fortGates){
 const x=(anchor[0]+u)*32,y=(anchor[1]+v)*32;
 for(const offset of [0,width/2-12])for(const dir of [-1,1]){
  const eye=boomCeiling(x+offset,y+dir*150,z+52,0,-dir*150);
  assert(eye<z+h-(offset?30:0)&&eye>z+52,'Camera clearance at '+[x,y]);
 }
}
for(const lot of world.continentStructures.filter(h=>h.gaps)){
 assert(landmarks.compounds.some(s=>s.structure===lot),'Unmodelled building '+lot.id);
}
for(const o of objects.filter(o=>replaced.has(o.id)&&!portals.includes(o))){
 assert(o.decorative&&!o.interactable&&!o.blocksMovement&&!o.house,'Hidden interaction '+o.id);
}
for(const o of objects.filter(o=>o.id==='land-saltwell-mill-0'||o.id==='land-rootbound-chapel-1')){
 assert(replaced.has(o.id),'Scenery overlaps the new building at '+o.id);
}
for(const location of world.authoredLocations){
 // Eastwatch is the moving border gate rendered by eastwatchArt.
 if(location.id==='eastwatch-gate')continue;
 assert(covered.has(location.id)||markers.some(o=>Math.hypot(o.x-location.x,o.y-location.y)<TILE*2),location.id);
}
const compounds=new Set(['orrakai','orrakaiWardenOutpost','orrakaiMarket','orrakaiTrainers',
 'weatheredShrine','steamhall','brokenChapel','hunterCamp','sealworks','malakarChamber']);
for(const m of ACT1_WORLD_MAP.markers)assert(compounds.has(m.id)||covered.has(m.id)||
 objects.some(o=>covered.has(o.id)&&Math.hypot(m.x-o.x/TILE,m.y-o.y/TILE)<9),m.id);
for(const s of sites){
 assert(landmarkRects[s.type],s.id);
 assert(s.wings.length>0,'No physical walls at '+s.id);
 for(const wing of s.wings){
  assert(blocksAt(wing.cx,wing.cy),s.id);
  for(const route of CONTINENT_ROADS){
   const distance=TILE*routeDistance(wing.cx/TILE-.5,wing.cy/TILE-.5,route);
   assert(distance>Math.hypot(wing.rx,wing.ry)+12,s.id+' obstructs '+route.id);
  }
 }
 for(const other of sites){
  if(other===s)continue;
  const ax=Math.abs(other.x-s.x),ay=Math.abs(other.y-s.y);
  assert(ax>(other.width+s.width)*.48||ay>Math.max(s.width,other.width)*.91,s.id+' overlaps '+other.id);
 }
 if(!s.entrance&&!s.shrine)for(const dx of [-2,0,2]){
  const t=world.tiles[Math.floor(s.y/TILE)][Math.floor(s.x/TILE)+dx];
  assert(t.passable!==false&&!t.bridge&&!['cliff','water','wall'].includes(t.biome),'Bad foundation '+s.id);
 }
}
for(const p of portals){
 if(!replaced.has(p.id)){
  assert(p.structurePresentation==='surfaceRoom'||p.bellwadeArt==='entranceMat',p.id);
  continue;
 }
 activate([p],player,true);
 const s=sites.find(x=>x.id===p.id);
 assert(s.entrance&&s.x===p.x&&Math.abs(s.y-p.y)<TILE/2,p.id);
 for(let dy=-12;dy<=48;dy+=4)for(const dx of [-13,0,13])assert(!blocksAt(p.x+dx,p.y+dy),p.id);
 if(p.surfaceReturn)assert(!blocksAt(p.surfaceReturn.x,p.surfaceReturn.y),p.id);
 assert([0,16,32,48].some(d=>isActorPositionPassable(world,p.x,p.y+d,12)),p.id+' inaccessible');
}
console.log('PASS',portals.length,'portals,',markers.length,'discoveries,',world.authoredLocations.length,
 'locations,',sites.length,'structures,',landmarks.compounds.length,'compound models,',sites.flatMap(s=>s.wings).length,'wall sections');
