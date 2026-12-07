export const GLACIAL_NYMPH_FROST = Object.freeze({radius:90,slowDuration:3,cooldown:7});

export const WAVERIDER_SUMMONS = Object.freeze({
  reefGolem: {id:'waveriderSummonReefGolem',node:'hydromancy_reef_pact',name:'Reef Golem',hp:1.85,damage:1.2,armour:23,speed:145,range:46,rate:1.45,radius:22,
    desc:'Call a durable frontline construct with heavy melee attacks. When destroyed, it breaks into two weaker Reef Golems that cannot split again. Use again to dismiss the group.'},
  seaNymph: {id:'waveriderSummonSeaNymph',node:'hydromancy_nymph_pact',name:'Sea Nymph',hp:.85,damage:.72,armour:5,speed:175,range:208,rate:2.25,radius:13,
    desc:'Call a ranged water elemental that prioritizes healing injured allies and shielding threatened allies with bubbles. It casts water bolts when support is unnecessary. Use again to dismiss it.'}
});

export const WAVERIDER_SUMMON_ABILITIES = Object.entries(WAVERIDER_SUMMONS).map(([kind,form])=>({
  id:form.id,name:`Summon ${form.name}`,desc:`${form.desc} This pact excludes the other Waverider summon. Evolves at Mastery 1, 5, 10, 20, and 50.`,
  classId:'waverider',skill:'warding',tree:'hydromancy',role:'summon',summonType:kind,waveriderSummon:true,
  requiresSpiritAwakened:true,unlockLevel:4,costType:'spirit',cost:kind==='reefGolem'?25:22,
  cd:kind==='reefGolem'?22:18,range:form.range,damage:0,noUseCharges:true,noChargeUpgrade:true,animationFamily:'ritual'
}));

export function isWaveriderSummonAbility(id) {
  return id===WAVERIDER_SUMMONS.reefGolem.id || id===WAVERIDER_SUMMONS.seaNymph.id;
}

export function getLegacyWaveriderSummonChoice(spent) {
  return Object.values(WAVERIDER_SUMMONS).find(form=>spent?.[form.node]>0)?.id || null;
}

export function getWaveriderSummonPreference(player) {
  const choice = player?.skillTree?.waveriderSummonPact;
  return isWaveriderSummonAbility(choice) ? choice :
    getLegacyWaveriderSummonChoice(player?.skillTree?.spent || player?.skillTreeProgress) || WAVERIDER_SUMMONS.reefGolem.id;
}

export function getWaveriderSummonChoice(player) {
  if(!['waverider','hydromancer'].includes(player?.classId))return null;
  const id = getWaveriderSummonPreference(player);
  const learned = player.skillTree?.earnedWaveriderPact === id ||
    getLegacyWaveriderSummonChoice(player.skillTree?.spent || player.skillTreeProgress) === id;
  return learned ? id : null;
}

export function waveriderSummonName(kind,morph) {
  return `${morph==='sunken'?'Sunken ':morph==='cryomancer'?'Glacial ':''}${WAVERIDER_SUMMONS[kind].name}`;
}

export function isSplittableReef(s) {
  return s?.kind==='reefGolem'&&!s.reefFragment&&!s.reefSplit&&!s.dismissed&&!s.cooldownStarted;
}

export function waveriderSummonSlots(summons,includePending=false) {
  return (summons||[]).reduce((count,s)=>{
    const live=s&&s.alive!==false&&!s.dead&&s.hp>0;
    if(isSplittableReef(s)&&(live||(includePending&&s.hp<=0)))return count+2;
    return count+(live?1:0);
  },0);
}
