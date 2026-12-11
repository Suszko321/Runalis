import {TILE} from './data.js';
import {STEAMHALL_HALL as H} from './steamhallData.js';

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
export function drawSylvester(c,x,y,speaking=false){
 rect(c,'#131619',x-11,y-9,16,10);rect(c,'#16191b',x,y-15,11,12);
 rect(c,'#171a1d',x,y-18,4,6);rect(c,'#171a1d',x+8,y-18,3,7);
 rect(c,'#7d665e',x+1,y-16,2,2);rect(c,'#7d665e',x+8,y-16,2,2);
 rect(c,'#eee6d6',x+2,y-8,8,8);rect(c,'#d9cbb9',x-5,y-1,4,2);
 rect(c,'#c1d69b',x+1,y-11,2,1);rect(c,'#c1d69b',x+8,y-11,2,1);
 rect(c,'#72565a',x+5,y-8,2,speaking?3:1);rect(c,'#121519',x-16,y-12,6,4);
}
export function drawSteamhallGround(c,world,camera,b){
 if(world.mode!=='overworld'||b.startY>97||b.startX>319||b.endX<252)return;
 for(let y=b.startY;y<b.endY;y++)for(let x=b.startX;x<b.endX;x++){
  const s=world.tiles[y]?.[x]?.steamhallSurface;if(!s||s==='meadow'||s==='water'||s==='hull')continue;
  const px=x*TILE-camera.x,py=y*TILE-camera.y,n=(x*37+y*103)%17;
  if(s==='curtain'||s==='foundation'||s==='serviceWall'||s==='serviceGate'&&!world.steamhallView?.service||s==='gate'&&!world.steamhallView?.access){
   stone(c,px,py,32,32,s==='foundation'?'#555448':'#545f53');
   if(s==='gate')for(let i=3;i<32;i+=5)rect(c,'#776857',px+i,py+4,2,24);
  }else if(s==='deck'){
   rect(c,'#594d41',px,py,32,32);
   for(let i=0;i<32;i+=8){
    rect(c,i%16?'#7c6a55':'#695b49',px,py+i,32,7);rect(c,'#9a8569',px,py+i,32,1);
    rect(c,'#3b3229',px+((n+i)%25)+4,py+i+2,1,4);
   }
  }else{
   rect(c,s==='trail'?'#787561':s==='yard'?'#777369':'#797b6b',px,py,32,32);
   if(s!=='trail'){
    for(let j=0;j<32;j+=8){rect(c,'#646a5d',px,py+j,32,1);rect(c,'#67695d',px+(j%3)*7+3,py+j,1,8);}
   }
   rect(c,'#898774',px+n,py+(n*7)%29,3,2);
  }
 }
}
function ship(c,x,y,running,landing,time){
 const w=landing?151:185;
 poly(c,'#222c29',[[x-w/2-8,y-60],[x-55,y-105],[x+5,y-153],[x+58,y-112],[x+w/2+8,y-60],[x+w/2-8,y+51],[x+45,y+83],[x-46,y+83],[x-w/2-8,y+46]]);
 poly(c,'#846f53',[[x-w/2+1,y-60],[x-50,y-101],[x+5,y-139],[x+51,y-104],[x+w/2-2,y-56],[x+w/2-13,y+45],[x+39,y+71],[x-43,y+71],[x-w/2+1,y+39]]);
 poly(c,'#594f40',[[x-w/2+6,y-58],[x-46,y-96],[x+5,y-129],[x+46,y-99],[x+w/2-6,y-55],[x+w/2-17,y+43],[x+33,y+65],[x-39,y+65],[x-w/2+6,y+36]]);
 lamp(c,x+5,y-116,running);
 rect(c,'#383a32',x-46,y+46,66,12);
 rect(c,'#9b7b56',x-41,y+46,57,3);
 for(let i=-76;i<46;i+=8)rect(c,'#817057',x-51,y+i,105,1);
 rect(c,'#393730',x-27,y-64,66,54);rect(c,'#695b45',x-20,y-65,53,44);
 rect(c,'#94916b',x-30,y-69,70,11);rect(c,'#4b6b62',x-17,y-54,46,15);
 for(let i=-17;i<=29;i+=15)rect(c,'#665740',x+i,y-56,3,18);
 rect(c,'#283630',x+44,y-38,17,61);rect(c,'#456558',x+46,y-46,12,56);
 rect(c,'#a07a54',x+43,y-49,18,5);
 if(running){
  for(let i=0;i<5;i++){
   const t=(time*.016+i*9)%40;
   c.globalAlpha=.24*(1-t/43);rect(c,'#b2b3a1',x+50+t*.45,y-58-t,8+t*.29,4+t*.17);c.globalAlpha=1;
  }
 }
 lamp(c,x-51,y-45,running);lamp(c,x+33,y+27,running);
}
export function drawSteamhallObject(c,o,camera,view,world){
 const type=o.steamhallArt;if(!type)return false;
 const x=Math.round(o.x-camera.x),y=Math.round(o.y-camera.y),state=world.steamhallView||{};
 c.save();
 switch(type){
 case 'hall':{
  const l=H.x*TILE-camera.x,t=H.y*TILE-camera.y,w=H.w*TILE,h=H.h*TILE;
  stone(c,l,t,w,h);rect(c,'#262e2a',l+10,t+9,w-20,h-58);
  for(let j=0;j<h-62;j+=11){
   rect(c,j%22?'#45534b':'#526158',l+19,t+j+10,w-38,9);
   for(let i=(j%2)*15;i<w-43;i+=32)rect(c,'#303d36',l+20+i,t+j+11,1,8);
  }
  rect(c,'#71826a',l+16,t+19,w-32,4);
  rect(c,'#92704c',l+w/2-8,t+9,15,h-62);rect(c,'#54715c',l+w/2-4,t+9,8,h-63);
  for(const dx of [45,w-96]){stone(c,l+dx,t+h-120,52,119);rect(c,'#333a30',l+dx+22,t+h-75,9,29);}
  const door=l+11.4*TILE, front=t+h-2;
  poly(c,'#252722',[[door-23,front],[door-23,front-50],[door-15,front-62],[door+16,front-62],[door+23,front-50],[door+23,front]]);
  for(let i=-18;i<=14;i+=8)rect(c,'#4d4437',door+i,front-48,6,48);
  for(const a of [-39,39])lamp(c,door+a,front-28);
  c.beginPath();c.arc(door+87,front-29,19,0,2*Math.PI);c.fillStyle='#292e29';c.fill();
  c.beginPath();c.arc(door+87,front-29,13,0,2*Math.PI);c.fillStyle='#b27d49';c.fill();
  rect(c,'#514b3b',door+85,front-41,3,24);rect(c,'#514b3b',door+75,front-30,24,3);
  break;
 }
 case 'ship':ship(c,x,y,state.repaired,o.landingShip,globalThis.performance?.now()||0);break;
 case 'tower':stone(c,x-26,y-55,52,72);for(let i=-27;i<27;i+=15)stone(c,x+i,y-63,10,13);break;
 case 'pipe':rect(c,'#574d3a',x-10,y,59,6);rect(c,'#677b61',x-11,y-4,60,5);rect(c,'#8f8660',x+31,y-6,5,9);break;
 case 'marker':rect(c,'#4a4030',x-3,y-30,6,36);rect(c,'#5a4b38',x-46,y-30,92,18);word(c,o.name,x,y-21,11);break;
 case 'sign':case 'banner':{
  const name=type==='banner'?state.name:'Steamhall';if(!name)break;
  rect(c,'#292820',x-59,y-28,118,18);rect(c,type==='banner'?state.color||'#a98252':'#5a4735',x-56,y-26,112,14);
  word(c,name.length>22?name.slice(0,21)+'…':name,x,y-18,10);
  if(type==='banner'){
   const symbol={lamp:'◆',book:'▤',anchor:'⚓',cross:'✚'}[state.symbol]||'◆';
   word(c,symbol,x,y-36,14);
  }
  break;
 }
 case 'rope':
  c.strokeStyle='#b09972';c.lineWidth=2;c.beginPath();c.moveTo(x-18,y+8);c.quadraticCurveTo(x+6,y+19,x+31,y-6);c.stroke();break;
 case 'partition':stone(c,x-o.artWidth/2,y-o.artHeight/2,o.artWidth,o.artHeight);break;
 case 'gangway':
  rect(c,'#3b3026',x-45,y-12,89,25);
  for(let i=-42;i<43;i+=7)rect(c,i%2?'#967450':'#7e6046',x+i,y-10,6,21);
  rect(c,'#ba9569',x-44,y-12,89,2);rect(c,'#a68259',x-44,y+10,89,2);
  break;
 case 'vent':
  rect(c,'#3d4f40',x-13,y-9,26,20);rect(c,'#9a7350',x-11,y-13,22,9);rect(c,'#567b65',x-7,y-19,14,9);break;
 case 'bench':
  rect(c,'#3b3026',x-28,y-6,56,9);rect(c,'#8e7759',x-27,y-9,54,5);break;
 case 'rubble':
  for(let i=0;i<7;i++)stone(c,x-45+(i*29)%75,y-24+(i*13)%31,15+i%3*4,9+i%4*3);break;
 case 'planter':{
  const planted=o.id==='steamhall-garden'&&state.facilities?.garden;
  stone(c,x-27,y-16,52,30,'#726956');rect(c,planted?'#4b463b':'#514d40',x-22,y-11,42,20);
  for(let i=0;i<12;i++)rect(c,planted?(i%3?'#748650':'#afaf6d'):(i%3?'#737157':'#87805e'),x-22+(i*19)%39,y-10+(i*11)%18,2,planted?5:3);
  break;
 }
 case 'crane':
  rect(c,'#382f28',x-8,y-55,10,64);rect(c,'#807154',x-11,y-55,48,6);rect(c,'#454b43',x+34,y-49,2,33);
  rect(c,'#75654d',x+31,y-17,6,6);stone(c,x-15,y+7,24,7);break;
 case 'cat':
  drawSylvester(c,x,y);word(c,o.name,x,y-27,12);break;
 case 'beacon':
  stone(c,x-13,y-24,26,32);rect(c,'#735b40',x-7,y-37,14,17);lamp(c,x,y-29,state.repaired);break;
 case 'valve':
  rect(c,'#55735e',x-37,y-14,73,5);rect(c,'#a1794e',x-5,y-16,10,9);
  rect(c,state.pressure?'#b28d5c':'#833f2d',x-9,y-19,18,3);lamp(c,x+18,y-10,!state.pressure);break;
 case 'service':
  stone(c,x-16,y-30,32,34);rect(c,state.service?'#302b25':'#60503c',x-11,y-27,22,26);
  if(!state.service){rect(c,'#232825',x-9,y-16,19,3);rect(c,'#90774b',x+5,y-18,4,5);}break;
 case 'lens':rect(c,'#82593b',x-8,y-9,16,12);rect(c,'#8eb5a0',x-5,y-7,10,7);break;
 case 'hearth':
  stone(c,x-25,y-36,50,44);rect(c,'#282727',x-16,y-20,32,26);lamp(c,x,y-6,state.home);break;
 case 'bunks':
  for(let i=0;i<3;i++){
   const a=x-35+i*23;rect(c,'#372e27',a,y-35,19,38);rect(c,state.home?'#8a796a':'#4a4f43',a+2,y-31,15,30);
   rect(c,state.home?'#bab39b':'#646459',a+3,y-29,13,6);
  }break;
 case 'desk':case 'chart':
  rect(c,'#302820',x-20,y-17,40,21);rect(c,'#705b42',x-21,y-21,42,15);
  rect(c,type==='chart'?'#ac9970':'#8e7c5c',x-14,y-19,25,10);
  if(type==='chart'){rect(c,'#4a7e73',x-11,y-16,18,3);rect(c,'#d5b277',x+2,y-19,3,6);}break;
 case 'fuel':case 'stores':
  for(let i=-1;i<=1;i++){
   rect(c,'#3c3329',x+i*13-7,y-16,12,16);rect(c,'#806349',x+i*13-6,y-15,10,11);
   rect(c,'#514739',x+i*13-6,y-11,10,2);
  }break;
 default:c.restore();return false;
 }
 c.restore();return true;
}
