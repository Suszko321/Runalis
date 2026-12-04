import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ABILITIES,getAbilityById} from '../src/data.js';
import {getAbilityIconArt,getAbilityIconRole,techniqueIconMarkup} from '../src/combatTechniqueIcons.js';
import {getAbilityMorphOptions} from '../src/abilityMorphSystem.js';
import {hudArtIcon} from '../src/artIcons.js';
import {SKILL_TREE_NODES} from '../src/skillTreeSystem.js';
import {getPassiveIconArt,skillTreeIconMarkup} from '../src/skillTreeIconArt.js';
import {SKILL_ROLE_MARKS,skillIconSvg} from '../src/skillIconStyle.js';

const unique=new Map();
const roles=new Set();
function verifyArt(id,art,asset) {
  const svg=skillIconSvg(art);
  assert.equal(new Set(art.palette).size,4,id+' needs a distinct accent');
  assert.ok(SKILL_ROLE_MARKS[art.role],id+' needs a role');
  assert.ok(!unique.has(svg),`${id} duplicates ${unique.get(svg)}`);
  unique.set(svg,id);roles.add(art.role);
  if(asset)assert.equal(readFileSync(asset,'utf8'),svg,id+' asset is out of date');
}

let morphs=0;
for(const a of ABILITIES){
  verifyArt(a.id,getAbilityIconArt(a),`assets/combat-icons/${a.id}.svg`);
  const player={classId:a.classId,bloodline:{id:a.vampire?'vampire':null},knownAbilities:[a.id],abilityMastery:{[a.id]:{level:10}}};
  for(const form of getAbilityMorphOptions(player,a.id).slice(1)){
    const id=`${a.id}:${form.id}`,art=getAbilityIconArt(form.ability);
    assert.ok(art?.formPath,id+' needs visible form art');
    verifyArt(id,art);
    player.abilityMorphs={[a.id]:form.id};
    assert.equal(hudArtIcon(a.id,'',player),techniqueIconMarkup(form.ability),id+' HUD and preview must match');
    morphs++;
  }
}

let passives=0;
for(const node of Object.values(SKILL_TREE_NODES)){
  if(node.unlocksAbility){
    assert.ok(skillTreeIconMarkup(node).includes(`combat-icons/${getAbilityById(node.unlocksAbility).id}.svg`));
    continue;
  }
  assert.ok(skillTreeIconMarkup(node).includes(`skill-tree-icons/${node.id}.svg`));
  verifyArt(node.id,getPassiveIconArt(node),`assets/skill-tree-icons/${node.id}.svg`);
  passives++;
}

for(const [role,ids] of Object.entries({
  healing:['orvaneVigil','oathkeeperLastRite','fellhunterFieldDressing','hydromancerMendingCurrent'],
  movement:['oathkeeperDivineLeap','gravecallerGhostwalk','fellhunterGrapplingHook','hydromancerRiptideStep','nightwingStep'],
  damage:['orvanePeal','graveSpark','thornbinderBriarHook','hydromancerWaterTorrent'],
  defense:['block','hydromancerBubbleWard','lightbringerPrismGuard'],
  control:['fellhunterBearTrap','thornbinderRootPrison'],
  support:['lightbringerFirstSunrise','bloodFrenzy'],
  summon:['summonLich','waveriderSummonSeaNymph'],
  transform:['royalBatBeast']
}))for(const id of ids)assert.equal(getAbilityIconRole(getAbilityById(id)),role,id);

const fae=abilityId=>getAbilityMorphOptions({classId:'thornbinder'},abilityId).find(form=>form.id==='fae').ability;
const dawn=abilityId=>getAbilityMorphOptions({classId:'lightbringer'},abilityId).find(form=>form.id==='dawnblade').ability;
assert.equal(getAbilityIconRole(fae('thornbinderThornstorm')),'healing');
assert.equal(getAbilityIconRole(dawn('lightbringerSolarVerdict')),'movement');
assert.equal(roles.size,Object.keys(SKILL_ROLE_MARKS).length);
console.log(`PASS ${ABILITIES.length} active icons, ${passives} passive icons and ${morphs} morphs across all ${roles.size} role marks`);
