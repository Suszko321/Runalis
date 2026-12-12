import {TILE} from './data.js';
import {STEAMHALL_HALL as H,STEAMHALL_GATE as G,STEAMHALL_MODE} from './steamhallData.js';
import {houseDoor,insideHouse,HOUSE_DOOR_WIDTH} from './houseLayout.js';
import {drawOrrakaiWallArt,orrakaiShinglePattern} from './orrakaiRenderer.js';
import {drawTownDetailProp} from './environmentArt.js';
import {drawForestKit} from './echorynRenderer.js';
import {drawSteamSprite} from './steamhallSprites.js';

const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),w,h);};
const poly=(c,color,points)=>{
 c.fillStyle=color;c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.closePath();c.fill();
};
const stone=(c,x,y,w,h,tone='#535651')=>{
 rect(c,'#222924',x,y,w,h);rect(c,tone,x+2,y+2,w-4,h-4);
 for(let row=0;row<h-3;row+=9){
  rect(c,'#373e37',x+2,y+row,w-4,1);
  for(let col=(row%2)*9;col<w-4;col+=21)rect(c,'#383e39',x+col+2,y+row,1,8);
 }
 rect(c,'#858375',x+2,y+2,w-4,2);
};
const lamp=(c,x,y,on=true)=>{
 if(on){
  const light=c.createRadialGradient(x,y,3,x,y,32);
  light.addColorStop(0,'rgba(243,158,70,.39)');light.addColorStop(1,'rgba(219,154,80,0)');
  rect(c,light,x-32,y-32,64,64);
 }
 rect(c,'#282e29',x-5,y-8,10,14);rect(c,'#78614a',x-5,y-9,10,2);
 rect(c,on?'#e2a164':'#3a493f',x-3,y-5,6,8);
 rect(c,on?'#ffe2a3':'#283934',x-1,y-4,2,6);
};
function word(c,line,x,y,size=13){
 c.font='bold '+size+'px Georgia';c.textAlign='center';c.textBaseline='middle';
 c.fillStyle='#211d16';c.fillText(line,x+1,y+1);c.fillStyle='#e0cca3';c.fillText(line,x,y);
}
const motionQuery=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const ventMotion=new WeakMap();
const grass=['#686f4c','#69704d','#686f4d','#676f4c','#6a704e'];
const gravel=['#767258','#7d775e','#827a5f','#948b70'];
const groundHash=(x,y)=>((Math.imul(x+91,374761393)^Math.imul(y+193,668265263))>>>20)&15;

export function drawSteamhallInteriorGround(c,world,camera,view){
 if(world.mode!==STEAMHALL_MODE||!view||view.x<H.x*TILE||view.x>=(H.x+H.w)*TILE||
  view.y<H.y*TILE||view.y>=(H.y+H.h)*TILE)return;
 const hall=world.objects.find(o=>o.id==='steamhall-hall');
 if(!hall?.house||!insideHouse(hall.house,view))return;
 const x=Math.round((H.x+10.3)*TILE-camera.x),y=Math.round((H.y+8.7)*TILE-camera.y);
 const rug=world.steamhallView?.decor?.rug;
 const dye={wine:'#883f37',teal:'#26635f',gold:'#aa7339'}[rug];
 if(dye){
  rect(c,'#302722',x-26,y-20,126,52);rect(c,'#dfae68',x-24,y-18,122,48);rect(c,dye,x-21,y-15,116,42);
  for(let dx=-13;dx<92;dx+=20){
   for(const dy of [-12,20])rect(c,'#ecbf79',x+dx,y+dy,4,3);
   poly(c,'#efc788',[[x+dx,y+5],[x+dx+7,y-3],[x+dx+14,y+5],[x+dx+7,y+13]]);
   rect(c,dye,x+dx+5,y+3,5,5);
  }
  return;
 }
 rect(c,'#473c33',x-12,y-10,100,28);
 rect(c,'#71634e',x-10,y-8,96,25);
 rect(c,'#827158',x-8,y-6,92,21);
 for(const offset of [-6,83])for(let i=-7;i<17;i+=4)rect(c,'#8a7760',x+offset,y+i,3,2);
}

function wildflowers(c,x,y,seed){
 for(let i=0;i<5;i++){
  const u=x+((i*13+seed)%22),v=y+((i*7+seed)%11);
  rect(c,'#52623e',u,v-3,1,5);
  if(i%2)rect(c,'#b8ad87',u-1,v-4,3,2);
  else rect(c,'#d4cbab',u,v-4,2,2);
 }
}

export function drawSteamhallGround(c,world,camera,b){
 const local=world.mode===STEAMHALL_MODE;
 if(!local&&(world.mode!=='overworld'||b.startY>149||b.startX>319||b.endX<214))return;
 const pressure=!!world.steamhallView?.pressure,prior=ventMotion.get(world);
 if(!prior||pressure!==prior.pressure)ventMotion.set(world,{pressure,at:prior&&!prior.pressure&&pressure?performance.now():-Infinity});
 for(let y=b.startY;y<b.endY;y++)for(let x=b.startX;x<b.endX;x++){
  const cell=world.tiles[y]?.[x],s=cell?.steamhallSurface;
  if(!s||s==='water'||s==='hull'||s==='hullDeck'||cell.houseId==='steamhall-hall'&&s!=='serviceGate')continue;
  const px=x*TILE-camera.x,py=y*TILE-camera.y,n=groundHash(x,y);
  if(s==='gangwayUpgrade'&&!world.steamhallView?.reinforced)continue;
  if(local&&s==='yard'){
   rect(c,grass[n%grass.length],px,py,32,32);
   const west=world.tiles[y]?.[x-1]?.steamhallSurface==='meadow',east=world.tiles[y]?.[x+1]?.steamhallSurface==='meadow';
   const north=world.tiles[y-1]?.[x]?.steamhallSurface==='meadow',south=world.tiles[y+1]?.[x]?.steamhallSurface==='meadow';
   for(let j=0;j<32;j+=4){
    const edge=groundHash(x,y*19+j)%5;
    if(north&&j<edge||south&&j>=32-edge)continue;
    const left=west?edge:0,right=east?edge:0;
    rect(c,gravel[n%2],px+left,py+j,32-left-right,4);
    rect(c,gravel[2],px+7+(n+j)%17,py+j+1,3+n%4,1);
   }
  }else if(s==='curtain'||s==='foundation'||s==='serviceWall'||s==='serviceGate'&&!world.steamhallView?.service||s==='gate'&&!world.steamhallView?.access){
   const shore=s==='curtain'&&world.tiles[y]?.[x+1]?.biome==='water';
   const low=s==='curtain'&&y>=33;
   if(low){
    rect(c,grass[n%grass.length],px,py,32,32);
    const inset=x===G.x-1||x===G.x+G.w?3:n%4+5;
    stone(c,px,py+inset,32,26-inset,n>7?'#686858':'#595f50');
    rect(c,'#77795a',px+2,py+inset+1,11+n,2);
    if(n%3)rect(c,'#4b583b',px+n,py+19,9,6);
   }else{
    stone(c,px,py,32,32,shore?'#646554':s==='foundation'?'#636157':'#545f53');
    if(shore){
     rect(c,'#3d5045',px+28,py+3,4,25);
     rect(c,'#697056',px+26,py+7+n,5,3);
     rect(c,'#293e3f',px+32,py+6,3,21);
    }
    if(s==='gate')for(let i=3;i<32;i+=5)rect(c,'#87705a',px+i,py+4,2,24);
   }
  }else if(s==='deck'||s==='gangwayUpgrade'){
   rect(c,'#4b3d34',px,py,32,32);
   for(let i=0;i<32;i+=7){
    rect(c,(i+n)%3?'#786146':'#6d5945',px,py+i,32,Math.min(6,32-i));
    rect(c,'#988164',px,py+i,32,1);
    rect(c,'#44352c',px+((n+i)%25)+3,py+i+1,1,Math.min(4,31-i));
   }
   if(world.tiles[y+1]?.[x]?.biome==='water'){
    rect(c,'#293939',px,py+30,32,8);rect(c,'#3e3730',px+2,py+30,6,12);
    rect(c,'#7a6850',px+3,py+30,2,7);
   }
  }else if(s==='serviceGate'){
   rect(c,'#5a4b3a',px,py,32,32);rect(c,'#846b4d',px,py+24,32,4);
  }else{
   const approach=s==='trail',landing=x>=307||!local&&s==='yard'&&x<270;
   if(!approach)rect(c,grass[n%grass.length],px,py,32,32);
   for(let yy=0;yy<32;yy+=4){
    const ty=y+yy/32;
    const route=approach?280-(ty-35)*.25:279.4+Math.min(1.7,Math.max(0,ty-23)*.14);
    const edge=groundHash(x,y*7+yy);
    const shoulder=approach?.86:.91;
    const apron=y===23&&x>=277&&x<=282;
    const service=x>279&&x<292&&Math.abs(ty-(23.2-(x-280)*.045))<.45+edge*.024;
    if(!approach){
     rect(c,edge<8?'#717850':'#5d6547',px+edge+2,py+yy+1,2+edge%5,1);
     if(edge%4===0)rect(c,'#7c7f53',px+edge+7,py+yy,1,3);
    }
    if(landing||service||apron){
     rect(c,gravel[0],px,py+yy,32,4);
     if(edge%2===0)rect(c,gravel[2],px+edge+3,py+yy+1,5+edge%7,2);
    }
    if(ty<22.8)continue;
    const left=Math.max(0,Math.floor((route-x-shoulder)*32)+edge%5);
    const right=Math.min(32,Math.ceil((route-x+shoulder)*32)-edge%5);
    if(left>=right)continue;
    rect(c,gravel[0],px+left,py+yy,right-left,4);
    if(edge%2===0&&right-left>9)rect(c,gravel[1],px+left+3,py+yy+1,Math.min(9,right-left-3),2);
   }
   if(!approach&&(local||x<277||x>285)&&y>23&&n<3)wildflowers(c,px+2,py+12,n+y);
  }
 }
}

function sheen(c,x,y,r){
 const light=c.createRadialGradient(x,y,2,x,y,r);
 light.addColorStop(0,'#eaa65362');light.addColorStop(1,'#eaa65300');
 rect(c,light,x-r,y-r,r*2,r*2);
}

function pipe(c,x,y,style=0){
 c.save();c.translate(x,y);
 const points=style===1?[[-9,21],[-9,4],[-2,-5],[16,-5],[22,-12],[22,-26]]:[[9,-30],[-5,30]];
 if(style===3)points[0]=[0,-8];
 if(style===2){stone(c,-13,7,21,12,'#696651');rect(c,'#818166',-11,7,17,2);}
 function stroke(color,width,shift=0){
  c.beginPath();points.forEach(([px,py],i)=>i?c.lineTo(px+shift,py):c.moveTo(px+shift,py));
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
 }
 stroke('#3b372b',17);stroke('#815d42',13);stroke('#839072',8,-2);stroke('#b59467',2,-5);
 for(const [px,py] of points.filter((_,i)=>i===0||i===points.length-1)){
  rect(c,'#433c30',px-9,py-3,18,7);rect(c,'#aa825a',px-8,py-2,16,3);
  rect(c,'#c2a178',px-6,py-2,3,2);
 }
 if(style===3){
  for(let i=0;i<8;i++){
   const u=(i*7)%22-10,v=(i*5)%10-13;
   rect(c,i%2?'#697452':'#78805a',u,v,2,5);
  }
 }
 c.restore();
}

function ship(c,x,y,running,landing,state){
 c.save();c.translate(x,y);
 if(landing)c.scale(-1,1);
 rect(c,'#152b3090',-87,90,175,27);
 if(drawSteamSprite(c,'ship',0,0)&&running){
  for(const wx of [18,34,50]){
   rect(c,'#cf9861',wx+3,-76,8,13);
   rect(c,'#f3ca86',wx+3,-76,8,3);
   rect(c,'#8e6341',wx+7,-76,1,13);
  }
  if(state.keel){
   for(const side of [-1,1])for(let j=0;j<8;j++){
    const u=side*87-4,v=j*15-57;
    rect(c,'#38291f',u,v,10,15);rect(c,'#b67345',u+1,v,8,13);
    rect(c,'#edb877',u+2,v,2,12);rect(c,'#492f23',u+5,v+3,2,2);
   }
  }
  if(state.condenser){
   rect(c,'#2c3734',-62,-89,56,39);
   for(let i=0;i<5;i++){
    rect(c,'#95603d',-60,-87+7*i,51,6);rect(c,'#efba78',-60,-87+7*i,51,2);
   }
   for(const dx of [-55,-22]){rect(c,'#38504a',dx,-91,7,43);rect(c,'#759589',dx,-91,2,42);}
  }
  if(state.pennant)standard(c,59,57,'#257470');
  if(state.cargo)for(const u of [-53,-19,15]){
   rect(c,'#392b21',u,48,33,29);rect(c,'#a16e3f',u+2,50,29,22);
   for(let v=0;v<4;v++)rect(c,'#754926',u+2,53+5*v,29,2);
   for(const dx of [5,22])rect(c,'#c79c62',u+dx,49,4,26);
  }
  lamp(c,-28,-109);lamp(c,64,48);
  const phase=(performance.now()+725)%6200;
  if(!motionQuery?.matches&&phase<1260){
   for(let i=0;i<3;i++){
    const t=(phase-i*135)/950;
    if(t<0||t>=1)continue;
    const px=72+Math.floor(t*22),py=-160-Math.floor(t*37);
    c.globalAlpha=.28*(1-t);
    rect(c,'#b8b9a3',px-4,py,10+Math.floor(t*10),4+Math.floor(t*4));
    rect(c,'#afb7a8',px,py-2,9,3);
   }
  }
 }
 c.restore();
}

function tower(c,x,base,w,h){
 stone(c,x,base-h,w,h,'#696754');
 for(let j=0;j<2;j++){
  const cy=base-h+j*17;
  rect(c,j?'#403f35':'#93917a',x-3,cy,w+6,j?2:5);
 }
 for(let i=0;i<w-7;i+=16){
  rect(c,'#393d35',x+i,base-h-7,12,8);rect(c,'#858671',x+i,base-h-7,10,3);
 }
 rect(c,'#343b35',x+w/2-5,base-h+30,9,21);
 rect(c,'#a19b7b',x+w/2-5,base-h+50,9,2);
 rect(c,'#556343',x+2,base-13,10,9);
}

function hall(c,o,camera,view,world){
 const b=o.house,l=b.x*TILE-camera.x,t=b.y*TILE-camera.y,w=b.w*TILE,h=b.h*TILE;
 const door=b.doorX-camera.x,front=t+h,open=!!houseDoor(world,b.doorId)?.opened,half=(b.doorWidth||HOUSE_DOOR_WIDTH)/2;
 if(insideHouse(b,view)){
  for(const [x,y,width,height] of [[l,t+18,w,12],[l,t+18,12,h-18],[l+w-12,t+18,12,h-18],
   [l,front-13,door-l-half,13],[door+half,front-13,l+w-door-half,13]])stone(c,x,y,width,height,'#645f50');
  rect(c,'#8e7956',door-half,front-2,half*2,4);
  for(const dx of [-half-3,half])rect(c,'#62533f',door+dx,front-13,4,12);
  if(!open)rect(c,'#735136',door-half,front-9,half*2,8);
  return;
 }
 stone(c,l,t,w,h,'#646253');
 const roofBottom=front-88;
 poly(c,'#353e3a',[[l+10,t+10],[l+w-8,t+10],[l+w-8,roofBottom],[l+10,roofBottom]]);
 const pattern=orrakaiShinglePattern(c);
 for(const [left,width,drop] of [[l+13,168,5],[l+181,302,10],[l+483,145,0]]){
  const top=t+15+drop,height=roofBottom-top-4;
  if(pattern){
   c.save();c.translate(left,top);rect(c,pattern,0,0,width,height);
   rect(c,'#26392d42',0,0,width,height);c.restore();
  }else{
   for(let j=0;j<height;j+=10)rect(c,j%20?'#526052':'#46564b',left,top+j,width,9);
  }
  rect(c,'#9b9980',left,top,width,3);
  rect(c,'#383b33',left+width-5,top,4,height);
 }
 drawOrrakaiWallArt(c,l+2,roofBottom-7,w-4,96,false,camera);
 rect(c,'#363d35',l+1,roofBottom-8,w-2,5);
 tower(c,l+36,front,77,108);tower(c,l+w-112,front,81,129);
 rect(c,'#473e30',l+83,t+63,143,12);rect(c,'#977850',l+84,t+64,141,5);
 pipe(c,l+225,t+70,1);
 const ventX=l+w-145,ventY=t+115;
 rect(c,'#352e29',ventX-18,ventY-13,37,28);rect(c,'#83634c',ventX-16,ventY-11,33,24);
 for(let i=-8;i<12;i+=5)rect(c,'#435c4c',ventX-12,ventY+i,25,3);
 rect(c,'#aa875f',ventX-17,ventY-12,35,2);
 const cy=front-83;
 sheen(c,door,cy,46);
 poly(c,'#383a31',[[door-14,cy-16],[door+15,cy-16],[door+19,cy-10],[door+19,cy+12],[door+12,cy+18],[door-12,cy+18],[door-19,cy+10],[door-19,cy-9]]);
 poly(c,'#ae8254',[[door-11,cy-15],[door+12,cy-15],[door+16,cy-10],[door+16,cy+10],[door+10,cy+15],[door-10,cy+15],[door-16,cy+8],[door-16,cy-7]]);
 poly(c,'#efb86d',[[door-7,cy-11],[door+8,cy-11],[door+12,cy-7],[door+12,cy+7],[door+6,cy+11],[door-6,cy+11],[door-12,cy+6],[door-12,cy-5]]);
 rect(c,'#ffdc9d',door-8,cy-8,7,8);
 rect(c,'#7a5c3c',door-1,cy-11,3,22);rect(c,'#7a5c3c',door-12,cy-1,24,3);
 for(const [dx,dy] of [[-14,-7],[13,-7],[-13,8],[13,8]])rect(c,'#dac099',door+dx,cy+dy,2,2);
 const frame=half+11;
 poly(c,'#968972',[[door-frame,front],[door-frame,front-45],[door-23,front-59],[door+23,front-59],[door+frame,front-45],[door+frame,front]]);
 poly(c,'#241f1b',[[door-half,front],[door-half,front-44],[door-14,front-51],[door+14,front-51],[door+half,front-44],[door+half,front]]);
 for(const dx of [-frame,half])for(let i=0;i<45;i+=11)rect(c,'#5a5649',door+dx,front-i,frame-half,2);
 if(!open){
  poly(c,'#715238',[[door-half+1,front],[door-half+1,front-43],[door-13,front-49],[door+13,front-49],[door+half-1,front-43],[door+half-1,front]]);
  for(let i=-16;i<19;i+=7)rect(c,'#4e3b2c',door+i,front-43,1,43);
  for(const dy of [16,33]){rect(c,'#3d3930',door-20,front-dy,40,3);rect(c,'#ab9169',door-18,front-dy,2,2);rect(c,'#ab9169',door+16,front-dy,2,2);}
  rect(c,'#ccb485',door-5,front-25,3,5);rect(c,'#ccb485',door+3,front-25,3,5);
 }else{
  rect(c,'#9d7250',door-half,front-43,5,41);
  rect(c,'#695036',door-half+3,front-42,2,40);
 }
 rect(c,'#9f9275',door-frame-4,front,frame*2+8,5);
 rect(c,'#686456',door-frame-7,front+5,frame*2+14,4);
 rect(c,'#4c5e3d',door+frame+2,front+1,2,7);
 rect(c,'#788259',door+frame+5,front+4,4,2);
 word(c,'STEAMHALL',door,front-111,11);
}

function standard(c,x,y,color){
 rect(c,'#3a3126',x-2,y-65,5,66);rect(c,'#c4985e',x-1,y-66,2,64);
 rect(c,'#f1c17a',x-3,y-69,7,6);
 const flutter=motionQuery?.matches?0:Math.round(Math.sin(performance.now()/430)*3);
 poly(c,color,[[x+2,y-62],[x+41,y-62+flutter],[x+29,y-50],[x+41,y-37+flutter],[x+2,y-37]]);
 rect(c,'#e4b578',x+5,y-62,2,25);
 poly(c,'#f2d39a',[[x+11,y-50],[x+18,y-58],[x+25,y-50],[x+18,y-42]]);
}

function outbuilding(c,x,y,id,name){
 const barn=id==='barn',w=barn?115:82;
 const roof={barn:'#834e34',quarters:'#42635b',archives:'#39505a',shrine:'#69465b'}[id];
 rect(c,'#18231e58',x-w-7,y-10,w*2+18,20);
 stone(c,x-w,y-67,w*2,69);
 for(let j=-w+6;j<w-8;j+=10){
  rect(c,'#543b2b',x+j,y-62,10,52);rect(c,'#81583a',x+j+1,y-62,8,51);
 }
 for(let j=0;j<8;j++){
  const half=w-19+j*4,top=y-119+j*8;
  rect(c,'#28332e',x-half,top,half*2,9);rect(c,roof,x-half,top,half*2,7);
  for(let i=-half+6+(j%2)*9;i<half;i+=18)rect(c,'#171f255e',x+i,top,2,7);
 }
 rect(c,'#c18853',x-w+18,y-121,w*2-36,4);
 for(const side of [-1,1]){
  const u=x+side*(w-31);
  rect(c,'#292622',u-16,y-47,32,32);
  for(let i=0;i<3;i++)for(let j=0;j<2;j++)rect(c,j?'#c17e43':'#ffce81',u-12+i*9,y-43+j*13,7,11);
  rect(c,'#ca9460',u-17,y-16,34,3);
 }
 const door=barn?34:18;
 rect(c,'#30271f',x-door,y-48,door*2,50);
 for(let j=-door+3;j<door-5;j+=7)rect(c,'#604535',x+j,y-45,6,44);
 for(const dy of [-40,-10])rect(c,'#2c322c',x-door+1,y+dy,door*2-2,5);
 if(id==='shrine'||id==='archives'){
  stone(c,x-20,y-153,40,47);
  poly(c,roof,[[x-28,y-147],[x,y-181],[x+28,y-147]]);
  lamp(c,x,y-130);
 }
 rect(c,'#322c23',x-61,y-75,122,21);word(c,name,x,y-65,12);
 lamp(c,x-door-6,y-38);
}

export function drawSteamhallObject(c,o,camera,view,world){
 const type=o.steamhallArt;if(!type)return false;
 const x=Math.round(o.x-camera.x),y=Math.round(o.y-camera.y),state=world.steamhallView||{};
 c.save();
 switch(type){
 case 'hall':hall(c,o,camera,view,world);break;
 case 'ship':
  if(!!state.atLanding===!!o.landingShip)ship(c,x-(o.landingShip?131:0),y,state.repaired,o.landingShip,state);
  break;
 case 'tower':tower(c,x-26,y+17,52,o.id==='steamhall-east-tower'?56:72);break;
 case 'oak':
  if(view&&Math.abs(view.x-o.x)<65&&view.y<o.y+14&&view.y>o.y-120)c.globalAlpha*=.42;
  drawForestKit(c,o.variant,x,y+12,171,205);break;
 case 'pipe':pipe(c,x,y,o.pipeStyle);break;
 case 'marker':{
  const half=o.wideSign?92:53;
  rect(c,'#4a4030',x-3,y-30,6,36);rect(c,'#5a4b38',x-half,y-30,half*2,18);word(c,o.name,x,y-21,11);break;
 }
 case 'estateGate':{
  const open=state.paid||world.mode===STEAMHALL_MODE;
  tower(c,x-114,y+13,52,117);tower(c,x+62,y+13,52,117);
  stone(c,x-65,y-109,130,36,'#656256');
  rect(c,'#2c352e',x-58,y-76,116,85);
  poly(c,'#504f42',[[x-56,y+8],[x-56,y-67],[x-41,y-82],[x+41,y-82],[x+56,y-67],[x+56,y+8],[x+44,y+8],[x+44,y-59],[x+32,y-71],[x-32,y-71],[x-44,y-59],[x-44,y+8]]);
  if(open)rect(c,'#817760',x-43,y-53,86,62);
  const drop=open?50:0;
  for(let i=-42;i<=42;i+=12){
   rect(c,'#202823',x+i,y-64,5,63-drop);
   rect(c,'#8a795e',x+i+1,y-64,1,59-drop);
  }
  rect(c,'#333c32',x-44,y-27-drop/2,88,5);
  if(!open){rect(c,'#98744d',x-7,y-27,14,16);rect(c,'#453728',x-1,y-23,3,7);}
  lamp(c,x-70,y-35);lamp(c,x+70,y-35);word(c,'STEAMHALL',x,y-91,14);
  break;
 }
 case 'roadLamp':
  stone(c,x-9,y-8,18,12);
  rect(c,'#30352c',x-4,y-63,8,56);rect(c,'#897456',x-2,y-65,3,56);
  rect(c,'#383a2d',x-10,y-66,20,4);lamp(c,x,y-56,state.home||state.repaired);
  break;
 case 'sounding':
  stone(c,x-11,y-6,22,12);
  for(let i=0;i<9;i++)rect(c,i%2?'#a45038':'#f0c589',x-4,y-9-i*7,9,7);
  lamp(c,x,y-71);break;
 case 'decor':{
  const prop=state.decor?.[o.slot];
  if(prop==='lamp'){stone(c,x-10,y-8,20,10);rect(c,'#413c32',x-3,y-56,6,51);lamp(c,x,y-57);}
  if(prop==='banner'||prop==='pennant')standard(c,x,y,prop==='banner'?state.color||'#9b533c':'#257470');
  if(prop==='roses'){
   stone(c,x-16,y-16,32,18,'#936043');
   for(let j=0;j<19;j++){
    const dx=(j*17)%37-18,dy=(j*9)%19+18;
    rect(c,'#385136',x+dx-5,y-dy,11,9);
    rect(c,j%2?'#c45052':'#ed9476',x+dx-3,y-dy,7,6);rect(c,'#f1c898',x+dx,y-dy+1,2,2);
   }
  }
  break;
 }
 case 'annex':
  if(view&&Math.abs(view.x-o.x)<90&&view.y<o.y&&view.y>o.y-172)c.globalAlpha*=.48;
  if(state.facilities?.[o.facility])outbuilding(c,x,y,o.facility,o.name);
  else {stone(c,x-80,y-14,160,15);word(c,o.name+' site',x,y-8,11);}
  break;
 case 'barn':
  if(view&&Math.abs(view.x-o.x)<118&&view.y<o.y&&view.y>o.y-122)c.globalAlpha*=.48;
  if(state.facilities?.barn){outbuilding(c,x,y,'barn','Carriage Barn');break;}
  stone(c,x-128,y-52,256,19,'#675e4f');
  for(const side of [-1,1]){
   stone(c,x+side*103-15,y-34,30,36,'#686050');
   rect(c,'#473b2d',x+side*102,y-66,8,37);
   rect(c,'#6e5640',x+side*103-20,y-60,39,5);
  }
  for(let j=0;j<7;j++)rect(c,'#766c53',x-91+j*29,y-15+(j%3)*5,19,4);
  break;
 case 'sign':break; // The elevation carries the sign, above the door.
 case 'banner':{
  const name=state.name;if(!name)break;
  rect(c,'#292820',x-59,y-28,118,18);rect(c,type==='banner'?state.color||'#a98252':'#5a4735',x-56,y-26,112,14);
  word(c,name.length>22?name.slice(0,21)+'…':name,x,y-18,10);
  if(type==='banner'){
   const symbol={lamp:'◆',book:'▤',anchor:'⚓',cross:'✚'}[state.symbol]||'◆';
   word(c,symbol,x,y-36,14);
  }
  break;
 }
 case 'rope':break;
 case 'mooring':{
  rect(c,'#392d24',x-6,y-7,12,17);rect(c,'#866e51',x-5,y-7,8,3);
  rect(c,'#b3956b',x-7,y-1,14,2);rect(c,'#8b775a',x-7,y+2,14,2);
  if(!state.atLanding){
   c.strokeStyle='#5d4b39';c.lineWidth=4;c.beginPath();c.moveTo(x,y+1);
   c.quadraticCurveTo(x+13,y+14,x+29,y-6);c.stroke();
   c.strokeStyle='#b99b6d';c.lineWidth=2;c.stroke();
  }
  break;
 }
 case 'partition':stone(c,x-o.artWidth/2,y-o.artHeight/2,o.artWidth,o.artHeight);break;
 case 'gangway':
  if(state.atLanding)break;
  if(state.reinforced){
   rect(c,'#3b312a',x-51,y+9,115,36);
   for(let i=-48;i<62;i+=8)rect(c,'#997758',x+i,y+12,6,29);
   rect(c,'#6d786c',x-50,y+39,111,4);
  }
  rect(c,'#34352b',x-51,y-13,101,29);
  for(let i=-48;i<49;i+=7)rect(c,i%2?'#967450':'#7e6046',x+i,y-10,6,21);
  rect(c,'#ba9569',x-50,y-13,101,2);rect(c,'#a68259',x-50,y+10,101,2);
  for(const dx of [-49,43]){
   rect(c,'#4b3b2d',x+dx,y-16,5,28);
   rect(c,'#b08c60',x+dx,y-15,5,2);
  }
  break;
 case 'awning':{
  rect(c,'#2b292454',x-55,y-37,109,42);
  for(const dx of [-52,46]){
   rect(c,'#43382d',x+dx,y-49,8,50);rect(c,'#8c755a',x+dx+1,y-46,3,45);
  }
  poly(c,'#292c27',[[x-63,y-38],[x-51,y-73],[x+51,y-73],[x+63,y-39],[x+59,y-33],[x-59,y-33]]);
  poly(c,'#666b57',[[x-60,y-41],[x-49,y-70],[x+49,y-70],[x+59,y-41]]);
  for(let dx=-43;dx<51;dx+=12){
   c.strokeStyle='#454b40';c.beginPath();c.moveTo(x+dx,y-69);c.lineTo(x+dx*1.15,y-41);c.stroke();
  }
  rect(c,'#9b8968',x-58,y-41,116,2);rect(c,'#4c4031',x-60,y-38,120,4);
  break;
 }
 case 'vent':
  rect(c,'#3d4f40',x-13,y-9,26,20);rect(c,'#9a7350',x-11,y-13,22,9);rect(c,'#567b65',x-7,y-19,14,9);break;
 case 'bench':
  if(!drawTownDetailProp(c,{propType:'bench',scale:1.15},x,y)){
   rect(c,'#3b3026',x-28,y-6,56,9);rect(c,'#8e7759',x-27,y-9,54,5);
  }break;
 case 'rubble':
  for(let i=0;i<7;i++)stone(c,x-45+(i*29)%75,y-24+(i*13)%31,15+i%3*4,9+i%4*3);break;
 case 'planter':{
  const planted=o.id==='steamhall-garden'&&state.facilities?.garden;
  stone(c,x-27,y-16,52,30,'#726956');rect(c,planted?'#4b463b':'#514d40',x-22,y-11,42,20);
  for(let i=0;i<12;i++)rect(c,planted?(i%3?'#748650':'#afaf6d'):(i%3?'#737157':'#87805e'),x-22+(i*19)%39,y-10+(i*11)%18,2,planted?5:3);
  break;
 }
 case 'crane':
  poly(c,'#413329',[[x-12,y+6],[x-12,y-50],[x-5,y-62],[x+39,y-84],[x+44,y-75],[x+1,y-50],[x-3,y+4]]);
  poly(c,'#98754d',[[x-10,y-50],[x-5,y-59],[x+39,y-81],[x+40,y-78],[x-6,y-53],[x-7,y+3]]);
  rect(c,'#3b4239',x+39,y-76,2,40);rect(c,'#987b54',x+37,y-37,5,6);
  rect(c,'#3a2e25',x-26,y+3,47,9);rect(c,'#77634b',x-23,y-8,7,14);
  rect(c,'#77634b',x+12,y-8,7,14);rect(c,'#6a513b',x-16,y-6,29,10);
  for(let i=-14;i<13;i+=4)rect(c,'#b18d61',x+i,y-5,2,8);
  break;
 case 'cat':
  rect(c,'#2d241d55',x-18,y,27,3);
  drawSteamSprite(c,!motionQuery?.matches&&performance.now()%4900>4740?'blink':'cat',x,y);
  word(c,o.name,x,y-28,11);break;
 case 'beacon':
  stone(c,x-15,y-21,30,30);
  if(state.repaired)sheen(c,x,y-45,45);
  poly(c,'#343a35',[[x-15,y-48],[x,y-61],[x+15,y-48],[x+12,y-44],[x-13,y-44]]);
  rect(c,'#987e56',x-12,y-46,24,27);rect(c,'#272e2b',x-9,y-44,18,19);
  rect(c,state.repaired?'#eaae63':'#354743',x-7,y-43,14,15);
  rect(c,state.repaired?'#ffdf9c':'#587063',x-6,y-42,5,11);
  rect(c,'#625442',x-1,y-44,3,18);rect(c,'#c09b64',x-13,y-23,26,4);
  break;
 case 'valve':
  rect(c,'#384737',x-39,y-11,79,8);rect(c,'#77836a',x-38,y-12,77,3);
  rect(c,'#805941',x-8,y-16,17,17);rect(c,'#b38b60',x-7,y-16,15,3);
  rect(c,'#4b4133',x-2,y-25,5,12);
  if(state.pressure){
   rect(c,'#936c4d',x-3,y-30,6,13);rect(c,'#c39c6e',x-4,y-30,8,3);
  }else{
   rect(c,'#984f39',x-12,y-25,24,6);rect(c,'#bd7858',x-10,y-25,19,2);
  }
  lamp(c,x+24,y-9,!state.pressure);
  if(!motionQuery?.matches){
   const elapsed=performance.now()-(ventMotion.get(world)?.at??-Infinity);
   if(elapsed>=0&&elapsed<540){
    for(let i=0;i<3;i++){
     const t=(elapsed-i*46)/410;
     if(t<0||t>=1)continue;
     c.globalAlpha=.52*(1-t);
     rect(c,'#dbe2d2',x-4+i*3+6*t,y-31-24*t,9+14*t,4+6*t);
    }
   }
  }
  break;
 case 'service':{
  const gx=x-TILE;
  if(state.service){
   rect(c,'#796850',gx-13,y+2,26,3);
   rect(c,'#a88b63',gx-13,y+2,26,1);
   rect(c,'#605d4d',gx+13,y-8,4,11);
   poly(c,'#514032',[[gx-13,y-22],[gx-22,y-30],[gx-22,y-4],[gx-13,y+2]]);
   rect(c,'#9b7854',gx-22,y-28,2,22);
  }else{
   rect(c,'#34372d',gx-18,y-28,36,31);
   rect(c,'#897c61',gx-17,y-29,34,4);
   for(const dx of [-17,13])rect(c,'#605d4d',gx+dx,y-24,4,26);
   rect(c,'#705238',gx-13,y-24,26,27);rect(c,'#383b30',gx-13,y-12,26,4);
   rect(c,'#a68a5c',gx+5,y-14,5,6);
  }
  break;
 }
 case 'lensRack':
  rect(c,'#332b23',x-17,y-22,34,26);rect(c,'#775e43',x-16,y-21,32,4);
  rect(c,'#665138',x-15,y-5,30,4);
  for(const dx of [-16,13])rect(c,'#a08861',x+dx,y-19,3,17);
  rect(c,'#a37b51',x-10,y-9,20,3);
  break;
 case 'lens':
  rect(c,'#634631',x-9,y-20,18,16);rect(c,'#bb8a5b',x-8,y-19,16,14);
  rect(c,'#437668',x-5,y-17,10,10);rect(c,'#a7c9a5',x-4,y-17,7,3);
  rect(c,'#d2dabb',x-4,y-16,3,2);break;
 case 'hearth':
  stone(c,x-26,y-38,52,46,'#706358');rect(c,'#968066',x-29,y-28,58,5);
  poly(c,'#252520',[[x-16,y+3],[x-16,y-12],[x-11,y-19],[x+10,y-19],[x+16,y-12],[x+16,y+3]]);
  rect(c,'#997e60',x-20,y+3,40,4);rect(c,'#504536',x-11,y,22,3);
  if(state.home){
   sheen(c,x,y+8,66);
   poly(c,'#af5c37',[[x-10,y-1],[x-7,y-11],[x-4,y-7],[x,y-15],[x+4,y-8],[x+7,y-11],[x+10,y-1]]);
   rect(c,'#ed984f',x-6,y-6,12,5);rect(c,'#ffe096',x-2,y-7,5,5);
  }else{
   rect(c,'#6d655a',x-12,y-2,24,2);sheen(c,x+25,y+2,34);lamp(c,x+24,y-21);
  }
  break;
 case 'bunks':
  for(let i=0;i<3;i++){
   const a=x-35+i*23;rect(c,'#372e27',a,y-35,19,38);rect(c,state.home?'#8a796a':'#4a4f43',a+2,y-31,15,30);
   rect(c,state.home?'#bab39b':'#646459',a+3,y-29,13,6);
   rect(c,state.home?'#93715b':'#5b5848',a+3,y-20,13,13);
   rect(c,'#9b7e59',a+1,y-34,17,2);rect(c,'#917455',a,y-2,19,3);
  }break;
 case 'desk':case 'chart':
  rect(c,'#302820',x-20,y-17,40,21);rect(c,'#705b42',x-21,y-21,42,15);
  rect(c,type==='chart'?'#ac9970':'#8e7c5c',x-14,y-19,25,10);
  if(type==='chart'){
   rect(c,'#bdaa7f',x-14,y-20,27,9);rect(c,'#678377',x-11,y-16,18,3);
   rect(c,'#e0c398',x+2,y-19,3,5);rect(c,'#ba9a66',x+15,y-16,3,3);
  }else if(o.id==='steamhall-bench'){
   rect(c,'#373d38',x-14,y-21,10,5);rect(c,'#838e83',x-13,y-21,7,2);
   rect(c,'#3e352b',x-15,y-12,30,3);rect(c,'#806449',x-16,y-5,4,9);
   if(state.facilities?.workshop){
    rect(c,'#bd9462',x-1,y-19,13,2);rect(c,'#bfc0a4',x+9,y-20,4,4);
    rect(c,'#9e7755',x+6,y-14,8,2);lamp(c,x+19,y-24);
   }
  }else{
   rect(c,'#4b3e30',x-11,y-19,9,7);rect(c,'#b5a57f',x-10,y-19,7,5);
  }
  break;
 case 'personalChest':
  rect(c,'#292821',x-17,y-17,34,20);
  rect(c,state.home?'#705338':'#524b3d',x-15,y-15,30,16);
  rect(c,'#a29165',x-15,y-8,30,2);
  for(const side of [-11,9])rect(c,'#595a50',x+side,y-16,3,17);
  rect(c,state.home?'#c7a66b':'#777163',x-3,y-8,6,7);
  rect(c,'#37362c',x-1,y-5,2,3);
  break;
 case 'infirmary':
  if(!state.facilities?.infirmary)break;
  rect(c,'#3b352c',x-29,y-19,58,25);
  rect(c,'#757867',x-28,y-20,56,15);
  for(let i=0;i<5;i++){
   rect(c,i%2?'#8ca280':'#af925a',x-19+i*8,y-19,4,8);
   rect(c,'#bcb697',x-18+i*8,y-22,2,3);
  }
  lamp(c,x+21,y-28);
  break;
 case 'ledger':
  rect(c,'#4b382c',x-17,y-16,34,21);
  rect(c,'#8e6c48',x-19,y-17,38,10);
  rect(c,'#b5a182',x-12,y-19,24,9);
  rect(c,'#5a4333',x-1,y-19,2,8);
  break;
 case 'fuel':case 'stores':
  if(type==='fuel'&&drawTownDetailProp(c,{propType:'woodPile',scale:1.1},x,y))break;
  for(let i=-1;i<=1;i++){
   rect(c,'#3c3329',x+i*13-7,y-16,12,16);rect(c,'#806349',x+i*13-6,y-15,10,11);
   rect(c,'#514739',x+i*13-6,y-11,10,2);
  }break;
 default:c.restore();return false;
 }
 c.restore();return true;
}
