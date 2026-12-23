import assert from 'node:assert/strict';
import {createPlayer,chooseClass,migratePlayer} from '../src/player.js';
import {unlockActiveAbility} from '../src/abilityLoadoutSystem.js';
import {useAbility,updateCombat} from '../src/combat.js';
import {isPassable,hasLineOfSight,hasCastPath} from '../src/world.js';
import {floorHeight,flightLevel} from '../src/surfaceElevation.js';
import {prepareContacts,fixtureAt} from '../src/worldContacts.js';
import {createOrbit,toggleLock,steerOrbit} from '../src/orbitCamera.js';

function scene(biome='water',classId='gravecaller'){
 const tiles=Array.from({length:26},()=>Array.from({length:28},(_,i)=>
  i>=10&&i<=12?{biome,passable:false}:{biome:'grass',passable:true}));
 const e={id:'target',kind:'basicBeast',x:14.5*32,y:352,r:12,hp:20000,maxHp:20000,xp:0};
 const w={mode:'overworld',width:28,height:26,tiles,objects:[],enemies:[e],effects:[],drops:[],projectiles:[]};
 const p=createPlayer('Banks');chooseClass(p,classId);p.skillState.combat.level=33;
 for(const s of Object.values(p.skillState.skills))s.level=33;
 migratePlayer(p);
 Object.assign(p,{x:8.5*32,y:352,dirX:1,dirY:0,hp:300,maxHp:400,spiritAwakened:true,spirit:5000,maxSpirit:5000,stamina:5000,maxStamina:5000});
 const g={world:w,player:p,keys:new Set(),input:{ability0Held:true},orbit:createOrbit(),canvas:{width:1024,height:600}};
 g.orbit.yaw=Math.PI/2;
 steerOrbit(g,null,1/60,0,0);
 toggleLock(g);steerOrbit(g,null,1/60,0,0);
 return {p,w,e,g};
}
for(const biome of ['water','deepWater','wall','cliff']){
 const {w,p,e,g}=scene(biome);
 const path=()=>hasCastPath(w,p.x,p.y,e.x,e.y);
 const wet=['water','deepWater'].includes(biome);
 assert.equal(isPassable(w,352,p.y),false);
 assert.equal(hasLineOfSight(w,p.x,p.y,e.x,e.y),false);
 assert.equal(path(),wet,biome);
 assert.equal(g.orbit.lock,wet?e:null,biome);
 if(wet){
  assert(floorHeight(w,352,p.y)<floorHeight(w,p.x,p.y)-8);
  assert(flightLevel(w,352,p.y)>floorHeight(w,352,p.y));
  for(let x=p.x+1;x<=e.x;x++){
   assert(Math.abs(flightLevel(w,x,p.y)-flightLevel(w,x-1,p.y))<1,'Discontinuous cast at '+x);
  }
  w.encounterBarriers=[{x:361,y:p.y-80,w:1,h:160}];
  assert.equal(path(),false,'thin barricade over river');
 }
}
for(const propType of ['crate','bench','barricade','wagon']){
 const {g,w,p,e}=scene('water');
 const x=p.x+24,y=p.y;
 w.objects=[{kind:'townProp',propType,x,y}];
 prepareContacts(g);
 assert(fixtureAt(w,x,y),propType+' is still solid for walking');
 assert.equal(hasCastPath(w,p.x,p.y,e.x,e.y),['crate','bench'].includes(propType),propType);
}
for(const [id,classId] of [['graveSpark'],['gravecallerMurmuringHost'],['hydromancerWaterTorrent','hydromancer'],['thornbinderThornLash','thornbinder']]){
 for(const biome of ['water','wall']){
  const {w,p,e,g}=scene(biome,classId),now=performance.now()/1000;
  unlockActiveAbility(p,id,{autoAssignEmpty:false});
  p.loadout.abilitySlots=[id,null,null,null,null];
  updateCombat(p,w,{},0,now,()=>{});
  const logs=[];
  assert(useAbility(0,p,w,s=>logs.push(s),now,g.input),logs.join());
  for(let i=1;i<=90;i++)updateCombat(p,w,g.input,1/60,now+i/60,()=>{});
  assert.equal(e.hp<e.maxHp,biome==='water',id+' '+biome+' '+e.hp);
 }
}
console.log('PASS cross-bank lock, bolt, channel and cone damage, low and tall cover, solid walls, raised terrain and thin barriers');
