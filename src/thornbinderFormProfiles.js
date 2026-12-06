import {FAE_WINGS} from './faeTuning.js';

// The original IDs still own the slot, cooldown, mastery and saved morph.
export const IRONROOT_SLAM = 'thornbinderBriarHook';
export const WILDSHAPE = 'thornbinderRosebiteBurst';
export const IRONROOT_GUARD_WINDOW = .24;

export function isThornbinderForm(id) {
  return id === IRONROOT_SLAM || id === WILDSHAPE;
}

export function resolveThornbinderForm(base, subclass) {
  const petal = subclass.id === 'petalknight';
  const slam = base.id === IRONROOT_SLAM;
  if(!slam&&!petal)return {
    ...base, subclassId:subclass.id, subclassName:subclass.name, baseName:base.name,
    colors:subclass.colors, element:'nature', subclassMode:'empower', role:'support',
    formPreview:'Wings Unbound · Self-buff',
    cost:8, range:0, damage:0, damageMultiplier:0, duration:FAE_WINGS.duration,cd:FAE_WINGS.cooldown,
    desc:`Unfurl violet wings and gain +20% movement speed and +25% personal direct damage for ${FAE_WINGS.duration} seconds. Costs 8 Spirit before bonuses. Recovery lasts ${FAE_WINGS.cooldown} seconds after the wings fade.`
  };
  return {
    ...base, subclassId:subclass.id, subclassName:subclass.name, baseName:base.name,
    colors:subclass.colors, element:'nature',
    subclassMode:slam ? (petal ? 'burst' : 'pierce') : 'empower',
    formPreview:slam ? (petal ? 'Rose-shield bash' : 'Piercing thorn spears') : 'Rose blade and guard',
    range:slam ? (petal ? 91 : 330) : 80,
    ...(petal?{}:{cost:7,chargeCostMultiplier:[1,1.12,1.28]}),
    damageMultiplier:base.damageMultiplier*(petal ? 1.12 : 1.48),
    desc:slam
      ? petal
        ? 'Bash a short, broad front with a conjured rose shield. Block a hit in the first moment of guard to empower your next slam. The first moment of holding Ironroot also raises this guard.'
        : 'Trace an aimed firing lane, then pierce enemies with violet thorn spears. Hold to widen the lane and increase damage. Returns 3 Spirit on the first hit. Costs 7, 8 or 9 Spirit before bonuses.'
      : 'Grow a rose-thorn blade and shield for the next three basic attacks. Hold Block or hold this skill again during Wildshape to guard and reflect a capped share of damage blocked.'
  };
}

export function ironrootShape(form, range, level, empowered = false) {
  if (form === 'fae') return { range, width:23+level*5 };
  const angle = (form === 'petalknight' ? .75 : .68) + level*.16 + (empowered ? .09 : 0);
  return { range, angle };
}

export const WILDSHAPE_SWINGS = [
  { reachScale:.99, angle:1.18, ratio:.84, windup:.12, recovery:.27 },
  { reachScale:1.02, angle:1.08, ratio:.95, windup:.13, recovery:.29 },
  { reachScale:1.18, angle:.57, ratio:1.42, windup:.22, recovery:.39 }
];
