const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const launch=require('./browser-game-smoke.cjs');
const base=process.env.RUNALIS_URL;
const output=process.env.RUNALIS_STEAMHALL_SCREENSHOTS||'docs/steamhall';
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  fs.mkdirSync(output,{recursive:true});
  const page=await browser.newPage({viewport:{width:1360,height:850}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/src/main.js*',route=>route.fulfill({contentType:'text/javascript',
   body:fs.readFileSync('src/main.js','utf8')+'\nwindow.steamGame=()=>currentGame;'}));
  await launch(page,base);
  await page.waitForFunction(()=>steamGame()?.started&&!document.querySelector('#loadingScreen.active'));
  await page.evaluate(async()=>{
   const g=steamGame(),{exitCapitalHub}=await import('/src/hubSystem.js');
   const {setStoryFlag}=await import('/src/storyProgress.js');
   exitCapitalHub(g);setStoryFlag(g.player,'bellwade.bridgeOpen');
   g.player.dialogueSettings={instantText:true,showPlayerResponses:false};
   window.steamObject=id=>g.world.continentRuntime?.findObject('steamhall-'+id);
   window.steamPlace=(x,y)=>{
    Object.assign(g.player,{x,y,currentPosition:{x,y},moveTarget:null,vx:0,vy:0});
    Object.assign(g.camera,{x:x-g.canvas.width/2,y:y-g.canvas.height/2});
    g.world.continentRuntime.refresh(g);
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
  await view(280,31);
  await shot('meadow-approach');
  const door=await page.evaluate(()=>steamObject('hall-front-door').x);
  await page.evaluate(x=>steamPlace(x,758),door);
  await page.keyboard.press('e');
  await page.waitForFunction(()=>steamObject('hall-front-door').opened);
  await page.keyboard.down('w');
  await check('greeted');await page.keyboard.up('w');
  await shot('sylvester-greeting');
  await choose('harbour');
  await interact('beacon',0,22);await check('inspected');
  await interact('valve',0,18);await check('pressure');
  await interact('service',11,10);await check('service');
  await interact('lens',0,18);await check('component');
  await interact('beacon',0,22);await check('repaired');
  await view(294,23);await shot('working-dock');
  await page.keyboard.down('d');
  await page.waitForFunction(()=>steamGame().player.x>297*32);
  await page.keyboard.up('d');
  await interact('chart',0,20);await choose('sail');await check('voyage');
  await interact('dockhand',0,17);await choose('lead');
  await interact('parcel',0,14);await check('parcel');
  await interact('return',0,18);await choose('sail');
  assert(await page.evaluate(()=>steamGame().player.x<300*32));
  await interact('sylvester',0,20);await choose('stewardship');
  await interact('salvage',0,18);await check('salvage');
  await interact('hearth',0,16);await check('home');
  await interact('chest',0,15);
  await page.getByRole('dialog',{name:'Personal Chest'}).waitFor();
  await page.evaluate(()=>{steamGame().player.gold=12;});
  await page.getByRole('button',{name:'Deposit gold',exact:true}).click();
  await page.waitForFunction(()=>steamGame().player.storage?.steamhallChest?.gold===1);
  await page.locator('[data-bank-close]').first().click();
  await interact('orrin',0,17);await choose('recruit');await check('founder');
  await interact('sylvester',0,20);await choose('purpose:0');
  await interact('sylvester',0,20);await choose('found');await check('founded');
  await interact('sylvester',0,20);await choose('ledger');
  await page.getByRole('textbox',{name:'Name',exact:true}).fill('The Lantern Fellowship');
  await page.getByLabel('Banner').first().selectOption('anchor');
  await page.getByRole('button',{name:'Save charter'}).click();
  await page.getByRole('heading',{name:'The Lantern Fellowship'}).waitFor();
  await page.getByRole('button',{name:'Close',exact:true}).click();
  await page.evaluate(async()=>{const {addItem}=await import('/src/player.js');addItem(steamGame().player,'ironScrap',2);});
  await interact('sylvester',0,20);await choose('ledger');
  await page.getByRole('button',{name:/Build Workshop/}).click();
  await page.getByRole('combobox',{name:'Assign Orrin Vale'}).selectOption('workshop');
  await page.getByRole('button',{name:'Shelter for travellers'}).click();
  await page.getByRole('button',{name:'Give the households the spare bunks'}).click();
  assert(await page.evaluate(()=>steamGame().player.factionReputation.covenantOfLight===2));
  await page.getByRole('button',{name:'Close',exact:true}).click();
  await interact('bench',0,18);
  await page.locator('#workshopServiceOverlay.active').waitFor();
  await page.evaluate(async()=>{
   const g=steamGame(),{closeWorkshopService}=await import('/src/workshopService.js');
   const {createPlayer,chooseClass}=await import('/src/player.js');
   const {writeProfiles,readProfiles,createSaveState}=await import('/src/gameSave.js');
   closeWorkshopService(g);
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
  await page.waitForTimeout(180);await page.evaluate(()=>steamPad(1,9));
  await page.locator('#couchCoopJoinOverlay.active').waitFor();
  await page.evaluate(()=>steamPad(1));
  await page.locator('[data-coop-load]:not([disabled])').filter({hasText:'Steamhall crew'}).click();
  await page.waitForFunction(()=>steamGame().player.coop.players.length===1);
  await page.evaluate(()=>{
   const g=steamGame(),crew=g.player.coop.players[0],x=280.5*32,y=19.5*32;
   steamPlace(x,24.5*32);Object.assign(crew,{x,y,currentPosition:{x,y},vx:0,vy:0});
   g.world.continentRuntime.refresh(g);
  });
  await shot('split-roof');
  await page.evaluate(()=>{
   const g=steamGame(),crew=g.player.coop.players[0],chart=steamObject('chart');
   steamPlace(chart.x-16,chart.y+20);
   const x=chart.x+14,y=chart.y+17;
   Object.assign(crew,{x,y,currentPosition:{x,y},vx:0,vy:0,dialogueSettings:{instantText:true,showPlayerResponses:false}});
   g.world.continentRuntime.refresh(g);steamPad(1,0);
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
  assert.deepEqual(errors,[]);
  console.log('Running game: physical hall door and walk-in greeting, repair, boarding ramp, round trip, parcel, home, founding charter customization, personal gold deposit, staffed workshop, doctrine and the shelter petition, split-screen roof views and P2 voyage passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
