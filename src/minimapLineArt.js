import {riftAxis,riftRadius,valleyRiver,riverRadius,fordAt,southCoast} from './easternTerrain.js';
import {BIOMES} from './data.js';

const roadCache=new WeakMap(),wallCache=new WeakMap(),CHUNK=16;
const INDOORS=new Set(['dungeon','sideZone']);
export const MINIMAP_LINE_COLORS=Object.freeze({road:'#a39770',wall:'#a5b4b5'});

function roadSegments(world){
 const roads=world.terrainFeatures?.roads;
 if(!Array.isArray(roads))return [];
 let cache=roadCache.get(world);if(cache?.source===roads)return cache.segments;
 const segments=[];
 for(const road of roads)for(let i=1;i<(road.points?.length||0);i++){
  const a=road.points[i-1],b=road.points[i];
  if(!a||!b||![...a,...b].every(Number.isFinite))continue;
  segments.push({x1:a[0],y1:a[1],x2:b[0],y2:b[1]});
 }
 roadCache.set(world,{source:roads,segments});return segments;
}

function wallSection(cache,cx,cy,counts){
 const key=`${cx},${cy}`;if(cache.chunks.has(key))return cache.chunks.get(key);
 const x0=cx*CHUNK,y0=cy*CHUNK,side=CHUNK+2,open=new Uint8Array(side*side),segments=[];
 // One small section plus its one-cell border, read only when first visited.
 for(let y=-1;y<=CHUNK;y++)for(let x=-1;x<=CHUNK;x++){
  const tx=x0+x,ty=y0+y;if(tx<0||ty<0||tx>=cache.width||ty>=cache.height)continue;
  const tile=cache.tiles[ty]?.[tx];counts.terrainReads++;
  const biome=BIOMES[typeof tile==='string'?tile:tile?.biome];
  open[(y+1)*side+x+1]=tile&&(tile.passable??biome?.passable??false)?1:0;
 }
 for(let y=0;y<CHUNK;y++)for(let x=0;x<CHUNK;x++){
  const index=(y+1)*side+x+1;if(!open[index])continue;
  const tx=x0+x,ty=y0+y;
  const add=(x1,y1,x2,y2)=>segments.push({x1,y1,x2,y2,tx,ty});
  if(!open[index-side])add(tx,ty,tx+1,ty);
  if(!open[index+side])add(tx,ty+1,tx+1,ty+1);
  if(!open[index-1])add(tx,ty,tx,ty+1);
  if(!open[index+1])add(tx+1,ty,tx+1,ty+1);
 }
 cache.chunks.set(key,segments);return segments;
}

export function drawMinimapLineArt(ctx,world,{centerWorld,worldRadius,scale,r,isTerrainVisible=()=>true}){
 const counts={roadSegments:0,wallSegments:0,terrainReads:0};
 const inRange=s=>Math.max(s.x1,s.x2)>=centerWorld.x-worldRadius&&Math.min(s.x1,s.x2)<=centerWorld.x+worldRadius&&Math.max(s.y1,s.y2)>=centerWorld.y-worldRadius&&Math.min(s.y1,s.y2)<=centerWorld.y+worldRadius;
 const line=s=>{ctx.moveTo(r+(s.x1-centerWorld.x)*scale,r+(s.y1-centerWorld.y)*scale);ctx.lineTo(r+(s.x2-centerWorld.x)*scale,r+(s.y2-centerWorld.y)*scale);};
 ctx.save();ctx.lineWidth=1.25;ctx.lineCap='round';ctx.strokeStyle=MINIMAP_LINE_COLORS.road;ctx.beginPath();
 if(world.orrakaiRevision&&world.buildings){
  // Project the capital's actual footprint and open terrace crossings. The
  // radar owns clipping and draws all party, service and quest markers last.
  const unit=(world.tileSize||32)*scale;
  const ox=r-centerWorld.x*scale,oy=r-centerWorld.y*scale;
  const block=(x,y,w,h,color)=>{
   ctx.fillStyle=color;
   ctx.fillRect(ox+x*unit,oy+y*unit,w*unit,h*unit);
  };
  block(4,5,64,40,'#594635');
  block(5,6,62,38,'#3b342d');
  for(const t of world.terraces||[]){
   block(5,t.y,62,t.h,'#1c181b');
   block(5,t.y,62,.45,'#927754');
   for(const [a,b] of t.stairs)block(a,t.y,b-a+1,t.h,'#866d4b');
  }
  for(const b of world.buildings){
   block(b.x,b.y,b.w,b.h,'#78624a');
   block(b.x+.5,b.y+.5,b.w-1,b.h-1,'#211c20');
   block(b.x+b.door,b.y+b.h-1,2,1,'#d4a761');
  }
  block(35,44,3,3,'#816b51');
  block(35,4,3,2,'#816b51');
 }
 if(world.continentId==='runalis'){
  const unit=world.tileSize||32;
  // Project the same river segments and basins beneath the road strokes.
  const left=centerWorld.x-worldRadius,right=centerWorld.x+worldRadius;
  const top=centerWorld.y-worldRadius,bottom=centerWorld.y+worldRadius;
  ctx.save();ctx.strokeStyle=ctx.fillStyle='#355961';
  for(const lake of world.terrainFeatures?.lakes||[]){
   if(lake.x+lake.rx<left||lake.x-lake.rx>right||lake.y+lake.ry<top||lake.y-lake.ry>bottom)continue;
   ctx.beginPath();ctx.ellipse(r+(lake.x-centerWorld.x)*scale,r+(lake.y-centerWorld.y)*scale,lake.rx*scale,lake.ry*scale,0,0,Math.PI*2);ctx.fill();
  }
  for(const river of world.terrainFeatures?.rivers||[]){
   ctx.beginPath();ctx.lineWidth=river.width*scale;
   for(let i=1;i<river.points.length;i++){
    const [x1,y1]=river.points[i-1],[x2,y2]=river.points[i];
    if(Math.min(x1,x2)>right+river.width||Math.max(x1,x2)<left-river.width||Math.min(y1,y2)>bottom+river.width||Math.max(y1,y2)<top-river.width)continue;
    line({x1,y1,x2,y2});
   }
   ctx.stroke();
  }
  ctx.restore();ctx.beginPath();
  if(bottom>740*unit){
   ctx.fillStyle='#355961';
   for(let x=Math.max(0,Math.floor(left/unit));x<Math.min(world.width,right/unit);x++){
    const coast=southCoast(x)*unit;
    if(coast<bottom)ctx.fillRect(r+(x*unit-centerWorld.x)*scale,r+(coast-centerWorld.y)*scale,unit*scale+.5,(bottom-coast)*scale);
   }
  }
  const stripe=(y,x,width,color)=>{
   if(!isTerrainVisible(Math.floor(x),y))return;
   ctx.fillStyle=color;ctx.fillRect(r+((x-width)*unit-centerWorld.x)*scale,r+(y*unit-centerWorld.y)*scale,2*width*unit*scale,unit*scale+.5);
  };
  for(let y=Math.max(0,Math.floor((centerWorld.y-worldRadius)/unit));y<Math.min(world.height,(centerWorld.y+worldRadius)/unit);y++){
   const x=centerWorld.x/unit;
   if(Math.abs(x-riftAxis(y))<worldRadius/unit+15){
    stripe(y,riftAxis(y),riftRadius(y),'#64382d');stripe(y,riftAxis(y),riftRadius(y)*.44,'#ff7427');
   }
   if(Math.abs(x-valleyRiver(y))<worldRadius/unit+60&&y<southCoast(valleyRiver(y)))stripe(y,valleyRiver(y),riverRadius(y),fordAt(y)?'#c9b583':'#426f79');
  }
 }
 for(const segment of roadSegments(world))if(inRange(segment)){line(segment);counts.roadSegments++;}
 ctx.stroke();
 if(INDOORS.has(world.mode)){
  const tiles=world.tiles,tile=world.tileSize||32,width=world.width||tiles?.[0]?.length||0,height=world.height||tiles?.length||0;
  if(Array.isArray(tiles)&&width&&height){
   const revision=`${world.floor||1}:${world.terrainRevision||world.tileRevision||0}`;
   let cache=wallCache.get(world);
   if(!cache||cache.tiles!==tiles||cache.revision!==revision||cache.width!==width||cache.height!==height){cache={tiles,revision,width,height,chunks:new Map()};wallCache.set(world,cache);}
   const minX=Math.max(0,Math.floor((centerWorld.x-worldRadius)/tile/CHUNK)),maxX=Math.min(Math.ceil(width/CHUNK)-1,Math.floor((centerWorld.x+worldRadius)/tile/CHUNK));
   const minY=Math.max(0,Math.floor((centerWorld.y-worldRadius)/tile/CHUNK)),maxY=Math.min(Math.ceil(height/CHUNK)-1,Math.floor((centerWorld.y+worldRadius)/tile/CHUNK));
   ctx.strokeStyle=MINIMAP_LINE_COLORS.wall;ctx.lineWidth=1;ctx.beginPath();
   for(let cy=minY;cy<=maxY;cy++)for(let cx=minX;cx<=maxX;cx++)for(const s of wallSection(cache,cx,cy,counts)){
    if(!isTerrainVisible(s.tx,s.ty))continue;
    const segment={x1:s.x1*tile,y1:s.y1*tile,x2:s.x2*tile,y2:s.y2*tile};if(!inRange(segment))continue;
    line(segment);counts.wallSegments++;
   }
   ctx.stroke();
  }
 }
 ctx.restore();return counts;
}
