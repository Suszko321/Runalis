import {creatorClassEmblem,creatorClassInformationHtml} from './creatorClassInformation.js';
import {isClassAvailable,isPrincess,PRINCESS_CLASS_ID} from './classData.js';
import {CLASS_SUBCLASSES,SUBCLASSES,normalizeStartingSubclass} from './subclassData.js';
import {subclassIconMarkup} from './subclassArt.js';
import {directionalMenuItem} from './menuNavigation.js';
import {APPEARANCE_SHADES} from './appearancePalette.js';
// characterCreator.js
// Runalis character creation flow.
//
// Responsibilities:
// - Keep character appearance options data-driven.
// - Apply selected class and appearance to the player without changing the
//   public hooks used by the rest of the game.

import { renderUI } from './ui.js';
import {installMenuSheets,captureTouchMenuScroll,revealMenuFocus} from './menuSheets.js';
import {
  chooseClass as chooseGameClass,
  CLASS_STARTER_GEAR
} from './gameInteraction.js';
import {CLASS_PREVIEW_DEMOS,createClassPreviewDemo,drawClassPreviewDemo} from './classPreviewAnimation.js';

const CREATOR_SECRET_CODE = 'Sylvester11062';
const PRINCESS_UNLOCK_KEY = 'runalis:creator:princess-unlocked';
const DEFAULT_CLASS_ID = 'gravecaller';
const LEGACY_RED_EYES = {id:'red',name:'Legacy eye colour',value:'#e34b56'};
const CREATOR_HOLD_SECONDS = 0.85;
const CREATOR_HOLD_RESET_MS = 260;
const creatorShrineUrl=new URL('../assets/ui/creator-shrine.webp',import.meta.url).href;
let creatorShrine;

const CREATOR_CLASS_DEFINITIONS = [
    {
      id: 'classless',
      name: 'Classless',
      role: 'Blank Slate / Challenge Start',
      difficulty: 'Very Hard',
      color: '#9facbf',
      origin: 'No order, no bloodline calling, no formal training',
      caravanReason: 'Travels because there is nowhere safer to stand, and because ordinary people still have to survive the same roads as heroes.',
      identity: 'A regular person with no class power. Classless characters have no class tree or passive. Blades and Stamina earn 25% extra XP; scroll and equipment skills remain available.',
      combatStyle: 'Rely on basic weapon attacks, dodging, gear, crafting, gathering, quest rewards, and player skill. Everything is earned the hard way.',
      strengths: ['True blank slate', 'Simple start', 'Challenge option'],
      tradeoffs: ['No class tree or passive', 'No starting active skill', 'Depends on weapons and learned scrolls'],
      startingGear: 'Novice Blade',
      startingAbility: 'No class skills'
    },
    {
      id: 'gravecaller',
      name: 'Gravecaller',
      role: 'Summoner / Necrotic Caster',
      difficulty: 'Moderate',
      color: '#b68cff',
      origin: 'Orrakai mortuary circles and outlaw bone rites',
      caravanReason: 'Travels with the caravan to keep dangerous relics moving and raise a protected bone coterie far from city law.',
      identity: 'A tactician who turns death into a disciplined escort. Gravecallers fight beside equipped skeletons, mark targets with spirit pressure, and win by making the battlefield feel crowded in their favor.',
      combatStyle: 'Build spirit pressure at range, command skeleton gear, and switch between support for the coterie and direct necrotic damage.',
      strengths: ['Persistent allies', 'Strong spirit scaling', 'Good control over priority targets'],
      tradeoffs: ['Needs setup time', 'Skeleton positioning matters', 'Less explosive without prepared coterie gear'],
      startingGear: 'Grave Scythe',
      startingAbility: 'Necrotic Bolt and Raise the Bound Dead'
    },
    {
      id: 'thornbinder',
      name: 'Thornbinder',
      role: 'Control / Sustained Damage / Support',
      difficulty: 'Easy to Moderate',
      color: '#6fae72',
      origin: 'Briar covens, living groves, and caravan hedge-witches',
      caravanReason: 'Joins the caravan to seed living wards through broken lands and study corruption where roots still survive.',
      identity: 'A patient battlefield shaper. Thornbinders lash enemies with vines, plant bramble hazards, soften damage with living growth, and let damage-over-time do quiet work.',
      combatStyle: 'Control space with thorns and roots, sustain allies lightly, and keep enemies slowed while poisons and briars finish the job.',
      strengths: ['Reliable crowd control', 'Steady damage-over-time', 'Flexible support tools'],
      tradeoffs: ['Less burst damage', 'Rewards careful placement', 'Effects are strongest when enemies stay in the kill zone'],
      startingGear: 'Root Staff',
      startingAbility: 'Thorn Lash'
    },
    {
      id: PRINCESS_CLASS_ID,
      baseClassId: 'thornbinder',
      name: 'Princess',
      role: 'Fae Thornbinder / Ranged Summoner',
      color: '#dda6f1',
      hidden: true
    },
    {
      id: 'waverider',
      name: 'Waverider',
      role: 'Mobile Water Caster / Control / Sustain',
      difficulty: 'Easy to Moderate',
      color: '#59d7e8',
      origin: 'Tideglass channels and river-saint martial schools',
      caravanReason: 'Protects the caravan across ruined crossings and searches for old water shrines that can cleanse poisoned roads.',
      identity: 'A fluid caster who moves fights instead of standing still. Waveriders apply Soaked, slip through pressure, and turn water into both momentum and defense.',
      combatStyle: 'Flow between ranged torrents, wave control, mobility, and emergency sustain while keeping enemies off balance.',
      strengths: ['Strong mobility', 'Useful sustain', 'Good area control'],
      tradeoffs: ['Damage depends on rhythm', 'Can spend spirit quickly', 'Less durable when caught without movement tools'],
      startingGear: 'Tideglass Rapier',
      startingAbility: 'Water Torrent'
    },
    {
      id: 'lightbringer',
      name: 'Lightbringer',
      role: 'Ranged Damage / Beam Caster',
      difficulty: 'Moderate',
      color: '#fff1b8',
      origin: 'Sun-vow chapels and lens-bearing pilgrim orders',
      caravanReason: 'Rides with the caravan to burn back corruption where dawn cannot reach and recover broken light relics.',
      identity: 'A radiant channeler built around clear aim and commitment. Lightbringers build Lumens, line enemies up, and carve through groups with a focused Dawncarver beam.',
      combatStyle: 'Tag targets with gleam magic, manage Lumens, then channel radiant beams and shields at the right moment.',
      strengths: ['Strong beam attacks', 'Builds Lumens for stronger spells', 'Nearby ally shielding'],
      tradeoffs: ['Channels can expose you', 'Requires aim and positioning', 'Best damage comes from lining up multiple enemies'],
      startingGear: 'Cracked Dawnlens',
      startingAbility: 'Gleam Bolt'
    },
    {
      id: 'oathkeeper',
      name: 'Oathkeeper',
      role: 'Tank / Melee Bruiser / Holy Area Control',
      difficulty: 'Easy',
      color: '#ffcc66',
      origin: 'Vowforged shield halls and road-warden temples',
      caravanReason: 'Swears to hold the caravan line, protect travelers, and prove that an oath still means something in a failing world.',
      identity: 'A front-line anchor. Oathkeepers survive pressure, punish enemies up close, and create holy space where allies can breathe.',
      combatStyle: 'Close distance, block or absorb punishment, and answer with smites, leaps, and durable holy pressure.',
      strengths: ['High durability', 'Simple combat plan', 'Strong close-range presence'],
      tradeoffs: ['Slower pace', 'Shorter reach', 'Less flexible against spread enemies'],
      startingGear: 'Oathkeeper Mace and Cracked Vow Shield',
      startingAbility: 'Oath Strike'
    },
    {
      id: 'fellhunter',
      name: 'Fellhunter',
      role: 'Traps / Weapon Damage / Mobility',
      difficulty: 'Moderate to Hard',
      color: '#ef8b58',
      origin: 'Border scouts, monster trappers, and ash-road survivalists',
      caravanReason: 'Takes caravan work because the roads are full of things worth hunting, and because people who travel unprepared need someone ruthless nearby.',
      identity: 'A practical survivor who prepares every fight. Fellhunters combine any weapon with traps, throwing blades, hunting handbows, bombs and terrain.',
      combatStyle: 'Prepare a kill zone, kite with tools, punish movement, and use mobility to stay one step ahead.',
      strengths: ['Great trap utility', 'Good burst windows', 'Strong tactical movement'],
      tradeoffs: ['Setup-heavy', 'Less magical defense', 'Punished by poor spacing'],
      startingGear: 'Hunter Bow',
      startingAbility: 'Throwing Daggers'
    },
    {
      id: 'eldritch',
      name: 'Eldritch',
      role: 'Secret / Channeled Horror',
      difficulty: 'Hard',
      color: '#ef4056',
      origin: 'A path that should not be mapped',
      caravanReason: 'The caravan does not fully know what it has invited aboard.',
      identity: 'A forbidden channeler of red-black storms, void movement, and a summoned horror that looks back.',
      combatStyle: 'Warp through danger, channel destructive void magic, and lean into unstable spirit power.',
      strengths: ['Unusual mobility', 'High spirit pressure', 'Powerful summoned threat'],
      tradeoffs: ['Some channels drain health', 'Requires aim and positioning', 'Sustained casting spends Spirit quickly'],
      startingGear: 'Eldritch Conduit',
      startingAbility: 'Voidstep Burst',
      hidden: true
    }
];

export const CHARACTER_CREATOR_OPTIONS = {
  classes: CREATOR_CLASS_DEFINITIONS.filter(option=>isClassAvailable(option.baseClassId || option.id)),
  bodyTypes: [
    { id: 'male', name: 'Male' },
    { id: 'female', name: 'Female' }
  ],

  hairStyles: [
    { id: 'short', name: 'Short' },
    { id: 'tied', name: 'Tied' },
    { id: 'long', name: 'Long' },
    { id: 'shaved', name: 'Shaved' }
  ],

  skinColors: [
    { id: 'porcelain', name: 'Porcelain', value: '#f4d8cd' },
    { id: 'fair', name: 'Fair', value: '#ffd1bd' },
    { id: 'rose', name: 'Rose Warm', value: '#e8b49f' },
    { id: 'warm', name: 'Warm', value: '#d79b73' },
    { id: 'golden', name: 'Golden', value: '#c98f5f' },
    { id: 'tan', name: 'Tan', value: '#b97854' },
    { id: 'olive', name: 'Olive', value: '#9a7458' },
    { id: 'brown', name: 'Brown', value: '#7a4a35' },
    { id: 'mahogany', name: 'Mahogany', value: '#5b3326' },
    { id: 'deep', name: 'Deep', value: '#3f261d' },
    { id: 'ebony', name: 'Ebony', value: '#21140f' },
    { id: 'ashen', name: 'Ashen', value: '#b8b0a8' },
    { id: 'paleAsh', name: 'Pale Ash', value: '#d0c9c0' },
    ...APPEARANCE_SHADES
  ],

  hairColors: [
    { id: 'black', name: 'Black', value: '#0b0d12' },
    { id: 'blueBlack', name: 'Blue Black', value: '#101725' },
    { id: 'brown', name: 'Brown', value: '#4a2b18' },
    { id: 'darkBrown', name: 'Dark Brown', value: '#25150d' },
    { id: 'chestnut', name: 'Chestnut', value: '#6b3b22' },
    { id: 'auburn', name: 'Auburn', value: '#7c3723' },
    { id: 'copper', name: 'Copper', value: '#b35b2a' },
    { id: 'red', name: 'Red', value: '#9e2f2a' },
    { id: 'blonde', name: 'Blonde', value: '#d8c891' },
    { id: 'straw', name: 'Straw', value: '#e6d38b' },
    { id: 'white', name: 'White', value: '#e8edf5' },
    { id: 'silver', name: 'Silver', value: '#b8c0ca' },
    { id: 'violet', name: 'Occult Violet', value: '#482f55' },
    { id: 'midnightBlue', name: 'Midnight Blue', value: '#1d2e5f' },
    { id: 'mossGreen', name: 'Moss Green', value: '#314c35' },
    { id: 'rose', name: 'Rose', value: '#b85b7a' },
    ...APPEARANCE_SHADES
  ],

  eyeColors: [
    { id: 'black', name: 'Black', value: '#050507' },
    { id: 'hazel', name: 'Hazel', value: '#b38a46' },
    { id: 'brown', name: 'Brown', value: '#53341d' },
    { id: 'amber', name: 'Amber', value: '#d8952e' },
    { id: 'green', name: 'Green', value: '#6da06e' },
    { id: 'paleGreen', name: 'Pale Green', value: '#a9d38e' },
    { id: 'teal', name: 'Teal', value: '#4fc1b7' },
    { id: 'blue', name: 'Blue', value: '#74a7d8' },
    { id: 'cyan', name: 'Cyan', value: '#70e8ff' },
    { id: 'gray', name: 'Gray', value: '#9aa1ab' },
    { id: 'silver', name: 'Silver', value: '#d6dce5' },
    { id: 'gold', name: 'Gold', value: '#ffd86b' },
    { id: 'violet', name: 'Violet', value: '#b58cff' },
    ...APPEARANCE_SHADES
  ],

  faceStyles: [
    { id: 'balanced', name: 'Balanced' },
    { id: 'sharp', name: 'Sharp' },
    { id: 'soft', name: 'Soft' },
    { id: 'weathered', name: 'Weathered' }
  ],

  facialHair: [
    { id: 'none', name: 'None' },
    { id: 'stubble', name: 'Stubble' },
    { id: 'shortBeard', name: 'Short Beard' },
    { id: 'fullBeard', name: 'Full Beard' }
  ],

  shirtColors: [
    { id: 'wandererGold', name: 'Wanderer Gold', value: '#f2a51f' },
    { id: 'sunGold', name: 'Sun Gold', value: '#ffd15c' },
    { id: 'ivory', name: 'Ivory', value: '#e8dfc7' },
    { id: 'white', name: 'White', value: '#f0f3f6' },
    { id: 'forestGreen', name: 'Forest Green', value: '#446b42' },
    { id: 'sage', name: 'Sage', value: '#758f66' },
    { id: 'teal', name: 'Teal', value: '#25706a' },
    { id: 'deepBlue', name: 'Deep Blue', value: '#293fba' },
    { id: 'steelBlue', name: 'Steel Blue', value: '#405d78' },
    { id: 'indigo', name: 'Indigo', value: '#3f347e' },
    { id: 'wineRed', name: 'Wine Red', value: '#7a2e35' },
    { id: 'crimson', name: 'Crimson', value: '#a6313e' },
    { id: 'rust', name: 'Rust', value: '#9a4e2c' },
    { id: 'charcoal', name: 'Charcoal', value: '#2b2f38' },
    { id: 'black', name: 'Black', value: '#101116' },
    { id: 'ashGray', name: 'Ash Gray', value: '#666d78' },
    { id: 'necroticPurple', name: 'Necrotic Purple', value: '#482f55' },
    ...APPEARANCE_SHADES
  ],

  pantsColors: [
    { id: 'travelerBlue', name: 'Traveler Blue', value: '#263145' },
    { id: 'denim', name: 'Denim', value: '#334c6f' },
    { id: 'navy', name: 'Navy', value: '#151f37' },
    { id: 'darkBrown', name: 'Dark Brown', value: '#3a2a22' },
    { id: 'tan', name: 'Tan', value: '#806549' },
    { id: 'khaki', name: 'Khaki', value: '#8d8163' },
    { id: 'black', name: 'Black', value: '#151515' },
    { id: 'olive', name: 'Olive', value: '#37402d' },
    { id: 'deepGreen', name: 'Deep Green', value: '#1e3a2b' },
    { id: 'burgundy', name: 'Burgundy', value: '#4d1f2a' },
    { id: 'purple', name: 'Purple', value: '#3b2b55' },
    { id: 'bone', name: 'Bone', value: '#b7aa8a' },
    { id: 'gray', name: 'Gray', value: '#464b55' },
    ...APPEARANCE_SHADES
  ],

  bootColors: [
    { id: 'brownLeather', name: 'Brown Leather', value: '#3a2a22' },
    { id: 'tanLeather', name: 'Tan Leather', value: '#7b5334' },
    { id: 'redBrownLeather', name: 'Red Brown Leather', value: '#5a2f22' },
    { id: 'blackLeather', name: 'Black Leather', value: '#111111' },
    { id: 'darkSteel', name: 'Dark Steel', value: '#2d333b' },
    { id: 'grayWraps', name: 'Gray Wraps', value: '#4b4f58' },
    { id: 'whiteWraps', name: 'White Wraps', value: '#d8d3c7' },
    { id: 'oliveWraps', name: 'Olive Wraps', value: '#4f5b3b' },
    { id: 'burgundyLeather', name: 'Burgundy Leather', value: '#4a1d28' },
    ...APPEARANCE_SHADES
  ],

  accessories: [
    { id: 'none', name: 'None' },
    { id: 'earring', name: 'Earring' },
    { id: 'amulet', name: 'Amulet' },
    { id: 'mask', name: 'Half Mask' },
    { id: 'headband', name: 'Headband' }
  ],

  cloaks: [
    { id: 'none', name: 'None' },
    { id: 'shortCape', name: 'Short Cape' },
    { id: 'shoulderMantle', name: 'Shoulder Mantle' },
    { id: 'travelCloak', name: 'Travel Cloak' }
  ],

  markings: [
    { id: 'none', name: 'None' },
    { id: 'scar', name: 'Scar' },
    { id: 'freckles', name: 'Freckles' },
    { id: 'briarMark', name: 'Briar Mark' },
    { id: 'sunMark', name: 'Sun Mark' },
    { id: 'tideMark', name: 'Tide Mark' }
  ],

  accentColors: [
    { id: 'brass', name: 'Brass', value: '#c89145' },
    { id: 'gold', name: 'Gold', value: '#ffd15c' },
    { id: 'silver', name: 'Silver', value: '#cbd3dd' },
    { id: 'white', name: 'White', value: '#f2f4f7' },
    { id: 'black', name: 'Black', value: '#101116' },
    { id: 'bone', name: 'Bone', value: '#d6c8a6' },
    { id: 'rose', name: 'Rose', value: '#d66b8f' },
    { id: 'seaGlass', name: 'Seaglass', value: '#61d1c6' },
    { id: 'teal', name: 'Teal', value: '#2fd0bd' },
    { id: 'sapphire', name: 'Sapphire', value: '#4f8dff' },
    { id: 'emerald', name: 'Emerald', value: '#54c46b' },
    { id: 'ruby', name: 'Ruby', value: '#e0445f' },
    { id: 'sun', name: 'Sun', value: '#ffcf4f' },
    { id: 'ember', name: 'Ember', value: '#e7663c' },
    { id: 'violet', name: 'Violet', value: '#a57dff' },
    { id: 'shadow', name: 'Shadow', value: '#3a3146' }
  ]
};

export const DEFAULT_APPEARANCE = {
  name: '',
  bodyType: 'male',
  skinColor: 'fair',
  hairStyle: 'short',
  hairColor: 'black',
  eyeColor: 'hazel',
  faceStyle: 'balanced',
  facialHair: 'none',
  shirtColor: 'wandererGold',
  pantsColor: 'travelerBlue',
  bootColor: 'brownLeather',
  accessory: 'none',
  cloak: 'none',
  marking: 'none',
  accentColor: 'brass'
};

const APPEARANCE_FIELDS=[
  {id:'bodyType',label:'Build',groupId:'bodyTypes'},
  {id:'skinColor',label:'Complexion',groupId:'skinColors',color:true},
  {id:'eyeColor',label:'Eyes',groupId:'eyeColors',color:true},
  {id:'hairStyle',label:'Hair Style',groupId:'hairStyles'},
  {id:'hairColor',label:'Hair Color',groupId:'hairColors',color:true},
  {id:'shirtColor',label:'Tunic',groupId:'shirtColors',color:true},
  {id:'pantsColor',label:'Legwear',groupId:'pantsColors',color:true},
  {id:'bootColor',label:'Boots',groupId:'bootColors',color:true}
];
const HIDDEN_APPEARANCE_FIELDS=['faceStyle','facialHair','accentColor'];
function hairStylesFor(bodyType){
  const valid=bodyType==='female'?['tied','long']:['short','shaved'];
  return CHARACTER_CREATOR_OPTIONS.hairStyles.filter(option=>valid.includes(option.id));
}
function ensureCreatorHair(appearance){
  const options=hairStylesFor(appearance.bodyType);
  if(!options.some(option=>option.id===appearance.hairStyle))appearance.hairStyle=options[0].id;
  return appearance;
}

export function ensurePlayerAppearance(player) {
  if (!player) return DEFAULT_APPEARANCE;

  player.appearance = normalizeAppearance({
    ...DEFAULT_APPEARANCE,
    ...(player.appearance || {}),
    name: player.appearance?.name || player.name || ''
  });

  return player.appearance;
}

export function applyAppearanceToPlayer(player, appearance = {}) {
  if (!player) return;

  const safeAppearance = normalizeAppearance(appearance);
  player.appearance = safeAppearance;

  if (safeAppearance.name) {
    player.name = safeAppearance.name;
    player.profileName = safeAppearance.name;
  }

  player.bodyType = safeAppearance.bodyType;
  player.hairStyle = safeAppearance.hairStyle;
  player.skin = getOptionValue('skinColors', safeAppearance.skinColor);
  player.hair = getOptionValue('hairColors', safeAppearance.hairColor);
  player.shirt = getOptionValue('shirtColors', safeAppearance.shirtColor);
  player.pants = getOptionValue('pantsColors', safeAppearance.pantsColor);
  player.boots = getOptionValue('bootColors', safeAppearance.bootColor);
  player.eyeColor = getOptionValue('eyeColors', safeAppearance.eyeColor);
  player.faceStyle = safeAppearance.faceStyle;
  player.facialHair = safeAppearance.facialHair;
  player.accessory = safeAppearance.accessory;
  player.cloak = safeAppearance.cloak;
  player.marking = safeAppearance.marking;
  player.outfitAccent = getOptionValue('accentColors', safeAppearance.accentColor);
}

export function getAppearanceColors(appearance = {}) {
  const normalized = normalizeAppearance(appearance);

  return {
    bodyType: normalized.bodyType,
    hairStyle: normalized.hairStyle,
    skin: getOptionValue('skinColors', normalized.skinColor),
    hair: getOptionValue('hairColors', normalized.hairColor),
    shirt: getOptionValue('shirtColors', normalized.shirtColor),
    pants: getOptionValue('pantsColors', normalized.pantsColor),
    boots: getOptionValue('bootColors', normalized.bootColor),
    eyes: getOptionValue('eyeColors', normalized.eyeColor),
    accent: getOptionValue('accentColors', normalized.accentColor)
  };
}

export function openCharacterCreator(game) {
  if (!game?.player) return;

  ensureCharacterCreatorStyles();
  ensurePlayerAppearance(game.player);

  let overlay = document.getElementById('characterCreatorOverlay');

  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'characterCreatorOverlay';
    overlay.className = 'character-creator-overlay';
    document.body.appendChild(overlay);
  }

  const classLocked = !!game.player.classId;
  const state = {
    classId: isPrincess(game.player) ? PRINCESS_CLASS_ID : normalizeCreatorClassId(game.player.classId) || DEFAULT_CLASS_ID,
    startingSubclass: isPrincess(game.player) ? 'fae' : normalizeStartingSubclass(game.player.classId,game.player.startingSubclass),
    classLocked,
    eldritchUnlocked: isEldritchClassUnlocked(game.player),
    princessUnlocked: isPrincessUnlocked(game.player),
    focusedId: classLocked ? 'appearance-name' : 'appearance-class',
    holdYProgress: 0
  };

  if (!classLocked&&!getAvailableClassOptions(state).some(option => option.id === state.classId)) {
    state.classId = DEFAULT_CLASS_ID;
  }

  overlay.__runalisGame = game;
  overlay.__creatorWorkingState = state;
  overlay.__creatorDemo = createClassPreviewDemo(state.classId, getNow() / 1000);
  const draft = {
    ...game.player.appearance,
    name: game.player.appearance?.name || game.player.name || game.profileName || ''
  };
  if (!classLocked) {
    for (const field of HIDDEN_APPEARANCE_FIELDS) draft[field] = DEFAULT_APPEARANCE[field];
    if(draft.eyeColor===LEGACY_RED_EYES.id)draft.eyeColor=DEFAULT_APPEARANCE.eyeColor;
  }
  overlay.__creatorWorkingAppearance = ensureCreatorHair(normalizeAppearance(draft));

  overlay.dataset.requiresClassChoice = classLocked ? 'false' : 'true';
  overlay.dataset.ownerSlot = String(game.player.slot || game.player.playerNumber || 1);
  applyCreatorOwnerViewport(overlay, game);

  if (game.player.controllerSlotIndex !== null && game.player.controllerSlotIndex !== undefined) {
    overlay.dataset.controllerSlotIndex = String(game.player.controllerSlotIndex);
  } else {
    delete overlay.dataset.controllerSlotIndex;
  }

  overlay.classList.add('active');
  overlay.__creatorViewportAbort?.abort();
  if(document.body.classList.contains('mobile-input')&&overlay.dataset.compactViewport!=='true'&&window.visualViewport){
    const abort=new AbortController();overlay.__creatorViewportAbort=abort;
    const resize=()=>{overlay.style.setProperty('--creator-mobile-height',`${window.visualViewport.height}px`);overlay.style.setProperty('--creator-mobile-top',`${window.visualViewport.offsetTop}px`);};
    window.visualViewport.addEventListener('resize',resize,{signal:abort.signal});
    window.visualViewport.addEventListener('scroll',resize,{signal:abort.signal});resize();
  }
  renderCharacterCreator(overlay);
}

export function closeCharacterCreator() {
  const overlay = document.getElementById('characterCreatorOverlay');

  if (overlay) {
    overlay.__creatorViewportAbort?.abort();overlay.__creatorViewportAbort=null;
    overlay.style.removeProperty('--creator-mobile-height');overlay.style.removeProperty('--creator-mobile-top');
    stopCreatorPreview(overlay);
    overlay.classList.remove('active');
    overlay.__runalisGame = null;
    overlay.__creatorWorkingState = null;
    overlay.__creatorDemo = null;
    overlay.__creatorWorkingAppearance = null;
    delete overlay.dataset.ownerSlot;
    delete overlay.dataset.compactViewport;
    delete overlay.dataset.controllerSlotIndex;
    delete overlay.dataset.creatorLastInputAt;
    delete overlay.dataset.creatorLastHoldAt;
    overlay.style.removeProperty('--owner-viewport-left');
    overlay.style.removeProperty('--owner-viewport-top');
    overlay.style.removeProperty('--owner-viewport-width');
    overlay.style.removeProperty('--owner-viewport-height');
  }
}

function applyCreatorOwnerViewport(overlay, game) {
  const hostGame = game?.hostGame || game;

  if (typeof hostGame?.applyOwnedMenuViewport === 'function') {
    hostGame.applyOwnedMenuViewport(overlay, game.player);
    return;
  }

  overlay.dataset.compactViewport = 'false';
  overlay.style.removeProperty('--owner-viewport-left');
  overlay.style.removeProperty('--owner-viewport-top');
  overlay.style.removeProperty('--owner-viewport-width');
  overlay.style.removeProperty('--owner-viewport-height');
}

export function handleCharacterCreatorControllerInput(input) {
  const overlay = document.getElementById('characterCreatorOverlay');

  if (!overlay?.classList.contains('active')) return false;

  updateCreatorHold(overlay, !!(input?.yHeld || input?.ability1Held));
  if (!overlay.classList.contains('active')) return true;

  if (input?.upPressed) moveCreatorFocus(overlay, 'up');
  if (input?.downPressed) moveCreatorFocus(overlay, 'down');

  if (input?.leftPressed || input?.rightPressed) {
    const direction = input.leftPressed ? -1 : 1;
    const focused = getFocusedCreatorItem(overlay);

    if (focused?.kind === 'appearance-row') {
      changeAppearanceField(overlay, focused.el.dataset.creatorField, direction);
    } else {
      moveCreatorFocus(overlay, input.leftPressed ? 'left' : 'right');
    }
  }

  if (input?.confirmPressed) {
    confirmCreatorFocus(overlay);
  }

  if (input?.xPressed) {
    randomizeCreatorLook(overlay);
  }

  if (input?.cancelPressed || input?.backPressed) {
    handleCreatorBack(overlay);
  }

  return true;
}

function renderCharacterCreator(overlay) {
  if (!overlay?.classList.contains('active')) return;

  const state = getCreatorState(overlay);
  const appearance = getCreatorAppearance(overlay);
  const selectedClass = getClassOption(state.classId);
  const restoreScroll=captureTouchMenuScroll(overlay);

  stopCreatorPreview(overlay);
  overlay.innerHTML = creatorHtml(state, appearance, selectedClass);

  bindCharacterCreatorEvents(overlay);
  startCreatorPreview(overlay);
  updateCreatorHoldVisual(overlay);
  restoreScroll();

  requestAnimationFrame(() => {
    if (!overlay.classList.contains('active')) return;

    applyCreatorFocus(overlay, state.focusedId);
  });
}

function creatorHtml(state, appearance, selectedClass) {
  const classRow=appearanceFieldRowHtml({id:'class',label:'Class'},appearance,selectedClass,state.classLocked);
  const subclassOptions=getCreatorSubclassOptions(state);
  const subclass=subclassOptions.find(option=>option.id===state.startingSubclass) || subclassOptions[0];
  const subclassRow=subclass ? appearanceFieldRowHtml({id:'subclass',label:'Subclass'},appearance,subclass,state.classLocked||state.classId===PRINCESS_CLASS_ID) : '';
  const caption=CLASS_PREVIEW_DEMOS[state.classId]?.caption;
  return `
    <div class="character-creator-panel creator-unified" role="dialog" aria-modal="true" aria-labelledby="creatorTitle">
      <header class="creator-heading"><h1 id="creatorTitle">Character Creator</h1></header>
      <div class="creator-columns">
        <section class="creator-details" aria-label="Class details" data-creator-class-detail>
          ${creatorClassInformationHtml(selectedClass, CLASS_STARTER_GEAR[selectedClass.baseClassId || state.classId] || {},state.startingSubclass)}
        </section>
        <figure class="creator-stage" style="--class-color:${escapeHtml(selectedClass.color)}">
          <div class="creator-stage-frame">
            <canvas width="380" height="440" data-creator-preview aria-label="${escapeHtml(selectedClass.name)} character preview" role="img"></canvas>
          </div>
          ${caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ''}
        </figure>
        <section class="creator-controls" aria-label="Character customization">
          <div class="creator-fields">
            <label class="creator-name" for="creatorNameInput">
              <span>Character Name</span>
              <input id="creatorNameInput" type="text" maxlength="22" value="${escapeHtml(appearance.name)}"
                placeholder="Wayfarer" autocomplete="off" spellcheck="false" data-creator-name data-focus-id="appearance-name" data-focus-kind="text">
            </label>
            ${classRow}
            ${subclassRow}
            ${subclassRow && !state.classLocked ? '<p class="creator-subclass-note">Your subclass sets the starting form of your class skills. You can switch to other forms as you unlock them through skill mastery.</p>' : ''}
            <div class="creator-options">${APPEARANCE_FIELDS.map(field=>appearanceFieldRowHtml(field,appearance)).join('')}</div>
            ${state.classLocked ? '' : classUnlockHtml(state)}
          </div>
          <footer class="creator-actions">
            <button type="button" data-creator-back data-focus-id="appearance-back">Back</button>
            <button type="button" data-creator-randomize data-focus-id="appearance-randomize">Random Look</button>
            <button type="button" class="creator-start" data-creator-start data-focus-id="appearance-start">${state.classLocked ? 'Save Appearance' : 'Start Game'}</button>
            <div class="creator-hold" data-creator-hold aria-hidden="true"><i data-creator-hold-fill></i></div>
          </footer>
        </section>
      </div>
    </div>`;
}

function classUnlockHtml(state) {
  if (state.eldritchUnlocked && state.princessUnlocked) return '';
  return `
    <div class="creator-unlock">
      <input type="password" aria-label="Class unlock code" placeholder="Unlock code" autocomplete="off"
        data-creator-code-input data-focus-id="creator-code" data-focus-kind="text">
      <button type="button" data-creator-code-submit data-focus-id="creator-unlock">Unlock</button>
      <p data-creator-code-status role="status"></p>
    </div>`;
}

function appearanceFieldRowHtml(field, appearance, selected=null, locked=false) {
  const option=selected || getOption(field.groupId,appearance[field.id]);
  const id=escapeHtml(field.id), label=escapeHtml(field.label);
  const value=escapeHtml(option?.name || 'None');
  return `
    <div class="creator-control${field.id==='class'?' creator-class-control':''}"
      role="group" tabindex="0" aria-label="${label}: ${value}${locked?', locked':''}"
      data-creator-row data-creator-field="${id}" data-focus-id="appearance-${id}" data-focus-kind="appearance-row">
      <button type="button" tabindex="-1" aria-label="Previous ${label}" data-creator-prev="${id}" ${locked?'disabled':''}>‹</button>
      <div class="creator-value">
        <span>${label}${locked?' · Locked':''}</span>
        <strong>${field.color?`<i style="--swatch:${escapeHtml(option.value)}"></i>`:''}${option.icon||''}${value}</strong>
      </div>
      <button type="button" tabindex="-1" aria-label="Next ${label}" data-creator-next="${id}" ${locked?'disabled':''}>›</button>
    </div>`;
}

function bindCharacterCreatorEvents(overlay) {
  const game=overlay.__runalisGame;
  const state=getCreatorState(overlay);
  const nameInput=overlay.querySelector('[data-creator-name]');
  const codeInput=overlay.querySelector('[data-creator-code-input]');
  const codeStatus=overlay.querySelector('[data-creator-code-status]');
  const submitCode=()=>{
    const code = String(codeInput?.value || '').trim();
    if (code.toLowerCase() === PRINCESS_CLASS_ID) {
      unlockHiddenClass(game.player, PRINCESS_CLASS_ID);
      try { globalThis.localStorage?.setItem(PRINCESS_UNLOCK_KEY, '1'); } catch { /* Profile unlock still works. */ }
      state.princessUnlocked = true;
      game.log?.('A hidden path opened: Princess.');
      selectCreatorClass(overlay, PRINCESS_CLASS_ID);
    } else if (code === CREATOR_SECRET_CODE) {
      unlockHiddenClass(game.player, 'eldritch');
      state.eldritchUnlocked = true;
      game.log?.('A hidden path opened: Eldritch.');
      selectCreatorClass(overlay, 'eldritch');
    } else {
      if (codeStatus) codeStatus.textContent='The code does not answer.';
    }
  };

  nameInput.oninput=()=>{overlay.__creatorWorkingAppearance.name=nameInput.value;};
  overlay.querySelector('[data-creator-code-submit]')?.addEventListener('click',submitCode);
  overlay.querySelector('[data-creator-start]').onclick=()=>finishCharacterCreation(overlay);
  overlay.querySelector('[data-creator-back]').onclick=()=>handleCreatorBack(overlay);
  overlay.querySelector('[data-creator-randomize]').onclick=()=>randomizeCreatorLook(overlay);
  for(const button of overlay.querySelectorAll('[data-creator-prev],[data-creator-next]')){
    button.onclick=()=>{
      const field=button.dataset.creatorPrev||button.dataset.creatorNext;
      changeAppearanceField(overlay,field,button.hasAttribute('data-creator-prev')?-1:1);
    };
  }
  for(const control of overlay.querySelectorAll('[data-focus-id]')){
    control.onfocus=()=>setCreatorFocusedId(overlay,control.dataset.focusId);
  }

  overlay.onkeydown=event=>{
    if(event.key==='Escape'){
      event.preventDefault();
      handleCreatorBack(overlay);
      return;
    }
    const focused=getFocusedCreatorItem(overlay);
    if(focused?.kind==='text'){
      if(event.key==='Enter'&&event.target===codeInput){
        event.preventDefault();
        submitCode();
      }
      return;
    }
    if(event.key==='Enter'&&focused?.kind==='appearance-row'){
      event.preventDefault();
      confirmCreatorFocus(overlay);
    }
    if(event.key.startsWith('Arrow')){
      event.preventDefault();
      const direction=event.key.slice(5).toLowerCase();
      if(['left','right'].includes(direction)&&focused?.kind==='appearance-row'){
        changeAppearanceField(overlay,focused.el.dataset.creatorField,direction==='left'?-1:1);
      }else moveCreatorFocus(overlay,direction);
    }
  };
}

function selectCreatorClass(overlay, classId) {
  const state=getCreatorState(overlay);
  if(state.classLocked||state.classId===classId||!getAvailableClassOptions(state).some(option=>option.id===classId))return;
  const previousSubclass=state.classId===PRINCESS_CLASS_ID ? null : state.startingSubclass;
  state.classId=classId;
  state.startingSubclass=classId===PRINCESS_CLASS_ID ? 'fae' : normalizeStartingSubclass(classId,previousSubclass);
  state.focusedId='appearance-class';
  state.holdYProgress=0;
  overlay.__creatorDemo=createClassPreviewDemo(classId,getNow()/1000);
  renderCharacterCreator(overlay);
}

function handleCreatorBack(overlay) {
  const game=overlay.__runalisGame;
  closeCharacterCreator();
  if(!game?.player?.classId)game?.cancelCharacterCreation?.();
}

function finishCharacterCreation(overlay) {
  const game = overlay.__runalisGame;
  const state = getCreatorState(overlay);
  const appearance = ensureCreatorHair(normalizeAppearance(getCreatorAppearance(overlay)));

  if (!game?.player) return;

  const hadClass = !!game.player.classId;
  applyAppearanceToPlayer(game.player, appearance);
  game.profileName = game.player.name;
  if (!game.hostGame) {
    const label = document.getElementById('activeProfileLabel');
    if (label) label.textContent = game.profileName;
  }

  if (!game.player.classId) {
    if (state.classId === PRINCESS_CLASS_ID && state.princessUnlocked) unlockHiddenClass(game.player, PRINCESS_CLASS_ID);
    if (chooseGameClass(game, state.classId || DEFAULT_CLASS_ID, {startingSubclass:state.startingSubclass}) === false) return;
    game.startCaravanCinematic?.();
  }

  game.log?.(hadClass ? 'Appearance updated.' : 'Character ready.');
  game.save?.(false);
  closeCharacterCreator();
  renderUI(game.player, game.logLines || [], game);
}

function changeAppearanceField(overlay, fieldId, direction=1) {
  const state=getCreatorState(overlay);
  if(fieldId==='class'){
    const options=getAvailableClassOptions(state);
    const index=options.findIndex(option=>option.id===state.classId);
    selectCreatorClass(overlay,options[(index+direction+options.length)%options.length]?.id);
    return;
  }
  if(fieldId==='subclass'){
    if(state.classLocked||state.classId===PRINCESS_CLASS_ID)return;
    const options=getCreatorSubclassOptions(state);
    if(!options.length)return;
    const index=options.findIndex(option=>option.id===state.startingSubclass);
    state.startingSubclass=options[(index+direction+options.length)%options.length].id;
    state.focusedId='appearance-subclass';
    state.holdYProgress=0;
    renderCharacterCreator(overlay);
    return;
  }
  const field=APPEARANCE_FIELDS.find(entry=>entry.id===fieldId);
  if(!field)return;
  const appearance=getCreatorAppearance(overlay);
  const options=fieldId==='hairStyle'?hairStylesFor(appearance.bodyType):CHARACTER_CREATOR_OPTIONS[field.groupId];
  const index=options.findIndex(option=>option.id===appearance[fieldId]);
  const nextIndex=index<0?(direction<0?options.length-1:0):(index+direction+options.length)%options.length;
  appearance[fieldId]=options[nextIndex].id;
  if(fieldId==='bodyType')ensureCreatorHair(appearance);
  state.focusedId=`appearance-${fieldId}`;
  state.holdYProgress=0;
  renderCharacterCreator(overlay);
}

function randomizeCreatorLook(overlay) {
  const appearance=getCreatorAppearance(overlay);
  for(const field of APPEARANCE_FIELDS){
    const options=field.id==='hairStyle'?hairStylesFor(appearance.bodyType):CHARACTER_CREATOR_OPTIONS[field.groupId];
    appearance[field.id]=options[Math.floor(Math.random()*options.length)].id;
  }
  renderCharacterCreator(overlay);
}

function confirmCreatorFocus(overlay) {
  const item = getFocusedCreatorItem(overlay);
  const state = getCreatorState(overlay);

  if (!item) {
    applyCreatorFocus(overlay, state.focusedId || firstCreatorFocusId(overlay));
    return;
  }

  if (item.kind === 'appearance-row') {
    changeAppearanceField(overlay, item.el.dataset.creatorField, 1);
    return;
  }

  if (item.kind === 'text') {
    item.el.focus({ preventScroll: true });
    return;
  }

  item.el.click?.();
}

function moveCreatorFocus(overlay, direction) {
  const items = getCreatorFocusItems(overlay);
  if (!items.length) return;

  const current = getFocusedCreatorItem(overlay) || items[0];
  const index=items.findIndex(item=>item.id===current.id);
  const next = direction==='up'||direction==='down'
    ? items[Math.max(0,Math.min(items.length-1,index+(direction==='down'?1:-1)))]
    : findDirectionalCreatorItem(items,current,direction);

  applyCreatorFocus(overlay, next.id);
}

function getCreatorFocusItems(overlay) {
  return Array.from(overlay.querySelectorAll('[data-focus-id]'))
    .filter(el => {
      if (el.disabled) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    })
    .map(el => ({
      id: el.dataset.focusId,
      kind: el.dataset.focusKind || 'button',
      el
    }));
}

function getFocusedCreatorItem(overlay) {
  const state = getCreatorState(overlay);
  const items = getCreatorFocusItems(overlay);
  const active = document.activeElement;

  return items.find(item => item.el === active)
    || items.find(item => item.id === state.focusedId)
    || null;
}

function findDirectionalCreatorItem(items, current, direction) {
  const next=directionalMenuItem(items.map(item=>item.el),current.el,direction);
  return items.find(item=>item.el===next)||current;
}

function applyCreatorFocus(overlay, focusId) {
  const state = getCreatorState(overlay);
  const items = getCreatorFocusItems(overlay);
  const target = items.find(item => item.id === focusId) || items[0];

  overlay.querySelectorAll('.controller-focus').forEach(el => el.classList.remove('controller-focus'));

  if (!target) return;

  state.focusedId = target.id;
  target.el.classList.add('controller-focus');
  target.el.focus?.({ preventScroll: true });
  revealMenuFocus(target.el);
}

function setCreatorFocusedId(overlay, focusId) {
  const state = getCreatorState(overlay);
  state.focusedId = focusId;
  overlay.querySelectorAll('.controller-focus').forEach(el => {
    el.classList.toggle('controller-focus', el.dataset.focusId === focusId);
  });
}

function updateCreatorHold(overlay, held) {
  const state = getCreatorState(overlay);
  const now = getNow();
  const lastInput = Number(overlay.dataset.creatorLastInputAt || now);
  const dt = Math.min(0.08, Math.max(0, (now - lastInput) / 1000));
  const lastHold = Number(overlay.dataset.creatorLastHoldAt || 0);

  overlay.dataset.creatorLastInputAt = String(now);

  if (!held) {
    if (state.holdYProgress !== 0) {
      state.holdYProgress = 0;
      updateCreatorHoldVisual(overlay);
    }
    return;
  }

  if (lastHold && now - lastHold > CREATOR_HOLD_RESET_MS) {
    state.holdYProgress = 0;
  }

  overlay.dataset.creatorLastHoldAt = String(now);
  state.holdYProgress = Math.min(1, (state.holdYProgress || 0) + dt / CREATOR_HOLD_SECONDS);
  updateCreatorHoldVisual(overlay);

  if (state.holdYProgress >= 1) {
    state.holdYProgress = 0;
    finishCharacterCreation(overlay);
  }
}

function updateCreatorHoldVisual(overlay) {
  const state = getCreatorState(overlay);
  const fill = overlay.querySelector('[data-creator-hold-fill]');
  const meter = overlay.querySelector('[data-creator-hold]');

  if (fill) fill.style.width = `${Math.round((state.holdYProgress || 0) * 100)}%`;
  if (meter) meter.classList.toggle('active', (state.holdYProgress || 0) > 0);
}

function startCreatorPreview(overlay) {
  const draw = () => {
    if (!overlay.classList.contains('active')) return;
    drawCreatorModelPreview(overlay);
    overlay.__creatorPreviewFrame = requestAnimationFrame(draw);
  };

  drawCreatorModelPreview(overlay);
  overlay.__creatorPreviewFrame = requestAnimationFrame(draw);
}

function stopCreatorPreview(overlay) {
  if (overlay?.__creatorPreviewFrame) {
    cancelAnimationFrame(overlay.__creatorPreviewFrame);
    overlay.__creatorPreviewFrame = null;
  }
}

function drawCreatorModelPreview(overlay) {
  const canvas = overlay.querySelector('[data-creator-preview]');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const state = getCreatorState(overlay);
  const appearance = getCreatorAppearance(overlay);
  const selectedClass = getClassOption(state.classId);
  const colors = getAppearanceColors(appearance);
  const width = canvas.width;
  const height = canvas.height;
  const classColor = selectedClass?.color || '#cdb9ff';
  const baseClassId = selectedClass.baseClassId || state.classId;
  const startingGear = CLASS_STARTER_GEAR[baseClassId];
  const weapon = startingGear?.weapon || null;
  const time = getNow() / 1000;

  ctx.clearRect(0, 0, width, height);

  if(!creatorShrine){
    creatorShrine=new Image();
    creatorShrine.src=creatorShrineUrl;
  }
  ctx.fillStyle='#110e0b';
  ctx.fillRect(0,0,width,height);
  if(creatorShrine.complete&&creatorShrine.naturalWidth){
    const scaledHeight=width*creatorShrine.naturalHeight/creatorShrine.naturalWidth;
    ctx.drawImage(creatorShrine,0,(height-scaledHeight)/2,width,scaledHeight);
  }

  drawPreviewBackdrop(ctx, width, height, classColor, baseClassId, time);

  const actor = {
    dirX: 0,
    dirY: 1,
    classId: baseClassId,
    bodyType: appearance.bodyType,
    hairStyle: appearance.hairStyle,
    skin: colors.skin,
    hair: colors.hair,
    shirt: colors.shirt,
    pants: colors.pants,
    boots: colors.boots,
    appearance,
    equipment: { weapon, helm: null, chest: null, legs: null, trinket: startingGear?.trinket || null },
    hp: 100,
    maxHp: 100,
    actionState: {},
    combatState: {}
  };

  const appearanceOptions = {
    classId: baseClassId, isPlayer: true, bodyType: appearance.bodyType,
    hairStyle: appearance.hairStyle, skin: colors.skin, hair: colors.hair,
    shirt: colors.shirt, pants: colors.pants, boots: colors.boots
  };
  drawClassPreviewDemo(ctx, actor, overlay.__creatorDemo, time, appearanceOptions);
}

function drawPreviewBackdrop(ctx, width, height, classColor, classId, time) {
  ctx.save();
  const glow=ctx.createRadialGradient(width/2,height*.58,18,width/2,height*.58,145);
  glow.addColorStop(0,classColor+'26');
  glow.addColorStop(1,classColor+'00');
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,width,height);
  ctx.strokeStyle = classColor;
  ctx.lineWidth = 2;

  for (let i = 0; i < 3; i += 1) {
    const radius = 44 + i * 24 + Math.sin(time * 1.2 + i) * 2;
    ctx.globalAlpha = 0.14 - i * 0.025;
    ctx.beginPath();
    ctx.ellipse(width / 2, height * 0.54, radius * 1.45, radius * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.globalAlpha = 0.16;
  ctx.fillStyle = classColor;

  if (classId === 'lightbringer') {
    for (let i = 0; i < 8; i += 1) {
      const angle = (Math.PI * 2 * i) / 8 + time * 0.25;
      ctx.fillRect(width / 2 + Math.cos(angle) * 86 - 2, height * 0.34 + Math.sin(angle) * 40 - 8, 4, 16);
    }
  } else if (classId === 'thornbinder') {
    for (let i = 0; i < 9; i += 1) {
      ctx.fillRect(40 + i * 36, height - 60 - Math.sin(time + i) * 7, 3, 28);
    }
  }

  ctx.restore();
}

function getCreatorState(overlay) {
  overlay.__creatorWorkingState = overlay.__creatorWorkingState || {
    classId: DEFAULT_CLASS_ID,
    startingSubclass: null,
    classLocked: false,
    eldritchUnlocked: false,
    princessUnlocked: false,
    focusedId: 'appearance-class',
    holdYProgress: 0
  };

  return overlay.__creatorWorkingState;
}

function getCreatorAppearance(overlay) {
  return overlay.__creatorWorkingAppearance ??= {...DEFAULT_APPEARANCE};
}

function firstCreatorFocusId(overlay) {
  return getCreatorFocusItems(overlay)[0]?.id || '';
}

function getAvailableClassOptions(state) {
  return CHARACTER_CREATOR_OPTIONS.classes.filter(option => {
    const unlocked = option.id === PRINCESS_CLASS_ID ? state.princessUnlocked : state.eldritchUnlocked;
    return !option.hidden || unlocked || state.classId === option.id;
  });
}

function getCreatorSubclassOptions(state) {
  const familyIds=CLASS_SUBCLASSES[state.classId];
  const format=id=>({id,name:SUBCLASSES[id].name,icon:subclassIconMarkup(id)});
  if(state.classId===PRINCESS_CLASS_ID)return [format('fae')];
  return familyIds?.length ? [{id:null,name:'Original',icon:creatorClassEmblem(state.classId)},...familyIds.map(format)] : [];
}

function getClassOption(classId) {
  const normalized = normalizeCreatorClassId(classId) || DEFAULT_CLASS_ID;
  return CREATOR_CLASS_DEFINITIONS.find(option => option.id === normalized)
    || CREATOR_CLASS_DEFINITIONS.find(option => option.id === DEFAULT_CLASS_ID);
}

function normalizeCreatorClassId(classId) {
  if (classId === 'templar') return 'oathkeeper';
  if (classId === 'necromancer') return 'gravecaller';
  if (classId === 'hydromancer') return 'waverider';
  if (classId === 'mercenary') return 'fellhunter';
  return classId || null;
}

function normalizeAppearance(appearance = {}) {
  const normalized = {
    ...DEFAULT_APPEARANCE,
    ...(appearance || {})
  };

  normalized.name = sanitizeCharacterName(normalized.name);
  normalized.accessory='none';
  normalized.marking='none';
  normalized.cloak='none';

  for (const field of APPEARANCE_FIELDS) {
    normalized[field.id] = validOptionId(field.groupId, normalized[field.id], DEFAULT_APPEARANCE[field.id]);
  }
  for (const [id,group] of Object.entries(HIDDEN_APPEARANCE_FIELDS)) {
    normalized[id]=validOptionId(group,normalized[id],DEFAULT_APPEARANCE[id]);
  }

  return normalized;
}

function validOptionId(groupId, id, fallback) {
  return findAppearanceOption(groupId,id) ? id : fallback;
}

function findAppearanceOption(groupId, optionId) {
  // Keep saved red eyes renderable without returning them in the selector or Random Look.
  if(groupId==='eyeColors'&&optionId===LEGACY_RED_EYES.id)return LEGACY_RED_EYES;
  return CHARACTER_CREATOR_OPTIONS[groupId]?.find(entry=>entry.id===optionId);
}

function getOption(groupId, optionId) {
  return findAppearanceOption(groupId,optionId)
    || (CHARACTER_CREATOR_OPTIONS[groupId] || [])[0]
    || null;
}

function getOptionValue(groupId, optionId) {
  const option = getOption(groupId, optionId);
  return option?.value || '#ffffff';
}

function sanitizeCharacterName(name) {
  return String(name || '').replace(/\s+/g, ' ').trim().slice(0, 22);
}

function isEldritchClassUnlocked(player) {
  return !!(
    player?.hiddenClassUnlocks?.eldritch ||
    player?.secretClassUnlocks?.eldritch ||
    player?.classId === 'eldritch'
  );
}

function isPrincessUnlocked(player) {
  if (isPrincess(player) || player?.hiddenClassUnlocks?.[PRINCESS_CLASS_ID]) return true;
  try { return globalThis.localStorage?.getItem(PRINCESS_UNLOCK_KEY) === '1'; } catch { return false; }
}

function unlockHiddenClass(player, classId) {
  if (!player) return;

  player.hiddenClassUnlocks = player.hiddenClassUnlocks && typeof player.hiddenClassUnlocks === 'object'
    ? player.hiddenClassUnlocks
    : {};

  player.hiddenClassUnlocks[classId] = true;
}

function getNow() {
  return typeof performance !== 'undefined' && performance.now
    ? performance.now()
    : Date.now();
}

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>'"]/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#039;',
    '"': '&quot;'
  }[c]));
}

export function ensureCharacterCreatorStyles() {
  installMenuSheets();
}
