import {hasLineOfSight} from './world.js';
import {getLivingPartyMembers,getLivingPartySupportTargets} from './partySupport.js';
import {isBossEnemy} from './enemyControl.js';
import {getSelectedAbilityMorph} from './abilityMorphSystem.js';
import {IRONROOT_SLAM, WILDSHAPE, IRONROOT_GUARD_WINDOW, WILDSHAPE_BUTTERFLY_SPEED, WILDSHAPE_SWINGS, ironrootShape} from './thornbinderFormProfiles.js';
import {FAE_VOLLEY,activeFaeWings,faeWingsEndStamp} from './faeTuning.js';

const forms = new WeakMap();
const REFLECT_LIMIT = 30;
const REFLECT_HIT_LIMIT = 12;

function stateFor(player, world, now=performance.now()/1000) {
  let state = forms.get(player);
  if (!state || state.world !== world) {
    if (state?.wildshape) player.thornbinderFormVisual=null;
    if (state) finishFaeWings(player,now);
    state = {world, flights:[], heals:[], reflections:[], guardAt:-Infinity, empoweredUntil:0};
    forms.set(player, state);
  }
  return state;
}

export function finishFaeWings(player,now){
  const endedAt=faeWingsEndStamp(player,now);
  if(endedAt===null)return;
  (player.cooldowns||={})[WILDSHAPE]=endedAt;
  delete player.buffs.faeWings;
}

export function clearThornbinderForms(player,now=performance.now()/1000) {
  finishFaeWings(player,now);
  const state = forms.get(player);
  if (!state) return;
  forms.delete(player);
  player.thornbinderFormVisual = null;
  if (player.actionState) player.actionState.conjuredThornGuard = false;
}

function activeWildshape(state, now) {
  const form = state?.wildshape;
  return form && now < form.until ? form : null;
}

export function hasWildshape(player, world, now) {
  const state = forms.get(player);
  return state?.world === world && !!(activeWildshape(state, now) || state.wildshape?.pending);
}

export function isPetalWildshapeActive(player, now) {
  return activeWildshape(forms.get(player), now)?.family === 'petalknight';
}

export function wildshapeGuardSlot(player, world, now, slot) {
  const state = forms.get(player);
  return state?.world === world && activeWildshape(state, now)?.family === 'petalknight' &&
    player.loadout?.abilitySlots?.[slot] === WILDSHAPE;
}

export function wantsConjuredThornGuard(player, input, now) {
  if (player.classId !== 'thornbinder' || !(player.hp > 0)) return false;
  const charge = player.abilityCharge;
  if (charge?.active) {
    return charge.abilityId === IRONROOT_SLAM && charge.subclassId === 'petalknight' &&
      now - charge.startedAt < IRONROOT_GUARD_WINDOW;
  }
  const form = activeWildshape(forms.get(player), now);
  if (form?.family !== 'petalknight') return false;
  const formHeld=player.loadout?.abilitySlots?.some((id,index) => id === WILDSHAPE && input?.[`ability${index}Held`]);
  if(!formHeld)form.guardRearmed=true;
  return !!input?.blockHeld || !!(form.guardRearmed&&formHeld);
}

export function openThornGuardWindow(player, world, now) {
  // Ordinary Block can prime a morphed Slam even when Wildshape is inactive.
  if (player.classId === 'thornbinder' && getSelectedAbilityMorph(player, IRONROOT_SLAM) === 'petalknight') {
    stateFor(player, world).guardAt = now;
  }
}

export function ironrootGuardIsReady(player, now) {
  return (forms.get(player)?.empoweredUntil||0)>now;
}

export function onThornGuard(player, attacker, world, now, blockedDamage) {
  const state = forms.get(player);
  attacker=attacker?.combatSource||attacker;
  if (!state || world && state.world !== world || !state.world?.enemies?.includes(attacker) ||
      attacker.dead || !(attacker.hp > 0) || !(blockedDamage > 0)) return;
  if (now >= state.guardAt && now - state.guardAt <= IRONROOT_GUARD_WINDOW) {
    state.guardAt = -Infinity;
    state.empoweredUntil = now + 5;
    state.tellGuard = true;
  }
  const form = activeWildshape(state, now);
  if (form?.family !== 'petalknight') return;
  const amount = Math.min(REFLECT_HIT_LIMIT, form.reflectRemaining, Math.floor(blockedDamage*.35));
  if (amount <= 0) return;
  form.reflectRemaining -= amount;
  state.reflections.push({attacker, amount, ability:form.ability});
}

export function castThornbinderForm(player, world, ability, hooks) {
  const state = stateFor(player, world,hooks.now);
  const family = ability.subclassId || 'base';
  if (ability.id === WILDSHAPE) {
    if (activeWildshape(state, hooks.now) || activeFaeWings(player,hooks.now) || player.combatState?.attacking || !hooks.pay(ability)) return false;
    if(family!=='fae')hooks.cooldown(ability);
    state.wildshape = {ability, family, power:hooks.power, step:0, until:hooks.now+ability.duration,
      nextAt:hooks.now, reflectRemaining:REFLECT_LIMIT, healed:false,
      reach:1+Math.max(0,hooks.bonuses().rosebiteRadiusPct||0)/100};
    player.thornbinderFormVisual = {family,remaining:3,until:state.wildshape.until};
    if(family==='fae')(player.buffs ||= {}).faeWings={startedAt:hooks.now,until:state.wildshape.until};
    hooks.effect({kind:'thornbinderForm',phase:'grow',family,x:player.x,y:player.y,dirX:hooks.aim.x,dirY:hooks.aim.y,ttl:.42});
    return true;
  }
  if (!hooks.pay(ability)) return false;
  hooks.cooldown(ability);
  const level = ability._charge?.level || 0;
  const empowered = family === 'petalknight' && state.empoweredUntil > hooks.now;
  if (empowered) state.empoweredUntil = 0;
  const aim = hooks.aim;
  const shape = ironrootShape(family, ability.range, level, empowered);
  const hit = {ability, family, power:hooks.power*(empowered ? 1.32 : 1), level, empowered};
  if (family === 'fae') {
    launchLane(state, player, aim, shape, hit, new Set(), hooks, 'spear');
  } else {
    const origin = {x:player.x,y:player.y};
    hooks.effect({kind:'thornbinderForm',phase:'slam',family,...origin,...shape,dirX:aim.x,dirY:aim.y,
      edgeRanges:visibleArc(state.world,origin,aim,shape),
      level,empowered,layer:'behind',ttl:.48});
    hitArea(state, origin, aim, shape, hit, hooks);
  }
  return true;
}

export function requestWildshapeAttack(player, world, hooks) {
  const state = forms.get(player);
  const form = state?.world === world && activeWildshape(state, hooks.now);
  if (!form || !(player.hp>0) || form.step >= 3 || hooks.now < form.nextAt || player.combatState?.attacking ||
      player.actionState?.blocking || player.actionState?.dashing || player.actionState?.guardBroken ||
      player.stunTimer>0 || player.staggerTimer>0 || player.activeChannel) return false;
  const swing = WILDSHAPE_SWINGS[form.step];
  const step = ++form.step;
  if(player.thornbinderFormVisual)player.thornbinderFormVisual.remaining=3-step;
  const aim = hooks.aim;
  form.pending = {swing, step, aim, release:hooks.now+swing.windup};
  form.nextAt = hooks.now+swing.recovery;
  player.visualAction = {kind:'cast',abilityId:WILDSHAPE,subclassId:form.ability.subclassId,
    animationFamily:'cast',startedAt:hooks.now,duration:swing.recovery,releasePoint:swing.windup/swing.recovery,
    thornForm:true,thornFamily:form.family,thornStep:step};
  return true;
}

export function updateThornbinderForms(player, world, hooks) {
  const state = forms.get(player);
  if (!state) return;
  if (world !== state.world || player.classId !== 'thornbinder' || !(player.hp>0)) {
    clearThornbinderForms(player,hooks.now);
    return;
  }
  const now = hooks.now;
  if (player.buffs?.faeWings?.until<=now) finishFaeWings(player,now);
  if (state.tellGuard) {
    state.tellGuard = false;
    hooks.effect({kind:'thornbinderForm',phase:'guard',family:'petalknight',x:player.x,y:player.y,
      dirX:player.dirX,dirY:player.dirY,ttl:.38});
  }
  for (const {attacker,amount,ability} of state.reflections.splice(0)) {
    if (!isTarget(attacker,now)) continue;
    // Direct reflected damage is attribution-only and cannot invoke defence.
    hooks.reflect(attacker, amount, ability);
    hooks.effect({kind:'thornbinderForm',phase:'reflect',family:'petalknight',x:player.x,y:player.y,
      endX:attacker.x,endY:attacker.y,dirX:attacker.x-player.x,dirY:attacker.y-player.y,ttl:.36});
  }
  const form = state.wildshape;
  const pending = form?.pending;
  if (pending && now >= pending.release) {
    form.pending = null;
    releaseWildshape(player, state, form, pending, hooks);
    if (pending.step === 3) endWildshape(player,state);
  }
  if (state.wildshape && now>=form.until && !form.pending) endWildshape(player,state);
  state.flights = state.flights.filter(lane => updateLane(state, lane, hooks));
  state.heals = state.heals.filter(heal => updateHealingFlight(player,heal,hooks));
}

function endWildshape(player,state) {
  state.wildshape=null;
  player.thornbinderFormVisual=null;
}

function releaseWildshape(player, state, form, {swing,step,aim}, hooks) {
  const family = form.family;
  const ratio=family==='fae'&&step===3?FAE_VOLLEY.finalRatio:swing.ratio;
  const hit = {ability:form.ability, family, power:form.power*ratio, step, form, level:0};
  if (family === 'fae') {
    const seen = new Set();
    const theta = Math.atan2(aim.y,aim.x);
    for (const offset of [-.17,0,.17]) {
      const direction = {x:Math.cos(theta+offset),y:Math.sin(theta+offset)};
      launchLane(state, player, direction, {range:form.ability.range*form.reach,width:step===3?19:15}, hit, seen, hooks, 'volley');
    }
  } else {
    const shape = {range:form.ability.range*form.reach*swing.reachScale,angle:swing.angle};
    const origin = {x:player.x,y:player.y};
    hooks.effect({kind:'thornbinderForm',phase:'swing',family,step,...origin,...shape,
      edgeRanges:visibleArc(state.world,origin,aim,shape),
      dirX:aim.x,dirY:aim.y,layer:'behind',ttl:.34});
    hitArea(state, origin, aim, shape, hit, hooks);
  }
  hooks.audio?.('cast',form.ability);
}

function isTarget(enemy, now) {
  return enemy && enemy.hp>0 && !enemy.dead && !enemy.friendly && !enemy.remove &&
    !enemy.arenaDormant && !enemy.dormant && !enemy.returningHome && !enemy.invulnerable &&
    !(enemy.invulnerableUntil>now) && enemy.veyreignTransform==null;
}

function visible(world, start, target) {
  return !world.tiles?.length || hasLineOfSight(world,start.x,start.y,target.x,target.y,{startSkip:1});
}

function visibleReach(world, origin, aim, range) {
  const point=distance=>({x:origin.x+aim.x*distance,y:origin.y+aim.y*distance});
  if (visible(world,origin,point(range))) return range;
  let clear=0, blocked=range;
  for (let i=0;i<8;i++) {
    const mid=(clear+blocked)/2;
    if (visible(world,origin,point(mid))) clear=mid;
    else blocked=mid;
  }
  return clear;
}

function visibleArc(world, origin, aim, {range,angle}) {
  const bearing=Math.atan2(aim.y,aim.x);
  return Array.from({length:17},(_,index)=>{
    const theta=bearing+(index/8-1)*angle;
    return visibleReach(world,origin,{x:Math.cos(theta),y:Math.sin(theta)},range);
  });
}

function hitArea(state, origin, aim, shape, hit, hooks) {
  for (const enemy of state.world.enemies || []) {
    if (!isTarget(enemy,hooks.now)) continue;
    const dx = enemy.x-origin.x, dy = enemy.y-origin.y;
    if (Math.hypot(dx,dy)>shape.range ||
        dx*aim.x+dy*aim.y < Math.hypot(dx,dy)*Math.cos(shape.angle) ||
        !visible(state.world,origin,enemy)) continue;
    strike(state, enemy, aim, hit, hooks);
  }
}

function launchLane(state, player, aim, shape, hit, seen, hooks, phase) {
  const origin = {x:player.x,y:player.y};
  const range=visibleReach(state.world,origin,aim,shape.range);
  const speed = phase==='spear' ? 1050 : WILDSHAPE_BUTTERFLY_SPEED;
  const travel = Math.max(.03,range/speed);
  const windup=phase==='spear'?.13:0;
  const visual={kind:'thornbinderForm',phase,family:'fae',...origin,range,width:shape.width,
    dirX:aim.x,dirY:aim.y,level:hit.level,step:hit.step,travel,ttl:travel+.14,layer:'behind'};
  state.flights.push({owner:player,origin,aim,range,width:shape.width,hit,seen,start:hooks.now+windup,tip:0,speed,
    visual:windup?visual:null});
  if(windup){
    hooks.effect({...visual,phase:'laneTell',ttl:windup});
    return;
  }
  hooks.effect({kind:'thornbinderForm',phase,family:'fae',...origin,range,width:shape.width,
    dirX:aim.x,dirY:aim.y,level:hit.level,step:hit.step,travel,ttl:travel+.14,layer:'behind'});
}

function updateLane(state, lane, hooks) {
  const {owner,origin,aim,range,width,hit,seen,start,speed} = lane;
  if(hooks.now<start)return true;
  if(lane.visual){hooks.effect(lane.visual);lane.visual=null;}
  const tip = Math.min(range,Math.max(0,hooks.now-start)*speed);
  for (const enemy of state.world.enemies || []) {
    if (!isTarget(enemy,hooks.now)) continue;
    const targetKey=enemy.id??enemy;
    if (seen.has(targetKey)) continue;
    const dx=enemy.x-origin.x, dy=enemy.y-origin.y, forward=dx*aim.x+dy*aim.y;
    if (forward<lane.tip || forward>tip || Math.abs(dx*aim.y-dy*aim.x)>width || !visible(state.world,origin,enemy)) continue;
    seen.add(targetKey);
    if (!strike(state,enemy,aim,hit,hooks)) continue;
    if(hit.ability.id===IRONROOT_SLAM&&!hit.refunded){
      hit.refunded=true;
      owner.spirit=Math.min(owner.maxSpirit,owner.spirit+3);
    }
    if (hit.step===3 && !hit.form.healed) {
      hit.form.healed=true;
      owner.spirit=Math.min(owner.maxSpirit,owner.spirit+FAE_VOLLEY.spiritReturn);
      sendFaeHealingButterfly(owner,state.world,enemy,hit.ability,hooks,FAE_VOLLEY);
    }
  }
  lane.tip=tip;
  return tip<range;
}

function strike(state, enemy, aim, hit, hooks) {
  const before=enemy.hp;
  const stagger=hit.ability.id===IRONROOT_SLAM && hit.family!=='fae' &&
    (hit.level>0 || hit.empowered) && !isBossEnemy(enemy) && !enemy.eliteModifier &&
    !enemy.elite && !enemy.isElite && !enemy.controlImmune;
  hooks.damage(enemy,hit.power,hit.ability.skill,{sourceAbilityId:hit.ability.id,sourceMorph:hit.family,
    sourceName:hit.ability.name,element:'nature',magic:true,aoe:true,projectile:hit.family==='fae',
    dirX:aim.x,dirY:aim.y,charged:hit.level>0,heavy:hit.step===3||hit.empowered,stagger,
    quiet:true,color:hit.ability.colors?.[1]||'#b9ce88'});
  if (!(enemy.hp<before)) return false;
  if(hit.family==='fae')hooks.faeHit?.(enemy,hit.ability);
  if (stagger && enemy.hp>0) {
    const duration=hit.empowered?.55:hit.level===2?.4:.28;
    enemy.staggerTimer=Math.max(enemy.staggerTimer||0,duration);
  }
  hooks.effect({kind:'thornbinderForm',phase:stagger?'stagger':'impact',family:hit.family,
    x:enemy.x,y:enemy.y,dirX:aim.x,dirY:aim.y,ttl:stagger?.37:.26});
  return true;
}

export function findFaeHealTarget(owner,world,center,range,minimumWound=0){
  const allies=getLivingPartyMembers(owner).filter(actor=>actor.hp<actor.maxHp &&
    (actor.maxHp-actor.hp)/actor.maxHp>=minimumWound &&
    Math.hypot(actor.x-center.x,actor.y-center.y)<=range && visible(world,center,actor));
  allies.sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp ||
    Math.hypot(a.x-center.x,a.y-center.y)-Math.hypot(b.x-center.x,b.y-center.y));
  return allies.find(actor=>actor!==owner)||allies[0];
}

export function sendFaeHealingButterfly(owner, world, origin, ability, hooks, healing) {
  const target=healing.target||findFaeHealTarget(owner,world,healing.center||owner,healing.range||FAE_VOLLEY.healRange);
  if(!target)return false;
  const travel=Math.max(.43,Math.min(.83,Math.hypot(origin.x-target.x,origin.y-target.y)/420));
  const effect={kind:'thornbinderForm',phase:'mend',family:'fae',x:origin.x,y:origin.y-9,
    endX:target.x,endY:target.y-17,travel,ttl:travel+.08,layer:'front',spiritMend:!!healing.companions};
  const state=stateFor(owner,world);
  state.heals.push({target,ability,healing,arrives:hooks.now+travel,effect:hooks.effect(effect)});
  return true;
}

function updateHealingFlight(player,{target,ability,healing,arrives,effect},hooks) {
  effect.endX=target.x;
  effect.endY=target.y-17;
  if (hooks.now<arrives) return true;
  const recipients=healing.companions?getLivingPartySupportTargets(player):getLivingPartyMembers(player);
  if (recipients.includes(target) && hooks.heal(target,ability,healing)>0) {
    hooks.effect({kind:'thornbinderForm',phase:'mendArrival',family:'fae',x:target.x,y:target.y-13,ttl:.42,spiritMend:!!healing.companions});
  }
  return false;
}
