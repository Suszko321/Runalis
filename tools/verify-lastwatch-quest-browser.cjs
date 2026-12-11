const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const launch=require('./browser-game-smoke.cjs');
const base=process.env.RUNALIS_URL||'http://127.0.0.1:18785';

(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  let page;
  const errors=[];
  const newPage=async()=>{
   if(page)await page.close();
   page=await browser.newPage({viewport:{width:1360,height:800}});
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{
   window.watchPads=[];navigator.getGamepads=()=>watchPads;
   window.pad=(i,pressed=-1)=>{watchPads[i]={index:i,id:'Lastwatch controller '+i,connected:true,mapping:'standard',
    axes:[0,0,0,0],buttons:Array.from({length:17},(_,j)=>({pressed:j===pressed,value:Number(j===pressed)}))};};
   window.watchFlags=()=>watchGame().player.story.flags.lastwatch||{};
   window.watchObject=id=>watchGame().world.objects.find(o=>o.id===id||o.name===id)||watchGame().world.continentRuntime?.findObject(id);
   window.watchPlace=(x,y,actor=watchGame().player)=>{
    const g=watchGame();Object.assign(actor,{x,y,currentPosition:{x,y},moveTarget:null});
    if(actor===g.player)Object.assign(g.camera,{x:x-g.canvas.width/2,y:y-g.canvas.height/2});
    g.world.continentRuntime?.refresh(g);
   };
   });
   await page.route('**/src/main.js*',route=>route.fulfill({contentType:'text/javascript',
    body:fs.readFileSync('src/main.js','utf8')+'\nwindow.watchGame=()=>currentGame;'}));
  };
  const ready=()=>page.waitForFunction(()=>watchGame()?.started&&!document.querySelector('#loadingScreen.active'));
  const start=async(classId='oathkeeper',surface=true)=>{
   await newPage();
   await launch(page,base,'capital',classId);await ready();
   await page.evaluate(async surface=>{
    const g=watchGame();g.player.dialogueSettings={showPlayerResponses:false,instantText:true};
    if(surface){const {exitCapitalHub}=await import('/src/hubSystem.js');exitCapitalHub(g);}
   },surface);
  };
  const place=(x,y)=>page.evaluate(([x,y])=>watchPlace((x+.5)*32,(y+.5)*32),[x,y]);
  const interact=async id=>{
   await page.evaluate(id=>{const o=watchObject(id);if(!o)throw Error('Missing '+id);watchPlace(o.x,o.y+18);},id);
   await page.keyboard.press('e');
  };
  const choice=async(id,hasReply=true)=>{
   await page.waitForFunction(id=>{
    const d=watchGame().dialogue;return d.phase==='AWAITING_CHOICE'&&d.transitionLock<=0&&d.options.some(o=>o.id===id);
   },id,{timeout:10000}).catch(async error=>{
    const data=await page.evaluate(()=>{const g=watchGame();return [g.world.mode,g.dialogue.phase,g.dialogue.currentNodeId,g.dialogue.options.map(o=>o.id),g.logLines.slice(-4)];});
    throw Error('Waiting for '+id+' '+JSON.stringify(data),{cause:error});
   });
   const steps=await page.evaluate(id=>{
    const d=watchGame().dialogue;
    return (d.options.findIndex(o=>o.id===id)-d.selectedIndex+d.options.length)%d.options.length;
   },id);
   for(let i=0;i<steps;i++)await page.keyboard.press('ArrowDown');
   await page.keyboard.press('Enter');
   if(!hasReply)return;
   await page.waitForFunction(()=>watchGame().dialogue.phase==='AWAITING_CONTINUE'&&watchGame().dialogue.transitionLock<=0);
   await page.keyboard.press('Enter');await page.waitForFunction(()=>!watchGame().dialogue.active);
  };
  const wait=fn=>page.waitForFunction(fn,null,{timeout:10000});
  const defeat=filter=>page.evaluate(async filter=>{
   const {applyEnemyHealthDamage}=await import('/src/combatPower.js'),b=watchGame().world.lastwatchBattle;
   const enemies=b?.enemies.filter(e=>e.hp>0&&(filter==='all'||e.lastwatchLane===filter||
    filter==='castellan'&&e.lastwatchCastellan||filter==='lich'&&e.lastwatchBoss));
   if(!enemies?.length)throw Error('No living encounter targets for '+filter);
   for(const e of enemies)applyEnemyHealthDamage(e,e.hp+1);
  },filter);
  const reload=async()=>{
   const id=await page.evaluate(()=>{const g=watchGame();if(!g.save(false))throw Error('Failed profile write');return g.profileId;});
   await page.reload();await page.locator('[data-load="'+id+'"]').click();await ready();
   await page.evaluate(()=>{watchGame().player.dialogueSettings={showPlayerResponses:false,instantText:true};});
  };
  const walk=async(key,y)=>{
   await page.keyboard.down(key);
   try{await page.waitForFunction(([key,y])=>key==='s'?watchGame().player.y>=y:watchGame().player.y<=y,[key,y],{timeout:8500});}
   finally{await page.keyboard.up(key);}
  };
  const pressClosedGrille=async(gate,x,y,key,edge)=>{
   await place(x,y);
   await page.keyboard.down(key);
   try{await page.waitForTimeout(1350);}
   finally{await page.keyboard.up(key);}
   assert(await page.evaluate(([gate,key,edge])=>{
    const {player,world}=watchGame();
    return world.lastwatchGates?.[gate]===false&&(key==='s'?player.y<edge:player.y>edge);
   },[gate,key,edge]),'walking into the '+gate+' grille must leave it closed');
  };
  const entry=async()=>{
   await interact('lastwatch-crew-renn');await choice('admit');
   await wait(()=>watchGame().world.lastwatchGates?.north);
   await place(73,142.6);await walk('s',151*32);
   await wait(()=>watchGame().world.lastwatchBattle?.kind==='yard'&&!watchGame().world.lastwatchGates.north);
  };
  const clearYard=async(first,second)=>{
   await defeat(first);await defeat(second);
   await wait(()=>watchGame().world.lastwatchBattle?.castellan);
   assert(!await page.evaluate(()=>!!watchFlags().courtyardCleared||watchGame().world.lastwatchGates.south));
   await defeat('all');
   await wait(()=>watchFlags().courtyardCleared&&!watchGame().world.lastwatchDemonstration);
   await interact('thornrootDungeonEntrance');
   await wait(()=>watchGame().world.mode==='overworld'&&watchGame().logLines.some(line=>String(line).includes('secured the burial stair')));
   await interact('lastwatch-crew-alda');await choice('brief');
   await wait(()=>watchFlags().briefed);
  };
  const descend=async()=>{
   await interact('thornrootDungeonEntrance');await wait(()=>watchGame().world.name==='Lastwatch Crypts');
   for(const [name,floor] of [['Stairs to the Ossuary',2],['Stairs to the Officers’ Level',3]]){
    await interact(name);await page.waitForFunction(floor=>watchGame().world.floor===floor,floor);
   }
  };
  const surface=async()=>{
   await interact('Stairs to Fort Lastwatch');
   await wait(()=>watchGame().world.mode==='overworld'&&Math.floor(watchGame().player.x/32)===85);
  };
  const respawn=async()=>{
   await page.evaluate(()=>{watchGame().player.hp=0;});
   await page.locator('#deathScreenOverlay.active').waitFor();
   await page.locator('[data-death-respawn]').click();
   await wait(()=>!document.querySelector('#deathScreenOverlay.active')&&watchGame().player.hp>0);
  };

  await start();
  await place(53,67);await wait(()=>watchGame().world.objects.some(o=>o.poiId==='oldWellRitualSite'));
  await place(110,90);await wait(()=>!!watchObject('ashenOrchardCellarEntrance'));
  await place(73,143);await wait(()=>watchGame().world.lastwatchGates&&!watchGame().world.lastwatchGates.north);
  await pressClosedGrille('north',73,143,'s',145*32);
  await entry();await clearYard('supplies','stairs');await descend();
  await interact('lastwatch-rite');await wait(()=>watchGame().world.lastwatchBattle?.kind==='lich');
  await wait(()=>watchGame().world.lastwatchBattle?.attack?.kind==='raising');
  const lantern=await page.evaluate(()=>watchGame().world.lastwatchBattle.attack.lantern.o.id);
  await interact(lantern);await wait(()=>watchGame().world.lastwatchBattle?.boss.lastwatchInterrupted);
  assert(!await page.evaluate(()=>watchFlags().lichDefeated));
  await respawn();
  assert(await page.evaluate(()=>watchFlags().briefed&&!watchFlags().lichDefeated&&!watchFlags().southOpen));
  await interact('thornrootDungeonEntrance');
  await wait(()=>watchGame().world.name==='Lastwatch Crypts'&&watchGame().world.floor===3&&!watchGame().world.lastwatchBattle);
  await interact('lastwatch-rite');await wait(()=>watchGame().world.lastwatchBattle?.kind==='lich');
  await defeat('lich');await wait(()=>watchFlags().lichDefeated&&watchGame().world.objects.some(o=>o.firstClearBossId==='lastwatchSepulchralLich'));
  await reload();
  assert(await page.evaluate(()=>watchFlags().lichDefeated&&!watchFlags().southOpen&&!watchGame().world.lastwatchBattle));
  await surface();
  await pressClosedGrille('south',78,173.3,'s',175*32);
  await pressClosedGrille('south',78,178.9,'w',178*32);
  await interact('lastwatch-crew-alda');await choice('report');
  await wait(()=>watchGame().world.lastwatchGates.south);
  await place(78,173.3);await walk('s',180*32);await walk('w',173.5*32);
  console.log('PASS live Guild route, attack tell, lantern interrupt, death-screen retry, first-clear chest, vault reload, Alda handoff and both directions through south gate');

  await start('gravecaller');
  await entry();await clearYard('stairs','supplies');await descend();
  await interact('lastwatch-vault-lich');await choice('terms',false);
  await choice('decline',false);await choice('leave',false);await wait(()=>!watchGame().dialogue.active);
  assert(await page.evaluate(()=>!watchFlags().pact&&!watchGame().world.lastwatchBattle));
  await interact('lastwatch-vault-lich');await choice('terms',false);await choice('pact');
  await wait(()=>watchFlags().pact);await surface();
  await interact('lastwatch-crew-alda');await choice('betray');
  await wait(()=>watchGame().world.lastwatchBattle?.kind==='betrayal');
  assert(await page.evaluate(()=>watchGame().world.lastwatchGates.north&&!watchGame().world.lastwatchGates.south&&
   watchGame().world.lastwatchBattle.enemies.some(e=>e.name==='Renn Vale')));
  await respawn();assert(await page.evaluate(()=>watchFlags().pact&&watchFlags().betrayalBegun&&!watchFlags().southOpen));
  await place(82,163);await wait(()=>watchGame().world.lastwatchBattle?.kind==='betrayal');
  await defeat('all');await wait(()=>watchFlags().ending==='lich');
  await reload();await wait(()=>watchGame().world.lastwatchGates.south);
  assert(await page.evaluate(()=>watchObject('lastwatch-crew-alda').depleted&&!watchObject('lastwatch-undead-sentry').depleted&&
   !watchGame().world.lastwatchBattle&&!watchGame().player.bossFirstClearRewards?.lastwatchSepulchralLich));
  assert.deepEqual(errors,[]);
  console.log('PASS live Gravecaller terms, decline, renewed pact, betrayal death-screen retry, accessible Renn and persistent non-hostile occupation');

  await start('oathkeeper',false);
  await page.evaluate(async()=>{
   const g=watchGame(),{createPlayer,chooseClass}=await import('/src/player.js');
   const {createSaveState,readProfiles,writeProfiles}=await import('/src/gameSave.js');
   const p=createPlayer('Lastwatch partner');chooseClass(p,'gravecaller');
   Object.assign(p,g.world.spawn,{profileId:'watchPartner',act1OpeningPending:false});
   p.story.flags.opening={introPlayed:true,maraConversationComplete:true};
   if(!writeProfiles({...readProfiles(),watchPartner:{id:p.profileId,name:p.name,updated:1,state:createSaveState({...g,player:p})}}))
    throw Error('Partner save failed');
   localStorage.setItem('runalis.coopCamera','forced');pad(0);pad(1);
  });
  const pressPad=async(index,button=0)=>{
   await page.evaluate(([i,b])=>pad(i,b),[index,button]);
   await page.waitForTimeout(120);await page.evaluate(i=>pad(i),index);
  };
  await page.waitForTimeout(180);await page.evaluate(()=>pad(1,9));
  await page.locator('#couchCoopJoinOverlay.active').waitFor();
  const partner=page.locator('[data-coop-load]:not([disabled])').filter({hasText:'Lastwatch partner'});
  await page.evaluate(()=>pad(1));await partner.click();
  await wait(()=>watchGame().player.coop.players.length===1);
  await page.evaluate(async()=>{
   const g=watchGame(),{exitCapitalHub}=await import('/src/hubSystem.js');exitCapitalHub(g);
   g.player.coop.players[0].dialogueSettings={instantText:true,showPlayerResponses:false};
  });
  const guestInteract=async id=>{
   await page.evaluate(id=>{
    const g=watchGame(),o=watchObject(id);
    watchPlace(o.x,o.y+19,g.player.coop.players[0]);
   },id);
   await pressPad(1);
  };
  const guestChoice=async id=>{
   await page.waitForFunction(id=>{const d=watchGame().dialogue;
    return d.ownerSlot===2&&d.transitionLock<=0&&d.phase==='AWAITING_CHOICE'&&d.options.some(o=>o.id===id);
   },id,{timeout:10000});
   await page.evaluate(async id=>{
    const g=watchGame(),d=g.dialogue,{chooseDialogueOption}=await import('/src/dialogueSystem.js');
    chooseDialogueOption(d,d.actor,g.world,d.options.findIndex(o=>o.id===id));
   },id);
   await wait(()=>watchGame().dialogue.phase==='AWAITING_CONTINUE'&&watchGame().dialogue.transitionLock<=0);
   await pressPad(1);await wait(()=>!watchGame().dialogue.active);
  };
  const vote=async(i,value)=>page.locator('[data-entry-vote="'+i+':'+value+'"]').click();
  await place(73,143);
  await guestInteract('lastwatch-crew-renn');await guestChoice('admit');
  await wait(()=>watchGame().partyEntryReady?.initiator.slot===2);
  await vote(0,false);assert(!await page.evaluate(()=>watchFlags().admitted));
  await guestInteract('lastwatch-crew-renn');await guestChoice('admit');
  await vote(1,true);assert(!await page.evaluate(()=>watchFlags().admitted));await vote(0,true);
  await wait(()=>watchGame().world.lastwatchGates.north);
  await page.evaluate(()=>{
   const g=watchGame();watchPlace(74.5*32,151.5*32);watchPlace(75.5*32,151.5*32,g.player.coop.players[0]);
  });
  await wait(()=>watchGame().world.lastwatchBattle?.kind==='yard');
  await defeat('all');await wait(()=>watchGame().world.lastwatchBattle?.castellan);
  assert(await page.evaluate(()=>{const {supplies,stairs}=watchGame().world.lastwatchBattle.support;return supplies&&stairs;}));
  await defeat('all');await wait(()=>watchFlags().courtyardCleared&&!watchGame().world.lastwatchDemonstration);
  await guestInteract('lastwatch-crew-alda');await guestChoice('brief');
  await place(86,166.3);await guestInteract('thornrootDungeonEntrance');
  await wait(()=>watchGame().partyEntryReady?.initiator.slot===2);
  await vote(0,true);assert(await page.evaluate(()=>watchGame().world.mode==='overworld'));await vote(1,true);
  await wait(()=>watchGame().world.name==='Lastwatch Crypts'&&watchGame().player.coop.players.length===1);
  assert(await page.evaluate(()=>Math.hypot(watchGame().player.x-watchGame().player.coop.players[0].x,
   watchGame().player.y-watchGame().player.coop.players[0].y)<100));
  assert.deepEqual(errors,[]);
  console.log('PASS couch P2 Renn and Alda dialogue, declined and accepted admission, coordinated lane clears and unanimous crypt entry');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
