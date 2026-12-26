// Heights in world pixels. Both the collision ray and the view interpolate
// the same two triangles (NW to SE) in each simulation tile.
import {ACT1_LANDMARKS} from './overworldUtils.js';
import {overlooks} from './overlookData.js';
import {orrakaiWalkLevel} from './orrakaiLayout.js';

const castle=ACT1_LANDMARKS.castleVeyr,keep=ACT1_LANDMARKS.demonCultLair,chapel=ACT1_LANDMARKS.brokenChapel;
// The arch spring and lintel must move with the masonry. Centres are in
// local tiles, openings and heights in pixels, like the authored plans.
export const fortGates=[
 [castle,.5,-10,224,125,84],[castle,.5,-15,160,135,84],
 [keep,.5,.7,160,103,14],[keep,.5,8,96,100,14],[chapel,0,3,256,94,5]
];
const overhead=fortGates.map(([anchor,u,v,span,h,z])=>({
 x:(anchor[0]+u)*32,y:(anchor[1]+v)*32,half:span/2,level:h+z
}));
export function boomCeiling(x,y,head,dx,dy){
 let ceiling=Infinity;
 // Limit the line from the character's head to the eye, even if the
 // eye has passed the far edge. Ease down before reaching the stone.
 for(const gate of overhead){
  if(Math.abs(gate.x-x)>gate.half+Math.abs(dx)+32||Math.abs(gate.y-y)>Math.abs(dy)+150)continue;
  for(let i=1;i<=24;i++){
   const t=i/24,across=Math.abs(x+dx*t-gate.x);
   if(across>gate.half+20)continue;
   const arch=Math.max(0,Math.min(36,across-gate.half+45));
   const beyond=Math.max(0,Math.abs(y+dy*t-gate.y)-22);
   const clear=gate.level-12-arch+beyond*.85;
   ceiling=Math.min(ceiling,head+Math.max(3,clear-head)/t);
  }
 }
 return ceiling;
}

const fields=new WeakMap();
export const waterTile=t=>t&&!t.bridge&&(t.biome==='water'||t.biome==='deepWater');
const clamp=x=>Math.max(0,Math.min(1,x));
const rolling=(x,y)=>9*Math.sin(x*.098+y*.043)+7*Math.cos(y*.109-x*.036)+5*Math.sin(x*.031-y*.082);
// Broad shoulders, high saddles and the headlands behind the forts. The
// paired radii run along the contours. Keep the stone tables, fords and
// old return points on their authored levels.
const ridges=[
 [17,26,23,16,42],[85,19,35,21,135],[143,28,38,19,112],
 [205,76,24,17,-32],[284,44,24,38,166],[372,108,41,27,97],
 [412,39,32,24,173],[514,53,27,33,196],[567,34,46,22,245],
 [36,145,20,36,107],[134,211,30,22,142],[139,298,38,39,121],
 [363,207,46,31,177],[469,152,30,22,103],[508,181,29,19,121],
 [441,281,28,48,171],[503,315,34,40,112],[559,444,49,28,211],
 [673,125,28,36,128],[778,129,31,24,207],[893,109,53,32,183],
 [1075,193,52,32,110],[1204,114,40,62,181],[1386,128,40,30,165],
 [1480,316,60,38,171],[1670,174,63,46,211],[1770,363,52,31,167]
];
const bands=new Map();
for(const ridge of ridges){
 const [x,,radius]=ridge;
 for(let i=Math.floor((x-radius)/32);i<=Math.floor((x+radius)/32);i++){
  if(!bands.has(i))bands.set(i,[]);
  bands.get(i).push(ridge);
 }
}
function highlands(i,j,z,foundation){
 // The level summit includes the whole building, yard and chest. Blend
 // the approach into the existing ground, retaining its local variations.
 for(const s of overlooks){
  const dx=i-s.x-.5,dy=j-s.y+.5;
  if(Math.abs(dx)>26||Math.abs(dy)>26)continue;
  const t=clamp((Math.hypot(dx,dy)-6.5)/18);
  if(t<1)return s.rise+(z-s.rise)*t*t*(3-2*t);
 }
 if(foundation)return z;
 const nearby=bands.get(Math.floor(i/32));
 if(nearby)for(const [x,y,rx,ry,h] of nearby){
  const t=1-((i-x)/rx)**2-((j-y)/ry)**2;
  if(t>0)z+=t*t*h;
 }
 return z;
}
function field(world){
 const pads=new Map(),vertices=new Map();
 function pad(x,y,w,h,level){
  for(let j=Math.floor(y);j<=y+h;j++)for(let i=Math.floor(x);i<=x+w;i++)pads.set(j*65536+i,level);
 }
 // Place structures on a continuous foundation. Leave water and the mesa
 // to the river and castle profiles even where discovery markers overlap.
 for(const s of world.continentRuntime?.landmarks?.sites||[]){
  const x=s.x/32,y=s.y/32;
  // The Orchard is built on two farm terraces. Grade the yards together
  // below so that the road never drops a full storey at a foundation edge.
  if(s.id==='ashenOrchardCellarEntrance'||s.id==='site-orchard-garden'||s.id==='orchardSluiceShortcut')continue;
  const elevation=world.tiles[Math.floor(y)]?.[Math.floor(x)]?.elevation||0;
  pad(x-s.width/64-1,y-5,s.width/32+2,8,rolling(x,y)+elevation*21);
 }
 for(const h of world.continentStructures||[]){
  if(h.gaps)pad(h.x,h.y,h.w,h.h,rolling(h.x,h.y)+(world.tiles[h.y]?.[h.x]?.elevation||0)*21);
 }
 for(const o of world.continentRuntime?.allObjects||world.objects||[]){
  const h=o.house;
  if(h)pad(h.x,h.y,h.w,h.h,rolling(h.x,h.y)+(world.tiles[h.y]?.[h.x]?.elevation||0)*21);
 }
 const [kx,ky]=ACT1_LANDMARKS.demonCultLair,[cx,cy]=ACT1_LANDMARKS.brokenChapel;
 pad(kx-15,ky-1,32,23,14);
 pad(cx-13,cy-16,27,22,5);
 if(world.continentId==='runalis'){
  const [x,y]=ACT1_LANDMARKS.ashenOrchard;
  pad(x-24,y-15,28,24,11);
  pad(x+5,y-11,1,20,8);
  pad(x+7,y-8,5,21,4);
  pad(x-20,y+10,26,1,3);
  pad(x-20,y+12,26,1,0);
 }
 return {pads,vertices,air:new Map()};
}
export function terrainVertex(w,i,j,flying=false,sample=null){
 let data=fields.get(w);
 if(!data)fields.set(w,data=field(w));
 const {pads}=data,vertices=flying?data.air:data.vertices,key=j*65536+i;
 if(vertices.has(key))return vertices.get(key);
 const row=sample?null:w.tiles[j],prev=sample?null:w.tiles[j-1];
 let count=0,height=0,water=0,bridge=false,rock=0,rift=0,mesa=false,stairs=false;
 const cells=sample?[sample(i,j),sample(i-1,j),sample(i,j-1),sample(i-1,j-1)]:
  [row?.[i],row?.[i-1],prev?.[i],prev?.[i-1]];
 for(const t of cells){
  if(!t)continue;
  count++;
  if(t.veyreignSurface==='stairs')stairs=true;
  else if(t.veyreignSurface)mesa=true;
  if(t.rift)rift++;
  else if(t.bridge||t.ford)bridge=true;
  else if(waterTile(t))water++;
  else if(t.biome==='cliff'||t.biome==='mountain')rock++;
  height+=Math.min(4,Math.max(-1,t.elevation||0))*21;
 }
 let z=rolling(i,j)+height/(count||1);
 if(stairs)z=84*clamp((ACT1_LANDMARKS.castleVeyr[1]+5-j)/9);
 else if(mesa)z=84;
 else if(rift&&!flying)z=rift===4?-162+16*Math.sin(i*2+j*.42):Math.max(8,z)+Math.sin(i*.91+j*1.12)*6;
 else if(bridge)z=2;
 else if(water&&!flying)z=-23;
 else {
  const pad=pads.get(key);
  if(pad!=null)z=pad;
  else if(rock)z+=rock===4?68+Math.sin(i*.73-j*.23)*9:rock*4;
  if(w.continentId==='runalis')z=highlands(i,j,z,pad!=null);
 }
 if(vertices.size>=64000)vertices.clear();
 vertices.set(key,z);
 return z;
}
export function floorHeight(w,x,y,flying=false,sample=null){
 if(w.mode==='capital'&&w.terraces)return orrakaiWalkLevel(x,y)*35;
 if(w.mode!=='overworld'||!w.tiles?.length)return 0;
 const X=x/32,Y=y/32,i=Math.floor(X),j=Math.floor(Y),u=X-i,v=Y-j;
 const a=terrainVertex(w,i,j,flying,sample);
 if(!u&&!v)return a;
 const d=terrainVertex(w,i+1,j+1,flying,sample);
 return u>v?a*(1-u)+terrainVertex(w,i+1,j,flying,sample)*(u-v)+d*v:
  a*(1-v)+terrainVertex(w,i,j+1,flying,sample)*(v-u)+d*u;
}
// Maintain the height of a shot from one bank to the next. The stream bed
// and rift floor are irrelevant to a flying arrow or a sustained beam.
export function flightLevel(w,x,y){
 // Interpolate across the shared bank vertices too. Replacing only the
 // wet tile would kink the beam twice at each shoreline.
 return floorHeight(w,x,y,true);
}
