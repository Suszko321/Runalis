import assert from 'node:assert/strict';
import {createOrbit,orbitActive,turnOrbit,steerOrbit,toggleLock,toggleView,cameraFrame,localToWorld,floorHeight} from '../src/orbitCamera.js';

let t=1000;
Object.defineProperty(globalThis,'performance',{value:{now:()=>t},configurable:true});
const room=()=>({mode:'overworld',objects:[],enemies:[],width:48,height:48,
 tiles:Array.from({length:48},()=>Array.from({length:48},()=>({biome:'grass',passable:true})))});
const player={x:672,y:672,hp:100,dirX:0,dirY:-1};
const g={player,world:room(),keys:new Set(),input:{},orbit:createOrbit(),canvas:{width:1280,height:720}};
const tick=(x=0,y=0)=>{t+=1000/60;return steerOrbit(g,null,1/60,x,y);};
const close=(actual,expected)=>assert(Math.abs(actual-expected)<.0001,[actual,expected]);
assert(orbitActive(g));
// Walk the inside of a right angle while rotating the view. Check the full
// near plane including both edges, not just the centre of the boom.
{
 const world=room();world.mode='dungeon';
 for(let j=0;j<48;j++)for(let i=0;i<48;i++){
  if(i>=24||j>=24)world.tiles[j][i]={passable:false,biome:'wall'};
 }
 const orbit=createOrbit(),body={x:622,y:755,hp:100};
 const game={world,player:body,canvas:g.canvas,orbit};
 for(const firstPerson of [false,true])for(const pitch of (firstPerson?[-.86,.09,1.18]:[-.055,.24,.59]))for(let i=0;i<180;i++){
  orbit.firstPerson=firstPerson;orbit.eyePitch=pitch;orbit.yaw=i*.071;orbit.pitch=pitch;t+=1000/60;
  body.x=755-Math.max(0,90-i)*1.5;
  body.y=755-Math.max(0,i-90)*1.5;
  const c=cameraFrame(game);
  assert(c.z<130);
  if(firstPerson){close(c.x,body.x);close(c.y,body.y);close(c.z,46+floorHeight(world,body.x,body.y));}
  for(const sign of [-1,1])for(const vertical of [-1,1]){
   const side=sign*3*640/c.f,forward=3*c.cp+vertical*3*360/c.f*c.sp;
   assert(c.x+side*c.cos+forward*c.sin<768);
   assert(c.y+side*c.sin-forward*c.cos<768);
  }
 }
}
{
 const view=g.orbit,originalPitch=view.pitch;
 toggleView(g,'f7');assert(view.firstPerson&&orbitActive(g));
 const eye=cameraFrame(g);close(eye.x,player.x);close(eye.y,player.y);
 turnOrbit(view,0,-2);assert(cameraFrame(g).sp<-.7);
 turnOrbit(view,0,3);assert(cameraFrame(g).sp>.9);
 close(view.pitch,originalPitch);
 for(let i=0;i<120;i++){
  const move=tick(1,0);close(move.x,1);close(move.y,0);close(view.yaw,0);
 }
 const foe={x:player.x,y:player.y-85,hp:300};
 g.world.enemies=[foe];toggleLock(g);tick();
 const centred=cameraFrame(g).project(foe.x,foe.y,floorHeight(g.world,foe.x,foe.y)+32);
 close(centred.x,640);close(centred.y,360);
 toggleView(g,'f7');assert(!view.firstPerson&&view.lock===foe);
 toggleView(g,'f7');toggleView(g,'f6');assert(view.classic&&!view.firstPerson&&!view.lock);
 toggleView(g,'f7');assert(view.firstPerson&&orbitActive(g));
 toggleView(g,'f7');assert(view.classic&&!orbitActive(g));
 toggleView(g,'f6');assert(!view.firstPerson&&orbitActive(g));
 g.world=room();g.orbit=createOrbit();
}
const start=cameraFrame(g);
assert(start.x>player.x&&start.z>60&&start.y>player.y);
const screen=start.project(player.x,player.y,0);
assert(screen.x<640&&screen.x>460&&screen.y>460&&screen.y<590);
const npc={id:'speaker',x:player.x+35,y:player.y-16,kind:'npc'};
g.world.objects.push(npc);
g.dialogue={active:true,npcObjectId:npc.id,settings:{}};
const yaw=g.orbit.yaw;
for(let i=0;i<25;i++){t+=1000/60;cameraFrame(g);}
const shot=cameraFrame(g),face=shot.project(npc.x,npc.y,47);
assert.equal(shot.speaker,npc);assert(face.scale>screen.scale&&face.x<560&&face.x>310);
assert.equal(g.orbit.yaw,yaw);
toggleView(g,'f7');
const eyeShot=cameraFrame(g);
assert(eyeShot.firstPerson&&eyeShot.speaker===npc);
const closeFace=eyeShot.project(npc.x,npc.y,47);
assert(closeFace.depth>70&&closeFace.x>400&&closeFace.x<590);
toggleView(g,'f7');
g.dialogue.active=false;
for(let i=0;i<25;i++){t+=1000/60;cameraFrame(g);}
const returned=cameraFrame(g);assert(!returned.speaker);
close(returned.x,start.x);close(returned.y,start.y);close(returned.z,start.z);
for(const angle of [0,.33,-.7,Math.PI/2,Math.PI]){
 const aim=localToWorld(angle,0,-1);
 close(aim.x,Math.sin(angle));close(aim.y,-Math.cos(angle));
}
turnOrbit(g.orbit,Math.PI/2,0);
const east=tick(0,-1);
close(east.x,1);close(east.y,0);close(g.input.combatAimX,1);
const before=cameraFrame(g);player.x+=20;tick();
const follow=cameraFrame(g);
assert(follow.x>before.x&&follow.x<before.x+20);
for(let i=0;i<120;i++) {tick();cameraFrame(g);}
close(cameraFrame(g).x,before.x+20);
g.world.tiles[21][19]={biome:'wall',passable:false};
const blocked=cameraFrame(g);
const compressed=g.orbit.range;
assert(compressed<111&&blocked.x>=20*32+7&&blocked.x>follow.x);
g.world.tiles[21][19]={biome:'grass',passable:true};tick();cameraFrame(g);
assert(g.orbit.range>compressed&&g.orbit.range<180);
g.orbit.yaw=0;
for(let i=0;i<110;i++){
 const m=tick(1,0);close(m.x,1);close(m.y,0);
}
assert(g.orbit.yaw>1.45);
const foe={x:player.x+160,y:player.y+10,hp:100};
g.world.enemies=[{...foe,friendly:true},foe];toggleLock(g);assert.equal(g.orbit.lock,foe);
tick();close(g.input.mouseWorldX,foe.x);close(g.input.mouseWorldY,foe.y);
foe.y+=90;
for(let i=0;i<80;i++)tick();
close(g.orbit.yaw,Math.atan2(160,-100));foe.hp=0;tick();assert.equal(g.orbit.lock,null);
foe.hp=100;foe.y=player.y;g.world.tiles[21][23]={biome:'wall',passable:false};
toggleLock(g);assert.equal(g.orbit.lock,null);
g.world=room();player.x=200;player.y=240;cameraFrame(g);close(g.orbit.focus.x,200);
g.orbit.classic=true;assert(!orbitActive(g));g.orbit.classic=false;
player.coop={players:[{active:true}]};assert(!orbitActive(g));
toggleView(g,'f7');assert(!g.orbit.firstPerson&&!orbitActive(g));
console.log('PASS eye height, masonry clearance, sustained strafing, dialogue, lock framing, F6/F7 and co-op exclusion');
console.log('PASS shoulder framing, input rotation, follow damping, wall recovery, bearing, lock-on, obstruction and world transfer');
import {shoulderStride,shoulderActions} from '../src/shoulderCombat.js';
import {createPlayer} from '../src/player.js';
import {ITEMS} from '../src/data.js';
import {requestBasicAttack,updateWeaponCombat} from '../src/combatMoves.js';

g.world=room();
g.orbit=createOrbit();
player.coop=null;player.hp=100;
const attackMove={kind:'arc',comboType:'heavy',duration:.8,activeStart:.2,activeEnd:.37};
player.combatState={attacking:true,attackMove,attackElapsed:.24,comboQueued:true};
g.input={dashPressed:true,moveX:1,moveY:0,blockHeld:true};
shoulderActions(g,10);
assert(!g.input.dashPressed&&!g.input.blockHeld&&!g.orbit.evade);
assert(shoulderStride(player)<.1);
player.combatState.attackElapsed=.48;
Object.assign(g.input,{dashPressed:true,moveX:0,moveY:-1});
shoulderActions(g,10.24);
assert(g.orbit.evade&&!g.input.dashPressed&&!player.combatState.comboQueued);
player.combatState.attackElapsed=.62;
g.input.moveY=0;
shoulderActions(g,10.38);
assert(g.input.dashPressed&&g.input.moveY===-1&&!g.orbit.evade);
assert(shoulderStride(player)>.2);
player.combatState.attacking=false;
Object.assign(g.input,{dashPressed:true,moveX:0,moveY:0,combatAimX:0,combatAimY:-1});
shoulderActions(g,11);
assert.equal(g.input.moveY,1);
const sword=Object.keys(ITEMS).find(id=>ITEMS[id].slot==='weapon'&&ITEMS[id].weaponType==='sword');
for(const [x,y] of [[0,1],[1,0],[-1,0],[0,-1]]){
 const p=createPlayer('Lunge');p.equipment.weapon=sword;
 Object.assign(p,{x:400,y:400,stamina:500,maxStamina:500});
 const world={...room(),effects:[]},input={combatAimX:x,combatAimY:y,shoulderView:true};
 assert(requestBasicAttack(p,world,input,()=>{},3));
 for(let i=0;i<60;i++)updateWeaponCombat(p,world,input,1/60,3+i/60,()=>{});
 close((p.x-400)*y-(p.y-400)*x,0);
 assert((p.x-400)*x+(p.y-400)*y>0);
}
console.log('PASS swing commitment, buffered evade, backstep and cardinal lunges');
