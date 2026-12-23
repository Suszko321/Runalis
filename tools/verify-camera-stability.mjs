import assert from 'node:assert/strict';
import {createOrbit,cameraFrame,steerOrbit,toggleView,turnOrbit,cameraClearance} from '../src/orbitCamera.js';
import {isPassable,isActorPositionPassable,hasCastPath} from '../src/world.js';
import {createContinentalRuntime} from '../src/continentStreaming.js';

let time=1000;
Object.defineProperty(globalThis,'performance',{value:{now:()=>time},configurable:true});
const wall={biome:'wall',passable:false},ground={biome:'grass',passable:true};
function room(mode='sideZone'){
 const world={mode,objects:[],enemies:[],width:48,height:48,
  tiles:Array.from({length:48},()=>Array(48).fill(ground))};
 return {world,player:{x:640,y:592,hp:100,summons:[],dirX:0,dirY:-1},
  orbit:createOrbit(),input:{},keys:new Set(),canvas:{width:1280,height:720}};
}
function tick(g,hz=60){
 time+=1000/hz;
 const c=cameraFrame(g),p=g.player;
 for(const value of [c.x,c.y,c.z,c.sp,c.cp,c.f,c.cut])assert(Number.isFinite(value));
 if(!c.firstPerson)assert.equal(cameraClearance(g.world,p.x,p.y,c.x-p.x,c.y-p.y),1,'eye crossed wall');
 return [c.x,c.y,c.z,Math.asin(c.sp)*180/Math.PI,c.f,g.orbit.range];
}
const span=a=>Math.max(...a)-Math.min(...a);
const delta=a=>Math.max(...a.slice(1).map((x,i)=>Math.abs(x-a[i])));
const column=(arr,key)=>arr.map(row=>row[key]);
const round=x=>Math.round(x*100)/100;
// Passing a trunk must produce the same shot as the identical open path.
// Include both tree indexes and a real wall beyond the trees.
function forestRoute(hz,source,wallBehind=false){
 const g=room('overworld'),w=g.world,p=g.player,frames=[];
 const trees=[{x:665,y:680,size:1.3},{x:694,y:619,size:1},{x:786,y:630,size:1.1}];
 if(source==='echoryn')w.echorynTreeBuckets=new Map([['1,1',trees]]);
 if(source==='continent'){
  const objects=trees.map((tree,i)=>({...tree,id:'tree-'+i,decorative:true,
   propType:i===1?'continentWillow':'continentPine',artWidth:tree.size*100}));
  w.continentRuntime=createContinentalRuntime(w,{objects,enemies:[]});
 }
 if(source)for(const t of trees){
  assert(!isPassable(w,t.x,t.y)&&!isActorPositionPassable(w,t.x,t.y),'walked through a trunk');
  assert(!hasCastPath(w,t.x-30,t.y,t.x+30,t.y),'cast through a trunk');
 }
 if(wallBehind)w.tiles[22]=Array(48).fill(wall);
 for(let i=0;i<=hz*5;i++){
  const t=i/hz;
  p.y=wallBehind?560:Math.max(560,790-115*t);
  p.x=640+Math.max(0,Math.min(2,t-2))*120;
  g.orbit.yaw=Math.max(0,t-4)*Math.PI*2;
  assert(isActorPositionPassable(w,p.x,p.y),'blocked test route');
  frames.push(tick(g,hz));
 }
 return frames;
}
for(const hz of [30,60,120])for(const wallBehind of [false,true]){
 const open=forestRoute(hz,null,wallBehind);
 if(wallBehind)assert(open[0][5]<170,'wall behind tree missed');
 for(const source of ['echoryn','continent']){
  const path=forestRoute(hz,source,wallBehind);
  const error=i=>Math.max(...path.map((frame,j)=>Math.abs(frame[i]-open[j][i])));
  console.log({hz,source,wallBehind,rangeError:round(error(5)),pitchError:round(error(3)),sideError:round(error(0))});
  assert(path.every((frame,j)=>frame.every((n,i)=>Math.abs(n-open[j][i])<1e-6)),'tree changed the camera');
 }
}

// A forest edge is impassable underfoot even between its trunks.
const edge=room('overworld'),cell={...ground,passable:false,forestWall:'grove'};
edge.world.tiles[20][20]=cell;
assert(!isPassable(edge.world,656,656));
assert(!hasCastPath(edge.world,656,600,656,706));
assert.equal(tick(edge)[5],180,'dense forest edge caught the camera');
for(const obstacle of [{authoredBlocker:true},{structureId:'gate'},{biome:'cliff'},{biome:'wall'}]){
 edge.world.tiles[20][20]={...cell,...obstacle};
 assert(cameraClearance(edge.world,656,592,0,180)<.3,'grove bypassed a solid obstacle');
}

const metrics=[];
for(const hz of [30,60,120]){
 const g=room(),p=g.player;
 const still=[tick(g,hz)];
 for(let i=0;i<hz*3;i++){
  const phase=i/hz;
  const body={x:p.x+13,y:p.y+95,hp:50,radius:20};
  g.world.enemies=phase<.5?[body]:[];
  p.summons=phase>1&&phase<1.6?[body]:[];
  p.combatState={hitStopTimer:phase>2.4?.04:0,heavyChargeActive:phase>1.9&&phase<2.3,attackMove:{comboType:'heavy'}};
  still.push(tick(g,hz));
 }
 const lane=room(),along=[];
 for(const row of lane.world.tiles)row[24]=wall;
 for(let i=0;i<hz*2;i++){
  lane.player.x=744+4*Math.sin(i/hz*Math.PI*5);
  lane.player.y-=115/hz;
  along.push(tick(lane,hz));
 }
 const gap=room(),peek=[];
 gap.world.tiles[21][20]=wall;
 const blocked=tick(gap,hz);
 for(let i=1;i<=hz;i++){
  gap.world.tiles[21][20]=Math.floor(i*12/hz)%2?wall:ground;
  peek.push(tick(gap,hz));
 }
 gap.world.tiles[21][20]=ground;
 const unwind=Array.from({length:2*hz},()=>tick(gap,hz));
 const corner=room(),cross=[];
 for(let x=24;x<48;x++)corner.world.tiles[21][x]=wall;
 for(let i=0;i<hz*2;i++){
  corner.player.x+=130/hz;
  cross.push(tick(corner,hz));
 }
 const hills=room('overworld'),terrain=[];
 for(let y=0;y<48;y++)for(let x=0;x<48;x++)hills.world.tiles[y][x]={...ground,elevation:y%4<2?1:0};
 for(let i=0;i<hz*2;i++){
  hills.player.y-=180/hz;
  terrain.push(tick(hills,hz));
 }
 assert(span(column(cross,4))<1e-5&&span(column(peek,4))<1e-5,'wall changed the lens');
 const r={hz,stationaryPitch:span(column(still,3)),stationaryHeight:span(column(still,2)),
  laneZoom:span(column(along,5)),peek:Math.max(...column(peek,5))-blocked[5],
  cornerJump:delta(column(cross,5)),cornerPitch:delta(column(cross,3)),
  hillStep:delta(column(terrain,2)),restored:unwind.at(-1)[5]};
 metrics.push(r);
 console.log(Object.fromEntries(Object.entries(r).map(([key,n])=>[key,round(n)])));
 for(let i=1;i<unwind.length;i++)assert(unwind[i][5]>=unwind[i-1][5]-.001,'wall rebound');
}
for(const r of metrics){
 assert(r.stationaryPitch<1e-5&&r.stationaryHeight<1e-5,'actor- or attack-driven motion');
 assert(r.laneZoom<1,'side wall changes zoom');
 assert(r.peek<19,'camera pumps through short gaps');
 assert(r.cornerJump<880/r.hz&&r.cornerPitch<190/r.hz,'corner jumps');
 assert(r.hillStep<92/r.hz,'abrupt terrain step');
 assert(r.restored>179.99&&r.restored<=180);
}
// User pitch and zoom must survive tight walls, including the nearest
// normal player position and the maximum permitted camera distance.
for(const zoom of [115,180,255])for(const pitch of [-.055,.239,.59]){
 const g=room('dungeon');
 g.player.x=480;g.player.y=722;
 g.orbit.zoom=zoom;g.orbit.pitch=pitch;
 g.world.tiles[23]=Array(48).fill(wall);
 tick(g);g.orbit.yaw=0;
 const close=tick(g),lens=close[4];
 assert(close[1]<729&&close[2]<122);
 for(let i=0;i<150;i++){
  g.player.y-=2;
  const frame=tick(g);
  assert.equal(frame[4],lens);
 }
 for(let i=0;i<140;i++)tick(g);
 assert.equal(g.orbit.pitch,pitch);assert.equal(g.orbit.zoom,zoom);
 assert(Math.abs(g.orbit.range-zoom)<.01);
}
const g=room(),p=g.player,v=g.orbit;
tick(g);v.zoom=115;
const zoom=Array.from({length:90},()=>tick(g));
assert(zoom[0][5]>150&&Math.abs(zoom.at(-1)[5]-115)<.01,'manual zoom should ease both ways');
v.zoom=255;
const outward=Array.from({length:90},()=>tick(g));
assert(outward[0][5]<130&&outward.at(-1)[5]>254.99,'abrupt zoom out');
assert(span(column(outward,3))<1e-5,'zooming tilted the view');
turnOrbit(v,.5,.08);const manual=cameraFrame(g);
assert(Math.abs(manual.yaw-.5)<1e-6&&Math.abs(manual.sp-Math.sin(v.pitch))<1e-6);
const target={x:p.x,y:p.y+55,hp:300};g.world.enemies=[target];v.lock=target;
steerOrbit(g,null,1/60,0,0);
assert(Math.abs(v.yaw-.5)<.1,'lock whip');
assert.equal(g.input.mouseWorldY,target.y);
p.x+=300;tick(g);assert.equal(v.focus.x,p.x);
toggleView(g,'f7');const eye=cameraFrame(g);assert(eye.firstPerson&&eye.x===p.x&&eye.y===p.y);
toggleView(g,'f7');tick(g);assert.equal(v.range,v.zoom);
console.log('PASS shoulder stability, wall clearance, zoom, manual aim, lock, teleport, F7 return');
