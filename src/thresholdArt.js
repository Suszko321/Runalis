import {material} from './highlandArt.js';
import {LASTWATCH_GATES} from './lastwatchLayout.js';
import {lastwatchStill} from './lastwatchFigures.js';

const frames={
 gate:[15,0,1225,357],grille:[101,362,320,263],
 latched:[521,375,244,249],released:[892,375,231,249],
 oakUp:[139,625,365,273],oakDown:[706,625,411,276],
 stoneUp:[56,899,526,355],stoneDown:[628,923,574,331],
 lantern:[143,629,60,76],brazier:[63,956,88,160]
};
export const stairArt=o=>(o.townStairs?'oak':'stone')+(o.direction==='up'?'Up':'Down');
export function paintFixture(ctx,name,x,y,width,height){
 const sheet=material('gates-stairs');
 if(!sheet)return false;
 ctx.drawImage(sheet,...frames[name],Math.round(x-width/2),Math.round(y-height),width,height);
 return true;
}
function grille(w,o){
 const r=LASTWATCH_GATES[o.gate],motion=w.lastwatchGateMotion?.[o.gate];
 if(w.tiles[r.y]?.[r.x]?.lastwatchGateClosed)return 1;
 if(!motion?.open||lastwatchStill())return 0;
 return Math.max(0,1-(performance.now()-motion.start)/470)**2;
}
export function leverArt(w,o){
 const gate=o.lastwatchNpc==='release'||o.id==='lastwatch-north-winch-drum'?'north':'south';
 const r=LASTWATCH_GATES[gate];
 return w.tiles[r.y]?.[r.x]?.lastwatchGateClosed?'latched':'released';
}
export function paintFortGate(ctx,w,o,x,y,viewer){
 const width=o.span*4.93,height=Math.round(o.span*1.35);
 ctx.save();
 if(viewer&&Math.abs(o.x-viewer.x)<o.span*.65&&viewer.y<o.y+24&&viewer.y>o.y-height)ctx.globalAlpha*=.32;
 const ready=paintFixture(ctx,'gate',x,y+16,width,height);
 const extension=grille(w,o);
 if(extension)paintFixture(ctx,'grille',x,y+16,o.span,Math.round(o.span*.85*extension));
 ctx.restore();return ready;
}

// Static textured faces follow the architectural axes, never camera yaw.
function panel(pass,name,x,y,z,width,height,axis=false){
 const image=material('gates-stairs');
 if(!image)return;
 const [u,v,w,h]=frames[name],a=axis?0:width/2,b=axis?width/2:0;
 pass.batch(image).face([x-a,y-b,z+height],[x+a,y+b,z+height],[x+a,y+b,z],[x-a,y-b,z],
  u/image.width,v/image.height,(u+w)/image.width,(v+h)/image.height,1.08,-1);
}
export function buildFixture(pass,g,w,o,z){
 const {x,y}=o,stone='keep-stone';
 if(o.lastwatchArt==='gate'){
  const span=o.span,front=y+17,rear=front-98,height=span*1.35,width=span*4.93;
  // The covered passage is the exact width of the open collision cells.
  for(const face of [front,rear])panel(pass,'gate',x,face,z,width,height);
  for(const sign of [-1,1]){
   const edge=x+sign*(span/2+span*.54);
   g.block(stone,edge-span*.54,rear+2,z,span*1.08,94,height*.76,.74);
   for(const face of [front+9,rear-9])g.light(x+sign*span*1.52,face,z+height*.48,1.1);
  }
  g.block(stone,x-span/2,rear+2,z+span*.87,span,94,span*.18,.77);
  const extension=grille(w,o);
  if(extension)for(const face of [front+1,rear-1])panel(pass,'grille',x,face,z+span*.85*(1-extension),span,span*.85);
  return;
 }
 if(o.lastwatchArt==='winch'){
  const name=leverArt(w,o);
  g.block(stone,x-15,y-10,z,30,20,20,.83);
  for(const d of [-11,11])panel(pass,name,x,y+d,z,40,42);
  for(const d of [-15,15])panel(pass,name,x+d,y,z,23,42,true);
  g.light(x,y,z+36,.55);
  if(o.lastwatchNpc==='release')g.labels.push({x,y,h:z+51,text:o.name});
  return;
 }
 const up=o.direction==='up',wood=o.townStairs;
 const width=wood?64:91,depth=wood?44:63,step=depth/8,materialKey=wood?'oak-frame':'slabs';
 // Eight solid treads climb to a bright landing or recede into the
 // recessed dark arch. Leave the customer's approach clear on the south.
 for(let i=0;i<8;i++){
  const h=up?(i+1)*(wood?3:4):(8-i)*(wood?1:1.5);
  g.block(materialKey,x-width*.4,y+depth*.35-(i+1)*step,z,width*.8,step+.3,h,up?1.08:.98-i*.085);
 }
 for(const sign of [-1,1]){
  const edge=x+sign*width*.44;
  for(let i=0;i<8;i++){
   const h=up?(i+1)*(wood?3:4):(8-i)*(wood?1:1.5);
   g.block(materialKey,edge-4,y+depth*.35-(i+1)*step,z,8,step+.4,h+12,.91);
  }
  const fy=y+(up?-depth*.59:depth*.29);
  const plinth=up?(wood?34:42):(wood?19:23);
  panel(pass,wood?'lantern':'brazier',edge,fy,z+plinth,wood?14:22,wood?18:36);
  g.light(edge,fy,z+53,.86);
 }
 const back=y-depth*.65;
 for(const side of [-1,1])panel(pass,stairArt(o),x,back+side*2,z,width,wood?62:93);
 g.labels.push({x,y,h:wood?63:82,stairs:true,text:(up?'▲  Stairs up':'▼  Stairs down')+(o.locked?' · Sealed':'')});
}
