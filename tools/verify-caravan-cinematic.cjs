const {chooseCreatorClass}=require('./creator-browser-controls.cjs');
const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
const {resolve,extname,sep}=require('node:path');
const {chromium,webkit,devices}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const base='http://runalis.test/',root=process.cwd();
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};

async function openPage(page){
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}));
  await page.route(base+'**',async route=>{
    const path=new URL(route.request().url()).pathname;
    const file=resolve(root,'.'+(path==='/'?'/index.html':decodeURIComponent(path)));
    if(!file.startsWith(root+sep))return route.fulfill({status:403});
    let body;
    try{body=await readFile(file);}catch{return route.fulfill({status:404});}
    if(path==='/src/main.js')body=Buffer.concat([body,Buffer.from('\nwindow.caravanGame=()=>currentGame;')]);
    return route.fulfill({contentType:mime[extname(file)]||'application/octet-stream',body});
  });
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.locator('#mainMenu:not([inert])').waitFor();
  return errors;
}

async function scene(page,id){
  const panel=page.locator(`#caravanCinematic[data-scene="${id}"]`);
  await panel.waitFor();
  await page.waitForFunction(id=>{
    const state=caravanGame().caravanCinema;
    return state?.scene===id&&['reading','waiting'].includes(state.phase)&&state.art.image.naturalWidth===1280;
  },id);
  assert((await panel.locator('img').getAttribute('src')).endsWith(`/${id}.jpg`));
  return panel;
}

async function reloadProfile(page,id){
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator(`[data-load="${id}"]`).click();
}

async function verifySubtitles(scene){
  const layout=await scene.locator('.caravan-cinematic-panel').evaluate(caption=>{
    const prompt=caption.querySelector('[data-caravan-continue]');
    const box=caption.getBoundingClientRect();
    const promptBox=prompt.getBoundingClientRect();
    const text=[caption.querySelector('h2'),caption.querySelector('.caravan-cinematic-story .revealed'),prompt];
    return {
      centered:[box,promptBox].every(rect=>Math.abs(rect.x+rect.width/2-innerWidth/2)<=1),
      compact:box.top>=innerHeight*.6&&box.bottom>=innerHeight-24,
      text:text.map(element=>{
        const style=getComputedStyle(element);
        return [style.color,style.fontWeight,style.webkitTextStrokeColor,style.webkitTextStrokeWidth];
      }),
      transparent:[caption,prompt].every(element=>{
        const style=getComputedStyle(element);
        return style.backgroundColor==='rgba(0, 0, 0, 0)'&&style.backgroundImage==='none'&&
          style.boxShadow==='none'&&style.borderTopWidth==='0px';
      })
    };
  });
  const whiteWithOutline=['rgb(255, 255, 255)','700','rgb(0, 0, 0)','1px'];
  assert.deepEqual(layout,{centered:true,compact:true,text:Array(3).fill(whiteWithOutline),transparent:true});
}

async function desktop(browser){
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=await openPage(page);
  await page.locator('#newGameBtn').click();
  await chooseCreatorClass(page, 'gravecaller');
  await page.locator('[data-creator-name]').fill('Aster of Echoryn');
  await page.locator('[data-creator-start]').click();

  const journey=await scene(page,'journey');
  assert.equal(await journey.locator('h2').textContent(),'The Journey');
  assert.match(await journey.locator('#caravanCinematicTranscript').textContent(),/merchant through the Echoryn Forests.+Zarynth/);
  const prompt=journey.locator('[data-caravan-continue]');
  assert(!(await prompt.isVisible()));
  await page.waitForFunction(()=>document.querySelector('#caravanCinematic .revealed'));
  assert(!(await prompt.isVisible()),'The prompt waits for the story to finish');
  const openingState=()=>page.evaluate(()=>{
    const {player,world,input,mouseAimPosition}=caravanGame();
    return {x:player.x,y:player.y,hp:player.hp,time:world.opening.elapsed,attack:input.attackHeld,mouseAimPosition,inert:document.querySelector('#app').inert};
  });
  const before=await openingState();
  await page.keyboard.down('w');
  await page.keyboard.press('Space');
  await page.keyboard.press('Escape');
  await page.mouse.move(800,700);
  await page.waitForTimeout(300);
  await page.keyboard.up('w');
  assert.deepEqual(await openingState(),before);
  assert(before.inert);

  await page.keyboard.press('e');
  await prompt.waitFor();
  await verifySubtitles(journey);
  await page.keyboard.down('e');
  const ambush=await scene(page,'ambush');
  await page.keyboard.up('e');
  assert.equal(await ambush.locator('h2').textContent(),'The Ambush');
  assert.match(await ambush.locator('#caravanCinematicTranscript').textContent(),/cultists descend/);
  assert.equal(await ambush.locator('[data-caravan-continue]').isVisible(),false,'Holding Interact must not consume the next panel');
  const id=await page.evaluate(()=>caravanGame().profileId);
  await reloadProfile(page,id);
  await scene(page,'ambush');
  await page.keyboard.press('e');
  await page.locator('[data-caravan-continue]').waitFor();

  await page.evaluate(()=>{
    const buttons=Array.from({length:17},()=>({pressed:false,value:0}));
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[{id:'Cinematic test pad',index:0,connected:true,axes:[0,0,0,0],buttons}]});
    window.pressCaravanPad=pressed=>{buttons[0]={pressed,value:Number(pressed)};};
  });
  await page.waitForFunction(()=>caravanGame().getPrimaryControllerInput()?.connected);
  await page.evaluate(()=>pressCaravanPad(true));
  await page.waitForFunction(()=>caravanGame().caravanCinema?.phase==='leaving');
  await page.evaluate(()=>pressCaravanPad(false));
  await page.locator('#caravanCinematic').waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>caravanGame().world.mode),'act1Opening');
  const identity=await page.evaluate(()=>{
    delete navigator.getGamepads;
    const {player,world}=caravanGame();
    const raider=world.enemies.find(enemy=>enemy.caravanStage==='weapon');
    player.hp=1;
    Object.assign(player,{x:raider.x-30,y:raider.y});
    return {name:player.name,classId:player.classId,appearance:player.appearance,gold:player.gold};
  });
  assert.equal(identity.name,'Aster of Echoryn');
  assert.equal(identity.classId,'gravecaller');
  const defeat=await scene(page,'defeat');
  assert.match(await defeat.locator('#caravanCinematicTranscript').textContent(),/^Overwhelmed by your attackers, you collapse to the forest floor\. The sounds of battle grow distant as your vision fades into darkness\./);
  assert.equal(await page.evaluate(()=>!!caravanGame().deathScreen?.active),false);
  await reloadProfile(page,id);
  await scene(page,'defeat');
  const victoryPrompt=page.locator('[data-caravan-continue]');
  await victoryPrompt.waitFor();
  await page.keyboard.press('e');
  await page.locator('#caravanCinematic').waitFor({state:'detached'});
  const recovered=await page.evaluate(()=>{
    const {player,world,deathScreen}=caravanGame();
    return {name:player.name,classId:player.classId,appearance:player.appearance,gold:player.gold,
      mode:world.mode,quest:!!player.quests.active.mercy_in_orrakai,death:!!deathScreen?.active,
      inert:document.querySelector('#app').inert};
  });
  assert.deepEqual(recovered,{...identity,mode:'maraHouse',quest:true,death:false,inert:false});
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS keyboard and controller, real caravan defeat, scene bookmarks across reload, and story recovery with the chosen character');
}

async function touch(browser){
  const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:844,height:390},reducedMotion:'reduce'});
  // Playwright's Windows WebKit can emulate a coarse pointer but still report
  // zero touch points. Mirror the touch points of the emulated device.
  await page.addInitScript(()=>Object.defineProperty(navigator,'maxTouchPoints',{value:5}));
  const errors=await openPage(page);
  await page.locator('#createProfileBtn').tap();
  await chooseCreatorClass(page, 'oathkeeper', 'tap');
  await page.locator('[data-creator-name]').fill('Aster');
  await page.locator('[data-creator-start]').tap();
  for(const id of ['journey','ambush']){
    const panel=await scene(page,id);
    assert(!(await page.locator('#mobileStick').isVisible()));
    const button=panel.locator('[data-caravan-continue]');
    assert((await button.boundingBox()).height>=44);
    await verifySubtitles(panel);
    await button.tap();
  }
  await page.locator('#caravanCinematic').waitFor({state:'detached'});
  await page.locator('#mobileStick').waitFor();
  const tutorial=page.locator('#trackedQuestHud.caravan-objective');
  await tutorial.waitFor();
  const placement=await tutorial.evaluate(banner=>{
    const stats=banner.previousElementSibling?.getBoundingClientRect();
    const box=banner.getBoundingClientRect();
    const attack=document.querySelector('.mobile-attack').getBoundingClientRect();
    return !!stats&&Math.abs(box.left-stats.left)<=1&&box.top>=stats.bottom&&box.top-stats.bottom<=12&&box.right<attack.left;
  });
  assert(placement,'Opening instructions must sit directly below the stats and clear the attack controls');
  await page.evaluate(()=>{
    const {player,world}=caravanGame();
    const raider=world.enemies.find(enemy=>enemy.caravanStage==='weapon');
    Object.assign(player,{hp:1,x:raider.x-30,y:raider.y});
  });
  const defeat=await scene(page,'defeat');
  const prompt=defeat.locator('[data-caravan-continue]');
  await prompt.waitFor();
  await verifySubtitles(defeat);
  await prompt.tap();
  await page.locator('#caravanCinematic').waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>caravanGame().world.mode),'maraHouse');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS WebKit touch controls for all three scenes, reduced motion, and movement restored at the encounter');
}

(async()=>{
  const desktopBrowser=await chromium.launch({channel:'msedge',headless:true});
  try{await desktop(desktopBrowser);}finally{await desktopBrowser.close();}
  const touchBrowser=await webkit.launch({headless:true});
  try{await touch(touchBrowser);}finally{await touchBrowser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
