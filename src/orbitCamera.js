import {vitalityPose} from './actorReactions.js';
import {hasCastPath,isPassable} from './world.js';
import {floorHeight,boomCeiling} from './surfaceElevation.js';
export {floorHeight};
import {resolveActorCombatAim,writeCombatAimToInput,applyCombatAimFacing} from './combatAim.js';

const EYE_PITCH=.09;
const bound=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function createOrbit(){
 return {yaw:0,pitch:.239,zoom:180,range:180,classic:false,firstPerson:false,eyePitch:EYE_PITCH,lock:null,world:null};
}
export function orbitActive(game){
 return perspectiveAvailable(game)&&!game.orbit.classic;
}
function perspectiveAvailable(game){
 const view=game.orbit;
 return !!view&&!view.unavailable&&!game.developerModeOptions&&
  !game.caravanCinema&&game.world?.mode!=='pvpArena'&&
  !game.player?.coop?.players?.some(p=>p.active!==false)&&!game.onlineSession?.role;
}
function viable(game,e,range){
 const p=game.player;
 return e&&!e.dead&&!e.remove&&!e.friendly&&!e.arenaDormant&&!e.invulnerable&&!e.dormant&&e.veyreignTransform==null&&e.disposition!=='friendly'&&e.alive!==false&&e.hp>0&&
   Math.hypot(e.x-p.x,e.y-p.y)<range&&hasCastPath(game.world,p.x,p.y,e.x,e.y);
}
export function toggleView(game,key){
 const v=game.orbit,classic=v.classic;
 if(key==='f7'){
  if(!perspectiveAvailable(game))return;
  if(!v.firstPerson)v.returnClassic=v.classic;
  v.firstPerson=!v.firstPerson;
  v.classic=!v.firstPerson&&v.returnClassic;
 }else{
  v.firstPerson=false;
  v.classic=!v.classic;
 }
 if(classic||v.classic){v.lock=null;v.evade=null;}
 v.focus=null;v.heading=null;v.hint=null;v.crowd=undefined;
 game.mouseAimPosition=null;
}
export function toggleLock(game){
 const v=game.orbit,p=game.player;
 if(v.lock){v.lock=null;return;}
 let best=Infinity;
 for(const e of game.world.enemies||[]){
  if(!viable(game,e,760))continue;
  const dx=e.x-p.x,dy=e.y-p.y;
  const angle=Math.abs(wrap(Math.atan2(dx,-dy)-v.yaw));
  if(angle>1.28&&Math.hypot(dx,dy)>96)continue;
  const score=Math.hypot(dx,dy)+angle*230;
  if(score<best){v.lock=e;best=score;}
 }
 if(!v.lock)v.missed=performance.now()+950;
}
export function turnOrbit(v,dx,dy){
 if(!v.lock&&dx){
  v.yaw=wrap(v.yaw+dx);
  v.manual=performance.now()+670;
  v.heading=null;
 }
 if(v.firstPerson){
  if(!v.lock)v.eyePitch=bound(v.eyePitch+dy,-.86,1.18);
 }
 else v.pitch=bound(v.pitch+dy,-.065,.59);
}
export function localToWorld(yaw,x,y){
 return {x:x*Math.cos(yaw)-y*Math.sin(yaw),y:x*Math.sin(yaw)+y*Math.cos(yaw)};
}
function resetWorld(game){
 const v=game.orbit;
 if(v.world===game.world)return;
 v.world=game.world;v.lock=null;v.crowd=undefined;v.range=v.zoom;v.heroLook=null;
 v.heading=null;v.focus=null;v.conversation=null;v.steps=null;v.eyePitch=EYE_PITCH;v.fightPitch=0;v.last=null;
 if(game.world.mode==='act1Opening')v.yaw=Math.PI/2;
 if(game.world.mode==='capital')v.yaw=0;
 if(game.world.mode==='dungeon'){
  // Look out of a narrow entry rather than into its back wall.
  const p=game.player;
  let best=0;
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;let d=12;
   while(d<310&&isPassable(game.world,p.x+Math.sin(a)*d,p.y-Math.cos(a)*d))d+=12;
   if(d>best){best=d;v.yaw=a;}
  }
 }
}

// Capture a travel bearing when movement starts. Recentring the camera
// must not feed back into the movement vector and turn a straight run into
// a circle. Manual orbit and target strafing always remain camera-relative.
export function steerOrbit(game,primary,dt,dx,dy){
 resetWorld(game);
 const v=game.orbit,p=game.player,keys=game.keys;
 if(v.lock&&(!game.world.enemies?.includes(v.lock)||!viable(game,v.lock,860)))v.lock=null;
 const pad=primary?.rightStickActive&&!primary.mobile;
 const turn=pad?primary.rawRightStickX:Number(keys.has('arrowright'))-Number(keys.has('arrowleft'));
 const tilt=pad?primary.rawRightStickY:Number(keys.has('arrowdown'))-Number(keys.has('arrowup'));
 turnOrbit(v,dt*turn*2.48,dt*tilt*.95);
 const target=v.lock,angle=Math.atan2(dx,-dy);
 const moving=!!(dx||dy),now=performance.now();
 let movement=localToWorld(v.yaw,dx,dy);
 const fighting=game.input.attackHeld||game.input.attackPressed||game.input.blockHeld||p.combatState?.attacking||now/1000<p.visualAction?.startedAt+p.visualAction?.duration||
  p.abilityCharge?.active||p.activeChannel||p.actionState?.dashing||p.combatState?.heavyChargeActive;
 const auto=!v.firstPerson&&moving&&!target&&!fighting&&now>=(v.manual||0)&&dy<=.05;
 if(target){
  const desired=Math.atan2(target.x-p.x,p.y-target.y);
  v.yaw=wrap(v.yaw+wrap(desired-v.yaw)*(1-Math.exp(-dt*12)));
  movement=localToWorld(v.yaw,dx,dy);
 }
 if(auto){
  if(v.heading==null||Math.abs(wrap(angle-v.lastAngle))>.09){
   v.heading=wrap(v.yaw+angle);v.lastAngle=angle;v.started=now;
  }
  const speed=Math.hypot(dx,dy);
  movement={x:speed*Math.sin(v.heading),y:-speed*Math.cos(v.heading)};
  // Brief taps remain strafes. Sustained movement brings the view behind the player.
  if(now-v.started>190)v.yaw=wrap(v.yaw+wrap(v.heading-v.yaw)*(1-Math.exp(-dt*3.4)));
 }else v.heading=null;
 const aim=resolveActorCombatAim(p,{mouseAimActive:true,mobile:!!primary?.mobile,
  mouseWorldX:target?.x??p.x+Math.sin(v.yaw)*200,mouseWorldY:target?.y??p.y-Math.cos(v.yaw)*200});
 writeCombatAimToInput(game.input,p,aim,200);
 game.input.pointerSteering=true;
 applyCombatAimFacing(p,aim);
 return movement;
}

// Sweep the entire shoulder offset, including a margin for the near
// plane. A ray through the centre alone misses inside corners.
export function cameraClearance(w,x,y,dx,dy){
 const span=Math.hypot(dx,dy);
 if(!span)return 1;
 function clear(t){
  const u=x+t*dx,v=y+t*dy;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const a=u+i*7,b=v+j*7;
   const tile=w.tiles[Math.floor(b/32)]?.[Math.floor(a/32)];
   if(!tile)return false;
   if(tile.biome==='water'||tile.biome==='deepWater'||tile.rift)continue;
   const masonry=tile.biome==='wall'||tile.biome==='blocked'||
    (tile.passable===false&&!tile.houseId&&!tile.steamhallSurface);
   if(masonry||!isPassable(w,a,b))return false;
  }
  return true;
 }
 const steps=Math.ceil(span/4);
 for(let i=1;i<=steps;i++)if(!clear(i/steps)){
  let lo=(i-1)/steps,hi=i/steps;
  for(let k=0;k<4;k++){
   const mid=(lo+hi)*.5;
   if(clear(mid))lo=mid;else hi=mid;
  }
  return lo;
 }
 return 1;
}

function projectFrame(c,{width,height}){
 const {sin,cos,z,cp,sp,f}=c;
 c.project=(x,y,h=0)=>{
  const a=x-c.x,b=y-c.y,d=a*sin-b*cos,up=h-z,depth=d*cp-up*sp;
  return {x:width/2+(a*cos+b*sin)*f/depth,y:height/2-(d*sp+up*cp)*f/depth,scale:f/depth,depth};
 };
 return c;
}

// Anchor the eye inside the player's collision circle. Only a conversation
// can pull it back, with the same wall sweep used by the shoulder camera.
function eyeFrame(game,shot,blend,npc){
 const {orbit:v,world:w,player:p,canvas}=game;
 const {death,recoil}=vitalityPose(p);
 const fall=death==null?0:bound((death-.09)/.55,0,1);
 const z=floorHeight(w,p.x,p.y)+46-34*fall*fall;
 const target=v.lock;
 let pitch=target?Math.atan2(z-floorHeight(w,target.x,target.y)-32,
  Math.max(1,Math.hypot(target.x-p.x,target.y-p.y))):v.eyePitch;
 pitch+=fall*.14-recoil*.016;
 let yaw=v.yaw,x=p.x,y=p.y;
 if(shot){
  const actor=shot.npc,bearing=shot.bearing;
  const back=Math.max(0,86-Math.hypot(actor.x-p.x,actor.y-p.y))*blend;
  const dx=-Math.sin(bearing)*back,dy=Math.cos(bearing)*back;
  const safe=cameraClearance(w,x,y,dx,dy);
  x+=dx*safe;y+=dy*safe;
  yaw+=wrap(bearing+.23-yaw)*blend;
  pitch+=(.075-pitch)*blend;
 }
 const f=Math.min(canvas.width*.72,canvas.height*.76)*(1+.12*blend);
 return projectFrame({firstPerson:true,x,y,z,yaw,cos:Math.cos(yaw),sin:Math.sin(yaw),
  cp:Math.cos(pitch),sp:Math.sin(pitch),f,cut:0,foreground:0,blend,speaker:npc||null,
  reach:w.mode==='overworld'?1810:1200,court:!!w.dungeonState?.veyreign,
  indoor:['dungeon','interior','adventurersLounge','maraHouse'].includes(w.mode)},canvas);
}

// Damped shoulder boom. Shorten it immediately at a blocking wall and ease
// out afterwards. Interpolate step heights independently of horizontal lag.
export function cameraFrame(game){
 resetWorld(game);
 const v=game.orbit,p=game.player,w=game.world;
 const now=performance.now(),dt=Math.min(.1,(now-(v.last??now))/1000);
 v.last=now;
 const talk=game.dialogue;
 const npc=talk?.active&&!talk.actor?.networkRemote&&talk.npcObjectId&&
  w.objects?.find(o=>o.kind==='npc'&&o.id===talk.npcObjectId&&Math.hypot(o.x-p.x,o.y-p.y)<205);
 if(npc&&v.conversation?.npc!==npc){
  const bearing=Math.atan2(npc.x-p.x,p.y-npc.y);
  v.conversation={npc,t:0,bearing};
 }
 const shot=v.conversation;
 if(shot){
  shot.t=talk?.settings?.reducedMotion?(npc?1:0):bound(shot.t+(npc?1:-1)*dt*3.6,0,1);
  if(!npc&&shot.t===0)v.conversation=null;
 }
 const blend=shot?shot.t*shot.t*(3-2*shot.t):0;
 if(v.firstPerson)return eyeFrame(game,shot,blend,npc);
 const yaw=v.yaw+(shot?wrap(shot.bearing+.43-v.yaw)*blend:0);
 const cos=Math.cos(yaw),sin=Math.sin(yaw),heightAt=floorHeight(w,p.x,p.y);
 if(!v.focus||Math.hypot(v.focus.x-p.x,v.focus.y-p.y)>64){
  v.focus={x:p.x,y:p.y,z:heightAt};v.range=v.zoom;
 }
 const focus=v.focus,follow=1-Math.exp(-dt*(v.lock?21:14));
 focus.x+=(p.x-focus.x)*follow;focus.y+=(p.y-focus.y)*follow;
 focus.z+=(heightAt-focus.z)*(1-Math.exp(-dt*12));
 const width=game.canvas.width,height=game.canvas.height;
 const strike=p.combatState,heavy=strike?.attackMove?.comboType==='heavy';
 const impact=strike?.hitStopTimer>0;
 // Tighten on the wind-up, ease back on a heavy hit. Keep aim independent
 // of camera motion, including when the target moves during hit stop.
 const desired=v.zoom+(v.lock?12:0)+(impact?(heavy?10:5):0);
 const tilt=strike?.heavyChargeActive ? .018 : 0;
 v.lift=(v.lift||0)+(tilt-(v.lift||0))*(1-Math.exp(-dt*9));
 const targetPitch=v.lock?.hp>0 ? .115 : 0;
 v.fightPitch+=(targetPitch-v.fightPitch)*(1-Math.exp(-dt*8));
 // Look over intervening bodies without dropping their sprites or
 // turning the player's aim. Smooth the return as a pack runs past.
 let obstruction=0;
 const consider=o=>{
  if(!o||o.alive===false||o.hp<=0||o.dead||o.remove)return;
  const a=o.x-p.x,b=o.y-p.y,back=b*cos-a*sin;
  if(back<9||back>desired)return;
  const across=Math.abs(a*cos+b*sin-28*back/desired);
  const radius=bound(o.radius||o.r||16,12,47)+22;
  obstruction=Math.max(obstruction,bound((radius-across)*2/radius,0,1)*Math.min(1,(back-9)/13));
 };
 for(const o of w.enemies||[])consider(o);
 for(const o of p.summons||[])consider(o);
 const crowd=v.crowd??obstruction;
 v.crowd=crowd+(obstruction-crowd)*(1-Math.exp(-dt*(obstruction>crowd?13:4)));
 const normal=bound(v.pitch+v.fightPitch+v.lift+v.crowd*.43,-.055,.69)*(1-blend)+.066*blend;
 let f=Math.min(width*.79,height*.97);
 const target=shot?.npc||focus;
 const ax=focus.x+(target.x-focus.x)*blend,ay=focus.y+(target.y-focus.y)*blend;
 // A smoothed focus can lag through a corner or a newly shut door. Start
 // the sweep from the actual body and include that lag in the swept vector.
 const pivotX=p.x+(target.x-p.x)*blend,pivotY=p.y+(target.y-p.y)*blend;
 const length=desired*(1-.12*v.crowd)*(1-blend)+104*blend;
 const side=Math.min(length*.18,v.lock?35:28)*(1-blend)+width*.16*length/f*blend;
 const dx=ax-pivotX-sin*length*Math.cos(normal)+cos*side;
 const dy=ay-pivotY+cos*length*Math.cos(normal)+sin*side;
 const factor=cameraClearance(w,pivotX,pivotY,dx,dy);
 const allowed=desired*factor;
 v.range=Math.min(allowed,v.range+(allowed-v.range)*(1-Math.exp(-dt*7)));
 const ratio=v.range/desired,dist=length*ratio;
 // In very tight spaces look down over the shoulder. Keep the eye below
 // the indoor ceiling and never force a minimum distance through masonry.
 const near=bound((112-dist)/104,0,1),tight=near*near*(3-2*near);
 f*=1-.17*tight;
 const followZ=(focus.z+44)*(1-blend)+(floorHeight(w,target.x,target.y)+32)*blend;
 const indoor=['dungeon','interior','adventurersLounge','maraHouse'].includes(w.mode);
 const ceiling=indoor?(w.dungeonState?.veyreign?201:121):w.mode==='overworld'?
  boomCeiling(pivotX,pivotY,followZ+8,dx*ratio,dy*ratio):Infinity;
 const eyeFloor=floorHeight(w,pivotX+dx*ratio,pivotY+dy*ratio);
 const z=Math.min(ceiling,Math.max(eyeFloor+16,followZ+dist*Math.sin(normal)+tight*64));
 // Keep looking at the same point as the eye ducks beneath an arch.
 const lowered=!indoor&&z<followZ+dist*Math.sin(normal);
 const angle=lowered?Math.atan2(z-followZ,Math.max(1,dist*Math.cos(normal))):normal;
 const pitch=angle+(1.16-angle)*tight;
 const cp=Math.cos(pitch),sp=Math.sin(pitch);
 const c={reach:w.mode==='overworld'?1810:1200,x:pivotX+dx*ratio,y:pivotY+dy*ratio,z,
  court:!!w.dungeonState?.veyreign,speaker:npc||null,blend,yaw,cos,sin,cp,sp,f,cut:dist-4,indoor};
 projectFrame(c,game.canvas);
 c.cut=c.project(ax,ay,heightAt+28).depth-9;
 c.foreground=(ax-c.x)*sin-(ay-c.y)*cos-12;
 return c;
}
