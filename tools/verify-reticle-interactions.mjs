import assert from 'node:assert/strict';
import {createOrbit,cameraFrame,toggleView} from '../src/orbitCamera.js';
import {setInteractionSight,objectInInteractionRange} from '../src/interactionRange.js';
import {selectInteractionTarget} from '../src/interactionTargets.js';
import {nearestObject} from '../src/gameInteraction.js';

for(const eye of [false,true])for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
 const p={x:480,y:480,hp:100},world={mode:'sideZone',width:40,height:40,objects:[],enemies:[],
  tiles:Array.from({length:40},()=>Array.from({length:40},()=>({biome:'grass',passable:true})))};
 const game={world,player:p,canvas:{width:960,height:540},orbit:{...createOrbit(),yaw,firstPerson:eye}};
 const c=cameraFrame(game),at=(forward,side=0)=>({kind:'npc',r:12,x:p.x+c.sin*forward+c.cos*side,y:p.y-c.cos*forward+c.sin*side});
 const back=at(-24),side=at(25,-32),target=at(79,eye?0:10);
 world.objects=[back,side,target];
 assert.equal(nearestObject(game),back);
 const dot=eye?{x:480,y:270}:c.project(p.x+c.sin*200,p.y-c.cos*200,33);
 setInteractionSight(p,world,c,dot);
 assert.equal(nearestObject(game),target);
 assert.equal(selectInteractionTarget(world,p),target);
 assert(objectInInteractionRange(p,target));
 assert(!objectInInteractionRange(p,at(85)));
 const stairs={...at(81),kind:'dungeonStairs',direction:'up',r:15};
 world.objects=[stairs,back];assert.equal(nearestObject(game),stairs);
 const door={...at(79),kind:'dungeonEntrance',r:18};
 world.objects=[door,back];assert.equal(nearestObject(game),door);
 world.objects=[back,target];
 const mid=at(40,eye?0:5);world.tiles[Math.floor(mid.y/32)][Math.floor(mid.x/32)]={biome:'wall',passable:false};
 assert.equal(nearestObject(game),null);
 toggleView(game,'f6');assert.equal(nearestObject(game),back);
 assert(!objectInInteractionRange(p,target));
}
console.log('PASS perspective aim, prompt/action, door reach, occlusion and F6 restoration');
