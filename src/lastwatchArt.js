import {paintFortGate,leverArt,paintFixture} from './thresholdArt.js';
import {surfaceRect,material,scenery,glow as firelight,shade} from './highlandArt.js';
import {TILE} from './data.js';
import {LASTWATCH_CRYPTS_ID,LASTWATCH_GATES} from './lastwatchLayout.js';
import {drawGarrisonDead,drawLastwatchDevice,drawSepulchralFigure,lastwatchStill} from './lastwatchFigures.js';

const fill=(c,color,x,y,w,h)=>{
 c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h));
};
const stone=['#303838','#474d49','#60645a','#818575'];
const under=['#1b242a','#303b41','#485358','#667478'];
const iron=['#171f24','#39474d','#718086'];
const wood=['#2d2422','#614b39','#8b6d4e'];
const sand=['#655e4d','#77705d','#89816a','#a1977e'];
const noise=(x,y)=>((Math.imul(x+157,1836311903)^Math.imul(y+211,2971215073))>>>20)&15;
const siegeEdges=new Set(['76,144','77,145','85,156','87,159','75,168','82,170','89,152']);

function polygon(c,color,points){
 c.fillStyle=color;c.beginPath();
 for(const [i,[x,y]] of points.entries()){
  if(i)c.lineTo(Math.floor(x),Math.floor(y));
  else c.moveTo(Math.floor(x),Math.floor(y));
 }
 c.closePath();c.fill();
}

function masonry(c,x,y,w,h,p=stone,shift=0){
 fill(c,p[0],x,y,w,h);
 for(let j=0;j<h;j+=10){
  for(let i=(j%20===0?0:-13);i<w;i+=26){
   const left=Math.max(0,i),width=Math.min(w,i+25)-left;
   if(width<1)continue;
   const shade=noise(i+shift,j)>10?2:1;
   fill(c,p[shade],x+left,y+j,width,Math.min(9,h-j));
   fill(c,p[Math.min(3,shade+1)],x+left+1,y+j,Math.max(0,width-2),1);
   if(width>7&&h-j>6&&noise(i,j+shift)<5)fill(c,p[0],x+left+3,y+j+6,3,1);
  }
 }
}

function slabs(c,x,y,tx,ty,p,wide){
 fill(c,p[0],x,y,32,32);
 const pitch=wide?16:11;
 for(let j=0;j<32;j+=pitch)for(let i=j%2?-8:0;i<32;i+=16){
  const a=Math.max(i,0),w=Math.min(32,i+16)-a;
  const detail=noise(tx*5+i,ty*5+j);
  const shade=detail>12?3:detail<4?1:2;
  fill(c,p[shade],x+a,y+j,w-1,Math.min(32-j,pitch-1));
  if(w>5){
   fill(c,p[3],x+a+1,y+j,w-3,1);
   fill(c,p[1],x+a+1+detail%4,y+j+3,2+detail%3,1);
   if(detail%3===0)fill(c,p[1],x+a+5,y+j+5,1,2);
  }
 }
 if(noise(tx,ty)<3){
  fill(c,p[0],x+7,y+12,3,1);fill(c,p[0],x+9,y+13,1,5);fill(c,p[0],x+10,y+18,4,1);
 }
}

export function drawLastwatchGround(c,world,camera,bounds){
 const crypt=world.mode==='dungeon'&&world.dungeonId===LASTWATCH_CRYPTS_ID;
 if(!crypt&&(world.mode!=='overworld'||bounds.startX>99||bounds.startY>180||bounds.endY<139))return;
 c.save();
 const street=crypt?null:material('road');
 const grass=crypt?null:material('heath');
 for(let ty=bounds.startY;ty<bounds.endY;ty++)for(let tx=bounds.startX;tx<bounds.endX;tx++){
  const cell=world.tiles[ty]?.[tx],kind=crypt?cell?.lastwatchCrypt:cell?.lastwatchSurface;
  if(!kind)continue;
  const x=tx*TILE-camera.x,y=ty*TILE-camera.y,n=noise(tx,ty);
  if(crypt){
   if(kind==='masonry'){
    fill(c,'#141c24',x,y,32,32);
    if(world.tiles[ty+1]?.[tx]?.passable){
     masonry(c,x,y+12,32,20,under,tx);fill(c,'#708183',x,y+11,32,2);
    }
   }else if(kind==='pier'||kind==='tombBase'){
    masonry(c,x,y,32,32,under,tx);
   }else{
    slabs(c,x,y,tx,ty,kind==='aisle'?['#303a3d','#505959','#555e5f','#626b69']:
     ['#2d383d','#3e494e','#444e52','#535f61'],true);
    if(kind==='aisle'){
     fill(c,'#8f8a67',x+12,y+12,2,2);fill(c,'#756b53',x+14,y+14,2,2);
    }
    if(kind==='seal'){
     fill(c,'#4b5759',x+1,y+1,30,30);
     fill(c,'#706954',x+4,y+4,24,2);
     drawLastwatchDevice(c,x+16,y+16,'#938469');
    }
   }
   continue;
  }
  if(!cell.passable&&!cell.lastwatchGateClosed){
   const p=kind==='retaining'?['#424945','#53574a','#686e59','#868874']:stone;
   masonry(c,x,y,32,32,p,tx);
   if(!world.tiles[ty-1]?.[tx]?.lastwatchSurface||world.tiles[ty-1][tx].passable)fill(c,p[3],x,y,32,3);
   if(world.tiles[ty+1]?.[tx]?.passable!==false){
    fill(c,'#252f2f',x,y+27,32,5);
    fill(c,'rgba(24,29,28,.33)',x,y+32,32,6);
   }
   if(kind==='breach'){
    fill(c,'#343a37',x+3,y+5,12,6);fill(c,'#7f7966',x+16,y+19,11,7);
    fill(c,'#292e2c',x+6,y+25,14,4);
   }
  }else if(kind==='parade'||kind==='threshold'||kind==='landing'){
   slabs(c,x,y,tx,ty,sand,true);
   if(kind==='threshold'){
    fill(c,'#726b56',x,y,32,3);
    const gate=ty<160?LASTWATCH_GATES.north:LASTWATCH_GATES.south;
    if(ty===gate.y||ty===gate.y+gate.h-1){
     const lip=y+(ty===gate.y?0:27);
     fill(c,cell.lastwatchGateClosed?'#403c36':'#655e4d',x,lip,32,5);
     fill(c,cell.lastwatchGateClosed?'#b58d65':'#948781',x+3,lip+1,14,1);
    }
   }
  }else{
   fill(c,kind==='approach'?'#978165':kind==='lane'?'#77735b':'#7f795d',x,y,32,32);
   for(let i=0;i<5;i++){
    const a=noise(tx+i*5,ty),b=noise(tx,ty+i*6);
    fill(c,a>6?'#908467':'#6f7055',x+a*2,y+b*2,2+(i%3),1+i%2);
   }
   if((kind==='lane'&&tx===71||kind==='yard'&&tx===84)&&ty>152&&ty<172){
    for(let j=0;j<32;j+=8){
     fill(c,'#a59477',x,y+j,9,1);fill(c,'#42483f',x+1,y+j+1,7,6);
     fill(c,'#726e54',x+5,y+j+1,1,6);
    }
   }
   if(n===2)fill(c,'#a59677',x+10,y+7,7,2);
  }
  if(cell.passable&&kind!=='threshold'){
   const layer=kind==='yard'?grass:street;
   if(layer){c.globalAlpha=.67;surfaceRect(c,layer,x,y,TILE,TILE,tx*TILE,ty*TILE);c.globalAlpha=1;}
  }
  if(siegeEdges.has(tx+','+ty)){
   fill(c,'#48433b',x+1,y+21,19,3);fill(c,'#635044',x+3,y+18,21,3);
   fill(c,'#9a8061',x+6,y+18,12,1);fill(c,'#716f61',x+24,y+25,5,4);
  }
 }
 c.restore();
}

function glow(c,x,y,r,color){
 const light=c.createRadialGradient(x,y,0,x,y,r);
 light.addColorStop(0,color);light.addColorStop(1,'rgba(0,0,0,0)');
 fill(c,light,x-r,y-r,2*r,2*r);
}

function lamp(c,x,y,cold=false){
 glow(c,x,y+5,cold?43:32,cold?'rgba(167,219,220,.26)':'rgba(248,174,95,.24)');
 fill(c,iron[0],x-7,y-15,14,19);fill(c,iron[2],x-6,y-14,12,2);
 fill(c,cold?'#819da4':'#b98253',x-4,y-10,8,10);
 fill(c,cold?'#d6eef0':'#f4df98',x-2,y-8,4,6);
 fill(c,iron[1],x-1,y-12,2,13);fill(c,iron[0],x-8,y+3,16,3);
}

function flag(c,x,y,muted=false){
 fill(c,iron[0],x-12,y-54,24,3);
 polygon(c,muted?'#684f42':'#70463c',[[x-10,y-51],[x+10,y-51],[x+10,y-17],[x+4,y-20],[x,y-13],[x-10,y-20]]);
 fill(c,'#8d755b',x-8,y-50,2,31);
 drawLastwatchDevice(c,x,y-35,muted?'#9d9072':'#bca47a');
 fill(c,muted?'#4f4540':'#573a35',x+5,y-23,3,6);
}

function lanceMarks(c,x,y){
 fill(c,'#53463c',x,y,14,3);fill(c,'#ae8866',x+1,y,11,1);
 fill(c,'#53463c',x+17,y-5,11,2);fill(c,'#ae8866',x+17,y-5,8,1);
 fill(c,'#493d34',x+12,y-11,6,4);
}

function crenels(c,x,y,w){
 for(let i=0;i<w-7;i+=15){
  fill(c,stone[0],x+i,y,10,14);
  fill(c,stone[2],x+i+1,y+1,8,10);fill(c,stone[3],x+i+1,y+1,8,2);
 }
}

function tower(c,x,y,w,h){
 fill(c,'rgba(19,24,25,.37)',x+7,y,w,9);
 masonry(c,x,y-h,w,h);
 fill(c,stone[3],x-3,y-h,w+6,4);
 fill(c,stone[0],x-3,y-h+6,w+6,3);
 crenels(c,x,y-h-11,w);
 fill(c,'#242c2c',x+w/2-3,y-h+21,6,22);
 fill(c,'#888e7a',x+w/2+3,y-h+20,2,23);
}

function gatehouse(c,o,x,y,view,world){
 const north=o.gate==='north',rect=LASTWATCH_GATES[o.gate];
 const shut=world.tiles[rect.y]?.[rect.x]?.lastwatchGateClosed;
 const gap=o.span,half=gap/2,pier=north?45:58,rise=north?114:93,deck=y+16;
 tower(c,x-half-pier,deck,pier,rise);tower(c,x+half,deck,pier,rise-(north?9:0));
 if(north){
  flag(c,x-half-pier/2,deck-72,true);
  flag(c,x+half+pier/2,deck-66,true);
  lanceMarks(c,x-half-pier+9,deck-15);
  lanceMarks(c,x+half+8,deck-13);
 }
 // The arch is above an uninterrupted opening. Fade sight-obstructing
 // masonry only in the viewport whose actor is at the threshold.
 const inside=view&&Math.abs(view.x-o.x)<half+10&&view.y>o.y-96&&view.y<o.y+26;
 c.save();
 if(inside&&!shut)c.globalAlpha=.3;
 const archY=deck-64;
 polygon(c,stone[0],[[x-half,deck],[x-half,archY-35],[x+half,archY-35],[x+half,deck],
  [x+half-10,deck],[x+half-10,archY+20],[x+half-26,archY+3],[x-half+26,archY+3],[x-half+10,archY+20],[x-half+10,deck]]);
 masonry(c,x-half,archY-34,gap,33);
 fill(c,stone[3],x-half-3,archY-36,gap+6,4);
 for(let i=0;i<gap;i+=13)fill(c,stone[2],x-half+i,archY-2,10,6);
 fill(c,stone[0],x-12,archY-27,24,23);
 drawLastwatchDevice(c,x,archY-16,'#a19776');
 if(north)crenels(c,x-half,archY-45,gap);
 else for(const side of [-1,1])flag(c,x+side*(half+31),deck-16);
 c.restore();
 const motion=world.lastwatchGateMotion?.[o.gate];
 const elapsed=motion&&!lastwatchStill()?Math.max(0,Math.min(1,(performance.now()-motion.start)/470)):1;
 const extension=shut?1:motion?.open?(1-elapsed)**2:0;
 const top=archY+9,bottom=top+3+(deck-3-top)*extension;
 c.save();
 if(!shut&&extension>0)c.globalAlpha=.72;
 for(let i=-half+12;i<half-7;i+=10){
  fill(c,iron[0],x+i,top,5,bottom-top);
  fill(c,iron[2],x+i,top,1,bottom-top);
  if(extension>.2)fill(c,iron[2],x+i+1,bottom-3,2,3);
 }
 fill(c,iron[1],x-half+10,top-1,gap-20,3);
 if(extension>.35)fill(c,iron[1],x-half+10,bottom-9,gap-20,3);
 if(shut)fill(c,iron[0],x-half+10,deck-4,gap-20,3);
 c.restore();
 const sentry=world.continentRuntime?.findObject(north?'lastwatch-undead-sentry':'lastwatch-undead-keeper');
 const keeper=sentry?!sentry.depleted:world.objects.some(o=>o.lastwatchNpc==='undead'&&!o.depleted);
 const reclaimed=world.lastwatchGates?.south&&!keeper;
 lamp(c,x-half-13,deck-25,!!keeper);lamp(c,x+half+13,deck-25,!!keeper);
 if(!north){
  fill(c,'#292c2a',x-25,archY-8,50,9);
  c.fillStyle=shut?'#c6a085':keeper?'#a9d0c8':reclaimed?'#e0bc78':'#b9ad90';
  c.font='bold 7px serif';c.textAlign='center';c.fillText(shut?'BARRED':'SOUTH ROAD',x,archY-1);
 }
}

function steps(c,x,y,w,ironDoor){
 fill(c,stone[0],x-w/2-8,y-37,w+16,44);
 for(let i=0;i<6;i++){
  const left=x-w/2+4-i*.55,top=y-34+i*6;
  fill(c,stone[1+i%2],left,top,w-8+i,5);
  fill(c,stone[3],left+1,top,w-10+i,1);
 }
 if(ironDoor){
  masonry(c,x-w/2-4,y-88,w+8,49);
  polygon(c,'#1b242a',[[x-20,y-38],[x-20,y-67],[x-10,y-78],[x+10,y-78],[x+20,y-67],[x+20,y-38]]);
  for(let i=-16;i<=16;i+=7)fill(c,iron[1],x+i,y-66,2,28);
  fill(c,iron[2],x-18,y-48,36,3);
  lamp(c,x-w/2-1,y-53,true);lamp(c,x+w/2+1,y-53,true);
 }
}

export function drawLastwatchEnemy(c,o,camera){
 const deadGarrison=o.lastwatchCastellan||o.lastwatchLane||o.id==='lastwatch-flanking-corpse'||
  o.id?.startsWith('lastwatch-vault-risen-')||o.id?.startsWith('lastwatch-ossuary-risen-');
 if(!o.lastwatchBoss&&!o.lastwatchLantern&&!deadGarrison)return false;
 const x=Math.round(o.x-camera.x),y=Math.round(o.y-camera.y);
 c.save();
 if(o.lastwatchBoss)drawSepulchralFigure(c,o,x,y);
 else if(deadGarrison)drawGarrisonDead(c,o,x,y,{castellan:o.lastwatchCastellan});
 else if(!o.dead&&o.hp>0&&!paintFixture(c,'brazier',x,y+10,27,50))lamp(c,x,y,true);
 c.restore();return true;
}

export function drawLastwatchWarning(c,fx,camera,front=false){
 const {shape:s}=fx;if(!s)return;
 const kind=fx.lastwatchWarningKind,still=lastwatchStill();
 const x=s.x-camera.x,y=s.y-camera.y,age=Math.min(1,(fx.age||0)/fx.duration);
 const strike=kind==='strike',raising=kind==='raising'||kind==='lesson';
 const dissipating=kind==='risen'||kind==='snuffed',bright=strike&&age<.32;
 if(front&&(dissipating||strike&&!bright))return;
 const border=raising?'#bee0d8':bright?'#ffebc0':fx.color;
 c.save();c.translate(x,y);
 if(fx.from&&!front){
  const dx=fx.from.x-s.x,dy=fx.from.y-s.y;
  c.strokeStyle='#b8d7c5';c.lineWidth=2;c.globalAlpha=.7;
  c.setLineDash([8,9]);c.lineDashOffset=still?0:-Math.floor(age*80);
  c.beginPath();c.moveTo(dx,dy);c.lineTo(0,0);c.stroke();
  c.setLineDash([]);
 }
 c.fillStyle=fx.color;c.strokeStyle=border;
 c.beginPath();
 if(s.type==='lane'){c.rotate(s.angle);c.rect(0,-s.width*.5,s.length,s.width);}
 else c.arc(0,0,kind==='snuffed'&&!still?s.radius*(1-age*.88):s.radius,0,Math.PI*2);
 if(front){
  c.lineWidth=3;c.globalAlpha=.82;c.strokeStyle='#27272d';c.stroke();
  if(raising)c.setLineDash([7,5]);
  c.strokeStyle=border;c.lineWidth=1.25;c.stroke();
  c.restore();return;
 }
 c.globalAlpha=dissipating?.2*(1-age):bright?(still?.34:.58):strike?.2*(1-age):.13+age*.18;
 c.fill();c.clip();
 c.globalAlpha=dissipating?.55*(1-age):bright?.9:strike?.36*(1-age):.56;
 c.lineWidth=3;c.stroke();
 if(s.type==='lane'){
  const step=still?0:Math.floor(age*24);
  for(let i=14+step;i<s.length-5;i+=34){
   c.beginPath();c.moveTo(i-8,-9);c.lineTo(i,0);c.lineTo(i-8,9);c.stroke();
  }
  if(bright)fill(c,'#ffdfb6',0,-2,s.length,4);
 }else if(raising||dissipating){
  const r=s.radius*(still?.65:kind==='snuffed'?(1-age)*.67:.46+age*.33);
  for(let i=0;i<4;i++){
   const theta=i*Math.PI/2,d=Math.max(1,r);
   const px=Math.round(Math.cos(theta)*d),py=Math.round(Math.sin(theta)*d);
   drawLastwatchDevice(c,px,py,border,true);
  }
 }else{
  const r=s.radius*(still?.65:.46+age*.33);
  c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
 }
 c.restore();
}

export function drawLastwatchDemonstration(c,fx,camera){
 const t=(fx.age||0)/fx.ttl,x=fx.x-camera.x,y=fx.y-camera.y;
 const rise=lastwatchStill()?0:Math.sin(Math.PI*Math.min(1,t))*17;
 c.save();
 c.globalAlpha=1-t*.3;
 fill(c,'#333a39',x-10,y-rise-9,20,15);fill(c,'#9f9d89',x-7,y-rise-22,14,12);
 fill(c,'#5c4239',x+9,y-rise-9,7,5);
 if(t>.45&&t<.8){
  const sweep=(t-.45)/.35;
  polygon(c,'#b6b7a0',[[x-35,y-29],[x-22,y-34],[x+12+sweep*14,y-15],[x-4,y-15]]);
  fill(c,'#dcc49b',x-8+sweep*12,y-14,20,2);
 }
 c.restore();
}

export function drawLastwatchObject(c,o,camera,view,world){
 if(!o.lastwatchArt)return false;
 const x=Math.round(o.x-camera.x),y=Math.round(o.y-camera.y);
 c.save();
 switch(o.lastwatchArt){
 case 'gate':if(!paintFortGate(c,world,o,x,y,view))gatehouse(c,o,x,y,view,world);break;
 case 'tower':
  if(scenery(c,'keep',x,y+17,104,159)){firelight(c,x-14,y-109,94,.6);break;}
  tower(c,x-34,y+17,68,142);flag(c,x,y-53);break;
 case 'rampart':
  masonry(c,x-28,y-58,56,38);
  for(let i=0;i<4;i++){fill(c,stone[2],x-19+i*4,y-19+i*5,36-i*4,4);fill(c,stone[0],x-19+i*4,y-15+i*5,36-i*4,1);}break;
 case 'barracks':case 'stores':{
  const barracks=o.lastwatchArt==='barracks',w=o.artWidth,h=o.artHeight;
  const top=y-h+16,front=y+16;
  shade(c,x+14,front,w*.87,33);
  if(scenery(c,barracks?'manor':'cottage',x,front,w+16,barracks?149:117)){
   if(barracks){
    scenery(c,'manor',x,front-129,w+16,171);
    scenery(c,'standard',x-40,front-6,37,86);
   }
   firelight(c,x+22,y-26,80,.49);break;
  }
  masonry(c,x-w/2,top,w,h+2);
  const roof=barracks?'#54524a':'#635449';
  polygon(c,roof,[[x-w/2-7,top+10],[x,top-19],[x+w/2+7,top+10],[x+w/2+7,front-40],[x,front-51],[x-w/2-7,front-40]]);
  for(let j=top+15;j<front-42;j+=8){
   fill(c,'#373a37',x-w/2-6,j,w+12,2);fill(c,'#817568',x-w/2-6,j-1,w+12,1);
  }
  fill(c,'#3a3831',x-1,top-15,4,h-24);
  if(barracks){
   polygon(c,'#333835',[[x-w/2-7,top+65],[x-16,top+74],[x-22,top+100],[x+1,top+130],[x-w/2-7,top+145]]);
   for(let i=0;i<5;i++)fill(c,wood[2],x-48,top+72+i*13,24-i*2,3);
  }
  for(const wx of [-29,29]){
   fill(c,stone[0],x+wx-8,y-26,16,17);
   fill(c,wood[1],x+wx-6,y-25,12,12);
   for(let i=-4;i<=4;i+=4)fill(c,wood[0],x+wx+i,y-25,1,12);
  }
  fill(c,'#302b27',x-11,y-22,22,38);fill(c,'#665448',x-9,y-20,18,35);
  fill(c,iron[0],x-10,y-12,20,3);fill(c,iron[0],x-10,y+4,20,3);
  break;
 }
 case 'shelter':
  polygon(c,'#3f4439',[[x-61,y+15],[x-46,y-41],[x+47,y-41],[x+61,y+15]]);
  polygon(c,'#736c50',[[x-48,y-33],[x,y-53],[x+47,y-41],[x+58,y-3],[x-57,y-3]]);
  fill(c,'#938468',x-58,y-5,116,3);
  for(const i of [-53,53])fill(c,wood[1],x+i,y-5,4,32);
  break;
 case 'cistern':
  masonry(c,x-32,y-31,64,43);
  fill(c,stone[3],x-36,y-35,72,10);fill(c,wood[0],x-27,y-25,54,23);
  for(let i=-23;i<22;i+=8)fill(c,wood[1],x+i,y-22,6,15);
  fill(c,iron[1],x-28,y-16,56,4);break;
 case 'winch':
  if(paintFixture(c,leverArt(world,o),x,y+11,45,46))break;
  fill(c,wood[1],x-23,y-23,9,27);fill(c,wood[1],x+14,y-23,9,27);
  fill(c,iron[1],x-18,y-17,36,9);fill(c,'#958569',x-9,y-17,17,10);
  fill(c,iron[2],x+22,y-17,4,17);fill(c,wood[2],x+22,y-4,12,4);
  if(o.id==='lastwatch-north-winch-drum'){
   for(let i=-8;i<9;i+=4)fill(c,'#50473e',x+i,y-17,1,10);
   lamp(c,x+23,y-31);
  }
  break;
 case 'barricade':
  polygon(c,wood[0],[[x-26,y-4],[x-21,y-9],[x+27,y+5],[x+22,y+10]]);
  polygon(c,wood[1],[[x-26,y-10],[x-1,y-18],[x+2,y-15],[x-23,y-7]]);
  polygon(c,wood[2],[[x+8,y-12],[x+24,y-18],[x+26,y-15],[x+11,y-9]]);
  fill(c,iron[1],x-13,y-12,5,5);fill(c,'#9e8969',x+2,y-16,3,2);
  break;
 case 'fallen-kit':
  polygon(c,iron[0],[[x-13,y-4],[x-9,y-12],[x+1,y-13],[x+8,y-6],[x+6,y+1],[x-8,y+2]]);
  fill(c,iron[1],x-9,y-8,13,7);fill(c,iron[2],x-6,y-10,8,2);
  lanceMarks(c,x+5,y+3);
  fill(c,'#745346',x-13,y+3,11,5);
  break;
 case 'banner':flag(c,x,y,world.mode==='dungeon');break;
 case 'sign':
  masonry(c,x-30,y-39,60,49);fill(c,stone[3],x-32,y-42,64,5);
  c.font='bold 9px serif';c.textAlign='center';c.fillStyle='#ece0b6';
  c.fillText('FORT',x,y-23);c.fillText('LASTWATCH',x,y-12);break;
 case 'burial':
  steps(c,x+8,y+21,77,true);
  fill(c,'#535945',x-29,y-72,74,14);
  c.fillStyle='#ebdfb9';c.font='bold 8px serif';c.textAlign='center';
  c.fillText('BURIAL STAIR',x+8,y-62);
  drawLastwatchDevice(c,x+8,y-85,'#9c8d72');
  if(o.lastwatchSecured){
   fill(c,'#4d3b31',x-24,y-18,64,7);fill(c,'#ae8760',x-24,y-18,64,2);
   fill(c,'#4d3b31',x-24,y-39,64,7);fill(c,'#ae8760',x-24,y-39,64,2);
  }
  break;
 case 'return':{
  steps(c,x,y+11,57,true);
  const label=o.kind==='dungeonExit'?'SURFACE':o.direction==='up'?'UPPER LEVEL':'LOWER LEVEL';
  fill(c,under[1],x-31,y-66,62,12);
  c.fillStyle='#d5caac';c.font='bold 7px serif';c.textAlign='center';
  c.fillText(label,x,y-57);
  break;
 }
 case 'cryptLantern':lamp(c,x,y,true);break;
 case 'ritualLantern':
  if(o.activated){fill(c,'#40474d',x-8,y-3,16,5);fill(c,'#758082',x-2,y-8,7,3);}
  else if(o.lastwatchActive)glow(c,x,y-3,52,'rgba(156,244,235,.55)');
  break;
 case 'lich':drawSepulchralFigure(c,o,x,y);break;
 case 'cart':
  polygon(c,'#3f3226',[[x-28,y-6],[x-18,y-26],[x+30,y-12],[x+28,y+9]]);
  for(let j=0;j<4;j++)fill(c,wood[j%2+1],x-18+j*4,y-21+j*5,44,4);
  c.beginPath();c.arc(x+12,y-6,16,0,Math.PI*2);c.lineWidth=4;c.strokeStyle='#858071';c.stroke();
  fill(c,iron[1],x+9,y-9,6,6);fill(c,wood[0],x-34,y+4,25,5);break;
 case 'siege':
  fill(c,'#383e38',x-17,y-5,34,9);fill(c,'#777269',x-12,y-19,24,15);
  fill(c,'#b0a99c',x+5,y-21,12,10);fill(c,'#843f39',x-2,y-17,9,3);
  fill(c,'#827763',x-21,y-7,10,4);break;
 case 'plinth':
  masonry(c,x-14,y-29,28,36,under);
  fill(c,'#a7aea1',x-17,y-36,34,7);
  for(let j=0;j<3;j++)fill(c,'#596766',x-11,y-35+j*2,16-j*2,1);
  break;
 case 'niche':
  masonry(c,x-28,y-40,56,53,under);
  polygon(c,'#1a242d',[[x-23,y+7],[x-23,y-19],[x-15,y-30],[x+15,y-30],[x+23,y-19],[x+23,y+7]]);
  fill(c,under[2],x-25,y+5,50,7);fill(c,under[3],x-6,y-28,12,4);
  fill(c,'#8b8270',x-11,y+8,22,6);drawLastwatchDevice(c,x,y+11,'#45494b');
  if(o.broken){fill(c,'#748185',x-15,y+1,25,3);fill(c,'#889693',x+7,y-8,10,5);}
  else{masonry(c,x-17,y-17,34,23,under);fill(c,'#9ca297',x-3,y-14,6,9);}
  break;
 case 'supply':
  fill(c,wood[0],x-11,y-9,22,14);fill(c,wood[1],x-10,y-8,20,9);
  fill(c,wood[2],x-10,y-8,20,2);fill(c,iron[2],x-2,y-4,4,4);break;
 case 'pillar':tower(c,x-15,y+16,30,57);break;
 case 'ossuary':
  c.beginPath();c.ellipse(x,y+2,46,27,0,0,Math.PI*2);c.fillStyle='#343e43';c.fill();
  c.strokeStyle='#9c9276';c.lineWidth=2;c.stroke();
  fill(c,'#647777',x-1,y-88,2,57);lamp(c,x,y-27,true);
  break;
 case 'tomb':{
  const w=o.small?42:96,h=o.small?27:53;
  masonry(c,x-w/2,y-h/2,w,h,under);
  polygon(c,'#657475',[[x-w/2-3,y-h/2],[x-w/2+5,y-h/2-9],[x+w/2-5,y-h/2-9],[x+w/2+3,y-h/2]]);
  fill(c,'#8a9791',x-w/2+6,y-h/2+3,w-12,3);
  fill(c,'#313b3e',x-w/2+7,y+h/2-6,w-14,4);
  if(o.broken){fill(c,'#19252a',x-1,y-10,4,23);fill(c,'#19252a',x+2,y+2,8,3);}
  else drawLastwatchDevice(c,x,y-5,'#ad9b7a');
  break;
 }
 default:c.restore();return false;
 }
 c.restore();
 return true;
}
