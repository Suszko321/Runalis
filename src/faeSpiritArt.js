// Generated pixel-art atlases. Animation state is presentation-only.
import {asset} from './spriteArt.js';
import {FAE_SPIRIT_GAIT,FAE_FAIRY_FLAP_SECONDS} from './faeSpiritMotion.js';
const motion=new WeakMap();
const sheets=Object.fromEntries(['golem','fairy','hunter'].map(role=>[role,asset('fae-spirit-'+role)]));
const locomotionSheets=Object.fromEntries(['golem','fairy','hunter'].map(role=>[role,asset(`fae-spirit-${role}-${role==='fairy'?'flap':'walk'}`)]));
const scales={golem:1.45,fairy:1.12,hunter:1.23};
const walkingPoseSeconds={golem:1.44/8,hunter:1.32/8};
const deep='#663675',petal='#dd91be',pale='#ffcfdf',gold='#f3dc93',cream='#fff2c8';
function pixels(c,color,points){c.fillStyle=color;for(let i=0;i<points.length;i+=2)c.fillRect(points[i],points[i+1],1,1);}
function bloom(c,x,y,large=false){
  c.fillStyle=deep;c.fillRect(x-3,y-1,7,3);c.fillRect(x-1,y-3,3,7);
  c.fillStyle=petal;c.fillRect(x-2,y-1,5,3);c.fillRect(x-1,y-2,3,5);
  c.fillStyle=gold;c.fillRect(x,y,2,2);pixels(c,pale,[x-1,y-2,x+2,y-1]);
  if(large)pixels(c,cream,[x-3,y-3,x+4,y-3,x+3,y+3]);
}

function animatedSpiritFrame(s,role,now){
  const previous=motion.get(s);
  const swing=previous&&(s.attackCooldown||0)>previous.cooldown+.09;
  const until=swing?now+.34:previous?.until||0;
  const attacking=s.reviewAnimation==='attack'||now<until||now<(s.attackAnimationUntil||0);
  const walking=s.moving||s.reviewAnimation==='walk';
  const state=attacking?'attack':walking?'walk':'idle';
  const started=previous?.state===state&&!swing?previous.started:now;
  motion.set(s,{cooldown:s.attackCooldown||0,until,state,started});
  const elapsed=Number.isFinite(s.reviewAnimationTime)?s.reviewAnimationTime:now-started;
  if(attacking)return elapsed<.16?4:5;
  if(!walking)return 0;
  return FAE_SPIRIT_GAIT[Math.floor(elapsed/walkingPoseSeconds[role])%FAE_SPIRIT_GAIT.length];
}

export function drawFaeSpirit(ctx,s,presentation,x,y){
  const role=s.faeSpiritRole;
  if(!Object.hasOwn(sheets,role))return false;
  let sheet=sheets[role];
  if(!sheet?.ready)return true;
  const now=performance.now()/1000;
  const simulated=typeof s.reviewAnimation!=='string';
  let pose=simulated?s.faeSpiritPose?.frame??0:role==='fairy'?0:animatedSpiritFrame(s,role,now);
  if(role==='fairy'){
    // Wings continue through idle/travel/casting. Starting movement never
    // restarts the flap and tiny steering corrections cannot mirror the body.
    sheet=locomotionSheets[role];
    pose=simulated?(s.faeSpiritPose?.flap??0):Math.floor(Math.max(0,s.reviewAnimationTime||0)/FAE_FAIRY_FLAP_SECONDS*6)%6;
  }else if(pose>=6){sheet=locomotionSheets[role];pose-=6;}
  if(!sheet?.ready)return true;
  const facing=simulated?(s.faeSpiritPose?.facing??(s.dirX<-.25?-1:1)):(s.dirX<0?-1:1);
  const tier=Math.max(0,Math.min(4,presentation.tier||0));
  const scale=scales[role]*presentation.scale;
  const hover=role==='fairy'&&simulated?Math.round(Math.sin(now*2.2)):0;
  ctx.save();ctx.translate(Math.round(x),Math.round(y+8)+hover);ctx.scale(facing,1);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(sheet.image,pose*128,tier*112,128,112,-Math.round(64*scale),-Math.round(104*scale),Math.round(128*scale),Math.round(112*scale));
  ctx.restore();return true;
}

export function drawFaeSpiritWard(ctx,actor,x,y){
  const ward=actor.buffs?.defense;
  if(!ward?.faeSpiritWard||ward.timer<=0)return;
  const r=actor.faeSpiritRole==='golem'?31:23,t=performance.now()/850;
  ctx.save();ctx.translate(x,y-14);ctx.globalAlpha=Math.min(.7,ward.timer*1.8);
  ctx.strokeStyle=gold;ctx.lineWidth=1;ctx.beginPath();
  for(let i=0;i<12;i++){
    const a=t+i*Math.PI/6;ctx[i?'lineTo':'moveTo'](Math.round(Math.cos(a)*r),Math.round(Math.sin(a)*r*.65));
  }
  ctx.closePath();ctx.stroke();
  for(let i=0;i<3;i++){const a=t+i*Math.PI*2/3;bloom(ctx,Math.round(Math.cos(a)*r),Math.round(Math.sin(a)*r*.65));}
  ctx.restore();
}
