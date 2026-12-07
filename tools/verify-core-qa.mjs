import assert from 'node:assert/strict';
import {createPlayer,chooseClass,migratePlayer} from '../src/player.js';
import {getCoreSkills} from '../src/classData.js';
import {CLASS_SUBCLASSES} from '../src/subclassData.js';
import {getCombatLevelProgress} from '../src/skills.js';
import {xpRequired,XP_CURVES} from '../src/progressionMath.js';
import {grantSharedCombatKillXp,recordEnemyCombatContribution} from '../src/combatProgression.js';
import {assignAbilityToSlot,unlockActiveAbility} from '../src/abilityLoadoutSystem.js';
import {getSelectedAbilityMorph,getAbilityMorphOptions,selectAbilityMorph} from '../src/abilityMorphSystem.js';
import {getAbilityMastery,applyAbilityMastery} from '../src/abilityMasterySystem.js';
import {getAbilityRank} from '../src/abilityRanks.js';
import {getAbilityUseChargeProfile} from '../src/abilityChargeSystem.js';
import {canSpendSkillTreeNode,getSkillTreeBonuses,getSpentSkillTreePoints,spendSkillTreeNode,upgradeAbilityRank,respecSkillTree,selectWaveriderCorePact} from '../src/skillTreeSystem.js';
import {useAbility,updateCombat} from '../src/combat.js';
import {damageNearbyParty} from '../src/bossSystem.js';
import {sanitizeForSave} from '../src/gameSave.js';
import {normalizeProfileSave} from '../src/saveProfiles.js';
import {consumeFellhunterPreparation,prepareFellhunterTarget} from '../src/fellhunterSetup.js';
import {getSubclassCombatState} from '../src/subclassCombat.js';
import {subscribeAbilityAudio} from '../src/abilityAudio.js';
import {getTauntTarget} from '../src/tankTaunt.js';
import {getCombatTechniqueState} from '../src/combatExpansion.js';

let clock=100, serial=0;
Object.defineProperty(performance,'now',{configurable:true,value:()=>clock*1000});
Math.random=()=>.5;
const aim={combatAimX:1,combatAimY:0,hasAim:true};
const arena=()=>({mode:'dungeon',width:36,height:28,
  tiles:Array.from({length:28},()=>Array.from({length:36},()=>({passable:true,biome:'grass'}))),
  enemies:[],objects:[],effects:[],drops:[]});
function foe(x=365,y=320,durable=false) {
  return {id:'foe-'+(++serial),kind:'rat',name:'Fixture target',x,y,r:10,radius:10,hp:10000,maxHp:10000,
    aggro:1,isBoss:durable};
}
function create(id, form=null) {
  const p=createPlayer(id);
  assert(chooseClass(p,id,undefined,{startingSubclass:form}));
  Object.assign(p,{id:'actor-'+(++serial),x:320,y:320,dirX:1,dirY:0});
  return p;
}
function victory(p, xp=getCombatLevelProgress(p).next) {
  const enemy=foe(p.x,p.y);
  Object.assign(enemy,{baseCombatXp:xp,hp:0});
  recordEnemyCombatContribution(enemy,p,'blade',30,{source:'weapon'});
  grantSharedCombatKillXp(p,enemy,xp);
}
function ready(id,form,level=6) {
  const p=create(id,form);
  while(p.combatLevel<level) victory(p);
  p.stamina=p.maxStamina;p.spirit=p.maxSpirit;
  return p;
}
const clone=p=>migratePlayer(normalizeProfileSave(sanitizeForSave(p)));
const cast=(p,w,id,input=aim)=>useAbility(id,p,w,()=>{},clock,input);
const tick=(p,w,at,input={})=>{clock=at;updateCombat(p,w,input,0,clock,()=>{});};
function buy(p,ids) {
  for(const id of ids){
    const result=spendSkillTreeNode(p,id);
    assert(result.ok,`${id}: ${result.reason}`);
  }
}
function rankFive(p,id) {
  for(let rank=2;rank<=5;rank++)assert.equal(upgradeAbilityRank(p,id).rank,rank);
}

for(const id of ['oathkeeper','gravecaller','waverider','thornbinder','fellhunter']){
  for(const form of [null,...CLASS_SUBCLASSES[id]]){
    const p=create(id,form), jump=create(id,form), kit=getCoreSkills(p);
    assert.equal(p.combatLevel,1);
    assert.deepEqual(p.loadout.abilitySlots,[null,null,null,null,null]);
    for(const skill of kit){
      assert(!p.knownAbilities.includes(skill.id));
      victory(p);
      assert.equal(p.combatLevel,skill.level);
      assert.equal(p.loadout.abilitySlots[skill.slot],skill.id);
      assert.equal(getSelectedAbilityMorph(p,skill.id),form);
      assert.equal(getAbilityRank(p,skill.id),1);
      assert.equal(getSpentSkillTreePoints(p),0);
    }
    const first=kit[0];
    assert(assignAbilityToSlot(jump,first.slot,'block').ok);
    victory(jump,[1,2,3,4,5].reduce((total,level)=>total+xpRequired(level,XP_CURVES.combat),0));
    assert.equal(jump.combatLevel,6);
    assert.equal(jump.loadout.abilitySlots[first.slot],'block');
    assert(kit.every(skill=>jump.knownAbilities.includes(skill.id)));
    for(const mastery of [4,5,10]){
      getAbilityMastery(p,first.id,true).level=mastery;
      assert.equal(getAbilityMorphOptions(p,first.id).filter(option=>option.unlocked).length,mastery===4?1:mastery===5?2:3);
      assert.equal(getSelectedAbilityMorph(p,first.id),form);
    }
  }
}
console.log('PASS all 15 class/form starts through victory XP, exact slots, multi-level awards, Mastery 5/10 and occupied slots');

for(const form of [null,'holyknight','sinner']){
  const p=ready('oathkeeper',form,2), w=arena(), id='oathkeeperOathStrike';
  p.equipment.weapon=null;
  w.enemies=[foe(363,310),foe(370,331,true)];
  assert(cast(p,w,id));
  assert(w.enemies.every(e=>e.hp<e.maxHp));
  assert.equal(p.visualAction.animationFamily,'melee');
  const spec=getAbilityUseChargeProfile(p,id);
  assert(spec.rechargeTime>=1&&spec.rechargeTime<=2);
  if(form==='holyknight')assert.equal(getSubclassCombatState(p).oath.resolve,1);
  if(form==='sinner')assert.equal(getSubclassCombatState(p).sin,0);
  const start=clock;
  clock=start+spec.rechargeTime-.01;
  assert(!cast(p,w,id));
  clock=start+spec.rechargeTime+.01;
  assert(cast(p,w,id));
  const swords=ready('oathkeeper',form,4), swordArena=arena();
  assert(cast(swords,swordArena,'oathkeeperHallowedBlades'));
  assert.equal(getCombatTechniqueState(swords).statuses.oathBlades.blades.length,form?4:3);
}
const sinful=ready('oathkeeper','sinner'), judgmentArena=arena();
const judgment='oathkeeperJudgmentSmite';
assert(!sinful.knownAbilities.includes(judgment));
sinful.skillTree.bloodlineBonusPoints=100;
buy(sinful,['blade_root','blade_combo','blade_radiant_smite']);
assert(sinful.knownAbilities.includes(judgment));
assert.equal(getSelectedAbilityMorph(sinful,judgment),'sinner');
assert(getAbilityUseChargeProfile(sinful,judgment).ability.canCharge);
judgmentArena.enemies=[foe(370),foe(370,330,true)];
const tauntStarted=clock;
assert(cast(sinful,judgmentArena,judgment));
tick(sinful,judgmentArena,tauntStarted+1);
assert.equal(getTauntTarget(judgmentArena.enemies[0],judgmentArena,clock),sinful);
assert.equal(getTauntTarget(judgmentArena.enemies[1],judgmentArena,clock),null);
console.log('PASS paid Impaling Sentence still charges and taunts ordinary enemies on impact');
const earlyGrave=ready('gravecaller',null,3), graveArena=arena();
graveArena.enemies=[foe(475,320,true)];
assert(cast(earlyGrave,graveArena,'summonLich'));
assert(cast(earlyGrave,graveArena,'graveSpark'));
for(let i=0;i<28;i++){clock+=.025;updateCombat(earlyGrave,graveArena,{},.025,clock,()=>{});}
assert(graveArena.enemies[0].hp<10000);
assert(!earlyGrave.knownAbilities.includes('gravecallerSummonLich'));
console.log('PASS level-2 Oathkeeper attacks unarmed, Holyknight Resolve, zero-Sin Gravecleaver, and early summon-plus-Bolt');

function wardAbsorb(form,rank){
  const p=ready('waverider',form), w=arena(), attacker=foe(330,320,true);
  if(rank===5)rankFive(p,'hydromancerBubbleWard');
  const full=p.hp;
  assert(cast(p,w,'hydromancerBubbleWard'));
  const ward=p.buffs.bubbleWard.flatAbsorb;
  assert.equal(p.visuals.bubbleWardFlatAbsorb,ward);
  const hit=(arena,actor)=>{damageNearbyParty(attacker,actor,arena,40,45,null,'Fixture strike',clock);return full-actor.hp;};
  const wardHit=hit(w,p);
  p.hp=full;delete p.buffs.bubbleWard;
  assert.equal(hit(w,p)-wardHit,ward);
  return ward;
}
for(const form of [null,'sunken']){
  const first=wardAbsorb(form,1),last=wardAbsorb(form,5);
  assert(last>first);
  console.log(`PASS ${form||'Original'} ward actual absorbed damage Rank 1/5: ${first}/${last}`);
}
function dressing(rank){
  const p=ready('fellhunter',null), w=arena();
  if(rank===5)rankFive(p,'fellhunterFieldDressing');
  p.hp=p.maxHp-70;
  const before=p.hp;
  assert(cast(p,w,'fellhunterFieldDressing'));
  return p.hp-before;
}
const healing=[dressing(1),dressing(5)];
assert(healing[1]>healing[0]);
console.log(`PASS Field Dressing actual HP healed Rank 1/5: ${healing.join('/')}`);

function strikeRank(rank){
  const p=ready('oathkeeper'), w=arena(), id='oathkeeperOathStrike';
  if(rank===5)rankFive(p,id);
  w.enemies=[foe(365,320,true)];
  assert(cast(p,w,id));
  return [10000-w.enemies[0].hp,getAbilityUseChargeProfile(p,id).rechargeTime];
}
const [strike1,strike5]=[strikeRank(1),strikeRank(5)];
assert(strike5[0]>strike1[0]&&strike5[1]<strike1[1]);
function summonRank(rank){
  const p=ready('gravecaller'),w=arena();
  if(rank===5)rankFive(p,'summonLich');
  assert(cast(p,w,'summonLich'));
  return p.summons[0].maxHp;
}
const [summon1,summon5]=[summonRank(1),summonRank(5)];
assert(summon5>summon1);
console.log(`PASS Oath Strike damage ${strike1[0]}/${strike5[0]}, recovery ${strike1[1].toFixed(3)}/${strike5[1].toFixed(3)}s; summon HP ${summon1}/${summon5}`);

const torrent='hydromancerWaterTorrent';
for(const form of [null,'sunken','cryomancer']){
  const p=ready('waverider',form), w=arena();
  p.skillTree.bloodlineBonusPoints=100;
  w.enemies=[foe(380,320,true)];
  const base=getAbilityUseChargeProfile(p,torrent).rechargeTime;
  const initial=applyAbilityMastery(p,{...getAbilityUseChargeProfile(p,torrent).ability});
  buy(p,['hydromancy_root','hydromancy_torrent_initiate','hydromancy_flow_discipline']);
  const flow=getAbilityUseChargeProfile(p,torrent).rechargeTime;
  if(form!=='cryomancer'){
    const start=clock;assert(cast(p,w,torrent));assert(flow<base);
    p.spirit=p.maxSpirit;clock=start+flow-.01;assert(!cast(p,w,torrent));
    clock=start+flow+.01;assert(clock<start+base);assert(cast(p,w,torrent));
    console.log(`PASS ${form||'Original'} Torrent actual one-use recast at ${(clock-start).toFixed(3)}s before vanilla ${base.toFixed(3)}s`);
  }
  buy(p,['hydromancy_mending_tide','hydromancy_tideglass_form','hydromancy_wellspring_keeper','hydromancy_rising_tide','hydromancy_deluge_crown']);
  if(form==='cryomancer'){
    assert.equal(getAbilityUseChargeProfile(p,torrent).maxCharges,1);
    assert(cast(p,w,0,{...aim,ability0Held:true}));
    assert.equal(p.activeChannel.costPerSecond,initial.channelProfile.costPerSecond*.75);
    console.log(`PASS Frost Beam actual upkeep ${initial.channelProfile.costPerSecond.toFixed(2)} → ${p.activeChannel.costPerSecond.toFixed(2)} Spirit/s`);
  } else assert.equal(getAbilityUseChargeProfile(p,torrent).maxCharges,2);
  assert(!canSpendSkillTreeNode(p,'hydromancy_bubble_adept').ok);
  assert(selectWaveriderCorePact(p,'waveriderSummonSeaNymph').ok);
}

for(const [form,opening,doctrine,final] of [
  ['acolyte','spirit_harvest','spirit_bone_coterie','spirit_vital_theft'],
  ['deathknight','spirit_blood_lance','spirit_lich_ascension','spirit_vital_theft'],
  [null,'spirit_harvest','spirit_lich_ascension','spirit_soul_reaper'],
  [null,'spirit_blood_lance','spirit_bone_coterie','spirit_soul_reaper']
]){
  const p=ready('gravecaller',form), w=arena(), id='soulSiphon';
  p.skillTree.bloodlineBonusPoints=100;
  const before=getAbilityUseChargeProfile(p,id), initial=applyAbilityMastery(p,before.ability);
  buy(p,['spirit_root',opening,'spirit_minions',doctrine,'spirit_soul_siphon',final,'spirit_grave_command']);
  const bonuses=getSkillTreeBonuses(p), after=getAbilityUseChargeProfile(p,id);
  assert(!canSpendSkillTreeNode(p,opening==='spirit_harvest'?'spirit_blood_lance':'spirit_harvest').ok);
  assert(!canSpendSkillTreeNode(p,doctrine==='spirit_bone_coterie'?'spirit_lich_ascension':'spirit_bone_coterie').ok);
  assert.equal(bonuses.abilityRechargePct_graveSpark,opening==='spirit_harvest'?18:undefined);
  assert.equal(bonuses.abilityRechargePct_bloodLance,opening==='spirit_blood_lance'?18:undefined);
  if(final==='spirit_soul_reaper')assert(opening==='spirit_harvest'?bonuses.graveBoltDamagePct===12:getAbilityUseChargeProfile(p,'bloodLance').maxCharges===2);
  w.enemies=[foe(365,320,true)];
  const start=clock;
  assert(cast(p,w,2,{...aim,ability2Held:true}));
  if(form==='deathknight'){
    assert.equal(after.maxCharges,1);
    assert(Math.abs(p.activeChannel.costPerSecond-initial.channelProfile.costPerSecond*.67)<1e-9);
    console.log(`PASS Deathknight drain upkeep ${initial.channelProfile.costPerSecond.toFixed(2)} → ${p.activeChannel.costPerSecond.toFixed(2)} Spirit/s`);
  }else{
    assert(after.rechargeTime<before.rechargeTime);
    p.spirit=p.maxSpirit;
    clock=start+after.rechargeTime+.01;
    assert(cast(p,w,2));
    if(form==='acolyte')console.log(`PASS Acolyte field actual recast ${before.rechargeTime.toFixed(2)} → ${after.rechargeTime.toFixed(2)}s`);
  }
}

function bombRun(form,prepared,durable){
  const p=ready('fellhunter',form), w=arena(), events=[];
  const at=clock+3;
  clock=at;
  p.equipment.weapon='rootStaff';
  const x=form==='hellstalker'?531:465;
  w.enemies=[foe(x,310,durable),foe(x,328,durable)];
  const stop=subscribeAbilityAudio(event=>events.push(event));
  if(prepared)assert(cast(p,w,1));
  tick(p,w,at+.31);
  const initial=w.enemies.map(enemy=>enemy.hp);
  p.spirit=p.maxSpirit;p.stamina=p.maxStamina;
  assert(cast(p,w,4));
  tick(p,w,at+.90);
  stop();
  assert.equal(events.filter(event=>event.abilityId==='fellhunterCaltrops'&&event.stage==='impact').length,prepared?1:0);
  assert(events.filter(event=>event.stage==='flashover').length<=1);
  return initial.reduce((total,hp,i)=>total+hp-w.enemies[i].hp,0);
}
for(const form of [null,'bloodhound','hellstalker']){
  for(const weapon of [null,'hunterBow','rootStaff']){
    const p=ready('fellhunter',form,2),w=arena();
    p.equipment.weapon=weapon;
    w.enemies=[foe(425,320)];
    assert(cast(p,w,0));
    for(let i=0;i<30&&w.enemies[0].hp===w.enemies[0].maxHp;i++){
      clock+=.025;updateCombat(p,w,{},.025,clock,()=>{});
    }
    assert(w.enemies[0].hp<w.enemies[0].maxHp,`${form||'Original'} hit with ${weapon||'empty hands'}`);
    assert.equal(p.equipment.weapon,weapon);
  }
  for(const durable of [false,true]){
    const raw=bombRun(form,false,durable),prepared=bombRun(form,true,durable);
    assert(raw>0&&prepared>raw,`${form}: ${raw}/${prepared}`);
    console.log(`PASS ${form||'Original'} ${durable?'durable target':'pack'} bomb raw/prepared: ${raw}/${prepared}`);
  }
  const p=ready('fellhunter',form), w=arena();
  assert(cast(p,w,3));assert(p.x>355,'Mobility works without a quarry');
  const p2=ready('fellhunter',form), target=foe();
  prepareFellhunterTarget(p,w,target,form,clock);
  assert.equal(consumeFellhunterPreparation(p2,w,target,form,clock),0);
  assert(consumeFellhunterPreparation(p,w,target,form,clock)>0);
  assert.equal(consumeFellhunterPreparation(p,w,target,form,clock),0);
}
for(const trapPath of [true,false]){
  const p=ready('fellhunter'), w=arena();
  p.skillTree.bloodlineBonusPoints=100;
  buy(p,trapPath?['archery_root','archery_focus','archery_mobility','archery_rapid_reload','archery_roving_captain']:
    ['archery_root','archery_trick_arrows','archery_battlefield_medic','archery_volley','archery_broadside','archery_roving_captain']);
  assert(!canSpendSkillTreeNode(p,trapPath?'archery_trick_arrows':'archery_focus').ok);
  assert(!canSpendSkillTreeNode(p,trapPath?'archery_broadside':'archery_rapid_reload').ok);
  assert.equal(getAbilityUseChargeProfile(p,trapPath?'fellhunterBearTrap':'fellhunterBombToss').maxCharges,2);
  p.stamina=p.maxStamina;
  assert(cast(p,w,trapPath?'fellhunterBearTrap':'fellhunterBombToss'));
  assert(cast(p,w,trapPath?'fellhunterBearTrap':'fellhunterBombToss'));
  assert(!cast(p,w,trapPath?'fellhunterBearTrap':'fellhunterBombToss'));
}

const old=ready('gravecaller','acolyte');
old.skillTree.bloodlineBonusPoints=25;
assert(unlockActiveAbility(old,'gravecallerSummonLich',{autoAssignEmpty:false}));
assert(unlockActiveAbility(old,'gravecallerMurmuringHost',{autoAssignEmpty:false}));
assert(assignAbilityToSlot(old,2,'gravecallerSummonLich').ok);
assert(upgradeAbilityRank(old,'gravecallerSummonLich').ok);
getAbilityMastery(old,'gravecallerSummonLich',true).level=5;
assert(selectAbilityMorph(old,'gravecallerSummonLich','base',clock).ok);
old.skillTree.version=20;
old.skillTree.spent={spirit_necrotic_bolt:1,spirit_soul_siphon:1};
old.skillTreeProgress=old.skillTree.spent;
const loaded=clone(clone(old));
assert.equal(loaded.loadout.abilitySlots[2],'gravecallerSummonLich');
assert.equal(getSelectedAbilityMorph(loaded,'gravecallerSummonLich'),null);
assert.equal(getAbilityRank(loaded,'gravecallerSummonLich'),2);
assert.equal(getSpentSkillTreePoints(loaded),3);
loaded.gold=5;assert(respecSkillTree(loaded).ok);
assert(loaded.knownAbilities.includes('gravecallerSummonLich'));
assert(loaded.knownAbilities.includes('gravecallerMurmuringHost'));
assert(loaded.knownAbilities.includes('soulSiphon'));
console.log('PASS branch exclusivity, same-owner setup consumption, one-time refunds and QA-save respec');
