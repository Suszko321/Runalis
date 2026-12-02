const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium,webkit,devices}=require(process.env.RUNALIS_NODE_MODULES
  ? path.join(process.env.RUNALIS_NODE_MODULES,'playwright'):'playwright');

const root=path.resolve(__dirname,'..');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.ogg':'audio/ogg'};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const file=path.join(root,url.pathname==='/'?'index.html':decodeURIComponent(url.pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
    res.writeHead(404).end();return;
  }
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});

async function check(browser,base,mobile=false) {
  const page=await browser.newPage(mobile?{...devices['iPhone 13'],viewport:{width:844,height:390}}:{viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  if(mobile)await page.addInitScript(()=>{
    Object.defineProperty(navigator,'maxTouchPoints',{value:5});
    Object.defineProperty(navigator,'standalone',{value:true});
  });
  await page.route('**/src/main.js*',route=>route.fulfill({contentType:'text/javascript',
    body:fs.readFileSync(path.join(root,'src/main.js'),'utf8')+'\nwindow.getGuildGame=()=>currentGame;'}));
  await page.goto(base);
  await page.evaluate(async()=>{
    const {writeProfiles}=await import('/src/gameSave.js');
    const {createPlayer,chooseClass}=await import('/src/player.js');
    const p=createPlayer('Guild Review');
    chooseClass(p,'oathkeeper');p.characterCreationComplete=true;
    p.story.flags.opening={introPlayed:true,maraConversationComplete:true};
    writeProfiles({guildReview:{id:'guildReview',name:p.name,updated:1,state:{version:18,player:p,worldMode:'capital',worldName:'Orrakai'}}});
  });
  await page.reload();
  await page.locator('[data-load="guildReview"]').click();
  await page.waitForFunction(()=>window.getGuildGame?.()?.world?.mode==='capital');
  await page.evaluate(async()=>{
    const g=getGuildGame(), factor=g.world.objects.find(object=>object.guildContractVendor);
    const {openDialogue}=await import('/src/dialogueSystem.js');
    Object.assign(g.player,{x:factor.x,y:factor.y+24});
    openDialogue(g.dialogue,factor,g.player,g.world);
  });
  async function choose(label,action) {
    await page.waitForFunction(action=>{
      const d=getGuildGame().dialogue;
      return d.options.some(option=>option.action===action)&&d.transitionLock<=0&&d.phase==='AWAITING_CHOICE';
    },action);
    if(mobile)await page.getByRole('button',{name:label,exact:true}).tap();
    else {
      const index=await page.evaluate(action=>getGuildGame().dialogue.options.findIndex(o=>o.action===action),action);
      for(let i=0;i<index;i++)await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
    }
  }
  await choose('Join the Adventurers Guild','guild-view-join');
  await choose('Available Contracts','guild-view-available');
  await choose('F · Boots on Hollow Road · 16 gold','guild-view-available:0:guild-hunt-roadlings');
  await page.waitForFunction(()=>getGuildGame().dialogue.currentNode?.guildTarget?.kind==='hollowling');
  await choose('Location and hunting hint','guild-view-available:0:guild-hunt-roadlings:hint');
  await page.waitForFunction(()=>getGuildGame().dialogue.fullText.includes('boundary stone'));
  await choose('Back to contract','guild-view-available:0:guild-hunt-roadlings');
  await choose('Accept contract','guild-contract-guild-hunt-roadlings');
  await choose('Active Contracts','guild-view-active');
  assert(await page.evaluate(()=>!!getGuildGame().player.quests.active['guild-hunt-roadlings']));
  await choose('Back to Guild Services','guild-view-home');
  await choose('Monster Hunting Records','guild-view-records');
  await page.waitForFunction(()=>getGuildGame().dialogue.fullText.includes('Act I'));
  const guestProgress=await page.evaluate(()=>{
    const g=getGuildGame(), id='guild-hunt-roadlings';
    const backup={player:{...g.player,story:{flags:{solo:true}},quests:{active:{},completed:{}}}};
    const save=g.onlineSession.guestSaveState.call({backup,game:g});
    return !!save.player.quests.active[id]&&save.player.story.flags.solo&&!backup.player.quests.active[id];
  });
  assert(guestProgress);
  await choose('Back to Guild Services','guild-view-home');
  await page.evaluate(()=>{getGuildGame().player.gold=2000;});
  await choose('Browse the Guild Shop','guildShop');
  const shop=page.locator('#marketShopOverlay.active');
  await shop.getByRole('heading',{name:'Guild Shop'}).waitFor();
  assert.equal(await shop.locator('[data-market-offer]').count(),5);
  const firstOffer=await shop.locator('[data-market-offer]').first().getAttribute('data-market-offer');
  const firstRow=shop.locator('[data-market-offer]').first();
  if(mobile){
    await firstRow.tap();
    await shop.locator('[data-market-buy]:enabled').tap();
  }else await firstRow.press('Enter');
  await page.waitForFunction(id=>getGuildGame().marketShop.guildSnapshot.sold.includes(id),firstOffer);
  assert.match(await firstRow.innerText(),/Sold out/i);
  await page.evaluate(async()=>{
    const {WORLD_DAY_SECONDS}=await import('/src/worldExploration.js');
    getGuildGame().player.worldMemory.elapsed=WORLD_DAY_SECONDS;
  });
  await page.waitForFunction(id=>document.querySelector('[data-market-offer]')?.dataset.marketOffer!==id,firstOffer);
  assert.match(await shop.innerText(),/Restocks at dawn/i);
  const remotePurchase=await page.evaluate(async()=>{
    const g=getGuildGame(),vendor=g.world.objects.find(o=>o.guildContractVendor);
    const {createPlayer}=await import('/src/player.js');
    const {joinGuild}=await import('/src/adventurersGuildContracts.js');
    const {guildShopOffers,guildShopSnapshot}=await import('/src/guildShop.js');
    const remote=createPlayer('Remote buyer');
    joinGuild(remote);
    Object.assign(remote,{x:vendor.x,y:vendor.y+24,gold:1000,networkRemote:true,networkMenuBusy:true});
    const packets=[],record={actor:remote,ready:true,guildShopNpcId:vendor.id,wire:{send:packet=>packets.push(packet)}};
    const snapshot=guildShopSnapshot(g.player),offer=guildShopOffers(snapshot)[0];
    const packet={type:'guildShopBuy',itemId:offer.id,day:snapshot.day};
    await g.onlineSession.hostMessage(record,packet);
    await g.onlineSession.hostMessage(record,packet);
    return packets.length===2&&packets[0].economy?.gold===1000-offer.price&&packets[0].tradeRevision===1&&packets[1].economy===null;
  });
  assert(remotePurchase);
  assert.deepEqual(errors,[]);
  await page.close();
}

(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port;
  try{
    const edge=await chromium.launch({channel:'msedge',headless:true});
    try{await check(edge,url);console.log('PASS Edge desktop Guild menus, keyboard purchase and day rollover.');}
    finally{await edge.close();}
    const mobile=await webkit.launch({headless:true});
    try{await check(mobile,url,true);console.log('PASS mobile WebKit Guild menus, touch purchase and day rollover.');}
    finally{await mobile.close();}
  }finally{server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
