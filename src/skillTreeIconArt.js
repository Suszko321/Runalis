import {SUBCLASS_ICON_PATHS} from './subclassArt.js';
import {SUBCLASSES} from './subclassData.js';
import {CLASS_COMBAT_PALETTES} from './combatExpansionData.js';
import {LEGACY_SKILL_ART,SHARED_SKILL_PALETTES} from './skillArtProfiles.js';
import {getAbilityIconRole,skillIconPalette,TECHNIQUE_ICON_PATHS} from './combatTechniqueIcons.js';
import {getNodeEngraving} from './skillTreeNodeEngravings.js';
import {getAbilityById} from './data.js';
import {SKILL_ROLE_MARKS} from './skillIconStyle.js';

const disciplines={
  blade:['oathkeeper','oathkeeperOathStrike'],archery:['fellhunter','fellhunterMarkedShot'],
  spirit:['gravecaller','summonLich'],warding:['thornbinder','thornbinderThornLash'],
  hydromancy:['waverider','hydromancerWaterTorrent'],lightbringer:['lightbringer','lightbringerGleamBolt'],eldritch:['eldritch','blackStarPulse'],
  cambion:['cambion','hellfireBrand'],nephilim:['nephilim','seraphicAegis'],vampire:['vampire','crimsonFeast'],
  healing:['healing','thornbinderLivingBriar'],taunting:['taunting','oathkeeperBulwarkOfLight'],
  blunt:['oathkeeper','oathkeeperHeavenbreakerJudgment'],sword:['oathkeeper','fellhunterPracticalStrike'],
  bow:['fellhunter','fellhunterMarkedShot'],staff:['thornbinder','thornbinderLivingBriar'],
  scythe:['gravecaller','M13 43V9Q30 2 42 19Q28 10 13 18'],spiritFocus:['lightbringer','lightbringerPrismGuard'],
  eldritchWeapon:['eldritch',TECHNIQUE_ICON_PATHS.conduit],
  grimoire:['grimoire','M6 9Q15 5 24 11Q33 5 43 9V39Q33 35 24 41Q15 35 6 39ZM24 11V41']
};
const independentPalettes={
  cambion:SHARED_SKILL_PALETTES.hellfireBrand,nephilim:SHARED_SKILL_PALETTES.seraphicAegis,vampire:SHARED_SKILL_PALETTES.crimsonFeast,
  healing:['#a8847d','#f9e2cf','#50383d'],taunting:['#ba9e70','#f4dba7','#554136'],grimoire:['#bda778','#f2e5be','#322c43']
};
const weaponAccents={blunt:'#f6bf6e',sword:'#e9dd9e',bow:'#efbb7a',staff:'#abd077',scythe:'#b3a7f2',spiritFocus:'#92e1ef',eldritchWeapon:'#ed98ab'};

export function getPassiveIconArt(node) {
  const [theme,emblem]=disciplines[node.tree] || disciplines.blade;
  const disciplinePath=LEGACY_SKILL_ART[emblem]?.path || emblem;
  const family=SUBCLASSES[node.expertise?.family];
  const palette=skillIconPalette(family?.id || theme, family?.colors || independentPalettes[theme] || CLASS_COMBAT_PALETTES[theme]);
  if(weaponAccents[node.tree])palette[3]=weaponAccents[node.tree];
  const [path,detailPath,role]=getNodeEngraving(node) || [disciplinePath,'','support'];
  const accent=palette[3];
  const crest=node.expertise ? (family ? SUBCLASS_ICON_PATHS[family.id] : 'M16 2L20 10L30 11L24 19L25 29L16 25L7 29L8 19L2 11L12 10Z') : null;
  const ranks=node.foundationTier ? Array.from({length:node.foundationTier},(_,i)=>`<path d="M${5+i*3.8} 6l1.2 -1.5 1.2 1.5 -1.2 1.5Z" fill="${accent}"/>`).join('') : '';
  const disciplineStamp=`<path d="M4 35H15L18 39L15 45H4Z" fill="#10171d"/><path d="${disciplinePath}" transform="translate(5 34) scale(.24)" fill="none" stroke="${accent}" stroke-width="5.2" stroke-linecap="round"/>`;
  const expertiseSeal=crest?`<path d="M8 32V12L21 5L34 12V30L21 36Z" fill="none" stroke="${accent}" stroke-width="1.3"/><path d="${crest}" transform="translate(10 8) scale(.69)" fill="none" stroke="${palette[1]}" stroke-width="2.7" stroke-linejoin="round"/>`:'';
  const capstone=node.type==='capstone'?`<path d="M6 12V6H12M35 6H42V12" fill="none" stroke="${accent}" stroke-width="2"/>`:'';
  return {path:crest?'':path,detailPath:crest?'':detailPath,palette,role,detail:disciplineStamp+expertiseSeal+ranks+capstone};
}

export function skillTreeIconMarkup(node) {
  const ability=node.unlocksAbility && getAbilityById(node.unlocksAbility);
  const role=treeIconRole(node,ability);
  return `<img class="technique-icon" data-skill-role="${role}" src="assets/${ability?'combat-icons/'+ability.id:'skill-tree-icons/'+node.id}.svg" alt="" aria-hidden="true">`;
}

export function getSkillTreeIconRoleLabel(node) {
  const ability=node.unlocksAbility && getAbilityById(node.unlocksAbility);
  return SKILL_ROLE_MARKS[treeIconRole(node,ability)].label;
}

function treeIconRole(node,ability) {
  return ability?getAbilityIconRole(ability):getNodeEngraving(node)?.[2] || 'support';
}
