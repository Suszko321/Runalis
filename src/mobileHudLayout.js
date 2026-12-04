import {HOTBAR_SLOT_COUNT} from './hotbarConfig.js';

// Stable saved-slot positions, shared by touch controls and assignment preview.
// Empty slots keep their place in the arc, even while their HUD button is hidden.
export function mobileSkillSlotStyle(slot) {
  const angle=(200-160*slot/Math.max(1,HOTBAR_SLOT_COUNT-1))*Math.PI/180;
  return `--skill-x:${Math.cos(angle).toFixed(5)};--skill-y:${Math.sin(angle).toFixed(5)}`;
}

export const MOBILE_ATTACK_ICON='<svg viewBox="0 0 26 26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m8 18 3-7L23 2l-2 12-7 3M6 13l7 7M8 18l-5 5M2 21l3 3"/></svg>';
