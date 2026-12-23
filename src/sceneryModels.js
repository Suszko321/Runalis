import {orchardTree} from './orchardModels.js';
import {model,crossed} from './worldMesh.js';
import {material,estateRects,sceneryRects} from './highlandArt.js';

import {wagonBearing} from './worldContacts.js';
const tau=Math.PI*2;

// The narrow dimension is along x, with a pair of shafts projecting
// toward the hitch. Wheels turn in the y/z plane, on two iron axles.
function wagon(m,detail){
 const {pos,face,box}=m;
 box(0,0,0,33,58,95,7);
 for(const sign of [-1,1]){
  box(0,sign*28,0,39,4,95,18);
  box(0,0,sign*45,39,54,4,13);
  for(const y of [-45,0,45])box(1,sign*30,y,32,3,4,30);
  box(0,sign*14,59,26,4,66,5);
  box(1,sign*14,89,25,5,6,7);
 }
 box(0,0,78,27,31,3,3);
 for(const y of [-31,31]){
  box(1,0,y,16,81,6,6);
  for(const sign of [-1,1]){
   const x=sign*34,n=detail?14:8;
   const p=(a,r,side)=>pos(x+sign*side,y+r*Math.cos(a),19+r*Math.sin(a));
   for(let k=0;k<n;k++){
    const a=k*tau/n,b=(k+1)*tau/n;
    face(1,p(a,19,-3),p(b,19,-3),p(b,19,3),p(a,19,3),1.13+.2*Math.sin(a));
    face(0,p(a,19,3),p(b,19,3),p(b,15,3),p(a,15,3),1.26);
    if(detail)face(0,p(a,16,3),p(b,16,3),p(b,16,-3),p(a,16,-3),.69);
    if(k%2===0||!detail)face(0,p(a-.075,16,1),p(a+.075,16,1),p(a+.3,2,1),p(a-.3,2,1),1.12);
   }
   box(0,x,y,15,10,8,8);box(6,x+sign*5,y,17,3,4,4);
  }
 }
 const arch=(a,y,r)=>pos(Math.cos(a)*r,y,56+Math.sin(a)*r*1.23);
 const n=detail?12:7;
 for(let k=0;k<n;k++){
  const a=k*Math.PI/n,b=(k+1)*Math.PI/n;
  const light=.75+.31*Math.sin(a)+.13*Math.cos(a);
  face(2,arch(a,-49,31),arch(a,49,31),arch(b,49,31),arch(b,-49,31),light);
  for(const y of (detail?[-49,-25,0,25,48]:[-49,48])){
   face(0,arch(a,y-1,32),arch(a,y+1,32),arch(b,y+1,32),arch(b,y-1,32),.84);
  }
  face(2,arch(a,-49,31),arch(b,-49,31),pos(0,-49,56),pos(0,-49,56),.73);
 }
 box(0,-10,25,48,25,26,23);box(0,13,31,48,18,20,15);
 box(3,-30,0,35,3,32,20);box(1,26,48,58,9,8,14);box(7,26,49,60,10,8,10,1.7);
}

function signpost(m,name){
 const {pos,face,box,tube}=m;
 const board=name==='postings',banner=name==='standard';
 if(board){
  for(const dx of [-31,31])box(0,dx,0,-1,5,7,68);
  box(0,0,0,20,68,6,43);
  for(const side of [-1,1])face(0,pos(-40,0,75),pos(40,0,75),pos(40,side*18,62),pos(-40,side*18,62));
  for(const [x,z,w,h] of [[-22,36,14,20],[-5,27,17,25],[15,35,13,19],[26,25,7,15]]){
   box(2,x,3.7,z,w,1,h,1.25);
   for(let i=0;i<3;i++)box(4,x,4.5,z+h-5-i*3,w*(i===2 ? .42 :.7),1,1);
  }
  return;
 }
 tube(5,0,0,-1,10,7,6,6);
 box(0,0,0,2,6,7,69);box(6,0,0,69,7,7,3);
 if(banner){
  box(0,0,0,64,44,3,3);
  for(let i=0;i<6;i++){
   const x=i*5.8-17.4,t=(u,z)=>pos(u,4+2*Math.sin(u*.25),z);
   m.image(material('scenery'),[272+i*14,2852,14,170],t(x,64),t(x+5.8,64),t(x+5.8,12),t(x,12),1+.09*Math.sin(i));
  }
  return;
 }
 for(const [dir,z] of [[1,54],[-1,37]]){
  box(0,dir*7,0,z,33,6,12,1.4);
  for(const y of [-3,3]){
   const end=dir*23;
   face(0,pos(end,y,z+12),pos(dir*31,y,z+6),pos(dir*31,y,z+6),pos(end,y,z),1.33);
   box(6,0,y,z+5,2,2,2);
   for(const j of [0,1])box(2,dir*12,y,z+4+4*j,j?14:10,1,1);
  }
  for(const k of [0,12])face(0,pos(dir*23,-3,z+k),pos(dir*23,3,z+k),pos(dir*31,3,z+6),pos(dir*31,-3,z+6));
 }
}

function lantern(m){
 const {tube,box}=m;
 tube(5,0,0,-1,12,8,8,7);box(0,0,0,4,6,6,86);
 box(0,12,0,80,38,5,6);box(1,24,0,65,2,2,16);
 tube(1,24,0,62,9,3,6,6);tube(7,24,0,46,5,6,16,6,1.52);
 tube(1,24,0,43,6,9,4,6);
 for(const dx of [-5,5])for(const dy of [-5,5])box(1,24+dx,dy,45,1.5,1.5,19);
}
export const isTreeProp=name=>name==='pine'||name==='oak'||name==='snag'||name==='orchard'||name==='graft';
function tree(pass,image,name,x,y,z,w,h,seed,near,cover){
 // Faceted trunks, buttress roots and splayed boughs carry fixed, folded
 // leaf clusters. Seed every bearing from the tree location, never yaw.
 const m=model(pass,x,y,z,seed,h/210,false,cover);
 const pine=name==='pine',barren=name==='snag',rect=sceneryRects[name];
 const r=pine?8:13;
 m.tube(4,0,0,-2,r*1.45,r,24,6);
 m.tube(4,0,0,20,r,4,pine?146:94,7,.9,5,0);
 if(near){
  for(let j=0;j<5;j++){
   const a=j*tau/5,X=Math.cos(a),Y=Math.sin(a);
   m.tube(4,25*X,25*Y,-3,5,5,25,4,.92,-23*X,-23*Y);
   if(!pine)m.tube(4,3,0,55+j*5,6,2,41,4,.86,40*X,40*Y);
  }
 }
 if(!image)return;
 const [u,v,a,b]=rect;
 const extent=w*210/h/2;
 const count=near?6:4;
 for(let j=0;j<count;j++){
  const theta=j*tau/count,cos=Math.cos(theta),sin=Math.sin(theta);
  const adj=(j%2 ? .92 : 1),side=j%2;
  const at=(d,z,twist)=>m.pos(d*cos-twist*sin,d*sin+twist*cos,z);
  const source=side?[u+a/2,v,a/2,b]:[u+a/2,v,-a/2,b];
  // Keep root tips on the floor and the tip above the crown.
  if(!near){
   m.image(image,source,at(0,210*adj,0),at(extent,210*adj,8),at(extent,-1,-6),at(0,-1,0),.94);
   continue;
  }
  const split=pine ? .73 :barren ? .74 :.64;
  const middle=210*(1-split);
  m.image(image,[source[0],v,source[2],b*split],at(0,210*adj,0),at(extent*adj,210*adj,15),at(extent,middle,-12),at(0,middle,0),.86+.13*Math.sin(theta));
  m.image(image,[source[0],v+b*split,source[2],b*(1-split)],at(0,middle,0),at(extent,middle,-12),at(extent,-1,8),at(0,-1,0),.89);
 }
}

function fire(pass,m,x,y,z,w,h,kind){
 const scale=h/62;
 if(kind==='camp'){
  for(let j=0;j<9;j++)m.tube(5,25*Math.cos(tau*j/9),25*Math.sin(tau*j/9),-1,9,7,9,5);
  m.tube(1,0,0,0,23,21,6,8);
 }else{
  m.tube(5,0,0,-1,11,9,7,6);m.tube(1,0,0,5,7,5,21,7);
  m.tube(1,0,0,24,5,13,8,8);m.tube(6,0,0,31,14,13,2,8);
 }
 const base=kind==='camp'?5:33;
 m.tube(7,0,0,base,10,4,8,6,1.5);
 const time=performance.now()/1000;
 crossed(pass,material('scenery'),[562,1027,44,82],x,y,z+base*scale,w*.61,(62-base)*scale*(1+.075*Math.sin(time*11+x)),.7,1.5,.89,3);
}

export function ferry(pass,o,z){
 // Use the walkable 4 by 6 deck. Keep the port gangway open.
 const m=model(pass,o.x+(o.landingShip?0:48),o.y,z);
 const {box,tube,pos,face}=m;
 box(0,0,0,-5,128,192,5.2,.93);
 for(const side of [-1,1]){
  for(const d of [-1,1]){
   const a=pos(0,side*128,9),b=pos(64*d,side*96,1);
   face(0,pos(0,side*96,0),b,a,a,.91);
   face(0,a,b,pos(64*d,side*96,-5),pos(0,side*128,-5));
   face(1,a,b,pos(64*d,side*96,18),pos(0,side*128,29));
   face(6,pos(0,side*128,29),pos(64*d,side*96,18),pos(64*d,side*96,21),pos(0,side*128,32));
  }
  for(let j=-3;j<=3;j++){
   if(side<0&&[0,1].includes(j))continue;
   box(0,side*64,j*28,0,5,5,23);
  }
  tube(0,54*side,-74,0,5,3,122,7);
  box(0,side*52,-74,106,25,3,4);
 }
 for(const [x,a,b] of [[64,-96,96],[-64,-96,-28],[-64,56,96]]){
  box(0,x,(a+b)/2,16,6,b-a,5);
  box(1,x,(a+b)/2,0,6,b-a,6);
 }
 box(0,0,-74,85,115,7,6);
 for(let i=0;i<8;i++){
  const bend=i=>pos(i*13.5-54,-74+13*Math.sin(i*Math.PI/8),39);
  face(2,pos(i*13.5-54,-74,86),pos((i+1)*13.5-54,-74,86),bend(i+1),bend(i),.78+Math.sin(i*.45)*.23);
 }
}

export function gateDepth(pass,x,y,z,w,h,fence=false){
 const m=model(pass,x,y,z),{box,tube}=m;
 if(fence){
  for(let j=-4;j<=4;j++){
   const k=j*w/9;
   box(1,k,-2,0,3,4,54);
   tube(1,k,-2,54,4,0,9,4);
  }
  for(const k of [12,46])box(1,0,-2,k,w,6,4);
  return;
 }
 for(const sign of [-1,1]){
  const x=sign*w*.39;
  box(5,x,-14,0,w*.149,32,h*.78,.84);
  for(const q of [0,.12,.71])box(5,x,-14,h*q,w*.18,37,h*.071,.99);
  tube(1,x,-14,h*.78,w*.111,1,h*.22,6,.85);
 }
 box(5,0,-16,h*.68,w*.78,28,h*.14,.76);
 box(5,0,-16,h*.82,w*.79,34,5);
 for(const side of [-1,1])for(let j=0;j<3;j++){
  box(5,side*w*(.3-.041*j),-16,h*(.53+.05*j),w*.09,28,h*.055,.78+j*.09);
 }
}

function structure(m,name,sheet,rect,w,h){
 const {box,pos,face}=m;
 const roof=name==='tent'||name==='canopy'||name==='trade';
 const stone=name==='shrine';
 const depth=w*(stone ? .49 : .68);
 if(roof||stone||name==='cottage'){
  const eave=h*(roof ? .61 : .51);
  if(!roof||name==='tent')box(stone?5:name==='tent'?2:0,0,0,0,w*.76,depth,eave,.74);
  for(const s of [-1,1]){
   for(const d of [-1,1])box(stone?5:0,w*s*.39,depth*d*.49,0,w*.053,w*.053,eave);
   const x=w*.49*s,t=depth*.56;
   face(roof?3:1,pos(0,-t,h*.93),pos(0,t,h*.93),pos(x,t,eave),pos(x,-t,eave),s<0 ? .73 : .95);
   face(roof?3:0,pos(0,s*t,h*.93),pos(0,s*t,h*.93),pos(w*.49,s*t,eave),pos(-w*.49,s*t,eave));
  }
  if(name==='trade')box(0,0,0,0,w*.74,depth*.8,h*.24);
 }else if(name==='fence'||name==='oakDoors'){
  for(const s of [-1,1])box(0,s*w*.37,0,0,7,9,h*.95);
  for(const q of [.22,.63])box(0,0,0,h*q,w*.98,6,6);
  if(name==='oakDoors')box(0,0,0,0,w*.83,5,h*.84);
 }else return false;
 const f=name==='fence'||name==='oakDoors'?5:depth*.56+1;
 m.image(sheet,rect,pos(-w*.5,f,h),pos(w*.5,f,h),pos(w*.5,f,0),pos(-w*.5,f,0));
 return true;
}

export function sceneProp(pass,name,x,y,z,w,h,lum,near,cover){
 const estate=estateRects[name],sheet=material(estate?'estate':'scenery');
 const bearing=((Math.floor(x)*37+Math.floor(y)*17)%71)*.087;
 if(name==='orchard'||name==='graft')return orchardTree(pass,x,y,z,h,cover,near,name==='graft');
 if(isTreeProp(name))return tree(pass,sheet,name,x,y,z,w,h,bearing,near,cover);
 if(name==='cart')return wagon(model(pass,x,y,z,wagonBearing,h/110),near);
 if(['waypost','postings','standard'].includes(name))return signpost(model(pass,x,y,z,name==='standard'?0:.08,h/73),name);
 if(name==='lamp')return lantern(model(pass,x-10,y,z,0,h/90));
 if(name==='camp'||name==='fire')return fire(pass,model(pass,x,y,z,0,h/62),x,y,z,w,h,name);
 const rect=estate||sceneryRects[name];
 if(['fern','roses','crop','wheat','ivy','votive'].includes(name))return crossed(pass,sheet,rect,x,y,z-.5,w,h,bearing,lum);
 const m=model(pass,x,y,z),{box,tube,pos}=m;
 if(structure(m,name,sheet,rect,w,h))return;
 if(['gatehouse','arch','vault'].includes(name)){
  gateDepth(pass,x,y,z,w,h);
  m.image(sheet,rect,pos(-w*.5,6,h),pos(w*.5,6,h),pos(w*.5,6,0),pos(-w*.5,6,0),lum);
  return;
 }
 if(name==='well'){
  tube(5,0,0,-1,w*.37,w*.37,h*.36,10);
  tube(1,0,0,h*.36,w*.28,w*.28,1,10);
  for(const side of [-1,1]){
   box(0,w*.31*side,0,0,6,6,h*.83);
   m.face(0,pos(-w*.55,0,h),pos(w*.55,0,h),pos(w*.55,side*w*.4,h*.77),pos(-w*.55,side*w*.4,h*.77));
  }
  box(0,0,0,h*.7,w*.85,4,4);box(1,0,0,h*.38,1,1,h*.32);
  return;
 }
 if(['desk','seat','anvil','coffer','cargo','shelves','hearth','weapons','boiler','cot','log'].includes(name)){
  const open=['desk','seat','cot'].includes(name);
  const d=w*(name==='cot'?1.25:name==='shelves' ? .31 :.56);
  if(open){
   for(const a of [-1,1])for(const b of [-1,1])box(0,w*.41*a,d*.4*b,0,5,5,h*.44);
   box(0,0,0,h*.39,w,d,5);
   if(name==='seat')box(0,0,-d*.48,h*.44,w,4,h*.42);
   else if(name==='cot')box(2,0,0,h*.42,w,d,h*.15);
   else box(2,w*.1,0,h*.39+5,w*.45,d*.62,1);
  }else{
   const height=h*(name==='cargo' ? .68 :.9);
   box(name==='hearth'||name==='anvil'?5:0,0,0,-.5,w*.84,d,height);
   for(const side of [-1,1])box(1,side*w*.3,0,0,3,d+1,height+.7);
   m.image(sheet,rect,pos(-w/2,d*.5+1,h),pos(w/2,d*.5+1,h),pos(w/2,d*.5+1,0),pos(-w/2,d*.5+1,0),lum);
  }
  return;
 }
 if(['slate','rubble','fieldstone'].includes(name)){
  tube(5,0,0,-1,w*.46,w*.21,h*.77,7,1,-w*.09,0);
  tube(5,w*.29,w*.11,-1,w*.21,w*.09,h*.43,5,.88);
  return;
 }
 if(['tower','ruinTower','pier','beacon','effigy'].includes(name)){
  const r=Math.min(w*.38,h*.24);
  tube(5,0,0,-1,r,r*.78,h*.74,8);
  tube(5,0,0,h*.7,r*.9,r*.9,h*.07,8,1.2);
  tube(1,0,0,h*.77,r*.93,r*.08,h*.23,8);
  for(let j=0;j<4;j++){
   const a=j*Math.PI/2,p=(u,v)=>pos(u*Math.cos(a)-r*.88*Math.sin(a),u*Math.sin(a)+r*.88*Math.cos(a),v);
   m.image(sheet,rect,p(-w*.47,h),p(w*.47,h),p(w*.47,-1),p(-w*.47,-1),lum);
  }
  return;
 }
 return false;
}
