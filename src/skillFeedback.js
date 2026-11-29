import { LEGACY_SKILL_ART } from './skillArtProfiles.js';

// The motion describes the release. Material supplies its debris and resonance.
// Morphs which change the action (a ward becoming a bolt, for example) use
// their resolved combat mode before consulting the original silhouette.
const motions = Object.create(null);
for (const [motion, effects] of Object.entries({
  strike: 'melee strike executionStrike steelCut oathSlash shieldBash tidalCrescent vineWhip wayfarerSweep bloodClaws',
  shot: 'bolt beam pierce chain mark projectileChannel daggerFan markedArrow fireVolley ricochet graveOrb bloodLance vineHook hookLine waterFan gleamFlash rebukeRay dawnFocus tether pressure mandate overexposure wayfarerRay sanguineLance',
  burst: 'burst wave area judgment holyLanding heavenbreaker solarVerdict firstSun pressureCollapse delugeCrown starCollapse bombFuse mawRift angle hellfireSeal',
  ground: 'field trap deadfall steelTrap smokeCanister caltropScatter preparedZone seed briarGarden rootCage consecration pillar thornstorm maelstrom',
  rise: 'summon spirits ritual heal support recovery empowerment empower frenzy form auraChannel hallowedBlades oathBlades litany boneRitual wolfPact demonPact thornPack roseBeast roseJaw bloom briarMend holyMend healingStream wellspring wayfarerAid echo host urn horrorGate',
  guard: 'ward retaliation defence plainGuard bulwark bubbleShell prismFacets haloAegis seraphWard ironWard thornShield mirror debt',
  stride: 'dash retreat step vault ghostwalk briarstride currentStep dawnstep voidLanding fracture',
  pull: 'communion soulDrain undertow conduit orbit brokenHalo halo execution'
})) for (const key of effects.split(' ')) motions[key] = motion;

const material = (shape, frequency, wave, cutoff) => ({shape, frequency, wave, cutoff});
const materials = {
  tonic:material('drop',355,'sine',1250),
  cloth:material('ribbon',175,'sine',620), smoke:material('smoke',102,'triangle',960),
  steel:material('splinter',310,'triangle',2800), oathkeeper:material('spark',332,'sine',1900),
  fellhunter:material('splinter',230,'triangle',2100), thornbinder:material('leaf',188,'triangle',1300),
  gravecaller:material('wisp',147,'sine',820), waverider:material('drop',240,'sine',1150),
  lightbringer:material('spark',528,'sine',3100), eldritch:material('shard',104,'sawtooth',920),
  vampire:material('drop',115,'triangle',820), spirit:material('wisp',192,'sine',1000),
  fire:material('ember',154,'sawtooth',2400),
  sunken:material('drop',84,'sine',550), cryomancer:material('shard',840,'sine',4400),
  holyknight:material('splinter',198,'triangle',1850), sinner:material('shard',131,'sawtooth',1050),
  acolyte:material('wisp',395,'sine',1550), deathknight:material('splinter',93,'triangle',780),
  fae:material('wisp',715,'sine',3200), petalknight:material('leaf',218,'triangle',1600),
  sunscorched:material('ember',265,'sawtooth',3000), dawnblade:material('shard',585,'triangle',2500),
  bloodhound:material('splinter',164,'triangle',1450), hellstalker:material('ember',112,'sawtooth',2000),
  rupturingLance:material('splinter',142,'sawtooth',1750), crimsonTether:material('wisp',176,'sine',980),
  tidalReversal:material('drop',90,'sine',640), scarletTempest:material('drop',215,'triangle',1900),
  bloodstalker:material('splinter',228,'triangle',2150), dreadwing:material('wisp',74,'sawtooth',660),
  sovereignBlood:material('drop',294,'sine',1500), elderPredator:material('shard',98,'sawtooth',1200)
};
const sharedMaterials = {
  briarWard:'thornbinder', ironOath:'steel', seraphicAegis:'lightbringer', hellfireBrand:'fire',
  summonWolf:'spirit', summonDemon:'fire', fellhunterFlamingArrowVolley:'fire', fellhunterBombToss:'fire',
  fellhunterFieldDressing:'cloth', fellhunterSmokeBomb:'smoke',
  wayfarerRay:'lightbringer', wayfarerAid:'spirit'
};
export function skillFeedback(ability) {
  const trailTonic = ability.subclassId==='bloodhound' && ability.id==='fellhunterFieldDressing';
  const family = trailTonic ? 'tonic' : ability.vampireMorph || ability.subclassId || sharedMaterials[ability.id] ||
    (ability.vampire ? 'vampire' : ability.classId);
  const effect = LEGACY_SKILL_ART[ability.id]?.effect || ability.effectProfile;
  let motion = motions[ability.subclassMode] || (ability.vampireMode==='execution'?'strike':motions[ability.vampireMode]) || motions[effect] || motions[ability.role] || 'strike';
  if (ability.vampireMorph === 'tidalReversal' || ability.vampireMorph === 'crimsonTether') motion = 'pull';
  if (ability.summonType) motion = 'rise';
  return {material:materials[family] || materials.steel, motion};
}

export function skillSoundRecipe(ability, impact) {
  const {material, motion} = skillFeedback(ability);
  const heavy = motion === 'burst' || motion === 'ground';
  const rising = motion === 'rise' || motion === 'pull' || motion === 'guard';
  const art = LEGACY_SKILL_ART[ability.id];
  const cadence = art?.duration ?? (.52 + Math.min(20,ability.cd||0)*.012);
  const tail = (rising ? .29 : heavy ? .21 : motion === 'shot' ? .105 : .145) * (.65 + cadence*.55);
  const weight = Math.min(1.4, .88 + (ability._charge?.level || 0)*.12 + (heavy ? .16 : 0));
  const pitch = material.frequency * (impact ? .72 : rising ? 1.12 : heavy ? .78 : 1) / (.8 + cadence*.27);
  const tones = [
      {frequency:pitch,duration:tail,wave:material.wave,gain:.085, bend:pitch*(rising && !impact ? .38 : -.48)},
      {frequency:heavy ? 79/weight : pitch*1.52,duration:tail*.86,wave:'sine',gain:.064*weight,delay:rising ? .068 : .018,bend:heavy ? -39 : -pitch*.21}
    ];
  if (impact) {
    // Glass rings after the initial contact. Wood and iron answer with a
    // shorter second knock, while water leaves a rising bubble behind.
    const resonance = impactResonance[material.shape];
    if (resonance) {
      const [ratio,delay,duration,bend] = resonance;
      const frequency = pitch*ratio;
      tones.push({frequency,delay,duration,bend:frequency*bend,wave:'sine',gain:.048});
    }
  }
  return {
    tones,
    noise:{duration:heavy ? .102 : rising ? .055 : .038,gain:(impact ? .105 : .065)*weight,cutoff:material.cutoff}
  };
}

// Frequency ratio, onset, decay and fractional pitch bend.
const impactResonance = {
  shard:[2.72,.024,.18,-.035], spark:[2,.018,.13,-.09],
  splinter:[.68,.026,.072,-.45], leaf:[.84,.038,.075,-.35],
  drop:[1.45,.048,.12,.58], ember:[.63,.035,.14,-.5],
  wisp:[1.5,.055,.21,.14]
};

export function skillChargeRecipe(ability, level) {
  const {material} = skillFeedback(ability);
  const ratio = level >= 2 ? 1.5 : level ? 1.25 : 1;
  const pitch = material.frequency * ratio;
  return {tones:[
    {frequency:pitch*.72,wave:material.wave,duration:.12,gain:.065,bend:pitch*.28},
    {frequency:pitch*(level >= 2 ? 2 : 1.5),wave:'sine',delay:.045,duration:.16,gain:.045,bend:0}
  ]};
}
