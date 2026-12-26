import assert from 'node:assert/strict';
import {createPlayer} from '../src/player.js';
import {ITEMS} from '../src/data.js';
import {requestBasicAttack,requestHeavyAttack,updateWeaponCombat,updateBasicAttackInput} from '../src/combatMoves.js';
import {shoulderActions} from '../src/shoulderCombat.js';
import {strikeMotion,STRIKE_CONTACT} from '../src/shoulderMotion.js';
import {updateCombat} from '../src/combat.js';
import {sanitizeForSave} from '../src/gameSave.js';

const aim={combatAimX:1,combatAimY:0,shoulderView:true,firstPersonView:true};
const noop=()=>{};
function encounter(type='sword',overrides={},heavy=false){
 const player=createPlayer('Melee check');
 player.equipment.weapon=type==='unarmed'?null:Object.keys(ITEMS).find(id=>ITEMS[id].slot==='weapon'&&ITEMS[id].weaponType===type);
 if(type!=='unarmed')assert(player.equipment.weapon,type);
 Object.assign(player,{x:400,y:400,dirX:1,dirY:0,stamina:500,maxStamina:500,spirit:500,maxSpirit:500});
 const world={mode:'dungeon',width:32,height:32,objects:[],enemies:[],effects:[],drops:[],
  tiles:Array.from({length:32},()=>Array.from({length:32},()=>({passable:true,biome:'grass'})))};
 const input={...aim,...overrides};
 const now=performance.now()/1000;
 assert((heavy?requestHeavyAttack:requestBasicAttack)(player,world,input,noop,now));
 const state=player.combatState,move=state.attackMove;
 return {player,world,input,state,move,now,orbit:{firstPerson:input.firstPersonView}};
}
function enemy(g,x,y=0){
 const e={id:'target'+g.world.enemies.length,x:400+x,y:400+y,hp:1000,maxHp:1000,radius:14,kind:'rat',level:1};
 g.world.enemies.push(e);
 return e;
}
function advance(g,time,rate=120){
 for(let left=time;left>1e-9;){
  const dt=Math.min(1/rate,left);
  left-=dt;g.now+=dt;
  updateWeaponCombat(g.player,g.world,g.input,dt,g.now,noop);
 }
}
for(const type of ['unarmed','dagger','sword','mace','hammer','staff','scythe','spear','bow','spiritFocus','grimoire']){
 for(const heavy of [false,true]){
  const eye=encounter(type,{},heavy),shoulder=encounter(type,{firstPersonView:false},heavy);
  const classic=encounter(type,{firstPersonView:false,shoulderView:false},heavy);
  const m=eye.move,base=shoulder.move;
  assert.equal(eye.player.stamina,shoulder.player.stamina);
  assert.equal(eye.player.spirit,shoulder.player.spirit);
  for(const k of ['duration','activeStart','activeEnd','damageMultiplier','stagger','knockback','projectileRange','projectileSpeed'])assert.equal(m[k],base[k],type+' '+k);
  assert.equal(base.range,classic.move.range);
  assert(!base.firstPersonMelee&&!classic.move.firstPersonMelee);
  if(base.kind==='projectile'){
   assert(!m.firstPersonMelee);
   assert.equal(m.range,base.range);
   continue;
  }
  assert.equal(m.range,Math.round(base.range*1.4),type);
  assert.equal(strikeMotion(m,m.activeStart).swing,STRIKE_CONTACT);
  const distance=m.range+(m.lungeDistance||0)+14;
  const justInside=enemy(eye,distance-.25),justOutside=enemy(eye,distance+1);
  const old=enemy(shoulder,distance-.25);
  advance(eye,.9);advance(shoulder,.9);
  assert(justInside.hp<1000,type+' extended reach');
  assert.equal(justOutside.hp,1000,type+' outer bound');
  assert.equal(old.hp,1000,type+' shoulder range');
 }
}
console.log('PASS light and heavy reach, sharp outer bounds, other views, ranged weapons, timing, damage and costs');

for(const rate of [20,30,60,120]){
 const g=encounter(),target=enemy(g,88);
 advance(g,g.move.activeStart-.001,rate);
 assert.equal(target.hp,1000);
 advance(g,.23,rate);
 const hp=target.hp;
 assert(hp<1000&&g.move.firstPersonMelee.contactAt>=g.move.activeStart);
 assert.equal(g.state.hitEnemyIds.length,1);
 assert(Math.abs(g.player.x-408)<1e-6);
 advance(g,.4,rate);assert.equal(target.hp,hp);
 const retreat=encounter('sword',{moveX:-1});
 advance(retreat,.6,rate);assert.equal(retreat.player.x,400);
}
for(const barrier of ['wall','gate']){
 const g=encounter(),target=enemy(g,83);
 if(barrier==='wall')g.world.tiles[12][13]={biome:'wall',passable:false};
 else g.world.arenaBarriers=[{x:440,y:390,w:1,h:20}];
 advance(g,.65);
 assert.equal(target.hp,1000);assert.equal(g.move.firstPersonMelee.contactAt,undefined);
}
{
 const g=encounter(),front=enemy(g,42,38),back=enemy(g,-15),side=enemy(g,5,60);
 advance(g,.6);assert(front.hp<1000);assert.equal(back.hp,1000);assert.equal(side.hp,1000);
}
{
 const g=encounter('spear',{},true),near=enemy(g,28);
 const friendly=enemy(g,75),dormant=enemy(g,85);
 friendly.friendly=true;dormant.arenaDormant=true;
 advance(g,.6);
 assert(near.hp<1000&&g.player.x<near.x);
 assert.equal(friendly.hp,1000);assert.equal(dormant.hp,1000);
}
console.log('PASS frame-rate independent step, retreat, single contact, glancing hits, flanks, walls and thin gates');

{
 const g=encounter('spear'),target=enemy(g,84);
 // Follow a sidestep under the reticle, then turn away after release.
 for(let i=1;i<=9;i++){
  target.y=400+3.5*i;
  const bearing=Math.atan2(target.y-g.player.y,target.x-g.player.x);
  Object.assign(g.input,{combatAimX:Math.cos(bearing),combatAimY:Math.sin(bearing)});
  advance(g,.011);
 }
 assert(target.hp<1000);
 const dir=g.state.attackDirY;
 assert(dir>.25&&dir<.5);
 Object.assign(g.input,{combatAimX:0,combatAimY:-1});
 advance(g,.07);
 assert.equal(g.state.attackDirY,dir);
}
for(const heavy of [false,true]){
 const g=encounter('sword',{},heavy),range=g.move.range;
 Object.assign(g.input,{combatAimX:0,combatAimY:1});
 advance(g,g.move.activeStart+.001);
 const angle=Math.atan2(g.state.attackDirY,g.state.attackDirX);
 assert(angle>0&&angle<=(heavy ? .301 : .501));
 g.input.firstPersonView=false;
 advance(g,.045);
 assert.equal(g.move.range,range);
 assert(!JSON.stringify(sanitizeForSave(g.player)).includes('firstPersonMelee'));
}
console.log('PASS moving target, turn limits, committed release, camera switch and save isolation');

for(const action of ['guard','dodge','chain']){
 const g=encounter();
 advance(g,.065);
 updateBasicAttackInput(g.player,g.world,{...g.input,attackPressed:true},1/120,g.now,noop);
 assert(g.state.comboQueued);
 const id=g.state.attackId;
 if(action==='dodge'){
  advance(g,.12);
  g.input.dashPressed=true;
  shoulderActions(g,g.now);
  assert(g.orbit.evade&&!g.input.dashPressed&&!g.state.comboQueued);
  Object.assign(g.input,{combatAimX:0,combatAimY:1});
 }
 advance(g,.3-g.state.attackElapsed);
 if(action==='guard')g.input.blockHeld=true;
 shoulderActions(g,g.now);
 updateCombat(g.player,g.world,g.input,.01,g.now+.01,noop);
 if(action==='guard')assert(g.player.actionState.blocking&&!g.state.comboQueued);
 if(action==='dodge')assert(g.player.actionState.dashing&&g.player.actionState.dashDirX<0);
 advance(g,.09);
 assert.equal(g.state.attackId,id+(action==='chain'?1:0));
}
console.log('PASS deliberate combo taps, recovery guard and buffered backstep priority');
