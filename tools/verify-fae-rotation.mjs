import {createPlayer, chooseClass, migratePlayer, addItem} from '../src/player.js';
import {equipGearEntry} from '../src/equipmentProgressionSystem.js';
import {assignAbilityToSlot, unlockActiveAbility} from '../src/abilityLoadoutSystem.js';
import {selectAbilityMorph} from '../src/abilityMorphSystem.js';
import {getAbilityMastery} from '../src/abilityMasterySystem.js';
import {attack, updateCombat, updateSummons, useAbility} from '../src/combat.js';
import {recoverPassiveSpirit} from '../src/resourceBalance.js';
import {moveActorWithCollision} from '../src/world.js';
import {getEnemyTargetId} from '../src/coopEnemyScaling.js';

const slots = ['thornbinderThornLash','thornbinderBriarHook','thornbinderRosebiteBurst',
  'thornbinderThornstorm','thornbinderSummonThornlings'];
const dt = 1/60, initialTime = 100, limit = 45;
let tick = initialTime;
Object.defineProperty(performance,'now',{configurable:true,value:()=>tick*1000});
const round = n=>+n.toFixed(2);
function target(id,hp,x,y,extra={}) {
  return {id,name:id,kind:'rat',hp,maxHp:hp,x,y,originY:y,radius:14,r:14,...extra};
}
for (const encounter of ['mixed pack','boss']) {
  tick=initialTime;
  let random=9211;
  Math.random=()=>((random=(Math.imul(1664525,random)+1013904223)>>>0)/4294967296);
  const p=createPlayer('Rotation fixture'); chooseClass(p,'thornbinder');
  for (const skill of Object.values(p.skillState.skills)) skill.level=20;
  migratePlayer(p);
  if(p.equipment.weapon!=='rootStaff'){
    addItem(p,'rootStaff',1);
    if(!equipGearEntry(p,p.inventory.findIndex(entry=>entry.id==='rootStaff')))throw Error('Could not equip Root Staff');
  }
  const startingWeapon=p.equipment.weapon;
  Object.assign(p,{id:'rotation-fae',x:320,y:360,dirX:1,dirY:0,maxSpirit:37,spirit:37,spiritAwakened:true});
  for(const [index,id] of slots.entries()){
    unlockActiveAbility(p,id,{autoAssignEmpty:false});
    getAbilityMastery(p,id,true).level=20;
    assignAbilityToSlot(p,index,id);
    if(!selectAbilityMorph(p,id,'fae',tick).ok) throw Error('Could not select Fae '+id);
  }
  const enemies = encounter==='boss' ? [target('Boss',1000,525,359,{isBoss:true,radius:23})] :
    [target('Runner',175,470,339),target('Guard',240,515,365),target('Caster',215,565,393)];
  for(const enemy of enemies)Object.assign(enemy,{combatTargetKind:'player',combatTargetId:getEnemyTargetId(p)});
  const w={mode:'dungeon',width:40,height:25,tiles:Array.from({length:25},()=>Array.from({length:40},()=>({passable:true}))),
    objects:[],enemies,effects:[],drops:[]};
  updateCombat(p,w,{},0,tick,()=>{});
  p.spirit=37;
  let spent=0, summonDamage=0, downtime=0, castAt=0, channelUntil=0, remainingSwings=0, swingAt=0;
  let spirit=p.spirit;
  Object.defineProperty(p,'spirit',{enumerable:true,get:()=>spirit,set:value=>{
    if(value<spirit)spent+=spirit-value;
    spirit=value;
  }});
  const counts=[0,0,0,0,0];
  const totalHp=()=>enemies.reduce((sum,e)=>sum+Math.max(0,e.hp),0);
  const initialHp=totalHp();
  for(let frame=0;frame<=limit/dt;frame++){
    const elapsed=frame*dt; tick=initialTime+elapsed;
    const living=enemies.filter(e=>e.hp>0);
    if(!living.length) break;
    const e=living.at(-1);
    for(const foe of living) foe.y=foe.originY+Math.sin(elapsed*1.9)*20;
    if(elapsed>.4)moveActorWithCollision(p,w,0,Math.cos(elapsed*1.8)*.75);
    const d=Math.hypot(e.x-p.x,e.y-p.y);
    const aim={hasAim:true,combatAimX:(e.x-p.x)/d,combatAimY:(e.y-p.y)/d};
    recoverPassiveSpirit(p,dt);
    if(frame===0&&useAbility(4,p,w,()=>{},tick,aim)) counts[4]++;
    if(remainingSwings&&elapsed>=swingAt&&p.thornbinderFormVisual){
      attack(p,w,()=>{},tick,aim);
      remainingSwings--;swingAt=elapsed+.48;
    }
    if(!p.activeChannel&&elapsed>=castAt&&!remainingSwings){
      let cast=false;
      for(const index of [2,1,0,3]){
        if(index===0&&p.spirit<8)continue;
        if(!useAbility(index,p,w,()=>{},tick,aim))continue;
        counts[index]++;cast=true;
        if(index===2){remainingSwings=3;swingAt=elapsed+.12;}
        if(index===0)channelUntil=elapsed+1.5;
        castAt=elapsed+.38;
        break;
      }
      if(!cast&&p.spirit<8)downtime+=dt;
    }
    updateCombat(p,w,{...aim,ability0Held:elapsed<channelUntil,ability0Released:elapsed>=channelUntil},dt,tick,()=>{});
    const preSummons=totalHp();
    updateSummons(dt,p,w,()=>{},tick);
    summonDamage+=preSummons-totalHp();
    w.effects=w.effects.filter(f=>(f.age=(f.age||0)+dt)<f.ttl);
  }
  console.log(JSON.stringify({encounter,startingWeapon,warding:p.skillState.skills.warding.level,
    cleared:totalHp()===0,elapsed:round(tick-initialTime),spiritSpent:round(spent),forcedDowntime:round(downtime),
    damage:round(initialHp-totalHp()),summonDamage:round(summonDamage),castCounts:counts}));
}
