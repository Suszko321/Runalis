import {getClassDefinition,getCoreSkills} from './classData.js';
import {ABILITY_GAMEPAD_LABELS} from './abilityBindings.js';
import {getClassAffinities} from './progressionProfiles.js';
import {ITEMS,getAbilityById} from './data.js';
import {informationLabel} from './uiInformation.js';
import {SUBCLASSES,CLASS_SUBCLASSES} from './subclassData.js';
import {getAbilityMorphOptions,MORPH_MASTERY_LEVELS} from './abilityMorphSystem.js';
import {subclassIconMarkup} from './subclassArt.js';

const html=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const EMBLEMS={
  classless:'M5 3L25 23M3 5L23 25M5 19L13 27M3 29L9 23M19 5L27 13M23 9L29 3',
  gravecaller:'M12 29L19 3M8 5Q24 0 29 17Q22 9 8 5M15 21L21 23',
  thornbinder:'M16 30V5M16 22L6 15L3 7M16 17L25 11L29 3M16 9L10 3M6 15L3 19M25 11L28 16',
  waverider:'M16 2Q4 16 5 22Q7 30 16 30Q26 30 27 22Q28 16 16 2ZM4 21Q10 16 16 21Q23 26 28 20M11 13L8 19',
  lightbringer:'M16 7L24 16L16 25L8 16ZM16 1V4M16 28V31M1 16H4M28 16H31M4 4L7 7M25 25L28 28M4 28L7 25M25 7L28 4',
  oathkeeper:'M5 4H27L25 21L16 30L7 21ZM16 8V23M10 15H22',
  fellhunter:'M6 3Q27 16 6 29L12 16ZM3 16H29M24 11L29 16L24 21',
  eldritch:'M3 16Q16 0 29 16Q16 32 3 16ZM16 9L21 16L16 23L11 16ZM7 3L11 8M25 29L21 24M25 3L21 8M7 29L11 24'
};
const STYLE={
  classless:'A weapon-focused challenge start. Learn scrolls and ordinary disciplines, without a class tree or passive.',
  gravecaller:'Command skeletons and learn a separate lich summon while attacking with necrotic magic.',
  thornbinder:'Slow enemies with vines and plant summons. Outlast them with healing growth.',
  princess:'Channel butterfly barrages, travel with three Fae spirits, and heal allies in a moving Thornstorm.',
  waverider:'Soak enemies for stronger water attacks. Fight with torrents, mobility and wards.',
  lightbringer:'Aim radiant beams through groups; build Lumens for stronger blasts and shields.',
  oathkeeper:'Hold the front line with shields, holy melee attacks and protective magic.',
  fellhunter:'Set traps, expose enemies and punish them with bows, blades and gadgets.',
  eldritch:'Channel red-black lightning, move through void rifts and summon a horror. Sustained channels can drain health.'
};
const PASSIVES={
  gravecaller:'Enemy kills restore Spirit. Necrotic Bolt and summon attacks steal life within shared healing limits.',
  thornbinder:'Thorn wounds slow enemies and give nearby allies modest regeneration.',
  waverider:'Water skills build Flow; at three stacks, your next water skill is empowered.',
  lightbringer:'Radiant hits build up to three Lumens for stronger beams, blasts and shields.',
  oathkeeper:'Blocks, hits taken and melee build Conviction for stronger smites, heals and shields.',
  fellhunter:'Dodge and tools empower melee or ranged attacks; Exposed foes take stronger hits.',
  eldritch:'Channeled lightning scales with Spirit; strong positioning helps sustained attacks.'
};
const PLAYSTYLE={
  classless:['Flexible weapons','No class tree or passive'],
  gravecaller:['Undead allies / Spirit scaling','Setup / summon positioning'],
  thornbinder:['Control / sustained damage','Low burst / area placement'],
  princess:['Ranged damage / mobility / summon support','Relies on spacing and Spirit'],
  waverider:['Mobility / sustain','Attack rhythm / Spirit costs'],
  lightbringer:['Beams / shields','Aim / exposed while channeling'],
  oathkeeper:['Durability / close combat','Slower pace / short reach'],
  fellhunter:['Traps / burst windows','Preparation / spacing'],
  eldritch:['Mobility / horror summons','Aim / health-draining channels']
};
// Each theme remains an optional skill form. The final tree calling rewards specialization.
const MORPH_COPY={
  cryomancer:'Slow, freeze and shatter foes. Frost wards protect allies.',
  sunken:'Chain water hits to build Depth and raise damage.',
  holyknight:'Build Resolve through melee and blocks. Spend it on finishers or healing.',
  sinner:'Defeat living foes to build Sin for wider, harder-hitting blasts.',
  acolyte:'Gather Soul Fragments to heal allies and command undead.',
  deathknight:'Drain life in melee and retaliate with death rites.',
  fae:'Mobile ranged damage, butterfly healing and three Fae spirits.',
  petalknight:'A melee knight who guards with roses and reflects damage with thorns.',
  sunscorched:'Build Heat with beams and bursts for stronger burns.',
  dawnblade:'Close in with light-blade combos and quick parries.',
  bloodhound:'Stack Bleed and Poison while vaulting, trapping and shooting.',
  hellstalker:'Slip through rifts and build Embers for burst damage.'
};

export function creatorClassEmblem(id){
  return `<svg class="creator-insight-class-emblem" viewBox="0 0 32 32" aria-hidden="true"><path d="${EMBLEMS[id]||EMBLEMS.classless}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter"/></svg>`;
}
export function creatorClassInformationHtml(option,gear={},startingSubclass=null){
  if(!option)return '';
  const baseClassId=option.baseClassId||option.id;
  const definition=getClassDefinition(baseClassId);
  const kit=Object.values(gear).map(id=>ITEMS[id]?.name||id).join(' / ');
  const firstCore=getCoreSkills(option.id)[0];
  const signatureId=firstCore?.id;
  const signature=getAbilityMorphOptions({classId:baseClassId,startingSubclass},signatureId).find(form=>form.selected)?.ability||getAbilityById(signatureId);
  const affinities=getClassAffinities({classId:baseClassId}).map(informationLabel).join(' / ');
  const morphs=CLASS_SUBCLASSES[baseClassId]||[];
  const health=option.id==='gravecaller'?'Health -12% vs base':option.id==='oathkeeper'?'Health +16% vs base':null;
  const passive=definition?.passive;
  const [strength,tradeoff]=PLAYSTYLE[option.id];
  return `
    <header class="creator-insight-dossier-header" style="--class-color:${html(option.color)}">
      <div class="creator-insight-class-seal">${creatorClassEmblem(baseClassId)}</div>
      <div><h2>${html(option.name)}</h2><p>${html(option.role)}</p></div>
    </header>
    <div class="creator-insight-dossier" aria-label="Class details" style="--class-color:${html(option.color)}">
      <section class="creator-insight-core-info">
        <p class="creator-insight-class-identity"><span>${html(STYLE[option.id])}</span>${startingSubclass?`<span class="creator-insight-current-form">${html(MORPH_COPY[startingSubclass])}</span>`:''}</p>
        <div class="creator-insight-facts-grid">
          <section class="creator-insight-fact creator-insight-starting-kit"><h3>Starts with</h3><p>${html(kit)}</p>${signature ? `<p>First Core Skill · ${html(signature.name)} · Lv ${firstCore.level} · ${ABILITY_GAMEPAD_LABELS[firstCore.slot]}</p>` : ''}</section>
          <section class="creator-insight-fact creator-insight-passive-card"><h3>${passive?html(passive.name):'Classless'}</h3><p>${html(PASSIVES[baseClassId]||'No class passive. Train ordinary disciplines and learn scroll skills freely.')}</p></section>
          <section class="creator-insight-fact creator-insight-training"><h3>+25% XP</h3><p>${html(affinities)}</p><small>Training bonus only.</small>${health?`<p class="creator-insight-health-note">${html(health)}</p>`:''}</section>
        </div>
        <div class="creator-insight-playstyle-row"><p><b>Strengths</b> ${html(strength)}</p><p><b>Tradeoffs</b> ${html(tradeoff)}</p></div>
      </section>
      <section class="creator-insight-morph-overview" aria-label="Subclass themes and skill morphs">
        <div class="creator-insight-morph-heading"><h3>Subclass morphs</h3><p class="creator-insight-morph-explainer">${option.baseClassId?'Skills with a Fae form default to it when learned.':morphs.length?"Each skill's mastery unlocks alternate forms in Abilities.":'Original skills'}</p></div>
        ${morphs.length&&!option.baseClassId?`<p class="creator-insight-original" ${startingSubclass?'':'data-starting-form'}><b>Original</b> <span class="creator-insight-mastery-badge">${startingSubclass?'Mastery 5':'Ready when learned'}</span><span class="creator-insight-morph-description"> · Standard class techniques.</span></p>`:''}
        ${morphs.length?`
        <div class="creator-insight-morph-cards">${morphs.map((id,index)=>{
          const family=SUBCLASSES[id];
          return `<article class="creator-insight-morph-card" data-creator-morph-theme="${html(id)}" ${startingSubclass===id?'data-starting-form':''} style="--morph-color:${family.colors[0]}">
            <div class="creator-insight-morph-emblem">${subclassIconMarkup(id)}</div>
            <div class="creator-insight-morph-title"><h4>${html(family.name)}</h4><span class="creator-insight-mastery-badge">${startingSubclass===id||option.baseClassId&&id==='fae'?'Ready when learned':`Mastery ${startingSubclass?10:MORPH_MASTERY_LEVELS[index]}`}</span></div>
            <p class="creator-insight-morph-description">${html(MORPH_COPY[id])}</p>
          </article>`;
        }).join('')}</div>`:`<p class="creator-insight-morph-explainer">${option.id==='classless'?'No subclass morphs. Build your playstyle with weapons, gear and learned scrolls.':'No subclass morphs. Eldritch uses its original lightning, void and horror skills.'}</p>`}
      </section>
    </div>`;
}
