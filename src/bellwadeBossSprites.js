import {asset} from './spriteArt.js';
import {drawHumanActor} from './humanRenderer.js';
import {BELLWADE_LYSA_LOOK,BELLWADE_TALLY} from './bellwadeQuestData.js';
import {bellwadeReducedMotion} from './bellwadeBossEffects.js';

const bloomAtlas='bellwade-drowned-bloom',ritualAtlas='bellwade-ritual-kit';
const clamp=n=>Math.max(0,Math.min(1,n));
const bloomFrame=Object.freeze({idle:0,breathe:1,drag:2,plant:3,coil:4,brace:5,reach:6,slack:7,lowerHand:8,releasedRoots:9});

export function sampleBloomFrame(actor,now,still=bellwadeReducedMotion()){
 const attack=actor.bellwadeAttack;
 if(attack?.key==='names'){
  if(attack.elapsed<attack.tell*.36&&actor.bellwadeMoving&&!still){
   return Math.floor(actor.bellwadeStride/12)%2?bloomFrame.plant:bloomFrame.drag;
  }
  return bloomFrame.reach;
 }
 if(attack?.released){
  return attack.elapsed-attack.tell<.23?bloomFrame.brace:bloomFrame.coil;
 }
 if(attack)return attack.elapsed>=attack.tell*.28?bloomFrame.coil:bloomFrame.idle;
 if(actor.hitFlash>0)return bloomFrame.coil;
 if(still)return bloomFrame.idle;
 if(actor.bellwadeMoving)return Math.floor(actor.bellwadeStride/12)%2?bloomFrame.plant:bloomFrame.drag;
 return Math.floor(now*4)%5===2?bloomFrame.breathe:bloomFrame.idle;
}

function paintBloom(c,x,y,frame,flip=false){
 const a=asset(bloomAtlas);
 if(!a?.ready)return false;
 c.save();c.translate(Math.round(x),Math.round(y));
 c.imageSmoothingEnabled=false;
 c.fillStyle='rgba(11,18,17,.48)';
 c.beginPath();c.ellipse(0,10,38,8,0,0,Math.PI*2);c.fill();
 if(flip)c.scale(-1,1);
 const col=frame<8?frame%4:4,row=frame<8?Math.floor(frame/4):frame-8;
 c.drawImage(a.image,col*112,row*100,112,100,-56,-83,112,100);
 c.restore();return true;
}

export function drawBloomActor(c,actor,x,y,tallyX=BELLWADE_TALLY.x,now=performance.now()/1000){
 const atNames=actor.bellwadeAttack?.key==='names';
 // Tavin's asymmetrical stance uses oblique views. The reaching hand stays
 // readable from the front as he turns toward the tally on the north wall.
 const flip=atNames?tallyX<actor.x-5:actor.dirX<-.18;
 return paintBloom(c,x,y,sampleBloomFrame(actor,now),flip);
}

export function drawBloomEnding(c,fx,camera){
 const t=clamp(fx.age/fx.duration);
 const mercy=fx.outcome==='mercy';
 const frame=mercy?(t<.16?bloomFrame.reach:t<.46?bloomFrame.lowerHand:bloomFrame.releasedRoots)
  :(t<.18?bloomFrame.coil:t<.32?bloomFrame.drag:bloomFrame.slack);
 c.save();c.globalAlpha*=1-clamp((t-.68)/.32);
 paintBloom(c,fx.x-camera.x,fx.y-camera.y,frame,fx.dirX<-.18);
 c.restore();
}

function drawKitPart(c,index,x,y,flip=false){
 const kit=asset(ritualAtlas);
 if(!kit?.ready)return false;
 c.save();c.translate(Math.round(x),Math.round(y));
 c.imageSmoothingEnabled=false;
 if(flip)c.scale(-1,1);
 c.drawImage(kit.image,index*24,0,24,24,-12,-12,24,24);
 c.restore();return true;
}

export function drawVesselSeal(c,x,y,charge){
 c.save();c.globalAlpha*=.83+charge*.17;
 const drawn=drawKitPart(c,2,x,y);
 c.restore();return drawn;
}

export function drawLysaActor(c,enemy,camera,now=performance.now()/1000){
 const attack=enemy.bellwadeAttack;
 const source=attack?.key==='vessel'&&attack.shapes.find(s=>s.type==='circle');
 const casting=attack&&!attack.vesselInterrupted;
 const gesture=casting?{
  animationFamily:'cast',kind:'cast',startedAt:now-attack.elapsed,
  duration:attack.tell+attack.recover,releasePoint:attack.tell/(attack.tell+attack.recover)
 }:null;
 const actor={
  ...BELLWADE_LYSA_LOOK,x:enemy.x,y:enemy.y,
  dirX:source?source.x-enemy.x:enemy.dirX,dirY:source?source.y-enemy.y:enemy.dirY,
  isMoving:!!enemy.bellwadeMoving,walkTime:(enemy.bellwadeStride||0)*.16,
  equipment:{weapon:null},visualAction:gesture
 };
 drawHumanActor(c,actor,camera,{animationTime:now,drawWristAdornment:(ctx,[x,y],facing)=>{
  const left=facing==='left';
  drawKitPart(ctx,0,x,y-3,left);
  if(casting&&facing!=='up'){
   drawKitPart(ctx,1,x+(left?-4:4),y+4,left);
   if(!attack.released&&attack.elapsed>=attack.tell*.28){
    ctx.fillStyle='#e3b980';ctx.fillRect(Math.round(x)-1,Math.round(y)-3,3,2);
   }
  }
 }});
}
