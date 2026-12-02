const {chooseCreatorClass}=require('./creator-browser-controls.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const launch=require('./browser-game-smoke.cjs');
const base=process.env.RUNALIS_URL||'http://127.0.0.1:8768';
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{throw Error('Emulated device');};});
  await page.route('**/src/main.js*',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('src/main.js','utf8')+'\nwindow.hudGame=()=>currentGame;'}));
  await launch(page,base);await page.waitForFunction(()=>hudGame()?.started&&document.querySelector('#mobileControls .mobile-skill:not([hidden])'));
  await page.waitForFunction(()=>!document.querySelector('#loadingScreen')?.classList.contains('active'));
  const client=await context.newCDPSession(page);
  const touch=(type,points)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  async function point(selector,id){const b=await page.locator(selector).boundingBox();assert(b,selector);return{x:b.x+b.width/2,y:b.y+b.height/2,id};}
  const attack=await point('[data-hold="attack"]',1);
  await touch('touchStart',[attack]);await page.waitForFunction(()=>hudGame().player.combatState?.heavyChargeActive);
  await touch('touchEnd',[]);await page.waitForFunction(()=>hudGame().player.combatState?.attackMove?.comboType==='light');
  await page.waitForFunction(()=>!hudGame().player.combatState.attacking);
  await touch('touchStart',[attack]);await page.waitForFunction(()=>hudGame().player.combatState.heavyChargeReady);
  await touch('touchEnd',[]);await page.waitForFunction(()=>hudGame().player.combatState.attackMove?.comboType==='heavy');
  console.log('Native circular Attack: tap performs light attack; hold charges and release performs heavy attack.');
  await page.waitForFunction(()=>!hudGame().player.combatState.attacking);
  const stick=await point('#mobileStick',2),moving={...stick,x:stick.x+40};
  await touch('touchStart',[stick]);await touch('touchMove',[moving]);
  await page.waitForFunction(()=>hudGame().input.moveX>.9);
  await touch('touchStart',[moving,attack]);await page.waitForFunction(()=>hudGame().input.attackHeld&&hudGame().input.moveX>.9);
  await touch('touchEnd',[attack]);await page.waitForFunction(()=>!hudGame().input.attackHeld&&hudGame().input.moveX>.9);
  await touch('touchEnd',[]);await page.waitForFunction(()=>hudGame().input.moveX===0);
  await page.waitForFunction(()=>!hudGame().player.combatState.attacking);
  const blockIndex=await page.evaluate(()=>hudGame().player.loadout.abilitySlots.indexOf('block'));
  assert(blockIndex>=0);const block=await point(`[data-hold="ability${blockIndex}"]`,3);
  await touch('touchStart',[block]);await page.waitForFunction(()=>hudGame().player.actionState?.blocking);
  await touch('touchCancel',[]);await page.waitForFunction(slot=>!hudGame().input[`ability${slot}Held`],blockIndex);
  console.log('Native joystick/attack multitouch and equipped skill hold/cancellation passed.');
  fs.mkdirSync('tmp/mobile-hud',{recursive:true});await page.screenshot({path:'tmp/mobile-hud/in-game-landscape.png'});
  await page.setViewportSize({width:390,height:844});await page.locator('[data-mobile-portrait]').tap();
  await page.waitForFunction(()=>!document.querySelector('#mobileRotate:not(.dismissed)'));
  await page.screenshot({path:'tmp/mobile-hud/in-game-portrait.png'});
  await page.setViewportSize({width:844,height:390});
  await page.locator('[data-action="pause"]').tap();await page.locator('#saveQuitBtn').tap();
  await page.locator('#createProfileBtn').tap();await chooseCreatorClass(page, 'oathkeeper', 'tap');
  // Reproduce the legacy smoke failure with and without the new stylesheet.
  const withHud=await page.locator('[data-creator-next]').first().evaluate(el=>el.getBoundingClientRect().height);
  await page.evaluate(()=>document.querySelector('link[href*="mobile-gameplay.css"]').disabled=true);
  const withoutHud=await page.locator('[data-creator-next]').first().evaluate(el=>el.getBoundingClientRect().height);
  assert.equal(withHud,withoutHud);
  console.log(`Creator regression comparison: next button ${withHud}px with HUD CSS, ${withoutHud}px without it (legacy smoke requires 44px).`);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
