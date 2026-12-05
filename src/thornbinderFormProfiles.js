import {FAE_WINGS} from './faeTuning.js';

// The original IDs still own the slot, cooldown, mastery and saved morph.
export const IRONROOT_SLAM = 'thornbinderBriarHook';
export const WILDSHAPE = 'thornbinderRosebiteBurst';
export const IRONROOT_GUARD_WINDOW = .24;
export const WILDSHAPE_BUTTERFLY_SPEED = 650;

export function isThornbinderForm(id) {
  return id === IRONROOT_SLAM || id === WILDSHAPE;
}

export function resolveThornbinderForm(base, subclass) {
  const petal = subclass.id === 'petalknight';
  const slam = base.id === IRONROOT_SLAM;
  return {
    ...base, subclassId:subclass.id, subclassName:subclass.name, baseName:base.name,
    colors:subclass.colors, element:'nature',
    subclassMode:slam ? (petal ? 'burst' : 'pierce') : 'empower',
    subclassSecondary:!slam&&!petal?'heal':undefined,
    formPreview:slam ? (petal ? 'Rose-shield bash' : 'Piercing thorn spears') :
      (petal ? 'Rose blade and guard' : 'Butterfly volleys'),
    range:slam ? (petal ? 91 : 278) : (petal ? 80 : 260),
    ...(petal?{}:slam?{cost:7,range:330,chargeCostMultiplier:[1,1.12,1.28]}:{cost:8,range:295,duration:FAE_WINGS.duration,cd:FAE_WINGS.cooldown}),
    damageMultiplier:base.damageMultiplier*(petal ? 1.12 : slam ? 1.48 : 1.14),
    desc:slam
      ? petal
        ? 'Bash a short, broad front with a conjured rose shield. Block a hit in the first moment of guard to empower your next slam. The first moment of holding Ironroot also raises this guard.'
        : 'Trace an aimed firing lane, then pierce enemies with violet thorn spears. Hold to widen the lane and increase damage. Returns 3 Spirit on the first hit. Costs 7, 8 or 9 Spirit before bonuses.'
      : petal
        ? 'Grow a rose-thorn blade and shield for the next three basic attacks. Hold Block or hold this skill again during Wildshape to guard and reflect a capped share of damage blocked.'
        : `Spend 8 Spirit to gain +20% movement speed and +25% personal direct damage for ${FAE_WINGS.duration} seconds. Your next three basic attacks become butterfly volleys, then normal attacks resume while the wings stay active. The final volley returns 4 Spirit on its first hit and sends a healing butterfly to a wounded ally or yourself. Recovery lasts ${FAE_WINGS.cooldown} seconds after the form ends.`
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
