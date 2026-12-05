import {ITEMS} from './data.js';
import {isGear,instanceGearItem,gearRarity,GEAR_RARITIES} from './gearRarity.js';
import {canCarryGear} from './gearItemization.js';
export const isItemLocked=entry=>entry?.locked===true;
export const itemLockRevision=entry=>Number.isSafeInteger(entry?.itemLockRevision)&&entry.itemLockRevision>=0?entry.itemLockRevision:0;
export function setItemLocked(player,entry,locked){
 const owned=[...(player?.inventory||[]),...Object.values(player?.equippedGear||{}),...(player?.gravecaller?.skeletons||[]).flatMap(s=>Object.values(s.equippedGear||{}))];
 if(!entry||!ITEMS[entry.id]||!owned.includes(entry))return false;
 const value=locked===true;if(isItemLocked(entry)===value)return true;
 entry.locked=value;entry.itemLockRevision=itemLockRevision(entry)+1;return true;
}
export const inventoryDisposalKey=(entry,index)=>entry?`${entry.instanceId||index}:${entry.id}:${entry.qty||1}:${itemLockRevision(entry)}`:null;
export function isGearInstanceEquipped(player,entry){
 const refs=[...Object.values(player?.equippedGear||{}),...(player?.gravecaller?.skeletons||[]).flatMap(s=>Object.values(s.equippedGear||{}))];
 return entry?.instanceId?refs.some(r=>r?.instanceId===entry.instanceId):Object.values(player?.equipment||{}).includes(entry?.id);
}
export function makeGearSaleQuote(player,instanceId){
 const entry=player?.inventory?.find(e=>e.instanceId===instanceId),base=ITEMS[entry?.id];
 if(!entry||!isGear(base)||isItemLocked(entry)||isGearInstanceEquipped(player,entry))return null;
 const item=instanceGearItem(base,entry),grade=gearRarity(base,entry),tier=entry.upgradeTier||1;
 return {instanceId,itemId:entry.id,rarity:grade,tier,lockRevision:itemLockRevision(entry),owner:player.profileId||player.id||player.name,gold:Math.max(1,Math.floor((item.value||4)*.35*(1+.03*(tier-1))))};
}
export function commitGearSale(player,quote){
 const live=quote&&makeGearSaleQuote(player,quote.instanceId);if(!live||JSON.stringify(live)!==JSON.stringify(quote))return false;
 const index=player.inventory.findIndex(e=>e.instanceId===quote.instanceId);player.inventory.splice(index,1);player.gold=(Number(player.gold)||0)+quote.gold;return true;
}

export const MARKET_SALVAGE_IDS=[
 'crackedRelic','banditToken','stolenPurse','hollowEye','watcherGlass','redSealFragment','dungeonRelicShard',
 'shadowResidue','redGlassIchor','fieldstone','blackironOre','oathsteelShard','graveSilver','tideglassCrystal',
 'lumenQuartz','thornstone','hollowGem','deepstone','echorynSoftwood','sturdyHardwood','ashwoodLog',
 'thornwoodBranch','ironwoodCore','spiritwoodSplinter','gravewoodRoot','briarheartTimber','amberResin',
 'blackSap','moonpetal','bloodmoss','thornsilkVine','spiritFern','dawnsage','redSealPoppy','fishOil','fishboneHook'
];
export const marketGoodsSalePrice=item=>Math.max(1,Math.floor((item.value||4)*(MARKET_SALVAGE_IDS.includes(item.id) ? .65 : .35)));

export function makeMarketSaleQuote(player,entry){
 const item=ITEMS[entry?.id],qty=entry?.qty;
 if(!item||item.type==='currency'||item.type==='quest'||item.questItem||item.noTrade||item.soulbound||entry.bound||entry.soulbound||isItemLocked(entry))return null;
 if(!Number.isSafeInteger(qty)||qty<1)return null;
 const gear=isGear(item)?makeGearSaleQuote(player,entry.instanceId):null;
 if(isGear(item)&&(!entry.instanceId||!gear||player.inventory.find(e=>e.instanceId===entry.instanceId)!==entry))return null;
 return {entry,itemId:entry.id,qty,lockRevision:itemLockRevision(entry),gear,gold:gear?.gold??marketGoodsSalePrice(item)*qty};
}

export function commitMarketSales(player,quotes){
 const removed=new Set(quotes.map(q=>q.entry));
 if(!quotes.length||removed.size!==quotes.length||quotes.some(q=>{
  const live=player.inventory.includes(q.entry)&&makeMarketSaleQuote(player,q.entry);
  return !live||live.itemId!==q.itemId||live.qty!==q.qty||live.gold!==q.gold||live.lockRevision!==q.lockRevision||JSON.stringify(live.gear)!==JSON.stringify(q.gear);
 }))return null;
 player.inventory=player.inventory.filter(entry=>!removed.has(entry));
 player.gold=(Number(player.gold)||0)+quotes.reduce((gold,q)=>gold+q.gold,0);
 return quotes.map(({entry,gold,gear})=>({owner:player,entry,gold,gear}));
}

export function marketBuybackBlock(player,receipt){
 const {entry,gold}=receipt;
 if((Number(player.gold)||0)<gold)return 'Not enough gold.';
 if(!canCarryGear(player,entry.id,entry.qty))return 'Make room in your gear bag.';
 if(player.inventory.includes(entry)||(entry.instanceId&&[...player.inventory,...Object.values(player.equippedGear||{}),...(player.gravecaller?.skeletons||[]).flatMap(s=>Object.values(s.equippedGear||{}))].some(copy=>copy?.instanceId===entry.instanceId)))return 'This copy is already owned.';
 return '';
}

export function commitMarketBuyback(player,receipts,receipt){
 const index=receipts.indexOf(receipt);
 if(index<0||receipt.owner!==player||marketBuybackBlock(player,receipt))return false;
 const {entry,gold}=receipt;
 const stack=ITEMS[entry.id].stack&&player.inventory.find(copy=>{
  if(copy.id!==entry.id||isItemLocked(copy))return false;
  const keys=new Set([...Object.keys(copy),...Object.keys(entry)]);keys.delete('qty');
  return [...keys].every(key=>copy[key]===entry[key]);
 });
 if(stack)stack.qty+=entry.qty;
 else player.inventory.push(entry);
 player.gold-=gold;
 receipts.splice(index,1);
 return true;
}
export function gearDeconstructionRewards(item){
 const rank=GEAR_RARITIES[gearRarity(item)].rank,rewards=[['ironScrap',[1,2,3,5,8,12][rank]]];
 if(rank>=2)rewards.push(['arcaneDust',[0,0,1,3,6,10][rank]]);
 const gathered=['bow','staff','spiritFocus','grimoire'].includes(item.weaponType)?'sturdyHardwood':item.type==='armour'?'amberResin':item.type==='trinket'?'fieldstone':'blackironOre';
 rewards.push([gathered,1+Math.floor(rank/2)]);if(rank>=4)rewards.push(['towerFragment',rank-3]);return rewards;
}
