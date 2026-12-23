import {model} from './worldMesh.js';
import {regalia} from './bossSpectacle.js';
import {solids} from './solidEffects.js';

const tau=Math.PI*2;
export function hallsOfState(w){
 if(!['dungeon','sideZone'].includes(w.mode)||w.safeZone)return [];
 const vault=w.lastwatchVault?.roomId;
 const rooms=(w.rooms||[]).filter(r=>r.role==='boss'||r.role==='miniBoss'||w.dungeonId==='bellwadeOldMill'&&['collector','sluice'].includes(r.id)||vault&&r.id===vault);
 const result=rooms.map(r=>({x:r.x*32,y:r.y*32,w:r.w*32,h:r.h*32}));
 const a=w.bossArena;
 if(a?.w&&!result.some(r=>r.x===a.x&&r.y===a.y))result.push(a);
 return result.map(r=>{
  const lord=w.enemies?.find(e=>e.x>=r.x&&e.x<=r.x+r.w&&e.y>=r.y&&e.y<=r.y+r.h&&(e.isBoss||e.miniBoss));
  return {...regalia(lord,w.dungeonId||w.theme||''),cx:r.x+r.w/2,cy:r.y+r.h/2,
   radius:Math.min(r.w,r.h)*.37,x:r.x,y:r.y,w:r.w,h:r.h,active:a?.x===r.x&&a.phase==='active'};
 });
}

// The same inset, cut-stone compass rose is drawn in both projections.
function inlay(r,quad){
 const point=(a,d)=>[r.cx+Math.cos(a)*d,r.cy+Math.sin(a)*d];
 const n=r.points*4;
 for(let i=0;i<n;i++){
  const a=tau*i/n,b=tau*(i+1)/n;
  for(const d of [r.radius,r.radius*.76]){
   quad(i%4?6:1,point(a,d),point(b,d),point(b,d-4),point(a,d-4));
  }
  if(i%2)continue;
  const d=r.radius*(i%4?.48:.72);
  quad(i%4?1:6,point(a-.12,r.radius*.24),point(a,d),point(a+.12,r.radius*.24),point(a,r.radius*.12));
 }
}

export function drawCourtInlay(ctx,w,camera){
 if(camera.perspective)return;
 for(const r of hallsOfState(w)){
  ctx.save();ctx.translate(-camera.x,-camera.y);
  ctx.globalAlpha=.54;
  inlay(r,(metal,...path)=>{
   ctx.fillStyle=metal===6?'#'+r.tint.toString(16):'#281b1d';
   ctx.beginPath();for(const pt of path)ctx.lineTo(...pt);ctx.closePath();ctx.fill();
  });
  ctx.restore();
 }
}

// Clerestory and suspended reliquary. All new pieces over walkable ground
// hang above the actors. No posts on the approach, stair or arena gates.
export function buildCourts(rooms,pass,{visible,light,face,court,indoor}){
 const time=performance.now()/1000;
 for(const r of rooms){
  const {cx,cy,radius,points,tint,active}=r;
  if(!visible(cx,cy,Math.max(r.w,r.h)*.75))continue;
  const top=court?214:254,low=court?179:133;
  const m=model(pass,cx,cy,0,0,1,true);
  inlay(r,(i,...pts)=>m.face(i,...pts.map(([x,y])=>[x,y,.46]),i===6?.77:.62));
  const box=solids(pass),rgb=[(tint>>16)/255,((tint>>8)&255)/255,(tint&255)/255];
  const gleam=(x,y,z,h,size=5)=>box(x,y,z,size,size,h,1,0,...rgb,.85);
  if(indoor){
   for(let side=0;side<4;side++){
    const angle=side*Math.PI/2,dx=Math.cos(angle),dy=Math.sin(angle);
    const length=side%2?r.h:r.w,half=(side%2?r.w:r.h)/2;
    const x=cx+dy*half,y=cy-dx*half;
    const crest=model(pass,x,y,0,angle);
    if(!court)face('crypt-stone',x-dx*length/2,y-dy*length/2,x+dx*length/2,y+dy*length/2,132,top-131,.74,1);
    crest.box(1,0,3,low,length,8,9);
    crest.box(6,0,6,low+7,length,7,3);
    const bays=Math.max(2,Math.round(length/151));
    for(let i=0;i<bays;i++){
     const a=length*((i+.5)/bays-.5),px=x+dx*a,py=y+dy*a;
     if(!visible(px,py,117))continue;
     // Alternating standards, capped corbels and pointed arch ribs.
     crest.box(5,a,8,low+10,18,21,top-low-10,.77);
     crest.box(6,a,9,low+14,23,25,5);
     if(!court)for(const sign of [-1,1]){
      crest.tube(5,a,9,low+25,11,6,top-low-30,5,.9,sign*length/bays*.5);
     }
     const cloth=['hunt','cleave','shield','charge','reversal'].includes(r.basic)?3:1;
     crest.box(cloth,a,17,86,32,3,low-70,.97);
     crest.box(6,a,19,96,3,2,low-89);
     crest.box(6,a,19,109,18,2,3);
     gleam(px-dy*21,py+dx*21,115,10,6);
     if(i%2===0)light(px-dy*28,py+dx*28,96,.8);
    }
   }
  }
  // A toothed iron wheel bound to the vault by chains. In the Grove the
  // crown becomes a low orbit of rising fireflies among the roots.
  const ring=Math.min(114,radius*.53),base=top-(court?68:92);
  if(indoor){
   m.tube(1,0,0,base+12,13,5,top-base-12);
   m.tube(6,0,0,base-2,4,19,17,points);
   gleam(cx,cy,base-5,21,10);
  }
  for(let i=0;i<points*2;i++){
   const a=tau*i/(points*2),c=Math.cos(a),s=Math.sin(a),x=cx+ring*c,y=cy+ring*s;
   if(indoor){
    const wheel=model(pass,x,y,base,a);
    wheel.box(1,0,0,0,10,ring*Math.tan(Math.PI/(points*2))*2+2,10);
    wheel.box(6,0,0,8,12,ring*Math.tan(Math.PI/(points*2))*2+2,2);
    if(i%2===0){
     wheel.box(1,-ring/2,0,5,ring,6,6);
     wheel.tube(1,0,0,9,3,2,top-base-9,4);
     wheel.tube(6,0,0,-10,4,10,11,6);
     gleam(x,y,base-12,14,7);
     // Pendants follow the encounter's insignia, with silhouettes
     // legible from the ground even when the ceiling recedes into fog.
     if(['toll','raising','channel'].includes(r.basic)){
      wheel.tube(6,0,0,-36,14,7,18,8,.88);
      wheel.tube(1,0,0,-38,15,15,3,8);
      gleam(x,y,base-40,9,6);
     }else if(['rake','hollow','roots','press','antler'].includes(r.basic)){
      for(const sign of [-1,1]){
       wheel.tube(4,sign*24,0,-39,1,5,22,5,.97,-sign*16);
       wheel.tube(4,sign*8,0,-17,5,8,16,5,.97,-sign*8);
      }
     }else if(['cleave','hunt','talons','reversal','charge','shield'].includes(r.basic)){
      wheel.box(6,0,0,-21,28,5,4);
      wheel.tube(3,0,0,-55,1,11,34,4,1.3);
      wheel.box(6,0,0,-30,3,3,18);
     }else if(['mirror','prism','judgment'].includes(r.basic)){
      wheel.tube(6,0,0,-43,0,10,19,4,1.12);
      wheel.tube(6,0,0,-24,10,1,12,4,1.12);
      gleam(x,y,base-25,34,5);
     }
     if(i%4===0)light(x,y,base-20,active?1.48:.88);
    }
   }
   const f=(time*(active?.48:.24)+i*.618)%1,d=radius*(1+.06*Math.sin(6*f+i));
   gleam(cx+c*d,cy+s*d,5+f*(active?74:39),active?5:3,2);
  }
 }
}
