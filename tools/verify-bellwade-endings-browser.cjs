const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const launch=require('./browser-game-smoke.cjs');
const base=process.env.RUNALIS_URL||'http://127.0.0.1:18785';

(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1360,height:800}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   window.pads=[];navigator.getGamepads=()=>pads;
   window.pad=(i,pressed=-1,axis=0)=>{pads[i]={index:i,id:'Bellwade controller '+i,connected:true,mapping:'standard',
    axes:[axis,0,0,0],buttons:Array.from({length:17},(_,j)=>({pressed:j===pressed,value:Number(j===pressed)}))};};
  });
  await page.route('**/src/main.js*',route=>route.fulfill({contentType:'text/javascript',
   body:fs.readFileSync('src/main.js','utf8')+'\nwindow.bellGame=()=>currentGame;'}));
  const bindSession=async(surface=false)=>{
   await page.waitForFunction(()=>bellGame()?.started&&!document.querySelector('#loadingScreen.active'));
   await page.evaluate(async surface=>{
    const g=bellGame(),{exitCapitalHub}=await import('/src/hubSystem.js');
    g.player.dialogueSettings={showPlayerResponses:false,instantText:true};
    if(surface)exitCapitalHub(g);
    window.atBellwade=(x,y,actor=g.player)=>{
    Object.assign(actor,{x,y,currentPosition:{x,y},moveTarget:null});
    Object.assign(g.camera,{x:x-g.canvas.width/2,y:y-g.canvas.height/2});
    g.world.continentRuntime?.refresh(g);
   };
   window.bellObject=id=>g.world.objects.find(o=>o.id===id)||g.world.continentRuntime?.findObject(id);
    window.bellState=()=>g.player.story.flags.bellwade||{};
   },surface);
  };
  const start=async(surface=true,classId='gravecaller')=>{
   await launch(page,base,'capital',classId);
   await bindSession(surface);
  };
  const reload=async()=>{
   const profileId=await page.evaluate(()=>{
    const g=bellGame();if(!g.save(false))throw Error('Bellwade host save failed');return g.profileId;
   });
   await page.reload();await page.locator(`[data-load="${profileId}"]`).click();await bindSession();
  };
  const place=async(x,y)=>page.evaluate(([x,y])=>atBellwade(x*32,y*32),[x,y]);
  const object=async id=>page.evaluate(id=>{const o=bellObject(id);atBellwade(o.x,o.y);},id);
  const interact=async id=>{await object(id);await page.keyboard.press('e');};
  const choice=async id=>{
   await page.waitForFunction(id=>bellGame().dialogue.options.some(o=>o.id===id),id).catch(async error=>{
    const state=await page.evaluate(()=>{
     const d=bellGame().dialogue;return [d.phase,d.currentNodeId,d.ownerSlot,d.options.map(o=>o.id)];
    });
    throw new Error(`Waiting for ${id} with shared dialogue ${JSON.stringify(state)}`,{cause:error});
   });
   await page.evaluate(async id=>{
    const g=bellGame(),{chooseDialogueOption}=await import('/src/dialogueSystem.js');
    chooseDialogueOption(g.dialogue,g.dialogue.actor,g.world,g.dialogue.options.findIndex(o=>o.id===id));
   },id);
  };
  const keyChoice=async id=>{
   await page.waitForFunction(id=>{
    const d=bellGame().dialogue;
    return d.phase==='AWAITING_CHOICE'&&d.transitionLock<=0&&d.options.some(o=>o.id===id);
   },id).catch(async error=>{
    const state=await page.evaluate(()=>{
     const d=bellGame().dialogue;return [d.phase,d.currentNodeId,d.options.map(o=>o.id)];
    });
    throw new Error(`Waiting for ${id} with dialogue ${JSON.stringify(state)}`,{cause:error});
   });
   const steps=await page.evaluate(id=>{
    const {options,selectedIndex}=bellGame().dialogue;
    return (options.findIndex(o=>o.id===id)-selectedIndex+options.length)%options.length;
   },id);
   for(let i=0;i<steps;i++)await page.keyboard.press('ArrowDown');
   assert.equal(await page.evaluate(()=>{const d=bellGame().dialogue;return d.options[d.selectedIndex].id;}),id);
   await page.keyboard.press('Enter');
  };
  const finishReply=async()=>{
   await page.waitForFunction(()=>{
    const d=bellGame().dialogue;
    return d.phase==='AWAITING_CONTINUE'&&d.currentNodeId?.startsWith('__reply:')&&d.transitionLock<=0;
   });
   await page.keyboard.press('Enter');await page.waitForFunction(()=>!bellGame().dialogue.active);
  };
  const unlockMill=async()=>{
   await interact('bellwade-outfall-watch');await keyChoice('waitEvening');await finishReply();
   await page.waitForFunction(()=>bellState().witnessed);
   await interact('bellwade-resident-ivo');await keyChoice('millKey');await finishReply();
  };
  const pressPad=async(i,button)=>{
   await page.evaluate(([i,b])=>pad(i,b),[i,button]);await page.waitForTimeout(100);await page.evaluate(i=>pad(i),i);
  };
  const joinP2=async()=>{
   await page.evaluate(()=>{pad(0);pad(1);});await page.waitForTimeout(120);await page.evaluate(()=>pad(1,9));
   await page.locator('#couchCoopJoinOverlay.active').waitFor();
   const index=await page.evaluate(()=>bellGame().couchCoopJoinMenu.profiles.findIndex(p=>p.id==='bellwadePetalknight'&&!p.disabled));
   assert(index>=0,'the saved P2 profile is available to rejoin');
   await page.evaluate(()=>pad(1));await page.locator('[data-coop-load="'+index+'"]').click();
   await page.waitForFunction(()=>bellGame().player.coop.players.length===1);
   await page.evaluate(()=>{bellGame().player.coop.players[0].dialogueSettings={showPlayerResponses:false,instantText:true};});
  };
  const createP2=()=>page.evaluate(async()=>{
   const g=bellGame(),{createPlayer,chooseClass}=await import('/src/player.js');
   const {createSaveState,readProfiles,writeProfiles}=await import('/src/gameSave.js');
   const p=createPlayer('Bellwade Petalknight');chooseClass(p,'thornbinder',undefined,{startingSubclass:'petalknight'});
   Object.assign(p,g.world.spawn,{profileId:'bellwadePetalknight',act1OpeningPending:false});
   p.story.flags.opening={introPlayed:true,maraConversationComplete:true};
   writeProfiles({...readProfiles(),bellwadePetalknight:{id:p.profileId,name:p.name,updated:1,state:createSaveState({...g,player:p})}});
   localStorage.setItem('runalis.coopCamera','forced');
  });
  const finishEnemies=(id,limit)=>page.evaluate(async([id,limit])=>{
   const {applyEnemyHealthDamage}=await import('/src/combatPower.js');
   const enemies=bellGame().world.enemies.filter(e=>e.hp>0&&(id==='cull'?e.bellwadeCullMember:e.id===id));
   if(!enemies.length)throw Error(`No living encounter members for ${id}`);
   for(const e of enemies.slice(0,limit))applyEnemyHealthDamage(e,e.hp+1);
  },[id,limit]);
  await start(true,'oathkeeper');
  await interact('bellwade-resident-maera');await keyChoice('wardPlan');await finishReply();
  await unlockMill();
  await interact('bellwade-mill-entrance');await page.waitForFunction(()=>bellGame().world.dungeonId==='bellwadeOldMill');
  await interact('bellwade-tavin-sluice');await keyChoice('hearTavin');await keyChoice('offerCare');await keyChoice('confirmMercy');
  await page.waitForFunction(()=>bellState().tavin==='spared');
  await interact('bellwade-mill-surface');await page.waitForFunction(()=>bellGame().world.mode==='overworld');
  await interact('bellwade-nella');await keyChoice('verify');await finishReply();
  await page.waitForFunction(()=>bellState().verified);
  await reload();
  await page.evaluate(async()=>{const {openGameMenuTab}=await import('/src/ui.js');openGameMenuTab(bellGame(),'quests');});
  await page.locator('[data-select-quest-id="active:whatTheRiverCarries"]').click();
  assert.match(await page.locator('[data-quest-detail]').innerText(),/Arrange clean spring-water casks/);
  assert.match(await page.locator('[data-quest-detail]').innerText(),/Investigation notes.*mill outfall/is);
  assert.doesNotMatch(await page.locator('[data-quest-detail]').innerText(),/verify.*discharge/i);
  await page.keyboard.press('Escape');
  await interact('bellwade-nella');await keyChoice('casks');await finishReply();
  await page.waitForFunction(()=>bellState().bridgeHow==='spared'&&bellObject('bellwade-grille').activated);
  console.log('PASS desktop mercy verification, save/reload with only casks outstanding, rendered quest detail and peaceful opening');

  await start();
  const cullPrompt=async()=>{await interact('bellwade-nella');await keyChoice('proposeCull');};
  await cullPrompt();await keyChoice('leave');await page.waitForFunction(()=>!bellGame().dialogue.active);
  assert(await page.evaluate(()=>!bellGame().world.bellwadeCull&&!bellState().culled&&!!bellGame().world.bellwadeGate));
  await cullPrompt();await keyChoice('confirmCull');
  await page.waitForFunction(()=>bellGame().world.enemies.filter(e=>e.bellwadeCullMember).length===4);
  await page.evaluate(()=>{bellGame().player.hp=0;});await page.locator('#deathScreenOverlay.active').waitFor();
  assert(await page.evaluate(()=>!bellGame().world.bellwadeCull&&!bellState().culled&&!!bellGame().world.bellwadeGate));
  await page.locator('[data-death-respawn]').click();
  await cullPrompt();await keyChoice('confirmCull');
  await page.waitForFunction(()=>bellGame().world.enemies.filter(e=>e.bellwadeCullMember&&e.hp===e.maxHp).length===4);
  console.log('PASS desktop cull confirmation cancel, native death screen and fresh encounter on retry');

  await place(249.25,100.6);
  await page.waitForFunction(()=>bellGame().world.enemies.some(e=>e.bellwadeCullMember&&
   ['preparing','recovering'].includes(e.enemyState)),null,{timeout:8000}).catch(async error=>{
   const combat=await page.evaluate(()=>{
    const {world,player}=bellGame();
    return {player:[player.x,player.y,player.hp],enemies:world.enemies.filter(e=>e.bellwadeCullMember).map(e=>[e.x,e.y,e.enemyState,e.combatTargetId])};
   });
   throw new Error(`Waiting for a blockade attack with ${JSON.stringify(combat)}`,{cause:error});
  });
  await finishEnemies('cull',4);
  await page.waitForFunction(()=>bellState().culled&&!bellGame().world.bellwadeGate);
  await unlockMill();
  await interact('bellwade-mill-entrance');await page.waitForFunction(()=>bellGame().world.dungeonId==='bellwadeOldMill');
  await interact('bellwade-tavin-sluice');await keyChoice('fightTavin');
  await page.waitForFunction(()=>bellGame().world.enemies.some(e=>e.id==='bellwadeDrownedBloom'&&e.bellwadeAttack?.shapes?.length));
  await finishEnemies('bellwadeDrownedBloom',1);await page.waitForFunction(()=>bellState().tavin==='killed');
  await interact('bellwade-fresh-sluice');await interact('bellwade-collector-hatch');
  await interact('bellwade-order-dispatch');await interact('bellwade-collector-coils');await interact('bellwade-ritual-notes');
  await object('bellwade-lysa-collector');await page.waitForFunction(()=>!bellObject('bellwade-lysa-collector').depleted);
  await page.keyboard.press('e');await keyChoice('presentProof');await keyChoice('fightLysa');
  await page.waitForFunction(()=>bellGame().world.enemies.some(e=>e.id==='bellwadeDawnsTithe'&&e.bellwadeAttack?.shapes?.length));
  await finishEnemies('bellwadeDawnsTithe',1);await page.waitForFunction(()=>bellState().lysaDefeated);
  await interact('bellwade-mill-surface');await page.waitForFunction(()=>bellGame().world.mode==='overworld');
  await interact('bellwade-outfall-watch');await keyChoice('verify');await finishReply();await page.waitForFunction(()=>bellState().verified);
  await interact('bellwade-resident-maera');await keyChoice('reportLysa');await finishReply();await page.waitForFunction(()=>bellState().report);
  assert(await page.evaluate(()=>bellState().bridgeHow==='cull'&&!bellGame().world.bellwadeGate&&bellObject('bellwade-nella').depleted));
  console.log('PASS desktop cull combat, both live mill encounters with fixture finishing damage, direct outfall verification and preserved opening reason');

  await start(false);await createP2();await joinP2();
  await page.evaluate(async()=>{
   const g=bellGame(),{exitCapitalHub}=await import('/src/hubSystem.js');exitCapitalHub(g);
   const o=bellObject('bellwade-nella');
   atBellwade(o.x,o.y+17);atBellwade(o.x-18,o.y+18,g.player.coop.players[0]);
  });
  // Both controls request interaction in the same frame. Only one conversation owns a decision.
  await page.evaluate(()=>{pad(0,0);pad(1,0);});
  await page.waitForFunction(()=>bellGame().dialogue.npcObjectId==='bellwade-nella');await page.evaluate(()=>{pad(0);pad(1);});
  await choice('proposeCull');await choice('confirmCull');
  const vote=index=>page.locator('[data-entry-vote="'+index+':true"]').click();
  await page.locator('#partyEntryPanel').waitFor();
  await vote(0);await page.locator('[data-entry-vote="1:false"]').click();
  assert(await page.evaluate(()=>!bellGame().partyEntryReady&&!bellGame().world.bellwadeCull&&!bellState().culled&&!!bellGame().world.bellwadeGate));
  const cross=async(open)=>{
   await page.evaluate(()=>{
    const g=bellGame();atBellwade(245*32,100*32);atBellwade(245*32,101.6*32,g.player.coop.players[0]);
    pad(0,-1,1);pad(1,-1,1);
   });
   try{
    if(open)await page.waitForFunction(()=>[bellGame().player,...bellGame().player.coop.players].every(a=>a.x>252*32));
    else{
     await page.waitForTimeout(750);
     assert(await page.evaluate(()=>{
      const g=bellGame();return [g.player,...g.player.coop.players].every(a=>a.x>249*32&&a.x<g.world.bellwadeGate.x);
     }));
    }
   }finally{await page.evaluate(()=>{pad(0);pad(1);});}
  };
  await cross(false);
  const acceptSharedCull=async()=>{
   await object('bellwade-nella');await pressPad(0,0);
   await page.waitForFunction(()=>bellGame().dialogue.npcObjectId==='bellwade-nella');
   await choice('proposeCull');await choice('confirmCull');
   await vote(0);
   assert(await page.evaluate(()=>!bellGame().world.bellwadeCull&&!!bellGame().world.bellwadeGate));
   await vote(1);
   await page.waitForFunction(()=>bellGame().world.enemies.filter(e=>e.bellwadeCullMember).length===4);
  };
  await acceptSharedCull();
  await page.evaluate(()=>{for(const actor of [bellGame().player,...bellGame().player.coop.players])actor.hp=0;});
  await page.getByRole('heading',{name:'Party wiped'}).waitFor();
  assert(await page.evaluate(()=>!bellState().culled&&!bellGame().world.bellwadeCull&&!!bellGame().world.bellwadeGate));
  await page.locator('[data-death-respawn]').click();
  await acceptSharedCull();
  await finishEnemies('cull',3);
  await page.waitForFunction(()=>bellGame().world.bellwadeCull?.enemies.filter(e=>e.deathHandled).length===3);
  assert(await page.evaluate(()=>!bellState().culled&&!!bellGame().world.bellwadeGate));
  await finishEnemies('cull',1);
  await page.waitForFunction(()=>bellState().culled&&bellState().bridgeHow==='cull'&&bellObject('bellwade-grille').activated);
  assert(await page.evaluate(()=>!bellGame().world.bellwadeGate&&bellObject('bellwade-nella').depleted&&!bellState().dischargeStopped));
  await cross(true);
  const sharedJournal=async()=>{
   for(let i=0;i<2;i++){
    assert(await page.evaluate(i=>{
     const g=bellGame(),actor=[g.player,...g.player.coop.players][i];return g.localMenus.open(actor,'quests');
    },i));
    const frame=page.frameLocator('.local-player-menu[data-owner-slot="'+(i+1)+'"]');
    await frame.locator('.panel.open').waitFor();
    await frame.locator('[data-select-quest-id="done:whatTheRiverCarries"]').click();
    assert.match(await frame.locator('[data-quest-detail]').innerText(),/Nella Pike and the three downstream delegates were killed/);
    await frame.locator('#localMenuClose').click();
   }
  };
  await sharedJournal();
  await reload();
  assert(await page.evaluate(()=>bellState().culled&&!bellGame().world.bellwadeGate&&!bellGame().world.bellwadeCull&&bellObject('bellwade-nella').depleted));
  // Rejoin from Orrakai, where the standard picker permits joining near no active bosses.
  await page.evaluate(async()=>{const {enterCapitalHub}=await import('/src/hubSystem.js');enterCapitalHub(bellGame());});
  await page.waitForFunction(()=>bellGame().world.mode==='capital'&&!document.querySelector('#loadingScreen.active'));
  await joinP2();
  await page.evaluate(async()=>{
   const {exitCapitalHub}=await import('/src/hubSystem.js'),g=bellGame();
   exitCapitalHub(g);atBellwade(245*32,100*32);atBellwade(245*32,101.6*32,g.player.coop.players[0]);
  });
  await page.waitForFunction(()=>bellGame().world.mode==='overworld'&&bellObject('bellwade-grille')?.activated);
  assert(await page.evaluate(()=>bellState().culled&&!bellGame().world.bellwadeGate&&!bellGame().world.bellwadeCull&&
   !bellGame().player.coop.players[0].story.flags.bellwade?.culled&&bellObject('bellwade-nella').depleted));
  await sharedJournal();
  assert.deepEqual(errors,[]);
  console.log('PASS simultaneous split-screen interaction, party decline, wipe and unanimous retry, four required defeats, both players’ collision and shared journals, and reload/rejoin');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
