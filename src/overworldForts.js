// Use the authored tile footprints directly. World-space masonry shares the
// existing collision, quest, descent and return coordinates with the map.
import {ACT1_LANDMARKS} from './overworldUtils.js';
import {VEYREIGN_MESA,VEYREIGN_BUILDINGS,VEYREIGN_CURTAINS,VEYREIGN_HALL_WALLS,
 VEYREIGN_HALL_TOMBS,VEYREIGN_GARDEN_STONES,VEYREIGN_DESCENT,VEYREIGN_STAIRS} from './veyreignSurfaceLayout.js';
import {KEEP_COURT_BANDS,KEEP_HALL_WALLS,KEEP_CURTAIN,KEEP_PIERS,KEEP_RELIQUARIES,KEEP_DESCENT} from './lastDawnKeepLayout.js';
import {fortGates} from './surfaceElevation.js';
import {model} from './worldMesh.js';

const castle=ACT1_LANDMARKS.castleVeyr,keep=ACT1_LANDMARKS.demonCultLair,chapel=ACT1_LANDMARKS.brokenChapel;
const mesa=[...VEYREIGN_MESA,VEYREIGN_STAIRS];
const ruins=[[-12,-15,24,3],[-12,-13,3,18],[9,-13,3,18],[-12,2,8,3],[4,2,8,3]];
const inPlan=(x,y,plan)=>plan.some(([i,j,w,h])=>x>=i&&x<i+w&&y>=j&&y<j+h);
export function fortressCell(i,j){
 return Math.abs(i-castle[0])<=28&&inPlan(i-castle[0],j-castle[1],mesa)||
  Math.abs(i-keep[0])<=16&&inPlan(i-keep[0],j-keep[1],KEEP_COURT_BANDS)||
  Math.abs(i-chapel[0])<=12&&inPlan(i-chapel[0],j-chapel[1],[[-12,-15,24,20]]);
}

export function renderFortresses(scene){
 const {visible,player:p}=scene;
 for(const [anchor,centre,radius,level] of [[castle,-18,1120,84],[keep,10,712,14],[chapel,-5,590,5]]){
  const x=anchor[0]*32,y=anchor[1]*32;
  if(Math.hypot(p.x-x,p.y-y-centre*32)>radius+(scene.reach||1810)+260||!visible(x,y+centre*32,radius))continue;
  build(scene,x,y,level,anchor);
 }
}
function build(scene,X,Y,Z,anchor){
 const {block,floor,pass,visible,panel,texture,light,prop}=scene;
 const dawn=anchor===keep;
 const stone=dawn?'keep-stone':'crypt-stone';
 const start=(u,v)=>[X+32*u,Y+32*v];
 const masonry=(x,y,h,w,d,height,shade=1,key=stone)=>block(key,x,y,Z+h,w,d,height,shade,true,true);
 function window(x,y,h,axis=0){
  panel(1,x,y,Z+h,22,45,axis,1.23);
 }
 function flame(x,y,h){
  prop('fire',x,y,Z+h,23,42,1.54);light(x,y,Z+h+19,1.1);
 }
 function roof(x,y,w,d,base,pitch){
  const top=Z+base+pitch,eave=Z+base;
  const ridge=x+w/2;
  const l=[ridge,y-5,top],r=[ridge,y+d+5,top];
  for(const side of [-1,1]){
   const edge=ridge+side*(w/2+7);
   texture('roof-tiles')?.face(l,r,[edge,y+d+5,eave],[edge,y-5,eave],0,0,d/80,Math.hypot(w/2,pitch)/94,side>0?1:.66,1);
  }
  for(const [fy,peak] of [[y-5,l],[y+d+5,r]]){
   texture(stone)?.face(peak,peak,[x+w+7,fy,eave],[x-7,fy,eave],0,0,w/98,pitch/98,.95,1);
   window(ridge,fy+(fy<y?-1:1),base+6);
  }
  masonry(ridge-4,y-8,base+pitch-2,8,d+16,6,1.12,'oak-frame');
 }
 function tower(x,y,w,d,h,spire){
  const r=Math.min(w,d)*.5,m=model(pass,x+w/2,y+d/2,Z,0,1,true);
  masonry(x,y,-2,w,d,h+2,.94);
  masonry(x-4,y-4,h-12,w+8,d+8,13,1.2);
  masonry(x-2,y-2,6,w+4,d+4,12,.77);
  for(const level of [h*.3,h*.72]){
   if(level+34>h)continue;
   for(const side of [0,1]){
    window(x+w/2,y+side*(d+2)-1,level);
    window(x+side*(w+2)-1,y+d/2,level,1);
   }
  }
  if(spire){
   m.tube(1,0,0,h,r*1.44,r*.81,spire*.26,8,1.24);
   m.tube(1,0,0,h+spire*.26,r*.84,2,spire*.74,8,1.08);
   m.tube(6,0,0,h+spire-6,4,1,24,5);
   m.box(3,12,0,h+spire+9,23,2,9);
  }else{
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    m.box(5,Math.cos(a)*r,Math.sin(a)*r,h,16,16,17,1.12);
   }
  }
 }
 function wall(rect,h,broken=false){
  const [u,v,cols,rows]=rect,[x,y]=start(u,v),w=cols*32,d=rows*32;
  if(!visible(x+w/2,y+d/2,Math.max(w,d)/2+60))return;
  masonry(x,y,-3,w,d,h+3);
  masonry(x-2,y-2,h-6,w+4,d+4,9,1.16);
  const horizontal=w>=d,length=horizontal?w:d,n=Math.max(1,Math.floor(length/32));
  for(let i=0;i<n;i++){
   const pos=(i+.5)*length/n,offset=broken?(i*13%5)*9:0;
   const a=horizontal?x+pos:x+w/2,b=horizontal?y+d/2:y+pos;
   masonry(a-(horizontal?9:w/2),b-(horizontal?d/2:9),h+2,horizontal?18:w,horizontal?d:18,15+offset,1.06);
   if(i%4===1){
    if(horizontal){
     panel(4,a,y+d+1,Z+h-64,24,54);panel(4,a,y-1,Z+h-64,24,54);
    }else window(x+w+1,b,h-57,1);
   }
  }
 }
 function entrance(u,v,span,h){
  const [x,y]=start(u,v);
  masonry(x-span/2,y-14,h,span,28,31,1.08);
  for(const side of [-1,1]){
   for(let j=0;j<4;j++)masonry(x+side*(span/2-6-j*9)-5,y-16,h-36+j*9,11,32,38-j*9,.96);
   const px=x+side*(span/2+11);
   masonry(px-9,y-22,0,18,44,h+37,.88);
   flame(px,y,h+37);
   panel(4,px,y+(dawn?-23:23),Z+h-45,27,65);
  }
  const m=model(pass,x,y,Z+h+13,0,1,true);
  for(const side of [-1,1]){
   m.box(3,0,side*15,-5,27,3,32);
   m.box(6,0,side*17,-3,3,2,22,1.47);
   m.box(6,0,side*17,1,12,2,3,1.27);
  }
 }
 function descent([u,v]){
  const [x,y]=start(u+.5,v+.5),m=model(pass,x,y,Z,0,1,true);
  m.tube(1,0,0,.6,42,42,2,12);
  for(let i=0;i<7;i++){
   m.box(5,0,(i-3)*8,2,58,7,1+i*1.14,.46+i*.082);
  }
  for(const side of [-1,1]){
   m.box(5,35*side,0,1,10,69,16);
   flame(x+35*side,y,17);
  }
 }
 for(const [site,u,v,width,h] of fortGates)if(anchor===site)entrance(u,v,width,h);
 if(anchor===castle){
  // A pale processional walk ties the garden gate, forecourt and the
  // entrance together. Match the stair pitch exactly at both landings.
  for(const offset of [-75,0,75]){
   const width=offset?9:120,lum=offset?1.3:1.05;
   floor(stone,X+16+offset-width/2,Y-24*32,Z+.65,width,20*32,lum);
   floor(stone,X+16+offset-width/2,Y-4*32,Z+.65,width,9*32,lum,.65);
  }
  for(const side of [-1,1]){
   const walk=X+16+side*236;
   floor(stone,walk-160,Y-15*32+32,Z+.6,320,60,1.09);
   for(const [u,v] of VEYREIGN_GARDEN_STONES){
    if(Math.sign(u)!==side)continue;
    const [x,y]=start(u,v);
    const m=model(pass,x+12,y+12,Z,0,1,true);
    m.tube(5,0,0,25,13,11,51,6);m.tube(6,0,0,75,11,16,8,6);
    flame(x+12,y+12,83);
   }
  }
  for(const {rect:[u,v,w,d],shaft,spire,type} of VEYREIGN_BUILDINGS){
   const [x,y]=start(u,v);
   if(!visible(x+w*16,y+d*16,Math.max(w,d)*16+96))continue;
   if(type==='tower')tower(x,y,w*32,d*32,shaft*1.57,spire*1.32);
   else{
    const h=shaft*1.55;
    masonry(x,y,-3,w*32,d*32,h+3);roof(x,y,w*32,d*32,h,spire);
    for(let i=1;i<w;i+=2)for(let k=32;k<h-39;k+=69){
     window(x+32*i,y+d*32+1,k);window(x+32*i,y-1,k);
    }
   }
  }
  for(const r of VEYREIGN_CURTAINS)wall(r,95);
  for(const r of VEYREIGN_HALL_WALLS)wall(r,149);
  const [a,b]=start(-6,-28);
  roof(a,b,416,416,166,141);
  for(const s of [-1,1]){
   for(let i=0;i<6;i++){
    const x=X+16+s*175,y=b+57+i*58;
    window(x,y,61,1);
    masonry(x-5,y-5,0,10,10,166,1.07);
    if(i%2===0)flame(x-s*11,y,38);
   }
   for(const v of [-8,-5,-2,1,4]){
    const x=X+16+s*102,y=Y+v*32+16;
    const z=84*Math.min(1,(5-v-.5)/9);
    block(stone,x-9,y-9,z-12,18,18,52,1.1,true,true);
    flame(x,y,z+40-Z);
   }
  }
  for(const [u,v,w,d] of [...VEYREIGN_GARDEN_STONES,...VEYREIGN_HALL_TOMBS]){
   const [x,y]=start(u,v);
   masonry(x,y,0,w*32,d*32,23);masonry(x-2,y-2,23,w*32+4,d*32+4,5,1.16);
  }
  descent(VEYREIGN_DESCENT);
 }else if(dawn){
  // A central ash walk and two side aisles lead back to the hall.
  // Carry the red and brass of the gate standards into the paving.
  floor('crypt-stone',X-49,Y,Z+.6,130,14*32,.87);
  for(const side of [-1,1]){
   floor('crypt-stone',X+16+side*185-28,Y+3*32,Z+.65,56,7*32,1.12);
   floor('crypt-stone',X+16+(side<0?-319:66),Y+5*32,Z+.71,253,48);
   const m=model(pass,X+16+side*52,Y,Z,0,1,true);
   for(let i=0;i<14;i++){
    m.box(3,0,i*32+16,.79,12,31,.25);
    if(i%2===0)m.box(6,0,i*32+16,1.06,6,6,.17);
   }
  }
  for(const r of KEEP_CURTAIN)wall(r,85);
  for(const r of KEEP_HALL_WALLS)wall(r,122);
  for(const [u,v] of [[-9,0],[8,0],[-14,4],[14,4],[-11,17],[12,16],[-9,19],[9,19]]){
   const [x,y]=start(u,v);
   // Two fire watchtowers frame the northern entry. Step the side
   // ramparts down before the taller pair at the back of the citadel.
   const h=v===0?212:v===19?283:v>=16?183:125;
   tower(x,y,57,54,h,v===19?120:0);
   if(v===0){
    const m=model(pass,x+28,y+27,Z+h,0,1,true);
    m.tube(1,0,0,1,16,28,25,8);m.tube(6,0,0,22,29,29,5,8);
    prop('fire',x+28,y+27,Z+h+26,48,93,1.5);
   }
  }
  const [x,y]=start(-4,8);
  roof(x,y,288,288,140,91);
  for(const s of [-1,1]){
   const [l,b]=start(s<0?-8:5,11);
   roof(l,b,128,96,137,66);
   for(const v of [3,6,10,13,16]){
    const [cx,cy]=start(.5+s*6,v+.5);
    if(v===10||v===13)continue;
    masonry(cx-9,cy-9,0,18,18,37);flame(cx,cy,37);
   }
  }
  for(const [u,v] of [...KEEP_PIERS,...KEEP_RELIQUARIES]){
   const [x,y]=start(u,v);
   const high=Math.abs(u)===2?146:54;
   masonry(x,y,0,32,32,high);
   masonry(x-3,y-3,high-8,38,38,8,1.31);
   if(high<100)flame(x+16,y+16,high);
   else panel(4,x+16,y-1,Z+36,30,61);
  }
  descent(KEEP_DESCENT);
 }else{
  for(const r of ruins)wall(r,77,true);
  // Only the western steeple survived. Seat both remnants on the
  // existing corner masonry, leaving the broken nave open to the sky.
  for(const side of [-1,1]){
   const [x,y]=start(side<0?-12:9,-15);
   tower(x,y,96,96,side<0?231:128,side<0?141:0);
  }
  for(const s of [-1,1])for(const v of [-9,-2]){
   const [x,y]=start(.5+s*7,v+.5),m=model(pass,x,y,Z,0,1,true);
   m.tube(5,0,0,0,18,11,101,8);m.tube(5,0,0,100,12,19,11,8);
  }
 }
}
