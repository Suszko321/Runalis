// Use the same animated pixel rows in both views. Build the spirits from
// solid runs of pixels and turn the urn's outline around its vertical axis.
import {hostFrames,hostInk} from './acolyteHostArt.js';
import {urnRows,urnInk,wraithFrames,wraithInk} from './acolyteUrnArt.js';

let atlas;
function materials(){
 if(!atlas){
  atlas=document.createElement('canvas');atlas.width=8;atlas.height=3;
  const ctx=atlas.getContext('2d');
  [hostInk,urnInk,wraithInk].forEach((colors,y)=>colors.forEach((c,x)=>{
   if(c){ctx.fillStyle=c;ctx.fillRect(x,y,1,1);}
  }));
 }
 return atlas;
}
const tau=Math.PI*2;
const radii=urnRows.map(row=>(row.lastIndexOf('1')-row.indexOf('1')+1)*.92);
export function gravecaller(pass,{ray,hooped},floor,now){
 const body=pass.batch(materials());
 function quad(a,b,c,d,ink,index,light){
  const u=(index+.5)/8,v=(ink+.5)/3;
  body.face(a,b,c,d,u,v,u,v,light,.89);
 }
 function spirit(x,y,z,heading,age,large=false){
  const frames=large?wraithFrames:hostFrames,ink=large?2:0;
  const rows=frames[Math.floor(Math.abs(age)*9)%frames.length];
  const unit=large?1.85:2.35,s=Math.sin(heading),c=Math.cos(heading);
  const at=(i,r,d)=>[x-s*i*unit+c*d,y+c*i*unit+s*d,z+(rows.length/2-r)*unit];
  for(let r=0;r<rows.length;r++){
   const row=rows[r],half=row.length/2;
   const depth=unit*(1+Math.max(0,1-Math.abs(r/rows.length-.34)*2)*2.4);
   for(let i=0;i<row.length;){
    const index=+row[i],start=i++;
    if(!index)continue;
    while(row[i]===row[start])i++;
    const l=start-half,h=i-half;
    const a=at(l,r,depth),b=at(h,r,depth),e=at(l,r+1,depth),f=at(h,r+1,depth);
    const A=at(l,r,-depth),B=at(h,r,-depth),E=at(l,r+1,-depth),F=at(h,r+1,-depth);
    quad(a,b,f,e,ink,index,1.68);quad(A,B,F,E,ink,index,1.64);
    quad(a,b,B,A,ink,index,1.74);quad(e,f,F,E,ink,index,1.12);
    if(!+row[start-1])quad(a,A,E,e,ink,index,1.17);
    if(!+row[i])quad(b,B,F,f,ink,index,1.31);
   }
  }
 }
 function vessel(x,y,t,heading){
  const arc=Math.sin(t*Math.PI),z=floor(x,y)+35-18*t+52*arc;
  const lean=arc*.58,co=Math.cos(lean),si=Math.sin(lean);
  const dx=Math.cos(heading),dy=Math.sin(heading);
  function at(forward,side,h){
   const u=forward*co+h*si;
   return [x+u*dx-side*dy,y+u*dy+side*dx,z+h*co-forward*si];
  }
  function edge(r,i){
   const a=i*tau/16;
   return at(Math.cos(a)*radii[r],Math.sin(a)*radii[r],17-r*2);
  }
  for(let i=0;i<16;i++){
   let a=edge(0,i),b=edge(0,i+1);
   quad(a,b,at(0,0,17),at(0,0,17),1,2,1.3);
   for(let j=1;j<urnRows.length;j++){
    const d=edge(j,i),c=edge(j,i+1);
    // Repeat the mint inlay on the far side of the pot.
    const column=6+Math.round(Math.sin((i+.5)*tau/16)*radii[j]*.48);
    const color=+urnRows[j][column]||2;
    quad(a,b,c,d,1,color,color===5?1.95:1.32+.36*Math.cos(i*tau/16+.9));
    a=d;b=c;
   }
   quad(a,b,at(0,0,-15),at(0,0,-15),1,2,1);
  }
  for(const side of [1,-1]){
   let prev=at(0,side*8,8);
   for(let i=1;i<=6;i++){
    const a=i*Math.PI/6,next=at(0,side*(9+6*Math.sin(a)),2+6*Math.cos(a));
    ray(prev,next,1.4,1.4,9,.84,4);prev=next;
   }
  }
 }
 function shatter(x,y,r,t){
  const z=floor(x,y),height=8+Math.sin(Math.PI*t)*28;
  for(let i=0;i<9;i++){
   const a=i*tau/9,u=x+Math.cos(a)*r*t,v=y+Math.sin(a)*r*t;
   const h=z+height*(.73+.28*Math.sin(i*7)),k=a+t*6;
   const top=[u,v,h+6];
   const left=[u+5*Math.cos(k),v+5*Math.sin(k),h-4],right=[2*u-left[0],2*v-left[1],h-2];
   quad(top,left,right,top,1,2+i%3,1.4);
   ray(top,left,.9,.5,9,1-t,3);
  }
 }
 function host(x,y,dx,dy,range,age,spectral){
  const n=Math.ceil(range/7),dir=Math.atan2(dy,dx);
  const pos=(d,side,rise)=>[x+dx*d-dy*side,y+dy*d+dx*side,
   floor(x+dx*d,y+dy*d)+39+rise+14*Math.sin(Math.PI*d/range)];
  for(const lane of [-1,1]){
   let prev=pos(9,13*lane,0);
   for(let i=1;i<=n;i++){
    const d=i*range/n,a=d*.065-age*9,wave=.35+.65*Math.sin(i*Math.PI/n);
    const q=pos(d,lane*(14+Math.sin(a)*8)*wave,lane*7*Math.cos(a)*wave);
    if(i%4)ray(prev,q,1.12,1.53,lane<0?8:4,spectral?.51:.32,4);
    prev=q;
   }
  }
  const count=Math.min(8,Math.max(2,Math.ceil(range/60)));
  for(let i=0;i<count;i++){
   const d=((i/count+age*.52)%1)*range;
   if(d<23||d>range-10)continue;
   const a=age*6+i*1.9,offset=Math.sin(a)*24;
   const q=pos(d,offset,8*Math.cos(a));
   ray(pos(d-20,offset*.6,-6),q,.2,3,8,.56,4);
   spirit(...q,dir+.43*Math.sin(a),age+i*.3);
  }
 }
 function wraith(o,i,large){
  if(o.until!=null&&now>=o.until)return;
  const age=now-(o.born||0)+i*.29,x=o.x,y=o.y,z=floor(x,y)+31+5*Math.sin(age*7);
  const trail=o.trail||[];
  const first=trail[0]||o;
  const dir=x===first.x&&y===first.y?(o.angle??Math.atan2(o.dirY||0,o.dirX??1)):Math.atan2(y-first.y,x-first.x);
  let prev;
  for(const t of trail){
   const q=[t.x,t.y,z-4];
   if(prev)ray(prev,q,1,1.45,8,.36,4);
   prev=q;
  }
  spirit(x,y,z,dir+.3*Math.sin(age*4),age,large);
  if(o.hitUntil>now)hooped(x,y,z,14,1.2,8,.64,age*7,4.1,8);
 }
 return {host,vessel,shatter,wraith};
}
