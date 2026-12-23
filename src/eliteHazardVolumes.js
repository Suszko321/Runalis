import {getEliteActors,getEliteHazards,getEliteHazardGeometry,getWallerSegments} from './eliteEncounterSystem.js';
import {telegraphContainsPoint} from './enemyTelegraphGeometry.js';
import {eliteCueProfile} from './eliteHazardPresentation.js';
import {ELITE_MODIFIERS} from './encounterData.js';
import {floorHeight} from './orbitCamera.js';

const tau=Math.PI*2;
const clamp=n=>Math.min(1,Math.max(0,n));
const frac=n=>n-Math.floor(n);
const names={chamber:'Infernal chamber',moltenDeath:'Magma eruption',shatter:'Shatter',collapse:'Collapse'};

function masonry(h,draw,ground){
 // Use the final surviving pieces after the simulation excludes occupied
 // cells. Never put a decorative block in the actual escape opening.
 const ready=h.age>=h.warning,level=ready?clamp((h.age-h.warning)*7):0;
 const heat=h.age/h.warning;
 for(const b of h.segments||getWallerSegments(h)){
  const across=b.w>b.h,n=Math.ceil(Math.max(b.w,b.h)/23);
  for(let i=0;i<n;i++){
   const x=b.x+(across?i/n:.5)*b.w,y=b.y+(across?.5:i/n)*b.h;
   const dx=across?b.w/n:0,dy=across?0:b.h/n;
   const a=ground(x,y),z=ground(x+dx,y+dy),height=ready?10+level*(26+6*(i%2)):3+heat*6;
   draw([x,y,a+height*.5],[x+dx,y+dy,z+height*.5],5.8,5.8,ready?0x6e4540:0xf46a2c,.86);
   if(ready){
    for(let j=1;j<4;j++){
     const lift=height*j/4;
     draw([x,y,a+lift],[x+dx,y+dy,z+lift],5.8,5.8,(i+j)%2?0x704340:0x4c353c);
    }
   }
   draw([x,y,a+height],[x+dx,y+dy,z+height],1.6,1.4,ready?0xfb6c2a:0xffd176);
   const tip=height+6+Math.sin(h.age*7+i)*4;
   draw([x,y,a+height-1],[x+2,y+1,a+tip],3.3,0,0xffb043);
  }
 }
}

function discharge(h,draw,ground,active){
 const g=h.geometry;
 if(!g)return;
 const x=g.endX-g.x,y=g.endY-g.y,length=Math.hypot(x,y)||1,n=Math.ceil(length/18);
 const tick=Math.floor(h.age*11);
 for(const lane of [-1,0,1]){
  let prev;
  for(let i=0;i<=n;i++){
   const w=lane?lane*g.width:(i%2?1:-1)*g.width*(.32+.23*Math.sin(i+tick));
   const u=g.x+x*i/n-y/length*w,v=g.y+y*i/n+x/length*w;
   const z=ground(u,v)+(lane?2:(active?27:10)+Math.sin(i*2+tick)*(active?17:6));
   const next=[u,v,z];
   if(prev){
    const width=lane?1.1:active?2:1.25;
    draw(prev,next,width,width,lane?0x80a6ed:active?0xfffaaf:0xf9d549,lane?.72:.85);
    if(!lane&&i%3===1)draw(next,[u+7,v-5,z+(active?27:9)],width,0,0xeefcff);
   }
   prev=next;
  }
 }
}

function shell(h,draw,ground,indoor){
 if(!h.locked||h.age>=h.warning)return;
 const tracking=h.tracking||0;
 const f=clamp((h.age-tracking)/Math.max(.01,h.warning-tracking));
 // The legacy y offset was a top-down projection of the muzzle height.
 const x=h.launchSourceX??h.owner?.x??h.x,y=h.launchSourceY!=null?h.launchSourceY+38:h.owner?.y??h.y;
 const z=ground(x,y)+46,end=ground(h.x,h.y)+4;
 const at=q=>[x+(h.x-x)*q,y+(h.y-y)*q,z+(end-z)*q+Math.sin(q*Math.PI)*(indoor?75:152)];
 for(let i=8;i>0;i--){
  const a=clamp(f-i*.023),b=clamp(f-(i-1)*.023);
  draw(at(a),at(b),6-i*.57,6.5-i*.57,i>4?0xa36753:0xff902c,1-i*.09);
 }
 const [u,v,w]=at(f);
 draw([u,v,w-7],[u,v,w+7],5,6.5,0xffda76);
}

function shieldRush(h,draw,ground,active){
 const {x,y,angle,halfAngle,radius}=h.geometry;
 for(let i=-6;i<=6;i++){
  const a=angle+halfAngle*i/6,c=Math.cos(a),s=Math.sin(a);
  const d=active?Math.min(1,(h.age-h.warning)*5):.12+.73*frac(h.age*1.5);
  const at=(r,z)=>[x+c*r,y+s*r,ground(x+c*r,y+s*r)+z];
  draw(at(radius,2),at(radius-11,5),1,2.7,0xffdc8d);
  if(Math.abs(i)===6)draw(at(0,2),at(radius,2),1.3,1,0xe1a44e);
  draw(at(radius*d*.64,2),at(radius*d,active?24:7),1,active?4:2,active?0xffedb2:0xd4a568,.8);
 }
}

function rime(draw,x,y,z,rise,tilt){
 const shoulder=[x+tilt*.48,y,z+rise*.61],tip=[x+tilt,y+tilt*.28,z+rise];
 draw([x,y,z],shoulder,3,3.4,0x3779a5);
 draw(shoulder,tip,3.5,0,0x90edff);
 draw([shoulder[0]+2,y+2,shoulder[2]],tip,1,0,0xf6ffff);
}

function eruption(kind,draw,ground,x,y,c,s,d,noise,hit,age,fade){
 const px=x+c*d,py=y+s*d,z=ground(px,py);
 if(kind==='molten'){
  // The trail stays low and hot while the owner moves away.
  const reach=10+4*noise,lift=8+5*Math.sin(age*5+noise*8);
  draw([px-c*reach,py-s*reach,z+2],[px+c*reach,py+s*reach,z+2],3,5,0xb82a18);
  draw([px,py,z+4],[px+noise*4,py+2,z+lift+4],3.5,0,0xff7622);
  draw([px,py,z+3],[px+2,py-1,z+lift],1.9,0,0xffdb6f);
 }else if(kind==='chamber'){
  // Descending brands from the chamber ceiling, then a shower of sparks.
  const fall=93*Math.max(0,1-hit*2),lift=24*(1-hit);
  draw([px,py,z+fall],[px,py,z+fall+lift*2],4,0,0xe34223,fade);
  draw([px,py,z+fall],[px,py,z+fall+lift],2.5,0,0xffe191,fade);
  if(!fall)draw([px,py,z+2],[px+c*12,py+s*12,z+lift],2,0,0xff9039,fade);
 }else if(kind==='moltenDeath'){
  const h=Math.sin(hit*Math.PI)*(55+27*noise);
  draw([px-c*8,py-s*8,z+h*.55],[px,py,z+h+5],2,5,0xe2481f,fade);
  draw([px,py,z+h],[px+c*4,py+s*4,z+h+9],5,3,0x502d27,fade);
  draw([px,py,z+h+6],[px+c*5,py+s*5,z+h+8],2,1,0xffc464,fade);
 }else{
  // Artillery throws a low fan of brass fragments and a plume of ash.
  const h=Math.sin(hit*Math.PI)*(21+13*noise);
  draw([px-c*12,py-s*12,z+h+2],[px,py,z+h],2.1,0,0xffd78a,fade);
  const smoke=hit*47+10*noise;
  draw([x+c*d*.35,y+s*d*.35,z+3],[x+c*d*.45,y+s*d*.45,z+12+smoke],5,8,0x776062,fade*.39);
  draw([x+c*d*.27,y+s*d*.27,z+2],[x+c*d*.47,y+s*d*.47,z+17+noise*9],5,0,0xff963a,fade);
 }
}

// Broken seams, ice teeth, and wind-swept fragments mark the actual reach
// of attacks. The interior stays open to see enemies and floor details.
function field(h,draw,ground,active){
 const {x,y,radius:r,kind,age}=h,wind=clamp(age/h.warning),hit=clamp((age-h.warning)/.35);
 const ice=kind==='freezer'||kind==='shatter',pull=kind==='vortex'||kind==='collapse';
 const duration=kind==='molten'||kind==='freezer'||kind==='vortex';
 const burst=active&&!duration,fade=burst?1-hit*.8:1;
 const count=Math.min(32,Math.max(12,Math.ceil(r/5)));
 const edge=ice?0xaaf9ff:pull?0xcc98fa:kind==='artillery'&&!h.locked?0xc99068:0xffae43;
 for(let i=0;i<count;i++){
  const a=i*tau/count,c=Math.cos(a),s=Math.sin(a),noise=Math.sin(147*i);
  const u=x+c*r,v=y+s*r,z=ground(u,v);
  const height=(active?14:3+wind*7)*(1+.41*noise);
  if(ice){
   const lift=kind==='shatter'&&active?Math.sin(hit*Math.PI)*36:0;
   rime(draw,u,v,z+lift,height+lift*.36,c*7);
  }else if(pull){
   const f=frac(i*.31+age*(active?1.37:.65)),k=burst?hit:f;
   const at=t=>{
    const d=r*(1-t),px=x+d*Math.cos(a+2*t),py=y+d*Math.sin(a+2*t);
    return [px,py,ground(px,py)+3+k*k*(active?52:19)];
   };
   draw(at(k),at(Math.min(1,k+.15)),active?3:2,.2,edge,fade);
   draw([u,v,z+1],[u-c*7,v-s*7,z+height*.5],2,0,0x9866d2);
  }else if(kind==='chamber'&&!active){
   const drop=57*(1-wind)+7;
   draw([u,v,z+drop],[u,v,z+drop+8],1.6,.4,0xffc464);
   draw([u,v,z+2],[u-c*9,v-s*9,z+3],2,.4,0xc94422);
  }else{
   const flicker=height+Math.sin(i+age*7)*4;
   draw([u,v,z],[u-c*6,v-s*6,z+Math.max(3,flicker)],2.7,0,edge,fade);
  }
  if(i%2===0&&!pull){
   const d=r*(.41+.22*noise),k=r*(.79-.11*noise);
   const mid=[x+k*c-s*7,y+k*s+c*7];mid.push(ground(...mid)+1.6);
   draw([u,v,z+1.6],mid,1.8,1.2,edge,fade*.86);
   draw(mid,[x+d*c,y+d*s,ground(x+d*c,y+d*s)+1],1.2,0,edge,fade*.7);
  }
  if(!active||pull||i%2)continue;
  const d=r*(burst?.16+.79*hit:.45+.29*noise);
  const px=x+c*d,py=y+s*d,base=ground(px,py);
  const lift=burst?Math.sin(hit*Math.PI)*(34+16*noise):10+5*Math.sin(i+age*5);
  if(ice)rime(draw,px,py,base,lift+5,noise*8);
  else eruption(kind,draw,ground,x,y,c,s,d,noise,hit,age,fade);
 }
}

function alert(h,active){
 const title=ELITE_MODIFIERS[h.kind]?.name||names[h.kind];
 if(!title)return '';
 if(active)return h.kind==='waller'?'Waller · Find the gap':'';
 const phase=['artillery','waller'].includes(h.kind)?(h.locked?' · Locked':' · Tracking'):'';
 return (h.label||title+phase)+(h.danger==='execution'?' · Lethal':'');
}

export function drawEliteHazards(game,c,draw,scene){
 const {world:w,player:p}=game;
 const ground=(x,y)=>floorHeight(w,x,y);
 for(const h of getEliteHazards(w)){
  if(h.cancelled||h.age>h.warning+h.duration)continue;
  const active=h.age>=h.warning,geometry=getEliteHazardGeometry(h);
  if(telegraphContainsPoint(geometry,p.x,p.y,p.r||p.radius||10)){
   const text=alert(h,active);
   if(text&&(!scene.eliteThreat||scene.eliteThreat.time>h.warning-h.age))
    scene.eliteThreat={text,time:active?Infinity:h.warning-h.age,color:eliteCueProfile(h.kind).colors[2]};
  }
  if(h.kind==='shocker'){discharge(h,draw,ground,active);continue;}
  if(h.kind==='artillery')shell(h,draw,ground,c.indoor);
  if(!scene.visible(h.x,h.y,h.radius+90))continue;
  if(h.kind==='waller')masonry(h,draw,ground);
  else if(h.kind==='bulwark'&&h.geometry)shieldRush(h,draw,ground,active);
  else field(h,draw,ground,active);
 }
 for(const actor of getEliteActors(w)){
  const frozen=actor.eliteFrozenUntil>performance.now()/1000;
  if(!frozen&&!(actor.eliteFrost>0))continue;
  if(actor===p){
   if(frozen)scene.eliteThreat={text:'Frozen · Dodge to break free',time:0,color:'#bcf5ff'};
   if(c.firstPerson)continue;
  }
  const {x,y}=actor;
  if(!scene.visible(x,y,48))continue;
  const amount=frozen?9:Math.ceil(actor.eliteFrost/20);
  for(let i=0;i<amount;i++){
   const u=x+Math.cos(i*2.4)*14,v=y+Math.sin(i*2.4)*11;
   rime(draw,u,v,ground(u,v),frozen?26+Math.cos(i)*8:7+i*3,Math.sin(i)*6);
  }
 }
}
