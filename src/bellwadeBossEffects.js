import {BELLWADE_TALLY,isBellwadeMill} from './bellwadeQuestData.js';
import {asset} from './spriteArt.js';

const TAU=Math.PI*2;
const clamp=value=>Math.max(0,Math.min(1,value));
let reducedMotion;
export function bellwadeReducedMotion(){
 reducedMotion??=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 return !!reducedMotion?.matches;
}

function line(c,points,color,width=1){
 c.strokeStyle=color;c.lineWidth=width;c.lineJoin='bevel';
 c.beginPath();c.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
 c.stroke();
}

function circle(c,r){
 c.beginPath();c.arc(0,0,r,0,TAU);
}

function stamp(c,art,frame,x,y){
 if(!art?.ready)return;
 c.imageSmoothingEnabled=false;
 c.drawImage(art.image,frame*16,0,16,16,Math.round(x)-8,Math.round(y)-8,16,16);
}

function rootWake(c,s,t,impact){
 const lead=s.length*t;
 const edge=s.width/2;
 const debris=asset('bellwade-impact-debris');
 if(!impact&&lead>8){
  const x=Math.max(0,lead-38), span=lead-x;
  line(c,[x,-edge*.32,x+span*.36,edge*.12,x+span*.71,-edge*.18,lead,0],'#a9c2a0',2);
 }
 for(let i=0;i<12;i++){
  const x=s.length*(i+.4)/12;
  if(!impact&&x>lead-6)continue;
  const y=(i%2?-1:1)*edge*(.27+(i%3)*.15);
  const rise=impact?Math.max(3,12*(1-t)-Math.abs(lead-x)*.025):3;
  line(c,[x-7,y+2,x-2,y-1,x+3,y-rise,x+12,y-rise*.6],'#152423',impact?6:3);
  stamp(c,debris,impact?1:0,x+4,y-rise+3);
  if(impact&&i%2===0){
   stamp(c,debris,2,x+8+t*10,y-rise-2);
   stamp(c,debris,3,x+13+t*7,y-rise*.55);
  }
 }
}

function sluiceSurge(c,s,t,impact){
 const edge=s.width/2;
 if(!impact){
  const x=Math.min(s.length,18+s.length*.25*t);
  c.fillStyle='#588b92';c.fillRect(0,-edge,x,edge*2);
  line(c,[x-5,-edge+3,x+1,-edge*.57,x-3,0,x+3,edge*.57,x-4,edge-3],'#bcdad5',2);
  return;
 }
 const head=s.length*(.25+.75*t);
 const debris=asset('bellwade-impact-debris');
 const segments=8;
 c.fillStyle='#3a6d79';
 c.beginPath();c.moveTo(0,-edge);
 for(let i=0;i<=segments;i++){
  c.lineTo(head-i*17%37,-edge+i*s.width/segments);
 }
 c.lineTo(0,edge);c.closePath();c.fill();
 for(let i=0;i<segments;i++){
  const y=-edge+i*s.width/segments,x=head-i*17%37,next=head-(i+1)*17%37;
  c.fillStyle='#7fbbc1';c.fillRect(Math.max(0,x-38-i%3*12),y+4,35+i%3*10,2);
  line(c,[x,y,x+3,y+5,next-2,y+s.width/segments-4,next,y+s.width/segments],'#d1e8df',i%2?3:2);
  stamp(c,debris,2,x,y+5);
 }
}

function ritualLane(c,s,t,impact,vessel){
 const edge=s.width/2;
 if(impact){
  const tail=s.length;
  c.fillStyle=vessel?'#a7543a':'#99643c';c.fillRect(0,-edge,tail,edge*2);
  c.fillStyle=vessel?'#ef8e4d':'#edb675';c.fillRect(0,-edge*.42,tail,edge*.84);
  c.fillStyle='#f8dfad';c.fillRect(0,-Math.max(1,edge*.1*(1-t)),tail,Math.max(2,edge*.2*(1-t)));
  if(vessel)for(let i=1;i<7;i++){
   const x=tail*(i/8+.12*t),y=(i%2?-1:1)*edge*.75;
   line(c,[x-8,y,x,y-4,x+8,y],'#ffd28a',2);
  }
 }else{
  const lead=s.length*t, offset=edge*(.7-.54*t);
  for(const sign of [-1,1]){
   line(c,[0,sign*offset,lead,sign*offset],vessel?'#cb774b':'#d9ab75',1);
  }
  for(let i=1;i<=6;i++){
   const x=s.length*i/7;
   if(x<=lead)line(c,[x-5,-offset,x+4,0,x-5,offset],'#f4ce93',2);
  }
 }
}

function drawZone(c,s,cam,color,t,move,phase,ground,still=false){
 const impact=phase==='impact';
 const circleShape=s.type==='circle';
 const motion=still&&impact?.55:t;
 c.save();c.translate(s.x-cam.x,s.y-cam.y);
 if(!circleShape)c.rotate(s.angle);
 if(ground){
  c.globalAlpha*=impact?.28*(1-t):.085;
  c.fillStyle=color;
  if(circleShape){circle(c,s.radius);c.fill();}
  else c.fillRect(0,-s.width/2,s.length,s.width);
  if(circleShape){
   if(impact){
    c.globalAlpha=.64*(1-t);c.strokeStyle='#f6bf83';c.lineWidth=3;
    circle(c,s.radius*(.28+.72*motion));c.stroke();
   }
  }else{
   c.beginPath();c.rect(0,-s.width/2,s.length,s.width);c.clip();
   c.globalAlpha=impact?(still?.58:.88)*(1-t):.58;
   if(move==='root')rootWake(c,s,motion,impact);
   else if(move==='surge')sluiceSurge(c,s,motion,impact);
   else ritualLane(c,s,motion,impact,move==='vessel');
  }
 }else{
  const alpha=impact?.48*(1-t):move==='vessel'&&!circleShape?.44+.4*t:.84;
  c.globalAlpha=alpha;c.lineWidth=4;c.strokeStyle='#181a19';
  if(circleShape){circle(c,s.radius);c.stroke();}
  else c.strokeRect(0,-s.width/2,s.length,s.width);
  c.lineWidth=impact?1:2;c.strokeStyle=color;
  if(circleShape)c.stroke();else c.strokeRect(0,-s.width/2,s.length,s.width);
  if(!impact&&circleShape&&move==='vessel'){
   c.globalAlpha=.62;c.lineWidth=1;
   for(let i=0;i<4;i++){
    const a=i*TAU/4,r=s.radius*(.72+.18*t);
    const x=Math.cos(a)*r,y=Math.sin(a)*r;
    c.fillStyle='#ffe0a4';c.fillRect(Math.round(x)-2,Math.round(y)-2,4,4);
   }
  }
 }
 c.restore();
}

function drawConduit(c,cam,from,to,t,broken=false){
 const x=from.x-cam.x,y=from.y-cam.y;
 const dx=to.x-from.x,dy=to.y-from.y;
 const endX=x+dx,endY=y+dy;
 c.save();c.globalAlpha=broken?1-t:.8;
 c.setLineDash(broken?[6,8]:[3,4]);
 line(c,[x,y,endX,endY],broken?'#8c6651':'#b97446',2);
 c.setLineDash([]);
 if(!broken){
  const shift=.22+clamp((t-.09)*1.43)*.72;
  c.fillStyle='#ffe3a2';c.fillRect(Math.round(x+dx*shift)-2,Math.round(y+dy*shift)-2,5,4);
 }
 c.restore();
}

export function drawBellwadeHazards(c,w,cam,ground=false){
 if(!isBellwadeMill(w))return;
 const still=bellwadeReducedMotion();
 for(const enemy of w.enemies||[]){
  const a=enemy.bellwadeAttack;
  if(!a||enemy.dead||enemy.hp<=0)continue;
  const vessel=a.key==='vessel'&&w.objects.find(o=>o.bellwadeStation===a.station);
  if(a.released||vessel?.activated)continue;
  const progress=clamp(a.elapsed/a.tell);
  const t=still?.72:progress;
  for(const s of a.shapes){
   const travel=vessel&&s.type==='lane'?clamp((t-.2)/.8):t;
   drawZone(c,s,cam,a.color,travel,a.key,'warning',ground);
  }
  if(ground){
   if(vessel)drawConduit(c,cam,enemy,vessel,t);
   if(a.key==='names'){
    c.save();c.globalAlpha=.31*(1-progress*.42);c.strokeStyle='#739d91';
    c.beginPath();c.ellipse(Math.round(enemy.x-cam.x),Math.round(enemy.y-cam.y)+3,23+4*t,5+3*t,0,0,TAU);c.stroke();
    c.restore();
   }
  }else if(a.key==='names'){
   const tally=w.objects.find(o=>o.bellwadeAction==='tally')||BELLWADE_TALLY;
   drawTellLabel(c,enemy.bellwadeWords||a.name,tally.x-cam.x,tally.y-cam.y-95,a.color);
  }else{
   drawTellLabel(c,a.name,enemy.x-cam.x,enemy.y-cam.y-(enemy.bellwadeBoss==='sluice'?111:80),a.color);
  }
 }
 for(const fx of w.effects||[]){
  if(fx.kind==='bellwadeVesselDrain'&&ground&&Number.isFinite(fx.sourceX)){
   drawConduit(c,cam,{x:fx.sourceX,y:fx.sourceY},fx,clamp(fx.age/fx.duration),true);
  }
  if(fx.kind!=='bellwadeImpact'&&fx.kind!=='bellwadePracticeTell')continue;
  const impact=fx.kind==='bellwadeImpact';
  const t=clamp((fx.age||0)/(fx.duration||(impact?.34:1.45)));
  if(t>=1)continue;
  for(const s of fx.shapes)drawZone(c,s,cam,fx.color,t,fx.move||'root',impact?'impact':'warning',ground,still);
 }
}

function drawTellLabel(c,text,x,y,color){
 c.save();c.textAlign='center';c.font='bold 12px Georgia';
 c.strokeStyle='#161a18';c.fillStyle=color;c.lineWidth=3;
 c.strokeText(text,x,y,280);c.fillText(text,x,y,280);c.restore();
}
