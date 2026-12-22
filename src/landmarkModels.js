import {model} from './worldMesh.js';
import {material} from './highlandArt.js';
import {landmarkRects} from './landmarkArt.js';

// Fold the atlas frontage around projecting bays and a recessed portal.
// The nave, roof, rear windows and flanking towers never reuse the entry.
export function landmarkBuilding(pass,s,scene){
 const {panel,texture,block,stone}=scene;
 const {x,width:w,type}=s,y=s.y+s.court.back;
 const rect=landmarkRects[type],art=material('landmarks');
 if(!rect||!art)return;
 const [u,v,a,d]=rect,h=w*d/a;
 const cave=['mine','hollow','cavern'].includes(type);
 const timber=['barn','lodge','pavilion','tavern','mill','fishery','greenhouse'].includes(type);
 const fort=['fortress','watchtower','chapel','spire'].includes(type);
 const radius=s.court.half*.9,depth=Math.max(24,Math.min(49,w*.174));
 const materialKey=cave?'crag':timber?'oak-frame':stone;
 const top=h*(fort ? .56 :cave ? .5 : .495);
 const m=model(pass,x,y,0);
 const outline=[[-.5,0],[-.37,.53],[-.25,.64],[-.17,.36],[-.115,.18],[.115,.18],[.17,.36],[.25,.64],[.37,.53],[.5,0]];
 for(let i=1;i<outline.length;i++){
  const [l,L]=outline[i-1],[r,R]=outline[i];
  const pt=(t,dep,z)=>m.pos(t*w,dep*depth+4,z);
  m.image(art,[u+(l+.5)*a,v,(r-l)*a,d],pt(l,L,h),pt(r,R,h),pt(r,R,0),pt(l,L,0),i%2?1:.95);
 }
 const rear=y-depth*.7;
 block(materialKey,x-radius,rear,0,radius*2,depth*.81,top,.85);
 if(cave){
  for(let i=-2;i<=2;i++){
   const r=w*.093;
   m.tube(type==='hollow'?4:5,i*r*1.45,-depth*.28,0,r,r*.57,h*(.65-.044*Math.abs(i)),6,.83,-i*r*.36,0);
  }
  return;
 }
 const edge=top+.5,peak=h*(fort ? .68 : .79);
 for(const sign of [-1,1]){
  const left=x+sign*(radius+3);
  texture('roof-tiles')?.face([x,rear-5,peak],[x,y+5,peak],[left,y+5,edge],[left,rear-5,edge],0,0,1.04,1.35,sign<0 ? .79 : 1,-1);
  const X=x+sign*(radius-6);
  block(materialKey,X-7,rear-5,0,14,depth,top+2,.97);
  if(fort){
   const r=w*.071,tx=sign*w*.28,cap=h*(type==='fortress' ? .78 : .65);
   m.tube(5,tx,-2,0,r*1.14,r,cap,8,.84);
   m.tube(5,tx,-2,cap-6,r+2,r+5,9,8,1.06);
   m.tube(1,tx,-2,cap+3,r+6,1,h*.138,8,1.12);
   panel(1,x+tx,y-r-3,h*.39,21,h*.15,0,1.3);
  }
 }
 texture(materialKey)?.face([x,rear-2,peak],[x,rear-2,peak],[x+radius,rear-2,top],[x-radius,rear-2,top],1,0,2,1,.87,-1);
 block(materialKey,x-radius-2,rear-3,top-6,radius*2+4,8,7,.99);
 for(const f of [-.53,0,.53])panel(timber?0:1,x+f*radius,rear-1,top*.25,w*.13,top*.5,0,1.24);
 if(type==='spire'||type==='chapel'){
  m.tube(5,0,-depth*.3,h*.61,.09*w,.065*w,h*.17,8);
  m.tube(1,0,-depth*.3,h*.78,.08*w,0,h*.19,8);
 }
}
