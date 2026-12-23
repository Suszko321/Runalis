import {bindingsFor,skillKeys,bindingLabel,controlName,buttonNames} from './controlBindings.js';
export {DEFAULT_ABILITY_KEYS,ABILITY_GAMEPAD_LABELS} from './controlBindings.js';

const GUARD_MOUSE = [[2,'Right Mouse'],[1,'Middle Mouse'],[3,'Mouse 4'],[4,'Mouse 5'],[-1,'Off']];
export function getKeyboardAbilitySlot(key, player = null) {
  const value = String(key || '').toLowerCase();
  if (/^[1-5]$/.test(value))return Number(value)-1;
  const {keyboard}=bindingsFor(player);
  return skillKeys.findIndex(id=>keyboard[id]===value);
}
export function getAbilityBindingLabel(player, slot) {
  return bindingLabel(player,skillKeys[slot]);
}

export function guardBindingOptions(player, device) {
  if(device==='guardMouse')return GUARD_MOUSE;
  if(device==='guardButton')return [11,13,14,15].map(button=>[button,buttonNames[button]]);
  return ['g','v','z','j'].filter(key=>getKeyboardAbilitySlot(key,player)<0).map(key=>[key,key.toUpperCase()]);
}

export function getGuardBinding(player, device) {
  if(device==='guardMouse')return GUARD_MOUSE.find(([value])=>value===player?.inputBindings?.guardMouse)||GUARD_MOUSE[0];
  const type=device==='guardButton'?'controller':'keyboard';
  const value=bindingsFor(player)[type].guard;
  return [value,controlName(type,value)];
}

export function getControllerGuardHeld(player,input) {
  const [button]=getGuardBinding(player,'guardButton');
  return input?.guardButtons == null ? !!input?.blockHeld : !!(input.guardButtons & (1<<button));
}

export function guardBindingLabel(player) {
  return ['guardKey','guardMouse','guardButton'].map(device=>getGuardBinding(player,device)[1])
    .filter(label=>label!=='Off').join(' / ');
}
