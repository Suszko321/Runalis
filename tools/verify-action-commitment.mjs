import assert from 'node:assert/strict';
import {tempoFixture} from './benchmark-combat-tempo.mjs';
import {updateAbilityInput,updateCombat,useAbility} from '../src/combat.js';
import {requestBasicAttack,requestHeavyAttack,updateBasicAttackInput,updateWeaponCombat} from '../src/combatMoves.js';
import {shoulderActor} from '../src/shoulderAnimation.js';

const aim={combatAimX:1,combatAimY:0,hasAim:true,shoulderView:true};
const tick=1/60;
const quiet=()=>{};
for(const id of ['gravecallerDeathEcho','hydromancerWaterTorrent','wayfarerRay']){
 const {p,w,now}=tempoFixture(id);
 const input={...aim,attackPressed:true,attackHeld:true,ability0Pressed:true,ability0Held:true};
 const t=now();
 assert(updateAbilityInput(p,w,input,tick,t,quiet),id);
 updateCombat(p,w,input,tick,t,quiet);
 assert(!p.combatState.attacking&&!p.combatState.heavyChargeActive,id);
 assert(!requestBasicAttack(p,w,aim,quiet,t+.005),id);
 assert(!requestHeavyAttack(p,w,aim,quiet,t+.01),id);
 if(id==='hydromancerWaterTorrent'){
  assert(p.abilityCharge.active);
  assert(updateAbilityInput(p,w,{...aim,ability0Released:true},tick,t+.1,quiet));
  assert(!requestBasicAttack(p,w,aim,quiet,t+.11));
 }
 if(id==='wayfarerRay')assert(p.activeChannel);
 const other=tempoFixture(id);
 assert(requestBasicAttack(other.p,other.w,aim,quiet,t));
 const stamina=other.p.stamina,spirit=other.p.spirit;
 assert(!useAbility(0,other.p,other.w,quiet,t+.01,aim));
 assert(!updateAbilityInput(other.p,other.w,{...aim,ability0Pressed:true,ability0Held:true},tick,t+.02,quiet));
 assert(!other.p.abilityCharge?.active&&!other.p.activeChannel);
 assert.equal(other.p.stamina,stamina);assert.equal(other.p.spirit,spirit);
 for(let i=1;i<80;i++)updateWeaponCombat(other.p,other.w,aim,tick,t+i*tick,quiet);
 assert(useAbility(0,other.p,other.w,quiet,t+2,aim),id);
}
const {p,w,now}=tempoFixture('gravecallerDeathEcho');
updateBasicAttackInput(p,w,{...aim,attackPressed:true,attackHeld:true},tick,now(),quiet);
assert(p.combatState.heavyChargeActive);
assert(useAbility(0,p,w,quiet,now(),aim));
assert(!p.combatState.heavyChargeActive);
assert(requestBasicAttack(p,w,aim,quiet,now()+3));
const g={player:p,orbit:{lock:w.enemies[0]},input:{...aim,moveX:-1,moveY:0}};
p.combatState.attacking=false;p.visualAction=null;
const c={sin:1,cos:0};
assert(!shoulderActor(g,c).isMoving);
p.x-=5;
const retreat=shoulderActor(g,c);
assert(retreat.walkTime<0&&retreat.isMoving&&retreat.dirX===1);
console.log('PASS spell and swing exclusion, charge cancellation, channel and release recovery, independent actors, locked footwork');
