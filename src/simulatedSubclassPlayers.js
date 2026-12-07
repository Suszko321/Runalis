import {adventurerNerve} from './adventurerMind.js';
import {getWeaponTypeFromPlayer} from './combatMoves.js';
import {canAdventurerFight} from './livingAdventurers.js';
import {createPlayer,chooseClass,migratePlayer} from './player.js';
import {ABILITIES,getAbilityById} from './data.js';
import {getClassDefinition,getLevelingSkills} from './classData.js';
import {getAbilityMastery} from './abilityMasterySystem.js';
import {ensureSimulatedSubclass} from './subclassSystem.js';
import {resolveSubclassAbility} from './subclassVariants.js';
import {getClassSubclasses} from './subclassSystem.js';
import {updateAbilityInput,updateCombat,getPlayerMovementMultiplier,canUseAbility} from './combat.js';
import {setSimulatedCombatActors} from './coopEnemyScaling.js';
import {setSubclassSupportParty,clearSubclassCombatState} from './subclassCombat.js';
import {hasLineOfSight,moveActorWithCollision} from './world.js';

const brains=new WeakMap();
const trackedActors=new WeakMap();
export function initializeSimulatedSubclassPlayer(npc){
  if(!npc?.simulatedPlayer&&!npc?.isSimulatedPlayer)return null;
  if(brains.has(npc))return npc;
  const saved={...npc},p=createPlayer(npc.name||'Traveling adventurer');
  chooseClass(p,npc.classId,undefined,{startingSubclass:npc.startingSubclass});Object.assign(npc,p,saved);
  const sub=ensureSimulatedSubclass(npc);if(!sub)return null;
  npc.spiritAwakened=true;
  const ids=npc.startingSubclass ? recruitSkillIds(npc) : mixedSkillIds(npc,sub.classId);
  npc.knownAbilities=ids;npc.unlockedAbilities=[...ids];npc.loadout.abilitySlots=[...ids];
  while(npc.loadout.abilitySlots.length<4)npc.loadout.abilitySlots.push(null);
  npc.loadout.abilitySlots.push('block');
  npc.skillTree.respecVersion=1;migratePlayer(npc);
  npc.hp=npc.maxHp;npc.stamina=npc.maxStamina;npc.spirit=npc.maxSpirit;
  if(saved.continentalHydrated){
    for(const field of ['hp','maxHp','stamina','maxStamina','spirit','maxSpirit'])if(Number.isFinite(saved[field]))npc[field]=saved[field];
    delete npc.continentalHydrated;
  }
  brains.set(npc,{nextDecision:0,nextWeapon:0,skillReadyAt:new Map(),releaseAt:0,slot:-1,nextSkill:0,origin:{x:npc.x,y:npc.y}});
  return npc;
}

function recruitSkillIds(npc){
  // Give the recruit a signature attack and the same early techniques a
  // player learns. The starting subclass resolves every eligible skill.
  const ids=[...new Set([getClassDefinition(npc.classId).qAbility,...getLevelingSkills(npc)])].filter(Boolean).slice(0,4);
  for(const id of ids)getAbilityMastery(npc,id,true).level=20;
  return ids;
}

function mixedSkillIds(npc,classId){
  const kit=ABILITIES.filter(a=>a.classId===classId).sort((a,b)=>(a.unlockLevel||1)-(b.unlockLevel||1)||(a.cost||0)-(b.cost||0));
  const families=getClassSubclasses(npc.classId);let hash=0;
  for(const ch of String(npc.id||npc.name))hash=(hash*31+ch.charCodeAt(0))>>>0;
  npc.knownAbilities=kit.map(a=>a.id);npc.unlockedAbilities=[...npc.knownAbilities];
  kit.forEach((a,i)=>{getAbilityMastery(npc,a.id,true).level=20;const form=(hash+i)%(families.length+1);if(form<families.length)npc.abilityMorphs[a.id]=families[form].id;});
  const pick=mode=>kit.find(a=>mode.includes(resolveSubclassAbility(npc,a).subclassMode));
  const selected=[pick(['bolt','melee','chain','beam']),pick(['field','mark','trap','burst']),pick(['ward','heal','retaliation','ritual','spirits']),pick(['dash','retreat','empower','auraChannel'])];
  for(const a of kit)if(selected.filter(Boolean).length<4&&!selected.includes(a))selected.push(a);
  for(const a of selected.filter(Boolean))if(npc.skillState.skills[a.skill])npc.skillState.skills[a.skill].level=Math.max(npc.skillState.skills[a.skill].level,a.unlockLevel||1);
  return [...new Set(selected.filter(Boolean).map(a=>a.id))].slice(0,4);
}

export function updateSimulatedSubclassPlayers(game,dt,now=performance.now()/1000){
  const {player:host,world}=game;if(!host||!world)return;
  const safe=world.safeZone||['capital','hub','town'].includes(world.mode);
  const actors=(world.objects||[]).filter(n=>(n?.simulatedPlayer||n?.isSimulatedPlayer)&&!n.depleted)
    .sort((a,b)=>Number(!!b.hiredAdventurer)-Number(!!a.hiredAdventurer)||Number(!!b.livingAdventurer)-Number(!!a.livingAdventurer)).slice(0,4);
  for(const previous of trackedActors.get(game)||[])if(!actors.includes(previous)){
    clearSubclassCombatState(previous,'removed');setSubclassSupportParty(previous,[]);previous.abilityCharge=null;previous.simulatedInCombat=false;
  }
  trackedActors.set(game,actors);
  setSimulatedCombatActors(host,safe?[]:actors.filter(a=>a.hp>0&&Math.hypot(a.x-host.x,a.y-host.y)<650));
  for(const npc of actors){
    if(!initializeSimulatedSubclassPlayer(npc))continue;
    const brain=brains.get(npc);npc.simulatedInCombat=false;
    if(safe||npc.hp<=0||npc.depleted||Math.hypot(npc.x-host.x,npc.y-host.y)>650){
      clearSubclassCombatState(npc);if(npc.hp<=0){if(!npc.livingAdventurer)npc.depleted=true;npc.isMoving=false;}continue;
    }
    setSubclassSupportParty(npc,[host,...(host.coop?.players||[]),...actors]);
    const combatWorld=npc.livingAdventurer?Object.assign(Object.create(world),{enemies:(world.enemies||[]).filter(enemy=>canAdventurerFight(enemy,npc.hiredAdventurer))}):world;
    const leash=npc.hiredAdventurer?host:brain.origin;
    const target=(combatWorld.enemies||[]).filter(e=>e.hp>0&&!e.dead&&!e.friendly&&!e.remove&&Math.hypot(e.x-npc.x,e.y-npc.y)<340&&Math.hypot(e.x-leash.x,e.y-leash.y)<450&&hasLineOfSight(world,npc.x,npc.y,e.x,e.y,{startSkip:1,endSkip:1}))
      .sort((a,b)=>Math.hypot(a.x-npc.x,a.y-npc.y)-Math.hypot(b.x-npc.x,b.y-npc.y))[0];
    const input={mouseAimActive:!!target,mouseWorldX:target?.x,mouseWorldY:target?.y};
    if(brain.slot>=0){input[`ability${brain.slot}Held`]=!!target&&now<brain.releaseAt;input[`ability${brain.slot}Released`]=!input[`ability${brain.slot}Held`];if(input[`ability${brain.slot}Released`])brain.slot=-1;}
    let attemptedSkill=null,weaponInRange=false;
    if(target){
      npc.simulatedInCombat=true;
      const dx=target.x-npc.x,dy=target.y-npc.y,d=Math.hypot(dx,dy)||1;
      npc.dirX=dx/d;npc.dirY=dy/d;
      input.combatAimX=npc.dirX;input.combatAimY=npc.dirY;
      const skills=npc.loadout.abilitySlots.map(id=>resolveSubclassAbility(npc,getAbilityById(id))).filter(Boolean);
      const melee=!['bow','crossbow','spiritFocus','grimoire','eldritch'].includes(getWeaponTypeFromPlayer(npc));
      const nerve=adventurerNerve(npc.adventurerMind);
      const desired=melee?38:145+(2-nerve)*8;
      const retreat=npc.hp<npc.maxHp*(.38-nerve*.04)||d<desired*.6;
      const movement=npc.activeChannel||npc.abilityCharge?0:retreat?-1:d>desired+8?1:0;
      const speed=70*getPlayerMovementMultiplier(npc,now);
      npc.isMoving=!!movement&&moveActorWithCollision(npc,world,dx/d*movement*speed*dt,dy/d*movement*speed*dt);
      if(npc.isMoving)npc.walkTime=((npc.walkTime||0)+dt*9)%10000;
      weaponInRange=d<(melee?55:200);
      if(now>=brain.nextDecision&&brain.slot<0&&!npc.activeChannel&&!npc.abilityCharge){
        const support=skills.find(a=>['heal','ward','ritual','retaliation'].includes(a.subclassMode)&&[host,npc].some(p=>p.hp<p.maxHp*.7));
        const available=skills.filter(a=>now>=(brain.skillReadyAt.get(a.id)||0)&&canUseAbility(npc,a,undefined,now)&&
          (!npc.startingSubclass||a.role!=='damage'||!a.range||d<=a.range+15)&&
          (!['auraChannel','melee','ward','retaliation','heal','ritual'].includes(a.subclassMode)||d<=(['melee'].includes(a.subclassMode)?a.range:a.subclassRadius)+15));
        const ordered=skills.map((_,i)=>skills[(brain.nextSkill+i)%skills.length]);
        const a=available.includes(support)?support:ordered.find(a=>available.includes(a));
        if(a){
          attemptedSkill=a;
          brain.nextSkill=(skills.indexOf(a)+1)%skills.length;
          const slot=npc.loadout.abilitySlots.indexOf(a.id);
          const sustained=(npc.startingSubclass&&a.channelProfile)||['beam','auraChannel'].includes(a.subclassMode);
          brain.slot=slot;
          brain.releaseAt=now+(sustained ? 2.4 : a.canCharge ? .85 : .12);
          input[`ability${slot}Pressed`]=true;
          input[`ability${slot}Held`]=true;
        }
        brain.nextDecision=now+(a?1.5:.4);
      }
    }
    const usedSkill=updateAbilityInput(npc,combatWorld,input,dt,now,()=>{});
    if(attemptedSkill&&usedSkill)brain.skillReadyAt.set(attemptedSkill.id,now+Math.max(2,attemptedSkill.cd||0));
    if(attemptedSkill&&!usedSkill)brain.slot=-1;
    if(weaponInRange&&!usedSkill&&!npc.activeChannel&&!npc.abilityCharge&&brain.slot<0&&now>=brain.nextWeapon){
      input.attackPressed=true;
      brain.nextWeapon=now+.55;
    }
    updateCombat(npc,combatWorld,input,dt,now,()=>{});
  }
}
