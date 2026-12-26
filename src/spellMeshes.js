// Spell geometry lives in simulation coordinates. The same camera, depth
// buffer and terrain heights apply to every strike, ward and particle.
import {strikeMotion,STRIKE_CONTACT} from './shoulderMotion.js';
import {isCastPassable} from './world.js';
import {flightLevel,floorHeight} from './surfaceElevation.js';
import {getSubclassCombatState} from './subclassCombat.js';
import {gravecaller} from './gravecallerVolumes.js';
import {channelVolumes} from './channelVolumes.js';
import {skillArt} from './skillArtVolumes.js';
import {onGround,timedEffect} from './perspectiveCombat.js';
import {getCombatTechniqueState} from './combatExpansion.js';
import {getCombatProjectiles} from './combat.js';

const tau=Math.PI*2,limit=(x,a,b)=>Math.min(b,Math.max(a,x));
const tones=[
 ['#78442d','#e28436','#ffd373','#fff5c5'],['#942c1e','#e7491c','#ff9f36','#ffe8ad'],
 ['#28448a','#407fdd','#5ee6ff','#ebffff'],['#1d675b','#42b194','#88f4b1','#e9ffe6'],
 ['#4c267e','#8954dd','#ca97fc','#fff2ff'],['#75192c','#b32047','#ff566e','#ffd8cb'],
 ['#645632','#af9a62','#ede6bc','#ffffff'],['#3e5523','#6f9d3e','#bfdf6a','#fff8bb'],
 ['#17202b','#497f89','#90dfcd','#d9ffee'],['#493543','#87636b','#b08a83','#f4e2b3'],
 ['#6c3043','#c85a78','#ed94ad','#fff1dc']
];
let palette;
function ink(){
 if(palette)return palette;
 const img=document.createElement('canvas');img.width=4;img.height=tones.length;
 const pen=img.getContext('2d');
 tones.forEach((r,y)=>r.forEach((color,x)=>{pen.fillStyle=color;pen.fillRect(x,y,1,1);}));
 return palette=img;
}
const point=(x,y,z,r,a)=>[x+Math.cos(a)*r,y+Math.sin(a)*r,z];
function primitives(pass){
 const atlas=ink(),batch=pass.batch(atlas);
 batch.effects=true;
 function face(a,b,c,d,color,tone,alpha){
  const u=(tone+.5)/4,v=(color+.5)/tones.length;
  batch.face(a,b,c,d,u,v,u,v,1.38,Math.min(.88,alpha));
 }
 function crystal(x,y,z,r,h,color,opacity=1,angle=0,dx=0,dy=0){
  const apex=[x+dx,y+dy,z+h],root=[x-dx*.4,y-dy*.4,z-h*.47];
  let prev=point(x,y,z,r,angle);
  for(let i=1;i<=4;i++){
   const q=point(x,y,z,r,angle+i*Math.PI/2);
   face(prev,q,apex,apex,color,1+i%3,opacity);
   face(prev,q,root,root,color,i%2,opacity*.84);prev=q;
  }
 }
 function ray(a,b,r,R,color,opacity=1,n=6){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
  const d=Math.hypot(x,y,z);if(d<.1)return;
  const bearing=Math.atan2(y,x),s=Math.sin(bearing),c=Math.cos(bearing);
  let last,prev;
  for(let i=0;i<=n;i++){
   const u=Math.cos(i*tau/n),v=Math.sin(i*tau/n);
   const dx=-s*u-c*z/d*v,dy=c*u-s*z/d*v,dz=Math.hypot(x,y)/d*v;
   const start=[a[0]+dx*r,a[1]+dy*r,a[2]+dz*r],end=[b[0]+dx*R,b[1]+dy*R,b[2]+dz*R];
   if(i)face(last,start,end,prev,color,i%3+1,opacity);
   prev=end;last=start;
  }
 }
 function hooped(x,y,z,r,h,color,alpha,from=0,span=tau,tilt=0){
  const n=Math.max(1,Math.ceil(20*span/tau));
  let l,k,q;
  for(let i=0;i<=n;i++){
   const a=from+span*i/n,level=z+tilt*Math.sin(a-from);
   const u=point(x,y,level,r,a),v=point(x,y,level+h,r,a);
   const inner=point(x,y,level+h,Math.max(0,r-Math.max(1,h*.34)),a);
   if(i){
    face(l,u,v,k,color,1+i%2,alpha);
    face(k,v,inner,q,color,3,alpha);
   }
   l=u;k=v;q=inner;
  }
 }
 function shell(x,y,z,r,color,phase,alpha){
  // Hexagonal ward facets arc over the caster. Leave the centre readable.
  for(let i=0;i<10;i++){
   const a=phase+i*tau/10,b=a+.59;
   const A=point(x,y,z,r*.72,a),B=point(x,y,z,r*.72,b);
   const C=point(x,y,z+r*.66,r,b),D=point(x,y,z+r*.66,r,a);
   const E=point(x,y,z+r*1.56,r*.57,b),F=point(x,y,z+r*1.56,r*.57,a);
   face(A,B,C,D,color,1,alpha*.19);face(D,C,E,F,color,2,alpha*.14);
   face(F,E,[x,y,z+r*1.79],[x,y,z+r*1.79],color,1,alpha*.13);
   if(i%2===0)ray(D,F,.55,.31,color,alpha*.65,3);
  }
  hooped(x,y,z+2,r*.78,1.5,color,alpha);
 }
 return {crystal,ray,hooped,shell};
}
export function spellMeshes(game,pass,scene){
 const {world:w,player:p}=game,now=performance.now()/1000;
 const tools=primitives(pass),{crystal,ray,hooped,shell}=tools;
 const floor=(x,y)=>flightLevel(w,x,y);
 const close=(x,y)=>Number.isFinite(x+y)&&(x-p.x)**2+(y-p.y)**2<1150*1150;
 const ground=(x,y)=>floorHeight(w,x,y);
 const base=ground(p.x,p.y);
 function reach(x,y,dx,dy,range){
  for(let d=6;d<=range;d+=6){
   const u=x+dx*d,v=y+dy*d;
   if(!isCastPassable(w,u,v))return d-6;
  }
  return range;
 }
 const technique=getCombatTechniqueState(p),sub=getSubclassCombatState(p);
 const art=skillArt(pass,floor,now,ground,scene.ceilingAt),grave=gravecaller(pass,tools,floor,now);
 channelVolumes(p,tools,grave,floor,reach);
 if(!game.dialogue?.active)art.body(p,p,'player');
 const marked=new Set((technique?.marks||[]).map(m=>m.enemy));
 for(const e of sub?.afflictions?.keys?.()||[])marked.add(e);
 for(const e of marked)if(e?.hp>0&&close(e.x,e.y))art.body(p,e,'enemy');
 function paintShot(o,type){
  if(!o||o.alive===false||o.launchDelay>0||!close(o.x,o.y))return;
  if(o.profile==='host')grave.wraith(o,0,false);
  else art.missile(o,type);
 }
 for(const o of getCombatProjectiles(p))paintShot(o,'player');
 for(const o of technique?.projectiles||[])paintShot(o,'technique');
 const formation=technique?.statuses?.oathBlades;
 if(formation?.until>now)for(const blade of formation.blades){
  if((blade.phase==='flight'||blade.phase==='return')&&close(blade.x,blade.y))art.missile(blade,'oathBlade',formation);
 }
 for(const [i,o] of (technique?.swarm||[]).entries()){
  if(!close(o.x,o.y))continue;
  if(o.kind==='seed')paintShot(o,'seed');
  else grave.wraith(o,i,false);
 }
 for(const o of sub?.shots||[])paintShot(o,'subclass');
 for(const [i,o] of (sub?.spirits||[]).entries()){
  if(!close(o.x,o.y))continue;
  if(o.a?.spectralUrn)grave.wraith(o,i,true);
  else paintShot(o,'spirit');
 }
 for(const o of sub?.urns||[])if(close(o.x,o.y)){
  grave.vessel(o.x,o.y,o.progress||0,Math.atan2(o.endY-o.startY,o.endX-o.startX));
 }
 if(sub?.hostWard?.until>now&&p.hp>0){
  for(let i=0;i<6;i++)hooped(p.x,p.y,base+23,31,1.2,8,.57,now+i*tau/6,.77,21);
 }
 for(const s of p.summons||[]){
  if(!s||s.alive===false||s.hp<=0||!close(s.x,s.y))continue;
  art.body(p,s,'summon');
  const {x,y}=s,z=ground(x,y),r=limit(s.radius||s.r||12,9,21)+3;
  const color=({wolf:6,demon:1,lich:8,skeleton:8,seaNymph:2,reefGolem:2,thornling:7,elderThornbeast:7,batBeast:5})[s.kind]??4;
  const a=now*1.64+(s.companionIndex||0)*1.4;
  for(let j=0;j<3;j++){
   const angle=a+j*tau/3;
   hooped(x,y,z+1.3,r,1.1,color,.43,angle-.87,.76,3.6);
  }
  if(s.buffs?.defense?.timer>0)shell(x,y,z,r*1.38,color,a*.32,.62);
 }
 // Alistair's volumes trace the same outlines as his damage solver.
 // Preserve the open gap in moving rings and the void inside Eclipse.
 if(w.dungeonState?.veyreign)for(const e of w.enemies||[]){
  if(e.dead||e.remove)continue;
  if(e.veyreignTransform!=null){
   for(let k=0;k<4;k++)hooped(e.x,e.y,9+k*16,38+k*17,3,5,.79,now*4+k,4.8,12);
   for(let j=0;j<12;j++)crystal(...point(e.x,e.y,(j*23+now*54)%116,75,now*1.7+j*tau/12),3,8,j%2?5:0,.85);
  }
  const a=e.veyreignAttack||e.batAttack;
  if(!a)continue;
  const intensity=limit(a.elapsed/a.tell,0,1),color=a.released?5:0;
  const h=a.released?22:1.6+intensity*2.5;
  const shapes=a.shapes||[{type:'circle',...a.target,radius:75}];
  for(const s of shapes){
   const {x,y}=s;
   if(s.type==='lane'){
    const dx=Math.cos(s.angle),dy=Math.sin(s.angle);
    for(const side of [-1,1]){
     const start=[x-side*dy*s.width/2,y+side*dx*s.width/2,3];
     const end=[start[0]+dx*s.length,start[1]+dy*s.length,3];
     ray(start,end,h*.42,h*.42,color,.8,5);
    }
   }else{
    const first=s.type==='cone'?s.angle-s.spread/2:s.gap!=null?s.gap+.5:0;
    const span=s.type==='cone'?s.spread:s.gap!=null?tau-1:tau;
    for(const r of [s.radius,s.inner])if(r&&r<1400)hooped(x,y,2,r,h,color,.61,first,span);
    if(s.type==='cone')for(const angle of [first,first+span])ray([x,y,3],point(x,y,3,s.radius,angle),1,2,color,.8);
   }
  }
 }
 const state=p.combatState,move=state?.attacking&&state.attackMove;
 if(move&&move.kind!=='projectile'){
  const {swing:t,heavy,sign}=strikeMotion(move,state.attackElapsed);
  if(t>0&&t<1){
   const dir=Math.atan2(state.attackDirY,state.attackDirX);
   const r=limit(move.range||50,24,132),sweep=move.kind==='circle'?tau:(move.arcDegrees||90)*Math.PI/180;
   const eye=game.orbit?.firstPerson&&move.firstPersonMelee;
   // The first-person glove starts on the right for a positive stroke.
   // Cross the reticle when the weapon becomes active, then follow through.
   const direction=eye?-sign:sign;
   const color=heavy?0:6;
   if(heavy&&move.kind==='arc'){
    // A descending arc with a tapered tail high over the shoulder.
    const stroke=u=>point(p.x,p.y,base+7+56*Math.cos(u*1.51),r*(.32+.66*Math.sin(u*1.7)),
     dir+direction*(u-(eye?STRIKE_CONTACT:.69))*.71);
    for(let j=0;j<6;j++){
     const hi=t*(1-j*.103),lo=hi-t*.103;
     ray(stroke(lo),stroke(hi),3-j*.49,3.5-j*.49,color,.81-j*.1,4);
    }
    crystal(...stroke(t),3,5,color,.86);
   }else if(move.kind==='line'){
    const extension=eye?Math.min(1,t/STRIKE_CONTACT):t;
    const end=point(p.x,p.y,base+31,r*extension,dir);
    ray(point(p.x,p.y,base+31,eye?r*extension*.55:0,dir),end,eye?1.2:2,1,color,.73);
    crystal(...end,2,4,color,.84);
   }else{
    const phase=eye?(t<STRIKE_CONTACT?t/STRIKE_CONTACT/2:.5+(t-STRIKE_CONTACT)/(2*(1-STRIKE_CONTACT))):t;
    const angle=dir+direction*sweep*(phase-.5),trail=Math.min(.92,phase*sweep);
    hooped(p.x,p.y,base+37-18*t,r,eye?2:3.6,color,eye ? .63 : .81,angle-(direction>0?trail:0),trail,9);
    const end=point(p.x,p.y,base+40-18*t,r,angle);
    crystal(...end,2,5,color,.87);
   }
  }
 }
 if(p.actionState?.blocking&&!move){
  const angle=Math.atan2(p.dirY,p.dirX);
  for(let i=0;i<5;i++){
   const pointAt=u=>point(p.x,p.y,base+15+u,23,angle-.68+i*.34);
   ray(pointAt(0),pointAt(22),.65,.3,6,.58,4);
  }
  hooped(p.x,p.y,base+37,23,1,6,.56,angle-.68,1.36);
 }
 for(const k of ['bubbleWard','haloAegis','prismGuard']){
  const buff=p.buffs?.[k];
  if(buff?.until>now){shell(p.x,p.y,base,33,k==='bubbleWard'?2:0,now*.4,.71);break;}
 }
 for(const events of [w.effects,w.combatEffects])for(const event of events||[]){
  if(!event||onGround(event))continue;
  const fx=timedEffect(event);
  const centre=fx.stormVisual?.owner||fx.mantleVisual?.owner||fx;
  if(!close(centre.x,centre.y))continue;
  const {profile,kind,geometry,x,y,phase}=fx;
  const t=limit((fx.age||0)/(fx.ttl||.5),0,1);
  if(t>=1)continue;
  if(kind==='enemyProjectile'){paintShot(fx,'enemy');continue;}
  if(kind==='dawncarverBeam'||kind==='dawncarverStart'||kind==='dawncarverEnd')continue;
  // Respect the native path and timings of line skills. A narrow stroke
  // would lose most of its width when sampling a long cast as a whole.
  if(['thornbinderThornLash','vineWhip','waterTorrent','bloodLance','rayOfRebuke'].includes(kind)){
   const vine=kind==='thornbinderThornLash'||kind==='vineWhip';
   const water=kind==='waterTorrent',blood=kind==='bloodLance';
   const y0=y+(blood||kind==='rayOfRebuke'?10:8);
   const a=(fx.endX??fx.targetX??(x+fx.dirX*fx.range))-x;
   const b=(fx.endY??fx.targetY??(y+fx.dirY*fx.range))-(blood?y0:y);
   const range=Math.hypot(a,b);
   if(!Number.isFinite(range)||!range){art.effect(fx);continue;}
   const dx=a/range,dy=b/range;
   const span=reach(x,y0,dx,dy,range)*(water||vine?Math.min(1,(1-(1-t)**3)*1.15):1);
   const hue=vine?7:water?2:blood?4:0;
   const n=Math.ceil(span/8);
   for(const lane of water?[-1,0,1]:[0]){
    let prev=[x+dx*10,y0+dy*10,ground(x,y0)+34];
    for(let i=1;i<=n;i++){
     const u=i/n,d=u*span,phase=d*.052-t*6;
     const side=vine?Math.sin(phase)*(1-u)*13:lane*(fx.width||29)*(.3+u*.16);
     const X=x+dx*d-dy*side,Y=y0+dy*d+dx*side;
     const lift=vine?Math.sin(u*Math.PI)*17:water?Math.sin(phase+lane)*6:0;
     const q=[X,Y,floor(X,Y)+34-6*u+lift];
     const width=vine?3.4-1.9*u:lane?1.23:blood?2.2:2.7;
     ray(prev,q,width,width*.95,hue,(1-t)*(lane?.62:.94),5);
     if(vine&&i%3===0){
      const k=i%2?1:-1;
      ray(q,[X-dy*7*k-dx*4,Y+dx*7*k-dy*4,q[2]+5],2,0,7,1-t,4);
     }
     if(water&&i%3===0)ray([X-dx*5,Y-dy*5,q[2]+6],q,.85,1.1,2,.58*(1-t),4);
     prev=q;
    }
   }
   continue;
  }
  // Continuous emitters and the thrown vessel already have live geometry.
  // Skip only the flat copy of the same event. Keep impacts and chain jumps.
  if(geometry==='spectralHost'||geometry==='beam'||profile==='mythicTorrent'||
     (kind==='vampire'&&phase==='beam')||
     (kind==='combatTechnique'&&['host','thornstorm','maelstrom','conduit','litany','wayfarerRay','vampire'].includes(profile)
       &&(phase==='active'||phase==='start')))continue;
  if(kind==='abilityPresentation'&&phase!=='impact'&&
     (p.activeChannel?.abilityId===fx.abilityId||fx.abilityId==='gravecallerFuneralUrn'))continue;
  if(profile==='urn'||geometry==='urnShatter'){
   if(phase==='impact'||geometry==='urnShatter')grave.shatter(x,y,Math.min(60,fx.radius||41),t);
   else if(Number.isFinite(fx.endX+fx.endY)){
    const dx=fx.endX-x,dy=fx.endY-y-12;
    const X=x+dx*t,Y=y+12+dy*t;
    // Seed Reliquary shares the throw handler, but has a different payload.
    if(fx.abilityId==='thornbinderSeedReliquary'){
     const Z=floor(X,Y)+35-18*t+52*Math.sin(t*Math.PI);
     crystal(X,Y,Z,9,13,7,.86,t*3);
    }else grave.vessel(X,Y,t,Math.atan2(dy,dx));
   }
   continue;
  }
  const tx=fx.endX??fx.targetX,ty=fx.endY??fx.targetY;
  if(Number.isFinite(tx+ty)&&(['chain','tether','conduit','angle','pressure','undertow'].includes(profile)||kind==='waveriderSummonBolt')){
   const links=profile==='chain'||profile==='tether';
   const steps=Math.ceil(Math.hypot(tx-x,ty-y)/9);
   let prev=[x,y,floor(x,y)+32];
   for(let i=1;i<=steps;i++){
    const u=i/steps,X=x+(tx-x)*u,Y=y+(ty-y)*u;
    const h=links?-9:kind==='waveriderSummonBolt'?22:6*Math.sin(i*7+t*11);
    const q=[X,Y,floor(X,Y)+32+h*Math.sin(Math.PI*u)];
    ray(prev,q,links&&i%2?1:2,links&&i%2?1:2,links?6:profile==='conduit'?5:profile==='angle'?4:2,1-t);
    prev=q;
   }
   continue;
  }
  if(profile==='pillar'&&phase!=='start'){
   const z=floor(x,y),top=Math.min(z+260,(scene.ceilingAt?.(x,y)??Infinity)-6);
   ray([x,y,z+1],[x,y,top-12],18,5,0,(1-t)*.6);
   ray([x,y,top-12],[x,y,top],5,0,0,(1-t)*.6);
   hooped(x,y,floor(x,y)+2,(fx.radius||35)*(.4+t*.6),2,0,1-t);
   continue;
  }
  art.effect(fx);
 }
}
