const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const launch=require('./browser-game-smoke.cjs');
const base=process.env.RUNALIS_URL.replace(/\/$/,'');
const output=process.env.RUNALIS_STEAMHALL_SCREENSHOTS||'docs/steamhall';
(async()=>{
 const browser=await chromium.launch({channel:process.env.RUNALIS_BROWSER||'msedge',headless:true});
 try{
  fs.mkdirSync(output,{recursive:true});
  const page=await browser.newPage({viewport:{width:1360,height:850}});
  if(process.env.RUNALIS_LOCAL_FILES){
   const path=require('node:path');
   await page.route(base+'/**',route=>{
    const file=path.resolve('.'+decodeURIComponent(new URL(route.request().url()).pathname));
    if(file!==process.cwd()&&!file.startsWith(process.cwd()+path.sep))return route.abort();
    const target=file===process.cwd()?path.resolve('index.html'):file;
    return fs.existsSync(target)&&fs.statSync(target).isFile()?route.fulfill({path:target}):route.fulfill({status:404});
   });
  }
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  await page.route('**/src/main.js*',route=>route.fulfill({contentType:'text/javascript',
   body:fs.readFileSync('src/main.js','utf8')+'\nwindow.steamGame=()=>currentGame;'}));
  await launch(page,base);
  await page.waitForFunction(()=>steamGame()?.started&&!document.querySelector('#loadingScreen.active'));
  await page.evaluate(async()=>{
   const g=steamGame(),{exitCapitalHub}=await import('/src/hubSystem.js');
   const {setStoryFlag}=await import('/src/storyProgress.js');
   exitCapitalHub(g);setStoryFlag(g.player,'bellwade.bridgeOpen');
   g.player.dialogueSettings={instantText:true,showPlayerResponses:false};
   window.steamObject=id=>g.world.continentRuntime?.findObject('steamhall-'+id)||g.world.objects.find(o=>o.id==='steamhall-'+id);
   window.steamPlace=(x,y)=>{
    Object.assign(g.player,{x,y,currentPosition:{x,y},moveTarget:null,vx:0,vy:0});
    Object.assign(g.camera,{x:x-g.canvas.width/2,y:y-g.canvas.height/2});
    g.world.continentRuntime?.refresh(g);
   };
  });
  const view=(x,y)=>page.evaluate(([x,y])=>steamPlace((x+.5)*32,(y+.5)*32),[x,y]);
  const stage=async(id,dx=0,dy=18)=>page.evaluate(([id,dx,dy])=>{
   const o=steamObject(id);if(!o)throw Error('Missing '+id);steamPlace(o.x+dx,o.y+dy);
  },[id,dx,dy]);
  const shot=async name=>{
   await page.waitForTimeout(300);
   await page.screenshot({path:output+'/'+name+'.png'});
  };
  const close=async()=>{
   await page.keyboard.press('Escape');await page.waitForFunction(()=>!steamGame().dialogue.active);
  };
  const choose=async id=>{
   await page.waitForFunction(id=>{const d=steamGame().dialogue;return d.phase==='AWAITING_CHOICE'&&d.transitionLock<=0&&d.options.some(o=>o.id===id);},id);
   const steps=await page.evaluate(id=>{const d=steamGame().dialogue;return (d.options.findIndex(o=>o.id===id)-d.selectedIndex+d.options.length)%d.options.length;},id);
   for(let i=0;i<steps;i++)await page.keyboard.press('ArrowDown');
   await page.keyboard.press('Enter');
   for(let i=0;i<6;i++){
    await page.waitForTimeout(200);
    const d=await page.evaluate(()=>({active:steamGame().dialogue.active,phase:steamGame().dialogue.phase}));
    if(!d.active)break;
    await page.keyboard.press('Enter');
   }
   await page.waitForFunction(()=>!steamGame().dialogue.active);
  };
  const interact=async(id,dx,dy)=>{await stage(id,dx,dy);await page.keyboard.press('e');};
  const check=async key=>page.waitForFunction(key=>steamGame().player.story.flags.steamhall?.[key],key,{timeout:6500});
  const mode=async name=>page.waitForFunction(name=>steamGame().world.mode===name&&!document.querySelector('#loadingScreen.active'),name);
  const walk=async (key,axis,value,less=false)=>{
   await page.keyboard.down(key);
   try{await page.waitForFunction(([axis,value,less])=>less?steamGame().player[axis]<value:steamGame().player[axis]>value,[axis,value,less],{timeout:8500});}
   finally{await page.keyboard.up(key);}
  };
  await view(281,37);
  await shot('locked-gate');
  await interact('entrance',0,20);await mode('overworld');
  await page.evaluate(()=>{steamGame().player.gold=0;});
  await interact('toll',0,18);await choose('declineToll');
  await interact('toll',0,18);await choose('payToll');
  assert(await page.evaluate(()=>!steamGame().player.story.flags.steamhall?.tollPaid));
  await page.evaluate(()=>{steamGame().player.gold=1;});
  await interact('toll',0,18);await choose('payToll');await check('tollPaid');
  assert.equal(await page.evaluate(()=>steamGame().player.gold),0);
  await page.waitForFunction(()=>steamObject('toll').depleted);
  await interact('entrance',0,20);await mode('steamhall');await check('greeted');
  await shot('sylvester-greeting');await close();
  await shot('arrival-meadow');
  await interact('exit',0,-22);await mode('overworld');
  await page.reload();
  await page.locator('[data-load="playerSmoke"]').click();
  await page.waitForFunction(()=>steamGame()?.started&&!document.querySelector('#loadingScreen.active'));
  await page.evaluate(()=>{
   const g=steamGame();
   window.steamObject=id=>g.world.continentRuntime?.findObject('steamhall-'+id)||g.world.objects.find(o=>o.id==='steamhall-'+id);
   window.steamPlace=(x,y)=>{Object.assign(g.player,{x,y,currentPosition:{x,y},moveTarget:null,vx:0,vy:0});g.world.continentRuntime?.refresh(g);};
  });
  await check('tollPaid');
  assert(await page.evaluate(()=>steamObject('toll').depleted&&steamGame().player.gold===0));
  await interact('entrance',0,20);await mode('steamhall');
  await walk('w','y',33.5*32,true);
  await shot('main-hall');
  const door=await page.evaluate(()=>steamObject('hall-front-door'));
  await page.evaluate(door=>steamPlace(door.x,door.y+16),door);
  await page.keyboard.press('e');
  await page.waitForFunction(()=>steamObject('hall-front-door').opened);
  await walk('w','y',31*32,true);
  for(const dx of [-8,0,8]){
   await page.evaluate(([door,dx])=>steamPlace(door.x+dx,door.y+16),[door,dx]);
   await walk('w','y',31*32,true);
   await walk('s','y',door.front+12);
  }
  await view(14,42);await shot('barn-yard');
  await view(23,13);await shot('expansion-grounds');
  await interact('sylvester',0,18);
  await choose('harbour');
  await interact('valve',0,18);
  assert(await page.evaluate(()=>!steamGame().player.story.flags.steamhall.pressure));
  await interact('beacon',0,22);await check('inspected');
  await interact('exit',0,-22);await mode('overworld');
  await interact('entrance',0,20);await mode('steamhall');
  assert(await page.evaluate(()=>steamGame().player.quests.active.steamhallHarbour.currentStageId==='pressure'));
  await interact('service',11,10);
  assert(await page.evaluate(()=>!steamGame().player.story.flags.steamhall.service));
  await interact('valve',0,18);await check('pressure');
  await interact('service',11,10);await check('service');
  await interact('lens',0,18);await check('component');
  await interact('beacon',0,22);await check('repaired');
  await view(37,33);await walk('d','x',52*32);
  await shot('working-dock');
  await interact('fitting',0,17);
  await page.waitForFunction(()=>steamGame().dialogue.active&&steamGame().dialogue.currentNode?.text.includes('You need more Iron Scrap'));
  assert(await page.evaluate(()=>!steamGame().dialogue.options.some(o=>o.id==='upgradeGangway')));
  await close();
  await page.evaluate(async()=>{const {addItem}=await import('/src/player.js');addItem(steamGame().player,'ironScrap',3);});
  await interact('fitting',0,17);await choose('upgradeGangway');await check('reinforced');
  await interact('fitting',0,17);
  assert(await page.evaluate(()=>!steamGame().dialogue.options.some(o=>o.id==='upgradeGangway')));
  await close();
  await view(51,32);await walk('d','x',56*32);await shot('reinforced-gangway');
  await walk('a','x',52*32,true);
  await interact('chart',0,20);await choose('sail');await check('voyage');
  await mode('overworld');
  await interact('dockhand',0,17);await choose('lead');
  await interact('parcel',0,14);await check('parcel');
  await interact('return',0,18);await choose('sail');
  await mode('steamhall');
  await page.evaluate(async()=>{const {addItem}=await import('/src/player.js');addItem(steamGame().player,'echorynSoftwood',3);addItem(steamGame().player,'ironScrap',4);});
  await interact('fitting',0,17);await choose('fit:keel');await check('keel');
  await interact('chart',0,20);await choose('sail:reed');await mode('overworld');
  await interact('survey',0,15);await check('survey');await shot('reed-cut');
  await interact('reed-chart',0,18);await choose('sail');await mode('steamhall');
  await interact('fitting',0,17);await choose('fit:condenser');await check('condenser');
  await interact('chart',0,20);await choose('sail:fen');await mode('overworld');
  await interact('manifest',0,15);await check('manifest');
  await interact('fen-chart',0,18);await choose('sail');await mode('steamhall');
  await interact('sylvester',0,20);await choose('delivered');await check('delivered');
  await view(53,31);await shot('steamhull');
  await interact('chart',0,20);await choose('load');await check('freight');
  await interact('chart',0,20);await choose('sail');await mode('overworld');await check('receipt');
  await interact('return',0,18);await choose('sail');await mode('steamhall');
  await interact('chart',0,20);await choose('unload');await check('runs');
  await interact('sylvester',0,20);await choose('stewardship');
  await interact('chest',0,15);
  assert(!(await page.getByRole('dialog',{name:'Personal Chest'}).isVisible()));
  await interact('salvage',0,18);await check('salvage');
  await interact('hearth',0,16);await check('home');
  await stage('chest',0,85);
  const chestY=await page.evaluate(()=>steamObject('chest').y);
  await walk('w','y',chestY+30,true);
  await page.keyboard.press('e');
  await page.getByRole('dialog',{name:'Personal Chest'}).waitFor();
  const gear=await page.evaluate(async()=>{
   const p=steamGame().player,{addItem}=await import('/src/player.js');
   p.gold=12;addItem(p,'apprenticeRobe',1,{upgradeTier:3,gearRarity:'common',rarityRollVersion:1});
   return p.inventory.find(entry=>entry.id==='apprenticeRobe').instanceId;
  });
  await page.locator('li').filter({hasText:/Apprentice Robe/}).locator('[data-bank-item][data-withdraw=false]').click();
  await page.waitForFunction(id=>steamGame().player.storage?.steamhallChest?.items.some(o=>o.instanceId===id&&o.upgradeTier===3),gear);
  await page.getByRole('button',{name:'Deposit gold',exact:true}).click();
  await page.waitForFunction(()=>steamGame().player.storage?.steamhallChest?.gold===1);
  await page.getByRole('button',{name:'Withdraw gold',exact:true}).click();
  await page.waitForFunction(()=>steamGame().player.storage.steamhallChest.gold===0);
  await page.locator('li').filter({hasText:/Apprentice Robe/}).locator('[data-bank-item][data-withdraw=true]').click();
  await page.waitForFunction(id=>steamGame().player.inventory.some(o=>o.instanceId===id&&o.upgradeTier===3),gear);
  await page.getByRole('button',{name:'Deposit gold',exact:true}).click();
  await page.waitForFunction(()=>steamGame().player.storage.steamhallChest.gold===1);
  await page.locator('[data-bank-close]').first().click();
  await interact('orrin',0,17);await choose('recruit');await check('founder');
  await interact('sylvester',0,20);await choose('purpose:0');
  await interact('sylvester',0,20);await choose('found');await check('founded');
  await interact('ida',0,17);await choose('recruit');
  await interact('kit',0,17);await choose('recruit');
  assert(await page.evaluate(()=>{const m=steamGame().player.yourOrder.steamhall.members;return m['steamhall-ida']&&!m['steamhall-kit'];}));

  await interact('sylvester',0,20);await choose('ledger');
  await page.getByRole('textbox',{name:'Name',exact:true}).fill('The Lantern Fellowship');
  await page.getByLabel('Banner').first().selectOption('anchor');
  await page.getByRole('button',{name:'Save charter'}).click();
  await page.getByRole('heading',{name:'The Lantern Fellowship'}).waitFor();
  assert(await page.getByRole('button',{name:/Build Workshop/}).isDisabled());
  assert.equal(await page.getByRole('button',{name:/Build (Archives|Expanded Quarters|Ceremony Room)/}).count(),3);
  for(const name of ['Archives','Expanded Quarters','Ceremony Room','Carriage Barn'])assert(await page.getByRole('button',{name:new RegExp('Build '+name)}).isDisabled());
  await page.getByRole('button',{name:'Close',exact:true}).click();
  await page.evaluate(async()=>{const {addItem}=await import('/src/player.js');const p=steamGame().player;addItem(p,'ironScrap',6);addItem(p,'echorynSoftwood',3);});
  await interact('sylvester',0,20);await choose('ledger');
  await page.getByRole('button',{name:/Build Workshop/}).click();
  await page.getByRole('button',{name:/Build Physic Garden/}).click();
  await page.getByRole('button',{name:/Build Infirmary/}).click();
  await page.getByRole('combobox',{name:'Assign Ida Fen'}).selectOption('garden');
  await page.getByRole('combobox',{name:'Assign Orrin Vale'}).selectOption('workshop');
  await page.getByRole('button',{name:'Shelter for travellers'}).click();
  await page.getByRole('button',{name:'Give the households the spare bunks'}).click();
  assert(await page.evaluate(()=>steamGame().player.factionReputation.covenantOfLight===2));
  await page.getByRole('button',{name:'Close',exact:true}).click();
  await interact('bench',0,18);
  await page.locator('#workshopServiceOverlay.active').waitFor();
  await page.evaluate(async()=>{
   const p=steamGame().player,{addItem}=await import('/src/player.js'),{getAllRecipes}=await import('/src/data.js');
   for(const [item,qty] of getAllRecipes().find(r=>r.id==='crudeFishingRod').materials)addItem(p,item,qty);
  });
  await page.getByRole('option',{name:/Crude Fishing Rod/}).click();
  await page.getByRole('button',{name:'Craft Crude Fishing Rod',exact:true}).click();
  await page.waitForFunction(()=>steamGame().player.inventory.some(o=>o.id==='crudeFishingRod'));
  await page.getByRole('button',{name:'Leave workshop'}).click();
  const advanceWork=()=>page.evaluate(()=>{
   const p=steamGame().player;p.worldMemory.elapsed=p.yourOrder.steamhall.nextReport+1;
  });
  await advanceWork();
  await page.waitForFunction(()=>steamGame().player.yourOrder.steamhall.stock?.item==='emberleaf');
  await advanceWork();
  assert(await page.evaluate(()=>steamGame().player.yourOrder.steamhall.stock.qty===2));
  await interact('ledger',0,17);await choose('ledger');
  await page.getByRole('button',{name:/Collect supplies/}).click();
  assert.equal(await page.getByRole('button',{name:/Collect supplies/}).count(),0);
  await page.getByRole('combobox',{name:'Assign Ida Fen'}).selectOption('infirmary');
  await page.getByRole('button',{name:'Close',exact:true}).click();
  await advanceWork();
  await page.waitForFunction(()=>steamGame().player.yourOrder.steamhall.stock?.item==='ironScrap');
  await interact('ledger',0,17);await choose('ledger');
  await page.getByRole('button',{name:/Collect supplies/}).click();
  await page.getByRole('button',{name:'Close',exact:true}).click();
  await advanceWork();
  await page.waitForFunction(()=>steamGame().player.yourOrder.steamhall.stock?.item==='bloodmossFortifier');
  await interact('ledger',0,17);await choose('ledger');
  await page.getByRole('button',{name:/Collect supplies/}).click();
  await page.getByRole('button',{name:'Release Ida Fen'}).click();
  await page.getByRole('button',{name:'Close',exact:true}).click();
  await interact('ida',0,17);await choose('recruit');
  await interact('ledger',0,17);await choose('ledger');
  await page.getByRole('combobox',{name:'Assign Ida Fen'}).selectOption('infirmary');
  await page.getByRole('button',{name:'Close',exact:true}).click();
  await page.evaluate(()=>steamGame().save(false));
  await page.reload();
  await page.locator('[data-load="playerSmoke"]').click();
  await page.waitForFunction(()=>steamGame()?.started&&!document.querySelector('#loadingScreen.active'));
  await page.evaluate(()=>{
   const g=steamGame();
   window.steamObject=id=>g.world.continentRuntime?.findObject('steamhall-'+id)||g.world.objects.find(o=>o.id==='steamhall-'+id);
   window.steamPlace=(x,y)=>{Object.assign(g.player,{x,y,currentPosition:{x,y},moveTarget:null,vx:0,vy:0});g.world.continentRuntime?.refresh(g);};
  });
  await page.waitForFunction(()=>{const p=steamGame().player,o=p.yourOrder.steamhall;return o.members['steamhall-ida'].assignment==='infirmary'&&
   Math.hypot(steamObject('orrin').x-steamObject('bench').x,steamObject('orrin').y-steamObject('bench').y)<60&&p.storage.steamhallChest.gold===1;});
  await interact('bench',0,18);await page.locator('#workshopServiceOverlay.active').waitFor();
  await page.getByRole('button',{name:'Leave workshop'}).click();
  await page.waitForFunction(()=>!steamGame().workshopService?.active);
  await page.evaluate(async()=>{
   const g=steamGame();
   const {createPlayer,chooseClass}=await import('/src/player.js');
   const {writeProfiles,readProfiles,createSaveState}=await import('/src/gameSave.js');
   const crew=createPlayer('Steamhall crew');chooseClass(crew,'oathkeeper');
   Object.assign(crew,g.world.spawn,{profileId:'steamhallCrew',act1OpeningPending:false});
   crew.story.flags.opening={introPlayed:true,maraConversationComplete:true};
   if(!writeProfiles({...readProfiles(),steamhallCrew:{id:crew.profileId,name:crew.name,updated:1,state:createSaveState({...g,player:crew})}}))throw Error('Could not save the second profile');
   localStorage.setItem('runalis.coopCamera','forced');
   const pads=[];
   navigator.getGamepads=()=>pads;
   window.steamPad=(i,pressed=-1)=>{pads[i]={index:i,id:'Steamhall controller '+i,connected:true,mapping:'standard',
    axes:[0,0,0,0],buttons:Array.from({length:17},(_,j)=>({pressed:j===pressed,value:Number(j===pressed)}))};};
   steamPad(0);steamPad(1);
  });
  const joinCrew=async()=>{
   await page.waitForFunction(()=>steamGame().controllers.slots[1].connected&&!steamGame().controllers.slots[1].buttons[9]&&!steamGame().transitioning);
   await page.waitForTimeout(450);await page.evaluate(()=>steamPad(1,9));
  await page.locator('#couchCoopJoinOverlay.active').waitFor({timeout:8500});
  await page.evaluate(()=>steamPad(1));
  await page.locator('[data-coop-load]:not([disabled])').filter({hasText:'Steamhall crew'}).click();
  await page.waitForFunction(()=>steamGame().player.coop.players.length===1);
  };
  const leaveCrew=()=>page.evaluate(async()=>{
   const g=steamGame(),{leaveCouchCoopPlayer}=await import('/src/couchCoop.js');
   if(!leaveCouchCoopPlayer(g,g.player.coop.players[0]))throw Error('Could not save and leave');
  });
  await joinCrew();
  const pulse=async(button)=>{
   await page.evaluate(button=>steamPad(1,button),button);
   await page.waitForTimeout(120);
   await page.evaluate(()=>steamPad(1));
  };
  const crewAt=async(id,dx=0,dy=17)=>page.evaluate(([id,dx,dy])=>{
   const g=steamGame(),o=steamObject(id),p=g.player.coop.players[0];
   const x=o.x+dx,y=o.y+dy;
   Object.assign(p,{x,y,currentPosition:{x,y},moveTarget:null,vx:0,vy:0,
    dialogueSettings:{instantText:true,showPlayerResponses:false}});
  },[id,dx,dy]);
  const crewChoice=async id=>{
   await page.waitForFunction(id=>{
    const g=steamGame(),d=g.dialogue;
    return d.actor===g.player.coop.players[0]&&d.phase==='AWAITING_CHOICE'&&d.transitionLock<=0&&d.options.some(o=>o.id===id);
   },id);
   await page.evaluate(async id=>{
    const g=steamGame(),d=g.dialogue,{chooseDialogueOption}=await import('/src/dialogueSystem.js');
    chooseDialogueOption(d,d.actor,g.world,d.options.findIndex(o=>o.id===id));
   },id);
  };
  await crewAt('kit');await pulse(0);await crewChoice('recruit');
  await page.evaluate(async()=>{
   const g=steamGame(),{closeDialogue}=await import('/src/dialogueSystem.js');
   closeDialogue(g.dialogue,{immediate:true});
   if(g.player.yourOrder.steamhall.members['steamhall-kit'])throw Error('An ineligible prospect joined');
  });
  await crewAt('ledger');await pulse(0);await crewChoice('ledger');
  await page.getByText(/Read-only. The founder/).waitFor();
  assert(await page.getByRole('combobox',{name:'Assign Orrin Vale'}).isDisabled());
  await pulse(1);await page.locator('#yourOrderLedger').waitFor({state:'detached'});
  await stage('chest',-14,19);await crewAt('chest',16,19);
  await page.evaluate(()=>{steamGame().player.coop.players[0].gold=8;});
  await page.waitForFunction(()=>{
   const g=steamGame(),p=g.player.coop.players[0];return g.trading.snapshot(p).nearby.length;
  });
  await pulse(0);
  const crewChest=page.locator('[data-bank-owner="2"]');
  await crewChest.waitFor();
  assert(await page.evaluate(()=>{const g=steamGame();return !g.trading.isBusy(g.player.coop.players[0]);}));
  await crewChest.getByRole('button',{name:'Deposit gold',exact:true}).click();
  await page.waitForFunction(()=>{const g=steamGame();return g.player.coop.players[0].storage?.steamhallChest?.gold===1&&g.player.storage.steamhallChest.gold===1;});
  await crewChest.locator('[data-bank-close]').first().click();
  await leaveCrew();
  await joinCrew();
  await page.waitForFunction(()=>steamGame().player.coop.players[0].storage?.steamhallChest?.gold===1);
  await page.evaluate(()=>{
   const g=steamGame(),crew=g.player.coop.players[0],x=36.5*32,y=28.5*32;
   steamPlace(x,33.5*32);Object.assign(crew,{x,y,currentPosition:{x,y},vx:0,vy:0});
   g.world.continentRuntime?.refresh(g);
  });
  await shot('split-roof');
  await page.evaluate(()=>{
   const g=steamGame(),crew=g.player.coop.players[0],chart=steamObject('chart');
   steamPlace(chart.x-16,chart.y+20);
   const x=chart.x+14,y=chart.y+17;
   Object.assign(crew,{x,y,currentPosition:{x,y},vx:0,vy:0,dialogueSettings:{instantText:true,showPlayerResponses:false}});
   g.world.continentRuntime?.refresh(g);steamPad(1,0);
  });
  await page.waitForTimeout(120);await page.evaluate(()=>steamPad(1));
  await page.waitForFunction(()=>{
   const d=steamGame().dialogue;
   return d.actor===steamGame().player.coop.players[0]&&d.phase==='AWAITING_CHOICE'&&d.transitionLock<=0;
  });
  await page.evaluate(async()=>{
   const g=steamGame(),d=g.dialogue,{chooseDialogueOption}=await import('/src/dialogueSystem.js');
   chooseDialogueOption(d,d.actor,g.world,d.options.findIndex(o=>o.id==='sail'));
  });
  await page.locator('[data-entry-vote="0:true"]').click();
  assert(await page.evaluate(()=>steamGame().player.x<300*32));
  await page.locator('[data-entry-vote="1:true"]').click();
  await page.waitForFunction(()=>[steamGame().player,...steamGame().player.coop.players].every(p=>p.x>307*32));
  await mode('overworld');
  await leaveCrew();
  await joinCrew();
  await page.evaluate(async()=>{
   const g=steamGame(),crew=g.player.coop.players[0],gate=steamObject('entrance');
   steamPlace(gate.x-15,gate.y+27);
   Object.assign(crew,{x:gate.x+17,y:gate.y+25});
   const {handleSteamhallInteraction}=await import('/src/steamhallSystem.js');
   handleSteamhallInteraction(g,gate);
  });
  await page.locator('[data-entry-vote="1:false"]').click();
  assert.equal(await page.evaluate(()=>steamGame().world.mode),'overworld');
  await page.evaluate(async()=>{
   const {handleSteamhallInteraction}=await import('/src/steamhallSystem.js');
   handleSteamhallInteraction(steamGame(),steamObject('entrance'));
  });
  await page.locator('[data-entry-vote="0:true"]').click();
  assert.equal(await page.evaluate(()=>steamGame().world.mode),'overworld');
  await page.locator('[data-entry-vote="1:true"]').click();
  await mode('steamhall');
  assert(await page.evaluate(()=>steamGame().player.coop.players.every(p=>Math.hypot(p.x-steamGame().player.x,p.y-steamGame().player.y)<95)));
  await leaveCrew();
  await page.evaluate(()=>{navigator.getGamepads=()=>[];steamGame().setUiOwner(steamGame().player);});
  await page.waitForFunction(()=>!steamGame().controllers.slots[0].connected);
  await page.evaluate(async()=>{const {addItem}=await import('/src/player.js');addItem(steamGame().player,'echorynSoftwood',13);addItem(steamGame().player,'ironScrap',4);});
  await interact('ledger',0,17);await choose('ledger');
  await page.getByLabel('Hearth rug').selectOption('teal');
  await page.getByLabel('West porch').selectOption('roses');
  await page.getByLabel('East porch').selectOption('lamp');
  await page.getByLabel('Wharf',{exact:true}).selectOption('pennant');
  await shot('ledger');
  for(const name of ['Archives','Expanded Quarters','Ceremony Room','Carriage Barn'])await page.getByRole('button',{name:new RegExp('Build '+name)}).click();
  await page.getByRole('button',{name:'Close',exact:true}).click();
  for(const id of ['kit','rue','vesper','bram']){await interact(id,0,16);await choose('recruit');}
  await interact('ledger',0,17);await choose('ledger');
  for(const [name,post] of [['Kit Reed','quarters'],['Rue Sedge','archives'],['Vesper Moss','shrine'],['Bram Wick','barn']])await page.getByLabel('Assign '+name).selectOption(post);
  await page.getByRole('button',{name:'Close',exact:true}).click();
  await interact('sylvester',0,20);await choose('convoy');await check('convoy');
  assert(await page.evaluate(()=>steamGame().player.quests.completed.steamhallRestoration&&steamGame().player.quests.completed.steamhallSoundings&&steamGame().player.skillState.skills.stewardship.level>=3));
  await view(36,14);await shot('north-court');
  await view(14,39);await shot('carriage-barn');
  await view(36,35);await shot('restored-hall');
  await page.evaluate(()=>steamGame().save(false));
  await page.reload();await page.locator('[data-load="playerSmoke"]').click();
  await page.waitForFunction(()=>steamGame()?.started&&!document.querySelector('#loadingScreen.active'));
  assert(await page.evaluate(()=>{const o=steamGame().player.yourOrder.steamhall;
   return o.decor.rug==='teal'&&o.decor.quay==='pennant'&&o.members['steamhall-kit'].assignment==='quarters'&&Object.keys(o.facilities).length===7;
  }));
  assert.deepEqual(errors,[]);
  console.log('Passed: SteamHull river line and freight, estate restoration, all six residents, decorations, door centre and both offsets, repair re-entry, gangway and voyage, private item/gold round trip, Orrin crafting, Ida garden and infirmary reports, Kit refusal, reload, P2 read-only roster and chest, travel reject and accept, and couch rejoin.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
