import {vitalityPose} from './actorReactions.js';
import {ITEMS} from './data.js';
import {getGearVisualProfile} from './gearVisualStyle.js';
import {drawEquippedArt} from './equipmentArt.js';
import {sampleEquipmentStance} from './weaponStance.js';
import {strikeMotion} from './shoulderMotion.js';

// Back of the glove and brass-bound cuff. The weapon atlas is registered
// at the grip. Keep the sleeve attached even at the far end of a slash.
const glove=[
 '    ###           ',
 '   #ba+#          ',
 '  #ba:..#####     ',
 '  #a:.##babab#    ',
 ' #a:.#a+a+a+a+#   ',
 ' #+.#a:+:+:+:.#   ',
 ' #:.#++:::::..#   ',
 '  #..:#......#    ',
 '  #+..:+:+:..#    ',
 '   #+::.....##    ',
 '   #...###ggg#    ',
 '   #gggyyy+..#    ',
 '   #yy+..#::..#   ',
 '   #...#bba:..#   ',
 '    ##ba+:++:..#  ',
 '    #a+:.:+:..:#  ',
 '    #+:..:....:#  ',
 '    #:...:.....#  '
];
const leather={'#':'#180f10','.':'#2d1d1b',':':'#4b2e22','+':'#73442a',a:'#995f38',b:'#ca9160',g:'#e3bc6d',y:'#986335'};
function grip(ctx){
 ctx.fillStyle=leather['#'];ctx.fillRect(-1,11,12,36);
 ctx.fillStyle=leather['.'];ctx.fillRect(0,11,10,36);
 ctx.fillStyle=leather[':'];ctx.fillRect(1,11,2,36);
 for(let y=0;y<glove.length;y++)for(let x=0;x<glove[y].length;x++){
  const ink=leather[glove[y][x]];
  if(ink){ctx.fillStyle=ink;ctx.fillRect(x-5,y-5,1,1);}
 }
}

export function drawFirstPersonHands(game,actor){
 const {ctx,player:p,world}=game,{width,height}=ctx.canvas;
 const now=performance.now()/1000,s=p.combatState,a=actor.visualAction;
 const action=a&&a.startedAt<=now&&now<a.startedAt+a.duration;
 const charging=p.abilityCharge?.active,channel=p.activeChannel;
 const {death,recoil}=vitalityPose(p,now);
 if(death>=.72||(!sampleEquipmentStance(p,world,now).ready&&!charging&&!channel))return;
 const ref=p.equipment?.weapon,id=typeof ref==='string'?ref:ref?.id;
 const profile=id&&getGearVisualProfile(id,ITEMS[id]||{},p.classId);
 const type=profile?.weaponType;
 const ranged=['bow','crossbow','spiritFocus','grimoire','eldritch'].includes(type);
 const swing=s?.attacking&&s.attackMove;
 const skill=action&&['melee','ranged'].includes(a.animationFamily);
 const walk=actor.isMoving?Math.sin(actor.walkTime):0;
 let x=.78+.013*walk,y=.94+.017*walk*walk+.006*Math.sin(now*2.8);
 let angle=ranged?-.12:-.36;
 if(swing||skill||s?.heavyChargeActive){
  const move=swing||{duration:a?.duration||.5,activeStart:(a?.duration||.5)*(a?.releasePoint||.36)};
  const m=strikeMotion(move,swing?s.attackElapsed:skill?now-a.startedAt:0,move.comboType==='heavy');
  const heavy=s?.heavyChargeActive||m.heavy;
  const load=s?.heavyChargeActive?Math.min(1,(s.heavyChargeTime||0)/(s.heavyChargeThreshold||.45)):m.load;
  const {hit,follow,sign}=m;
  if(ranged||type==='spear'||move.kind==='thrust'){
   x-=.18*hit+.09*load;y-=.17*hit+.06*load;
   angle+=.2*load-.26*hit;
  }else if(heavy){
   x-=.19*hit+.14*follow;y-=.32*load+.11*hit-.08*follow;
   angle+=.57*load-.86*hit-1.6*follow;
  }else{
   const sweep=sign>0?follow:load;
   x-=.39*sweep+.04*hit;y-=.11*load+.12*hit;
   angle+=.41*load-sign*(1.12*follow+.28*hit);
  }
 }else if(action||charging||channel){
  const lift=charging ? .35+.65*(p.abilityCharge.progress||0) : channel ? .88+.09*Math.sin(now*7) :
   Math.sin(Math.PI*(now-a.startedAt)/a.duration);
  x-=.12*lift;y-=.19*lift;angle-=.24*lift;
 }else if(p.actionState?.blocking){
  x-=.12;y-=.18;angle=-.94;
 }else if(p.actionState?.dashing)y+=.24;
 if(death!=null){
  const drop=Math.min(1,death/.62);
  x+=drop*.12;y+=drop*drop*.58;angle+=drop*1.35;
 }else if(recoil){
  x+=recoil*.055;y-=recoil*.045;angle+=recoil*.24;
 }
 const scale=Math.min(height*.0105,width*.007);
 ctx.save();ctx.imageSmoothingEnabled=false;
 ctx.translate(Math.round(width*x),Math.round(height*y));ctx.scale(scale,scale);
 ctx.save();ctx.rotate(angle);
 if(type==='spiritFocus'||type==='grimoire')ctx.scale(1.65,1.65);
 if(id)drawEquippedArt(ctx,id,profile,0,0,1);
 ctx.restore();
 ctx.rotate(angle*.25);
 grip(ctx);
 ctx.restore();
}
