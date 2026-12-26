import {bindingsFor} from './controlBindings.js';
import {setInteractionSight} from './interactionRange.js';
import {vitalityPose} from './actorReactions.js';
import {hasCastPath,isPassable,isCameraPassable} from './world.js';
import {floorHeight,boomCeiling} from './surfaceElevation.js';
import {horizonReach} from './continentalHorizon.js';
export {floorHeight};
import {resolveActorCombatAim,writeCombatAimToInput,applyCombatAimFacing} from './combatAim.js';

const EYE_PITCH=.058;
// A horizontal minimum for portrait play, vertical minimum for landscape.
// Preserve the original conversation lens and ease into it with the shot.
function lens({width,height},eye,blend){
 const travel=Math.max(width*.31,Math.min(width*(eye?.59:.63),height*(eye?.67:.78)));
 const close=eye?Math.min(width*.72,height*.76)*1.12:Math.min(width*.79,height*.97);
 return travel+(close-travel)*blend;
}
function viewReach(w){
 return w.continentRuntime?.terrain?.sample?horizonReach:w.mode==='overworld'?1810:1200;
}
const bound=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function createOrbit(){
 const mode=preferredPerspective();
 return {yaw:0,pitch:.17,zoom:180,range:180,classic:mode==='Topdown',firstPerson:mode==='First Person',eyePitch:EYE_PITCH,lock:null,world:null};
}
export function orbitActive(game){
 return perspectiveAvailable(game)&&!game.orbit.classic;
}
export function perspectiveAvailable(game){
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
export const perspectives=['Topdown','Third Person','First Person'];
const preferenceKey='runalis.perspective';
export function preferredPerspective(){
 try{
  const mode=globalThis.localStorage?.getItem(preferenceKey);
  if(perspectives.includes(mode))return mode;
 }catch{/* Storage is optional. */}
 return 'Third Person';
}
export function perspectiveName(game){
 const v=game?.orbit;
 return !v?preferredPerspective():v.classic?'Topdown':v.firstPerson?'First Person':'Third Person';
}
export function setPerspective(game,mode){
 if(!perspectives.includes(mode))return false;
 const v=game?.orbit;
 if(v){
  const classic=v.classic;
  if(mode==='First Person'&&!v.firstPerson)v.returnClassic=classic;
  v.classic=mode==='Topdown';
  v.firstPerson=mode==='First Person';
  if(classic||v.classic){v.lock=null;v.evade=null;}
  setInteractionSight(game.player);
  v.focus=null;v.heading=null;
  game.mouseAimPosition=null;
  if(v.classic&&game.canvas&&globalThis.document?.pointerLockElement===game.canvas)document.exitPointerLock();
 }
 try{globalThis.localStorage.setItem(preferenceKey,mode);return true;}catch{return false;}
}
export function cyclePerspective(game){
 if(!perspectiveAvailable(game))return;
 setPerspective(game,perspectives[(perspectives.indexOf(perspectiveName(game))+1)%perspectives.length]);
}
export function toggleView(game,key){
 const v=game.orbit;
 if(key==='f7'){
  if(!perspectiveAvailable(game))return;
  setPerspective(game,!v.firstPerson?'First Person':v.returnClassic?'Topdown':'Third Person');
 }else setPerspective(game,v.classic?'Third Person':'Topdown');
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
 else v.pitch=bound(v.pitch+dy,-.23,.72);
}
export function localToWorld(yaw,x,y){
 return {x:x*Math.cos(yaw)-y*Math.sin(yaw),y:x*Math.sin(yaw)+y*Math.cos(yaw)};
}
function resetWorld(game){
 const v=game.orbit;
 if(v.world===game.world)return;
 v.world=game.world;v.lock=null;v.range=v.zoom;v.heroLook=null;
 v.heading=null;v.focus=null;v.conversation=null;v.steps=null;v.eyePitch=EYE_PITCH;v.last=null;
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
 const {keyboard}=bindingsFor(p);
 const turn=pad?primary.rawRightStickX:Number(keys.has(keyboard.lookRight))-Number(keys.has(keyboard.lookLeft));
 const tilt=pad?primary.rawRightStickY:Number(keys.has(keyboard.lookDown))-Number(keys.has(keyboard.lookUp));
 turnOrbit(v,dt*turn*2.48,dt*tilt*.95);
 const target=v.lock,angle=Math.atan2(dx,-dy);
 const moving=!!(dx||dy),now=performance.now();
 let movement=localToWorld(v.yaw,dx,dy);
 const fighting=game.input.attackHeld||game.input.attackPressed||game.input.blockHeld||p.combatState?.attacking||now/1000<p.visualAction?.startedAt+p.visualAction?.duration||
  p.abilityCharge?.active||p.activeChannel||p.actionState?.dashing||p.combatState?.heavyChargeActive;
 const auto=!v.firstPerson&&moving&&!target&&!fighting&&now>=(v.manual||0)&&dy<=.05;
 if(target){
  const desired=Math.atan2(target.x-p.x,p.y-target.y);
  const change=wrap(desired-v.yaw)*(1-Math.exp(-dt*12));
  // A close target can swap sides in a single step. Only limit the
  // follow rotation. Combat still aims at the actual target this frame.
  v.yaw=wrap(v.yaw+(v.firstPerson?change:bound(change,-dt*4.6,dt*4.6)));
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
   if(!isCameraPassable(w,u+i*7,v+j*7))return false;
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
 const f=lens(canvas,true,blend);
 return projectFrame({firstPerson:true,x,y,z,yaw,cos:Math.cos(yaw),sin:Math.sin(yaw),
  cp:Math.cos(pitch),sp:Math.sin(pitch),f,cut:0,foreground:0,blend,speaker:npc||null,
  reach:viewReach(w),court:!!w.dungeonState?.veyreign,
  indoor:['dungeon','interior','adventurersLounge','maraHouse'].includes(w.mode)},canvas);
}

// Exact response of two cascaded low-pass filters over a frame. The
// intermediate value makes a brief change of direction start gently.
// Both stages stay on the safe side of a newly encountered obstruction.
function followAxis(state,key,lead,target,rate,dt,limit=Infinity){
 const t=rate*dt,decay=Math.exp(-t);
 const before=state[lead];
 state[lead]=Math.min(limit,target+(before-target)*decay);
 state[key]=Math.min(limit,target+(state[key]-target+(before-target)*t)*decay);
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
  v.focus={x:p.x,y:p.y,z:heightAt,leadX:p.x,leadY:p.y,leadZ:heightAt,
   yaw,zoom:v.zoom,leadZoom:v.zoom,arm:1,leadArm:1,side:28,opening:0};
  v.range=v.zoom;
 }
 const focus=v.focus,follow=v.lock?30:23;
 followAxis(focus,'x','leadX',p.x,follow,dt);
 followAxis(focus,'y','leadY',p.y,follow,dt);
 followAxis(focus,'z','leadZ',heightAt,10.5,dt);
 const width=game.canvas.width;
 // Hold the player's chosen shot through impacts, charge-ups, lock changes
 // and passing characters. Only solid scenery can push in the camera.
 const normal=bound(v.pitch,-.23,.72)*(1-blend)+.066*blend;
 const f=lens(game.canvas,false,blend);
 const target=shot?.npc||focus;
 const ax=focus.x+(target.x-focus.x)*blend,ay=focus.y+(target.y-focus.y)*blend;
 // A smoothed focus can lag through a corner or a newly shut door. Start
 // the sweep from the actual body and include that lag in the swept vector.
 const pivotX=p.x+(target.x-p.x)*blend,pivotY=p.y+(target.y-p.y)*blend;
 // Wheel zoom and collision recovery have separate clocks. Smooth the
 // requested radius before computing the height, shoulder and wall sweep.
 followAxis(focus,'zoom','leadZoom',v.zoom,18,dt);
 const span=focus.zoom;
 const length=span*(1-blend)+104*blend;
 const shoulder=Math.min(length*.18,28);
 const lateral=(ax-pivotX)*cos+(ay-pivotY)*sin;
 // Sliding alongside a wall should tuck the shoulder, not pull the whole
 // camera forward. Include horizontal follow lag in the side clearance.
 let side=shoulder;
 if(!blend&&lateral+shoulder>0){
  const reach=lateral+shoulder+4;
  const clear=cameraClearance(w,pivotX,pivotY,cos*reach,sin*reach);
  const room=bound(reach*clear-4-lateral,0,shoulder);
  focus.side=Math.min(room,room+(focus.side-room)*Math.exp(-dt*6));
  side=focus.side;
 }
 side=side*(1-blend)+width*.16*length/f*blend;
 const dx=ax-pivotX-sin*length*Math.cos(normal)+cos*side;
 const dy=ay-pivotY+cos*length*Math.cos(normal)+sin*side;
 const allowed=cameraClearance(w,pivotX,pivotY,dx,dy);
 let goal=allowed;
 // Look ahead across a corner while strafing or rotating. This second
 // sweep is advisory only. The sweep from the actual body is a hard cap.
 const speed=follow*((focus.leadX-focus.x)*cos+(focus.leadY-focus.y)*sin);
 const turn=dt>0?wrap(yaw-focus.yaw)/dt:0;
 focus.yaw=yaw;
 if(!blend&&dt>0&&side>=shoulder-1){
  const lead=bound(.265*speed,-48,48),swing=bound(-.13*turn*length,-42,42);
  if(Math.abs(lead+swing)>3){
   const x=pivotX+lead*cos,y=pivotY+lead*sin;
   if(cameraClearance(w,pivotX,pivotY,x-pivotX,y-pivotY)===1){
    const upcoming=cameraClearance(w,x,y,dx+cos*swing,dy+sin*swing);
    goal=Math.min(goal,upcoming);
   }
  }
 }
 // Start the return slowly. A door jamb or a gap between pillars should
 // not repeatedly pull the eye back to full distance.
 focus.opening=goal>focus.arm?Math.min(.2,focus.opening+dt):0;
 const rate=goal<focus.arm?17:2.6+6.4*bound((focus.opening-.085)/.115,0,1);
 followAxis(focus,'arm','leadArm',goal,rate,dt,allowed);
 const ratio=focus.arm,dist=length*ratio;
 v.range=span*ratio;
 const near=bound((112-dist)/96,0,1),tight=near*near*(3-2*near);
 // Keep the road ahead of the hero visible below the horizon. Return to
 // the usual head pivot as the arm tucks under a doorway or against a wall.
 const pivotHeight=44+(w.mode==='overworld'?16*(1-tight):0);
 const followZ=(focus.z+pivotHeight)*(1-blend)+(floorHeight(w,target.x,target.y)+32)*blend;
 const indoor=['dungeon','interior','adventurersLounge','maraHouse'].includes(w.mode);
 const ceiling=indoor?(w.dungeonState?.veyreign?201:121):w.mode==='overworld'?
  boomCeiling(pivotX,pivotY,followZ+8,dx*ratio,dy*ratio):Infinity;
 const eyeFloor=floorHeight(w,pivotX+dx*ratio,pivotY+dy*ratio);
 // Keep a fixed lens. In the last few steps before a wall, raise the
 // eye just enough to fit the hero and nearby opponents in the shot.
 const lift=length*Math.sin(normal);
 const rise=Math.max(0,62-lift)*tight;
 const wanted=followZ+lift+rise;
 // Ease away from an arch or high bank without adding lag to mouse look.
 // Clamp to the actual surface first whenever clearance becomes smaller.
 const floor=eyeFloor+16,decay=Math.exp(-dt*7);
 focus.floor=Math.max(floor,floor+((focus.floor??floor)-floor)*decay);
 const roof=Math.min(ceiling,followZ+180);
 focus.roof=Math.min(roof,roof+((focus.roof??roof)-roof)*decay);
 const z=Math.min(ceiling,Math.max(floor,Math.min(focus.roof,Math.max(focus.floor,wanted))));
 const aim=Math.min(1.12,Math.atan2(z-followZ-Math.min(rise,16*tight),Math.max(1,dist*Math.cos(normal))));
 // On a backslope the floor can lift the eye above its orbit. Let the
 // player look up independently without pushing the eye into the ground.
 const freeLook=bound(-normal/.18,0,1)*(1-tight);
 const pitch=aim+(Math.min(aim,normal)-aim)*freeLook;
 const cp=Math.cos(pitch),sp=Math.sin(pitch);
 const c={reach:viewReach(w),x:pivotX+dx*ratio,y:pivotY+dy*ratio,z,
  court:!!w.dungeonState?.veyreign,speaker:npc||null,blend,yaw,cos,sin,cp,sp,f,cut:dist-4,indoor};
 projectFrame(c,game.canvas);
 c.cut=c.project(ax,ay,heightAt+28).depth-9;
 c.foreground=(ax-c.x)*sin-(ay-c.y)*cos-12;
 return c;
}
