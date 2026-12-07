// Numeric keys and letter aliases enter the same press/hold/release pipeline.
// Optional per-character rebinding uses inputBindings.abilityKeys.
export const DEFAULT_ABILITY_KEYS = Object.freeze(['q', 'r', 'x', '4', 'f']);
export const ABILITY_GAMEPAD_LABELS = Object.freeze(['RT', 'Y', 'X', 'LB', 'LT']);
const GUARD_KEYS = ['g','v','z','j'];
const GUARD_MOUSE = [[2,'Right Mouse'],[1,'Middle Mouse'],[3,'Mouse 4'],[4,'Mouse 5'],[-1,'Off']];
const GUARD_PAD = [[11,'R3'],[12,'D-pad Up'],[13,'D-pad Down'],[14,'D-pad Left'],[15,'D-pad Right']];
function abilityKeys(player) {
  const bindings=player?.inputBindings?.abilityKeys;
  return Array.isArray(bindings)?DEFAULT_ABILITY_KEYS.map((fallback,i)=>typeof bindings[i]==='string'&&bindings[i].trim()?bindings[i].trim().toLowerCase():fallback):DEFAULT_ABILITY_KEYS;
}
export function getKeyboardAbilitySlot(key, player = null) {
  const value = String(key || '').toLowerCase();
  const bindings = abilityKeys(player);
  const rebound = bindings.findIndex(binding => String(binding).toLowerCase() === value);
  if (rebound >= 0 && rebound < DEFAULT_ABILITY_KEYS.length) return rebound;
  return /^[1-5]$/.test(value) ? Number(value) - 1 : -1;
}
export function getAbilityBindingLabel(player, slot) {
  return `${String(abilityKeys(player)[slot] || slot + 1).toUpperCase()} / ${ABILITY_GAMEPAD_LABELS[slot]}`;
}

export function guardBindingOptions(player, device) {
  if (device==='guardButton') return GUARD_PAD;
  if (device==='guardMouse') return GUARD_MOUSE;
  return GUARD_KEYS.filter(key=>getKeyboardAbilitySlot(key,player)<0).map(key=>[key,key.toUpperCase()]);
}

export function getGuardBinding(player, device) {
  const options=guardBindingOptions(player,device);
  return options.find(([value])=>value===player?.inputBindings?.[device]) || options[0] ||
    [null,'Off'];
}

export function getControllerGuardHeld(player,input) {
  const [button]=getGuardBinding(player,'guardButton');
  return input?.guardButtons == null ? !!input?.blockHeld : !!(input.guardButtons & (1<<button));
}

export function guardBindingLabel(player) {
  return ['guardKey','guardMouse','guardButton'].map(device=>getGuardBinding(player,device)[1])
    .filter(label=>label!=='Off').join(' / ');
}
