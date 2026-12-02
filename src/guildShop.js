import {ITEMS} from './data.js';
import {GUILD_RANKS} from './guildHuntData.js';
import {canUseOrvaneGuild,guildRank} from './adventurersGuildContracts.js';
import {WORLD_DAY_SECONDS} from './worldExploration.js';
import {objectInInteractionRange} from './interactionRange.js';
import {hasLineOfSight} from './world.js';
import {gearAcquisitionReason} from './gearItemization.js';
import {addItem} from './player.js';
import {markPartyCollectObjective} from './dialogueSystem.js';

const stock={
  F:[['moonpetal',2,64],['bloodmoss',2,60],['hollowGem',1,56]],
  E:[['spiritFern',2,104],['graveSilver',2,100],['redSealPoppy',2,112]],
  D:[['briarheartTimber',2,152],['watcherGlass',2,160],['dungeonRelicShard',2,172]],
  C:[['dawncarverLens',1,360],['veyrGraveLens',1,390],['watcherGlassCharm',1,420]],
  B:[['veyrglassBlade',1,990],['ashboundMantle',1,940],['dawnwardAegis',1,980]],
  A:[['tideglassHeart',1,1320],['blackbriarCrown',1,1290],['lichboneScythe',1,1310]],
  S:[['ashenExecutionerChest',1,2300],['drownedConvergenceHelm',1,2200],['towerFragment',3,750]]
};
const ranks=Object.keys(GUILD_RANKS);

export function canShopAtGuild(player,world,merchant){
  if(!player?.guildHunting?.joined||!merchant?.guildContractVendor||!world?.objects?.includes(merchant)||
    !objectInInteractionRange(player,merchant)||!hasLineOfSight(world,player.x,player.y,merchant.x,merchant.y))return false;
  return merchant.guildChapter===2?world.mode==='saintOrvane'&&canUseOrvaneGuild(player):world.mode==='capital';
}

export function guildShopSnapshot(owner){
  const elapsed=Number(owner?.worldMemory?.elapsed)||0;
  const day=Number.isFinite(elapsed)?Math.max(1,Math.floor(elapsed/WORLD_DAY_SECONDS)+1):1;
  const ledger=owner?.worldMemory?.guildShop;
  return {day,sold:ledger?.day===day&&Array.isArray(ledger.sold)?ledger.sold:[]};
}

export function guildShopOffers(snapshot,chapter=1){
  if(!snapshot)return [];
  return ranks.slice(0,chapter===2?7:5).map((rank,index)=>{
    const rotation=stock[rank];
    const [id,qty,price]=rotation[(snapshot.day-1+index)%rotation.length];
    const item=ITEMS[id];
    return {id,qty,price,label:item.name+(qty>1?` ×${qty}`:''),detail:item.desc,rank,sold:snapshot.sold.includes(id)};
  });
}

export function guildOfferBlock(player,offer){
  if(ranks.indexOf(guildRank(player))<ranks.indexOf(offer.rank))return `Requires Guild Rank ${offer.rank}.`;
  if(offer.sold)return 'Sold out for today.';
  return gearAcquisitionReason(player,offer.id,offer.qty);
}

export function purchaseGuildOffer(game,player,merchant,itemId,quotedDay){
  if(!canShopAtGuild(player,game.world,merchant))return {ok:false,message:'Speak to an Adventurers Guild Factor to shop.'};
  const snapshot=guildShopSnapshot(game.player);
  const offer=guildShopOffers(snapshot,merchant.guildChapter).find(item=>item.id===itemId);
  if(snapshot.day!==quotedDay||!offer)return {ok:false,message:'The Guild stock has changed. Check today’s offers.'};
  const blocked=guildOfferBlock(player,offer);
  if(blocked)return {ok:false,message:blocked};
  if(!Number.isFinite(player.gold)||player.gold<offer.price)return {ok:false,message:'You need more gold for this purchase.'};
  if(!addItem(player,itemId,offer.qty))return {ok:false,message:'The item could not be added to your inventory.'};
  player.gold-=offer.price;
  game.player.worldMemory ||= {};
  game.player.worldMemory.guildShop={day:snapshot.day,sold:[...snapshot.sold,offer.id]};
  markPartyCollectObjective(player,itemId,offer.qty);
  return {ok:true,message:`Guild Shop purchased ${offer.label} for ${offer.price} gold.`};
}
