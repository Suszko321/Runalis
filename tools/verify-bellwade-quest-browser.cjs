const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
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
   window.pad=(i,pressed=-1)=>{pads[i]={index:i,id:'Bellwade controller '+i,connected:true,mapping:'standard',
    axes:[0,0,0,0],buttons:Array.from({length:17},(_,j)=>({pressed:j===pressed,value:Number(j===pressed)}))};};
  });
  await page.route('**/src/main.js*',route=>route.fulfill({contentType:'text/javascript',
   body:fs.readFileSync('src/main.js','utf8')+'\nwindow.bellGame=()=>currentGame;'}));
  const start=async(surface=true)=>{
   await launch(page,base,'capital','gravecaller');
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
  await start();
  const place=async(x,y)=>page.evaluate(([x,y])=>atBellwade(x*32,y*32),[x,y]);
  const picture=async name=>{
   if(!process.env.RUNALIS_BELLWADE_PREVIEW)return;
   await page.waitForTimeout(180);
   await page.screenshot({path:path.join(process.env.RUNALIS_BELLWADE_PREVIEW,name+'.png')});
  };
  const object=async id=>page.evaluate(id=>{const o=bellObject(id);atBellwade(o.x,o.y);},id);
  const interact=async id=>{await object(id);await page.keyboard.press('e');};
  const pressPad=async index=>{
   await page.evaluate(i=>pad(i,0),index);
   await page.waitForTimeout(120);
   await page.evaluate(i=>pad(i),index);
  };
  const choice=async id=>{
   await page.waitForFunction(id=>bellGame().dialogue.phase==='AWAITING_CHOICE'&&bellGame().dialogue.options.some(o=>o.id===id),id);
   await page.evaluate(async id=>{
    const g=bellGame(),{chooseDialogueOption}=await import('/src/dialogueSystem.js');
    if(!chooseDialogueOption(g.dialogue,g.dialogue.actor,g.world,g.dialogue.options.findIndex(o=>o.id===id)))throw Error('Unable to choose '+id);
   },id);
  };
  const readReply=async pattern=>{
   await page.waitForFunction(()=>{
    const d=bellGame().dialogue;
    return d.phase==='AWAITING_CONTINUE'&&d.currentNodeId?.startsWith('__reply:')&&d.transitionLock<=0;
   },null,{timeout:10000}).catch(async error=>{
    const state=await page.evaluate(()=>{const d=bellGame().dialogue;return [d.active,d.phase,d.currentNodeId,d.transitionLock,d.text];});
    throw new Error('Waiting for a reply with dialogue '+JSON.stringify(state),{cause:error});
   });
   assert.match(await page.evaluate(()=>bellGame().dialogue.text),pattern);
   const slot=await page.evaluate(()=>bellGame().player.coop?.players?.length?bellGame().dialogue.ownerSlot:null);
   if(slot)await pressPad(slot-1);
   else await page.keyboard.press('Enter');
   await page.waitForFunction(()=>!bellGame().dialogue.active);
  };
  const kill=async id=>{
   await page.waitForFunction(id=>bellGame().world.enemies.some(e=>e.id===id&&e.bellwadeAttack?.shapes?.length),id);
   await picture(id);
   await page.evaluate(async id=>{
    const g=bellGame(),{applyEnemyHealthDamage}=await import('/src/combatPower.js');
    const e=g.world.enemies.find(o=>o.id===id);
    applyEnemyHealthDamage(e,e.hp+1);
   },id);
   await page.waitForFunction(id=>bellGame().world.objects.some(o=>o.firstClearBossId===id),id);
  };
  await place(240.25,101);
  await page.waitForFunction(()=>bellGame().world.bellwadeGate&&bellState().started);
  const lockedSnapshot=await page.evaluate(()=>{
   const g=bellGame(),state=g.onlineSession.makeState({actor:g.player,caches:{}});
   return {closed:!!state.meta.bellwadeGate,quest:state.bellwadeJournal.active.currentStageId,
    grille:state.groups.objects.upsert.find(o=>o.id==='bellwade-grille').value.activated};
  });
  assert.deepEqual(lockedSnapshot,{closed:true,quest:'crossingClosed',grille:false});
  await picture('bellwade-closed');
  await page.keyboard.down('d');await page.waitForFunction(()=>bellGame().player.x>249*32);
  await page.waitForTimeout(600);await page.keyboard.up('d');
  assert(await page.evaluate(()=>bellGame().player.x<bellGame().world.bellwadeGate.x));
  await interact('bellwade-mill-entrance');
  await page.waitForFunction(()=>bellGame().logLines.some(line=>String(line?.text??line).includes('Old Mill is locked')));
  assert(await page.evaluate(()=>bellGame().world.mode==='overworld'&&!bellState().entered));
  await interact('bellwade-resident-lysa');await choice('lysaLead');await readReply(/Ivo.*key/);
  await interact('bellwade-nella');await choice('nellaAccount');await readReply(/twelfth.*Sella/);
  await interact('bellwade-resident-sella');await choice('ledger');await readReply(/twelfth.*Ivo/);
  await interact('bellwade-resident-ivo');await choice('millKey');await readReply(/Take my key/);
  await interact('bellwade-mill-entrance');await page.waitForFunction(()=>bellGame().world.dungeonId==='bellwadeOldMill');
  await place(30.5,17.5);
  await page.keyboard.press('Space');
  assert(await page.evaluate(()=>!bellGame().world.enemies.some(e=>e.bellwadeBoss)));
  await interact('bellwade-tavin-sluice');
  assert.deepEqual(await page.evaluate(()=>bellGame().dialogue.options.map(o=>o.id)),['fightTavin','leave']);
  await choice('fightTavin');await kill('bellwadeDrownedBloom');
  await interact('bellwade-fresh-sluice');await interact('bellwade-collector-hatch');
  await interact('bellwade-order-dispatch');await interact('bellwade-collector-coils');await interact('bellwade-ritual-notes');
  await object('bellwade-lysa-collector');
  await page.waitForFunction(()=>!bellObject('bellwade-lysa-collector').depleted);
  await page.keyboard.press('e');await choice('presentProof');await choice('fightLysa');
  await kill('bellwadeDawnsTithe');
  await interact('bellwade-mill-surface');await page.waitForFunction(()=>bellGame().world.mode==='overworld');
  await interact('bellwade-nella');await choice('verify');await readReply(/bell/);
  await page.waitForFunction(()=>bellState().bridgeHow==='killed'&&!bellGame().world.bellwadeGate);
  const openedSnapshot=await page.evaluate(()=>{
   const g=bellGame(),state=g.onlineSession.makeState({actor:g.player,caches:{}});
   return {closed:!!state.meta.bellwadeGate,quest:state.bellwadeJournal.completed.resolutionId,
    grille:state.groups.objects.upsert.find(o=>o.id==='bellwade-grille').value.activated};
  });
  assert.deepEqual(openedSnapshot,{closed:false,quest:'killed',grille:true});
  await page.evaluate(async()=>{const {openGameMenuTab}=await import('/src/ui.js');openGameMenuTab(bellGame(),'quests');});
  await page.locator('[data-select-quest-id="done:whatTheRiverCarries"]').click();
  assert.match(await page.locator('[data-quest-detail]').innerText(),/Optional: Bring the sealed dispatch to Maera/);
  await page.keyboard.press('Escape');
  await place(245,101);await page.keyboard.down('d');
  await page.waitForFunction(()=>bellGame().player.x>252*32);
  await page.keyboard.up('d');await picture('bellwade-reopened');
  assert.deepEqual(errors,[]);
  console.log('PASS desktop keyboard approach, closed gate, pre-fight attack protection, both live encounters with injected lethal damage, and reopened crossing');
  await start(false);
  await page.evaluate(async()=>{
   const g=bellGame(),{createPlayer,chooseClass}=await import('/src/player.js');
   const {createSaveState,readProfiles,writeProfiles}=await import('/src/gameSave.js');
   const p=createPlayer('Bellwade Petalknight');chooseClass(p,'thornbinder',undefined,{startingSubclass:'petalknight'});
   Object.assign(p,g.world.spawn,{profileId:'bellwadePetalknight',act1OpeningPending:false});
   p.story.flags.opening={introPlayed:true,maraConversationComplete:true};
   writeProfiles({...readProfiles(),bellwadePetalknight:{id:p.profileId,name:p.name,updated:1,state:createSaveState({...g,player:p})}});
   localStorage.setItem('runalis.coopCamera','forced');
   pad(0);pad(1);
  });
  await page.waitForTimeout(180);await page.evaluate(()=>pad(1,9));
  const profile=page.locator('[data-coop-load]:not([disabled])').filter({hasText:'Bellwade Petalknight'});
  await profile.waitFor();await page.evaluate(()=>pad(1));await profile.click();
  await page.waitForFunction(()=>bellGame().player.coop.players.length===1);
  await page.evaluate(async()=>{
   const g=bellGame(),{exitCapitalHub}=await import('/src/hubSystem.js');
   g.player.coop.players[0].dialogueSettings={showPlayerResponses:false};exitCapitalHub(g);
  });
  await page.evaluate(async()=>{
   const g=bellGame(),{talk}=await import('/src/gameInteraction.js'),o=bellObject('bellwade-resident-maera');
   atBellwade(o.x,o.y+20);
   talk(g,o);
  });
  await choice('wardPlan');await readReply(/rota/);
  const guestInteract=async id=>{
   await page.evaluate(id=>{
    const g=bellGame(),o=bellObject(id);
    atBellwade(o.x-67,o.y+33);
    atBellwade(o.x,o.y+11,g.player.coop.players[0]);
   },id);
   await pressPad(1);
   await page.waitForFunction(id=>bellGame().dialogue.ownerSlot===2&&bellGame().dialogue.npcObjectId===id,id);
  };
  await guestInteract('bellwade-outfall-watch');await choice('waitEvening');await readReply(/race/);
  await page.waitForFunction(()=>bellState().witnessed);
  await guestInteract('bellwade-resident-ivo');await choice('millKey');await readReply(/Take my key/);
  assert(await page.evaluate(()=>bellState().millKey&&!bellGame().player.coop.players[0].story.flags.bellwade?.millKey));
  await page.evaluate(async()=>{
   const g=bellGame(),{enterDungeon}=await import('/src/dungeonSystem.js'),o=bellObject('bellwade-mill-entrance');
   atBellwade(o.x,o.y+20);enterDungeon(g,o);
  });
  const vote=index=>page.locator('[data-entry-vote="'+index+':true"]').click();
  await vote(0);assert(await page.evaluate(()=>bellGame().world.mode==='overworld'));await vote(1);
  await page.waitForFunction(()=>bellGame().world.dungeonId==='bellwadeOldMill');
  await page.evaluate(async()=>{
   const g=bellGame(),{talk}=await import('/src/gameInteraction.js'),o=bellObject('bellwade-tavin-sluice');
   atBellwade(o.x,o.y+20);talk(g,o);
  });
  assert(await page.evaluate(()=>!bellGame().dialogue.options.some(o=>o.id==='hearTavin')));
  await choice('leave');await page.waitForFunction(()=>!bellGame().dialogue.active);
  await page.evaluate(()=>{
   const g=bellGame(),o=bellObject('bellwade-tavin-sluice');
   atBellwade(o.x-67,o.y+33);
   atBellwade(o.x,o.y+11,g.player.coop.players[0]);
  });
  await page.keyboard.press('Space');await page.evaluate(()=>pad(1,0));
  await page.waitForFunction(()=>bellGame().dialogue.ownerSlot===2&&bellGame().dialogue.options.some(o=>o.id==='hearTavin'));
  await page.evaluate(()=>pad(1));
  await choice('hearTavin');await choice('offerCare');await choice('confirmMercy');
  await page.waitForFunction(()=>bellGame().partyEntryReady?.initiator?.slot===2);
  await vote(0);assert(await page.evaluate(()=>!bellState().tavin));await vote(1);
  await page.waitForFunction(()=>bellState().tavin==='spared');
  assert.equal(await page.evaluate(()=>bellGame().coopCameraShared),false);
  assert.deepEqual(errors,[]);
  console.log('PASS desktop split-screen with simulated controllers, guest earning the shared mill key, standard mill ready check, guest-only mercy option, and unanimous shared decision');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
