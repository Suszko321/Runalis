import {resolveSubclassAbility} from './subclassVariants.js';
import { techniqueIconMarkup } from './combatTechniqueIcons.js';
import { getAbilityById } from './data.js';
// Raster icon markup; semantic names remain on the containing controls/tooltips.
import {itemSprite,itemSpriteMarkup} from './itemSprite.js';
export function sheetIconMarkup(name,index,rows=4,extraClass=''){
  return `<span class="runalis-art-icon ${extraClass}" aria-hidden="true" style="background-image:url('assets/art/sprites/${name}.png');background-size:400% ${rows*100}%;background-position:${index%4*100/3}% ${Math.floor(index/4)*100/(rows-1)}%"></span>`;
}
export function equipmentIconMarkup(item,profile){
  const art=itemSprite(item,profile);
  return art?itemSpriteMarkup(art):null;
}
const WEAPONS=Object.freeze({sword:0,blade:0,dagger:1,axe:2,mace:3,hammer:4,spear:5,bow:6,staff:7,scythe:8,shield:9});
export function artIconMarkup(index,extraClass='') {
  const x=(index%4)*100/3,y=Math.floor(index/4)*100/3;
  return `<span class="runalis-art-icon ${extraClass}" aria-hidden="true" style="background-position:${x}% ${y}%"></span>`;
}
export function weaponIconIndex(type){return WEAPONS[String(type||'').toLowerCase()] ?? null;}
export function itemArtIconIndex(item,profile) {
  if(profile?.slot==='weapon')return weaponIconIndex(profile.weaponType);
  if(item?.type==='currency')return 11;
  if(item?.type==='quest')return /key/i.test(item.name||item.id)?14:15;
  if(/potion|tonic/i.test(item?.name||''))return 10;
  if(/ore|iron chunk|stone chunk/i.test(item?.name||''))return 13;
  if(/herb|flower|petal|sage|moss|poppy/i.test(item?.name||''))return 12;
  return null;
}
export function hudArtIcon(abilityId,fallback,player=null) {
  const ability=getAbilityById(abilityId);
  return techniqueIconMarkup(player&&ability ? resolveSubclassAbility(player,ability) : ability) || baseHudArtIcon(abilityId,fallback);
}
function baseHudArtIcon(abilityId,fallback) {
  const direct=weaponIconIndex(abilityId);
  if(direct!==null)return artIconMarkup(direct);
  const text=String(abilityId||'');
  if(/dagger/i.test(text))return artIconMarkup(1);
  if(/killzone/i.test(text))return artIconMarkup(6);
  if(/bloodlance|soulsiphon/i.test(text))return sheetIconMarkup('icons-extra',3);
  const extra=/hydro|water|tidal|current|riptide|deluge|wellspring|bubble/i.test(text)?1:/lightbringer|sunrise|gleam|dawn|solar/i.test(text)?2:/eldritch|void|rift|blackstar|crimson/i.test(text)?3:/bomb|flam|hellfire/i.test(text)&&!/smoke/i.test(text)?4:/smoke/i.test(text)?5:/trap|caltrop/i.test(text)?6:/grappl/i.test(text)?7:/guard|oath|bastion|judgment|consecrat|bulwark|lastrite|aegis/i.test(text)?0:null;
  if(extra!==null)return sheetIconMarkup('icons-extra',extra);
  if(/arrow|shot/i.test(text))return artIconMarkup(6);
  if(/basicAttack|slash|cleave|strike/i.test(text))return artIconMarkup(0);
  if(/necro|grave|lich|skeleton/i.test(text))return artIconMarkup(8);
  if(/thorn|briar|vine|root/i.test(text))return artIconMarkup(12);
  return fallback;
}
