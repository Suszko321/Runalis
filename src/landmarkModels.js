import {orchardGable} from './orchardModels.js';
import {model} from './worldMesh.js';

// Keep the silhouette and material of the field atlas, but build every side.
// The southern opening faces the existing court. Entrances stay in the court.
export function landmarkBuilding(pass,s,scene){
 const {panel,texture,block,stone,z,light}=scene;
 const {x,width:w,type}=s,y=s.y+s.court.back;
 const cave=['mine','hollow','cavern'].includes(type);
 const timber=['barn','lodge','pavilion','tavern','mill','fishery','greenhouse'].includes(type);
 const fort=['fortress','watchtower','chapel','spire'].includes(type);
 const r=s.court.half*.93,d=s.depth||Math.max(34,w*.23);
 const material=timber?'oak-frame':stone;
 const h=w*(fort?.54:timber?.355:.416);
 const m=model(pass,x,y,z,0,1,true);
 const box=(u,v,k,b,l,a,shade=1)=>block(material,x+u-b/2,y+v-l/2,z+k,b,l,a,shade,true,true);
 const mouth=Math.min(34,r*.46);
 if(cave){
  // Two shoulders of split rock carry a lintel above the dark opening.
  for(const side of [-1,1]){
   for(let i=0;i<3;i++){
    const a=side*(mouth+14+i*(r-mouth)*.34),rad=(r-mouth)*.32;
    m.tube(type==='hollow'?4:5,a,-8,-6,rad+6,rad,93-i*14,7,.82,-side*9,-4);
   }
   m.box(0,side*mouth,7,0,10,9,72);
   panel(6,x+side*(mouth+9),y+13,z+28,16,35,0,1.35);
  }
  m.tube(5,0,-11,65,mouth+29,mouth*.62,35,7,.79);
  m.box(0,0,9,66,mouth*2+22,13,10);
  m.box(1,0,-11,0,mouth*2+5,8,71,.47);
  if(type==='mine')for(const side of [-1,1])m.box(1,side*11,39,1,3,77,3);
  return;
 }
 const half=s.court.half;
 const orchard=s.id==='ashenOrchardCellarEntrance';
 const eave=h-2,peak=h+w*(type==='barn'||type==='chapel'?.32:.203);
 const open=type==='pavilion'||type==='sanctuary'||type==='fishery';
 if(!open){
  box(0,-d+5,-5,2*r,10,h+5,.87);
  for(const side of [-1,1]){
   box(side*(r-5),-d/2,-4,10,d,h+5,.96);
   box(side*(r+mouth)/2,-3,-4,r-mouth,12,h+5,.97);
   if(timber)for(let i=1;i<4;i++)m.box(0,side*(mouth+(r-mouth)*i/4),5,1,4,5,h);
   panel(1,x+side*(mouth+r)/2,y+5,z+h*.34,Math.min(24,r-mouth-3),h*.42,0,1.32);
   panel(1,x+side*(r+1),y-d/2,z+h*.36,20,h*.39,1,1.14);
   panel(1,x+side*r*.49,y-d-1,z+h*.3,22,h*.44,0,1.26);
  }
  box(0,-3,h*.8,mouth*2+3,13,h*.22,.82);
  m.box(1,0,-9,0,mouth*2,6,h*.84,.48);
  panel(8,x,y-5,z,2*mouth,h*.8);
 }
 for(const side of [-1,1]){
  for(const v of [0,-d])box(side*(r-3),v,-4,13,14,h+10,1.15);
  box(side*(mouth+3),5,0,9,9,h+2,1.08);
  const a=x+side*(r+8),F=y+13,B=y-d-9;
  if(orchard&&side>0){
   m.face(1,m.pos(0,-d-9,peak),m.pos(0,13,peak),m.pos(r+8,13,eave),m.pos(r+8,-d-9,eave),.54);
  }else texture(type==='greenhouse'?'slabs':'roof-tiles')?.face([x,B,z+peak],[x,F,z+peak],[a,F,z+eave],[a,B,z+eave],0,0,d/71+.35,r/80,side<0?.79:1,1);
  const gable=side<0?B:F;
  texture(material)?.face([x,gable,z+peak],[x,gable,z+peak],[x+r+8,gable,z+eave],[x-r-8,gable,z+eave],0,0,r/52,w/350,1,1);
  box(side*r,-d/2,h-6,11,d+21,12,1.16);
  if(fort){
   const cap=h+(type==='fortress'?56:26),tx=side*(half-8),R=Math.max(13,r*.23);
   m.tube(5,tx,0,-2,R,R,cap,8,.9);
   m.tube(5,tx,0,cap-6,R+1,R+5,11,8,1.11);
   m.tube(1,tx,0,cap+5,R+6,1,h*.47,8,1.15);
   panel(4,x+tx,y+R+2,z+cap*.36,26,cap*.56);
  }
 }
 if(orchard)orchardGable(m,{r,d,eave,peak});
 m.box(1,0,-d*.5,peak-1,8,d+28,6);
 if(type==='chapel'||type==='spire'||type==='watchtower'){
  m.tube(5,0,-d*.55,peak-25,r*.38,r*.33,w*.28,8);
  m.tube(1,0,-d*.55,peak-25+w*.28,r*.45,0,w*(type==='spire'?.49:.28),8);
 }else if(type==='observatory'){
  for(let j=0;j<7;j++)m.tube(6,0,-d/2,peak-21+j*7,44-j*j*.75,44-(j+1)**2*.75,7,12,.86);
  m.tube(1,0,-d/2,peak+9,7,9,38,8,1,41,12);
 }else if(type==='mill'){
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   m.tube(0,0,24,h*.68,4,7,Math.sin(a)*h*.68,6,1,Math.cos(a)*h*.68,0);
  }
 }else if(type==='tavern'||type==='lodge'){
  box(-r*.6,-d*.73,h,20,21,peak-h+18,.82);
 }
 light(x,y+14,z+45,.73);
}
