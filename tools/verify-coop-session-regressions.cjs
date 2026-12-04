const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),launch=require('./browser-game-smoke.cjs');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true}),page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[],checks=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});fs.mkdirSync('docs/local-player-menus',{recursive:true});try{
 await page.addInitScript(()=>{window.testPads=[];navigator.getGamepads=()=>testPads;window.setPad=(slot,axis=0,button=-1)=>{testPads[slot]={id:'Test '+slot,index:slot,connected:true,mapping:'standard',axes:[axis,0,0,0],buttons:Array.from({length:16},(_,i)=>({pressed:i===button,value:i===button?1:0}))};};});
 await page.addInitScript(()=>{window.menuGame=()=>document.getElementById('pauseOverlay')?.__runalisGame;});
 const append=checks.push.bind(checks);checks.push=(label)=>{console.log('PASS '+label);return append(label);};
 await launch(page,process.env.RUNALIS_URL||'http://127.0.0.1:8768');await page.waitForFunction(()=>menuGame()?.started&&!document.querySelector('#loadingScreen')?.classList.contains('active'));
 await page.evaluate(async()=>{const {createPlayer,chooseClass}=await import('/src/player.js'),{readProfiles,writeProfiles,createSaveState}=await import('/src/gameSave.js'),p=createPlayer('Menu P2');chooseClass(p,'fellhunter');p.profileId='menuP2';const profiles=readProfiles();profiles.menuP2={id:'menuP2',name:p.name,updated:2,state:createSaveState({player:p,world:menuGame().world})};writeProfiles(profiles);setPad(0);setPad(1,0,9);});
 await page.locator('#couchCoopJoinOverlay.active').waitFor();
 await page.evaluate(()=>{testPads[1]=null;});
 await page.locator('#couchCoopJoinOverlay.active').waitFor({state:'detached'});
 assert.equal(await page.evaluate(()=>menuGame().couchCoopJoinMenu),null);
 await page.evaluate(()=>setPad(1));await page.waitForTimeout(90);await page.evaluate(()=>setPad(1,0,0));await page.locator('#couchCoopJoinOverlay.active').waitFor();
 await page.evaluate(()=>setPad(1));await page.locator('[data-coop-load]:not([disabled])').filter({hasText:'Menu P2'}).click();
 await page.waitForFunction(()=>menuGame().player.coop.players.length===1);
 await page.evaluate(()=>{window.joinedP2=menuGame().player.coop.players[0];testPads[1]=null;});
 await page.waitForFunction(()=>joinedP2.controllerDisconnected);
 await page.evaluate(()=>setPad(1));await page.waitForFunction(()=>!joinedP2.controllerDisconnected);
 assert(await page.evaluate(()=>menuGame().player.coop.players[0]===joinedP2));
 checks.push('Disconnect closes only the pending picker. A joins afterward and a joined controller reconnects to the same actor');
 page.on('dialog',d=>{errors.push('Unexpected blocking dialog: '+d.message());d.dismiss();});
 await page.evaluate(()=>{window.setPad=(slot,axis=0,buttons=[])=>{if(!Array.isArray(buttons))buttons=[buttons];testPads[slot]={id:'Test '+slot,index:slot,connected:true,mapping:'standard',axes:[axis,0,0,0],buttons:Array.from({length:16},(_,i)=>({pressed:buttons.includes(i),value:buttons.includes(i)?1:0}))};};});
 const press=async(slot,buttons)=>{await page.evaluate(([s,b])=>setPad(s,0,b),[slot,buttons]);await page.waitForTimeout(90);await page.evaluate(s=>setPad(s),slot);};
 const frame=slot=>page.frameLocator(`.local-player-menu[data-owner-slot="${slot}"]`);
 const skills=await page.evaluate(async()=>{
  const g=menuGame(),{getAbilityMorphOptions}=await import('/src/abilityMorphSystem.js'),{getAbilityMastery}=await import('/src/abilityMasterySystem.js');
  window.realPerformanceNow=performance.now.bind(performance);Object.defineProperty(performance,'now',{configurable:true,value:()=>1000000});
  g.uiAbilityControllerState={region:'ability',abilityIndex:0,parentSentinel:true};
  return [g.player,g.player.coop.players[0]].map(p=>{const id=p.knownAbilities.find(id=>getAbilityMorphOptions(p,id).length>1);getAbilityMastery(p,id,true).level=20;p.cooldowns[id]=900;p.activeChannel=null;p.abilityCharge=null;return {id,morph:getAbilityMorphOptions(p,id)[1].id};});
 });
 for(let i=0;i<2;i++){
  await press(i,8);await frame(i+1).locator('.panel.open').waitFor();await frame(i+1).locator('[data-tab="skills"]').click();await frame(i+1).locator('button[data-skills-subtab="abilities"]').click();await frame(i+1).locator(`[data-select-ability-id="${skills[i].id}"]`).click();
  if(i===0)await frame(1).locator(`[data-ability-morph="${skills[0].morph}"]`).click();
  else {await press(1,2);await press(1,13);await press(1,0);}
  assert.equal(await page.evaluate(([i,id])=>[menuGame().player,...menuGame().player.coop.players][i].abilityMorphs[id],[i,skills[i].id]),skills[i].morph);
 }
 assert(await page.evaluate(()=>menuGame().uiAbilityControllerState.parentSentinel));
 assert.equal(await page.evaluate(()=>menuGame().uiAbilityControllerState.region),'ability');
 await page.evaluate(id=>{menuGame().player.coop.players[0].cooldowns[id]=999.9;},skills[1].id);
 await frame(2).locator('[data-ability-morph="base"]').click();assert.equal(await page.evaluate(id=>menuGame().player.coop.players[0].abilityMorphs[id],skills[1].id),skills[1].morph);
 assert((await frame(2).locator('.ability-morph-picker [role="status"]').innerText()).includes('recovering'));
 console.log('PASS genuine recovery still prevents morph switching and explains why inside the menu');
 console.log('PASS P1 pointer morph and P2 X/D-pad/A morph use host session clock; parent menu state stays isolated');
 await page.evaluate(()=>{Object.defineProperty(performance,'now',{configurable:true,value:realPerformanceNow});for(const p of [menuGame().player,...menuGame().player.coop.players]){p.cooldowns={};p.abilityUseCharges={};}});
 await frame(1).locator('#localMenuClose').click();await frame(2).locator('#localMenuSections').click();
 await page.evaluate(()=>{
  window.originalStorageWrite=Storage.prototype.setItem;
  Storage.prototype.setItem=function(){throw new DOMException('Test quota','QuotaExceededError');};
  joinedP2.gold=845;
 });
 await frame(2).locator('[data-menu-action="dropout"]').click();
 await frame(2).getByRole('button',{name:/Save failed/}).waitFor();
 assert(await page.evaluate(()=>menuGame().player.coop.players[0]===joinedP2&&joinedP2.gold===845));
 await page.evaluate(()=>{Storage.prototype.setItem=originalStorageWrite;});
 await frame(2).locator('[data-menu-action="dropout"]').click();await page.waitForFunction(()=>menuGame().player.coop.players.length===0);
 const rejoin=async(button=9)=>{await press(1,button);await page.locator('#couchCoopJoinOverlay.active').waitFor();await page.locator('[data-coop-load]:not([disabled])').filter({hasText:'Menu P2'}).click();await page.waitForFunction(()=>menuGame().player.coop.players.length===1);assert.equal(await page.evaluate(id=>menuGame().player.coop.players[0].abilityMorphs[id],skills[1].id),skills[1].morph);assert.equal(await page.evaluate(()=>menuGame().player.coop.players[0].gold),845);};
 await rejoin();console.log('PASS P2 menu drop-out saves progression and profile can rejoin');
 for(const order of [[9,8],[8,9]]){
  await press(1,8);await frame(2).locator('.panel.open').waitFor();
  await page.evaluate(b=>setPad(1,0,[b]),order[0]);await page.waitForTimeout(80);await page.evaluate(b=>setPad(1,0,b),order);await page.waitForFunction(()=>menuGame().player.coop.players.length===0);await page.evaluate(()=>setPad(1));await rejoin(order[0]===9?0:9);
 }
 console.log('PASS Start+Back drop-out works in either order even with P2 menu open, with successful rejoin');
 const p1Before=await page.evaluate(()=>JSON.stringify([menuGame().player.loadout.abilitySlots,menuGame().player.abilityMorphs]));
 await press(1,8);await frame(2).locator('.panel.open').waitFor();
 await frame(2).locator('[data-tab="skills"]').click();await frame(2).locator('button[data-skills-subtab="abilities"]').click();
 await frame(2).locator(`[data-select-ability-id="${skills[1].id}"]`).click();
 const oldSlot=await page.evaluate(id=>menuGame().player.coop.players[0].loadout.abilitySlots.indexOf(id),skills[1].id);
 await press(1,0);await press(1,15);await press(1,0);
 const newSlot=await page.evaluate(id=>menuGame().player.coop.players[0].loadout.abilitySlots.indexOf(id),skills[1].id);
 assert(newSlot>=0&&newSlot!==oldSlot,'Controller reassigns immediately after rejoin');
 await press(1,2);await press(1,12);await press(1,0);
 assert.notEqual(await page.evaluate(id=>menuGame().player.coop.players[0].abilityMorphs[id],skills[1].id),skills[1].morph);
 assert.equal(await page.evaluate(()=>JSON.stringify([menuGame().player.loadout.abilitySlots,menuGame().player.abilityMorphs])),p1Before);
 await frame(2).locator('#localMenuClose').click();
 checks.push('P2 assigns a skill and changes its morph with the controller immediately after rejoin. P1 is untouched');
 await page.evaluate(async()=>{
  const g=menuGame(),{createDungeonWorld,createOverworldReturnState}=await import('/src/dungeonSystem.js'),{createWorld}=await import('/src/world.js');
  const {enterCoopDownedState,updateCoopReviveTimers}=await import('/src/coopReviveSystem.js');
  const surface=createWorld(),stone=surface.navStones.find(s=>s.id==='nav-hearthmereFrontier-castleVeyr');
  g.player.worldMemory.stones[stone.id]={...stone};
  g.overworldState=createOverworldReturnState({...g,world:surface},{id:'castleVeyrOverworldEntrance',...stone});
  g.world=createDungeonWorld({dungeonId:'castleVeyr',floor:5,playerCount:2});
  g.world.bossArena.phase='active';
  const [a,b]=[g.player,g.player.coop.players[0]],point=g.world.bossRoomCenter;
  for(const actor of [a,b])Object.assign(actor,point,{gold:100});
  Object.assign(b,{hp:100,stamina:51,spirit:9});
  const now=performance.now()/1000;
  enterCoopDownedState(g,a,now-21);updateCoopReviveTimers(g,0,now);
  if(g.deathScreen?.active||a.lifeState!=='dead'||b.hp!==100||b.stamina!==51||b.spirit!==9||g.world.bossArena.phase!=='active')throw Error('Individual bleedout disturbed the survivor or the encounter');
  b.hp=0;g.resolveCombatDefeat(now);
 });
 await page.getByRole('heading',{name:'Party wiped'}).waitFor();
 await page.locator('[data-death-respawn]').click();
 assert.deepEqual(await page.evaluate(()=>{
  const g=menuGame(),party=[g.player,...g.player.coop.players];
  return {world:g.world.mode,alive:party.every(actor=>actor.hp>0&&actor.lifeState==='alive'),gold:party.map(actor=>actor.gold),retry:g.player.worldMemory.dungeonRuns.castleVeyr.bossRetry.floor};
 }),{world:'overworld',alive:true,gold:[88,88],retry:5});
 await page.evaluate(()=>{const g=menuGame();g.enterDungeon({id:'castleVeyrOverworldEntrance',dungeonId:'castleVeyr',name:'Castle Veyreign',x:g.player.x,y:g.player.y});});
 await page.locator('#partyEntryPanel').getByRole('button',{name:'Accept',exact:true}).first().click();
 assert.equal(await page.evaluate(()=>menuGame().world.mode),'overworld');
 await page.locator('#partyEntryPanel').getByRole('button',{name:'Accept',exact:true}).last().click();
 assert.equal(await page.evaluate(()=>menuGame().world.floor),5);
 checks.push('Live canvas party wipe charges each fallen player once and returns both alive. A fresh unanimous vote enters the earned floor-five retry');
 await page.evaluate(()=>{const g=menuGame();g.world={mode:'test',name:'Controller arena',tileSize:32,width:64,height:64,objects:[],enemies:[],effects:[],drops:[],tiles:Array.from({length:64},()=>Array.from({length:64},()=>({biome:'grass',passable:true})))};g.player.x=512;g.player.y=512;g.player.coop.players[0].x=560;g.player.coop.players[0].y=512;const a=testPads[0],b=testPads[1];a.index=1;b.index=0;testPads[0]=b;testPads[1]=a;a.axes[0]=1;b.axes[0]=-1;});
 await page.waitForFunction(()=>menuGame().player.x>525&&menuGame().player.coop.players[0].x<547);
 assert.equal(await page.evaluate(()=>menuGame().getPrimaryControllerInput().id),'Test 0');
 await page.evaluate(()=>{for(const p of testPads)p.axes[0]=0;testPads[1]=null;testPads[0].axes[0]=1;});const before=await page.evaluate(()=>menuGame().player.x);await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>menuGame().player.x),before);
 console.log('PASS simulated gamepad index swap retains P1/P2 identity; losing P1 device does not hand P1 to P2');
 assert.deepEqual(errors,[]);console.log('PASS co-op reported-session browser regressions; zero page errors');
 }catch(e){await page.screenshot({path:'docs/local-player-menus/session-failure.png'});throw e;}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
