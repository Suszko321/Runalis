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
 if(s.crown)roofLandmark(m,s.crown,-d/2,peak);
 else if(type==='chapel'||type==='spire'||type==='watchtower'){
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

// The long-distance identifier is part of the roof structure. Its bearing,
// base and height are identical from the trail and from inside the yard.
function roofLandmark(m,kind,y,peak){
 const stone=5,iron=1,brass=6,glass=7;
 const tube=(mat,x,z,r,R,h,light=1)=>m.tube(mat,x,y,peak+z,r,R,h,8,light);
 const finial=(x,z,h)=>{
  tube(iron,x,z,23,12,h*.32,1.15);
  tube(iron,x,z+h*.32,13,1,h*.68);
  tube(brass,x,z+h-3,3,1,15);
 };
 if(kind==='choir'){
  for(const side of [-1,1]){
   const x=side*44,h=side<0?95:142;
   tube(stone,x,-58,21,15,h+58);
   tube(brass,x,h-8,17,19,9);
   finial(x,h,82);
  }
  return;
 }
 tube(stone,0,-39,39,28,84);
 tube(iron,0,40,30,38,9);
 tube(brass,0,49,37,34,4);
 if(kind==='dial'){
  for(const angle of [0,Math.PI*.5]){
   const at=(theta,r)=>m.pos(Math.cos(angle)*Math.cos(theta)*r,y+Math.sin(angle)*Math.cos(theta)*r,peak+112+Math.sin(theta)*r);
   for(let j=0;j<24;j++){
    const a=j*Math.PI/12,b=a+Math.PI/12;
    m.face(brass,at(a,60),at(b,60),at(b,54),at(a,54),1.3);
   }
  }
  tube(brass,0,51,6,3,133);
  tube(glass,0,95,7,19,17,1.55);
  tube(glass,0,112,19,7,17,1.6);
 }else if(kind==='crown'){
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,x=28*Math.sin(a),v=y+28*Math.cos(a);
   m.tube(iron,x,v,peak+50,12,1,88+31*Math.sin(i*3.8),5,1,x*.54,(v-y)*.54);
  }
  tube(glass,0,53,14,5,61,1.46);
 }else if(kind==='needle'){
  tube(stone,0,53,33,22,93);
  tube(brass,0,146,22,30,11);
  tube(glass,0,157,19,10,44,1.4);
  finial(0,201,132);
 }else{
  const bell=kind==='bell';
  for(const dx of [-25,25])for(const dy of [-20,20])m.box(iron,dx,y+dy,peak+51,8,8,80);
  tube(iron,0,129,41,37,7);
  if(bell){
   tube(brass,0,72,29,19,14);tube(brass,0,86,18,13,30);
   tube(brass,0,116,13,6,13);tube(iron,0,62,5,4,25);
   tube(iron,0,136,48,13,46);tube(brass,0,182,9,2,25);
  }else{
   tube(glass,0,54,16,19,75,1.65);
   tube(brass,0,136,37,21,13);finial(0,149,76);
  }
 }
}
