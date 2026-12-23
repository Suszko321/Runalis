import {material} from './highlandArt.js';

// World-space modelling helpers. A model uses x across its front, +y toward
// the entrance and z up. Only its own placement can change its bearing.
const ta=Math.PI*2;
const palette=[
 ['#2a1917','#412822','#5a3828','#764930','#905738'], // heartwood
 ['#151518','#282428','#453b37','#67584a','#90775d'], // dark iron
 ['#725447','#997357','#bd966e','#d2ac85','#ebc8a0'], // woven canvas
 ['#37181a','#512222','#7b2d27','#a03d2a','#c36340'], // dyed awning
 ['#281e19','#493327','#604532','#836143','#ac865c'], // bark
 ['#272426','#433835','#63514a','#836d5c','#a28c76'], // fieldstone
 ['#583514','#895122','#c58234','#f2bb62','#ffe19a'], // brass
 ['#a23710','#ea6220','#ff9c2b','#ffd777','#fff7b3']  // lit glass
];
let swatches;
function materials(){
 if(swatches)return swatches;
 const sheet=document.createElement('canvas');sheet.width=128;sheet.height=256;
 const ctx=sheet.getContext('2d');
 let seed=7121;
 const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(const [i,ramp] of palette.entries()){
  const y=i*32;
  ctx.fillStyle=ramp[2];ctx.fillRect(0,y,128,32);
  for(let n=0;n<870;n++){
   const length=1+Math.floor(next()*(i===0||i===4?12:i===2?5:3));
   const x=Math.floor(next()*(128-length)),v=Math.floor(next()*(32-length));
   ctx.fillStyle=ramp[Math.min(4,Math.floor(next()*3+next()*2))];
   if(i===4)ctx.fillRect(x,y+v,1,length);
   else ctx.fillRect(x,y+Math.floor(next()*32),length,1);
  }
  if(i===0||i===2||i===3)for(let j=0;j<32;j+=i===0?8:16){
   ctx.fillStyle=ramp[0];ctx.fillRect(0,y+j,128,1);
   ctx.fillStyle=ramp[3];ctx.fillRect(0,y+j+1,128,1);
  }
 }
 return swatches=sheet;
}
export function model(pass,x,y,z,angle=0,scale=1,solid=false,cover){
 const s=Math.sin(angle)*scale,c=Math.cos(angle)*scale,b=pass.batch(materials());
 function pos(a,h,k){return [x+a*c-h*s,y+a*s+h*c,z+k*scale];}
 function face(i,A,B,C,D,light=1,alpha=cover??(solid?1:-1)){
  if(i===5){
   const w=Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2]),h=Math.hypot(D[0]-A[0],D[1]-A[1],D[2]-A[2]);
   if(Math.max(w,h)>37){
    const stone=pass.batch(material('keep-stone'),true);
    if(stone){stone.face(A,B,C,D,0,0,w/87,h/87,light*.91,alpha);return;}
   }
  }
  b.face(A,B,C,D,.008,(i*32+1)/256,.992,(i*32+31)/256,light,alpha);
 }
 function box(i,X,Y,Z,w,d,h,light=1){
  const l=X-w/2,r=X+w/2,n=Y-d/2,f=Y+d/2,t=Z+h;
  const A=pos(l,n,t),B=pos(r,n,t),C=pos(r,f,t),D=pos(l,f,t);
  const a=pos(l,n,Z),b=pos(r,n,Z),c=pos(r,f,Z),e=pos(l,f,Z);
  face(i,A,B,C,D,1.1*light);face(i,D,C,c,e,light);
  face(i,B,A,a,b,light*.78);face(i,A,D,e,a,light*.7);
  face(i,C,B,b,c,light*.89);face(i,a,b,c,e,light*.53);
 }
 function tube(i,X,Y,Z,r,R,h,n=8,light=1,dx=0,dy=0){
  const centre=pos(X+dx,Y+dy,Z+h);
  let prev,last;
  for(let j=0;j<=n;j++){
   const a=ta*j/n,u=Math.cos(a),v=Math.sin(a);
   const bot=pos(X+r*u,Y+r*v,Z),top=pos(X+dx+R*u,Y+dy+R*v,Z+h);
   if(j){
    face(i,prev,top,bot,last,light*(.87+.17*Math.sin(a-.48)));
    if(R>0)face(i,prev,top,centre,centre,light*1.07);
   }
   prev=top;last=bot;
  }
 }
 function image(sheet,rect,A,B,C,D,light=1,alpha=cover??-1){
  if(!sheet||!rect)return;
  const [u,v,w,h]=rect;
  pass.batch(sheet).face(A,B,C,D,(u+.5)/sheet.width,(v+.5)/sheet.height,(u+w-.5)/sheet.width,(v+h-.5)/sheet.height,light,alpha);
 }
 return {pos,face,box,tube,image};
}

// Two nonparallel sheets share a centre line for tufts, fire and very
// small dressing. They stay fixed through a full orbit, including shadows.
export function crossed(pass,img,rect,x,y,z,w,h,angle,light=1,alpha=-1,planes=2){
 if(!img||!rect)return;
 const [u,v,a,b]=rect;
 const batch=pass.batch(img);
 for(let k=0;k<planes;k++){
  const r=angle+Math.PI*k/planes,dx=Math.cos(r)*w/2,dy=Math.sin(r)*w/2;
  batch.face([x-dx,y-dy,z+h],[x+dx,y+dy,z+h],[x+dx,y+dy,z],[x-dx,y-dy,z],
   (u+.5)/img.width,(v+.5)/img.height,(u+a-.5)/img.width,(v+b-.5)/img.height,light,alpha);
 }
}
