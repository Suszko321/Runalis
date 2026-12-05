import {equipmentPurpose,equipmentScaling,abilitySummary} from './uiInformation.js';
import {gearAcquisitionReason,gearBagCount} from './gearItemization.js';
import {ORRAKAI_PRACTICE_OFFERS,practiceMerchantKind} from './commonWeaponData.js';
import {ORRAKAI_BEGINNER_ARMOUR_STOCK} from './beginnerArmourData.js';
import {armourWeightLabel} from './trainingProfiles.js';
import {itemIconMarkup} from './gearVisualStyle.js';
import {makeMarketSaleQuote,commitMarketSales,MARKET_SALVAGE_IDS,marketGoodsSalePrice,marketBuybackBlock,commitMarketBuyback,isItemLocked} from './gearServices.js';
import {GEAR_RARITIES,canonicalGearRarity} from './gearRarity.js';
import {guildRank} from './adventurersGuildContracts.js';
import {canShopAtGuild,guildShopSnapshot,guildShopOffers,guildOfferBlock,purchaseGuildOffer} from './guildShop.js';
import {calculateDisplayWeaponDamage} from './panelInventory.js';
import {MYTHICAL_SETS} from './mythicalEquipmentData.js';
import { SKILL_SCROLL_OFFERS, ORVANE_CANTICLES, purchaseSkillScroll } from './skillScrollSystem.js';
import {menuDirection,directionalMenuItem} from './menuNavigation.js';
import { handleMenuSheetInput, menuSheetItemVisible, prepareMenuSheets,captureTouchMenuScroll,isTouchMenuInteraction } from './menuSheets.js';
// shopSystem.js
// Controller-friendly survival market overlay.

import { ITEMS,getAbilityById } from './data.js';
import { addItem, countItem } from './player.js';
import { addLootText, addStatusText } from './floatingText.js';
import { playSfx } from './audioSystem.js';
import { markPartyCollectObjective } from './dialogueSystem.js';

const MARKET_OFFERS = [
  ...SKILL_SCROLL_OFFERS,
  ...['drownedConvergence','beastSovereign','ashenExecutioner','blightedStar','pilgrimVigil'].map(setId=>{const id=MYTHICAL_SETS[setId].pieces.find(id=>ITEMS[id].slot==='trinket') || MYTHICAL_SETS[setId].pieces[0];return {id,qty:1,price:1250,label:ITEMS[id].name,detail:'Rare commission: one Mythical set piece, always Tier 1. Explore its themed dungeon for matching gear.'};}).filter(offer=>ITEMS[offer.id]),
  { id: 'crudeFishingRod', qty: 1, price: 24, label: 'Crude Fishing Rod', detail: 'Basic rod for first fishing routes.' },
  { id: 'oldForagersKnife', qty: 1, price: 24, label: 'Old Forager\'s Knife', detail: 'Basic tool for herbs, roots, and rare plant starts.' },
  { id: 'crackedPickaxe', qty: 1, price: 26, label: 'Cracked Pickaxe', detail: 'Basic tool for stone and ore nodes.' },
  { id: 'wornHatchet', qty: 1, price: 24, label: 'Worn Hatchet', detail: 'Basic tool for woodcutting nodes.' },
  { id: 'ironPickaxe', qty: 1, price: 48, label: 'Iron Pickaxe', detail: 'Improves mining yield and rare material odds.' },
  { id: 'handScythe', qty: 1, price: 36, label: 'Hand Scythe', detail: 'Improves foraging yield and ration finds.' },
  { id: 'fishingRod', qty: 1, price: 42, label: 'Fishing Rod', detail: 'Unlocks a better fishing minigame target window.' },
  { id: 'fishingTackle', qty: 5, price: 20, label: 'Fishing Tackle x5', detail: 'Boosts rare fish odds. Sometimes consumed.' },
  { id: 'pilgrimsFocus', qty: 1, price: 58, label: 'Pilgrim\'s Focus', detail: 'A Spirit Focus weapon that fires stamina-based Focus Bolts.' },
  { id: 'fieldRations', qty: 10, price: 42, label: 'Field Rations x10', detail: 'Heals HP/stamina and fuels expeditions.' },
  { id: 'shrineTonic', qty: 1, price: 24, label: 'Shrine Tonic', detail: 'Restores HP, stamina, and awakened spirit.' },
  { id: 'patchedRoadLeathers', qty: 1, price: 34, label: 'Patched Road Leathers', detail: 'Simple chest armour for fresh expeditions.' },
  { id: 'scavengedIronHelm', qty: 1, price: 28, label: 'Scavenged Iron Helm', detail: 'Basic head protection from frontier salvage.' },
  { id: 'riverReed', qty: 5, price: 12, label: 'River Reed x5', detail: 'Basic bindings for tools, tackle, meals, and travel preparation.' },
  { id: 'tornHide', qty: 4, price: 16, label: 'Torn Hide x4', detail: 'Useful for early armour repairs and survival crafting.' },
  { id: 'wildSinew', qty: 2, price: 22, label: 'Wild Sinew x2', detail: 'Used for bows, bindings, and reinforced gear.' },
  { id: 'ironOre', qty: 3, price: 18, label: 'Black Iron Ore x3', detail: 'Basic metal for equipment and tool crafting.' },
  { id: 'ironScrap', qty: 3, price: 18, label: 'Iron Scrap x3', detail: 'Used for tool crafting and gear upgrades.' },
  { id: 'arcaneDust', qty: 1, price: 28, label: 'Arcane Dust', detail: 'Used in runecraft and higher upgrades.' }
];

const MARKET_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'skills', label: 'Skill Scrolls' },
  { id: 'tools', label: 'Tools' },
  { id: 'gear', label: 'Gear' },
  { id: 'food', label: 'Food' },
  { id: 'materials', label: 'Materials' },
  { id: 'sell', label: 'Sell' }
];
const GUILD_MARKET_CATEGORIES=MARKET_CATEGORIES.filter(category=>['all','gear','materials','sell'].includes(category.id));

export function openMarketShop(game, merchant = null, {guild=false,snapshot=null}={}) {
  if (!game?.player) return false;
  const hostGame = game.hostGame || game;
  if(guild&&!snapshot&&!canShopAtGuild(game.player,hostGame.world,merchant))return false;
  if(game.player.networkRemote&&hostGame.onlineSession?.delegateService(game.player,{type:guild?'guildShop':'shop'},merchant))return true;
  if(hostGame.marketShop?.active&&document.getElementById('marketShopOverlay')?.classList.contains('active'))return hostGame.marketShop.actor===game.player;
  hostGame.setUiOwner?.(game.player);

  injectShopStyles();

  let overlay = document.getElementById('marketShopOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'marketShopOverlay';
    overlay.className = 'market-shop-overlay';
    document.body.appendChild(overlay);
  }

  hostGame.marketShop = {
    active: true,
    actorName: game.player.name || null,
    actor: game.player,
    ownerSlot: game.player.slot || game.player.playerNumber || 1,
    controllerSlotIndex: game.player.controllerSlotIndex ?? null,
    selectedIndex: 0,
    categoryId: merchant?.skillMerchant ? 'skills' : 'all',
    merchantName: merchant?.skillMerchant ? 'Ilyra, Pact Scribe' : null,
    stockId: guild?'guild':merchant?.orvaneStock || practiceMerchantKind(merchant),
    merchant,
    guildSnapshot:guild?(snapshot||guildShopSnapshot(hostGame.player)):null,
    saleView:'sell',
    buyback:[],
    lastPurchaseAt: 0
  };
  game.marketShop = hostGame.marketShop;
  if(hostGame.marketShop.stockId)hostGame.marketShop.merchantName=guild?'Guild Shop':merchant.name;
  overlay.__runalisGame = game;
  hostGame.applyOwnedMenuViewport?.(overlay, game.player);
  overlay.innerHTML = createMarketShopHtml(game.player, hostGame.marketShop);
  overlay.classList.add('active');
  overlay.dataset.marketSelectedIndex = '0';
  overlay.dataset.marketCategoryId = hostGame.marketShop.categoryId;
  overlay.dataset.ownerSlot = String(hostGame.marketShop.ownerSlot);
  if (hostGame.marketShop.controllerSlotIndex !== null) {
    overlay.dataset.controllerSlotIndex = String(hostGame.marketShop.controllerSlotIndex);
  } else {
    delete overlay.dataset.controllerSlotIndex;
  }
  overlay.tabIndex = -1;

  bindMarketShopEvents(game, overlay);
  applyMarketShopFocus(overlay);
  overlay.focus();
  return true;
}

export function handleMarketShopControllerInput(input) {
  const overlay = document.getElementById('marketShopOverlay');
  if (!overlay?.classList.contains('active')) return false;

  if (handleMenuSheetInput(input, overlay)) {
    const row = [...overlay.querySelectorAll('[data-market-row]')].find(menuSheetItemVisible);
    if (row) row.click();
    return true;
  }
  const game = overlay.__runalisGame;
  const state = getMarketShopState(game, overlay);
  const offers = getFilteredMarketOffers(state);

  if (input?.rbPressed || input?.rightShoulderPressed || input?.tabRightPressed) {
    changeMarketCategory(game, overlay, 1);
    return true;
  }

  if (input?.lbPressed || input?.leftShoulderPressed || input?.tabLeftPressed) {
    changeMarketCategory(game, overlay, -1);
    return true;
  }

  if (input?.cancelPressed || input?.backPressed) {
    closeMarketShop(overlay.__runalisGame);
    return true;
  }

  if (input?.xPressed && state.categoryId!=='sell') {
    overlay.querySelector('[data-market-category="sell"]')?.click();
    return true;
  }

  const direction=menuDirection(input);
  if(direction){
    const sales=[...overlay.querySelectorAll('[data-market-sale-row]:enabled')],saleIndex=sales.indexOf(document.activeElement);
    if(saleIndex>=0&&['up','down'].includes(direction)){
      const next=sales[saleIndex+(direction==='down'?1:-1)];
      if(next){next.focus({preventScroll:true});next.scrollIntoView({block:'nearest',inline:'nearest'});return true;}
    }
    const items=getMarketShopFocusableElements(overlay).filter(menuSheetItemVisible);
    const current=items.includes(document.activeElement)?document.activeElement:overlay.querySelector('.market-offer-row.selected');
    const next=directionalMenuItem(items,current,direction);
    if(next?.matches('[data-market-row]'))next.click();
    else if(next){overlay.querySelectorAll('.shop-controller-focus').forEach(e=>e.classList.remove('shop-controller-focus'));next.classList.add('shop-controller-focus');next.focus({preventScroll:true});next.scrollIntoView({block:'nearest',inline:'nearest'});}
    return true;
  }

  if (input?.confirmPressed) {
    const focused=document.activeElement;
    if(overlay.contains(focused)&&focused.matches('button:not([data-market-row])')){focused.click();return true;}
    if(state.categoryId==='sell')return true;
    const selected = offers[clampIndex(state.selectedIndex || 0, offers.length)];
    if (selected) {
      buyMarketOffer(game, selected.id);
      refreshMarketShop(game, overlay);
    }
    return true;
  }

  return true;
}

function createMarketShopHtml(player, state = null) {
  const safeState = state || {};
  const categoryId = MARKET_CATEGORIES.some(category => category.id === safeState.categoryId)
    ? safeState.categoryId
    : 'all';
  const guild=safeState.stockId==='guild';
  const selling=categoryId==='sell';
  const offers = getFilteredMarketOffers(safeState);
  const selectedIndex = clampIndex(safeState.selectedIndex || 0, offers.length);
  const selected = offers[selectedIndex] || offers[0] || null;

  return cleanMarketShopText(`
    <div class="market-shop-panel" role="dialog" aria-modal="true" aria-label="Market shop">
      <div class="market-shop-header">
        <div>
          <span>${guild?`Rank ${guildRank(player)} · Day ${safeState.guildSnapshot.day} · Restocks at dawn`:safeState.stockId?.startsWith('orvane')?'Saint Orvane':safeState.stockId?'Orrakai · Common Beginner Gear':safeState.merchantName ? 'Orrakai · Skill Merchant' : 'Capital Market'}</span>
          <h2>${safeState.merchantName || 'Survival Goods'}</h2>
        </div>
        <p>Gold <b>${Math.max(0, Number(player.gold || 0))}</b></p>
      </div>

      <div class="market-shop-tabs${guild?' guild-shop-tabs':''}" role="tablist" aria-label="Market categories">
        ${(guild?GUILD_MARKET_CATEGORIES:MARKET_CATEGORIES).map(category => marketCategoryButton(category, categoryId)).join('')}
      </div>

      ${selling ? marketSalePanel(player,safeState) : `<div class="market-shop-body">
        <div class="market-shop-list" role="listbox" aria-label="Market goods">
          ${offers.map((offer, index) => marketOfferRow(player, offer, index, index === selectedIndex)).join('')}
        </div>
        <div class="market-shop-detail">
          ${marketOfferDetail(player, selected)}
        </div>
      </div>`}

      <div class="market-shop-actions">
        <span class="market-shop-hint">${selling?'D-pad select · A confirm · LB/RB category':guild?'One lot per offer each day':'D-pad select · A buy · X Sell tab · LB/RB category'}</span>
        <span>Gear bag: ${gearBagCount(player)} / 20</span>
        <button type="button" data-market-close>Leave</button>
      </div>
    </div>
  `);
}

function marketSaleQuotes(player){
  return (player.inventory||[]).map(entry=>makeMarketSaleQuote(player,entry)).filter(Boolean);
}

function marketSalePanel(player,state){
  const buyingBack=state.saleView==='buyback';
  const rows=buyingBack?state.buyback:marketSaleQuotes(player);
  const pending=state.pendingSale;
  const total=rows.reduce((gold,row)=>gold+row.gold,0);
  const busy=state.guildPurchasePending;
  return `
    <div class="market-sale-toolbar">
      <button type="button" data-market-sale-view="sell" aria-pressed="${!buyingBack}">Inventory</button>
      <button type="button" data-market-sale-view="buyback" aria-pressed="${buyingBack}">Buy Back (${state.buyback.length})</button>
      ${buyingBack?'':`<button type="button" data-market-sell-all ${!rows.length||busy?'disabled':''}>${pending?.all?'Confirm Sell All':'Sell All'} · ${pending?.all?pending.gold:total}g</button>`}
    </div>
    <p class="market-sale-status" role="status">${escapeHtml(busy?'Finishing Guild purchase…':state.saleNotice||(buyingBack?'Sold items can be bought back at the same price until you leave this shop.':'Locked, equipped and protected items are kept.'))}</p>
    <div class="market-shop-list market-sale-list" role="group" aria-label="${buyingBack?'Buyback items':'Items you can sell'}">
      ${rows.map((row,index)=>marketSaleRow(player,row,index,buyingBack,pending,busy)).join('')||`<p class="market-empty">${buyingBack?'Nothing sold during this visit.':'No items available to sell.'}</p>`}
    </div>`;
}

function marketSaleRow(player,{entry,gold,gear},index,buyingBack,pending,busy){
  const item=ITEMS[entry.id];
  const grade=gear?GEAR_RARITIES[gear.rarity]:null;
  const label=grade?`${grade.name} ${item.name}`:item.name;
  const blocked=buyingBack?marketBuybackBlock(player,{entry,gold}):'';
  const action=buyingBack?'Buy back':pending?.quotes[0]?.entry===entry&&!pending.all?'Confirm sale':'Sell';
  return `<button type="button" class="market-sale-row" data-market-sale-row="${index}" ${gear?`data-market-gear-sell="${escapeHtml(gear.instanceId)}"`:''} ${blocked||busy?'disabled':''}>
    <span ${grade?`style="color:${grade.color}"`:''}>${escapeHtml(label)}${entry.qty>1?` ×${entry.qty}`:''}</span>
    ${gear?`<small>Tier ${gear.tier}</small>`:''}<b>${blocked||`${action} · ${gold}g`}</b></button>`;
}

function marketCategoryButton(category, currentId) {
  const active = category.id === currentId;

  return `
    <button type="button" class="market-category-button${active ? ' active' : ''}" data-market-category="${category.id}" aria-selected="${active ? 'true' : 'false'}">
      ${escapeHtml(category.label)}
    </button>
  `;
}

function marketOfferRow(player, offer, index, selected) {
  const item = ITEMS[offer.id];
  const owned = countItem(player, offer.id);
  const canBuy = (player.gold || 0) >= offer.price;
  const duplicateTool = (item?.type === 'tool' && !item.stack && owned > 0) || (item?.type === 'scroll' && (owned > 0 || player.knownAbilities?.includes(item.learnsAbility)));
  const disabled = !canBuy || duplicateTool || !!(offer.rank?guildOfferBlock(player,offer):gearAcquisitionReason(player,offer.id,offer.qty));
  const meta = getMarketOfferMeta(offer);
  const quality=offer.rank&&item.slot?GEAR_RARITIES[canonicalGearRarity(item.rarity)].color:offer.gearRarity?'#ffffff':null;

  return `
    <button type="button" class="market-offer-row${selected ? ' selected' : ''}" data-market-row="${index}" data-market-offer="${offer.id}" aria-selected="${selected ? 'true' : 'false'}">
      <span class="market-offer-name" ${quality?`style="color:${quality}"`:''}>${escapeHtml(offer.label)}</span>
      <span class="market-offer-meta">${escapeHtml(meta)}${owned ? ` - Owned ${owned}` : ''}</span>
      <span class="market-offer-price${disabled ? ' disabled' : ''}">${offer.sold?'Sold out':duplicateTool ? 'Owned' : `${offer.price}g`}</span>
    </button>
  `;
}

function marketOfferDetail(player, offer) {
  if (!offer) {
    return '<p class="market-empty">No goods in this category.</p>';
  }

  const item = ITEMS[offer.id];
  const owned = countItem(player, offer.id);
  const canBuy = (player.gold || 0) >= offer.price;
  const duplicateTool = (item?.type === 'tool' && !item.stack && owned > 0) || (item?.type === 'scroll' && (owned > 0 || player.knownAbilities?.includes(item.learnsAbility)));
  const blocked=offer.rank?guildOfferBlock(player,offer):gearAcquisitionReason(player,offer.id,offer.qty);
  const disabled = !canBuy || duplicateTool || !!blocked;
  const statBits = [
    item?.type==='weapon'?`Strike power ${calculateDisplayWeaponDamage(player,item,{id:item.id,upgradeTier:1})}`:null,
    item?.type==='weapon'?`Scales with ${equipmentScaling(item)}`:null,
    item?.armour ? `Armour +${item.armour}` : null,
    item?.power&&item?.type!=='weapon' ? `Power +${item.power}` : null,
    item?.spirit ? `Spirit +${item.spirit}` : null,
    item?.heal ? `Heal ${item.heal}` : null,
    item?.stamina ? `Stamina ${item.stamina}` : null,
    owned ? `Owned ${owned}` : null
  ].filter(Boolean);

  return `
    <div class="market-detail-card">
      <span class="market-detail-kicker">${escapeHtml(getMarketOfferMeta(offer))}</span>
      <h3>${offer.gearRarity||offer.rank&&item.slot?itemIconMarkup(item):''}${escapeHtml(offer.label)}</h3>
      ${offer.gearRarity?'<p style="color:#ffffff">Common · +1/20 · No class or level requirement</p>':''}
      <p>${escapeHtml(duplicateTool ? 'Already owned.' : item?.type==='scroll'?`Learn ${getAbilityById(item.learnsAbility)?.name}: ${abilitySummary(getAbilityById(item.learnsAbility))}`:item?.slot?equipmentPurpose(item):offer.detail || item?.desc || 'A practical market good.')}</p>
      <div class="market-detail-stats">
        ${statBits.map(bit => `<span>${escapeHtml(bit)}</span>`).join('')}
      </div>
      ${MYTHICAL_SETS[item?.setId]?`<p><b>${escapeHtml(MYTHICAL_SETS[item.setId].name)} · Tier 1 commission.</b> Collect three matching pieces to complete the set. ${escapeHtml(MYTHICAL_SETS[item.setId].effects[3])}</p>`:''}
      ${blocked?`<p role="status">${escapeHtml(blocked)}</p>`:''}
      <button type="button" class="market-buy-button" data-market-buy="${offer.id}" ${disabled ? 'disabled' : ''}>
        ${offer.sold?'Sold Out':offer.rank&&blocked?.startsWith('Requires Guild Rank')?`Rank ${offer.rank} Required`:duplicateTool ? 'Already Owned' : canBuy ? `Buy - ${offer.price} Gold` : `Need ${Math.max(0, offer.price - (player.gold || 0))} More Gold`}
      </button>
    </div>
  `;
}

function bindMarketShopEvents(game, overlay) {
  if(overlay.dataset.marketCategoryId==='sell')bindMarketSaleEvents(game,overlay);
  overlay.querySelectorAll('[data-market-category]').forEach(button => {
    button.addEventListener('click', () => {
      const state = getMarketShopState(game, overlay);
      state.categoryId = button.dataset.marketCategory || 'all';
      state.selectedIndex = 0;
      state.pendingSale = null;
      state.saleNotice = '';
      refreshMarketShop(game, overlay);
    });
  });

  overlay.querySelectorAll('[data-market-row]').forEach(button => {
    button.addEventListener('click', () => {
      const state = getMarketShopState(game, overlay);
      state.selectedIndex = Number(button.dataset.marketRow || 0);
      refreshMarketShop(game, overlay);
    });
  });

  overlay.querySelectorAll('[data-market-buy]').forEach(button => {
    button.addEventListener('click', () => {
      buyMarketOffer(game, button.dataset.marketBuy);
      refreshMarketShop(game, overlay);
    });
  });

  overlay.querySelector('[data-market-close]')?.addEventListener('click', () => {
    closeMarketShop(game);
  });

  overlay.onkeydown = event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeMarketShop(game);
      return;
    }

    if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Enter', 'PageDown', 'PageUp'].includes(event.key)) return;
    event.preventDefault();

    handleMarketShopControllerInput({
      downPressed: event.key === 'ArrowDown',
      upPressed: event.key === 'ArrowUp',
      rightPressed: event.key === 'ArrowRight',
      leftPressed: event.key === 'ArrowLeft',
      tabRightPressed: event.key === 'PageDown',
      tabLeftPressed: event.key === 'PageUp',
      confirmPressed: event.key === 'Enter'
    });
  };
}

function bindMarketSaleEvents(game,overlay){
  const state=getMarketShopState(game,overlay),player=game.player;
  const buyingBack=state.saleView==='buyback';
  const rows=buyingBack?[...state.buyback]:marketSaleQuotes(player);
  const refresh=()=>refreshMarketShop(game,overlay);
  const confirmSale=(quotes,all)=>{
    if(!quotes.length||state.guildPurchasePending)return;
    const pending=state.pendingSale;
    if(pending&&pending.all===all&&(all||pending.quotes[0].entry===quotes[0].entry)){
      const sold=commitMarketSales(player,pending.quotes);
      state.pendingSale=null;
      state.saleNotice=sold?`Sold ${pending.qty} item${pending.qty===1?'':'s'} for ${pending.gold} gold. Buy Back is available until you leave.`:'Inventory changed. Review the sale and try again.';
      if(sold){
        state.buyback.unshift(...sold);
        game.log?.(state.saleNotice);
        playSfx('ui',{volume:.7,throttle:.08});
      }
    }else{
      const gold=quotes.reduce((sum,q)=>sum+q.gold,0),qty=quotes.reduce((sum,q)=>sum+q.qty,0);
      state.pendingSale={all,quotes,gold,qty};
      state.saleNotice=`Confirm to sell ${qty} item${qty===1?'':'s'} for ${gold} gold.`;
    }
    refresh();
  };
  overlay.querySelector('[data-market-sell-all]')?.addEventListener('click',()=>confirmSale(rows,true));
  overlay.querySelectorAll('[data-market-sale-view]').forEach(button=>button.onclick=()=>{
    state.saleView=button.dataset.marketSaleView;
    state.pendingSale=null;
    state.saleNotice='';
    refresh();
  });
  overlay.querySelectorAll('[data-market-sale-row]').forEach(button=>button.onclick=()=>{
    const row=rows[Number(button.dataset.marketSaleRow)];
    if(!row||state.guildPurchasePending)return;
    if(!buyingBack){confirmSale([row],false);return;}
    const restored=commitMarketBuyback(player,state.buyback,row);
    state.saleNotice=restored?`Bought back ${ITEMS[row.entry.id].name} for ${row.gold} gold.`:marketBuybackBlock(player,row)||'This sale is no longer available.';
    if(restored){game.log?.(state.saleNotice);playSfx('loot',{volume:.74});}
    refresh();
  });
}

export function buyMarketOffer(game, itemId) {
  if(!game?.player)return false;
  const state = getMarketShopState(game, document.getElementById('marketShopOverlay'));
  if(state.stockId==='guild'){
    const host=game.hostGame||game;
    if(host.onlineSession?.role==='guest'){
      if(state.guildPurchasePending)return false;
      state.guildPurchasePending=host.onlineSession.requestGuildPurchase(itemId,state.guildSnapshot.day);
      return state.guildPurchasePending;
    }
    const result=purchaseGuildOffer(host,game.player,state.merchant,itemId,state.guildSnapshot.day);
    state.guildSnapshot=guildShopSnapshot(host.player);
    game.log?.(result.message);
    if(result.ok){
      playSfx('loot',{volume:.74});
      host.save?.(false);
    }
    return result.ok;
  }
  const offer = marketOffersForStock(state.stockId).find(entry => entry.id === itemId);
  if (!offer) return false;

  const player = game.player;
  const item = ITEMS[itemId];
  const acquisition=gearAcquisitionReason(player,itemId,offer.qty||1);
  if(acquisition){game.log?.(acquisition);return false;}
  const now = performance.now();

  if (now - Number(state.lastPurchaseAt || 0) < 140) return false;

  if (item?.type === 'tool' && !item.stack && countItem(player, itemId) > 0) {
    game.log?.(`You already own ${item.name}.`);
    return false;
  }

  if ((player.gold || 0) < offer.price) {
    addStatusText(player, 'Not Enough Gold', { color: '#d9ad4f' });
    return false;
  }

  if (item.type === 'scroll') {
    const result = purchaseSkillScroll(player,itemId,state.stockId);
    game.log?.(result.ok ? `Purchased ${offer.label}. Read it in your inventory.` : result.reason);
    if (result.ok) { state.lastPurchaseAt=now; playSfx('loot',{volume:.7}); }
    return result.ok;
  }
  const metadata=offer.gearRarity?{gearRarity:offer.gearRarity,rarityRollVersion:1,itemLevel:1,upgradeTier:1}:{};
  if(!addItem(player,itemId,offer.qty,metadata))return false;
  state.lastPurchaseAt = now;
  player.gold -= offer.price;
  player.gold = Math.max(0, Number(player.gold || 0));
  markPartyCollectObjective(player, itemId, offer.qty);
  game.log?.(`Market: bought ${offer.label} for ${offer.price} gold.`);
  addLootText(player, offer.label, { color: item?.type === 'tool' ? '#ffcc66' : '#d9ad4f' });
  playSfx('loot', { volume: 0.74, throttle: 0.08 });
  return true;
}

export function sellMarketSalvage(game) {
  const player = game?.player;
  if (!player) return false;

  let soldValue = 0;
  let soldCount = 0;

  for (const itemId of MARKET_SALVAGE_IDS) {
    let remaining=itemId==='crackedRelic'?1:3;
    for(const entry of [...(player.inventory||[])]){
      if(entry.id!==itemId||isItemLocked(entry)||remaining<=0)continue;
      const sellQty=Math.min(Math.max(0,Number(entry.qty)||0),remaining);if(!sellQty)continue;
      entry.qty-=sellQty;if(entry.qty<=0)player.inventory.splice(player.inventory.indexOf(entry),1);
      remaining-=sellQty;soldValue+=marketGoodsSalePrice(ITEMS[itemId])*sellQty;soldCount+=sellQty;
    }
  }

  if (soldValue <= 0) {
    game.log?.('Market: no salvage goods to sell.');
    addStatusText(player, 'No Salvage', { color: '#9facbf' });
    return false;
  }

  player.gold += soldValue;
  game.log?.(`Market: sold ${soldCount} salvage item${soldCount === 1 ? '' : 's'} for ${soldValue} gold.`);
  addLootText(player, `${soldValue} Gold`, { color: '#d9ad4f' });
  playSfx('ui', { volume: 0.7, throttle: 0.08 });
  return true;
}

function getMarketShopState(game, overlay = null) {
  const hostGame = game?.hostGame || game;
  const state = hostGame?.marketShop || game?.marketShop || {};
  const categoryId = overlay?.dataset.marketCategoryId || state.categoryId || 'all';

  state.categoryId = MARKET_CATEGORIES.some(category => category.id === categoryId)
    ? categoryId
    : 'all';
  state.selectedIndex = Math.max(0, Number(overlay?.dataset.marketSelectedIndex ?? state.selectedIndex ?? 0));
  state.lastPurchaseAt = Math.max(0, Number(state.lastPurchaseAt || 0));

  if (hostGame) hostGame.marketShop = state;
  if (game && game !== hostGame) game.marketShop = state;
  return state;
}

function changeMarketCategory(game, overlay, direction) {
  const state = getMarketShopState(game, overlay);
  const categories=state.stockId==='guild'?GUILD_MARKET_CATEGORIES:MARKET_CATEGORIES;
  const currentIndex = Math.max(0, categories.findIndex(category => category.id === state.categoryId));
  const nextIndex = (currentIndex + Math.sign(direction || 1) + categories.length) % categories.length;

  state.categoryId = categories[nextIndex].id;
  state.selectedIndex = 0;
  state.pendingSale = null;
  state.saleNotice = '';
  refreshMarketShop(game, overlay);
}

export function marketOffersForStock(stockId){
  if(stockId==='guild')return [];
  if(stockId==='orvaneCanticles')return ORVANE_CANTICLES;
  if(stockId==='orvaneExchange'||stockId==='orvaneApothecary'){
    const stock=stockId==='orvaneExchange'?[['orvaneBellblade',220],['orvaneMantle',170],['fieldRations',5]]:[['orvaneSalve',44],['shrineTonic',24]];
    return stock.map(([id,price])=>({id,price,qty:1,label:ITEMS[id].name,detail:ITEMS[id].desc}));
  }
  if(!Object.hasOwn(ORRAKAI_PRACTICE_OFFERS,stockId))return MARKET_OFFERS;
  const armour = ORRAKAI_BEGINNER_ARMOUR_STOCK[stockId].map(([id,price]) => ({
    id,price,qty:1,label:ITEMS[id].name,detail:ITEMS[id].desc,gearRarity:'common'
  }));
  const gear = [...ORRAKAI_PRACTICE_OFFERS[stockId],...armour];
  return stockId==='alchemist'?[...gear,...SKILL_SCROLL_OFFERS.filter(o=>o.id==='summonWolfScroll')]:gear;
}
function getFilteredMarketOffers({categoryId='all',stockId,merchant,guildSnapshot}) {
  if(categoryId==='sell')return [];
  const offers=stockId==='guild'?guildShopOffers(guildSnapshot,merchant.guildChapter):marketOffersForStock(stockId);
  if (categoryId === 'all') return offers;

  return offers.filter(offer => getMarketOfferCategory(offer) === categoryId);
}

function getMarketOfferCategory(offer) {
  const item = ITEMS[offer?.id];
  if (!item) return 'materials';
  if (item.type === 'scroll') return 'skills';
  if (item.type === 'tool') return 'tools';
  if (item.type === 'weapon' || item.type === 'armour' || item.slot) return 'gear';
  if (item.type === 'food' || item.type === 'consumable' || offer.id === 'fieldRations' || offer.id === 'shrineTonic') return 'food';
  return 'materials';
}

function getMarketOfferMeta(offer) {
  const item = ITEMS[offer?.id];
  if(offer.rank)return `Rank ${offer.rank} · ${item.slot?GEAR_RARITIES[canonicalGearRarity(item.rarity)].name:formatMarketLabel(item.rarity)}`;
  const category = MARKET_CATEGORIES.find(entry => entry.id === getMarketOfferCategory(offer));
  return armourWeightLabel(item) || category?.label || formatMarketLabel(item?.type || 'Goods');
}

function formatMarketLabel(value) {
  return String(value || '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^\w/, letter => letter.toUpperCase());
}

function clampIndex(index, length) {
  const safeLength = Math.max(0, Number(length || 0));
  if (!safeLength) return 0;
  return Math.max(0, Math.min(safeLength - 1, Number(index || 0)));
}

function refreshMarketShop(game, overlay) {
  // The event handler has already updated state. Reading the previous DOM here
  // would undo the selected category/row before the new ledger is rendered.
  const state = getMarketShopState(game);
  const sameView=overlay.dataset.marketCategoryId===state.categoryId&&(state.categoryId!=='sell'||overlay.dataset.saleView===state.saleView);
  const restoreScroll=sameView?captureTouchMenuScroll(overlay):()=>{};
  const focused=overlay.contains(document.activeElement)?document.activeElement:null;
  const saleFocus=focused?.hasAttribute('data-market-sell-all')?'[data-market-sell-all]:enabled':focused?.matches('[data-market-sale-row]')&&sameView?`[data-market-sale-row="${focused.dataset.marketSaleRow}"]:enabled`:null;
  const offers = getFilteredMarketOffers(state);
  state.selectedIndex = clampIndex(state.selectedIndex || 0, offers.length);
  overlay.dataset.marketSelectedIndex = String(state.selectedIndex);
  overlay.dataset.marketCategoryId = state.categoryId || 'all';
  overlay.dataset.saleView=state.saleView;
  overlay.innerHTML = createMarketShopHtml(game.player, state);
  bindMarketShopEvents(game, overlay);
  applyMarketShopFocus(overlay,saleFocus);
  restoreScroll();
}

export function updateGuildMarketShop(game,snapshot=null,force=false){
  const state=game.marketShop;
  if(!state?.active||state.stockId!=='guild')return;
  if(!snapshot){
    if(game.onlineSession?.role==='guest')return;
    snapshot=guildShopSnapshot(game.player);
  }
  if(!force&&state.guildSnapshot.day===snapshot.day&&state.guildSnapshot.sold.join()===snapshot.sold.join())return;
  if(state.guildSnapshot.day!==snapshot.day)state.selectedIndex=0;
  state.guildSnapshot=snapshot;
  const overlay=document.getElementById('marketShopOverlay');
  if(overlay?.__runalisGame)refreshMarketShop(overlay.__runalisGame,overlay);
}

export function finishGuildMarketPurchase(game,snapshot){
  if(game.marketShop?.stockId==='guild')game.marketShop.guildPurchasePending=false;
  updateGuildMarketShop(game,snapshot,true);
}

export function closeMarketShop(game,{announce=true}={}) {
  const hostGame = game?.hostGame || game;
  const overlay = document.getElementById('marketShopOverlay');
  if (overlay) {
    overlay.classList.remove('active');
    overlay.innerHTML = '';
    overlay.__runalisGame = null;
    delete overlay.dataset.ownerSlot;
    delete overlay.dataset.controllerSlotIndex;
  }

  if (hostGame?.marketShop) {
    hostGame.marketShop.active = false;
    hostGame.marketShop = null;
  }

  if (game && game !== hostGame) {
    game.marketShop = null;
  }

  if(announce)game?.log?.('You leave the market.');
}

function getMarketShopFocusableElements(overlay) {
  return Array.from(overlay.querySelectorAll('button')).filter(element => {
    if (!element || element.disabled) return false;
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
}

function applyMarketShopFocus(overlay,saleFocus=null) {
  overlay.querySelectorAll('.shop-controller-focus').forEach(element => {
    element.classList.remove('shop-controller-focus');
  });

  const selected = overlay.dataset.marketCategoryId==='sell'
    ?(saleFocus&&overlay.querySelector(saleFocus))||overlay.querySelector('[data-market-sale-view][aria-pressed="true"]')
    :overlay.querySelector('.market-offer-row.selected')||overlay.querySelector('.market-category-button.active');
  if (!selected) return;

  selected.classList.add('shop-controller-focus');
  prepareMenuSheets();
  selected.focus?.({ preventScroll: true });
  if (!isTouchMenuInteraction()&&!selected.closest('.menu-sheet-view')) selected.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
}

function injectShopStyles() {
  if (document.getElementById('runalisMarketShopStyles')) return;

  const style = document.createElement('style');
  style.id = 'runalisMarketShopStyles';
  style.textContent = `
    .market-shop-overlay {
      position: fixed;
      inset: 0;
      z-index: 76;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background: rgba(3, 5, 10, 0.78);
      backdrop-filter: blur(4px);
    }

    .market-shop-overlay.active { display: flex; }

    .market-shop-panel {
      width: min(920px, 94vw);
      max-height: min(720px, 92vh);
      padding: 22px;
      color: #efe3c3;
      background: linear-gradient(180deg, rgba(31,31,39,0.98), rgba(10,11,16,0.98));
      border: 1px solid rgba(217, 173, 79, 0.44);
      box-shadow: 0 26px 70px rgba(0,0,0,0.62), inset 0 0 0 1px rgba(255,255,255,0.05);
    }

    .market-shop-header span {
      color: #d9ad4f;
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 1.6px;
      text-transform: uppercase;
    }

    .market-shop-header h2 {
      margin: 4px 0 8px;
      letter-spacing: 0;
    }

    .market-shop-header p {
      margin: 0 0 16px;
      color: #aeb6c7;
    }

    .market-shop-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
    }

    .market-offer-card {
      min-height: 130px;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      justify-content: center;
      gap: 8px;
      padding: 14px;
      text-align: left;
      border-radius: 4px;
      border: 1px solid rgba(217, 173, 79, 0.26);
      color: #f4ead2;
      background: linear-gradient(180deg, rgba(35,34,44,0.96), rgba(13,14,21,0.98));
    }

    .market-offer-card:disabled {
      opacity: 0.45;
      filter: grayscale(0.35);
    }

    .market-offer-card span,
    .market-offer-card small {
      color: #aeb6c7;
    }

    .market-shop-actions {
      display: flex;
      gap: 12px;
      margin-top: 16px;
    }

    .market-shop-actions button {
      min-height: 44px;
      padding: 0 18px;
      border-radius: 4px;
      border: 1px solid rgba(217, 173, 79, 0.36);
      color: #f4ead2;
      background: linear-gradient(180deg, rgba(49, 39, 22, 0.96), rgba(18, 15, 10, 0.98));
      font-weight: 900;
      text-transform: uppercase;
    }

    .market-shop-overlay[data-owner-slot] {
      inset: auto;
      left: var(--owner-viewport-left, 0vw);
      top: var(--owner-viewport-top, 0vh);
      width: var(--owner-viewport-width, 100vw);
      height: var(--owner-viewport-height, 100vh);
      padding: 8px;
      align-items: stretch;
      justify-content: stretch;
    }

    .market-shop-overlay.active {
      display: flex;
    }

    .market-shop-panel {
      width: 100%;
      height: 100%;
      max-height: none;
      min-height: 0;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      padding: clamp(10px, 1.8vh, 18px);
      gap: clamp(8px, 1.2vh, 12px);
    }

    .market-shop-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 14px;
      flex-shrink: 0;
    }

    .market-shop-header h2 {
      margin-bottom: 0;
      font-size: clamp(20px, 2.2vh, 28px);
      line-height: 1;
    }

    .market-shop-header p {
      margin: 0;
      padding: 7px 10px;
      border: 1px solid rgba(217, 173, 79, 0.28);
      background: rgba(0, 0, 0, 0.22);
      color: #efe3c3;
      font-weight: 900;
      white-space: nowrap;
    }

    .market-shop-tabs {
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
      gap: 6px;
      flex-shrink: 0;
    }

    .market-shop-tabs.guild-shop-tabs { grid-template-columns: repeat(4, minmax(0, 1fr)); }

    .market-sale-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }

    .market-sale-toolbar button { min-height: 40px; }
    .market-sale-toolbar [data-market-sell-all] { margin-left: auto; }
    .market-sale-toolbar [aria-pressed="true"] { border-color: #d9ad4f; color: #ffe08a; }
    .market-sale-status { margin: 0; min-height: 1.3em; color: #c7ceda; }
    .market-sale-list { flex: 1 1 auto; }
    .market-sale-row {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 42px;
      margin-bottom: 5px;
      text-align: left;
    }
    .market-sale-row span { flex: 1; }
    .market-sale-row b { color: #f0c775; text-align: right; }
    .market-sale-row:disabled,.market-sale-toolbar button:disabled { opacity: .65; cursor: default; }

    .market-category-button {
      min-height: 32px;
      border-radius: 4px;
      border: 1px solid rgba(217, 173, 79, 0.24);
      color: #c7ceda;
      background: rgba(12, 13, 18, 0.9);
      font-size: 12px;
      font-weight: 900;
      text-transform: uppercase;
    }

    .market-category-button.active {
      color: #11131a;
      border-color: rgba(255, 204, 102, 0.82);
      background: linear-gradient(180deg, #ffe08a, #d9ad4f);
    }

    .market-shop-body {
      flex: 1 1 auto;
      min-height: 0;
      display: grid;
      grid-template-columns: minmax(260px, 1.15fr) minmax(220px, 0.85fr);
      gap: 10px;
    }

    .market-shop-list {
      min-height: 0;
      overflow-y: auto;
      padding: 4px;
      border: 1px solid rgba(217, 173, 79, 0.2);
      background: rgba(5, 6, 10, 0.42);
    }

    .market-offer-row {
      width: 100%;
      min-height: 42px;
      display: grid;
      grid-template-columns: minmax(0, 1.2fr) minmax(86px, 0.8fr) auto;
      align-items: center;
      gap: 8px;
      margin-bottom: 5px;
      padding: 8px 9px;
      border-radius: 4px;
      border: 1px solid rgba(217, 173, 79, 0.16);
      color: #efe3c3;
      background: rgba(18, 19, 26, 0.92);
      text-align: left;
    }

    .market-offer-row.selected {
      border-color: rgba(255, 204, 102, 0.74);
      background: linear-gradient(180deg, rgba(62, 49, 28, 0.94), rgba(23, 19, 13, 0.98));
    }

    .market-offer-name {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 900;
    }

    .market-offer-meta,
    .market-offer-price {
      color: #aeb6c7;
      font-size: 12px;
      font-weight: 800;
      white-space: nowrap;
    }

    .market-offer-price {
      color: #ffcc66;
      text-align: right;
    }

    .market-offer-price.disabled {
      color: #9facbf;
    }

    .market-shop-detail {
      min-width: 0;
      min-height: 0;
      border: 1px solid rgba(217, 173, 79, 0.22);
      background: rgba(8, 10, 15, 0.68);
      overflow: hidden;
    }

    .market-detail-card {
      height: 100%;
      min-height: 0;
      display: flex;
      flex-direction: column;
      padding: 13px;
      gap: 9px;
    }

    .market-detail-kicker {
      color: #d9ad4f;
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 1px;
      text-transform: uppercase;
    }

    .market-detail-card h3 {
      margin: 0;
      font-size: clamp(17px, 1.9vh, 22px);
      line-height: 1.05;
    }

    .market-detail-card p {
      margin: 0;
      color: #aeb6c7;
      line-height: 1.35;
      font-size: 13px;
    }

    .market-detail-stats {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      min-height: 0;
      overflow: hidden;
    }

    .market-detail-stats span {
      padding: 4px 7px;
      border: 1px solid rgba(174, 182, 199, 0.2);
      color: #d7ddeb;
      background: rgba(255, 255, 255, 0.04);
      font-size: 11px;
      font-weight: 800;
    }

    .market-buy-button {
      min-height: 42px;
      margin-top: auto;
      border-radius: 4px;
      border: 1px solid rgba(255, 204, 102, 0.62);
      color: #11131a;
      background: linear-gradient(180deg, #ffe08a, #d9ad4f);
      font-weight: 900;
      text-transform: uppercase;
    }

    .market-buy-button:disabled {
      color: #aeb6c7;
      border-color: rgba(174, 182, 199, 0.22);
      background: rgba(18, 19, 26, 0.88);
    }

    .market-empty {
      margin: 14px;
      color: #aeb6c7;
    }

    .market-shop-actions {
      flex-shrink: 0;
      align-items: center;
      margin-top: 0;
    }

    .market-shop-hint {
      flex: 1;
      color: #9facbf;
      font-size: 12px;
      font-weight: 800;
      text-align: center;
    }

    .shop-controller-focus {
      outline: 3px solid rgba(255, 204, 102, 0.95) !important;
      outline-offset: 3px !important;
      box-shadow:
        0 0 0 4px rgba(217, 173, 79, 0.18),
        0 0 32px rgba(217, 173, 79, 0.38) !important;
      border-color: rgba(255, 204, 102, 0.9) !important;
    }

    @media (max-width: 820px) {
      .market-shop-body {
        grid-template-columns: minmax(0, 1fr);
      }

      .market-shop-detail {
        min-height: 170px;
      }

      .market-shop-tabs {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
      [data-market-category-id="sell"] .market-shop-tabs { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    }

    @media (min-height: 350px) {
      html:root body.mobile-input #marketShopOverlay[data-market-category-id="sell"] .market-shop-panel {
        display: flex !important;
        overflow: hidden !important;
      }
      html:root body.mobile-input #marketShopOverlay[data-market-category-id="sell"] .market-sale-list {
        overflow-y: auto !important;
        touch-action: pan-y;
        overscroll-behavior: contain;
      }
    }
  `;

  document.head.appendChild(style);
}

function cleanMarketShopText(html) {
  return String(html || '').replace(/\u00e2\u20ac\u00a2/g, '-');
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#039;',
    '"': '&quot;'
  }[character]));
}
