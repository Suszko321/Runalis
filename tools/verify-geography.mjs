import assert from 'node:assert/strict';
import {createWorld,isActorPositionPassable,moveActorWithCollision} from '../src/world.js';
import {createPlayer} from '../src/player.js';
import {createSaveState,applySaveToGame} from '../src/gameSave.js';
import {CONTINENT_ROADS,CONTINENT_SPAWNS} from '../src/continentDefinition.js';
import {SERAPH_DOMAINS} from '../src/act2CampaignData.js';
import {riftAxis,riftRadius,fordRows,valleyRiver} from '../src/easternTerrain.js';
import {setStoryFlag} from '../src/storyProgress.js';

const p=createPlayer('Geography'),w=createWorld();
setStoryFlag(p,'story.malakarDefeated');
const game={world:w,player:p,canvas:{width:960,height:600},camera:{x:0,y:0},log(){},save(){},shake(){}};
Object.assign(p,w.spawn);w.continentRuntime.refresh(game);
for(const y of Array.from({length:w.height},(_,i)=>i)){
 const middle=Math.floor(riftAxis(y+.5));
 for(let x=middle-9;x<=middle+9;x++){
  assert(w.tiles[y][x].rift&&!w.tiles[y][x].passable);
  assert(!isActorPositionPassable(w,x*32+16,y*32+16,12));
 }
}
for(const y of [3,200,430,700,765]){
 const x=Math.floor(riftAxis(y)-riftRadius(y))-4;
 const a={x:x*32,y:y*32};
 assert(isActorPositionPassable(w,a.x,a.y,12));
 moveActorWithCollision(a,w,60*32,0,12);
 assert(a.x/32<riftAxis(y)-8);
}
for(const stone of w.navStones)assert(stone.x/32<2880,stone.id);
for(const [x] of Object.values(CONTINENT_SPAWNS))assert(x<2880);
console.log('PASS 960 sealed rows, large displacement, all Nav Stones and spawns west');
for(const id of ['continental-pilgrim-road','blackfen-crossing','imperial-highway','zarynth-outskirts',...Object.keys(SERAPH_DOMAINS).map(k=>'act2-road-'+k)]){
 const points=CONTINENT_ROADS.find(r=>r.id===id).points.map(([x,y])=>[Math.floor(x)+.5,Math.floor(y)+.5]);
 for(const route of [points,points.slice().reverse()]){
  const a={x:route[0][0]*32,y:route[0][1]*32};
  for(const [x,y] of route.slice(1)){
   const dx=x*32-a.x,dy=y*32-a.y,steps=Math.ceil(Math.hypot(dx,dy)/10);
   for(let i=0;i<steps;i++){
    if(i%32===0)w.continentRuntime.activate([a],p);
    moveActorWithCollision(a,w,dx/steps,dy/steps,12);
   }
   assert(Math.hypot(a.x-x*32,a.y-y*32)<1,id+' '+[x,y,a.x/32,a.y/32]);
  }
 }
 console.log('PASS bidirectional',id);
}
const {placeAtNavStone}=await import('../src/navStoneNetwork.js');
p.worldMemory.stones={};
for(const stone of w.navStones){
 Object.assign(p,{x:stone.x,y:stone.y});
 w.continentRuntime.refresh(game);
 for(const [dx,dy] of [[0,0],[-32,0],[32,0],[0,32],[32,32]]){
  assert(isActorPositionPassable(w,p.x+dx,p.y+dy,12),stone.id);
 }
 p.worldMemory.stones[stone.id]={name:stone.name};
}
Object.assign(p,{x:2900*32,y:430*32});
assert(placeAtNavStone(game,p));
assert(p.x/32<2880&&isActorPositionPassable(w,p.x,p.y,12));
for(const y of [0,430,959]){
 Object.assign(p,{x:riftAxis(y)*32,y:y*32});
 w.continentRuntime.refresh(game);
 assert(p.x/32<riftAxis(p.y/32)-riftRadius(p.y/32));
 assert(isActorPositionPassable(w,p.x,p.y,12));
}
console.log('PASS cleared-party landing offsets, respawn and invalid rift returns',w.navStones.length);
for(const [x,y] of [[1000,342],[705,492],[2730,430],[995,195]]){
 Object.assign(p,{x:x*32+16,y:y*32+16});w.continentRuntime.refresh(game);
 const saved=JSON.parse(JSON.stringify(createSaveState(game)));
 const restored={...game,player:createPlayer('Load')};
 assert(applySaveToGame(restored,saved));
 const a=restored.player;
 assert(isActorPositionPassable(restored.world,a.x,a.y,12));
 assert(Math.hypot(a.x-p.x,a.y-p.y)<36*32);
 console.log('PASS reload',x,y,'to',a.x/32,a.y/32);
}
// Enumerate actual streamed terrain once, then flood only walkable cells.
const size=w.width*w.height,open=new Uint8Array(size),queue=new Int32Array(size);
let total=0;
for(let y=0;y<w.height;y++){
 const row=w.tiles[y];
 for(let x=Math.ceil(riftAxis(y+.5));x<w.width;x++){
  if(row[x].passable===true){open[y*w.width+x]=1;total++;}
 }
}
let head=0,tail=0;
function visit(i){if(open[i]===1){open[i]=2;queue[tail++]=i;}}
visit(400*w.width+3100);
while(head<tail){
 const i=queue[head++];
 visit(i-1);visit(i+1);visit(i-w.width);visit(i+w.width);
}
assert(tail>total*.99);
assert(tail>1_250_000);
for(const y of fordRows)assert.equal(open[y*w.width+Math.floor(valleyRiver(y))],2);
console.log('PASS connected east-bank terrain',tail,'of',total,'open cells');



