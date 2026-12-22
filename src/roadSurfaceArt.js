// Ground chunks sample the same world-space road surface. The verge belongs to
// the union of the roads, so a spur cannot draw an outline across another road.
import {surfacePattern} from './highlandArt.js';
import {TILE} from './data.js';

const PIXEL=4, VERGE=12;
const geometry=new WeakMap();
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
function hash(x,y){
 const n=Math.imul(x+173,374761393)^Math.imul(y+37,668265263);
 return (Math.imul(n^(n>>>13),1274126177)>>>0)/4294967296;
}

const soil=[116,102,77], pavement=[137,129,108];
const colors=Array.from({length:6},(_,stone)=>Array.from({length:15},(_,shade)=>
 `rgb(${soil.map((color,i)=>Math.round(color+(pavement[i]-color)*stone/5+shade-7)).join(',')})`));
const shoulder=['rgba(113,105,77,.18)','rgba(109,99,73,.34)','rgba(102,94,68,.52)'];
const chip=['#807359','#8d7e61','#9a8a6e'];
const darkCrack='#514b3d', lightCrack='#ae9d7b';

function segmentsFor(features){
 let result=geometry.get(features);
 if(result)return result;
 result=[];
 for(const road of [...features.roads,...(features.localRoutes||[])]){
  const stone=road.roadClass==='imperial'||road.roadClass==='provincial' ? 1 :
   road.id==='pilgrim-road'||road.id==='expedition-road' ? .65 : road.roadClass==='ancient' ? .52 : 0;
  const radius=road.width/2, pad=radius+VERGE+3;
  for(let i=1;i<road.points.length;i++){
   const [x,y]=road.points[i-1], [endX,endY]=road.points[i];
   const dx=endX-x,dy=endY-y,lengthSquared=dx*dx+dy*dy;
   if(!lengthSquared)continue;
   result.push({x,y,dx,dy,lengthSquared,radius,stone,
    left:Math.min(x,endX)-pad,right:Math.max(x,endX)+pad,
    top:Math.min(y,endY)-pad,bottom:Math.max(y,endY)+pad});
  }
 }
 geometry.set(features,result);
 return result;
}

function intersects(s,left,top,right,bottom){
 return s.right>=left&&s.left<right&&s.bottom>=top&&s.top<bottom;
}

export function drawRoadSurface(ctx,world,originX,originY,size){
 const features=world.terrainFeatures;
 if(!features?.roads?.length)return;
 const endX=originX+size,endY=originY+size;
 const segments=segmentsFor(features).filter(s=>intersects(s,originX,originY,endX,endY));
 if(!segments.length)return;
 const paving=surfacePattern(ctx,'road',originX,originY);
 for(let y=originY;y<endY;y+=TILE)for(let x=originX;x<endX;x+=TILE){
  const tile=world.tiles[y/TILE]?.[x/TILE];
  if(!tile||tile.passable===false||tile.bridge||tile.causeway||tile.connector||tile.structureId||tile.echorynInterior||tile.biome==='water')continue;
  const nearby=segments.filter(s=>intersects(s,x,y,x+TILE,y+TILE));
  if(!nearby.length)continue;
  for(let py=y;py<y+TILE;py+=PIXEL)for(let px=x;px<x+TILE;px+=PIXEL){
   const wx=px+PIXEL/2,wy=py+PIXEL/2;
   let bank=-Infinity,second=-Infinity,stone=0,track=0;
   for(const s of nearby){
    const dx=wx-s.x,dy=wy-s.y;
    const along=clamp((dx*s.dx+dy*s.dy)/s.lengthSquared,0,1);
    const distance=Math.sqrt((dx-s.dx*along)**2+(dy-s.dy*along)**2);
    const depth=s.radius-distance;
    if(depth>bank){
     second=bank;
     bank=depth;
     track=along>0&&along<1?Math.max(0,1-Math.abs(distance-s.radius*.47)/8):0;
    }else second=Math.max(second,depth);
    // Pavers thin out toward their own edge, including where they meet dirt.
    stone=Math.max(stone,s.stone*clamp((depth-4)/25,0,1));
   }
   if(bank < -VERGE)continue;
   const grain=hash(px/PIXEL,py/PIXEL);
   const clump=hash(Math.floor(px/12),Math.floor(py/12));
   const junction=clamp((bank-second)/10,0,1);
   const edge=bank+(1-junction)**2*3+clump*6-3;
   const lx=px-originX,ly=py-originY;
   if(edge<0){
    if(edge>-VERGE&&grain>.17-edge*.045){
     ctx.fillStyle=shoulder[clamp(Math.floor((edge+12)/4),0,2)];
     ctx.fillRect(lx,ly,PIXEL,PIXEL);
    }
    continue;
   }
   const large=hash(Math.floor(px/36),Math.floor(py/36));
   const shade=clamp(Math.round(7+(large-.5)*6+(clump-.5)*4+(grain-.5)*4-track*junction*(1-stone)*3-Math.max(0,7-edge)*.45),0,14);
   ctx.fillStyle=colors[Math.round(stone*5)][shade];
   ctx.fillRect(lx,ly,PIXEL,PIXEL);
   if(edge>3&&grain>.85){
    ctx.fillStyle=chip[Math.floor(hash(px/4+123,py/4)*3)];
    ctx.fillRect(lx+1,ly+(clump>.5?1:2),grain>.92?3:2,grain>.96?2:1);
   }
   if(stone>.28&&edge>9)drawPaver(ctx,px,py,lx,ly,stone);
   if(edge>7)drawCrack(ctx,px,py,lx,ly);
   if(paving){
    ctx.globalAlpha=clamp((edge+grain*8)/18,.12,1)*(.72+stone*.23);
    ctx.fillStyle=paving;
    ctx.fillRect(lx,ly,PIXEL,PIXEL);
    ctx.globalAlpha=1;
   }
  }
 }
}

function drawPaver(ctx,x,y,lx,ly,stone){
 const row=Math.floor(y/16), shifted=x+(row%2)*12, col=Math.floor(shifted/24);
 const seed=hash(col+717,row-362);
 if(seed>stone*.78)return;
 const u=(shifted-col*24)/4, v=(y-row*16)/4;
 const start=seed<.24?1:2, end=seed<.44?5:4;
 if(u<start||u>=end||v===0||(v===3&&u===start))return;
 ctx.fillStyle=v===1?'#9c9075':v===3?'#635c4c':'#8a7f66';
 ctx.fillRect(lx,ly,4,v===1||v===3?2:4);
}

function drawCrack(ctx,x,y,lx,ly){
 const col=Math.floor(x/96),row=Math.floor(y/96);
 const seed=hash(col-46,row+141);
 if(seed>.42)return;
 const horizontal=hash(col+249,row-413)<.48;
 const localX=(x-col*96)/4,localY=(y-row*96)/4;
 const u=horizontal?localY:localX,v=horizontal?localX:localY;
 const startX=4+Math.floor(hash(col,row+553)*10),startY=3+Math.floor(hash(col+317,row)*7);
 const step=v-startY,direction=seed>.21?1:-1,length=4+Math.floor(hash(col-87,row+26)*6);
 if(step<0||step>length)return;
 const wobble=seed>.24?1:0;
 const trunk=startX+direction*Math.floor((step+Math.floor((step+wobble)/3))/2);
 const past=startX+direction*Math.floor((step-1+Math.floor((step-1+wobble)/3))/2);
 const joint=direction===1?2:1;
 if(step>0&&past!==trunk&&(u===past||u===trunk)){
  ctx.fillStyle=darkCrack;
  const left=u===Math.min(past,trunk);
  crackRect(ctx,lx,ly,horizontal,left?joint:0,0,left?4-joint:joint+1,1);
 }
 if(seed>.13&&step===2&&(u===trunk-direction||u===trunk)){
  ctx.fillStyle=darkCrack;
  const fromLeft=u<trunk;
  crackRect(ctx,lx,ly,horizontal,u===trunk?(direction===1?0:joint):(fromLeft?2:0),2,
   u===trunk?(direction===1?joint:4-joint):2,1);
 }
 if(u!==trunk)return;
 ctx.fillStyle=lightCrack;
 crackRect(ctx,lx,ly,horizontal,joint+1,1,1,2);
 ctx.fillStyle=darkCrack;
 crackRect(ctx,lx,ly,horizontal,joint,0,1,4);
}

function crackRect(ctx,lx,ly,horizontal,x,y,w,h){
 if(horizontal)ctx.fillRect(lx+y,ly+x,h,w);
 else ctx.fillRect(lx+x,ly+y,w,h);
}
