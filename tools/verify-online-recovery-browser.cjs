const assert = require('node:assert/strict');
const fs = require('node:fs');
const {chromium} = require(process.env.RUNALIS_NODE_MODULES + '/playwright');
const launch = require('./browser-game-smoke.cjs');

(async () => {
  const browser = await chromium.launch({channel: 'msedge', headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 960, height: 600}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/src/main.js*', route => route.fulfill({
      contentType: 'text/javascript',
      body: fs.readFileSync('src/main.js', 'utf8') + '\nwindow.coopGame=()=>currentGame;'
    }));
    await page.route('**/src/main.js*', route => route.fulfill({
      contentType: 'text/javascript',
      body: fs.readFileSync('src/main.js', 'utf8') + '\nwindow.coopGame = () => currentGame;'
    }));
    await page.route('**/src/onlineTransport.js*', route => route.fulfill({
      contentType: 'text/javascript',
      body: fs.readFileSync('src/onlineTransport.js', 'utf8').replace(
        "  library ||= import('./vendor/peerjs-1.5.5.min.js');await library;",
        '  return new window.TestPeer(id);'
      )
    }));
    await page.addInitScript(() => {
      class Endpoint {
        events = new Map();
        on(type, callback) {
          const list = this.events.get(type) || [];
          list.push(callback);
          this.events.set(type, list);
        }
        emit(type, value) {
          for (const callback of this.events.get(type) || []) callback(value);
        }
      }
      class Connection extends Endpoint {
        send(value) {
          queueMicrotask(() => {
            if (this.other.open) this.other.emit('data', structuredClone(value));
          });
        }
        close() {
          if (this.closed) return;
          this.closed = true;
          this.other.closed = true;
          this.open = this.other.open = false;
          this.emit('close');
          this.other.emit('close');
        }
      }
      const peers = new Map();
      window.TestPeer = class extends Endpoint {
        constructor(id) {
          super();
          this.id = id;
          peers.set(id, this);
          setTimeout(() => { if (!this.destroyed&&!window.holdSignaling) this.emit('open'); }, 5);
          window.lastTestPeer=this;
        }
        connect(id) {
          const local = new Connection();
          const remote = new Connection();
          local.other = remote; remote.other = local;
          local.peer = id; remote.peer = this.id;
          const host = peers.get(id);
          if (host) setTimeout(() => {
            if (local.closed) return;
            host.emit('connection', remote);
            local.open = remote.open = true;
            remote.emit('open');
            local.emit('open');
          }, 5);
          return local;
        }
        destroy() { this.destroyed = true; peers.delete(this.id); }
      };
    });
    await launch(page, process.env.RUNALIS_URL || 'http://127.0.0.1:18783');
    await page.waitForFunction(() => window.coopGame?.()?.started);
    const result = await page.evaluate(async () => {
      const session = coopGame().onlineSession;
      session.openMenu();
      await session.connect('guest', 'Missing-Test-World');
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true}));
      return {connecting: session.connecting, status: session.status};
    });
    assert.deepEqual(result, {connecting: false, status: 'Join canceled.'});
    console.log('Escape cancels pending online join');
    for (const input of ['back', 'button']) {
      const status = await page.evaluate(async input => {
        const session = coopGame().onlineSession;
        await session.connect('guest', 'Missing-Test-World');
        if (input === 'back') session.handleMenuInput({backPressed: true});
        else document.querySelector('[data-online-leave]').click();
        return session.status;
      }, input);
      assert.equal(status, 'Join canceled.');
    }
    await page.evaluate(async ()=>{
      const session=coopGame().onlineSession;window.holdSignaling=true;
      await session.connect('guest','Missing-Test-World');
      const stale=lastTestPeer;
      session.cancelConnection();session.menu.close();
      stale.emit('open');
      stale.emit('error',{type:'peer-unavailable'});
      window.holdSignaling=false;
    });
    assert.deepEqual(await page.evaluate(()=>{
      const session=coopGame().onlineSession;
      return [session.status,session.connecting,session.role,session.connection||null,
        !!document.querySelector('#onlineMultiplayerOverlay.active')];
    }),['Join canceled.',false,null,null,false]);
    console.log('Late signaling events cannot reopen a canceled attempt or attach it to a room');
    await page.evaluate(async ()=>{
      const session=coopGame().onlineSession,originalSetTimeout=window.setTimeout;
      window.holdSignaling=true;
      window.setTimeout=(run,delay,...args)=>originalSetTimeout(run,delay===25000?60:delay,...args);
      try{await session.connect('guest','Missing-Test-World');}
      finally{window.setTimeout=originalSetTimeout;window.holdSignaling=false;}
    });
    await page.waitForFunction(()=>coopGame().onlineSession.status.startsWith('Connection timed out.'));
    assert.equal(await page.evaluate(()=>coopGame().onlineSession.role),null);
    await page.evaluate(async () => {
      const {createOnlineSession} = await import('/src/onlineSession.js');
      const {createTrading} = await import('/src/tradeUi.js');
      const {createPlayer,chooseClass} = await import('/src/player.js');
      const {getAbilityMastery} = await import('/src/abilityMasterySystem.js');
      const {unlockActiveAbility} = await import('/src/abilityLoadoutSystem.js');
      const {selectAbilityMorph} = await import('/src/abilityMorphSystem.js');
      const {readProfiles,writeProfiles,createSaveState} = await import('/src/gameSave.js');
      const guest = coopGame();
      const guestPlayer=createPlayer('Recovery guest');
      chooseClass(guestPlayer,'thornbinder',undefined,{startingSubclass:'petalknight'});
      Object.assign(guestPlayer,guest.world.spawn,{profileId:guest.profileId,act1OpeningPending:false});
      guestPlayer.story.flags.opening={introPlayed:true,maraConversationComplete:true};
      unlockActiveAbility(guestPlayer,'thornbinderThornLash',{autoAssignEmpty:false});
      getAbilityMastery(guestPlayer,'thornbinderThornLash',true).level=5;
      if(!selectAbilityMorph(guestPlayer,'thornbinderThornLash','base').ok)throw Error('Could not prepare manual guest form');
      guest.applySave(createSaveState({...guest,player:guestPlayer}));
      const player = createPlayer('Recovery host');
      chooseClass(player,'oathkeeper',undefined,{startingSubclass:'holyknight'});
      unlockActiveAbility(player,'oathkeeperOathStrike',{autoAssignEmpty:false});
      player.profileId = 'hostRecovery';
      Object.assign(player,guest.world.spawn,{gold:500});
      const host = window.recoveryHost = {
        player,world:guest.world,camera:{...guest.camera},canvas:guest.canvas,
        log(){},logLines:[],profileId:player.profileId,profileName:player.name,
        isActorInterfaceBusy:()=>false,getMenuViewportForActor:()=>({x:0,y:0,width:960,height:600})
      };
      host.trading = createTrading(host);
      writeProfiles({...readProfiles(),hostRecovery:{id:host.profileId,name:player.name,updated:1,state:createSaveState(host)}});
      host.onlineSession = createOnlineSession(host);
      await host.onlineSession.connect('host','Recovery-Test-World');
      window.pumpHost = setInterval(()=>host.onlineSession.updateHost(.05),50);
    });
    const join = async () => {
      await page.evaluate(()=>coopGame().onlineSession.connect('guest','Recovery-Test-World'));
      await page.waitForFunction(()=>coopGame().onlineSession.ready&&[...recoveryHost.onlineSession.clients.values()].some(record=>record.ready));
    };
    await page.waitForFunction(()=>recoveryHost.onlineSession.role==='host');
    await page.evaluate(async()=>{
      const {bindOnlineConnection}=await import('/src/onlineTransport.js'),host=recoveryHost.onlineSession;
      window.originalAccept=host.acceptConnection;
      host.acceptConnection=connection=>connection.on('open',()=>{
        bindOnlineConnection(connection,()=>{},()=>{}).send({type:'challenge',protocol:-1,build:'old'});
      });
      await coopGame().onlineSession.connect('guest','Recovery-Test-World');
    });
    await page.waitForFunction(()=>coopGame().onlineSession.status.includes('different versions'));
    await page.evaluate(()=>{recoveryHost.onlineSession.acceptConnection=originalAccept;});
    console.log('Connection timeout and version mismatch produce distinct, retryable messages');
    await join();
    await page.evaluate(async()=>{
      const {unlockActiveAbility}=await import('/src/abilityLoadoutSystem.js');
      const host=recoveryHost.player,guest=host.coop.players[0];
      if(host.startingSubclass!=='holyknight'||guest.startingSubclass!=='petalknight')throw Error('Joined with the wrong subclass identity');
      unlockActiveAbility(guest,'thornbinderBriarstride');
    });
    await page.waitForFunction(()=>coopGame().player.knownAbilities.includes('thornbinderBriarstride'));
    await page.waitForFunction(()=>coopGame().player.coop.players.some(p=>p.name==='Recovery host'&&p.startingSubclass==='holyknight'));
    const forms=()=>page.evaluate(async()=>{
      const {getSelectedAbilityMorph}=await import('/src/abilityMorphSystem.js');
      const guest=coopGame().player,remoteHost=guest.coop.players.find(p=>p.name==='Recovery host');
      return [guest.startingSubclass,getSelectedAbilityMorph(guest,'thornbinderThornLash'),getSelectedAbilityMorph(guest,'thornbinderBriarstride'),
        remoteHost?.startingSubclass,getSelectedAbilityMorph(remoteHost,'oathkeeperOathStrike')];
    });
    const expectedForms=['petalknight',null,'petalknight','holyknight','holyknight'];
    assert.deepEqual(await forms(),expectedForms);
    const before = await page.evaluate(async () => {
      const host = recoveryHost;
      const ally = window.originalGuestActor = host.player.coop.players[0];
      const {addItem} = await import('/src/player.js');
      Object.assign(ally,{x:host.player.x+12,y:host.player.y,gold:321});
      addItem(ally,'cookedSunfish',2);
      host.world.safeZone=true;
      const system=host.trading.system, a=host.player, b=ally;
      for(let i=0;i<45;i++)system.update(.1);
      if(!system.interact(a))throw Error('Could not prepare trade fixture');
      const action=(actor,type,extra={})=>{
        const {id,revision}=system.snapshot(actor);
        if(!system.action(actor,{id,revision,type,...extra}).ok)throw Error('Trade fixture rejected '+type);
      };
      action(b,'add',{key:system.snapshot(b).inventory.find(item=>item.id==='cookedSunfish').key,qty:1});
      action(a,'gold',{gold:25});
      action(a,'accept');action(b,'accept');action(a,'confirm');
      const {id,revision}=system.snapshot(b);window.staleTrade={id,revision,type:'confirm'};
      coopGame().onlineSession.connection.close();
      return {reserved:host.onlineSession.suspendedClients.size,hostRole:host.onlineSession.role,
        tradeActive:system.isBusy(a),hostGold:a.gold,guestGold:b.gold,hostCount:host.player.coop.players.length};
    });
    assert.deepEqual(before,{reserved:1,hostRole:'host',tradeActive:false,hostGold:500,guestGold:321,hostCount:1});
    await page.waitForFunction(()=>coopGame().onlineSession.status==='Reconnected to the host’s world.');
    await page.waitForFunction(()=>coopGame().player.coop.players.some(p=>p.name==='Recovery host'&&p.startingSubclass==='holyknight'));
    assert.deepEqual(await forms(),expectedForms);
    assert.deepEqual(await page.evaluate(()=>{
      const host=recoveryHost, a=host.player, b=a.coop.players[0], remote=coopGame().player;
      return {sameActor:b===originalGuestActor,count:a.coop.players.length,guestGold:remote.gold,
        fish:remote.inventory.find(item=>item.id==='cookedSunfish')?.qty,
        staleAccepted:host.trading.system.action(b,staleTrade).ok,hostGold:a.gold};
    }),{sameActor:true,count:1,guestGold:321,fish:2,staleAccepted:false,hostGold:500});
    console.log('Guest resumes the original host actor without a password. Interrupted final confirmation transfers nothing');

    assert.deepEqual(await page.evaluate(()=>{
      const host=recoveryHost,a=host.player,b=a.coop.players[0],system=host.trading.system;
      for(let i=0;i<45;i++)system.update(.1);
      if(!system.interact(a))throw Error('Could not reopen trade after recovery');
      const action=(actor,type,extra={})=>{
        const {id,revision}=system.snapshot(actor);
        if(!system.action(actor,{id,revision,type,...extra}).ok)throw Error('Trade fixture rejected '+type);
      };
      action(b,'add',{key:system.snapshot(b).inventory.find(item=>item.id==='cookedSunfish').key,qty:1});
      action(a,'gold',{gold:25});action(a,'accept');action(b,'accept');action(a,'confirm');action(b,'confirm');
      // Close before the fake channel delivers the host's completion message.
      coopGame().onlineSession.connection.close();
      return [a.gold,b.gold,a.inventory.find(item=>item.id==='cookedSunfish').qty];
    }),[475,346,1]);
    await page.waitForFunction(()=>coopGame().onlineSession.ready&&coopGame().player.gold===346);
    assert.equal(await page.evaluate(()=>coopGame().player.inventory.find(item=>item.id==='cookedSunfish').qty),1);
    console.log('Recovery restores an exchange already committed by the host when its completion message was lost');

    await page.evaluate(async()=>{
      const {recordBossFirstClear}=await import('/src/bossRewardSystem.js');
      const {addItem}=await import('/src/player.js');
      const host=recoveryHost,a=host.player,b=a.coop.players[0],id='online-first-clear';
      a.completedBossFirstKills={[id]:true};
      for(let i=0;i<20;i++)addItem(b,'ironGreaves');
      coopGame().onlineSession.connection.close();
      const result=recordBossFirstClear(host.world,{id,isBoss:true,name:'Test Warden',x:a.x+64,y:a.y},[a,b]);
      if(result.first.size!==1||!result.first.has(b))throw Error('Only the newcomer should earn a chest');
      window.onlineBossRoll=structuredClone(b.bossFirstClearRewards[id]);
      host.onlineSession.publishBossReward(b);
      if(!a.bossRewardGuestJournal[b.bossRewardCharacterId]?.[id])throw Error('Disconnected reward was not retained');
    });
    await page.waitForFunction(()=>coopGame().onlineSession.ready&&coopGame().player.bossFirstClearRewards?.['online-first-clear']?.state==='pending');
    const firstBossClaim=await page.evaluate(async()=>{
      const {claimBossFirstClear}=await import('/src/bossRewardSystem.js');
      const {isGear}=await import('/src/gearRarity.js');
      const {ITEMS}=await import('/src/data.js');
      const host=recoveryHost,b=host.player.coop.players[0],id='online-first-clear';
      const view={player:b,world:host.world,onlineSession:host.onlineSession,log(){}};
      const fullBag=claimBossFirstClear(view,id);
      const unchanged=JSON.stringify(b.bossFirstClearRewards[id])===JSON.stringify(onlineBossRoll);
      b.inventory=b.inventory.filter(row=>!isGear(ITEMS[row.id]));
      return [fullBag,unchanged,claimBossFirstClear(view,id),claimBossFirstClear(view,id)];
    });
    assert.deepEqual(firstBossClaim,[false,true,true,false]);
    await page.waitForFunction(()=>coopGame().player.bossFirstClearRewards?.['online-first-clear']?.state==='claimed');
    assert.equal(await page.evaluate(()=>coopGame().player.inventory.filter(row=>row.id===onlineBossRoll.itemId&&row.gearRarity===onlineBossRoll.gearRarity).length),1);
    await page.evaluate(async()=>{
      const {recordBossFirstClear}=await import('/src/bossRewardSystem.js');
      const host=recoveryHost,b=host.player.coop.players[0];
      recordBossFirstClear(host.world,{id:'online-unclaimed',isBoss:true,name:'Test Warden',x:b.x,y:b.y},[b]);
      host.onlineSession.publishBossReward(b);
    });
    await page.waitForFunction(()=>coopGame().player.bossFirstClearRewards?.['online-unclaimed']?.state==='pending');
    await page.evaluate(()=>coopGame().onlineSession.leaveWorld());
    await page.waitForFunction(()=>!coopGame().onlineSession.role&&recoveryHost.player.coop.players.length===0);
    assert.match(await page.evaluate(()=>coopGame().onlineSession.status),/^You left the online world.*saved.*solo location/);
    assert.equal(await page.evaluate(()=>coopGame().player.gold),346);
    assert.deepEqual(await page.evaluate(async()=>{
      const {readProfiles}=await import('/src/gameSave.js');
      const g=coopGame(),saved=readProfiles()[g.profileId].state.player.bossFirstClearRewards;
      return [saved['online-first-clear'].state,saved['online-unclaimed'].state];
    }),['claimed','pending']);
    console.log('Online newcomer kept the same roll through disconnect and a full bag. Claimed and pending spoils carried back to solo.');
    await join();
    await page.evaluate(async()=>{
      const {createWorld}=await import('/src/world.js'),{updateBellwade}=await import('/src/bellwadeQuest.js');
      const host=recoveryHost,a=host.player,b=a.coop.players[0];
      host.world=createWorld();
      const bram=host.world.continentRuntime.findObject('bellwade-resident-bram');
      Object.assign(a,{x:bram.x,y:bram.y+18});Object.assign(b,{x:bram.x+28,y:bram.y+18});
      host.world.continentRuntime.refresh(host);updateBellwade(host);
    });
    await page.waitForFunction(()=>coopGame().world.bellwadeGate&&
      coopGame().world.objects.some(o=>o.id==='bellwade-grille'&&!o.activated)&&
      coopGame().onlineSession.bellwadeJournal?.active?.currentStageId==='crossingClosed');
    await page.evaluate(async()=>{
      const {resolveBellwadeChoice,updateBellwade}=await import('/src/bellwadeQuest.js');
      const {answerPartyEntry}=await import('/src/partyEntrySystem.js');
      const host=recoveryHost,a=host.player,b=a.coop.players[0];
      resolveBellwadeChoice('forcePassage',a,host.world,'bellwade-resident-bram');
      updateBellwade(host);
      if(!host.partyEntryReady||answerPartyEntry(host,a,true)||!answerPartyEntry(host,b,true))throw Error('Shared decision did not wait for both actors');
      updateBellwade(host,3);
    });
    await page.waitForFunction(()=>coopGame().world.bellwadeGate===null&&
      coopGame().world.objects.some(o=>o.id==='bellwade-grille'&&o.activated)&&
      coopGame().onlineSession.bellwadeJournal?.completed?.resolutionId==='force');
    assert.equal(await page.evaluate(()=>coopGame().player.story.flags.bellwade?.bridgeOpen),undefined);
    console.log('Online Bellwade gate, wagon clearance and journal follow the host without rewriting the guest’s solo history');
    await page.evaluate(async()=>{
      const {createWorld}=await import('/src/world.js'),{updateLastwatch}=await import('/src/lastwatchQuest.js');
      const host=recoveryHost,a=host.player,b=a.coop.players[0];
      host.world=createWorld();
      const renn=host.world.continentRuntime.findObject('lastwatch-crew-renn');
      Object.assign(a,{x:renn.x-28,y:renn.y+19});Object.assign(b,{x:renn.x,y:renn.y+17});
      host.world.continentRuntime.refresh(host);updateLastwatch(host);
    });
    await page.waitForFunction(()=>coopGame().onlineSession.lastwatchJournal?.active?.currentStageId==='lookout'&&
      coopGame().world.lastwatchGates?.north===false&&coopGame().world.lastwatchGates?.south===false);
    await page.evaluate(async()=>{
      const {applyLastwatchChoice}=await import('/src/lastwatchQuest.js'),{answerPartyEntry}=await import('/src/partyEntrySystem.js');
      const host=recoveryHost,a=host.player,b=a.coop.players[0];
      window.lastwatchRemoteActor=b;
      applyLastwatchChoice(host,{action:'admit',actor:b,id:'lastwatch-crew-renn'});
      if(!host.partyEntryReady||answerPartyEntry(host,a,true))throw Error('Lastwatch admission did not wait for the guest');
    });
    await page.waitForFunction(()=>coopGame().partyEntryRemote?.initiator===1);
    await page.evaluate(()=>coopGame().onlineSession.sendPartyEntryAnswer(coopGame().partyEntryRemote.id,true));
    await page.waitForFunction(()=>coopGame().world.lastwatchGates?.north===true);
    await page.evaluate(async()=>{
      const {updateLastwatch}=await import('/src/lastwatchQuest.js');
      coopGame().onlineSession.connection.close();updateLastwatch(recoveryHost,.1);
    });
    await page.waitForFunction(()=>coopGame().onlineSession.ready&&coopGame().world.lastwatchGates?.north===false&&
      coopGame().onlineSession.lastwatchJournal?.active?.currentStageId==='courtyard');
    assert(await page.evaluate(()=>recoveryHost.player.coop.players[0]===lastwatchRemoteActor&&lastwatchRemoteActor.y<145*32&&
      !coopGame().player.story.flags.lastwatch?.admitted));
    await page.evaluate(async()=>{
      const {applyLastwatchChoice,updateLastwatch}=await import('/src/lastwatchQuest.js');
      const h=recoveryHost;
      Object.assign(h.player.story.flags.lastwatch,{courtyardCleared:true,briefed:true,lichDefeated:true});
      updateLastwatch(h);
      const alda=h.world.continentRuntime.findObject('lastwatch-crew-alda');
      Object.assign(h.player,{x:alda.x,y:alda.y+17});
      Object.assign(h.player.coop.players[0],{x:alda.x+24,y:alda.y+18});
      h.world.continentRuntime.refresh(h);
      if(!applyLastwatchChoice(h,{action:'report',actor:h.player,id:alda.id}))throw Error('Alda rejected the host report');
      updateLastwatch(h);
    });
    await page.waitForFunction(()=>coopGame().world.lastwatchGates?.north===true&&coopGame().world.lastwatchGates?.south===true&&
      coopGame().onlineSession.lastwatchJournal?.completed?.resolutionId==='guild');
    assert(!await page.evaluate(()=>coopGame().player.story.flags.lastwatch?.southOpen));
    console.log('Simulated online Lastwatch guest vote, disconnect at the winch, same-side rejoin, host gates and journal, and separate solo history');
    await page.evaluate(()=>recoveryHost.onlineSession.disconnect());
    await page.waitForFunction(()=>!coopGame().onlineSession.role);
    assert.match(await page.evaluate(()=>coopGame().onlineSession.status),/^The host closed the world.*saved/);
    assert.deepEqual(errors,[]);
    console.log('Intentional leave and host shutdown restore the solo profile and report verified saves');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
