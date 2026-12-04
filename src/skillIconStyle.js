// Role marks use the same position and silhouette on the HUD, in trees and in
// the morph picker. The healing cross is coral even on cool-coloured skill lines.
export const SKILL_ROLE_MARKS = Object.freeze({
  healing:     {label:'Healing', path:'M5 1H9V5H13V9H9V13H5V9H1V5H5Z', fill:true, color:'#ff8d88'},
  movement:    {label:'Movement', path:'M1 7H12M7 2L12 7L7 12M1 3H4M1 11H4'},
  damage:      {label:'Damage', path:'M3 11L11 3L12 1L9 2L2 9M1 8L5 12M1 13L3 11'},
  defense:     {label:'Defense', path:'M2 3L7 1L12 3V7Q11 10 7 13Q3 10 2 7ZM7 4V9'},
  support:     {label:'Support', path:'M1 8L7 2L13 8M3 12L7 8L11 12'},
  control:     {label:'Control', path:'M1 2V12M13 2V12M1 7H4M13 7H10M7 4L10 7L7 10L4 7Z'},
  summon:      {label:'Summon', path:'M1 6L3 3L5 6M9 6L11 3L13 6M7 5L11 9L10 12H4L3 9Z'},
  transform:   {label:'Transformation', path:'M7 1L10 4L7 7L4 4ZM7 7L10 10L7 13L4 10ZM2 5V9M12 5V9'}
});

export const ICON_FRAME_PATH = 'M1.5 1.5H46.5V46.5H1.5Z';
export const ICON_BEVEL_PATH = 'M3 18V3H45V11L34 8H10Z';
export const ICON_BADGE_PATH = 'M30 33L34 29H45V45H30Z';
export const MAIN_ICON_TRANSFORM = 'translate(2.5 1.5) scale(.82)';
export const ROLE_MARK_TRANSFORM = 'translate(31.4 30.7)';
export const FORM_MARK_TRANSFORM = 'translate(4 33) scale(.8)';

export function skillIconSvg({path, detailPath, palette, role, formPath, detail = ''}, attributes = '') {
  const [edge, highlight, shade, accent] = palette;
  const mark = SKILL_ROLE_MARKS[role];
  const color = mark.color || accent;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"${attributes}>`,
    `<path d="${ICON_FRAME_PATH}" fill="#11181d" stroke="${edge}"/><path d="M2 2H46V46H2Z" fill="${shade}" opacity=".58"/><path d="${ICON_BEVEL_PATH}" fill="${edge}" opacity=".27"/>`,
    `<g transform="${MAIN_ICON_TRANSFORM}" fill="none" stroke-linecap="round" stroke-linejoin="round">`,
    path ? `<path d="${path}" stroke="#11161a" stroke-width="6"/><path d="${path}" stroke="${highlight}" stroke-width="2.8"/>` : '',
    detailPath ? `<path d="${detailPath}" stroke="#11161a" stroke-width="4.8"/><path d="${detailPath}" stroke="${accent}" stroke-width="2.7"/>` : '',
    '</g>', detail,
    formPath ? `<path d="${formPath}" transform="${FORM_MARK_TRANSFORM}" fill="none" stroke="${accent}" stroke-width="2.1" stroke-linejoin="round"/>` : '',
    `<path d="${ICON_BADGE_PATH}" fill="#10171d" stroke="${edge}" stroke-width="1"/>`,
    `<path d="${mark.path}" transform="${ROLE_MARK_TRANSFORM}" ${mark.fill ? `fill="${color}"` : `fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"`}/></svg>`
  ].join('');
}
