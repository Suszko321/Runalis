import {TILE} from './data.js';
import {terrainPattern} from './spriteArt.js';
import {brazier,surfaceRect,material} from './highlandArt.js';
import {drawOrrakaiCliffFace,drawOrrakaiStairRun,orrakaiArchitectureReady,orrakaiShinglePattern} from './orrakaiRenderer.js';
import {drawNarrativeProp} from './propArt.js';
import {
  VEYREIGN_MESA,VEYREIGN_STAIRS,VEYREIGN_CURTAINS,VEYREIGN_BUILDINGS,
  VEYREIGN_HALL,VEYREIGN_HALL_WALLS,VEYREIGN_HALL_TOMBS,VEYREIGN_GARDEN_STONES,VEYREIGN_DESCENT,
  veyreignRect,veyreignLocal,veyreignSurfaceCell,inVeyreignRect
} from './veyreignSurfaceLayout.js';

const origin=veyreignRect([0,0,0,0]);
const materialOrigin={x:origin.x*TILE,y:origin.y*TILE};
let stairArt=null;
const px=rect=>rect.map(n=>n*TILE);
const pebble=(x,y)=>((Math.imul(x+17,1619)^Math.imul(y+71,31337))>>>0)%97/97;
const stoneFace=['#4e484c','#4b4248','#38363e','#5b5154','#45404a'];
const slate=['#343443','#3c3545','#282833','#4b4150'];
function box(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function poly(c,points){
  c.beginPath();
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.closePath();
}
function polygon(c,color,points){poly(c,points);c.fillStyle=color;c.fill();}

function view(ctx,world,camera){
  if(world.mode!=='overworld'||!world.echorynRevision)return null;
  const x=origin.x*TILE-Math.round(camera.x),y=origin.y*TILE-Math.round(camera.y);
  if(x<-950||x>ctx.canvas.width+950||y<-270||y>ctx.canvas.height+1730)return null;
  return {x,y,left:-x,top:-y,right:ctx.canvas.width-x,bottom:ctx.canvas.height-y};
}
const visible=(p,x,y,w,h)=>x+w>p.left&&y+h>p.top&&x<p.right&&y<p.bottom;
const cliffCells=[];
for(let ty=-41;ty<5;ty++)for(let tx=-26;tx<28;tx++){
  if(veyreignSurfaceCell(tx,ty)==='cliff'){
    cliffCells.push({tx,ty,front:!veyreignSurfaceCell(tx,ty+1),edge:!veyreignSurfaceCell(tx-1,ty)||!veyreignSurfaceCell(tx+1,ty)});
  }
}

function pavers(c,texture,color,shade,x,y,w,h){
  box(c,color,x,y,w,h);
  if(texture){box(c,texture,x,y,w,h);box(c,shade,x,y,w,h);}
}

function rock(c,x,y,tx,ty){
  const n=pebble(tx,ty),crest=7+Math.floor(n*10),fault=12+n*10;
  box(c,'#353139',x,y,32,32);
  polygon(c,'#47454c',[[x,y+crest],[x+10,y+2],[x+30,y+4],[x+32,y+18],[x+25,y+32],[x,y+32]]);
  polygon(c,stoneFace[Math.floor(n*5)],[[x,y+crest],[x+fault,y+4],[x+fault-2,y+23],[x+8,y+32],[x,y+32]]);
  polygon(c,'#303039',[[x+fault+1,y+6],[x+fault+8,y+8],[x+fault+9,y+28],[x+fault+4,y+32],[x+fault-2,y+28]]);
  for(let i=1;i<=5;i++){
    const fleck=pebble(tx*21-i,ty*17+i);
    box(c,fleck>.55?'rgba(147,132,137,.32)':'rgba(34,28,42,.4)',x+2+fleck*25,y+3+i*4,2+fleck*6,1);
  }
  if(n>.6)box(c,'#51503d',x+3,y+24,9,2);
}

function stairs(c,x,y,w,h){
  if(orrakaiArchitectureReady()){
    if(!stairArt){
      stairArt=document.createElement('canvas');stairArt.width=w+52;stairArt.height=h;
      const art=stairArt.getContext('2d');art.imageSmoothingEnabled=false;
      art.filter='brightness(.77) saturate(.48)';
      drawOrrakaiStairRun(art,26,0,w,h);
      art.filter='none';art.globalCompositeOperation='source-atop';
      box(art,'rgba(44,24,49,.23)',0,0,stairArt.width,h);
    }
    c.drawImage(stairArt,x-26,y);
    return;
  }
  box(c,'#242228',x,y,w,h);
  const rows=Math.round(h/13);
  for(let i=0;i<rows;i++){
    const top=Math.round(i*h/rows),next=Math.round((i+1)*h/rows);
    const landing=i===10||i===11;
    box(c,landing?'#655760':i%4===0?'#4b444b':'#575058',x,y+top,w,next-top);
    if(!landing||i===10)box(c,'#817483',x,y+top,w,2);
    if(!landing||i===11)box(c,'#322d37',x,y+next-4,w,4);
    for(let dx=19+i%2*18;dx<w-17;dx+=35){
      box(c,'#443b45',x+dx,y+top+3,2,next-top-6);
      if(pebble(dx,i)>.66)box(c,'#706470',x+dx+4,y+top+4,17,2);
    }
  }
  // The coping sits outside the run. Its two rails land against the cliff rim.
  for(const side of [-11,w]){
    box(c,'#2c2930',x+side,y,11,h);
    box(c,'#70626b',x+side+2,y,6,h);
    for(let dy=0;dy<h;dy+=37)box(c,'#4e444c',x+side+2,y+dy,6,3);
  }
}

function burialBeds(c,earth,p){
  for(const [tx,ty,w,h] of [[-16.5,-16.2,1.9,4],[-12.8,-11.2,2.3,.8],[10.9,-18.8,2.4,1.4],[16.8,-16.8,3.5,3.7]]){
    const [x,y,width,height]=px([tx,ty,w,h]);
    if(!visible(p,x,y,width,height))continue;
    c.save();
    poly(c,[[x+5,y+8],[x+width-4,y],[x+width,y+height-7],[x+3,y+height]]);
    c.strokeStyle='#68535e';c.lineWidth=4;c.stroke();c.clip();
    pavers(c,earth,'#3f383b','rgba(38,24,39,.53)',x,y,width,height);
    for(let i=0;i<75;i++){
      const sx=pebble(i*5+7,Math.floor(x)),sy=pebble(i*11+4,Math.floor(y));
      box(c,sx>.64?'#68545b':'#453a45',x+sx*width,y+sy*height,4+sy*6,1+sx*2);
    }
    c.restore();
  }
}

function courtSeal(c,x,y){
  c.save();c.translate(x,y);c.scale(1,.64);
  for(const [radius,color,width] of [[76,'#4b333f',13],[71,'#956a73',2],[61,'#503841',4],[49,'#765763',2]]){
    c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  polygon(c,'#926a76',[[0,-41],[10,-16],[51,-23],[34,0],[19,1],[12,14],[0,29],[-12,14],[-19,1],[-34,0],[-51,-23],[-10,-16]]);
  polygon(c,'#42333c',[[0,-34],[6,-10],[36,-17],[25,-4],[12,-1],[0,19],[-12,-1],[-25,-4],[-36,-17],[-6,-10]]);
  c.restore();
}

function descent(c,x,y){
  const glow=c.createRadialGradient(x,y,8,x,y,99);
  glow.addColorStop(0,'rgba(164,46,67,.50)');glow.addColorStop(1,'rgba(120,31,49,0)');
  box(c,glow,x-99,y-99,198,198);
  const rock=terrainPattern(c,5,materialOrigin);
  pavers(c,rock,'#76606a','rgba(116,80,94,.43)',x-53,y-19,106,67);
  box(c,'#221c23',x-49,y-14,98,58);
  for(let i=0;i<8;i++){
    const tread=y-11+i*7,edge=x-42+i,w=84-i*2;
    pavers(c,rock,'#6b5964',`rgba(27,16,29,${.16+i*.09})`,edge,tread,w,5);
    box(c,`rgba(157,133,143,${.65-i*.075})`,edge,tread,w,1);
  }
  for(const side of [-50,44])box(c,'#a08a91',x+side,y-16,6,2);
}

export function drawVeyreignSurfaceGround(c,world,camera){
  const p=view(c,world,camera);if(!p)return;
  // The context below is in castle-local coordinates. Sample textures at the
  // constant world origin of those coordinates, independent of the camera.
  const paving=material('slabs');
  const flagstone=terrainPattern(c,4,materialOrigin);
  c.save();c.translate(p.x,p.y);
  for(const rect of VEYREIGN_MESA){
    const [x,y,w,h]=px(rect);if(!visible(p,x,y,w,h))continue;
    if(paving){
      surfaceRect(c,paving,x,y,w,h,x+materialOrigin.x,y+materialOrigin.y);
      box(c,'rgba(39,30,46,.66)',x,y,w,h);
    }else pavers(c,terrainPattern(c,2,materialOrigin),'#454047','rgba(39,30,46,.66)',x,y,w,h);
  }
  for(const {tx,ty} of cliffCells){
    const x=tx*TILE,y=ty*TILE;if(visible(p,x,y,32,32))rock(c,x,y,tx,ty);
  }
  c.save();c.filter='brightness(.64) saturate(.45)';
  for(const {tx,ty,front,edge} of cliffCells){
    if(!front&&!edge)continue;
    const x=tx*TILE,y=ty*TILE;
    if(edge&&!front){
      if(ty%2!==0||!visible(p,x-14,y-20,52,86))continue;
      drawOrrakaiCliffFace(c,x-11,y-16,48,75,Math.abs(tx+ty)%2);
    }else if(tx%2===0&&visible(p,x-20,y-59,75,100)){
      drawOrrakaiCliffFace(c,x-11,y-52,74,96,Math.abs(tx/2+ty)%2);
    }
  }
  c.restore();
  const [sx,sy,sw,sh]=px(VEYREIGN_STAIRS);
  if(visible(p,sx-26,sy,sw+52,sh))stairs(c,sx,sy,sw,sh);
  if(visible(p,-105,5*TILE,239,4*TILE)){
    c.save();c.beginPath();c.rect(-3*TILE,5*TILE,7*TILE,4*TILE);c.clip();
    const blend=c.createLinearGradient(0,5*TILE,0,9*TILE);
    blend.addColorStop(0,'rgba(84,72,78,.78)');blend.addColorStop(1,'rgba(84,72,78,0)');
    box(c,blend,-3*TILE,5*TILE,7*TILE,4*TILE);
    c.restore();
  }
  for(const [tx,ty,w,h] of [[-3,-16,7,12],[-13,-19,10,7],[4,-19,8,7],[-15,-7,10,2],[7,-7,11,2]]){
    const x=tx*TILE,y=ty*TILE;if(!visible(p,x,y,w*TILE,h*TILE))continue;
    pavers(c,flagstone,'#564951','rgba(47,35,49,.66)',x,y,w*TILE,h*TILE);
    box(c,'#78646d',x,y,2,h*TILE);box(c,'#78646d',x+w*TILE-2,y,2,h*TILE);
  }
  burialBeds(c,terrainPattern(c,0,materialOrigin),p);
  if(visible(p,-65,-13.8*TILE-56,162,112))courtSeal(c,16,-13.8*TILE);
  const [hx,hy,hw,hh]=px(VEYREIGN_HALL);
  if(visible(p,hx,hy,hw,hh)){
    pavers(c,flagstone,'#433541','rgba(35,22,38,.70)',hx,hy,hw,hh);
    const [dx,dy]=VEYREIGN_DESCENT.map(t=>(t+.5)*TILE);
    box(c,'#5d2c3d',dx-36,dy+28,72,(-15*TILE)-(dy+28));
    for(const side of [-35,32]){
      box(c,'#92676b',dx+side,dy+30,3,(-15*TILE)-(dy+30));
      box(c,'#402534',dx+side*.81,dy+30,1,(-15*TILE)-(dy+30));
    }
    for(let y=dy+60;y<-15*TILE-12;y+=34){
      polygon(c,'#885c65',[[dx,y-8],[dx+10,y],[dx,y+8],[dx-10,y]]);
      polygon(c,'#573044',[[dx,y-4],[dx+6,y],[dx,y+4],[dx-6,y]]);
    }
    for(const [tx,ty,w,h] of VEYREIGN_HALL_TOMBS){
      box(c,'rgba(18,16,25,.40)',(tx-.38)*TILE,(ty-.54)*TILE,(w+.76)*TILE,(h+.88)*TILE);
    }
    descent(c,dx,dy);
  }
  c.restore();
}

function face(c,x,y,w,h){
  const masonry=terrainPattern(c,5,materialOrigin);
  if(masonry){
    pavers(c,masonry,'#302831','rgba(59,35,52,.26)',x,y,w,h);
    box(c,'rgba(174,152,150,.29)',x,y,w,2);
    box(c,'rgba(20,16,24,.54)',x,y+h-4,w,4);
    return;
  }
  box(c,'#302831',x,y,w,h);
  for(let row=0;row<h;row+=13)for(let col=-((row/13)%2)*14;col<w;col+=28){
    const start=Math.max(0,col),width=Math.min(w,col+26)-start;
    if(width<=0)continue;
    const value=pebble(Math.floor(x)+col,Math.floor(y)+row);
    box(c,stoneFace[Math.floor(value*stoneFace.length)],x+start,y+row,width,Math.min(12,h-row));
    box(c,'rgba(186,160,155,.23)',x+start,y+row,width,1);
    if(value>.53&&width>12)box(c,'rgba(28,25,35,.36)',x+start+3,y+row+6,width-8,2);
  }
  box(c,'#7b6970',x,y,w,3);
  box(c,'#2e272e',x,y+h-4,w,4);
}

function lancetPath(c,x,y,w,h){
  c.beginPath();c.moveTo(x-w/2,y+h);c.lineTo(x-w/2,y+h*.44);
  c.quadraticCurveTo(x-w*.37,y+h*.18,x,y);
  c.quadraticCurveTo(x+w*.37,y+h*.18,x+w/2,y+h*.44);
  c.lineTo(x+w/2,y+h);c.closePath();
}

function window(c,x,y,w,h,lit=true){
  lancetPath(c,x,y,w+8,h+3);c.fillStyle='#78646d';c.fill();
  lancetPath(c,x,y+4,w,h-4);c.fillStyle=lit?'#341926':'#1b1821';c.fill();
  if(lit){
    c.save();c.clip();
    box(c,'#793144',x-w*.37,y+7,w*.74,h-7);
    for(let i=8;i<h;i+=4)for(let dx=-w*.37;dx<w*.37;dx+=3){
      const n=pebble(Math.round(dx*5),Math.round(y+i));
      box(c,['#4f2033','#753149','#8b354e','#a24559','#b85869'][Math.floor(n*5)],x+dx,y+i,3,n>.3?3:1);
    }
    box(c,'#2c222d',x-1,y+8,3,h-8);
    box(c,'#36202e',x-w/2,y+h*.62,w,2);
    c.restore();
  }
  box(c,'#252029',x-w/2-5,y+h,w+10,4);
}

function banner(c,x,y,h){
  box(c,'#211d26',x-19,y,38,5);
  polygon(c,'#762e40',[[x-14,y+4],[x+14,y+4],[x+13,y+h],[x+3,y+h-8],[x-5,y+h],[x-13,y+h-5]]);
  box(c,'#a65a67',x-12,y+6,2,h-12);
  for(let row=7;row<h-8;row+=3)for(let dx=-10;dx<=10;dx+=2){
    const n=pebble(row*6,Math.round(dx*5+x));
    if(n>.62)box(c,n>.85?'#9c4658':'#5c2639',x+dx,y+row,1,2);
  }
  polygon(c,'#bd9090',[[x,y+10],[x+4,y+18],[x+11,y+16],[x+7,y+22],[x,y+29],[x-7,y+22],[x-11,y+16],[x-4,y+18]]);
}

function roof(c,x,y,w,peak,type){
  const center=x+w*.5,inset=type==='tower'?w*.15:2;
  const outline=[[x-6,y],[x+inset,y-18],[center,y-peak],[x+w-inset,y-18],[x+w+6,y]];
  polygon(c,'#201d29',outline);
  c.save();poly(c,outline);c.clip();
  polygon(c,'#494052',[[x-2,y-3],[center,y-peak],[center-11,y-5]]);
  polygon(c,'#2d2a3b',[[center-11,y-5],[center,y-peak],[x+w+6,y],[center+19,y]]);
  const texture=orrakaiShinglePattern(c);
  if(texture){
    c.globalAlpha*=.84;
    box(c,texture,x-6,y-peak,w+12,peak);
    polygon(c,'rgba(19,17,31,.37)',[[center-7,y],[center,y-peak],[x+w+6,y]]);
  }else for(let row=5;row<peak;row+=9)for(let col=-6;col<w+8;col+=16){
    const id=(row+5)*37+col,shift=Math.floor(row/9)%2*8;
    const shade=pebble(id,w);
    box(c,slate[Math.floor(shade*slate.length)],x+col+shift,y-row,14,6);
    if(shade>.59)box(c,'rgba(149,121,140,.32)',x+col+shift+1,y-row,11,1);
  }
  c.restore();
  c.strokeStyle='#8b6f7b';c.lineWidth=2;c.beginPath();c.moveTo(x+1,y-2);c.lineTo(center,y-peak);c.stroke();
  box(c,'#84707a',x-3,y-4,w+6,3);
  box(c,'#262230',center-2,y-peak-19,4,22);
  polygon(c,'#a4858a',[[center,y-peak-24],[center+4,y-peak-16],[center,y-peak-11],[center-4,y-peak-16]]);
}

function building(c,{rect,shaft,spire,type}){
  const [x,y,w,h]=px(rect),foot=y+h,top=foot-shaft;
  face(c,x,top,w,shaft);
  box(c,'rgba(37,23,43,.28)',x+6,top+shaft*.67,w-12,shaft*.29);
  box(c,'#6d5c66',x,top,w,5);
  box(c,'#45323e',x+6,top+25,w-12,4);
  box(c,'#77636e',x+7,foot-22,w-14,3);
  for(const edge of [x,x+w-13]){
    box(c,'#332b35',edge,top+10,13,shaft-10);
    box(c,'#786779',edge+2,top+10,4,shaft-12);
  }
  const count=Math.max(1,Math.round(w/75));
  for(let i=1;i<=count;i++){
    const at=x+i*w/(count+1);
    window(c,at,top+23,Math.min(26,w/(count+1)*.56),Math.min(70,shaft*.53),(i+shaft)%4!==0);
    if(shaft>95&&i%2===1)banner(c,at,foot-51,47);
  }
  if(w>140)for(const at of [x+w*.26,x+w*.74]){
    polygon(c,'#3b303b',[[at-4,top+42],[at+4,top+42],[at+8,foot-2],[at-8,foot-2]]);
    box(c,'#897381',at-4,top+40,7,4);
    box(c,'#675364',at-5,top+46,2,shaft-48);
  }
  if(type==='tower'&&w>150){
    roof(c,x,top+3,w,.44*spire,'wing');
    roof(c,x+w*.24,top-22,w*.52,spire,'tower');
  }else roof(c,x,top+3,w,spire,type);
}

function curtain(c,rect,vertical){
  const [x,y,w,h]=px(rect);
  if(vertical){
    // Vertical sections are top-down masonry, with straight merlon lines.
    face(c,x,y,w,h);
    box(c,'#312a34',x+w-9,y,9,h);
    for(let dy=0;dy<h;dy+=27){
      const depth=Math.min(19,h-dy);
      box(c,'#78656f',x,y+dy,12,depth);
      box(c,'#85747d',x+2,y+dy,8,3);
      box(c,'#534752',x+w-12,y+dy,9,depth);
    }
  }else{
    face(c,x,y+h-62,w,62);
    for(let dx=2;dx<w-11;dx+=22){
      box(c,'#342a34',x+dx,y+h-73,13,15);
      box(c,'#7a6672',x+dx,y+h-73,12,3);
    }
    for(let dx=20;dx<w-18;dx+=79)window(c,x+dx,y+h-48,9,24,false);
  }
}

function arch(c,x,foot,w,h){
  const rim=22,top=foot-h;
  c.save();
  // Clip masonry and trim to the two piers and the Gothic arch above them.
  lancetPath(c,x,top+17,w,h-17);
  c.rect(x-w/2-rim,top-3,w+rim*2,h+3);
  c.clip('evenodd');
  face(c,x-w/2-rim,top-3,w+rim*2,h+3);
  lancetPath(c,x,top+9,w+15,h-9);c.lineWidth=8;c.strokeStyle='#322936';c.stroke();
  lancetPath(c,x,top+12,w+9,h-12);c.lineWidth=4;c.strokeStyle='#877681';c.stroke();
  // Individual stone joints and chips interrupt the moulding on both sides.
  for(const side of [-1,1])for(let step=0;step<=24;step++){
    const t=step/24,half=w*(.74*t*(1-t)+.5*t*t);
    const rise=(h-17)*(.36*t*(1-t)+.44*t*t),px=x+side*(half+5),py=top+15+rise;
    if(step%3===0)box(c,'#3e3540',px-3,py,6,1);
    else if(step%4===0)box(c,'#aa9399',px-1,py,3,1);
  }
  for(const side of [-1,1]){
    const jamb=x+side*(w/2+5);
    for(let y=top+17+(h-17)*.44;y<foot;y+=12)box(c,'#403744',jamb-3,y,6,1);
  }
  c.restore();
  box(c,'#b38488',x-6,top+7,12,9);
}

function hallFront(c,reveal){
  const [x,y,w,h]=px(VEYREIGN_HALL),foot=y+h,top=foot-145;
  c.save();c.globalAlpha*=1-reveal*.78;
  const door=16,opening=5*TILE;
  face(c,x,top,door-opening/2-x,145);
  face(c,door+opening/2,top,x+w-(door+opening/2),145);
  for(const edge of [x+35,x+w-36])window(c,edge,top+30,31,68);
  for(const edge of [x+88,x+w-87])banner(c,edge,top+55,77);
  arch(c,door,foot,opening,143);
  c.restore();
}

function hallRoof(c){
  const [x,y,w,h]=px(VEYREIGN_HALL),front=y+h-112;
  const ridge=y-75,peak=16;
  polygon(c,'#211e2c',[[x-8,y+6],[peak,ridge],[x+w+8,y+6],[x+w+8,front-10],[peak,front+32],[x-8,front-10]]);
  c.save();poly(c,[[x-7,y+8],[peak,ridge+5],[x+w+7,y+8],[x+w+7,front-11],[peak,front+32],[x-7,front-11]]);c.clip();
  const texture=orrakaiShinglePattern(c);
  if(texture)box(c,texture,x-8,ridge,w+16,front-ridge+35);
  else for(let sy=ridge;sy<front+35;sy+=9)for(let sx=x-7;sx<x+w+7;sx+=17){
    const shift=Math.floor(sy/9)%2*8,n=pebble(sx,sy);
    box(c,slate[Math.floor(n*slate.length)],sx+shift,sy,15,7);
    if(n>.56)box(c,'rgba(139,128,153,.38)',sx+shift+2,sy,11,1);
  }
  box(c,'rgba(13,14,28,.37)',peak,ridge,w/2+8,front-ridge+50);
  box(c,'#96818b',peak-3,ridge+4,5,front-ridge+22);
  c.restore();
  for(const [towerX,base,h] of [[x+56,y+59,95],[x+w-56,y+94,114]]){
    face(c,towerX-26,base-77,52,75);
    window(c,towerX,base-65,16,41);
    roof(c,towerX-26,base-74,52,h,'tower');
  }
  roof(c,peak-111,front+15,222,142,'wing');
  roseWindow(c,peak,front-45);
}

function roseWindow(c,x,y){
  for(const [r,color] of [[31,'#29202d'],[28,'#957882'],[25,'#3c2938'],[22,'#8b3e55'],[9,'#cf6572']]){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  c.strokeStyle='#3c2836';c.lineWidth=3;
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4,ux=Math.cos(angle),uy=Math.sin(angle);
    c.beginPath();c.moveTo(x+4*ux,y+4*uy);c.lineTo(x+23*ux,y+23*uy);c.stroke();
  }
  c.beginPath();c.arc(x,y,10,0,Math.PI*2);c.stroke();
}

function reliquary(c,x,y,w,h){
  box(c,'#30272e',x+2,y+9,w,h);
  face(c,x,y-10,w,h+12);
  box(c,'#80717b',x-3,y-10,w+6,4);
  box(c,'#6b5260',x+w/2-2,y-5,4,h-6);
}

function tomb(c,x,y,w,h){
  box(c,'#211c23',x+3,y-7,w,h+7);
  const lid=[[x+7,y-13],[x+w-7,y-13],[x+w+1,y-2],[x+w-2,y+h-13],[x+w-8,y+h-8],[x+8,y+h-8],[x+2,y+h-13],[x-1,y-2]];
  polygon(c,'#776471',lid);
  polygon(c,'#3c323e',[[x+9,y-9],[x+w-9,y-9],[x+w-4,y],[x+w-7,y+h-15],[x+7,y+h-15],[x+4,y]]);
  box(c,'#91808b',x+w/2-1,y+6,2,h-26);
  box(c,'#91808b',x+w/2-7,y+14,14,2);
  for(const at of [y+4,y+h-21])box(c,'#624d61',x+4,at,w-8,2);
}

function lamp(c,x,y){
  const glow=c.createRadialGradient(x,y-20,3,x,y-20,50);
  glow.addColorStop(0,'rgba(203,70,77,.35)');glow.addColorStop(1,'rgba(151,36,57,0)');
  box(c,glow,x-50,y-70,100,100);
  c.save();c.filter='hue-rotate(-37deg) saturate(.92)';
  const drawn=brazier(c,x,y,72)||drawNarrativeProp(c,{propType:'purificationBrazier',scale:1.02},x,y-7);
  c.restore();
  if(!drawn){
    box(c,'#51434c',x-9,y-23,18,21);
    box(c,'#892d42',x-7,y-27,14,4);
  }
}

export function queueVeyreignSurfaceLayers(c,world,player,camera,layers){
  const p=view(c,world,camera);if(!p)return;
  const queue=(foot,paint)=>layers.push({sortY:origin.y*TILE+foot,drawActor:()=>{
    c.save();c.translate(p.x,p.y);paint();c.restore();
  }});
  for(const rect of VEYREIGN_CURTAINS){
    const [x,y,w,h]=px(rect);
    // Slice the straight runs so feet behind the wall sort at the right row.
    if(h>w){
      for(let i=0;i<rect[3];i+=2){
        const section=[rect[0],rect[1]+i,rect[2],Math.min(2,rect[3]-i)];
        const end=(section[1]+section[3])*TILE;
        if(visible(p,x,end-64,w,64))queue(end,()=>curtain(c,section,true));
      }
    }else if(visible(p,x,y+h-75,w,75))queue(y+h,()=>curtain(c,rect));
  }
  for(const piece of VEYREIGN_BUILDINGS){
    const [x,y,w,h]=px(piece.rect),foot=y+h;
    if(visible(p,x-8,foot-piece.shaft-piece.spire-26,w+16,piece.shaft+piece.spire+26))
      queue(foot,()=>building(c,piece));
  }
  for(const rect of VEYREIGN_GARDEN_STONES){
    const [x,y,w,h]=px(rect);
    if(visible(p,x,y-12,w,h+15))queue(y+h,()=>reliquary(c,x,y,w,h));
  }
  for(const [tx,ty] of [[-4,4],[4,4],[-4,-4],[4,-4],[-7,-8],[7,-8],[-5,-13],[5,-13],[-3,-17],[3,-17],[-3,-23],[3,-23]]){
    const x=(tx+.5)*TILE,y=(ty+.5)*TILE;
    if(visible(p,x-50,y-70,100,100))queue(y,()=>lamp(c,x,y));
  }
  if(visible(p,-192,-434,416,185))queue(-8*TILE,()=>arch(c,16,-8*TILE,7*TILE,134));
  const [x,y,w,h]=px(VEYREIGN_HALL);
  if(!visible(p,x-10,y-180,w+20,h+180))return;
  const actor=veyreignLocal(player.x,player.y);
  const reveal=inVeyreignRect(actor.x,actor.y,VEYREIGN_HALL)?Math.min(1,(-15-actor.y)/1.2):0;
  for(const rect of VEYREIGN_HALL_WALLS.slice(0,3)){
    const [wx,wy,ww,wh]=px(rect);
    queue(wy+wh,()=>face(c,wx,wy,ww,wh));
  }
  if(reveal>0)for(const rect of VEYREIGN_HALL_TOMBS){
    const [tx,ty,tw,th]=px(rect);
    if(visible(p,tx,ty-14,tw,th+14))queue(ty+th,()=>{
      c.globalAlpha*=reveal;
      tomb(c,tx,ty,tw,th);
    });
  }
  queue(y+h,()=>hallFront(c,reveal));
  if(reveal<1)queue(y+h-16,()=>{
    c.globalAlpha*=1-reveal;
    hallRoof(c);
  });
}
