import {loadArtImage} from './worldArtLoading.js';
import {motionActor,encounterTravel} from './creatureMotion.js';
import {sampleEnemyAttackPresentation} from './enemyAttackPresentation.js';

const ink='#1c2225',iron='#454d4e',edge='#8b9390',bone='#c7c2a9',brass='#b79a6a';
let motionQuery;
const garrisonMotion=new WeakMap();
export function lastwatchStill(){
 motionQuery??=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 return !!motionQuery?.matches;
}

function pixel(c,color,x,y,w,h){
 c.fillStyle=color;
 c.fillRect(x,y,w,h);
}

function shape(c,color,points){
 c.fillStyle=color;
 c.beginPath();
 points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 c.closePath();
 c.fill();
}

// Shared worn garrison device. The break is part of the hostile Lich's crest.
export function drawLastwatchDevice(c,x,y,color,broken=false){
 pixel(c,color,x-7,y,14,2);
 pixel(c,color,x-7,y-4,3,4);
 pixel(c,color,x+4,y-4,3,4);
 pixel(c,color,x-2,y-6,4,14);
 pixel(c,color,x-5,y+7,10,2);
 if(broken)pixel(c,ink,x+1,y-2,7,2);
}

const uniforms={
 renn:{cloth:'#74603e',light:'#ad8b52',hair:'#43342a',skin:'#c79872'},
 alda:{cloth:'#704036',light:'#aa6550',hair:'#58453c',skin:'#cda07e'},
 mira:{cloth:'#485c69',light:'#7a92a0',hair:'#352e2e',skin:'#af806a'},
 brann:{cloth:'#595447',light:'#8b805e',hair:'#4c382d',skin:'#bf916c'},
 iven:{cloth:'#595447',light:'#8b805e',hair:'#5d482d',skin:'#af806a'},
};

function figureShadow(c,width){
 pixel(c,'#1c242c66',-width,12,width*2,5);
 pixel(c,'#1c242c44',-width+5,17,width*2-10,2);
}

export function lastwatchCrewPalette(o){
 return o.lastwatchCrew?uniforms[o.lastwatchNpc]:null;
}

export function drawLastwatchCrewDetails(c,o,x,y){
 const coat=lastwatchCrewPalette(o);
 if(!coat)return;
 const {light}=coat;
 c.save();
 c.translate(Math.round(x),Math.round(y));
 switch(o.lastwatchNpc){
 case 'alda':
  shape(c,ink,[[-15,-26],[-10,-29],[-4,-26],[-7,-2],[-18,6],[-20,2],[-17,-12]]);
  shape(c,'#683c35',[[-14,-25],[-7,-26],[-8,-4],[-18,3],[-17,-6]]);
  pixel(c,'#9d6151',-15,-23,3,16);pixel(c,'#be9772',-15,-26,7,2);
  pixel(c,brass,1,-23,4,3);pixel(c,'#e1bc81',-6,-35,4,1);
  break;
 case 'renn':
  pixel(c,ink,-10,-44,15,3);pixel(c,'#ac8a5b',-9,-44,13,1);
  pixel(c,brass,12,-9,9,2);pixel(c,brass,18,-7,2,6);
  pixel(c,brass,14,-2,6,2);pixel(c,'#d6ac66',-12,-12,3,3);
  break;
 case 'mira':
  pixel(c,'#cabf9d',-8,-22,3,12);
  pixel(c,ink,7,-13,11,9);pixel(c,'#9e8963',8,-12,9,7);
  pixel(c,'#d0b989',9,-12,7,2);pixel(c,'#6a5946',10,-9,5,2);
  break;
 default:
  pixel(c,light,-12,-25,6,2);pixel(c,light,8,-25,5,2);
 }
 c.restore();
}

function crest(c,x,y,color,broken){
 pixel(c,ink,x-12,y-4,25,10);
 pixel(c,color,x-11,y-3,4,6);
 pixel(c,color,x-5,y-8,4,12);
 pixel(c,color,x+1,y-10,4,14);
 pixel(c,color,x+7,y-(broken?1:6),4,5);
 pixel(c,brass,x-10,y+3,22,2);
}

let garrison;
function drawGarrisonSprite(c,o,x,y,row){
 if(typeof Image==='undefined')return false;
 garrison??=loadArtImage(new URL('../assets/art/sprites/lastwatch-dead.png',import.meta.url).href);
 if(!garrison.ready)return false;
 const pose=sampleEnemyAttackPresentation(o),travel=encounterTravel(o);
 const step=lastwatchStill()?0:travel.step;
 const frame=pose?.phase==='anticipation'||o.lastwatchCasting?2:pose?.phase==='execution'?3:
  pose?.phase==='recovery'?1:[0,1,1,0,0,1,1,0][step];
 // The artist's feet, staff and scabbard have different insets in each
 // column. Anchor the weight-bearing leg to the same world position.
 const baseline=[[293,293,293,288],[608,607,607,601],[921,921,922,920],[1248,1241,1241,1241]][row][frame];
 const center=[[143,451,766,1053],[152,458,767,1052],[142,460,768,1063],[155,467,775,1073]][row][frame];
 const top=[0,309,618,931][row],left=[0,310,610,918][frame],right=[310,610,918,1254][frame];
 const scale=[.215,.213,.268,.30][row];
 const facing=(pose?.dirX??o.dirX)<-.2?-1:1;
 const stride=[0,2,3,1,0,2,3,1][step];
 const lift=row===3&&!lastwatchStill()?4+Math.round(Math.sin(performance.now()/430)*2):stride;
 c.save();c.translate(x,y);figureShadow(c,row>1?24:17);c.scale(facing,1);c.imageSmoothingEnabled=false;
 c.drawImage(garrison.image,left,top,right-left,baseline-top+4,Math.round((left-center)*scale),16-lift-Math.round((baseline-top)*scale),Math.round((right-left)*scale),Math.round((baseline-top+4)*scale));
 c.restore();return true;
}

export function drawSepulchralFigure(c,o,x,y){
 if(drawGarrisonSprite(c,o,x,y,3))return;
 const travel=encounterTravel(o);
 const pose=sampleEnemyAttackPresentation(o);
 const raising=o.lastwatchCasting==='raising'||pose?.kind==='lastwatch-raising';
 const casting=!!o.lastwatchCasting||pose?.phase==='anticipation';
 const released=pose?.phase==='execution';
 const facing=(pose?.dirX??o.dirX)<-.2?-1:1;
 const lean=o.lastwatchInterrupted?5:pose?.phase==='recovery'?3:0;
 const lift=lastwatchStill()?0:casting?Math.floor((pose?.progress||0)*4)*2:0;
 c.save();
 c.translate(x,y);
 figureShadow(c,24);
 c.scale(facing,1);
 if(!lastwatchStill()&&travel.moving)c.translate(2,[0,-2,-4,-3,-2,-1,0,1][travel.step]);
 shape(c,ink,[[-11,-57],[-28,-46],[-33,-20],[-29,-1],[-35,11],[-14,9],[-8,16],[0,11],[13,15],[31,10],[25,-6],[30,-26],[21,-47],[11,-57]]);
 shape(c,'#52494c',[[-16,-47],[-27,-34],[-22,-9],[-29,8],[-13,4],[-8,-13],[-8,-38]]);
 shape(c,'#77636a',[[10,-48],[22,-42],[27,-24],[20,-7],[26,8],[15,10],[8,-5]]);
 pixel(c,'#947c7a',19,-40,3,13);pixel(c,'#947c7a',16,-26,2,17);
 pixel(c,'#332e33',-22,-30,3,21);pixel(c,'#80716a',-21,-36,2,6);
 pixel(c,'#332e33',22,-17,3,12);
 shape(c,'#baaf95',[[-7,-42],[9,-43],[13,-21],[6,-4],[12,10],[5,9],[0,5],[-6,9],[-11,4]]);
 pixel(c,'#756c59',-3,-32,10,3);pixel(c,'#756c59',-6,-25,15,2);
 pixel(c,'#82766c',-4,-13,5,14);
 pixel(c,'#d0c3a2',-7,-39,3,22);pixel(c,'#a79579',5,-19,2,16);
 pixel(c,'#6d5d54',-5,4,7,2);pixel(c,'#6d5d54',5,6,6,2);
 shape(c,iron,[[-29,-39],[-19,-47],[-11,-44],[-9,-35],[-25,-31]]);
 shape(c,iron,[[12,-44],[21,-46],[28,-39],[25,-33],[12,-34]]);
 pixel(c,brass,-26,-40,13,2);pixel(c,brass,13,-41,11,2);
 drawLastwatchDevice(c,1,-33,'#514942',true);
 c.save();c.translate(lean,0);
 crest(c,0,-67,'#817875',true);
 shape(c,ink,[[-12,-64],[11,-64],[13,-55],[9,-48],[6,-44],[-6,-44],[-11,-51]]);
 shape(c,bone,[[-9,-62],[8,-62],[10,-55],[6,-51],[5,-47],[-5,-47],[-6,-51],[-9,-53]]);
 pixel(c,'#434049',-7,-57,6,4);pixel(c,'#434049',3,-57,5,4);
 pixel(c,'#c6eff0',-5,-57,3,1);pixel(c,'#c6eff0',4,-57,3,1);
 pixel(c,'#5b5751',-2,-51,4,2);pixel(c,'#807768',-5,-48,10,1);
 c.restore();
 const staffX=released?33:26,staffTop=-61-lift;
 pixel(c,ink,staffX,staffTop,5,70+lift);
 pixel(c,'#807469',staffX+1,staffTop+10,2,54+lift);
 shape(c,brass,[[staffX-5,staffTop+10],[staffX-5,staffTop-3],[staffX-2,staffTop-7],[staffX+6,staffTop-7],[staffX+10,staffTop-1],[staffX+10,staffTop+10]]);
 pixel(c,'#25363d',staffX-3,staffTop-3,11,10);
 pixel(c,o.lastwatchInterrupted?'#596160':casting||released?'#ceefe6':'#70939b',staffX,staffTop-1,5,7);
 if(raising||casting||released){
  const reach=released?17:raising?9:4;
  shape(c,bone,[[-25,-26],[-28-reach,-32-lift],[-27-reach,-36-lift],[-20,-32],[-18,-26]]);
 }
 c.restore();
}

export function drawGarrisonDead(c,o,x,y,{friendly=false,castellan=false}={}){
 const hooded=o.lastwatchLane==='stairs'||/ossuary|flanking|patrol|-[13579]$/.test(o.id||'');
 if(drawGarrisonSprite(c,o,x,y,castellan||o.id==='lastwatch-undead-keeper'?2:hooded?1:0))return;
 const pose=friendly?null:sampleEnemyAttackPresentation(o);
 const prep=pose?.phase==='anticipation',hit=pose?.phase==='execution',recover=pose?.phase==='recovery';
 const facing=(pose?.dirX??o.dirX)<-.2?-1:1;
 const lean=hit?4:recover?2:0;
 const now=performance.now(),source=motionActor(o),previous=garrisonMotion.get(source);
 const moved=previous&&Math.hypot(o.x-previous.x,o.y-previous.y)>.08;
 const movingUntil=moved?now+125:previous?.movingUntil||0;
 garrisonMotion.set(source,{x:o.x,y:o.y,movingUntil});
 const step=!lastwatchStill()&&movingUntil>now?(Math.floor(now/135)%2?3:-2):0;
 const w=castellan?6:0;
 c.save();c.translate(x,y);
 figureShadow(c,19+w);
 c.scale(facing,1);
 pixel(c,ink,-12-w+step,-10,11+w,26);pixel(c,ink,2-step,-10,11+w,26);
 pixel(c,iron,-10-w+step,-8,7+w,19);pixel(c,iron,4-step,-8,7+w,19);
 pixel(c,edge,-10-w+step,4,6,2);pixel(c,edge,4-step,3,7,2);
 c.translate(lean,0);
 shape(c,ink,[[-19-w,-34],[-13,-39],[13,-39],[20+w,-32],[17+w,-18],[13,-7],[-15,-8],[-22-w,-19]]);
 shape(c,iron,[[-17-w,-32],[-12,-36],[12,-35],[18+w,-31],[13,-13],[-13,-13]]);
 pixel(c,edge,-17-w,-31,12+w,3);pixel(c,edge,8,-31,11+w,3);
 pixel(c,'#586364',-13-w,-27,6+w,9);pixel(c,'#586364',10,-27,5+w,7);
 pixel(c,'#282d2f',-18,-23,4,7);pixel(c,'#a28e71',-14,-19,3,2);
 pixel(c,'#292f32',-7,-31,15,16);pixel(c,bone,-5,-29,9,2);pixel(c,bone,-5,-25,9,2);
 pixel(c,bone,-2,-29,3,10);
 const tabard=friendly?'#527172':castellan?'#65514b':'#474c45';
 shape(c,tabard,[[-12,-18],[friendly?12:5,-17],[11,-10],[14,5],[5,2],[-1,6],[-12,1]]);
 if(castellan||friendly)drawLastwatchDevice(c,-3,-15,friendly?'#b3c6aa':brass,false);
 const head=-47-(castellan?6:0);
 pixel(c,ink,-10,head-8,20,22);pixel(c,iron,-9,head-7,18,8);
 pixel(c,bone,-7,head,14,9);pixel(c,bone,-4,head+9,8,3);
 pixel(c,ink,-6,head+2,4,3);pixel(c,ink,2,head+2,4,3);
 pixel(c,'#9b937e',-6,head+7,12,2);pixel(c,'#675f52',0,head+5,2,3);
 if(!friendly){pixel(c,'#b1d9d6',-5,head+2,2,1);pixel(c,'#b1d9d6',3,head+2,2,1);}
 if(castellan)crest(c,0,head-10,'#686e69',false);
 if(castellan){
  shape(c,ink,[[-29,-28],[-14,-30],[-11,-14],[-20,-4],[-30,-11]]);
  shape(c,'#605753',[[-27,-26],[-16,-27],[-14,-15],[-20,-8],[-27,-13]]);
  pixel(c,brass,-26,-25,8,2);pixel(c,'#8e7f6e',-26,-23,2,10);
  pixel(c,'#382e2b',-21,-15,5,2);
  const hx=hit?24:18,hy=prep?-43:hit?-17:recover?-11:-18;
  pixel(c,bone,hx-3,hy,7,5);
  shape(c,ink,hit?[[hx,hy-5],[hx+7,hy-5],[hx+30,hy-2],[hx+34,hy+3],[hx+6,hy+4]]:[[hx-3,hy+4],[hx+2,hy-2],[hx-1,hy-25],[hx+5,hy-32],[hx+8,hy-4],[hx+6,hy+4]]);
  if(hit)pixel(c,edge,hx+7,hy-3,23,2);
  else pixel(c,edge,hx+3,hy-23,2,18);
 }else if(!friendly){
  // The lesser risen reach with both hands. Their castellan has a blade.
  const reach=prep?9:hit?30:recover?21:14,hand=prep?-36:hit?-21:recover?-11:-15;
  shape(c,ink,[[9,-27],[16,-23],[reach+5,hand+4],[reach-3,hand+4]]);
  pixel(c,iron,10,-28,7,9);pixel(c,bone,reach-2,hand,6,4);
  for(let i=0;i<3;i++)pixel(c,bone,reach+3,hand+i*2,hit?7-i:3,1);
 }else if(friendly){
  pixel(c,'#756855',22,-46,3,58);pixel(c,edge,20,-55,7,11);
  pixel(c,brass,19,-38,9,2);
 }
 if(o.eliteHealing){pixel(c,'#cdd8ab',-21,-44,3,7);pixel(c,'#a8b48c',20,-44,3,5);}
 c.restore();
}
