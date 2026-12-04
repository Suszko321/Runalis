const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium,webkit,devices}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const base=process.env.RUNALIS_PACKAGED_URL||'http://127.0.0.1:8768/_site/';
(async()=>{
 for(const [engine,options]of [[chromium,{channel:'msedge',headless:true}],[webkit,{headless:true}]]){
  const browser=await engine.launch(options);
  try{
   const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:844,height:390},deviceScaleFactor:1}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{throw Error('Emulated fullscreen unavailable');};});
   if(engine===webkit)await page.addInitScript(()=>Object.defineProperty(navigator,'maxTouchPoints',{value:5}));
   await page.goto(base);await page.waitForFunction(()=>document.querySelector('#profileList')?.childElementCount>0);await page.waitForSelector('#createProfileBtn');
   if(await page.locator('[data-home-screen-continue]').isVisible())await page.locator('[data-home-screen-continue]').tap();
   await page.locator('#createProfileBtn').tap();await page.waitForSelector('#characterCreatorOverlay.active');
   async function tap(selector){const el=page.locator(selector);await el.scrollIntoViewIfNeeded();await el.tap();}
   await tap('[data-creator-back]');await page.waitForSelector('#mainMenu.active');
   await page.locator('#createProfileBtn').tap();await page.waitForSelector('#characterCreatorOverlay.active');
   for(const [width,height]of [[844,390],[740,360],[390,844]]){
    await page.setViewportSize({width,height});
    if(await page.locator('[data-mobile-portrait]').isVisible())await page.locator('[data-mobile-portrait]').tap();
    const bad=await page.locator('#characterCreatorOverlay .creator-unified button').evaluateAll(els=>els.filter(el=>{const r=el.getBoundingClientRect();return r.width<43.9||r.height<43.9;}).map(el=>({label:el.getAttribute('aria-label')||el.textContent,w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height})));
    assert.deepEqual(bad,[],`${engine.name()} ${width}: undersized targets`);
    const overlap=await page.locator('.creator-control').evaluateAll(rows=>rows.some(row=>{const b=[...row.querySelectorAll('button')].map(el=>el.getBoundingClientRect());return b[0].right>b[1].left;}));assert(!overlap);
    const initial=await page.locator('#characterCreatorOverlay').evaluate(o=>o.__creatorWorkingState.classId);
    await tap('[data-creator-next="class"]');
    const current=await page.locator('#characterCreatorOverlay').evaluate(o=>({id:o.__creatorWorkingState.classId,name:o.querySelector('[data-creator-field="class"] strong').textContent,details:o.querySelector('[data-creator-class-detail]').textContent,preview:o.querySelector('[data-creator-preview]').getAttribute('aria-label')}));
    assert.notEqual(current.id,initial);assert(current.details.includes(current.name));assert(current.preview.includes(current.name));
    await tap('[data-creator-prev="class"]');assert.equal(await page.locator('#characterCreatorOverlay').evaluate(o=>o.__creatorWorkingState.classId),initial);
    await tap('[data-creator-next="bodyType"]');
    for(let i=0;i<3;i++){
     await tap('[data-creator-next="hairStyle"]');
     assert(await page.locator('#characterCreatorOverlay').evaluate(o=>{const a=o.__creatorWorkingAppearance;return(a.bodyType==='female'?['tied','long']:['short','shaved']).includes(a.hairStyle);}));
    }
    assert.equal(await page.locator('[data-creator-field="faceStyle"],[data-creator-field="facialHair"],[data-creator-field="accentColor"]').count(),0);
    await tap('[data-creator-randomize]');
    await page.locator('[data-creator-name]').scrollIntoViewIfNeeded();await page.locator('[data-creator-name]').tap();await page.locator('[data-creator-name]').fill(`Touch ${width}`);
    await page.locator('#characterCreatorOverlay').evaluate(o=>{window.creatorReviewGame=o.__runalisGame;window.creatorSelectedClass=o.__creatorWorkingState.classId;});
    if(width===740)await page.setViewportSize({width:740,height:200});
    await page.locator('[data-creator-start]').scrollIntoViewIfNeeded();
    fs.mkdirSync('tmp/creator-packaged',{recursive:true});await page.screenshot({path:`tmp/creator-packaged/${engine.name()}-${width}.png`});
    await tap('[data-creator-start]');await page.waitForSelector('#characterCreatorOverlay.active',{state:'hidden'});
    // Back to the saved character's appearance form through its captured game.
    assert(await page.evaluate(name=>window.creatorReviewGame.player.name===name,`Touch ${width}`));
    assert(await page.evaluate(()=>creatorReviewGame.player.classId===creatorSelectedClass&&!!creatorReviewGame.caravanCinema));
    console.log(`PASS ${engine.name()} ${width}x${height}: 44px targets, taps, class/preview sync, restrictions, Random Look, name and Start Game`);
    if(width!==390){
     await page.goto(base);await page.waitForFunction(()=>document.querySelector('#profileList')?.childElementCount>0);await page.waitForSelector('#createProfileBtn');await page.locator('#createProfileBtn').tap();await page.waitForSelector('#characterCreatorOverlay.active');
    }
   }
   const legacy=JSON.parse(fs.readFileSync('tmp/retired-tower-fixture.json','utf8'));
   const retired=await page.evaluate(state=>{const g=creatorReviewGame;g.caravanCinema=null;g.dialogue.active=false;g.applySave(state);return{mode:g.world.mode,gold:g.player.gold,items:g.player.inventory.filter(e=>e.id==='towerFragment'),party:g.player.coop?.players.length,obsolete:!!(g.player.tower||g.player.infiniteDungeons),message:g.logLines.some(line=>line.includes('Towers are retired'))};},legacy);
   assert.equal(retired.mode,'capital');assert.equal(retired.gold,1234);assert(retired.items.some(e=>e.qty===7));assert.equal(retired.party,1);assert(!retired.obsolete);assert(retired.message);
   console.log(`PASS ${engine.name()} packaged legacy tower party relocation`);
   assert.deepEqual(errors,[]);
  }finally{await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
