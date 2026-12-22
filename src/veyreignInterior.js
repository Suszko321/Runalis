import {model} from './worldMesh.js';
import {material} from './highlandArt.js';
import {courtFittings} from './veyreignHall.js';

// Tiles are sampled with nearest filtering, including the gilt thread.
const weaves=new Map();
export function courtTile(key){
 if(weaves.has(key))return weaves.get(key);
 const c=document.createElement('canvas');c.width=c.height=64;
 const ctx=c.getContext('2d'),carpet=key==='damask',cold=key==='slate';
 for(let j=0;j<64;j++)for(let i=0;i<64;i++){
  const x=i%32,y=j%32,d=Math.abs(x-16)+Math.abs(y-16);
  const h=Math.min(i,63-i),v=Math.min(y,31-y);
  const noise=Math.sin(i*13+j*37)*3+Math.cos(i+j*.48)*3;
  const l=Math.round(8+noise);
  if(carpet){
   const loop=Math.abs(h-9)+Math.abs(v-8);
   const pattern=loop===6||h===1||h===14||h===4||h===12||h===31&&v<5;
   const motif=Math.abs(h-31)+v;
   const k=Math.round(4*Math.sin(i+j)+l+(motif===11||motif===9||loop===3?32:0));
   ctx.fillStyle=pattern?(l>8?'#dead70':'#b27648'):'rgb('+(102+k)+','+(16+k*.4)+','+(43+k*.52)+')';
  }else{
   const k=(((i>>5)+(j>>5))%2?28:48)+l+(d===15?10:0)+(x===1||y===1?10:0);
   ctx.fillStyle=(x===0||y===0)?'#19141f':d>28?'#a37655':
    'rgb('+(k+(cold?0:12))+','+(k-3)+','+(k+(cold?22:10))+')';
  }
  ctx.fillRect(i,j,1,1);
 }
 weaves.set(key,c);return c;
}

function taper(m,x,y,z,h=11){
 m.box(2,x,y,z,2.8,2.8,h,1.27);
 m.tube(7,x,y,z+h,1.9,0,5,4,1.57,1);
}
function chandelier(m,height,r){
 m.box(1,0,0,height,2,2,216-height);
 m.tube(6,0,0,height-7,4,8,7,6,.95);
 for(let j=0;j<6;j++){
  const a=j*Math.PI/3,x=r*Math.cos(a),y=r*Math.sin(a);
  m.tube(1,x,y,height,1.3,1.3,26,4,1,-x,-y);
  m.tube(6,x,y,height-3,3,4,4,5,1.25);
  taper(m,x,y,height+1,8);
 }
}
function furnishing(pass,w,o,light){
 const {kind,x,y,side}=o;
 const m=model(pass,x,y,0),{box,tube}=m;
 if(kind==='feast'){
  for(const a of [-1,1])for(const b of [-1,1])box(0,a*14,b*55,0,5,6,29,.65);
  box(0,0,0,27,40,126,5,.63);box(3,0,0,32,25,126,1,.88);
  for(const j of [-1,0,1]){
   const v=j*42;
   box(0,-side*31,v,15,16,23,3,.63);
   box(0,-side*38,v,0,4,23,44,.57);
   box(0,-side*24,v,0,3,21,16,.57);
   box(6,-side*38,v,41,5,25,2,.88);
   tube(2,-side*11,v,33,6,7,1,8,.89);
   tube(6,0,v+9,33,1,1,5,5);tube(6,0,v+9,38,1,3,5,6);
   tube(3,0,v+9,43,2.4,2.4,.5,6);
   taper(m,10,v,33,j?9:18);
  }
  light(x,y,57,1.25);return;
 }
 if(kind==='throne'){
  for(let i=0;i<3;i++)box(5,0,0,i*5,144-17*i,84-10*i,5,.73+i*.1);
  box(1,0,-21,15,70,12,112);
  box(3,0,-13,23,56,7,97);
  box(3,0,5,34,64,40,9);
  box(0,0,4,15,67,43,20,.75);
  for(const s of [-1,1]){
   box(6,s*33,3,15,7,49,37,.92);
   for(let j=0;j<4;j++){
    const u=s*(37-j*10),h=108+j*11;
    box(1,u,-19,20,9,15,h);
    tube(6,u,-19,h+20,6,0,23,5);
    box(6,u,-10,h,2,3,24);
   }
   for(let j=-1;j<=1;j++)taper(m,s*52,j*12,10,25+j*7);
   light(x+s*48,y+22,61,1.35);
  }
  return;
 }
 if(kind==='tomb'){
  box(1,0,0,0,46,94,9);box(5,0,0,9,38,84,23,.74);
  box(6,0,0,31,41,87,2,.8);box(5,0,0,33,45,91,7);
  box(6,0,0,40,3,55,2);box(6,0,-11,40,26,3,2);
  taper(m,12,-35,40,15);taper(m,16,-28,40,8);
  light(x,y-29,59,.73);return;
 }
 if(kind==='bell'||kind==='pillar'){
  tube(5,0,0,0,22,18,15);tube(1,0,0,15,16,14,173,8,1.12);
  for(const v of [12,23,157,185])tube(6,0,0,v,19,18,4,8,.91);
  tube(5,0,0,188,21,31,28);
  if(kind==='bell'){
   box(0,0,0,128,107,10,7,.7);
   for(const s of [1,-1]){
    box(1,s*41,0,103,3,3,26);
    tube(6,s*41,0,83,17,11,9);tube(6,s*41,0,92,11,7,15);
    tube(1,s*41,0,78,3,3,9);tube(6,s*41,0,83,19,18,3,10,1.24);
   }
  }
  return;
 }
 const lit=kind==='relic'||!w.dungeonState.veyreign.seals?.[o.id];
 tube(1,0,0,0,22,18,8);tube(5,0,0,8,13,9,29);
 tube(6,0,0,36,12,21,8);tube(1,0,0,44,20,16,3);
 for(const s of [1,-1])taper(m,14*s,0,47,10);
 if(lit){
  tube(3,0,0,47,2,10,19,6,1.6);tube(3,0,0,66,10,0,20,6,1.48);
  tube(6,0,0,65,11,11,2);
  light(x,y,62,1);
 }
}

// Local +y is the inside of the room. The passage stays five tiles wide.
function arch(m,r,top){
 for(const s of [-1,1]){
  let x=s*r,z=98;
  m.box(5,x,0,0,16,19,100,.86);
  for(const h of [0,14,87,96])m.box(h===87?6:5,x,0,h,22,24,h===0?13:5);
  for(let i=1;i<=6;i++){
   const t=i/6,u=s*r*Math.cos(t*Math.PI/2),v=98+(top-98)*t;
   for(const y of [10,-10]){
    m.face(5,m.pos(x,y,z),m.pos(u,y,v),m.pos(u+7*s,y,v+10),m.pos(x+7*s,y,z+10),i%2 ? .8 : .99);
   }
   m.face(1,m.pos(x,-10,z),m.pos(u,-10,v),m.pos(u,10,v),m.pos(x,10,z),.97);
   x=u;z=v;
  }
 }
 m.box(6,0,0,top-6,10,23,19);
}
function windowBay(m,art,banner,near){
 const {pos,box}=m;
 const w=banner?48:62,h=banner?146:132;
 const picture=(uv,x,y,z,width,height,l)=>m.image(art,uv,pos(x-width/2,y,z+height),pos(x+width/2,y,z+height),pos(x+width/2,y,z),pos(x-width/2,y,z),l);
 if(banner){
  box(6,0,4,174,62,5,4);
  box(3,0,3,32,w,3,h,.75);
  picture([56,461,34,113],0,5,32,w,h,1.2);
 }else{
  box(1,0,1,35,w+9,5,h+5,.77);
  picture([405,404,99,95],0,5,80,61,65,1.28);
  for(const s of [-1,1]){
   picture([371,476,18,56],s*15,5,39,21,43,1.26);
   box(5,s*32,6,31,6,12,106,.96);
  }
  box(5,0,7,30,w+14,16,8);
  if(near)arch(m,34,158);
 }
}
export function renderCourt(w,pass,{visible,light,floor,player:p}){
 const art=material('landmarks'),cold=w.floor===2||w.floor===3;
 const open=(x,y)=>!!w.tiles[Math.floor(y/32)]?.[Math.floor(x/32)]?.passable;
 for(const r of w.rooms){
  const W=r.w*32,H=r.h*32,x=r.x*32,y=r.y*32,cx=x+W/2,cy=y+H/2;
  if(Math.abs(cx-p.x)>W/2+730||Math.abs(cy-p.y)>H/2+730)continue;
  const runner=r.id==='boss'?186:111;
  if(r.id==='boss'){
   // The ring inlay marks the centre without closing off Alistair's
   // evasion lanes. These bands are flush with the carpet.
   for(const radius of [150,270,420]){
    const ring=model(pass,cx,cy,.72);
    const at=(i,r)=>ring.pos(r*Math.cos(i*Math.PI/32),r*Math.sin(i*Math.PI/32),0);
    for(let i=0;i<64;i++)ring.face(6,at(i,radius),at(i+1,radius),at(i+1,radius+3),at(i,radius+3),1.18);
   }
   for(const side of [-1,1]){
    for(const dy of [-235,-90,55,200]){
     const X=cx+side*168,Y=cy+dy;
     const chain=model(pass,X,Y,0);chandelier(chain,109,20);
     light(X,Y,103,1.1);
     chain.box(6,0,0,177,44,3,4);
     chain.box(3,0,0,117,39,3,60);
     const {pos}=chain;
     chain.image(art,[56,461,34,113],pos(-20,2,177),pos(20,2,177),pos(20,2,117),pos(-20,2,117),1.23);
    }
   }
  }
  floor('damask',cx-runner/2,y,.38,runner,H,1.18);
  const m=model(pass,cx,cy,0);
  for(const side of [-1,1]){
   for(const k of [13,19]){
    m.box(6,side*(W/2-k),0,.28,2,H-k*2,.24,.94);
    m.box(6,0,side*(H/2-k),.28,W-k*2,2,.24,.94);
   }
  }
  for(let j=0;j<4;j++){
   const length=j%2?H:W,a=j*Math.PI/2;
   const dx=Math.round(Math.cos(a)),dy=Math.round(Math.sin(a));
   const X=cx+dy*(j%2?W:H)/2,Y=cy-dx*(j%2?W:H)/2;
   const at=(u,v)=>[X+dx*u-dy*v,Y+dy*u+dx*v];
   let start=null;
   for(let u=-length/2+16;u<=length/2+16;u+=32){
    const [qx,qy]=at(u,-16),gap=u<length/2&&open(qx,qy);
    if(gap&&start==null)start=u-16;
    if(!gap&&start!=null){
     const span=u-16-start,mid=start+span/2;
     const [xx,yy]=at(mid,0);
     if(visible(xx,yy,120)){
      const frame=model(pass,xx,yy,0,a);
      arch(frame,span/2+6,174);
      frame.box(5,0,0,182,span+28,24,35,.74);
      for(const sign of [-1,1]){
       const [sx,sy]=at(mid+sign*(span/2+27),18);
       const s=model(pass,sx,sy,0,a);
       s.box(1,0,-8,53,9,25,6);
       for(const v of [-6,0,6])taper(s,v,0,59,v?9:19);
       light(sx,sy,75,1.48);
      }
     }
     start=null;
    }
   }
   const n=Math.floor(length/109),width=length/n;
   for(let k=0;k<n;k++){
    const u=(k+.5)*width-length/2;
    const [xx,yy]=at(u,0);
    if(!visible(xx,yy,89)||Math.hypot(xx-p.x,yy-p.y)>720)continue;
    if([-43,0,43].some(d=>open(...at(u+d,-8))))continue;
    const bay=model(pass,xx,yy,0,a),near=Math.hypot(xx-p.x,yy-p.y)<400;
    bay.box(1,0,0,0,width,8,18);
    bay.box(6,0,3,16,width,6,2,.78);
    bay.box(5,0,0,186,width,24,13);
    bay.box(6,0,0,185,width,25,3,.88);
    windowBay(bay,art,(k+w.floor)%2===0,near);
    if(near&&k%2){
     for(const v of [-8,0,8])taper(bay,v,10,18,v?11:19);
     light(xx-dy*20,yy+dx*20,45,.93);
    }
   }
  }
  for(let j=0;j<Math.round(H/182);j++){
   const q=y+(j+.5)*H/Math.round(H/182);
   if(!visible(cx,q,W/2)||Math.abs(p.y-q)>700)continue;
   const rib=model(pass,cx,q,0);
   rib.box(0,0,0,196,W,12,19,.6);
   rib.box(6,0,0,194,W,13,3,.77);
   if(Math.abs(p.x-cx)<640){
    chandelier(rib,cold?134:122,24);
    light(cx,q,123,.95);
   }
  }
 }
 for(const o of courtFittings(w)){
  if(visible(o.x,o.y,120)&&Math.hypot(o.x-p.x,o.y-p.y)<725)furnishing(pass,w,o,light);
 }
}
