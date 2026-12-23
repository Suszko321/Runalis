import {ELITE_MODIFIERS} from './encounterData.js';
import {getEliteStatePresentation} from './eliteEncounterSystem.js';

const legacy={swift:'Swift',blink:'Blink',charger:'Charging',armoured:'Armoured',summoner:'Rune-Mad',
 fleeing:'Relic-Bearer',burning:'Burning',frozen:'Frozen',vampiric:'Vampiric',poisoned:'Poisoned'};
const known=m=>Object.hasOwn(ELITE_MODIFIERS,m)||Object.hasOwn(legacy,m);
export function modifierKinds(e){
 if(!e||e.hp<=0||e.dead||e.remove||e.alive===false||e.friendly||e.arenaDormant||e.dormant)return [];
 const ids=Array.isArray(e.eliteModifiers)?e.eliteModifiers.filter(known):[];
 if(known(e.eliteModifier)&&!ids.includes(e.eliteModifier))ids.push(e.eliteModifier);
 return [...new Set(ids)].slice(0,3);
}
export const modifierNames=ids=>ids.map(m=>ELITE_MODIFIERS[m]?.name||legacy[m]).join(' · ');

const fraction=n=>n-Math.floor(n);
const pulse=(t,i)=>Math.sin(t*2.7+i*2.4);
const fern=0x47d87b,mint=0xb9ff9d,ice=0x65dafa,glint=0xe1ffff,gold=0xf0b856,steel=0x8d9fb2;
function spark(draw,[x,y,z],r,color,fade=1){
 draw([x,y,z-r],[x,y,z+r],r*.74,r*.45,color,fade);
}

// An unbroken bough branches into two-colour leaves. During the chant
// new shoots unfurl and pulses travel from the caster to injured allies.
function bloom(draw,at,t,force,detail){
 const sway=2*Math.sin(t*2.2),tip=19+force*9;
 const stem=[at(-4,0,-14),at(3,2,-4),at(2+sway,1,6),at(9+sway,-1,tip)];
 for(let i=0;i<3;i++)draw(stem[i],stem[i+1],2.4-i*.46,1.8-i*.61,force>.5?mint:fern);
 for(let i=0;i<(detail?6:4);i++){
  const side=i%2?1:-1,j=Math.floor(i/2),p=stem[j+1];
  const reach=8+force*5+2*pulse(t,i);
  const mid=[p[0]+reach*.52*side,p[1]+side*3,p[2]+3];
  const end=[p[0]+reach*side,p[1]+side*5,p[2]+7+pulse(t,i)*2];
  draw(p,mid,.65,3.3,0x239866);draw(mid,end,3.3,0,i%2?mint:0x73f49b);
 }
 spark(draw,stem[3],2.8+force*1.8,0xfff8c6);
 for(let i=0;i<(detail?5:2);i++){
  const f=fraction(t*.57+i*.382);
  spark(draw,at(9*Math.cos(i*4+f*3),6*Math.sin(i*4+f*3),f*45-15),1.6+force,mint,Math.sin(f*Math.PI));
 }
}

function healStreams(e,world,z,draw,state,time,height){
 const released=state.healReleased,progress=released?state.healReleaseProgress:state.healProgress;
 if(released)for(let i=0;i<14;i++){
  const a=i*2.4,d=16+progress*(23+i%4*4),s=Math.sin(a),c=Math.cos(a);
  const x=e.x+d*c,y=e.y+d*s,h=height+18+i%3*8+progress*26;
  draw([x,y,h],[x+c*7,y+s*7,h+6],2.7,0,i%2?mint:fern,1-progress);
 }
 if(!e.eliteHealing)return;
 let linked=0;
 for(const ally of world.enemies||[]){
  if(ally===e||ally.hp<=0||ally.hp>=ally.maxHp||ally.remove||ally.dead||Math.hypot(ally.x-e.x,ally.y-e.y)>=180)continue;
  const end=z(ally);
  for(let i=0;i<7;i++){
   const f=fraction(time*.86+i/7),curve=Math.sin(f*Math.PI);
   const x=e.x+(ally.x-e.x)*f,y=e.y+(ally.y-e.y)*f;
   const h=height+(end-height)*f+21+curve*21+4*Math.sin(f*14+time);
   draw([x,y,h],[x+4*Math.cos(f*10),y+3,h+4],2+progress,0,i%2?fern:mint,.84);
  }
  if(++linked===4)break;
 }
}

function ward(draw,at,charge,guard){
 // Overlapping iron lames, a brass spine and three studs. The raised
 // shield moves onto the actual guarded side and its studs light on hit.
 const size=guard?1.29:.86;
 for(let i=-2;i<=2;i++){
  const a=Math.abs(i),x=4*i*size,y=-a*1.7;
  const hi=at(x,y,(12-a*2)*size),lo=at(x,y,(-15+a*4)*size);
  draw(lo,hi,1.7*size,2.4*size,i===0?gold:0x596384);
  draw(hi,at(x,y,(14-a*2)*size),2.35*size,2*size,0xffdf8a);
  if(a===2)draw(lo,hi,.95,1.1,gold);
 }
 for(let i=-1;i<=1;i++)spark(draw,at(5*i*size,3,2*size),2.3,charge>i+1?0xfff2a9:0xc7803c);
}

function rampart(draw,at,t){
 for(let i=0;i<3;i++){
  const y=i%2?1:-1;
  draw(at(-6,y,-7+i*6),at(6,y,-7+i*6),3.2,3.2,i===1?0x966354:0x724b45);
  draw(at(-6,y+3,-9+i*6),at(6,y+3,-9+i*6),.7,.7,0xe55522);
 }
 for(const side of [-1,1]){
  draw(at(side*5,0,7),at(side*6,0,15),2.7,2.6,0xc8845d);
  for(let i=0;i<4;i++){
   const x=side*(6+i*Math.sin(t*2)*1.14);
   draw(at(x,1,-10-i*4),at(x,1,-14-i*4),1.35,.93,i%2?0x593e36:0xf9b168);
  }
 }
 spark(draw,at(0,4,1),3.2,0xff9940);
}

function meteor(draw,at,t){
 // A shouldered iron shell with glowing seams and a smoking fuse.
 draw(at(0,0,-11),at(0,0,-4),1.5,6,0xfa9342);
 draw(at(0,0,-4),at(0,0,6),6.1,5.8,0x523e44);
 for(const i of [-4,3])draw(at(0,0,i),at(0,0,i+2),6.5,6.5,0xe3853f);
 draw(at(0,0,6),at(1,0,11),5,2,0xb57b4a);
 draw(at(1,0,10),at(5,0,14),1,1,gold);
 for(let i=0;i<6;i++){
  const f=fraction(t*1.6+i/6);
  spark(draw,at(5+f*4+Math.sin(f*7),Math.cos(i)*3,14+f*19),2+f*3,f<.44?0xffffaa:0x9e8781,1-f);
 }
}

function frost(draw,at,t,snapped){
 for(let j=-1;j<=1;j++){
  const lift=(j===0?20:10)+2*Math.sin(t*2+j*3);
  const root=at(2*j,0,-11),ridge=at(7*j,j*4,lift*.4),tip=at(j*11,j*5,lift);
  draw(root,ridge,2,4,0x2584ca);
  draw(ridge,tip,4,0,snapped?0x99a0fc:ice);
  draw(at(7*j+2,j*4,lift*.4),tip,1,0,glint);
 }
 for(let i=0;i<4;i++){
  const f=fraction(t*.66+i/4);
  spark(draw,at(Math.sin(i*4+f)*13,i*2-4,17-f*34),1.7,glint,1-f*.8);
 }
}

function lightning(draw,at,t){
 const tick=Math.floor(t*6);
 for(let j=0;j<2;j++){
  let prev=at(-8+j*10,0,-15+j*7);
  for(let i=1;i<=6;i++){
   const x=i*1.6+j*6+(i%2?3:-3)+6.3*Math.sin(tick*.9+i*2.3+j);
   const next=at(x-8,3*Math.sin(i+tick),i*6-16+j*3);
   draw(prev,next,j?.95:1.9,j?.6:1.3,j?0x7899ff:0xffc531);
   if(!j)draw(prev,next,1,1,0xffffe0);
   if(i===3)draw(next,at(x+3,3,12),1.3,0,glint);
   prev=next;
  }
 }
}

function flames(draw,at,t,blue){
 for(let i=-1;i<=1;i++){
  const f=fraction(t*1.23+(i+1)*.333),x=6*i;
  const mid=at(x+2*Math.sin(t*5+i),3*i,-1),foot=at(x*.72,2*i,-15+4*f);
  const top=at(x+Math.sin(i+t*6)*5,4*i,19-6*Math.abs(i)+pulse(t,i)*6);
  draw(foot,mid,3,4.6,blue?0x5077ef:0xd8341c);
  draw(mid,top,4.7,0,blue?0x39d5ff:0xff8528);
  draw(foot,at(x,3*i,8+4*f),2.5,.4,blue?glint:0xffed7c);
  spark(draw,at(x+5*Math.sin(f*5+i),i*6,12+f*18),1.7,blue?ice:gold,1-f);
 }
}

function twister(draw,at,t){
 // Two ragged, rising currents with torn-off fragments of rubble.
 for(let j=0;j<2;j++){
  let prev=at(0,0,-19);
  for(let i=1;i<=9;i++){
   const a=i*.64-t*3.2+j*Math.PI,r=2+i*1.32;
   const next=at(Math.cos(a)*r,Math.sin(a)*r,i*4-19);
   draw(prev,next,1.5+i*.21,i===9?0:2.1+i*.21,j?0xd894fa:0x8e54d3,.86);
   if(i%4===0)spark(draw,at(Math.cos(a)*r*1.5,Math.sin(a)*r*1.5,i*4-14),2.7,0xeaccff);
   prev=next;
  }
 }
}

function oldEnchantment(draw,at,t,kind){
 if(kind==='vampiric'||kind==='swift'){
  const bat=kind==='vampiric',color=bat?0xdb2c56:0xb7f2e6;
  for(let j=0;j<5;j++){
   const flap=Math.sin(t*4)*4,wing=at(5+j*3,j,14-j*2+flap);
   draw(at(j,0,-8),wing,1.9,1.4,color);
   draw(wing,at(7+j*3,3,-1-j*3+flap),2.1,0,bat?0x73153e:glint);
  }
 }else if(kind==='blink'){
  for(let i=0;i<7;i++){
   const k=fraction(t*1.3+i/7);
   draw(at(-8,i*2,k*35-19),at(9,i*2,k*35-12),2.4,.3,i%2?0xe984ee:0x917ffe,Math.sin(k*Math.PI));
  }
 }else if(kind==='charger'){
  draw(at(-5,0,-14),at(6,0,-5),5,4,0xc17843);
  draw(at(6,0,-5),at(7,0,7),4,2,0xecd096);
  draw(at(7,0,7),at(2,0,19),2,0,0xfff1c6);
 }else if(kind==='armoured'){
  for(let i=0;i<4;i++)draw(at(-5,i,10-i*6),at(7,i,6-i*6),3.8,2.8,i%2?steel:0x515b71);
 }else if(kind==='poisoned'){
  for(let i=0;i<6;i++){
   const f=fraction(t*.91+i*.34);
   draw(at(7*Math.cos(i),i,14-f*32),at(7*Math.cos(i),i,22-f*32),3,0,i%2?0xb7e332:0x68a932,1-f);
  }
 }else if(kind==='summoner'){
  draw(at(0,0,-6),at(0,0,6),4.2,7,0xb0eada);
  for(const x of [-3,3])spark(draw,at(x,6,1),2.5,0x285767);
  for(const x of [-1,1])draw(at(x*6,0,2),at(x*8,0,15),2,0,ice);
  for(let i=0;i<4;i++)draw(at(i*2-3,4,-3),at(i*2-3,4,-11),1.2,.1,0x96cabc);
 }else if(kind==='fleeing'){
  for(let i=0;i<5;i++){
   const f=fraction(i/5+t*.76);
   draw(at(i*4-8,0,14-f*27),at(i*4-8,1,18-f*27),3,2.5,i%2?0xffeb75:gold,1-f);
  }
 }
}

function drawWake(draw,kind,e,height,at,t,sign){
 const foot=at(-9,-5,0),root=[foot[0],foot[1],height+2];
 if(kind==='regenerator'||kind==='freezer'){
  const joint=at(-10,-3,-18),tip=at(-4,0,-12),color=kind==='regenerator'?0x37a760:ice;
  if(kind==='regenerator'){
   const bend=[root[0]+sign*4,root[1]-3,height+7];
   draw(root,bend,1.4,1.9,0x176941);draw(bend,joint,1.7,1.1,color);
  }else draw(root,joint,3.1,0,0x4799df);
  draw(joint,tip,1.8,1.1,color);
  draw(joint,at(4,-4,-14),2.3,0,kind==='regenerator'?mint:glint);
 }
 if(kind==='shocker'){
  let prev=at(-6,0,9);
  for(let j=1;j<6;j++){
   const next=at(-6-j*3,4*Math.sin(t*11+j*3),9+j*3+4*Math.sin(t*8+j*2));
   draw(prev,next,1,.8,j%2?glint:gold);prev=next;
  }
 }
 const colors={waller:0xf58940,molten:0xff9635,freezer:0xc6f7ff,artillery:0xf1b776,shocker:0xc6defc,
  regenerator:mint,vortex:0xe89eff,bulwark:0xfedb85};
 if(!colors[kind])return;
 for(let j=0;j<7;j++){
  const f=fraction(t*(kind==='waller'?.52:.88)+j*.37);
  const u=2.39*j+sign*f*4,v=f*54-28;
  const point=at(Math.sin(u)*11,Math.cos(u)*14,v);
  const size=(kind==='waller'?3.7:1.6)*Math.sin(f*Math.PI);
  draw(point,at(Math.sin(u)*10,Math.cos(u)*14,v+size*2),size,size*.33,
   kind==='waller'&&j%2?0x9b7460:colors[kind],.75);
 }
}

export function paintModifier(draw,kind,at,t,detail,force=0,charge=0){
 switch(kind){
  case 'regenerator':return bloom(draw,at,t,force,detail);
  case 'waller':return rampart(draw,at,t);
  case 'artillery':return meteor(draw,at,t);
  case 'bulwark':return ward(draw,at,charge,false);
  case 'shocker':return lightning(draw,at,t);
  case 'freezer':case 'frozen':return frost(draw,at,t,kind==='frozen');
  case 'burning':case 'molten':return flames(draw,at,t,kind==='burning');
  case 'vortex':return twister(draw,at,t);
  default:return oldEnchantment(draw,at,t,kind);
 }
}

// Wards face the locked guard bearing. The paired effects use the actor's
// world heading, independent of camera yaw. Extra affixes occupy separate
// shoulders and the upper back, including at rest between attack cycles.
export function drawEliteBody(draw,e,ids,world,z,time,distance=0){
 if(!ids.length)return;
 const base=z(e),state=getEliteStatePresentation(e);
 const angle=Math.atan2(e.dirY||0,e.dirX||0);
 const dx=Math.cos(angle),dy=Math.sin(angle);
 const detail=distance<420,scale=Math.min(1.33,.86+distance*.00065);
 const spread=Math.max(20,Math.min(35,(e.r||e.radius||14)+8)),height=36+(e.lastwatchCastellan?12:0);
 const id=String(e.id||e.name||'a');
 const beat=time+((id.charCodeAt(id.length-1)+id.length)%17)*.33;
 for(let i=0;i<Math.max(2,ids.length);i++){
  const kind=ids[i]||ids[0],sign=i===0?-1:1,t=beat+i*.69;
  const third=i===2;
  const bob=kind==='vortex'||kind==='artillery';
  const side=third?0:sign*(spread+(bob?6:2)*Math.sin(1.8*t));
  const back=third?10:(bob?16:7)*Math.cos(1.6*t);
  if(kind==='bulwark'&&e.eliteGuardActive)continue;
  const cx=e.x-dy*side-dx*back,cy=e.y+dx*side-dy*back;
  const low=kind==='freezer'||kind==='molten'||kind==='burning';
  const lift=third?34:low?-14:kind==='artillery'?10:0;
  const h=base+height+lift+(third?0:sign*6)+3*Math.sin(t*3);
  const moving=kind==='artillery'||kind==='vortex'||kind==='blink';
  const turn=moving?t*1.05:.17*Math.sin(t*2),c=Math.cos(angle+turn),s=Math.sin(angle+turn);
  const size=scale*(ids.length===1&&i===0?.81:1);
  const at=(x,y,k)=>[cx+(-s*x*sign+c*y)*size,cy+(c*x*sign+s*y)*size,Math.max(base+1,h+k*size)];
  const force=e.eliteHealing?state.healProgress:state.healReleased?1-state.healReleaseProgress:0;
  if(!third&&detail)drawWake(draw,kind,e,base,at,t,sign);
  paintModifier(draw,kind,at,t,detail,force,state.guardCharge);
 }
 if(e.eliteGuardActive&&ids.includes('bulwark')){
  const x=e.eliteGuardX||0,y=e.eliteGuardY||0;
  ward(draw,(u,v,k)=>[e.x+x*(spread+v)-y*u,e.y+y*(spread+v)+x*u,base+25+k],state.guardCharge,true);
 }
 if(e.eliteHealing||state.healReleased)healStreams(e,world,z,draw,state,time,base);
}
