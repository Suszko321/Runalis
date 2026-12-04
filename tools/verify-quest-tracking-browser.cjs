const assert = require('node:assert/strict');
const {readFile} = require('node:fs/promises');
const {resolve,extname,sep} = require('node:path');
const {chromium} = require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const launch = require('./browser-game-smoke.cjs');
const root = process.cwd(), origin = 'http://quest-tracking.test';
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
  const browser = await chromium.launch({channel:'msedge',headless:true});
  try {
    for (const mobile of [false,true]) {
      const context = await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1280,height:800},hasTouch:mobile,isMobile:mobile});
      const page = await context.newPage(), errors = [];
      page.setDefaultTimeout(15000);
      await page.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}));
      page.on('pageerror',error=>errors.push(error.message));
      await page.route(origin+'/**',async route=>{
        const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
        const file = resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
        if (!file.startsWith(root+sep)) return route.fulfill({status:403});
        let body;
        try { body = await readFile(file); } catch { return route.fulfill({status:404}); }
        if(pathname==='/src/main.js') body=Buffer.concat([body,Buffer.from('\nwindow.trackingGame=()=>currentGame;')]);
        return route.fulfill({contentType:mime[extname(file)]||'application/octet-stream',body});
      });
      await launch(page,origin);
      await page.evaluate(async()=>{
        const g=trackingGame(),{startQuest,closeDialogue}=await import('/src/dialogueSystem.js');
        closeDialogue(g.dialogue,{immediate:true});
        startQuest(g.player,'mercy_in_orrakai');startQuest(g.player,'groveLastLullaby');
        g.renderOwnedUI();
      });
      const open = ()=>page.evaluate(async()=>{const {openGameMenuTab}=await import('/src/ui.js');openGameMenuTab(trackingGame(),'quests');});
      const close = ()=>page.evaluate(async()=>{const {closeGameMenu}=await import('/src/ui.js');closeGameMenu(trackingGame());trackingGame().renderOwnedUI();});
      const activate = async locator=>mobile?locator.tap():locator.click();
      await page.locator('#trackedQuestHud').waitFor();
      await open();
      await activate(page.locator('[data-select-quest-id="active:mercy_in_orrakai"]'));
      const toggle = page.locator('[data-toggle-quest-tracking]');
      assert.equal(await toggle.innerText(),'Untrack Quest');
      if(mobile) await activate(toggle);
      else { await toggle.focus(); await page.keyboard.press('Enter'); }
      assert.equal(await toggle.innerText(),'Track Quest');
      await close();
      await page.locator('#trackedQuestHud').waitFor({state:'detached'});
      await page.reload();await page.locator('[data-load="playerSmoke"]').click();
      await page.waitForFunction(()=>trackingGame()?.started);
      assert.equal(await page.evaluate(()=>trackingGame().player.questState.hudTrackingDisabled),true);
      await page.locator('#trackedQuestHud').waitFor({state:'detached'});
      await open();
      await activate(page.locator('[data-select-quest-id="active:groveLastLullaby"]'));
      assert.equal(await toggle.innerText(),'Track Quest','browsing does not track');
      await activate(toggle);
      assert.equal(await toggle.innerText(),'Untrack Quest');
      await close();
      await page.locator('#trackedQuestHud').waitFor();
      assert.equal(await page.evaluate(()=>trackingGame().player.questState.activeQuestId),'groveLastLullaby');
      await open();
      await activate(page.locator('[data-select-quest-id="active:mercy_in_orrakai"]'));
      if(mobile) await activate(toggle);
      else {
        await toggle.scrollIntoViewIfNeeded();
        await toggle.focus();
        await page.evaluate(async()=>{const {handleGameUiControllerInput}=await import('/src/ui.js');if(!handleGameUiControllerInput(trackingGame(),{connected:true,confirmPressed:true}))throw Error('Controller did not handle quest tracking');});
      }
      assert.equal(await page.evaluate(()=>trackingGame().player.questState.activeQuestId),'mercy_in_orrakai');
      await activate(page.locator('[data-select-quest-id="active:groveLastLullaby"]'));
      assert.equal(await toggle.innerText(),'Track Quest','old selection is no longer tracked');
      await close();
      assert.equal(await page.locator('#trackedQuestHud').count(),1);
      assert.deepEqual(errors,[]);
      console.log(`PASS ${mobile?'touch':'desktop'} quest selection, track/untrack HUD, exclusive switching and saved untracked reload`);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
