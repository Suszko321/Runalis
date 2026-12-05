export const FAE_WINGS = Object.freeze({duration:17, cooldown:7, movement:1.2, damage:1.25});

export function activeFaeWings(actor, now=performance.now()/1000) {
  const wings=actor?.buffs?.faeWings;
  return actor?.classId==='thornbinder' && actor.hp>0 && wings?.until>now ? wings : null;
}

export function faeWingsEndStamp(actor,now){
  const until=actor?.buffs?.faeWings?.until;
  return Number.isFinite(until)?Math.min(until,now):null;
}

export const FAE_VOLLEY = Object.freeze({healRange:300, healFraction:.12, healCap:.17, spiritReturn:4, finalRatio:2.08});

// Progression adds pursuit, attack cadence, healing reach and an elder cleave,
// while each summon retains its original slot and source ability.
export const FAE_COMPANION_TIERS = Object.freeze([
  {pursuit:340, speed:1.12, cadence:1.05, healingRange:155, healing:1.5, cleave:0},
  {pursuit:375, speed:1.18, cadence:1.08, healingRange:175, healing:1.9, cleave:0},
  {pursuit:410, speed:1.24, cadence:1.12, healingRange:195, healing:2.5, cleave:46},
  {pursuit:440, speed:1.29, cadence:1.17, healingRange:215, healing:3.2, cleave:56},
  {pursuit:470, speed:1.35, cadence:1.22, healingRange:235, healing:4, cleave:66}
]);

export function faeCompanionTier(summon) {
  return summon?.kind==='thornbeast' && summon.summonMorph==='fae'
    ? FAE_COMPANION_TIERS[summon.summonVisualTier ?? 0] : null;
}

const skills = {
  thornbinderBriarstride:{cost:7,damageMultiplier:.93,faeStride:true,desc:'Dash through a lane of butterflies, weakening targets. One butterfly then follows your aim from the far end. 7 Spirit.'},
  thornbinderSeedReliquary:{cost:9,damageMultiplier:.68,faeSeekers:true,desc:'Release three violet butterflies. They chase visible enemies near your aim and bite repeatedly for four seconds. 9 Spirit.'},
  thornbinderBramblePatch:{cost:9,damageMultiplier:1.12,range:245,subclassRadius:88,faeTrap:true,desc:'Set a violet snare at range. It arms quickly, then bursts once to damage and briefly root nearby lesser enemies. 9 Spirit.'},
  thornbinderLivingBriar:{cost:10,damageMultiplier:.41,role:'support',faeMending:true,desc:'Send a healing butterfly to a wounded party member, or yourself. Two smaller butterflies chase and harry enemies. 10 Spirit.'},
  thornbinderRootPrison:{cost:10,damageMultiplier:.94,range:295,subclassSecondary:'bind',faeMark:'prison',desc:'Bind an aimed lesser foe briefly and mark it. Your next three hits trigger a violent butterfly burst. Bosses resist the bind. 10 Spirit.'},
  thornbinderCorpsebloom:{cost:8,damageMultiplier:.91,faeMark:'corpse',desc:'Seed a priority target with a violet mark. Your next three hits rupture it, or killing the marked target releases a small burst around it. 8 Spirit.'}
};

export function tuneFaeSkill(ability) {
  Object.assign(ability,{costType:'spirit'},skills[ability.id]);
}
