import {mythicalChannelGeometry} from './mythicalEquipmentSystem.js';

const tau=Math.PI*2;
// These use the live channel direction, contact distance and elapsed time.
// A channel is one moving object, even when the simulation emits many ticks.
export function channelVolumes(p,tools,grave,floor,reach){
 const {ray,hooped,crystal}=tools,{x,y}=p,z=floor(x,y),charge=p.abilityCharge;
 if(charge?.active){
  const dx=charge.aimX??p.dirX,dy=charge.aimY??p.dirY;
  const t=Math.min(1,Math.max(0,charge.progress||0));
  const color=charge.subclassId==='petalknight'?10:charge.blastRadius?1:6;
  // A short open arc at the hand. No filled disc between camera and target.
  hooped(x+dx*17-dy*9,y+dy*17+dx*9,z+34,6+t*2,.82,color,.62,-t*tau,.25+t*5.4,5);
  if(charge.blastRadius>0)for(let i=0;i<16;i++)
   hooped(x,y,z+1.5,charge.blastRadius,1,color,.45,i*tau/16,.19);
 }
 const c=p.activeChannel;
 if(!c)return;
 const shape=mythicalChannelGeometry(p,c);
 if(shape.invalid)return;
 const {dirX:dx,dirY:dy}=shape,age=c.elapsed||0,a=c.ability||{};
 const range=c.frostBeamLength??c.visualRange??c.range??a.range??180;
 const profile=c.profile;
 if(profile==='maelstrom'){
  const flow=Math.min(3,Number(p.passiveState?.hydromancerFlowStacks||0));
  const r=range*(1+flow*.08);
  for(let j=0;j<3;j++){
   let prev;
   for(let i=0;i<=32;i++){
    const u=i/32,angle=u*1.5*tau+age*2+j*tau/3;
    const X=x+Math.cos(angle)*r*u,Y=y+Math.sin(angle)*r*u;
    const q=[X,Y,floor(X,Y)+4+(1-u)*34+Math.sin(angle*2)*3];
    if(i)ray(prev,q,1.7,2.2,2,.54,4);
    prev=q;
   }
  }
  return;
 }
 if(profile==='litany'||(profile==='subclass'&&c.subclassMode!=='beam'&&!a.frostBeam&&!a.spectralHost)){
  if(c.subclassMode==='projectileChannel')return; // Each butterfly has its own path.
  const color=a.subclassId==='petalknight'?10:profile==='litany'?6:0;
  const radius=Math.min(112,a.subclassRadius||range);
  for(let i=0;i<8;i++){
   const angle=i*tau/8+age*.7;
   const X=x+Math.cos(angle)*29,Y=y+Math.sin(angle)*29;
   const top=z+34+7*Math.cos(age*5+i);
   ray([X,Y,z+10],[X,Y,top],1.4,.7,color,.53,4);
   hooped(x,y,z+3,radius,1.5,color,.52,angle,.44,2);
  }
  return;
 }
 const length=reach(x,y,dx,dy,range);
 if(length<=0)return;
 if(profile==='host'||a.spectralHost){
  grave.host(x,y,dx,dy,length,age,!!a.spectralHost);return;
 }
 const hand=Math.min(15,length*.45);
 const at=(t,side=0,lift=0)=>{
  const d=hand+(length-hand)*t;
  const X=x+d*dx-dy*side,Y=y+d*dy+dx*side;
  return [X,Y,floor(X,Y)+36-t*7+lift];
 };
 if(profile==='thornstorm'||shape.mode==='torrentSweep'){
  const briar=profile==='thornstorm',n=briar?2:5;
  for(let i=0;i<n;i++){
   let prev=at(0);
   for(let j=1;j<=18;j++){
    const t=j/18,angle=t*11+age*6+i*2;
    const offset=(i/(n-1)-.5)*(briar?41:shape.width);
    const q=at(t,(offset+Math.sin(angle)*7)*Math.min(1,t*4),Math.cos(angle)*6);
    ray(prev,q,1.5,1.9,briar?7:2,.61,5);
    if(briar&&j%3===1)crystal(...q,2,6,7,.73,angle,dx*6,dy*6);
    prev=q;
   }
  }
  return;
 }
 const arc=profile==='conduit'||shape.mode==='starChain';
 const color=a.frostBeam?2:profile==='vampire'||profile==='conduit'?5:
  profile==='wayfarerRay'||shape.mode==='starChain'?4:c.abilityId==='lightbringerDawncarver'?0:6;
 const r=Math.min(4.2,Math.max(1.3,(c.width||a.beamWidth||16)*.13));
 const count=Math.max(2,Math.ceil(length/14));
 let prev=at(0);
 for(let i=1;i<=count;i++){
  const t=i/count,phase=age*11-i*2.28;
  const spread=arc&&i<count?6:0;
  const end=at(t,spread*Math.cos(phase),spread*Math.sin(phase));
  ray(prev,end,r*.72,r,color,.72);
  if(i%3===1){
   const pulse=(age*2+i/count)%1;
   const q=at(pulse,Math.cos(phase)*r*1.65,Math.sin(phase)*r*1.65);
   if(a.frostBeam)crystal(...q,2.5,4,2,.82,phase,dx*4,dy*4);
   else ray(q,at(Math.min(1,pulse+.04)),.4,1.2,color,.61,4);
  }
  prev=end;
 }
}
