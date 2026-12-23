import {model} from './worldMesh.js';
import {material,sceneryRects} from './highlandArt.js';

// A pollarded fruit tree. Three low, crooked leaders carry the same pixel
// foliage as the surrounding woodland. Bearings stay fixed through an orbit.
export function orchardTree(pass,x,y,z,height,cover,near,restored){
 const seed=(x*17+y*31)%137;
 const {pos,image,tube}=model(pass,x,y,z,seed*.13,height/122,false,cover);
 const sheet=material('scenery'),[u,v,w,h]=sceneryRects.oak;
 tube(4,0,0,-6,14,7,46,7,.83,6,-3);
 tube(4,6,-3,39,7,3,43,6,.89,-10,6);
 for(let k=0;k<4;k++){
  const a=k*1.57+.28,c=Math.cos(a),s=Math.sin(a);
  const reach=k===3?13:33+5*Math.sin(seed+k),rise=k===3?50:26+9*Math.cos(k+seed);
  const X=c*reach,Y=s*reach,Z=45+rise;
  tube(4,4,-2,36,6,3,rise,5,.87,X-4,Y+2);
  tube(4,X,Y,Z-10,3.5,.7,21,4,.96,-s*12,c*12);
  if(near)tube(4,c*22,s*22,-3,4,5,25,4,.72,3-c*22,-2-s*22);
  // Fold a crown around each fork. The charred lower branches show
  // beneath it, with a few heavy fruits still hanging from the tips.
  const limb=(r,t,b)=>pos(X+c*r-s*t,Y+s*r+c*t,Z+b);
  const shade=(restored?1.16:.69)+.09*Math.sin(a+seed);
  image(sheet,[u,v,w,h*.48],limb(-31,-9,30),limb(31,9,30),limb(31,6,-12),limb(-31,-5,-12),shade);
  image(sheet,[u,v,w,h*.44],limb(6,-29,27),limb(-5,29,27),limb(-7,26,-9),limb(5,-26,-9),shade*.92);
  if(near||k%2===0){
   for(const j of (near?[0,1]:[0])){
    const px=X-s*j*10,py=Y+c*j*10,pz=Z-16+j*6;
    tube(4,px,py,pz,.65,.65,14,4);
    tube(3,px,py,pz-3,1.6,3,2.5,6,1.06);
    tube(3,px,py,pz-.5,3,1.6,3,6,1.32);
   }
  }
 }
}

// Each tile spans the channel east-west. The supports are fitted to the
// wet edges by the terrain renderer, so the walking surface stays level.
export function millracePlanks(pass,x,y,z){
 const {box}=model(pass,x,y,z,0,1,true);
 box(0,16,16,-6,32,32,5,.64);
 for(let i=0;i<4;i++){
  const light=.84+.14*Math.sin(x*.3+y*.5+i*41);
  box(0,i*8+4,16,-2,7.55,32,2.5,light);
 }
}

function waterGate(m,lit){
 const {box,tube,pos,face}=m;
 box(5,0,0,-3,49,25,11);
 for(const side of [-1,1]){
  box(5,side*19,0,6,10,22,37);
  box(1,side*19,0,32,12,24,4);
 }
 for(let j=0;j<5;j++)box(0,0,0,8+6*j,30,6,5.5,.83);
 box(5,0,0,42,52,25,7);
 box(lit?7:6,0,8,23,6,23,6);
 // Eight control marks and a missing ninth tooth on the handwheel.
 const point=(j,r,y)=>pos(r*Math.cos(j*.698),y,25+r*Math.sin(j*.698));
 for(let j=0;j<9;j++){
  face(1,point(j,16,16),point(j+1,16,16),point(j+1,16,19),point(j,16,19));
  face(6,point(j,16,19),point(j+1,16,19),point(j+1,12,19),point(j,12,19));
  if(j!==6)face(lit?7:6,point(j-.14,13,19),point(j+.14,13,19),point(j+.22,2,19),point(j-.22,2,19));
 }
 if(lit)tube(7,0,0,49,5,2,13,6,1.34);
}

function roots({tube},heart,time){
 tube(4,0,0,-3,17,7,heart?33:46,7,.68,4,0);
 for(let i=0;i<6;i++){
  const X=Math.cos(i*1.047),Y=Math.sin(i*1.047);
  tube(4,32*X,32*Y,-2,3,7,15+(i%2)*8,5,.75,-26*X,-26*Y);
  tube(4,7*X,7*Y,13,6,1,22+Math.sin(i*7)*9,5,.93,X*10,Y*10);
 }
 const pulse=1.4+.42*Math.sin(time*3);
 tube(heart?3:6,3,0,21,9,5,15,7,pulse);
 if(heart)tube(3,3,0,35,6,1,11,6,pulse,-4,0);
}

function supper({box,tube}){
 for(const s of [-1,1])for(const t of [-1,1]){
  box(0,25*s,13*t,-3,5,5,30);
  tube(2,16*s,10*t,28,4,7,4,7,1.19);
  tube(0,16*s,10*t,32,6,6,.8,7,.6);
 }
 box(0,0,0,24,63,36,4);
 box(3,0,0,28,19,38,1);
 for(const s of [-1,1])box(3,0,18*s,14,19,2,15);
 tube(6,0,0,29,4,4,13,6,.83);
 box(6,17,6,33,2,14,1);
}

function medicalCamp(m,type){
 const {tube,box}=m;
 if(type==='washBasin'){
  tube(0,0,0,-3,12,16,23,10);
  for(const h of [5,17])tube(1,0,0,h,h===5?14:16,h===5?14:16,3,10);
  tube(1,0,0,23,14,14,1,10,1.48);
  box(2,13,0,13,5,12,12);
 }else if(type==='infirmaryCot'){
  for(const u of [-1,1])for(const v of [-1,1])box(0,u*15,v*24,-3,4,4,22);
  box(0,0,0,14,35,54,4);
  box(2,0,0,18,34,52,6);
  box(2,0,-18,24,29,13,5,1.23);
  box(3,0,9,24,36,31,2,.88);
  box(2,0,-4,26,37,3,1);
 }else if(type==='warningBell'){
  for(const s of [-1,1]){
   box(0,s*17,0,-3,6,7,68);
   box(5,s*17,0,-3,12,14,14);
  }
  box(0,0,0,62,48,9,6);
  tube(1,0,0,53,2,2,10);
  tube(6,0,0,34,10,6,21,8);
  tube(6,0,0,31,14,10,4,8,1.14);
  tube(1,0,0,26,3,2,8);
 }else{
  box(0,0,0,-2,4,4,62);
  box(0,0,0,55,36,4,4);
  for(const u of [-12,-4,4,12]){
   const h=19+(u+12)%15;
   box(u===-4?3:2,u,0,56-h,5,5,h);
  }
 }
}

// Investigation models sit at their actual interaction points. A small
// beeswax taper identifies unread evidence even when viewed from behind.
export function drawOrchardDetail(pass,g,o,z,time,near){
 const {x,y,orchardArt:type}=o;
 if(type==='diseasedOrchardTree'){
  g.prop(o.restored?'graft':'orchard',x,y,z,133*o.scale,125*o.scale);
  return true;
 }
 const m=model(pass,x,y,z),{box,tube}=m;
 switch(type){
  case 'infirmaryCot':case 'washBasin':case 'prayerRibbons':case 'warningBell':
   medicalCamp(m,type);break;
  case 'fence':
   for(const u of [-62,0,62])box(0,u,0,-6,6,7,37);
   for(const h of [8,21])box(4,0,0,h,128,5,5);
   break;
  case 'freshGrave':
   tube(4,0,2,-4,17,12,7,8,.72);
   box(5,0,-11,-2,19,7,26);
   box(5,0,-11,24,14,7,4);
   box(6,0,-7,16,9,1,2);
   break;
  case 'freshGraves':
   tube(1,0,0,-1,8,8,5,7);
   for(const i of [-4,0,4])tube(2,i,0,4,1.7,1.7,7+i,5);
   break;
  case 'burnPit':
   tube(1,0,0,-4,23,20,7,9,.65);
   g.prop('camp',x,y,z+2,37,24);break;
  case 'rootPulse':case 'keeperHeart':roots(m,type==='keeperHeart',time);break;
  case 'familyTable':supper(m);break;
  case 'childsToy':
   for(const i of [-6,6])for(const j of [-3,3]){
    box(0,i,j,3,3,2,8);
    box(1,i,j,0,5,4,5);
   }
   box(2,0,0,9,19,7,7);
   box(0,6,0,14,5,6,9);
   box(2,9,0,19,10,6,5);
   box(3,-1,0,14,8,9,3);break;
  case 'deadHealers':
   for(const i of [-1,1]){
    box(2,i*12,i*4,0,16,40,8,.76);
    box(3,i*12,i*4,6,17,5,3);
    tube(2,i*12,i*26,0,7,5,10,7,.82);
   }
   break;
  case 'burnedLedger':case 'act1OrchardPurificationRecord':
   box(type==='burnedLedger'?0:5,0,0,-3,32,23,25);
   box(3,0,0,22,26,17,3);
   for(const i of [-6,6]){
    box(2,i,0,25,11,16,1,1.25);
    if(near)for(let j=-4;j<=4;j+=4)box(1,i,j,26,8,1,.4);
   }
   break;
  case 'lastDawnSatchel':
   box(0,0,0,-1,30,13,17);
   box(3,0,2,10,31,15,8);
   for(const i of [-9,9])box(1,i,1,0,4,18,19);
   box(6,0,10,10,5,2,5);break;
  case 'missingFoundation':
   for(const i of [-1,1]){
    box(5,9*i,0,-3,16,29,11+i*2);
    box(5,14*i,-10,6,12,8,12+i*4);
   }
   box(6,0,0,4,2,27,2);break;
  case 'ancientSluice':waterGate(m,o.lit);break;
  case 'rotIrrigation':case 'blackIrrigation':
   box(5,0,0,-5,59,32,10);
   for(const i of [-13,13])box(5,0,i,4,59,6,7);
   box(1,0,0,5,58,20,2,o.cleansed?1.55:.52);
   for(let j=0;j<3;j++)box(o.cleansed?2:3,(time*13+17*j)%48-24,5*j-5,7,9,1,1);
   break;
  default:return false;
 }
 if(o.kind==='poiInvestigation'&&!o.inspected){
  const X=type==='familyTable'?35:type==='blackIrrigation'?-32:22;
  tube(1,X,10,-2,5,4,7,6);
  tube(2,X,10,4,2,2,10,6,1.3);
  tube(7,X,10,14,2.2,0,7+Math.sin(time*6),5,1.68);
  if(near)g.light(x+X,y+10,z+20,.43);
 }
 return true;
}

// Dark framing over the cellar gable, the torn Covenant pennant and
// a collapsed eastern roof. Keep the surviving shell behind the rafters.
export function orchardGable(m,{r,d,eave,peak}){
 const {pos,face,box,tube}=m;
 const beam=(x,y,z,w,l,h)=>box(0,x,y,z,w,l,h,.66);
 beam(0,15,eave-4,r*2+17,6,9);
 beam(0,15,eave,8,7,peak-eave);
 for(const sign of [-1,1]){
  tube(0,sign*(r+9),16,eave-3,5,5,peak-eave+6,4,.64,-sign*(r+9),0);
  tube(0,0,17,eave,4,4,27,4,.81,sign*35,0);
  beam(sign*29,15,eave,5,6,peak-eave-22);
 }
 // Recessed loft shutter with two wrought straps.
 box(1,0,20,eave+4,29,4,31,.59);
 for(const x of [-9,-3,3,9])box(0,x,23,eave+4,5,3,28,.82);
 for(const h of [9,26])box(1,0,25,eave+h,28,2,3);
 box(0,-r+7,14,eave-6,32,5,5);
 face(3,pos(-r-4,17,eave-5),pos(-r+16,17,eave-5),pos(-r+16,20,17),pos(-r-4,21,11));
 box(6,-r+6,21,36,2,1,15);
 box(6,-r+6,21,44,10,1,2);
 // A blackened break in the tiles and a chimney with a missing cap.
 for(let i=0;i<5;i++){
  const end=(r+9)*(.9-.11*(i%3));
  const Z=peak-end*(peak-eave)/(r+8);
  tube(0,end,7-i*13,Z+3,4,4,peak-Z,4,.59,-end,0);
 }
 box(5,r*.71,-d*.73,eave-4,21,22,53,.71);
 box(5,r*.71,-d*.73,eave+47,25,25,6);
 box(5,r*.71-5,-d*.73,eave+53,12,15,7,.79);
 for(let i=0;i<4;i++){
  const x=r+4-i*8;
  tube(4,x,16,-3,8,4,31+i*5,6,.64,i*6-3,2);
  tube(4,x+i*6-3,18,27+i*5,4,1,29+i*8,5,.78,i%2?15:-13,-3);
 }
}
