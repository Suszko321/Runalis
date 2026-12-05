const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true}),out='docs/inventory-locks',errors=[];fs.mkdirSync(out,{recursive:true});try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}});page.on('pageerror',e=>errors.push(e.message));await page.goto((process.env.RUNALIS_URL||'http://127.0.0.1:8766')+'/art-lab.html');await page.addStyleTag({url:'/style.css'});await page.addStyleTag({url:'/lexicon.css'});
 await page.evaluate(async()=>{
  window.lockModules={...await import('/src/player.js'),...await import('/src/gearServices.js'),...await import('/src/equipmentProgressionSystem.js'),...await import('/src/panelInventory.js'),...await import('/src/gearRarity.js'),...await import('/src/shopSystem.js'),...await import('/src/workshopService.js'),...await import('/src/gameSave.js'),...await import('/src/saveProfiles.js')};(await import('/src/uiStyles.js')).injectRunalisUiStyles();
  for(const child of document.body.children)child.style.display='none';const panel=document.createElement('div');panel.className='panel open';panel.style.cssText='display:block;position:relative;inset:auto;width:100%;height:95vh';panel.innerHTML='<div id="inventory" class="tab-panel active runalis-menu-workspace"></div>';document.body.appendChild(panel);window.lockPanel=panel;
  const m=lockModules,p=m.createPlayer('Inventory locks');m.chooseClass(p,'oathkeeper');p.combatLevel=100;p.skillState.combat.level=100;Object.assign(p,{x:300,y:300,gold:1000,inventory:[]});const npc={id:'smith',name:'Aren the Smith',kind:'npc',workshopService:'blacksmith',x:324,y:300,r:14},world={name:'Orrakai',mode:'capital',width:30,height:24,tiles:Array.from({length:24},()=>Array.from({length:30},()=>({passable:true,biome:'grass'}))),objects:[npc],effects:[],enemies:[]};window.lockRoot={player:p,world,uiState:{inventorySubtab:'equipment',equipmentFocusRegion:'slots',selectedEquipmentSlot:'weapon'},input:{},log(){},setUiOwner(){}};window.lockNpc=npc;
  window.redrawLocks=()=>{m.renderInventory(lockRoot.player,lockRoot);m.bindInventoryButtons(lockRoot.player,lockRoot,redrawLocks);};redrawLocks();
 });
 const expectedHex=['#ffffff','#63d17b','#619dff','#ffda52','#ad69f0','#dc264b'];let colorCases=0;
 for(const [gi,grade]of ['common','uncommon','rare','legendary','mythic','primordial'].entries()){
  await page.evaluate(grade=>{const m=lockModules,p=lockRoot.player;p.inventory=[];p.equipment={};p.equippedGear={};for(const id of ['oldKnife','graveboundHelm','patchedRoadLeathers','graveboundGreaves','crackedVowShield']){if(!m.addItem(p,id,1,{gearRarity:grade,rarityRollVersion:1,itemLevel:100})||!m.equipGearEntry(p,p.inventory.length-1))throw Error('Colour fixture equip');}lockRoot.uiState.equipmentFocusRegion='slots';redrawLocks();},grade);
  const expected='rgb('+expectedHex[gi].slice(1).match(/../g).map(x=>parseInt(x,16)).join(', ')+')';const colors=await page.locator('#inventory .equipment-slot-button-copy .inventory-rarity-name').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).color));assert.equal(colors.length,5);assert(colors.every(c=>c===expected),grade+' equipped names '+colors);colorCases+=colors.length;
  assert.equal(await page.locator('#inventory .inventory-detail-header h2').evaluate(e=>getComputedStyle(e).color),expected);colorCases++;
 }
 // Lock a bag copy through the real button using keyboard activation.
 await page.evaluate(()=>{const m=lockModules,p=lockRoot.player;p.inventory=[];m.addItem(p,'oldKnife',1,{gearRarity:'legendary',rarityRollVersion:1,itemLevel:100});m.addItem(p,'oldKnife',1,{gearRarity:'rare',rarityRollVersion:1,itemLevel:100});window.protectedInstance=p.inventory[0].instanceId;window.otherInstance=p.inventory[1].instanceId;lockRoot.uiState.equipmentFocusRegion='inventory';lockRoot.uiState.selectedInventoryBagIndexBySubtab={equipment:0};redrawLocks();});
 await page.locator('[data-equipment-action="toggle-lock"]').focus();await page.keyboard.press('Enter');assert(await page.evaluate(()=>lockRoot.player.inventory.find(e=>e.instanceId===protectedInstance).locked));assert.equal(await page.locator('.inventory-lock-badge').count(),1);assert(await page.locator('[data-equipment-action="salvage"]').isDisabled());await page.screenshot({path:out+'/locked-inventory.png'});
 await page.evaluate(()=>{lockPanel.style.setProperty('display','none','important');lockModules.openMarketShop(lockRoot);});await page.locator('[data-market-category="sell"]').click();assert.equal(await page.locator('[data-market-gear-sell]').count(),1);assert.equal(await page.locator('[data-market-gear-sell]').first().getAttribute('data-market-gear-sell'),await page.evaluate(()=>otherInstance));await page.locator('[data-market-close]').click();
 await page.evaluate(()=>lockModules.openWorkshopService(lockRoot,lockNpc,'all'));await page.locator('[data-workshop-category="deconstruct"]').click();const lockedRow=await page.locator('[data-workshop-row]').allTextContents(),index=lockedRow.findIndex(t=>t.includes('Locked'));assert(index>=0);await page.locator(`[data-workshop-row="${index}"]`).click();assert(await page.locator('[data-workshop-perform]').isDisabled());assert((await page.locator('.workshop-detail').textContent()).includes('locked'));await page.screenshot({path:out+'/protected-forge.png'});await page.locator('[data-workshop-close]').click();
 await page.evaluate(()=>{lockPanel.style.setProperty('display','grid','important');redrawLocks();});await page.locator('[data-equipment-action="toggle-lock"]').click();assert(!(await page.evaluate(()=>lockRoot.player.inventory.find(e=>e.instanceId===protectedInstance).locked)));await page.evaluate(()=>{lockPanel.style.setProperty('display','none','important');lockModules.openMarketShop(lockRoot);});await page.locator('[data-market-category="sell"]').click();assert.equal(await page.locator('[data-market-gear-sell]').count(),2);await page.locator('[data-market-close]').click();
 // Equip the same protected copy, lock it there, and round-trip through actual save normalization.
 await page.evaluate(()=>{const m=lockModules,p=lockRoot.player;m.equipGearEntry(p,p.inventory.findIndex(e=>e.instanceId===protectedInstance));lockPanel.style.setProperty('display','grid','important');lockRoot.uiState.equipmentFocusRegion='slots';lockRoot.uiState.selectedEquipmentSlot='weapon';redrawLocks();});await page.locator('[data-equipment-action="toggle-lock"]').click();assert(await page.evaluate(()=>lockRoot.player.equippedGear.weapon.locked));
 await page.evaluate(()=>{const m=lockModules;lockRoot.player=m.normalizeProfileSave(JSON.parse(JSON.stringify(m.sanitizeForSave(lockRoot.player))));redrawLocks();});assert.equal(await page.locator('[data-equipment-action="toggle-lock"]').textContent(),'Unlock Item');await page.screenshot({path:out+'/equipped-rarity.png'});
 // Stack lock is available in the ordinary Bag subtab; bulk selling leaves it alone.
 await page.evaluate(()=>{const m=lockModules,p=lockRoot.player;p.inventory=[];m.addItem(p,'fieldstone',5);lockRoot.uiState.inventorySubtab='bag';lockRoot.uiState.selectedInventoryBagIndexBySubtab={bag:0};redrawLocks();});
 await page.locator('[data-equipment-action="toggle-lock"]').click();
 const goods=await page.evaluate(()=>{
  const m=lockModules,p=lockRoot.player;
  m.addItem(p,'fieldRations',7);m.addItem(p,'oldKnife',1,{gearRarity:'rare',rarityRollVersion:1,upgradeTier:4});
  lockPanel.style.setProperty('display','none','important');m.openMarketShop(lockRoot);return {copy:{...p.inventory.at(-1)},gold:p.gold};
 });
 await page.locator('[data-market-category="sell"]').focus();await page.keyboard.press('Enter');
 const sellAll=page.locator('[data-market-sell-all]'),buyBack=page.locator('[data-market-sale-view="buyback"]');
 assert.equal(await page.locator('[data-market-sale-row]').count(),2);
 await sellAll.focus();await page.keyboard.press('Enter');assert.match(await sellAll.innerText(),/Confirm Sell All/);
 assert.equal(await page.evaluate(()=>lockRoot.player.inventory.length),3);
 await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>lockRoot.player.inventory.length),1);
 assert.equal(await page.evaluate(()=>lockModules.countItem(lockRoot.player,'fieldstone')),5);
 await buyBack.click();assert.equal(await page.locator('[data-market-sale-row]').count(),2);
 await page.locator('[data-market-gear-sell]').click();assert.deepEqual(await page.evaluate(()=>lockRoot.player.inventory.at(-1)),goods.copy);
 await page.locator('[data-market-sale-row]').click();assert.equal(await page.evaluate(()=>lockRoot.player.gold),goods.gold);
 await page.locator('[data-market-sale-view="sell"]').click();await sellAll.click();await sellAll.click();
 await page.locator('[data-market-close]').click();
 await page.evaluate(()=>lockModules.openMarketShop(lockRoot));await page.locator('[data-market-category="sell"]').click();await buyBack.click();
 assert.match(await page.locator('.market-sale-list').innerText(),/Nothing sold during this visit/);await page.locator('[data-market-close]').click();
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{lockPanel.style.setProperty('display','grid','important');redrawLocks();});const lock=page.locator('[data-equipment-action="toggle-lock"]');await lock.scrollIntoViewIfNeeded();await lock.click();assert(!(await page.evaluate(()=>lockRoot.player.inventory[0].locked)));await page.screenshot({path:out+'/mobile-lock.png'});
 assert.deepEqual(errors,[]);console.log('PASS',JSON.stringify({computedRarityColors:colorCases,allSixGrades:true,gearKeyboardLock:true,stackLock:true,shopProtection:true,forgeProtection:true,explicitUnlock:true,equippedSavePersistence:true,mobileToggle:true,noPageErrors:true}));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
