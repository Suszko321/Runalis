import {TILE} from './data.js';
import {asset,terrainPattern} from './spriteArt.js';
import {drawOrrakaiWallArt,drawOrrakaiWallCap,orrakaiArchitectureReady} from './orrakaiRenderer.js';
import {LAST_DAWN_KEEP,KEEP_COURT_BANDS,KEEP_CURTAIN,KEEP_HALL_AREAS,KEEP_HALL_WALLS,KEEP_BUTTRESSES,KEEP_PIERS,KEEP_RELIQUARIES,KEEP_DESCENT,keepRect,insideKeepHall} from './lastDawnKeepLayout.js';

const {hall,court}=LAST_DAWN_KEEP;
const origin=keepRect({x:0,y:0,w:0,h:0});
const views=new WeakMap();
let floorArt=null;
const darkStone='brightness(.66) saturate(.63)';

function originOnScreen(c,world,camera,viewport){
  if(!world.echorynRevision||world.mode!=='overworld')return null;
  const x=origin.x*TILE-Math.round(camera.x),y=origin.y*TILE-Math.round(camera.y);
  const width=viewport?.width??c.canvas.width,height=viewport?.height??c.canvas.height;
  const view={x,y,width,height};
  // Include the towers that project beyond the courtyard footprint.
  return visible(view,(court.x-2)*TILE,-7*TILE,(court.w+4)*TILE,(court.h+9)*TILE)?view:null;
}

function visible(view,x,y,width,height){
  const left=view.x+x,top=view.y+y;
  return left<view.width&&left+width>0&&top<view.height&&top+height>0;
}

function surface(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
  return {canvas,ctx};
}

function stoneFloor(c,x,y,w,h,color,texture,shade){
  c.fillStyle=texture||color;c.fillRect(x,y,w,h);
  if(texture){c.fillStyle=shade;c.fillRect(x,y,w,h);}
}

function polygon(c,points){
  c.beginPath();
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.closePath();
}

function astralCourt(c,x,y){
  const glow=c.createRadialGradient(x,y,9,x,y,136);
  glow.addColorStop(0,'rgba(210,81,49,.37)');glow.addColorStop(.55,'rgba(126,44,39,.22)');
  glow.addColorStop(1,'rgba(101,34,33,0)');
  c.fillStyle=glow;c.fillRect(x-138,y-138,276,276);
  c.save();c.translate(x,y);c.scale(1,.61);
  c.beginPath();c.arc(0,0,116,0,Math.PI*2);c.fillStyle='rgba(26,19,23,.63)';c.fill();
  for(const [r,color,width] of [[116,'#524038',6],[109,'#9c6750',2],[95,'#72504b',3],[71,'#aa6f56',2],[61,'#422c32',4]]){
    c.beginPath();c.arc(0,0,r,.14,Math.PI*2-.12);c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  for(let i=0;i<16;i++){
    c.save();c.rotate(i*Math.PI/8);
    c.fillStyle=i%4===0?'#b17a5a':'#755950';
    polygon(c,[[0,-110],[i%4===0?6:3,-99],[0,-85],[-3,-99]]);c.fill();c.restore();
  }
  // An eclipsed disc and a fracture that cuts through its inlaid rays.
  c.beginPath();c.arc(0,0,46,0,Math.PI*2);c.fillStyle='#b27654';c.fill();
  c.beginPath();c.arc(8,-5,43,0,Math.PI*2);c.fillStyle='#292027';c.fill();
  const fracture=[[-137,23],[-99,14],[-72,28],[-43,8],[-19,18],[10,-10],[31,-12],[55,-36],[92,-42],[122,-62]];
  c.beginPath();fracture.forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py));
  c.strokeStyle='#26191f';c.lineWidth=8;c.stroke();
  c.strokeStyle='#a45944';c.lineWidth=2;c.stroke();
  c.restore();
}

function drawStairwell(c,x,y,texture){
  c.fillStyle='#151516';c.fillRect(x-47,y-17,94,55);
  c.fillStyle='#65615a';c.fillRect(x-46,y-20,92,7);
  c.fillStyle='#353436';c.fillRect(x-43,y-12,86,47);
  for(let i=0;i<8;i++){
    c.fillStyle=['#77716a','#67625d','#56514e','#494447','#39363a','#2d2b30','#252329','#19191f'][i];
    c.fillRect(x-34+i*.8,y-13+i*6,68-i*1.6,4);
    if(texture&&i<5){c.globalAlpha=.25-i*.038;c.fillStyle=texture;c.fillRect(x-34+i*.8,y-13+i*6,68-i*1.6,4);c.globalAlpha=1;}
  }
  c.fillStyle='#282629';c.fillRect(x-45,y-17,8,55);c.fillRect(x+37,y-17,8,55);
  c.fillStyle='#8c7770';c.fillRect(x-45,y-17,8,3);c.fillRect(x+37,y-17,8,3);
}

function paintFloor(){
  const {canvas,ctx:c}=surface(court.w*TILE,court.h*TILE+24);
  const x=-court.x*TILE;
  const pavement=terrainPattern(c,2);
  for(const [tx,ty,w,h] of KEEP_COURT_BANDS){
    const left=x+tx*TILE,top=ty*TILE;
    c.fillStyle='rgba(25,21,26,.35)';c.fillRect(left+4,top+13,w*TILE-2,h*TILE+4);
    stoneFloor(c,left,top,w*TILE,h*TILE,'#3d3738',pavement,'rgba(24,22,27,.56)');
  }
  const aisleX=x-2*TILE,aisleWidth=5*TILE;
  stoneFloor(c,aisleX,0,aisleWidth,(hall.y+1)*TILE,'#57534d',pavement,'rgba(36,24,29,.36)');
  c.fillStyle='#826352';
  for(const edge of [aisleX,aisleX+aisleWidth-2]){
    c.fillRect(edge,0,2,73);c.fillRect(edge,235,2,54);
  }
  astralCourt(c,x+TILE/2,156);
  for(const [tx,ty] of KEEP_RELIQUARIES){
    const px=x+(tx+.5)*TILE,py=(ty+.5)*TILE;
    c.beginPath();c.ellipse(px,py,42,25,0,0,Math.PI*2);c.fillStyle='#393037';c.fill();
    c.strokeStyle='#776057';c.lineWidth=2;c.stroke();
  }
  const hy=hall.y*TILE;
  const flagstone=terrainPattern(c,4);
  for(const [tx,ty,w,h] of KEEP_HALL_AREAS)
    stoneFloor(c,x+tx*TILE,ty*TILE,w*TILE,h*TILE,'#39343a',flagstone,'rgba(15,12,19,.58)');
  const descentX=x+(KEEP_DESCENT[0]+.5)*TILE,descentY=(KEEP_DESCENT[1]+.5)*TILE;
  // Recessed side bays collect the weight of the walls and frame the nave.
  for(const sign of [-1,1]){
    const bx=descentX+sign*169-47,y=12*TILE+3;
    stoneFloor(c,bx,y,94,27,'#343035',flagstone,'rgba(14,11,16,.55)');
    c.fillStyle='#68534d';c.fillRect(bx+8,y+5,78,2);c.fillRect(bx+45,y+5,3,18);
  }
  c.fillStyle='#2c1c24';c.fillRect(descentX-40,hy,80,descentY-hy-18);
  c.fillStyle='#573237';c.fillRect(descentX-35,hy,70,descentY-hy-20);
  c.fillStyle='#8a6151';
  for(const dx of [-32,30])c.fillRect(descentX+dx,hy,2,descentY-hy-21);
  for(let dy=25;hy+dy<descentY-29;dy+=35){
    c.save();c.translate(descentX,hy+dy);c.rotate(Math.PI/4);c.strokeStyle='#a4725b';c.lineWidth=2;c.strokeRect(-5,-5,10,10);c.restore();
  }
  // Pools of practical light define the door and the deeper stair landing.
  for(const [px,py,r] of [[descentX,hy+15,66],[descentX-48,descentY-12,67],[descentX+48,descentY-12,67]]){
    const glow=c.createRadialGradient(px,py,4,px,py,r);
    glow.addColorStop(0,'rgba(224,116,54,.24)');glow.addColorStop(1,'rgba(224,116,54,0)');
    c.fillStyle=glow;c.fillRect(px-r,py-r,r*2,r*2);
  }
  drawStairwell(c,descentX,descentY,flagstone);
  return canvas;
}

export function drawLastDawnKeepGround(c,world,camera,viewport){
  const p=originOnScreen(c,world,camera,viewport);
  if(!p||!visible(p,court.x*TILE,court.y*TILE,court.w*TILE,court.h*TILE+24))return;
  const ready=!!asset('terrain-core')?.ready;
  if(floorArt?.ready!==ready)floorArt={canvas:paintFloor(),ready};
  c.drawImage(floorArt.canvas,p.x+court.x*TILE,p.y+court.y*TILE);
}

function crenels(c,x,y,w){
  c.fillStyle='#29282d';c.fillRect(x,y+8,w,10);
  for(let dx=1;dx<w-10;dx+=21){
    const top=y+((dx+1)%4===0?2:0);
    c.fillStyle='#4e4a4a';c.fillRect(x+dx,top,13,13);
    c.fillStyle='#76716b';c.fillRect(x+dx,top,13,2);
    c.fillStyle='#302d31';c.fillRect(x+dx+10,top+2,3,9);
    c.fillStyle='#655c56';c.fillRect(x+dx+3,top+5,5,1);
  }
}

function banner(c,x,y,length){
  c.fillStyle='#27202a';c.fillRect(x-15,y,30,5);
  c.fillStyle='#674046';c.beginPath();c.moveTo(x-11,y+3);c.lineTo(x+11,y+3);c.lineTo(x+10,y+length);
  c.lineTo(x,y+length-8);c.lineTo(x-11,y+length);c.closePath();c.fill();
  c.strokeStyle='#a67c61';c.lineWidth=1.5;
  c.beginPath();c.arc(x,y+24,5,Math.PI,Math.PI*2);c.moveTo(x-8,y+25);c.lineTo(x+8,y+25);
  c.moveTo(x,y+12);c.lineTo(x,y+16);c.moveTo(x-7,y+15);c.lineTo(x-5,y+18);c.moveTo(x+7,y+15);c.lineTo(x+5,y+18);c.stroke();
}

// The aperture is fully transparent. Actor feet determine which side of its
// masonry to draw them on, as at the open Orrakai gates.
function arch(c,x,foot,opening,height,camera){
  const span=opening+44,left=x-span/2,top=foot-height,spring=foot-32;
  const sweep=(radius,rise)=>{
    c.lineTo(x-radius,spring);
    if(height>100)c.ellipse(x,spring,radius,rise,0,Math.PI,Math.PI*2);
    else {
      c.quadraticCurveTo(x-radius*.97,spring-rise*.59,x,spring-rise);
      c.quadraticCurveTo(x+radius*.97,spring-rise*.59,x+radius,spring);
    }
  };
  c.save();c.beginPath();c.rect(left,top,span,height+2);
  c.moveTo(x-opening/2,foot+3);sweep(opening/2,height-53);
  c.lineTo(x+opening/2,foot+3);c.closePath();c.clip('evenodd');
  c.filter=darkStone;drawOrrakaiWallArt(c,left,top,span,height,false,camera);c.filter='none';
  c.restore();
  for(const [offset,color,width] of [[6,'#383033',12],[9,'#776a61',3]]){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x-opening/2-offset,foot-1);
    sweep(opening/2+offset,height-53+offset);
    c.lineTo(x+opening/2+offset,foot-1);c.stroke();
  }
  c.fillStyle='#52474a';c.fillRect(x-7,top+9,14,14);
  c.fillStyle='#8c7063';c.fillRect(x-6,top+9,12,2);
  if(height>100){
    // Raised portcullis teeth sit above the usable passage.
    c.fillStyle='#272027';
    for(let dx=-35;dx<=35;dx+=10)c.fillRect(x+dx,top+25,3,15-Math.abs(dx)/5);
  }
  crenels(c,left,top-9,span);
}

function tower(c,x,foot,width,height,camera,low=false){
  c.save();c.filter=darkStone;drawOrrakaiWallArt(c,x,foot-height,width,height,false,camera);c.restore();
  if(low)return;
  c.fillStyle='rgba(18,17,22,.36)';c.fillRect(x+width-13,foot-height+12,12,height-14);
  crenels(c,x+1,foot-height-8,width-2);
  for(const slit of [.26,.7]){
    c.fillStyle='#17171a';c.fillRect(x+Math.round(width*slit)-2,foot-height+25,5,17);
    c.fillStyle='#90523b';c.fillRect(x+Math.round(width*slit)-1,foot-height+36,3,4);
  }
  banner(c,x+Math.round(width*.49),foot-height+52,height*.46);
}

function crownTower(c,x,foot,w,shaft,spire,camera){
  const left=x-w/2,right=x+w/2,top=foot-shaft;
  c.save();
  polygon(c,[[x-w*.36,top],[x+w*.36,top],[right,top+15],[right-4,foot-11],
    [x+w*.29,foot],[x-w*.29,foot],[left+4,foot-11],[left,top+15]]);
  c.clip();c.filter=darkStone;
  drawOrrakaiWallArt(c,left,top,w,shaft,false,camera);c.filter='none';
  c.fillStyle='rgba(23,18,26,.54)';
  polygon(c,[[x+w*.27,top],[right,top],[right,foot],[x+w*.23,foot]]);c.fill();
  c.fillStyle='#6e6059';c.fillRect(x-w*.29,top+12,3,shaft-23);
  for(const offset of [-w*.16,w*.11]){
    c.fillStyle='#18151d';c.fillRect(x+offset-4,top+31,8,31);
    c.fillStyle='#a56149';c.fillRect(x+offset-1,top+51,3,9);
  }
  c.restore();
  c.fillStyle='#29232b';c.fillRect(left-3,top+7,w+6,9);
  c.fillStyle='#7d6b5d';c.fillRect(left-2,top+7,w+4,2);
  if(spire){
    const peak=top-spire;
    polygon(c,[[left-5,top+9],[x-5,peak+5],[x,peak],[x+5,peak+5],[right+5,top+9],[x,top+17]]);
    c.fillStyle='#29242e';c.fill();
    c.save();c.clip();
    polygon(c,[[left-5,top+9],[x,peak],[x-1,top+17]]);
    c.fillStyle='#463840';c.fill();
    const texture=terrainPattern(c,4,camera);
    if(texture){c.globalAlpha*=.17;c.fillStyle=texture;c.fillRect(left-5,peak,w+10,spire+17);}
    c.restore();
    c.strokeStyle='#a47760';c.lineWidth=1.5;c.beginPath();c.moveTo(left-4,top+9);c.lineTo(x,peak);
    c.lineTo(right+4,top+9);c.stroke();
    for(let j=11;j<spire;j+=7){
      const span=(w/2+4)*(j+5)/spire;
      c.fillStyle=j%3?'#604950':'#6e514e';c.fillRect(x-span+3,peak+j,span*1.68,1);
      c.fillStyle='#2a232d';c.fillRect(x-span*.5,peak+j+1,1,5);
    }
    c.fillStyle='#c29065';c.fillRect(x-1,peak-9,2,11);c.fillRect(x-4,peak-5,8,2);
  }else{
    crenels(c,left-2,top-6,w+4);
    c.fillStyle='#3d353b';c.fillRect(left+2,top+2,Math.floor(w*.35),9);
  }
  banner(c,x,top+71,Math.min(57,shaft-79));
}

function reliquary(c,x,foot){
  c.fillStyle='#26202a';c.beginPath();c.ellipse(x+5,foot+4,28,12,0,0,Math.PI*2);c.fill();
  polygon(c,[[x-23,foot-4],[x-13,foot-14],[x+13,foot-14],[x+24,foot-4],[x+17,foot+10],[x-18,foot+10]]);
  c.fillStyle='#494148';c.fill();c.strokeStyle='#70615c';c.lineWidth=2;c.stroke();
  polygon(c,[[x-13,foot-9],[x-16,foot-62],[x-1,foot-89],[x+15,foot-73],[x+12,foot-9]]);
  c.fillStyle='#312830';c.fill();c.strokeStyle='#706266';c.stroke();
  polygon(c,[[x-16,foot-62],[x-1,foot-89],[x-2,foot-56],[x-5,foot-9],[x-13,foot-9]]);
  c.fillStyle='#49424a';c.fill();
  polygon(c,[[x-1,foot-89],[x+15,foot-73],[x+4,foot-58]]);c.fillStyle='#655559';c.fill();
  const ember=c.createRadialGradient(x,foot-49,1,x,foot-49,26);
  ember.addColorStop(0,'rgba(222,91,46,.41)');ember.addColorStop(1,'rgba(179,49,37,0)');
  c.fillStyle=ember;c.fillRect(x-27,foot-76,54,54);
  c.strokeStyle='#d07851';c.lineWidth=2;c.beginPath();c.moveTo(x-4,foot-73);c.lineTo(x+5,foot-55);
  c.lineTo(x-4,foot-43);c.lineTo(x+1,foot-28);c.stroke();
  c.lineWidth=2;c.strokeStyle='#b58c6c';
  for(const side of [-1,1]){
    for(let link=0;link<8;link++){
      const t=link/7;c.beginPath();c.ellipse(x+side*(9+24*t*t),foot-54+57*t,2.5,4,-side*(.1+t*.6),0,Math.PI*2);c.stroke();
    }
    c.fillStyle='#686068';c.fillRect(x+side*32-3,foot-1,6,7);
  }
}

function straightCurtain(c,x,y,w,h,camera){
  const texture=terrainPattern(c,5,camera);
  stoneFloor(c,x,y,w,h,'#4d4849',texture,'rgba(19,17,23,.54)');
  c.fillStyle='#302a30';c.fillRect(x+w-15,y,15,h);
  c.fillStyle='#736961';c.fillRect(x+2,y,3,h);c.fillRect(x+w-18,y,3,h);
  for(let yy=7;yy<h;yy+=23){
    const half=w*.42+(yy%3)*4;
    c.fillStyle='#342d31';c.fillRect(x+5,y+yy,half-5,1);c.fillRect(x+half,y+yy+9,w-half-18,1);
    c.fillRect(x+half,y+yy,1,10);
    c.fillStyle='#625951';c.fillRect(x+9,y+yy+1,Math.min(17,half-9),1);
    c.fillStyle='#252025';c.fillRect(x+w-14,y+yy+6,13,1);
  }
}

function updateCutaway(world,player){
  let byActor=views.get(world);
  if(!byActor){byActor=new WeakMap();views.set(world,byActor);}
  const now=performance.now(),inside=insideKeepHall(player.x,player.y);
  const target=inside?0:1;
  const previous=byActor.get(player);
  const alpha=previous?target+(previous.alpha-target)*Math.exp(-Math.min(.08,(now-previous.now)/1000)*19):target;
  byActor.set(player,{alpha,now});
  return inside;
}

function artKey(){
  return Number(orrakaiArchitectureReady())+2*Number(!!asset('terrain-core')?.ready);
}

// Bake individual depth layers so actors can still cross them. Paint using the
// bitmap's world origin to keep the masonry and repeating textures registered.
function staticArt(left,top,right,bottom,paint){
  const x=Math.floor(left),y=Math.floor(top),width=Math.ceil(right)-x,height=Math.ceil(bottom)-y;
  let canvas,key;
  return {x,y,width,height,draw(c,p,version){
    if(key!==version){
      const target=surface(width,height);
      paint(target.ctx,-x,-y,{x:origin.x*TILE+x,y:origin.y*TILE+y});
      canvas=target.canvas;key=version;
    }
    c.drawImage(canvas,p.x+x,p.y+y);
  }};
}

function buildLayers(){
  const layers=[];
  const add=(foot,...args)=>layers.push({foot,art:staticArt(...args)});
  for(const [tx,ty,w,h] of KEEP_CURTAIN){
    const x=tx*TILE,y=ty*TILE,width=w*TILE;
    if(h>w){
      for(let row=0;row<h;row+=2){
        const top=y+row*TILE,height=Math.min(2,h-row)*TILE,foot=top+height;
        add(foot,x,top,x+width,foot,(c,dx,dy,camera)=>straightCurtain(c,x+dx,top+dy,width,height,camera));
      }
    }else{
      const foot=y+h*TILE;
      add(foot,x,foot-87,x+width+2,foot+1,(c,dx,dy,camera)=>{
        c.save();c.filter=darkStone;drawOrrakaiWallArt(c,x+dx,foot+dy-82,width,82,false,camera);c.restore();
        crenels(c,x+dx,foot+dy-86,width);
      });
    }
  }
  const gateFoot=2*TILE,center=TILE/2;
  add(gateFoot,center-180,gateFoot-202,center+180,gateFoot+4,(c,dx,dy,camera)=>{
    arch(c,center+dx,gateFoot+dy,5*TILE-10,135,camera);
    crownTower(c,center+dx-123,gateFoot+dy,84,132,52,camera);
    crownTower(c,center+dx+123,gateFoot+dy,84,116,0,camera);
  });
  for(const [tx,ty,w,shaft,spire] of [[-8.3,1.95,71,96,0],[10.3,5.05,72,127,47],[-13.25,5,68,106,0],
    [15.17,11,68,118,27],[-13.3,15.06,72,109,0],[10,20.85,73,117,31],[-8.35,20.84,72,101,0]]){
    const x=tx*TILE,foot=ty*TILE;
    add(foot,x-w/2-6,foot-shaft-spire-11,x+w/2+6,foot+3,(c,dx,dy,camera)=>crownTower(c,x+dx,foot+dy,w,shaft,spire,camera));
  }
  for(const [tx,ty] of KEEP_RELIQUARIES){
    const x=(tx+.5)*TILE,foot=(ty+.75)*TILE;
    add(foot,x-38,foot-91,x+40,foot+17,(c,dx,dy)=>reliquary(c,x+dx,foot+dy));
  }

  for(const [tx,ty,w,h] of KEEP_HALL_WALLS){
    const x=tx*TILE,width=w*TILE,foot=(ty+h)*TILE;
    if(h>w){
      const height=h*TILE+4;
      add(foot,x,foot-height,x+width+2,foot+1,(c,dx,dy,camera)=>{
        c.filter=darkStone;drawOrrakaiWallCap(c,x+dx,foot+dy-height,width,height,camera);
      });
    }else{
      const wall=height=>staticArt(x,foot-height,x+width+2,foot+1,(c,dx,dy,camera)=>{
        c.filter=darkStone;drawOrrakaiWallArt(c,x+dx,foot+dy-height,width,height,false,camera);
      });
      layers.push({foot,art:wall(64),cutaway:wall(21)});
    }
  }
  for(const [tx,ty,w,h] of KEEP_BUTTRESSES){
    const x=tx*TILE,width=w*TILE,foot=(ty+h)*TILE;
    add(foot,x,foot-19,x+width+2,foot+1,(c,dx,dy,camera)=>tower(c,x+dx,foot+dy,width,19,camera,true));
  }
  for(const [tx,ty] of KEEP_PIERS){
    const foot=(ty+.76)*TILE,x=(tx+.5)*TILE;
    add(foot,x-14,foot-48,x+16,foot+2,(c,dx,dy,camera)=>{
      c.save();c.filter=darkStone;drawOrrakaiWallArt(c,x+dx-14,foot+dy-47,28,47,false,camera);c.restore();
      c.fillStyle='#e09452';c.fillRect(x+dx-3,foot+dy-23,6,9);c.fillStyle='#f9cb82';c.fillRect(x+dx-1,foot+dy-21,2,5);
    });
  }
  const stairY=(KEEP_DESCENT[1]+.5)*TILE;
  const label=staticArt(center-90,stairY+35,center+90,stairY+62,(c,dx,dy)=>{
    c.font='bold 14px Georgia';c.textAlign='center';c.strokeStyle='#1c1519';c.lineWidth=4;
    c.strokeText('Last Dawn Descent',center+dx,stairY+dy+54);c.fillStyle='#d5b98f';c.fillText('Last Dawn Descent',center+dx,stairY+dy+54);
  });
  layers.push({foot:stairY+39,cutaway:label});
  return layers;
}

const depthLayers=buildLayers();

export function queueLastDawnKeepLayers(c,world,player,camera,layers,viewport){
  const p=originOnScreen(c,world,camera,viewport);if(!p)return;
  const inside=updateCutaway(world,player),key=artKey();
  for(const layer of depthLayers){
    const stamp=inside&&layer.cutaway?layer.cutaway:layer.art;
    if(stamp&&visible(p,stamp.x,stamp.y,stamp.width,stamp.height)){
      layers.push({sortY:origin.y*TILE+layer.foot,drawActor:()=>stamp.draw(c,p,key)});
    }
  }
}

function paintRoof(){
  const w=hall.w*TILE,h=hall.h*TILE;
  const {canvas,ctx:c}=surface(w,h+24);
  const texture=terrainPattern(c,5);
  for(const [index,[tx,ty,tilesWide,tilesDeep]] of KEEP_HALL_AREAS.entries()){
    const x=(tx-hall.x)*TILE,y=(ty-hall.y)*TILE+8,bw=tilesWide*TILE,bh=tilesDeep*TILE;
    const outline=[[x,y+13],[x+19,y],[x+bw-19,y],[x+bw,y+13],
      [x+bw,y+bh-6],[x+bw-21,y+bh+8],[x+21,y+bh+8],[x,y+bh-6]];
    c.save();polygon(c,outline);c.clip();
    c.fillStyle='#231e27';c.fillRect(x,y,bw,bh+10);
    for(let row=3;row<bh+6;row+=9)for(let col=-11;col<bw;col+=15){
      const px=x+col+((row-3)/9%2)*7,n=((row*41+col*79)>>>0)%5;
      c.fillStyle=['#42353e','#4e3d45','#483943','#392e39','#52414a'][n];
      c.fillRect(px+1,y+row,14,8);
      c.fillStyle=n%2?'#65515a':'#5a4851';c.fillRect(px+2,y+row,11,1);
      c.fillStyle='#352a34';c.fillRect(px+1+n,y+row+5,7,1);
    }
    if(texture){c.globalAlpha=.18;c.fillStyle=texture;c.fillRect(x,y,bw,bh+10);c.globalAlpha=1;}
    const slope=index===1?c.createLinearGradient(x,y,x,y+bh):c.createLinearGradient(x,y,x+bw,y);
    slope.addColorStop(0,'rgba(20,18,27,.61)');slope.addColorStop(.46,'rgba(25,18,26,.03)');
    slope.addColorStop(.51,'rgba(24,17,26,.18)');slope.addColorStop(1,'rgba(19,16,26,.64)');
    c.fillStyle=slope;c.fillRect(x,y,bw,bh+10);
    c.strokeStyle='#28212a';c.lineWidth=12;polygon(c,outline);c.stroke();
    c.strokeStyle='#896a5e';c.lineWidth=2;c.stroke();
    c.fillStyle='#8d6c61';
    if(index===1)c.fillRect(x+14,y+bh/2,bw-28,3);
    else c.fillRect(x+bw/2-2,y+9,4,bh-14);
    c.restore();
  }
  return canvas;
}

const roof=staticArt((hall.x-1)*TILE,hall.y*TILE-112,(hall.x+hall.w+1)*TILE,(hall.y+hall.h)*TILE+8,(c,dx,dy,camera)=>{
  const base=paintRoof(),x=dx+hall.x*TILE,y=dy+hall.y*TILE,ridge=x+hall.w*TILE/2;
  c.save();c.beginPath();c.rect(x,y-50,base.width,base.height);
  c.rect(ridge-44,y-50,88,82);c.clip('evenodd');
  c.drawImage(base,x,y-50);c.restore();
  const shade=c.createLinearGradient(0,y-31,0,y+39);
  shade.addColorStop(0,'#211a22');shade.addColorStop(.72,'#20191f');shade.addColorStop(1,'rgba(35,24,30,.61)');
  c.fillStyle=shade;c.fillRect(ridge-44,y-50,88,82);
  arch(c,ridge,y+TILE,3*TILE-9,82,camera);
  // These towers rise through the roof. Lower foundations remain after cutaway.
  for(const [tx,ty,w,shaft,spire] of [[-7.15,12.05,86,111,0],[7.63,12.08,81,145,68],
    [-3.72,16.82,72,138,40],[2.67,16.85,105,169,92]]){
    crownTower(c,dx+tx*TILE,dy+ty*TILE,w,shaft,spire,camera);
  }
});

export function drawLastDawnKeepRoof(c,world,player,camera,viewport){
  const p=originOnScreen(c,world,camera,viewport);
  if(!p||!visible(p,roof.x,roof.y,roof.width,roof.height))return;
  const alpha=views.get(world)?.get(player)?.alpha??1;
  if(alpha<=.012)return;
  c.save();c.globalAlpha*=alpha;
  roof.draw(c,p,artKey());
  c.restore();
}
