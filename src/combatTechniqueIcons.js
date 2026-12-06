import {VAMPIRE_ICON_PATHS} from './vampireData.js';
import { COMBAT_EXPANSION_ABILITIES, CLASS_COMBAT_PALETTES } from './combatExpansionData.js';
import { LEGACY_SKILL_ART,SHARED_SKILL_PALETTES } from './skillArtProfiles.js';
import {ACTIVE_SKILL_ICON_DETAILS} from './activeSkillIconDetails.js';
import {SUBCLASSES} from './subclassData.js';
import {supportProgression} from './supportProgression.js';
import {ICON_FRAME_PATH,ICON_BEVEL_PATH,ICON_BADGE_PATH,SKILL_ROLE_MARKS,skillIconSvg} from './skillIconStyle.js';

// Original vector silhouettes designed for 24–48 px HUD use. Each technique
// has its own geometry rather than a shared icon recolored by class.
export const TECHNIQUE_ICON_PATHS = {
  wayfarerSweep:'M7 34Q23 12 41 16M6 40Q25 25 42 25M11 15L17 10L22 15',
  wayfarerRay:'M7 36L40 10M9 27L17 19M27 28L38 20M32 9L41 8L41 17',
  wayfarerAid:'M24 8V29M14 18H34M7 30L15 38H33L41 30M15 38L24 43L33 38',
  chain:'M7 30L17 20M23 26L33 16M13 24C3 14 15 4 24 13L31 20C41 30 29 42 20 33ZM28 9L39 9L39 20',
  litany:'M13 8L35 8L38 28L24 40L10 28ZM24 12L24 31M17 21L31 21M5 36L12 32M43 36L36 32',
  debt:'M24 6C24 6 10 22 10 28A14 14 0 0 0 38 28C38 22 24 6 24 6ZM18 31L24 37L31 29M6 15L13 18M42 15L35 18',
  mandate:'M24 6L29 16L40 17L32 25L34 37L24 31L14 37L16 25L8 17L19 16ZM21 21L27 27M27 21L21 27',
  tether:'M7 37L22 22L37 7L40 14L33 13L35 21L29 19M8 30Q5 15 16 12Q29 10 22 23Q17 32 13 40',
  ricochet:'M8 35L28 9L38 13L17 40ZM20 25L28 29M33 25Q44 32 34 40M34 40L39 33M34 40L42 40',
  deadfall:'M8 7L40 7L40 17L8 17ZM14 17L14 31M34 17L34 31M8 34L40 34L35 41L13 41ZM24 20L24 29M20 25L24 29L28 25',
  execution:'M24 7L24 41M7 24L41 24M14 11L34 37M34 11L14 37M17 17L31 17L31 31L17 31Z',
  vault:'M8 33Q12 6 33 12M33 12L27 7M33 12L26 17M17 24L28 28L23 40M28 28L40 32M15 22L10 17',
  host:'M14 9C5 10 7 28 13 29L10 38L19 32L21 17C21 11 18 9 14 9ZM34 9C25 10 27 28 33 29L30 38L39 32L41 17C41 11 38 9 34 9ZM12 17L14 17M32 17L34 17',
  urn:'M16 7L32 7L29 14L34 21L33 36L24 42L15 36L14 21L19 14ZM14 21L34 21M20 25L24 29L20 34M37 14L42 8M8 17L4 12',
  ghostwalk:'M29 6C15 5 14 18 18 22L10 38L22 33L29 41L34 24C39 16 38 8 29 6ZM25 15L28 15M7 20L15 20M4 27L13 27M4 34L9 34',
  echo:'M15 11L24 6L33 11L33 29L24 37L15 29ZM19 19L22 19M27 19L30 19M20 28L28 28M7 15L7 34L14 41M41 15L41 34L34 41',
  briarstride:'M5 34Q17 12 42 16M9 29L7 21M17 21L18 10M27 16L31 6M35 16L41 24M6 40L19 35L27 40L40 32',
  seed:'M24 8C10 10 6 29 17 36L24 42L31 36C42 29 38 10 24 8ZM24 14L24 34M13 23L22 27M35 23L27 29M5 8L11 13M43 8L37 13',
  thornstorm:'M24 5L18 19L24 16L19 31L27 26L25 42M6 15L11 25L15 18M35 18L38 29L44 21M7 38Q24 30 41 38M16 8L13 14M33 8L36 14',
  bloom:'M24 25L24 41M24 34L14 30M24 37L35 31M24 8L29 16L38 12L35 22L42 27L31 29L27 38L21 29L9 29L15 22L11 13L21 16ZM20 22L28 22L24 27Z',
  maelstrom:'M8 27C5 10 35 3 40 21C46 38 14 43 11 30C8 18 30 12 33 22C36 31 20 34 18 26C17 21 26 19 27 25M5 34L13 40M35 7L43 14',
  undertow:'M6 12Q18 23 40 12M6 23Q18 34 40 23M6 34Q18 45 40 34M32 8L40 12L33 17M32 19L40 23L33 28',
  pressure:'M5 38L36 7L42 6L41 13L11 43ZM13 30L20 31M20 22L27 24M6 26L13 23M25 42L28 34',
  mirror:'M12 8Q24 4 36 8L36 40Q24 44 12 40ZM18 13Q31 17 20 23Q9 30 29 35M4 24L10 24M38 24L44 24',
  dawnstep:'M6 34L19 21L16 17L27 14L39 6L35 20L29 31L25 28L13 42ZM34 29L43 29M35 35L40 40',
  halo:'M10 24A14 14 0 1 1 38 24A14 14 0 1 1 10 24M24 3L28 10L24 13L20 10ZM45 25L38 29L35 25L38 21ZM24 45L20 38L24 35L28 38Z',
  pillar:'M17 8L31 8L29 35L19 35ZM10 39L38 39M24 3L24 8M5 16L12 18M43 16L36 18M7 31L13 28M41 31L35 28',
  overexposure:'M9 24L24 8L39 24L24 40ZM17 24A7 7 0 1 1 31 24A7 7 0 1 1 17 24M24 2L24 6M24 42L24 46M2 24L6 24M42 24L46 24',
  conduit:'M24 5L13 21L25 18L17 41L36 21L25 25L34 5M9 25L5 36M39 10L44 16M30 33L42 39',
  fracture:'M11 7L21 20L14 30L21 41M35 7L26 18L34 30L26 41M4 22L12 22M36 24L44 24M20 26L28 22',
  angle:'M8 36L13 9L23 27L39 13L35 40ZM13 9L35 40M8 36L39 13M4 37L10 42M37 6L43 12',
  orbit:'M5 28Q5 7 25 8Q46 7 42 29Q40 43 20 40M10 20L17 24L12 31L7 26ZM30 10L38 14L34 23L27 18ZM28 31L35 36L28 43L22 37Z'
};
const cachedPaths=new Map();
const morphMarkup=new Map();
const techniqueSubjects=new Map(COMBAT_EXPANSION_ABILITIES.map(ability=>[ability.id,TECHNIQUE_ICON_PATHS[ability.effectProfile]]));
const dedicatedPaths={
  orvanePeal:'M22 4H26V9M9 29Q15 22 15 16A9 9 0 0 1 33 16Q33 22 39 29V33H9ZM18 34Q24 43 30 34M5 18L9 20M39 20L43 18',
  orvaneVigil:'M9 22H21V17H27V22H39V37H9ZM24 4V13M17 9L20 13M31 9L28 13M16 26V33M32 26V33'
};
const accents = {
  oathkeeper:'#ffd681',fellhunter:'#eda471',gravecaller:'#a8a9ff',thornbinder:'#e9b472',
  waverider:'#71eed6',lightbringer:'#f8bd7b',eldritch:'#f6a1bf',vampire:'#ff8295',
  cambion:'#ffbb75',nephilim:'#bde6f0',healing:'#ff9789',taunting:'#f7bf79',grimoire:'#c9b1ef',
  cryomancer:'#77e7ff',sunken:'#58dddf',holyknight:'#f5bd72',sinner:'#f08481',
  acolyte:'#a6e3d5',deathknight:'#bfadf7',fae:'#e8a9fa',petalknight:'#ff9e78',
  sunscorched:'#ffc477',dawnblade:'#acdcf7',bloodhound:'#e6bb6f',hellstalker:'#ffad83',
  shared:'#e8c887'
};
const formMarks={
  cryomancer:'M7 0V14M1 3L13 11M1 11L13 3',
  sunken:'M1 4Q7 0 13 4M2 8L7 12L12 8M7 2V8',
  holyknight:'M7 1V12M2 5H12M3 12H11',
  sinner:'M2 1L6 6L3 9L9 14M10 2L8 6L13 9',
  acolyte:'M3 12V6Q7 0 11 6V12L8 10L7 13L6 10ZM5 7H6M8 7H9',
  deathknight:'M2 2L7 5L12 2L11 10L7 13L3 10ZM5 7H9',
  fae:'M7 7Q0 0 1 7L6 9Q1 13 5 13L7 9L9 13Q13 13 8 9L13 7Q14 0 7 7Z',
  petalknight:'M7 1L12 4V8L7 11L2 8V4ZM5 5H9L7 8M7 11V14',
  sunscorched:'M7 1V3M7 11V13M1 7H3M11 7H13M7 4L10 7L7 10L4 7Z',
  dawnblade:'M2 11L10 2L12 1L11 5L5 12M2 8L6 12',
  bloodhound:'M1 3L4 5L7 3L10 5L13 3L11 10L7 13L3 10ZM5 8L7 10L9 8',
  hellstalker:'M7 1Q7 5 11 6Q14 11 7 13Q1 12 3 8L5 5L6 8Z',
  rupturingLance:'M1 11L12 2M6 5L10 5L8 9M11 9L13 11',
  crimsonTether:'M2 11C6 11 3 3 9 3L13 5M9 1L13 5L10 8',
  tidalReversal:'M13 10C9 15 0 10 3 5L7 3M3 1L7 3L6 7',
  scarletTempest:'M2 9Q2 3 9 3Q14 4 11 9Q8 13 5 8',
  bloodstalker:'M1 3L6 6L7 4L8 6L13 3L11 9L8 8L7 12L6 8L3 9Z',
  dreadwing:'M1 1L6 7L7 3L8 7L13 1V10L9 8L7 13L5 8L1 10Z',
  sovereignBlood:'M1 4L4 7L7 1L10 7L13 4L12 11H2Z',
  elderPredator:'M1 2L4 8L7 11L10 8L13 2M3 11L5 13M11 11L9 13'
};
const morphSubjects={
  'oathkeeperOathStrike:holyknight':'M19 6H35L39 15L34 22H27L17 40L11 37L21 20H16L12 14ZM19 11H32M22 16H34M14 30L19 33',
  'oathkeeperOathStrike:sinner':'M24 5L29 16L24 34L19 16ZM17 21H31M7 12L12 17M38 12L33 17M4 25Q7 38 24 41Q40 37 44 25M9 28L14 24M39 28L34 24',
  'oathkeeperDivineLeap:sinner':'M13 29Q23 10 38 14M33 9L39 14L33 19M5 36L10 34L12 28L15 34L20 37L14 38L11 42L10 38ZM28 24L33 21L35 15L38 21L44 24L38 26L35 30L33 26Z',
  'oathkeeperHallowedBlades:sinner':'M5 19L10 10L13 19L11 28M15 16L20 5L23 16L21 24M25 16L29 5L33 16L30 27M35 20L39 12L43 21L40 30M6 23L14 25M16 20L24 22M25 22L34 24M35 25L44 28M8 34Q22 43 39 33',
  'thornbinderBriarHook:fae':'M5 31L41 9L36 18L41 9L30 9M6 40L27 27L23 34M9 20L22 11L19 17',
  'thornbinderBriarHook:petalknight':'M10 12L27 7L40 14L34 32L24 39L12 30ZM24 14L30 17L29 23L24 27L18 23V17ZM6 26H12M33 33L42 37',
  'thornbinderRosebiteBurst:fae':'M25 19Q12 1 8 13L15 25L9 34Q18 37 25 25Q32 37 41 34L35 25L42 13Q38 1 25 19ZM25 15V31M4 15L7 16M38 38L43 42',
  'thornbinderRosebiteBurst:petalknight':'M7 36L29 9L38 5L37 13L14 42M12 30L21 37M20 20L36 17L43 23L39 35L31 41L23 34ZM30 24L36 22L39 27L34 32L29 29Z',
  'thornbinderThornLash:fae':'M25 14Q14 1 12 10L19 19L13 26Q21 28 25 19Q29 28 37 26L31 19L38 10Q36 1 25 14ZM7 24L12 22M8 34L18 30M25 36L34 31',
  'thornbinderSummonThornlings:fae':'M3 20L9 16L15 20L13 30L9 34L5 30ZM24 16Q13 5 17 20L24 24L31 20Q35 5 24 16ZM33 30L36 20L40 23L44 18L45 29L40 34ZM9 21V28M24 16V28M37 29L42 26M18 36L24 32L30 36L24 41Z',
  'thornbinderLivingBriar:fae':'M19 16Q6 4 5 15L13 22L8 31Q16 32 19 22Q22 32 30 31L25 22L33 15Q32 4 19 16ZM33 7L37 4L42 8L37 12ZM33 23L37 19L42 23L38 27',
  'thornbinderLivingBriar:petalknight':'M9 16L24 8L39 16L37 27L24 39L11 27ZM24 15L31 19L30 26L24 30L18 26L17 19ZM20 21L26 20L27 24L23 26',
  'thornbinderThornstorm:fae':'M6 33Q23 42 42 32M15 18L21 14L26 18L25 24L21 27L16 24ZM28 11L33 6L39 10L37 16L32 17ZM21 27V35M33 17V28M9 22L13 25L12 30L7 31L4 27Z',
  'hydromancerWaterTorrent:cryomancer':'M5 36L19 25L24 24L32 14L43 10L37 21L27 25L20 33L5 36ZM17 13V22M13 17H21M32 33V41M28 37H36',
  'hydromancerWellspring:cryomancer':'M5 35L13 28L15 18L20 23L24 6L29 23L34 17L35 28L43 35Q25 43 5 35ZM16 31L24 27L32 31M24 14V25M9 13L13 17M35 9L31 14',
  'hydromancerMendingCurrent:cryomancer':'M7 25L13 15L22 20L22 7H28V20L37 15L42 25L32 29L28 38H22L18 29ZM25 18V30M19 24H31M10 33L15 38M37 33L32 39',
  'summonLich:acolyte':'M25 6Q13 6 13 20L9 38L19 32L25 40L29 32L39 38L35 19Q35 6 25 6ZM18 16H21M29 16H32M22 26H29',
  'summonLich:deathknight':'M9 8L16 13H31L39 8L35 30L24 39L13 30ZM17 20H21M27 20H31M11 34L5 39M36 33L42 38',
  'waveriderSummonReefGolem:cryomancer':'M16 10L24 5L31 10L35 6L41 13L43 25L36 30L37 39H27L24 33L20 39H10L11 30L5 25L7 13L12 6ZM19 18L24 23L29 18M7 13L16 21L12 6M41 13L33 21L35 6',
  'waveriderSummonSeaNymph:cryomancer':'M15 15L17 7L22 10L26 4L30 10L35 7L34 15L29 22L31 27L40 18M24 19Q17 24 13 30L22 33L17 39L29 42L37 37L30 33M12 16L6 21L11 24',
  'hydromancerRiptideStep:sunken':'M4 33Q10 10 32 12Q43 13 41 23Q37 32 27 31Q20 29 24 23Q27 20 31 22M9 40Q19 34 25 35M33 8L42 13L37 18',
  'hydromancerRiptideStep:cryomancer':'M7 36Q18 27 35 26L41 20L43 27L38 31Q21 31 12 41ZM14 30L14 20L23 12L22 27M26 26L31 19L34 9M38 6V16M34 9L42 13',
  'sanguineLance:rupturingLance':'M7 39L38 8L43 6L41 13L21 31M8 27L15 26L17 19L22 21L28 14M38 25L43 22M32 32L34 38',
  'sanguineLance:crimsonTether':'M10 35Q10 14 23 19Q32 23 28 29Q24 35 19 31M25 20Q26 7 38 11L44 17M10 35L5 39',
  'crimsonTide:tidalReversal':'M6 30Q16 8 40 12L34 20M39 13L32 7M9 31Q18 21 30 25Q36 29 28 34L24 38',
  'crimsonTide:scarletTempest':'M9 30Q9 9 31 8Q46 13 38 28Q28 42 14 33M16 27Q21 17 30 19Q34 23 29 27M8 14L3 18',
  'callBatBeast:bloodstalker':'M7 10L17 17L21 13L24 19L27 13L31 17L41 10L38 28L32 24L27 34L24 40L21 34L16 24L10 28ZM17 20L21 23M31 20L27 23M22 27L24 33L26 27',
  'callBatBeast:dreadwing':'M5 7L16 13L23 20L32 13L43 7L41 31L32 27L24 38L16 27L7 31ZM7 11L12 22L16 19M41 11L36 22L32 19M19 25H22M26 25H29',
  'royalBatBeast:sovereignBlood':'M8 10L17 15L24 6L31 15L40 10L37 24L33 28L30 39H18L15 28L11 24ZM15 17L24 22L33 17M19 30L24 34L29 30',
  'royalBatBeast:elderPredator':'M10 11L17 16L24 12L31 16L38 11L36 26L29 38H19L12 26ZM17 20L21 24M31 20L27 24M18 28L22 34L24 30L27 34L30 28M6 29L10 37M42 29L38 37'
};
const roleById={
  healing:new Set(['orvaneVigil','wayfarerAid','fellhunterFieldDressing','oathkeeperLastRite','thornbinderLivingBriar','hydromancerMendingCurrent','hydromancerWellspring']),
  movement:new Set(['oathkeeperDivineLeap','fellhunterGrapplingHook','hydromancerRiptideStep','voidstepBurst','nightwingStep']),
  defense:new Set(['block','guard','briarWard','ironOath','oathkeeperLitanyOfIron','oathkeeperConsecratedGround',
    'oathkeeperBulwarkOfLight','hydromancerBubbleWard','lightbringerPrismGuard','lightbringerHaloAegis','seraphicAegis']),
  support:new Set(['lightbringerFirstSunrise','fellhunterExecutionWindow']),
  control:new Set(['fellhunterDeadfall','fellhunterBearTrap','fellhunterCaltrops','fellhunterSmokeBomb','lightbringerHaloBrand','thornbinderBramblePatch','thornbinderRootPrison','hydromancerDrowningPressure'])
};

export function skillIconPalette(theme, palette) {
  return [...palette, accents[theme] || accents.shared];
}

export function getAbilityIconRole(ability) {
  if (ability.summonType || ability.role==='summon') return 'summon';
  if (ability.role==='transformation') return 'transform';
  const form = ability.subclassId && !ability.sunkenBase;
  if (ability.mobilityProfile || ability.role==='mobility' || (form && ['dash','retreat'].includes(ability.subclassMode))) return 'movement';
  if (form) {
    if (ability.id==='thornbinderRosebiteBurst') return ability.subclassId==='fae' ? 'support' : 'damage';
    if (ability.id==='thornbinderBriarHook') return 'damage';
    if (supportProgression(ability)==='healing') return 'healing';
    if (ability.id==='oathkeeperLitanyOfIron') return ability.subclassId==='holyknight' ? 'defense' : 'damage';
    if (['ward','retaliation'].includes(ability.subclassMode)) return 'defense';
    if (ability.subclassMode==='empower') return 'support';
    if (['mark','trap'].includes(ability.subclassMode) || ['root','slow','pull','chill'].includes(ability.subclassSecondary) && ability.subclassMode==='field') return 'control';
    if (ability.subclassMode) return 'damage';
  }
  for (const [role, ids] of Object.entries(roleById)) if (ids.has(ability.id)) return role;
  if (ability.damageReduction || ability.role==='defence') return 'defense';
  if (['buff','support'].includes(ability.role)) return 'support';
  if (ability.role==='control') return 'control';
  return 'damage';
}

export function getAbilityIconRoleLabel(ability) {
  return SKILL_ROLE_MARKS[getAbilityIconRole(ability)].label;
}

export function getAbilityIconPath(ability) {
  const id=ability?.id, form=ability?.subclassId || ability?.vampireMorph;
  return morphSubjects[`${id}:${form}`] || dedicatedPaths[id] || VAMPIRE_ICON_PATHS[id] ||
    LEGACY_SKILL_ART[id]?.path || techniqueSubjects.get(id) || TECHNIQUE_ICON_PATHS[ability?.effectProfile] || null;
}
export function getAbilityIconPalette(ability) {
  const sub=SUBCLASSES[ability?.subclassId];
  const theme=sub?.id || (ability?.vampire ? 'vampire' : ability?.classId ||
    ({hellfireBrand:'cambion',seraphicAegis:'nephilim'})[ability?.id] || ability?.tree);
  const palette=sub?.colors || (ability?.vampire?['#c74c6b','#f6c1c7','#32182c']:null) ||
    SHARED_SKILL_PALETTES[ability?.id] || CLASS_COMBAT_PALETTES[ability?.classId] || ['#b9b19a','#f5ecd5','#393c3e'];
  return skillIconPalette(theme, palette);
}
export function getAbilityIconArt(ability) {
  const path=getAbilityIconPath(ability);
  if(!path)return null;
  const form=ability.subclassId || ability.vampireMorph;
  const dedicated=morphSubjects[`${ability.id}:${form}`];
  // The final stroke on a redrawn subject is its material or magic detail.
  return {path, detailPath:dedicated ? dedicated.slice(dedicated.lastIndexOf('M')) : ACTIVE_SKILL_ICON_DETAILS[ability.id],
    palette:getAbilityIconPalette(ability), role:getAbilityIconRole(ability), formPath:formMarks[form]};
}
export function techniqueIconMarkup(ability) {
  if(!getAbilityIconPath(ability))return null;
  const form=ability.subclassId || ability.vampireMorph;
  const role=getAbilityIconRole(ability);
  const attributes=` class="technique-icon" data-skill-role="${role}" aria-hidden="true"`;
  if(!form)return `<img${attributes} src="assets/combat-icons/${ability.id}.svg" alt="">`;
  const key=`${ability.id}:${form}`;
  if(!morphMarkup.has(key))morphMarkup.set(key,skillIconSvg(getAbilityIconArt(ability),attributes));
  return morphMarkup.get(key);
}
export function drawTechniqueIcon(ctx,ability,x,y,size) {
  const art=getAbilityIconArt(ability);if(!art || typeof Path2D==='undefined')return false;
  const [edge,light,dark,accent]=art.palette;
  const shape=path=>{if(!cachedPaths.has(path))cachedPaths.set(path,new Path2D(path));return cachedPaths.get(path);};
  const fill=(path,color)=>{ctx.fillStyle=color;ctx.fill(shape(path));};
  const stroke=(path,color,width)=>{if(!path)return;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(shape(path));};
  ctx.save();ctx.translate(x,y);ctx.scale(size/48,size/48);
  fill(ICON_FRAME_PATH,'#11181d');stroke(ICON_FRAME_PATH,edge,1);
  ctx.globalAlpha*=.58;fill('M2 2H46V46H2Z',dark);ctx.globalAlpha/=.58;
  ctx.globalAlpha*=.27;fill(ICON_BEVEL_PATH,edge);ctx.globalAlpha/=.27;
  ctx.lineJoin='round';ctx.lineCap='round';
  ctx.save();ctx.translate(2.5,1.5);ctx.scale(.82,.82);
  stroke(art.path,'#11161a',6);stroke(art.path,light,2.8);
  stroke(art.detailPath,'#11161a',4.8);stroke(art.detailPath,accent,2.7);
  ctx.restore();
  if(art.formPath){ctx.save();ctx.translate(4,33);ctx.scale(.8,.8);stroke(art.formPath,accent,2.1);ctx.restore();}
  fill(ICON_BADGE_PATH,'#10171d');stroke(ICON_BADGE_PATH,edge,1);
  ctx.translate(31.4,30.7);
  const mark=SKILL_ROLE_MARKS[art.role];
  if(mark.fill)fill(mark.path,mark.color||accent);else stroke(mark.path,mark.color||accent,1.8);
  ctx.restore();return true;
}
export { COMBAT_EXPANSION_ABILITIES };
