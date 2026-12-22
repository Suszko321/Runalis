import {scenery} from './highlandArt.js';
import {facePlane} from './worldView.js';
import {TILE} from './data.js';
import {houseDoor,insideHouse,HOUSE_DOOR_WIDTH} from './houseLayout.js';

const materials={
 reed:['#75624c','#a3926e','#514434','#a68e65'],
 clay:['#795d48','#ae9373','#584538','#bf9069'],
 moss:['#71634d','#a6a07b','#484638','#aa8e68'],
 fen:['#615d48','#8d8e70','#3d4438','#9c8961'],
 imperial:['#746256','#a39380','#544540','#b08d68'],
 aureate:['#8a7960','#bfae91','#5a4e41','#c0a77e']
};
const box=(c,color,x,y,w,h)=>{
 c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
};
const palette=o=>materials[o.bellwadeBuilding?.roof||o.style]||materials.reed;

export function drawHouseInteriors(c,world,camera,actor){
 for(const o of world.objects||[]){
  if(!o.house||o.depleted||!insideHouse(o.house,actor))continue;
  const b=o.house,[wood,light,ink,trim]=palette(o);
  const x=b.x*TILE+12-camera.x,y=(b.y+1)*TILE-camera.y,w=b.w*TILE-24,h=(b.h-1)*TILE;
  box(c,wood,x,y,w,h);
  for(let row=0;row<h;row+=8){
   box(c,ink,x,y+row,w,1);
   box(c,trim,x,y+row+1,w,1);
   for(let j=(row%16)*3;j<w;j+=48)box(c,ink,x+j,y+row,1,8);
  }
  const door=b.doorX-camera.x,front=(b.y+b.h)*TILE-camera.y;
  box(c,wood,door-18,front-TILE,36,TILE);
  box(c,trim,door-19,front-8,38,4);
  box(c,'#564237',door-14,front-65,28,30);
  for(let row=0;row<22;row+=5)box(c,trim,door-10,front-61+row,20,1);
  if(b.layout==='clinic')continue;
  // Short furnishings sit by the perimeter. The centre aisle stays clear
  // even in the smallest cottage, where the bench is drawn along the wall.
  const fx=(b.x+b.w-1)*TILE-camera.x-30,fy=y+7;
  box(c,ink,fx,fy,25,17);box(c,wood,fx+1,fy+2,23,12);box(c,light,fx+3,fy+3,21,2);
  const accent=b.layout==='workroom'?'#b58263':'#d5c1a1';
  box(c,accent,fx+4,fy+7,7,5);
  if(b.layout==='workroom'){
   box(c,'#a88261',fx+13,fy+6,7,6);box(c,'#514434',fx+14,fy+6,2,7);
  }
  if(h>=96){
   const bed=(b.x+1)*TILE-camera.x+4;
   box(c,ink,bed,y+4,24,26);box(c,trim,bed+2,y+6,20,22);
   box(c,'#d0c2a2',bed+3,y+7,18,7);box(c,'#6b796e',bed+3,y+16,18,10);
  }
 }
}

function drawHouseCutawayWalls(c,o,cam){
 const b=o.house,[wood,light,ink,trim]=palette(o);
 const x=b.x*TILE-cam.x,y=b.y*TILE-cam.y,w=b.w*TILE,h=b.h*TILE;
 const front=y+h,door=b.doorX-cam.x;
 for(const [sx,sy,sw,sh] of [[x,y+18,w,17],[x,y+18,12,h-18],
   [x+w-12,y+18,12,h-18],[x,front-12,door-x-18,13],[door+18,front-12,x+w-door-18,13]]){
  if(sw<=0)continue;
  box(c,ink,sx,sy,sw,sh);box(c,wood,sx+2,sy+2,sw-4,sh-3);box(c,light,sx+2,sy+1,sw-4,2);
 }
 for(const xx of [x+22,x+w-32])if(Math.abs(xx-door)>22){
  box(c,ink,xx,front-13,13,8);box(c,trim,xx+2,front-12,9,3);
 }
}

export function drawHouseLeaf(c,x,y,opened,height=38,cutaway=false){
 // Projects the existing two-cell opening as a visible jamb and oak leaf.
 const w=HOUSE_DOOR_WIDTH;
 if(cutaway&&opened){
  box(c,'#604831',x-w/2-2,y-12,5,13);
  box(c,'#604831',x+w/2-3,y-12,5,13);
  box(c,'#b29469',x-w/2-2,y-1,w+4,3);
  return;
 }
 box(c,'#3b3128',x-w/2-4,y-height-4,w+8,height+4);
 box(c,'#a28763',x-w/2-2,y-height-3,w+4,3);
 box(c,'#211d18',x-w/2,y-height,w,height);
 if(opened){
  box(c,'#76543a',x-w/2,y-height+1,6,height-2);
  box(c,'#a8875c',x-w/2+2,y-height+4,2,height-8);
 }else if(!scenery(c,'oakDoors',x,y,w,height)){
  box(c,'#78573c',x-w/2+2,y-height+1,w-4,height-2);
  for(let i=-12;i<14;i+=6)box(c,'#4d3a2c',x+i,y-height+2,1,height-4);
  box(c,'#a88858',x+9,y-height/2,4,3);
 }
 box(c,'#b29469',x-w/2-2,y-1,w+4,3);
}

export function drawHouseObject(c,o,cam,world,actor,drawExterior){
 const b=o.house,opened=!!houseDoor(world,b.doorId)?.opened;
 const front=(b.y+b.h)*TILE;
 const base=o.bellwadeBuilding?front-3:o.propType==='townBuilding'?o.y-3:o.y-7;
 if(insideHouse(b,actor)){
  drawHouseCutawayWalls(c,o,cam);
  const left=b.x*TILE-cam.x-12,door=b.doorX-cam.x,y=base-cam.y-15;
  c.save();c.beginPath();
  c.rect(left,y,door-HOUSE_DOOR_WIDTH/2-left,25);
  c.rect(door+HOUSE_DOOR_WIDTH/2,y,left+b.w*TILE+24-door-HOUSE_DOOR_WIDTH/2,25);
  c.clip();
  drawExterior();c.restore();
  drawHouseLeaf(c,door,base-cam.y,opened,24,true);
 }else{
  c.save();facePlane(c,base-cam.y);
  drawExterior();
  const height=o.bellwadeBuilding?38:o.propType==='townBuilding'?
   Math.round((o.buildingHeight||160)*.24):Math.min(68,Math.round((o.artHeight||128)*.61)-11);
  drawHouseLeaf(c,b.doorX-cam.x,base-cam.y,opened,height);
  c.restore();
 }
}
