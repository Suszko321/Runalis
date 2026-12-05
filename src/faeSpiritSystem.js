import {getLivingPartySupportTargets} from './partySupport.js';
import {applyCompanionTaunt,getTauntTarget} from './tankTaunt.js';
import {getEnemyTargetId} from './coopEnemyScaling.js';
import {hasLineOfSight} from './world.js';
import {registerAbilitySupport} from './abilityMasterySystem.js';

export const FAE_SPIRIT_ABILITY='thornbinderSummonThornlings';
export const FAE_SPIRIT_ROLES=['golem','fairy','hunter'];
const profiles={
  golem:{name:'Fae Tree Golem',hp:2.9,damage:1.05,speed:168,armour:36,radius:18,reach:43,cadence:1.16},
  fairy:{name:'Fae Forest Fairy',hp:.76,damage:.73,speed:204,armour:4,radius:9,reach:186,cadence:1.3},
  hunter:{name:'Fae Hunter Spirit',hp:1.13,damage:2.04,speed:220,armour:10,radius:13,reach:174,cadence:.81}
};
const tiers=[
  {taunt:96,duration:2.45,ward:.26,heal:.085,melee:1.18},
  {taunt:106,duration:2.65,ward:.29,heal:.095,melee:1.24},
  {taunt:116,duration:2.85,ward:.32,heal:.105,melee:1.31},
  {taunt:126,duration:3.05,ward:.35,heal:.12,melee:1.38},
  {taunt:138,duration:3.25,ward:.38,heal:.135,melee:1.46}
];
const runtime=new WeakMap();
const living=s=>s&&s.hp>0&&s.alive!==false&&!s.dead&&!s.dismissed;
const hostile=e=>living(e)&&!e.remove&&!e.friendly&&!e.dormant&&!e.arenaDormant&&!e.returningHome;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const sight=(w,a,b)=>!w.tiles?.length||hasLineOfSight(w,a.x,a.y,b.x,b.y,{startSkip:1,endSkip:1});
const tier=s=>tiers[s.summonVisualTier]||tiers[0];
function state(s,w){
  let current=runtime.get(s);
  if(current?.world!==w){current={world:w,tauntAt:0,healAt:0,wardAt:0,bolt:null};runtime.set(s,current);}
  return current;
}

export function configureFaeSpirit(s,role){
  const profile=profiles[role],ratio=s.hp/s.maxHp;
  s.faeSpiritRole=role;s.displayName=profile.name;s.radius=profile.radius;s.speed=profile.speed;
  s.armour=profile.armour;s.attackRange=profile.reach;s.attackRate=profile.cadence;
  s.maxHp=Math.max(16,Math.round(s.maxHp*profile.hp));s.hp=Math.min(s.maxHp,s.maxHp*ratio);
  if(s.expertiseBaseMaxHp)s.expertiseBaseMaxHp=Math.round(s.expertiseBaseMaxHp*profile.hp);
  s.damage=Math.max(2,Math.round(s.damage*profile.damage));
}

export function normalizeFaeSpiritPack(owner){
  const pack=owner.summons.filter(s=>living(s)&&s.kind==='thornbeast'&&s.summonMorph==='fae'&&
    (s.sourceAbilityId||s.summonAbilityId||((s.summonPath==='swarm')&&FAE_SPIRIT_ABILITY))===FAE_SPIRIT_ABILITY);
  const roles=new Set();
  for(const spirit of pack.filter(s=>FAE_SPIRIT_ROLES.includes(s.faeSpiritRole))){
    if(roles.has(spirit.faeSpiritRole)){spirit.alive=false;spirit.dismissed=true;}
    roles.add(spirit.faeSpiritRole);
  }
  for(const spirit of pack.filter(s=>!FAE_SPIRIT_ROLES.includes(s.faeSpiritRole))){
    const role=FAE_SPIRIT_ROLES.find(r=>!roles.has(r));
    if(!role){spirit.alive=false;spirit.dismissed=true;continue;}
    configureFaeSpirit(spirit,role);roles.add(role);
  }
}

export function faeSpiritThreat(enemy,owner,world,now){
  if(!hostile(enemy))return false;
  const challenge=getTauntTarget(enemy,world,now);
  if(challenge)return false;
  return [owner,...owner.summons.filter(s=>s?.faeSpiritRole&&s.faeSpiritRole!=='golem'&&living(s))]
    .some(actor=>getEnemyTargetId(actor)===enemy.combatTargetId);
}

export function updateFaeSpirit(s,owner,w,target,now,source,hooks){
  const role=s.faeSpiritRole,stats=tier(s),current=state(s,w);
  if(current.bolt){
    const shot=current.bolt;
    shot.fx.endX=shot.target.x;shot.fx.endY=shot.target.y-10;
    if(now>=shot.arrives){
      current.bolt=null;
      if(hostile(shot.target)&&distance(shot.origin,shot.target)<260&&sight(w,shot.origin,shot.target))hooks.impact(shot.target);
    }
  }
  if(role==='golem'){
    if(!target)return false;
    const underPressure=now>=current.tauntAt-1.6&&w.enemies.some(e=>distance(s,e)<=stats.taunt&&faeSpiritThreat(e,owner,w,now));
    if((now>=current.tauntAt||underPressure)&&distance(s,target)<=stats.taunt+25){
      const caught=applyCompanionTaunt(s,owner,w,{radius:stats.taunt,duration:stats.duration},now,
        e=>hostile(e)&&(e===target||e.combatTargetId||e.isInCombat||e.hasDetectedPlayer));
      current.tauntAt=now+(caught.length?5.1:.5);
      if(caught.length)hooks.effect('faeSpiritTaunt',s,stats.taunt,.55,'behind');
    }
    return false;
  }
  const golem=owner.summons.find(ally=>ally?.faeSpiritRole==='golem'&&living(ally));
  if(role==='hunter'){
    const taunted=target&&getTauntTarget(target,w,now);
    const covered=target&&golem&&distance(golem,s)<=178&&distance(golem,target)<=100&&
      (taunted===golem||!taunted&&target.combatTargetKind==='summon'&&target.combatTargetId===golem.id);
    s.faeSpiritMelee=!!covered;s.attackRange=covered?42:profiles.hunter.reach;
    return false;
  }
  const healReady=now>=current.healAt,wardReady=now>=current.wardAt;
  if(!healReady&&!wardReady)return false;
  const allies=getLivingPartySupportTargets(owner).filter(ally=>distance(ally,owner)<=300);
  const inReach=ally=>distance(s,ally)<=142+18*(s.summonVisualTier||0)&&sight(w,s,ally);
  const wound=ally=>1-ally.hp/ally.maxHp;
  const injured=allies.filter(ally=>wound(ally)>=.12).sort((a,b)=>wound(b)-wound(a));
  const patient=healReady?injured.find(inReach):null;
  const canWard=ally=>ally&&(!ally.buffs?.defense?.timer||ally.buffs.defense.timer<=0)&&
    (wound(ally)>.24||wound(ally)>.06&&now-(ally.lastHitAt??-Infinity)<2);
  const wardTarget=wardReady?((canWard(golem)&&inReach(golem)?golem:null)||injured.find(ally=>canWard(ally)&&inReach(ally))):null;
  if(patient&&(wound(patient)>=.38||!wardTarget)){
    hooks.heal(patient,Math.min(18,patient.maxHp*stats.heal));current.healAt=now+2.55;
    hooks.cast(18,.38);return true;
  }
  if(wardTarget){
    wardTarget.buffs||={};
    wardTarget.buffs.defense={timer:3.2,until:now+3.2,reduction:stats.ward,sourceAbilityId:source.id,faeSpiritWard:true};
    registerAbilitySupport(wardTarget.buffs.defense,owner,source.id);
    current.wardAt=now+6;hooks.cast(20,.4);return true;
  }
  if(healReady&&injured[0]&&!patient){
    hooks.approach(injured[0]);return true;
  }
  return false;
}

export function launchFaeSpiritBolt(s,w,target,now,effect){
  const travel=distance(s,target)/420+.08;
  const origin={x:s.x,y:s.y};
  const fx=effect({kind:'subclassAbility',subclassId:'fae',geometry:'faeSpiritBolt',x:s.x,y:s.y-12,
    endX:target.x,endY:target.y-10,ttl:travel+.06,travel,layer:'front'});
  state(s,w).bolt={origin,target,fx,arrives:now+travel};
}

export function faeSpiritDamage(s,rangedImpact){
  return s.faeSpiritRole==='hunter'?(rangedImpact ? .69 : tier(s).melee):1;
}

export function updateFaeSpiritWard(actor,now){
  const ward=actor.buffs?.defense;
  if(!ward?.faeSpiritWard)return false;
  if(ward.until>now)ward.timer=ward.until-now;
  else delete actor.buffs.defense;
  return true;
}
