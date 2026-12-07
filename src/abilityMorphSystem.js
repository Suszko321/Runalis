import {VAMPIRE_MORPHS,VAMPIRE_MORPH_NAMES} from './vampireData.js';
import {getAbilityById,normalizeAbilityId} from './data.js';
import {SUBCLASSES,CLASS_SUBCLASSES,normalizeSubclassClassId,normalizeStartingSubclass} from './subclassData.js';
import {SUBCLASS_SKILL_PLANS,resolveAbilityMorph} from './subclassVariants.js';
import {getPlayerExpertise} from './skillExpertiseSystem.js';
import {isPrincess} from './classData.js';

// Morphs and their unlock thresholds belong to individual canonical skill IDs.
export const MORPH_MASTERY_LEVELS=Object.freeze([5,10]);
const NO_FORMS=Object.freeze([]);
export function getMorphMasteryLevel(player,id){
  const map=player?.abilityMastery||{};
  const entry=map[id]||Object.entries(map).find(([key])=>normalizeAbilityId(key)===id)?.[1];
  return Math.max(1,Math.floor(Number(entry?.level)||1));
}
function families(player,id){
  const a=getAbilityById(id),classId=normalizeSubclassClassId(player?.classId);
  if(a?.vampire&&(player?.bloodline?.id||player?.raceId)==='vampire')return VAMPIRE_MORPHS[id]||NO_FORMS;
  return a&&SUBCLASS_SKILL_PLANS[id]&&normalizeSubclassClassId(a.classId)===classId?CLASS_SUBCLASSES[classId]||NO_FORMS:NO_FORMS;
}
function getDefaultSkillForm(player,forms){
  const startingForm=isPrincess(player)?'fae':player?.startingSubclass;
  return forms.includes(startingForm)?startingForm:'base';
}
function skillFormRules(player,id,forms=families(player,id)){
  const defaultForm=getDefaultSkillForm(player,forms);
  if(defaultForm==='base')return {defaultForm,levels:{base:1,...Object.fromEntries(forms.map((form,index)=>[form,MORPH_MASTERY_LEVELS[index]]))}};
  if(isPrincess(player))return {defaultForm,levels:{base:1,fae:1,petalknight:10}};
  const otherForm=forms.find(form=>form!==defaultForm);
  return {defaultForm,levels:{[defaultForm]:1,base:MORPH_MASTERY_LEVELS[0],[otherForm]:MORPH_MASTERY_LEVELS[1]}};
}
function hasLearnedSkill(player,id){
  for(const list of [player?.knownAbilities,player?.unlockedAbilities]){
    if(list?.includes(id)||list?.some(key=>normalizeAbilityId(key)===id))return true;
  }
  return false;
}
export function getSelectedAbilityMorph(player,abilityId){
  const id=normalizeAbilityId(abilityId);
  const choice=player?.abilityMorphs?.[id];
  if(!choice&&!player?.startingSubclass&&!isPrincess(player))return null;
  const forms=families(player,id);
  if(!forms.length||!hasLearnedSkill(player,id))return null;
  if(!choice){
    const defaultForm=getDefaultSkillForm(player,forms);
    return defaultForm==='base'?null:defaultForm;
  }
  const {defaultForm,levels}=skillFormRules(player,id,forms);
  const active=Number.isInteger(levels[choice])&&getMorphMasteryLevel(player,id)>=levels[choice]?choice:defaultForm;
  return active==='base'?null:active;
}
export function hasSinfulLoadout(player,families){
  return normalizeSubclassClassId(player?.classId)==='oathkeeper' && (getPlayerExpertise(player)?.family==='sinner' ||
    (families ? families.has('sinner') : (player.loadout?.abilitySlots||[]).some(id=>getSelectedAbilityMorph(player,id)==='sinner')));
}
export function normalizeAbilityMorphs(player){
  if(!player)return {};
  if(!normalizeStartingSubclass(player.classId,player.startingSubclass)||isPrincess(player))delete player.startingSubclass;
  // Invalid selections fall back to the profile's default form for that skill.
  delete player.abilityMorphUnlocks;
  const choices={};
  for(const [key,value] of Object.entries(player.abilityMorphs&&typeof player.abilityMorphs==='object'&&!Array.isArray(player.abilityMorphs)?player.abilityMorphs:{})){
    const id=normalizeAbilityId(key),{defaultForm,levels}=skillFormRules(player,id);
    if(value==='base'&&defaultForm==='base')continue;
    if(Number.isInteger(levels[value])&&getMorphMasteryLevel(player,id)>=levels[value])choices[id]=value;
  }
  const invalid=new Set(Object.keys(player.abilityMorphs||{}).filter(id=>!choices[normalizeAbilityId(id)]).map(normalizeAbilityId));
  const obsolete=effect=>effect?.subclassId&&!SUBCLASSES[effect.subclassId]||effect?.ability?.subclassId&&!SUBCLASSES[effect.ability.subclassId];
  if(obsolete(player.activeChannel)||invalid.has(normalizeAbilityId(player.activeChannel?.abilityId)))player.activeChannel=null;
  if(obsolete(player.abilityCharge)||invalid.has(normalizeAbilityId(player.abilityCharge?.abilityId)))player.abilityCharge=null;
  if(obsolete(player.visualAction))player.visualAction=null;
  const obsoleteSummon=s=>s?.summonMorph&&s.summonMorph!=='base'&&!SUBCLASSES[s.summonMorph];
  if(Array.isArray(player.summons)&&player.summons.some(obsoleteSummon))player.summons=player.summons.filter(s=>!obsoleteSummon(s));
  if(Array.isArray(player.combatEffects)&&player.combatEffects.some(obsolete))player.combatEffects=player.combatEffects.filter(effect=>!obsolete(effect));
  player.abilityMorphs=choices;player.abilityMorphVersion=3;
  // Previous permanent callings do not silently opt players into any morph.
  if(player.selectedSubclass||player.subclassId){player.activeChannel=null;player.abilityCharge=null;player.visualAction=null;}
  delete player.selectedSubclass;delete player.subclassId;
  return choices;
}
export function getAbilityMorphOptions(player,abilityId){
  const id=normalizeAbilityId(abilityId),a=getAbilityById(id);
  if(!a)return [];
  const {defaultForm,levels}=skillFormRules(player,id);
  const selected=hasLearnedSkill(player,id)?(getSelectedAbilityMorph(player,id)||'base'):defaultForm;
  const mastery=getMorphMasteryLevel(player,id);
  return Object.entries(levels).map(([form,requiredMastery])=>({id:form,
    name:form==='base'?'Original':VAMPIRE_MORPH_NAMES[form]||SUBCLASSES[form]?.name,
    requiredMastery,unlocked:mastery>=requiredMastery,selected:selected===form,
    ability:form==='base'?a:resolveAbilityMorph(player,a,form)}));
}

export function awakenSpiritForMorph(player,ability){
  if(ability?.costType==='spirit'&&!(player.maxSpirit>0)){
    player.spiritAwakened=true;
    player.maxSpirit=35;
    player.spirit=Math.max(player.spirit||0,24);
  }
}

export function selectAbilityMorph(player,abilityId,morphId='base',now=performance.now()/1000){
  const id=normalizeAbilityId(abilityId),a=getAbilityById(id);
  if(!a||!hasLearnedSkill(player,id))return {ok:false,reason:'Learn this skill in its tree first.'};
  const option=getAbilityMorphOptions(player,id).find(o=>o.id===(morphId||'base'));
  if(!option)return {ok:false,reason:'This skill does not have that morph.'};
  if(!option.unlocked)return {ok:false,reason:`Reach Mastery ${option.requiredMastery} with this skill to unlock ${option.name}.`};
  if(option.selected)return {ok:true,changed:false,reason:`${a.name} already uses ${option.name}.`};
  if(!(player.hp>0))return {ok:false,reason:'You must be alive to change a skill morph.'};
  if(a.vampire&&(player.vampireForm?.active||(player.summons||[]).some(s=>s.sourceAbilityId===id&&s.alive!==false)))return {ok:false,reason:'End this Vampire form or summon before changing its morph.'};
  if(a.waveriderSummon&&(player.summons||[]).some(s=>s.sourceAbilityId===id&&!s.dismissed&&!s.cooldownStarted))return {ok:false,reason:'Dismiss your summon before changing its morph.'};
  if(player.activeChannel||player.abilityCharge)return {ok:false,reason:'Finish channeling or charging before changing a morph.'};
  const current=resolveAbilityMorph(player,a,getSelectedAbilityMorph(player,id));
  const last=player.cooldowns?.[id];
  const recovering=(player.abilityUseCharges?.[id]?.rechargeQueue||[]).some(t=>t>now);
  if((Number.isFinite(last)&&now-last<Math.max(current.cd||0,a.cd||0))||recovering)return {ok:false,reason:'Wait for this skill to finish recovering before changing its morph.'};
  player.abilityMorphs=player.abilityMorphs||{};
  if(option.id==='base'&&skillFormRules(player,id).defaultForm==='base')delete player.abilityMorphs[id];else player.abilityMorphs[id]=option.id;
  player.abilityMorphVersion=3;
  awakenSpiritForMorph(player,option.ability);
  return {ok:true,changed:true,reason:`${a.name} now uses ${option.name}.`};
}
