import {WAVERIDER_SUMMONS,GLACIAL_NYMPH_FROST,waveriderSummonName,waveriderSummonSlots,isSplittableReef} from './waveriderSummonData.js';
import {getLivingPartyMembers} from './partySupport.js';
import {hasLineOfSight} from './world.js';
import {vampireOutsideHealing} from './vampireRules.js';
import {registerAbilitySupport,rewardCombatPurpose} from './abilityMasterySystem.js';
import {applySunkenPressure} from './sunkenPressureSystem.js';
import {synchronizeSummonEvolution} from './summonEvolution.js';

const colors={base:'#75e5df',sunken:'#668df2',cryomancer:'#c9f8ff'};
const living=s=>s&&s.alive!==false&&!s.dead&&s.hp>0;
const sight=(w,a,b)=>!w.tiles?.length||hasLineOfSight(w,a.x,a.y,b.x,b.y,{startSkip:1,endSkip:1});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

export function configureWaveriderSummon(s,morph='base',fragment=false){
  const spec=WAVERIDER_SUMMONS[s.kind];
  if(!spec)return;
  s.reefFragment=fragment;
  s.displayName=waveriderSummonName(s.kind,morph)+(fragment?' Fragment':'');
  s.evolutionStage=s.kind;
  s.maxHp=Math.ceil(s.maxHp*spec.hp*(fragment?.62:1));s.hp=s.maxHp;
  s.damage=Math.ceil(s.damage*spec.damage*(fragment?.65:1));
  s.armour=Math.min(45,s.armour+spec.armour*(fragment?.65:1));
  s.speed=spec.speed+(fragment?25:0);s.attackRange=spec.range-(fragment?10:0);
  s.attackRate=spec.rate*(fragment?1.12:1);s.radius=spec.radius*(fragment?.64:1);
}

export function splitDefeatedReefs(player,place,effect){
  const children=[];
  const available=Math.max(0,8-waveriderSummonSlots(player.summons));
  for(const parent of player.summons||[]){
    if(!isSplittableReef(parent)||!(parent.hp<=0))continue;
    parent.reefSplit=true;parent.dead=true;parent.alive=false;
    // A living parent reserves the space of its successor pair. The cap also
    // protects imports and temporary summons created outside the hotbar path.
    if(available-children.length<2)continue;
    for(const side of [-1,1]){
      const maxHp=Math.ceil(parent.maxHp*.62);
      const child={...parent,id:`${parent.id}-fragment-${side}`,reefFragment:true,reefSplit:false,
        displayName:`${waveriderSummonName(parent.kind,parent.summonMorph)} Fragment`,hp:maxHp,maxHp,
        expertiseBaseMaxHp:Math.ceil((parent.expertiseBaseMaxHp||parent.maxHp)*.62),
        damage:Math.ceil(parent.damage*.65),armour:Math.round(parent.armour*.78),radius:14,speed:170,
        attackRange:36,attackRate:1.62,attackCooldown:.48,attackAnimationUntil:0,
        targetEnemyId:null,alive:true,dead:false,dismissed:false,cooldownStarted:false,moving:false,
        buffs:{},visuals:{},floatingTexts:[],lastHitAt:undefined,hitFlash:0};
      Object.assign(child,place(child,{x:parent.x+side*31,y:parent.y+6}));
      synchronizeSummonEvolution(child,player);
      children.push(child);
    }
    effect({kind:'mendingCurrent',x:parent.x,y:parent.y,radius:38,color:colors[parent.summonMorph]||colors.base,ttl:.36});
  }
  if(children.length)player.summons.push(...children);
}

export function supportSeaNymph(s,p,w,now,source,effect,healPower){
  if(s.kind!=='seaNymph'||s.attackCooldown>0)return false;
  const party=getLivingPartyMembers(p);
  const eligible=[...party,...party.flatMap(a=>a.summons||[])].filter(a=>living(a)&&distance(a,s)<=180&&sight(w,s,a))
    .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp);
  const injured=eligible.find(a=>a.hp/a.maxHp<.84);
  const ward=eligible.find(a=>(!a.buffs?.bubbleWard||a.buffs.bubbleWard.until<=now)&&
    (w.enemies||[]).some(e=>living(e)&&!e.friendly&&!e.arenaDormant&&distance(e,a)<=98&&sight(w,a,e)));
  const shouldHeal=injured&&!s.nymphHealCooldown;
  const target=shouldHeal?injured:!s.nymphWardCooldown?ward:null;
  if(!target)return false;
  const color=colors[s.summonMorph]||colors.base;
  if(shouldHeal){
    const heal=Math.min(target.maxHp-target.hp,vampireOutsideHealing(target,Math.min(target.maxHp*.13,Math.max(4,7+target.maxHp*.045*healPower))));
    target.hp+=heal;s.nymphHealCooldown=5.5;
    if(heal>0)rewardCombatPurpose(p,w,source.id,heal*.12,now);
    effect({kind:'mendingCurrent',x:target.x,y:target.y,radius:26,color,ttl:.48});
  }else{
    target.buffs||={};
    const bubble={until:now+3.25,flatAbsorb:Math.min(16,Math.max(3,Math.round(target.maxHp*.027*healPower))),sourceAbilityId:source.id};
    target.buffs.bubbleWard=bubble;
    registerAbilitySupport(bubble,p,source.id);
    target.visuals={...target.visuals,bubbleWardMorph:s.summonMorph,bubbleWardUntil:bubble.until,bubbleWardFlatAbsorb:bubble.flatAbsorb};
    s.nymphWardCooldown=8;
    effect({kind:'bubbleWard',x:target.x,y:target.y,radius:30,color,ttl:.6});
  }
  s.dirX=target.x-s.x;s.dirY=target.y-s.y;
  s.attackAnimationUntil=performance.now()/1000+.34;s.attackCooldown=.85;
  return true;
}

export function onWaveriderSummonHit(s,p,w,e,power,now,controlScale,effect){
  if(!WAVERIDER_SUMMONS[s.kind])return;
  const controlScalar=controlScale(e);
  const golem=s.kind==='reefGolem',color=colors[s.summonMorph]||colors.base;
  if(golem&&living(e)){
    e.targetSummonId=s.id;e.summonThreatUntil=now+2.6;
    e.staggerTimer=Math.max(e.staggerTimer||0,(s.reefFragment?.10:.22)*controlScalar);
  }
  if(s.summonMorph==='sunken')applySunkenPressure(p,w,e,power,'summoning',{
    source:'summon',sourceAbilityId:s.sourceAbilityId,sourceMorph:'sunken',summonKind:s.kind,
    channelTick:true,sunkenCadence:s.attackRate,element:'water'
  },now);
  if(s.summonMorph==='cryomancer')e.slowTimer=Math.max(e.slowTimer||0,(golem?1.9:2.5)*controlScalar);
  if(s.kind==='seaNymph'&&s.summonMorph==='cryomancer'&&!(s.nymphFrostCooldown>0)){
    const frost=GLACIAL_NYMPH_FROST;
    for(const target of w.enemies||[]){
      if(!living(target)||target.remove||target.friendly||target.arenaDormant||target.invulnerable||target.invulnerableUntil>now||target.veyreignTransform!=null)continue;
      if(distance(e,target)>frost.radius||!sight(w,e,target))continue;
      target.slowTimer=Math.max(target.slowTimer||0,frost.slowDuration*controlScale(target));
    }
    s.nymphFrostCooldown=frost.cooldown;
    effect({kind:'subclassAbility',subclassId:'cryomancer',geometry:'burst',abilityId:s.sourceAbilityId,
      x:e.x,y:e.y,radius:frost.radius,ttl:.65});
  }
  effect({kind:golem?'hitSpark':'waveriderSummonBolt',x:golem?e.x:s.x,y:(golem?e.y:s.y)-15,
    targetX:e.x,targetY:e.y-10,radius:20,color,ttl:.28});
}
