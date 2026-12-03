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
    damageMultiplier:base.damageMultiplier*(petal ? 1.12 : .94),
    desc:slam
      ? petal
        ? 'Bash a short, broad front with a conjured rose shield. Block a hit in the first moment of guard to empower your next slam. The first moment of holding Ironroot also raises this guard.'
        : 'Cast a fast line of thorn spears trailed by purple butterflies. The spears pierce aligned enemies. Hold to widen the lane and increase damage.'
      : petal
        ? 'Grow a rose-thorn blade and shield for the next three basic attacks. Hold Block or hold this skill again during Wildshape to guard and reflect a capped share of damage blocked.'
        : 'Your next three basic attacks send aimed volleys of purple butterflies. The third volley can send one healing butterfly to a nearby wounded ally, or back to you when solo.'
  };
}

export function ironrootShape(form, range, level, empowered = false) {
  if (form === 'fae') return { range, width:15+level*4 };
  const angle = (form === 'petalknight' ? .75 : .68) + level*.16 + (empowered ? .09 : 0);
  return { range, angle };
}

export const WILDSHAPE_SWINGS = [
  { reachScale:.99, angle:1.18, ratio:.84, windup:.12, recovery:.27 },
  { reachScale:1.02, angle:1.08, ratio:.95, windup:.13, recovery:.29 },
  { reachScale:1.18, angle:.57, ratio:1.42, windup:.22, recovery:.39 }
];
