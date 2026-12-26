import assert from 'node:assert/strict';
import {createContinentalWorld} from '../src/continentWorld.js';
import {createPlayer} from '../src/player.js';
import {cameraFrame,createOrbit,turnOrbit} from '../src/orbitCamera.js';
import {horizonPatch,horizonReach,nearRadius} from '../src/continentalHorizon.js';
import {terrainVertex,floorHeight} from '../src/surfaceElevation.js';
import {overlooks,overlookTrails} from '../src/overlookData.js';
import {isActorPositionPassable} from '../src/world.js';
import {CONTINENT_ROADS} from '../src/continentDefinition.js';
import {routeDistance} from '../src/echorynGeography.js';

const player=createPlayer('Surveyor');
player.completedBossFirstKills={malakar:true};
const world=createContinentalWorld({skipPublishedOverride:true,player});
const rt=world.continentRuntime;
const game={player,world,orbit:createOrbit(),input:{},keys:new Set()};
Object.assign(player,{x:35*32,y:42*32,hp:100});
for(const [width,height] of [[1280,720],[400,760]]){
 game.canvas={width,height};
 for(const eye of [false,true]){
  game.orbit=createOrbit();game.orbit.firstPerson=eye;game.orbit.yaw=1.42;
  const c=cameraFrame(game);
  const fov=360/Math.PI*Math.atan(width/(2*c.f));
  assert(fov>(width>height?eye?105:96:eye?79:76));
  assert.equal(c.reach,horizonReach);
  const tor=c.project(68.5*32,37.5*32,385);
  assert(tor.x>0&&tor.x<width&&tor.y>0&&tor.y<height,'Wayfire Tor not in view');
  assert(Math.abs(c.project(c.x+4000*c.sin,c.y-4000*c.cos,c.z).y-height*.5)<height*.16);
  game.orbit.yaw=0; // Aim downhill with rising ground behind the shoulder.
  turnOrbit(game.orbit,0,-1);
  assert(cameraFrame(game).sp<-.14,'cannot look up to the skyline');
 }
}
console.log('PASS wider landscape and portrait lenses, level travel framing and upward orbit');

assert.equal(overlooks.length,8);
for(const [i,s] of overlooks.entries()){
 const id='continent-'+s.id;
 const marker=rt.findObject(id+'-marker'),cache=rt.findObject('discovery-'+s.id+'-cache');
 const structure=rt.landmarks.sites.find(o=>o.id===marker.id);
 assert.equal(structure.crown,s.crown);
 assert.equal(world.authoredLocations.find(l=>l.id===id).name,s.name);
 assert(cache&&cache.rewards.length&&rt.findObject(cache.discoveryClueId));
 for(let y=-4;y<=2;y++)for(let x=-3;x<=3;x++){
  assert.equal(floorHeight(world,structure.x+x*32,structure.y+y*32),s.rise,s.name+' foundation');
 }
 const trail=overlookTrails[i];
 assert(CONTINENT_ROADS.some(r=>!overlookTrails.includes(r)&&routeDistance(...trail.points[0],r)<r.width/2+1),s.name+' junction');
 let prev=null;
 for(let k=1;k<trail.points.length;k++){
  const [a,b]=trail.points[k-1],[c,d]=trail.points[k];
  const n=Math.ceil(Math.hypot(c-a,d-b)*4);
  for(let j=0;j<=n;j++){
   const x=(a+.5+(c-a)*j/n)*32,y=(b+.5+(d-b)*j/n)*32;
   Object.assign(player,{x,y});rt.activate([player],player);
   assert(isActorPositionPassable(world,x,y,12),s.name+' blocked trail at '+[x,y]);
   const level=floorHeight(world,x,y);
   if(prev!=null)assert(Math.abs(level-prev)<6,s.name+' abrupt change of grade');
   prev=level;
  }
 }
 assert.equal(player.x,marker.x);assert.equal(player.y,marker.y);
 assert(Math.hypot(cache.x-player.x,cache.y-player.y)<50,s.name+' cache outside court');
 assert(world.objects.includes(cache)&&isActorPositionPassable(world,cache.x,cache.y,12));
}
console.log('PASS connected trails, grades, level courts, structures, markers and clues at eight overlooks');

Object.assign(player,{x:706.5*32,y:82.5*32});rt.activate([player],player,true);
const initial=rt.stats(),pineView=rt.horizonWoods(704,80);
assert.deepEqual(rt.stats(),initial,'horizon affected world residency');
assert(pineView.size<=121);
const pineMap=new Map([...pineView.values()].flat().map(t=>[t.id,t]));
const locals=world.objects.filter(o=>o.propType==='continentPine'&&o.id.startsWith('terrain-detail-'));
assert(locals.length>0);
for(const tree of locals)assert.deepEqual(pineMap.get(tree.id),tree);
console.log('PASS distant trees match '+locals.length+' resident pines without affecting chunk counts');

// Compare every shared vertex. The far mesh uses a different resolution,
// but must match the full-detail field along the whole inside boundary.
const x=568,y=112;
const before=rt.stats(),faces=horizonPatch(world,x,y),after=rt.stats();
for(const key of ['generatedChunks','registeredEntities','activeEntityChunks','residentChunks']){
 assert.equal(after[key],before[key],key);
}
assert(faces.length<4000&&faces.length>2000);
const seam=new Set();
for(const f of faces)for(const [a,b,h] of [f.a,f.b,f.c,f.d]){
 const i=a/32,j=b/32,r=Math.max(Math.abs(i-x),Math.abs(j-y));
 assert(r>=nearRadius&&Number.isFinite(h));
 if(r===nearRadius){
  assert.equal(h,terrainVertex(world,i,j));
  seam.add(i+','+j);
 }
}
assert.equal(seam.size,8*nearRadius);
console.log('PASS all '+seam.size+' seam vertices and '+faces.length+' horizon faces without paging collision or actor chunks');
