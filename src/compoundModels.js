import {model} from './worldMesh.js';
import {floorHeight} from './surfaceElevation.js';
import {landmarkBuilding} from './landmarkModels.js';

export function renderCompound(s,env){
 const {x,y,type,width:w,depth:d}=s;
 const {world,pass,panel,light,block,stone}=env;
 const z=floorHeight(world,x,y);
 if(s.structure){
  landmarkBuilding(pass,{...s,type:type==='house'?'lodge':type,court:{half:w*.535,back:0}},
   {...env,z});
  return;
 }
 const m=model(pass,x,y,z,type==='border'?Math.PI*.5:0,1,true);
 const half=Math.max(51,w*.44);
 const base=(u,v)=>floorHeight(world,x+u,y+v)-z;
 function post(u,v,h,b,material=5){
  const bottom=base(u,v)-9;
  m.box(material,u,v,bottom,b,b,h-bottom);
  m.box(material,u,v,h-4,b+6,b+6,6,1.15);
 }
 function arch(r,h,mat=5){
  for(const side of [1,-1]){
   post(r*side,0,h,23,mat);
   for(let k=0;k<3;k++)m.box(mat,side*(r-12-k*8),0,h-30+k*9,11,21,32-k*9);
  }
  m.box(mat,0,0,h,r*2+30,23,17);
 }
 function canopy(r,h,v){
  for(const side of [-1,1]){
   const edge=side*(r+8);
   const top=m.pos(0,v-40,h+32),end=m.pos(0,v+40,h+32);
   m.face(type==='shelter'?3:0,top,end,m.pos(edge,v+40,h),m.pos(edge,v-40,h),side<0?.81:1,1);
   for(const j of [-32,32])post(side*r,v+j,h,9,0);
  }
  m.box(0,0,v,h+28,7,84,6);
  if(s.id==='site-orchard-infirmary'){
   // A windbreak behind the beds and striped eaves leave the front open.
   for(const side of [-1,1]){
    m.box(0,0,v+side*32,h-6,r*2,6,7);
    m.box(3,(r+6)*side,v,h-10,3,80,11);
    m.box(2,(r+6)*side,v,h-10,4,81,2);
    m.tube(0,side*r,v+32,h-28,4,4,26,4,.9,-side*28,0);
    m.tube(0,side*r,v+32,h-3,4,4,31,4,.9,-side*r,0);
   }
   m.box(2,0,v-32,12,2*r,3,h-16,.84);
   m.box(3,0,v-30,20,21,2,h-28);
   m.box(6,0,v-28,39,3,2,20);
   m.box(6,0,v-28,50,13,2,3);
  }
 }
 function wheel(cx,cy,h,r,sails){
  const n=sails?4:12;
  m.box(1,cx,cy,h-5,10,26,10);
  const at=(a,R,w)=>m.pos(cx+Math.cos(a)*R-Math.sin(a)*w,cy,h+Math.sin(a)*R+Math.cos(a)*w);
  for(let i=0;i<n;i++){
   const a=Math.PI*2*i/n+.42,b=a+Math.PI*2/n;
   m.face(0,at(a,0,-3),at(a,r,-3),at(a,r,3),at(a,0,3));
   if(sails)m.face(2,at(a,18,0),at(a,r,0),at(a,r,16),at(a,18,11));
   else{
    m.face(0,at(a,r-4,0),at(b,r-4,0),at(b,r+4,0),at(a,r+4,0));
    m.box(0,cx+Math.cos(a)*r,cy,h+Math.sin(a)*r,7,19,7);
   }
  }
 }
 switch(type){
  case 'mill':case 'windmill':
   canopy(74,93,-38);
   m.tube(5,0,-60,-10,51,39,150,10,.9);
   m.tube(1,0,-60,140,49,2,59,10);
   panel(8,x,y-7,z,58,78);
   if(type==='windmill')wheel(0,4,128,77,true);
   else wheel(81,0,46,45,false);
   break;
  case 'wheel':wheel(0,0,42,45,false);break;
  case 'aqueduct':case 'arch':case 'border':
   arch(type==='border'?137:w/2,126);
   for(const side of [-1,1])m.box(5,0,side*11,142,w+20,6,17);
   break;
  case 'watch':
   post(-56,-29,109,42);
   m.tube(5,-56,-29,105,30,35,26,8);
   m.tube(1,-56,-29,131,38,1,49,8);
   panel(4,x-56,y-5,z+43,23,51);
   break;
  case 'sluice':case 'landing':case 'pier':
   arch(half,92,0);
   for(const side of [-1,1]){
    post(half*side,-39,58,15,0);
    m.box(6,half*side,0,65,28,28,4);
    m.box(7,half*side,0,70,11,11,16,1.53);
    light(x+half*side,y,z+76,.65);
   }
   if(type==='sluice')wheel(half+16,19,56,32,false);
   break;
  case 'obelisk':
   m.tube(1,0,0,-11,w*.3,w*.21,w*1.39,5,1.35);
   m.tube(1,0,0,w*1.39-11,w*.21,0,w*.54,5);
   break;
  case 'orrery':
   post(0,-41,42,34);
   for(let j=0;j<3;j++)for(let i=0;i<18;i++){
    const a=i*Math.PI/9;
    m.box(6,Math.cos(a)*32*Math.cos(j),-41+Math.cos(a)*32*Math.sin(j),74+Math.sin(a)*32,6,6,7);
   }
   m.tube(7,0,-41,67,8,6,14,8,1.5);break;
  case 'bell':
   arch(42,129,0);
   m.tube(6,0,0,72,27,14,41,9);
   m.tube(6,0,0,113,15,5,18,9);
   m.tube(1,0,0,63,5,5,21,6);
   break;
  case 'memorial':case 'ruin':
   for(const side of [-1,1]){
    post(side*55,-32,81+side*14,24);
    m.box(5,side*48,-32,79+side*14,54,28,12);
   }
   block(stone,x-25,y-63,z-16,50,27,43,.9,true,true);break;
  case 'shelter':case 'barn':case 'camp':canopy(half,86,-35);break;
 }
}
