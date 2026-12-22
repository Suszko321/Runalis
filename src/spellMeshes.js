// Spell geometry lives in simulation coordinates. The same camera, depth
// buffer and terrain heights apply to every strike, ward and particle.
import {strikeMotion} from './shoulderMotion.js';
import {isPassable} from './world.js';
import {fixtureAt} from './worldContacts.js';
import {floorHeight} from './orbitCamera.js';
import {getSkillPresentationProfile} from './skillPresentationRenderer.js';
import {getCombatTechniqueState} from './combatExpansion.js';
import {getCombatProjectiles} from './combat.js';
import {getAbilityById} from './data.js';

const tau=Math.PI*2,limit=(x,a,b)=>Math.min(b,Math.max(a,x));
const tones=[
 ['#78442d','#e28436','#ffd373','#fff5c5'],['#942c1e','#e7491c','#ff9f36','#ffe8ad'],
 ['#28448a','#407fdd','#5ee6ff','#ebffff'],['#1d675b','#42b194','#88f4b1','#e9ffe6'],
 ['#4c267e','#8954dd','#ca97fc','#fff2ff'],['#75192c','#b32047','#ff566e','#ffd8cb'],
 ['#645632','#af9a62','#ede6bc','#ffffff'],['#3e5523','#6f9d3e','#bfdf6a','#fff8bb']
];
let palette;
function ink(){
 if(palette)return palette;
 const img=document.createElement('canvas');img.width=4;img.height=tones.length;
 const pen=img.getContext('2d');
 tones.forEach((r,y)=>r.forEach((color,x)=>{pen.fillStyle=color;pen.fillRect(x,y,1,1);}));
 return palette=img;
}
function hue(theme){
 if(/blood|vamp|crimson|sanguine|sinful|bleed|curse/.test(theme))return 5;
 if(/frost|water|cryo|tide|wave|hydro|ice|nymph|reef|torrent|sunken/.test(theme))return 2;
 if(/flam|burn|fire|infer|demon|hell|explosion|ember|meteor/.test(theme))return 1;
 if(/vine|thorn|root|briar|fae|nature|petal|seed|wolf/.test(theme))return 7;
 if(/heal|mend|spirit|renew|ward|aegis|life/.test(theme))return 3;
 if(/grave|necrot|eldritch|void|lich|summon|soul|spectral|shadow|skeleton|blink/.test(theme))return 4;
 if(/arrow|shot|slash|pierce|weapon|spear|blade|sweep|dagger/.test(theme))return 6;
 return 0;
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
 const {crystal,ray,hooped,shell}=primitives(pass);
 const floor=(x,y)=>floorHeight(w,x,y);
 const close=(x,y)=>Number.isFinite(x+y)&&(x-p.x)**2+(y-p.y)**2<650*650;
 const base=floor(p.x,p.y);
 function reach(x,y,dx,dy,range){
  for(let d=6;d<=range;d+=6){
   const u=x+dx*d,v=y+dy*d;
   if(!isPassable(w,u,v)||fixtureAt(w,u,v))return d-6;
  }
  return range;
 }
 function missile(o,kind){
  if(!o||o.alive===false||!close(o.x,o.y))return;
  const {x,y}=o,theme=(o.kind+' '+o.profile+' '+o.abilityId+' '+kind).toLowerCase();
  const metal=/arrow|dagger|boltshot|harpoon/.test(theme);
  const a=Math.atan2(o.dirY??o.vy??0,o.dirX??o.vx??1),dx=Math.cos(a),dy=Math.sin(a);
  const z=floor(x,y)+31,color=hue(theme),r=metal?1:limit(o.radius||o.r||4,2,7);
  const length=metal?27:r*4;
  const head=[x,y,z],tail=[x-dx*length,y-dy*length,z];
  ray(tail,head,metal?1:.25,r,color,.86);
  ray(head,[x+dx*(metal?9:5),y+dy*(metal?9:5),z],metal?3:r,0,color,.88);
  if(!metal){
   crystal(x,y,z,r,r*1.25,color,.84,now*6);
   for(let j=0;j<3;j++){
    const u=now*12+j*2.1;
    crystal(x-(4+j*7)*dx-dy*Math.cos(u)*r,y-(4+j*7)*dy+dx*Math.cos(u)*r,z+Math.sin(u)*r,1.4,2,color,.69);
   }
   scene.light(x,y,z,.52);
  }
 }
 for(const o of getCombatProjectiles(p))missile(o,p.classId);
 const technique=getCombatTechniqueState(p);
 for(const o of technique?.projectiles||[])missile(o,p.classId);
 for(const o of technique?.swarm||[])if(close(o.x,o.y))crystal(o.x,o.y,floor(o.x,o.y)+29,4,7,hue(String(o.abilityId).toLowerCase()),.85,now);
 for(const s of p.summons||[]){
  if(!s||s.alive===false||s.hp<=0||!close(s.x,s.y))continue;
  const {x,y}=s,z=floor(x,y),r=limit(s.radius||s.r||12,9,21)+3;
  const color=hue((s.kind+' '+s.sourceAbilityId+' '+s.evolutionStage).toLowerCase());
  const a=now*1.64+(s.companionIndex||0)*1.4;
  for(let j=0;j<3;j++){
   const angle=a+j*tau/3;
   const top=8+7*Math.sin(angle*2)+j*4;
   const pos=point(x,y,z+top,r,angle);
   crystal(pos[0],pos[1],pos[2],1.35,3,color,.82,angle);
   hooped(x,y,z+1.3,r,1.1,color,.43,angle-.87,.76,1.6);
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
   const color=heavy?0:6;
   if(heavy&&move.kind==='arc'){
    // A descending arc with a tapered tail high over the shoulder.
    const stroke=u=>point(p.x,p.y,base+7+56*Math.cos(u*1.51),r*(.32+.66*Math.sin(u*1.7)),dir+sign*(u-.69)*.71);
    for(let j=0;j<6;j++){
     const hi=t*(1-j*.103),lo=hi-t*.103;
     ray(stroke(lo),stroke(hi),3-j*.49,3.5-j*.49,color,.81-j*.1,4);
    }
    crystal(...stroke(t),3,5,color,.86);
   }else if(move.kind==='line'){
    const end=point(p.x,p.y,base+31,r*t,dir);
    ray([p.x,p.y,base+31],end,2,1,color,.73);
    crystal(...end,2,4,color,.84);
   }else{
    const angle=dir+sign*sweep*(t-.5),trail=Math.min(.92,t*sweep);
    hooped(p.x,p.y,base+37-18*t,r,3.6,color,.81,angle-(sign>0?trail:0),trail,9);
    const end=point(p.x,p.y,base+40-18*t,r,angle);
    crystal(...end,2,5,color,.87);
   }
  }
 }
 const visual=p.visualAction;
 if(!move&&visual?.abilityId&&now>=visual.startedAt&&now<visual.startedAt+visual.duration){
  const t=limit((now-visual.startedAt)/visual.duration,0,1),color=hue((visual.abilityId+' '+visual.kind+' '+p.classId).toLowerCase());
  const dir=Math.atan2(p.dirY,p.dirX),scale=1-t;
  const X=p.x+Math.cos(dir)*18,Y=p.y+Math.sin(dir)*18;
  const ritual=/summon|ward|heal|guard/.test(visual.kind);
  for(const s of [-1,1]){
   const u=dir+s*(.78-scale*.47);
   const end=point(X,Y,base+34+scale*17,10+14*t,u);
   const start=point(p.x,p.y,base+34,14,dir+s*1.3);
   ray(start,end,.67,scale*2.6,color,scale*.77,4);
   crystal(...end,scale*4,scale*7,color,scale,now*4);
  }
  if(ritual)hooped(p.x,p.y,base+3+t*34,29,2,color,scale,now,4.9,8);
 }
 if(p.actionState?.blocking&&!move){
  const angle=Math.atan2(p.dirY,p.dirX);
  for(let i=0;i<5;i++){
   const pointAt=u=>point(p.x,p.y,base+15+u,23,angle-.68+i*.34);
   ray(pointAt(0),pointAt(22),.65,.3,6,.58,4);
  }
  hooped(p.x,p.y,base+37,23,1,6,.56,angle-.68,1.36);
 }
 const ch=p.activeChannel||(p.abilityCharge?.active&&p.abilityCharge);
 if(ch){
  const a=getAbilityById(ch.abilityId),theme=(ch.abilityId+' '+a?.effectProfile).toLowerCase(),color=hue(theme);
  const dx=ch.dirX??ch.aimX??p.dirX,dy=ch.dirY??ch.aimY??p.dirY;
  const x=p.x+dx*22,y=p.y+dy*22,z=base+34;
  const r=4+6*(ch.progress||0);
  crystal(x,y,z,r,r*1.6,color,.84,now*5);
  hooped(x,y,z-4,r*1.8,2,color,.71,now*4,4.8,5);
  if(p.activeChannel&&/ray|beam|dawncarver|tether|lance|bolt|torrent/.test(theme)){
   const range=reach(p.x,p.y,dx,dy,limit(ch.range||a?.range||200,15,520));
   const end=[p.x+dx*range,p.y+dy*range];
   const target=[end[0],end[1],floor(...end)+30];
   ray([x,y,z],target,3.2,4.8,color,.88);
   ray([x,y,z],target,7,9,color,.24);
   crystal(...target,7,12,color,.75,now*6);
  }
 }
 for(const k of ['bubbleWard','haloAegis','prismGuard','defense']){
  const buff=p.buffs?.[k];
  if(buff&&(buff.timer>0||buff.until>now)){shell(p.x,p.y,base,33,k==='bubbleWard'?2:0,now*.4,.71);break;}
 }
 // Preserve authored ground warnings, add volume to releases, impacts,
 // fields and moving spells. Coalesce duplicate records from a single cast.
 const seen=new Set();
 for(const fx of [...(w.effects||[]),...(w.combatEffects||[])]){
  if(!fx||!close(fx.x,fx.y)||fx.kind==='enemyTelegraph'||fx.kind==='bossTelegraph'||fx.layer==='warning')continue;
  const profile=getSkillPresentationProfile(fx.abilityId);
  const theme=[fx.kind,fx.profile,fx.abilityId,profile?.effect,fx.particleShape].join(' ').toLowerCase();
  const {x,y}=fx,t=limit((fx.age||0)/(fx.ttl||.5),0,1),fade=1-t;
  if(fade<=0)continue;
  if(fx.kind==='enemyProjectile'){missile(fx,fx.element);continue;}
  const key=[Math.round(x/8),Math.round(y/8),fx.abilityId||fx.kind,fx.phase||''].join('|');
  if(seen.has(key))continue;
  seen.add(key);
  const z=floor(x,y),color=hue(theme);
  const r=limit(fx.radius||fx.width||26,6,165),dir=Math.atan2(fx.dirY??p.dirY??0,fx.dirX??p.dirX??1);
  const tx=fx.endX??fx.targetX,ty=fx.endY??fx.targetY;
  if(Number.isFinite(tx+ty)){
   const a=[x,y,z+30],b=[tx,ty,floor(tx,ty)+26];
   if(/urn|seed|bomb|toss/.test(theme)){
    const X=x+(tx-x)*t,Y=y+(ty-y)*t,H=z+21+Math.sin(t*Math.PI)*61;
    crystal(X,Y,H,7,9,color,.89,t*8);
    ray([X,Y,H],[X-(tx-x)*.09,Y-(ty-y)*.09,H-6],3,.2,color,.74);
   }else{
    ray(a,b,1.8,1.1,color,fade*.85);
    const end=[tx,ty,floor(tx,ty)+26];
    crystal(...end,4,7,color,fade,dir);
   }
  }else if(/shield|ward|guard|aegis|bubble|barrier/.test(theme)){
   shell(x,y,z,limit(r,19,46),color,t*2,fade*.92);
  }else if(/heal|summon|bless|mend|revive|purif|ritual|regen|consecr/.test(theme)){
   hooped(x,y,z+2+t*22,r*(.75+.2*t),1.9,color,fade*.7);
   for(let i=0;i<6;i++){
    const turn=t*2+i*tau/6,pt=point(x,y,z+5+50*((i*.37+t)%1),r*.72,turn);
    crystal(...pt,2.2,5,color,fade,turn);
   }
  }else if(/beam|ray|lance|lash|hook|spear|breath|tether/.test(theme)&&fx.range>0){
   const target=point(x,y,z+27,reach(x,y,Math.cos(dir),Math.sin(dir),Math.min(500,fx.range)),dir);
   ray([x,y,z+33],target,5,1.8,color,fade);
  }else if(/field|thorn|trap|root|slam|pillar|storm|eruption|spike|spout|frost|ice/.test(theme)){
   const extent=r*(.58+.32*t),height=(12+Math.min(r,36))*Math.sin(Math.PI*t);
   for(let i=0;i<7;i++){
    const a=i*tau/7+dir,X=x+Math.cos(a)*extent,Y=y+Math.sin(a)*extent;
    const h=height*(.8+.24*Math.cos(4*a));
    const F=floor(X,Y);
    crystal(X,Y,F+h*.28,Math.min(6,r/6),h,color,fade,a,5*Math.cos(a),5*Math.sin(a));
   }
  }else{
   const impact=fx.phase==='impact'||/hit|impact|contact|strike|slash/.test(theme);
   const n=impact?7:4;
   for(let i=0;i<n;i++){
    const a=i*tau/n+dir,R=(.13+t)*Math.min(46,r);
    const pos=point(x,y,z+(impact?26:16)+Math.sin(Math.PI*t)*(14+i*3),R,a);
    crystal(...pos,1.5+fade,3+fade*3,color,fade,a,4*Math.cos(a),4*Math.sin(a));
   }
  }
 }
}
