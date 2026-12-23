const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const launch=require('./browser-game-smoke.cjs');
const origin=process.env.RUNALIS_URL||'http://127.0.0.1:8768';

(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try {
    for(const mobile of [false,true]){
      const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:800},
        isMobile:mobile,hasTouch:mobile});
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.route('**/src/main.js*',route=>route.fulfill({contentType:'text/javascript',
        body:fs.readFileSync('src/main.js','utf8')+'\nwindow.guardGame=()=>currentGame;'}));
      await launch(page,origin);
      await page.waitForFunction(()=>guardGame()?.started&&!document.querySelector('#loadingScreen.active'));
      const guard=active=>page.waitForFunction(active=>!!guardGame().player.actionState?.blocking===active,active);
      assert.deepEqual(await page.evaluate(()=>guardGame().player.loadout.abilitySlots),Array(5).fill(null));

      if(mobile){
        const button=page.getByRole('button',{name:'Block. Hold to guard.'});
        await button.waitFor();
        const {x,y,width,height}=await button.boundingBox();
        assert(width>=44&&height>=44);
        const client=await page.context().newCDPSession(page);
        await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width/2,y:y+height/2}]});
        await guard(true);
        await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await guard(false);
      }else{
        await page.keyboard.down('g');
        await guard(true);
        await page.keyboard.up('g');
        await guard(false);
        const canvas=await page.locator('#game').boundingBox();
        await page.mouse.move(canvas.x+canvas.width/2,canvas.y+canvas.height/2);
        await page.mouse.down({button:'right'});
        await guard(true);
        await page.mouse.up({button:'right'});
        await guard(false);

        await page.keyboard.press('Escape');
        await page.locator('#pauseSettingsBtn').click();
        const key=page.locator('[data-bind="guard"] kbd');
        assert.equal(await key.innerText(),'G');
        await key.click();
        await page.keyboard.press('v');
        assert.equal(await key.innerText(),'V');
        await page.keyboard.press('Escape');
        await page.waitForFunction(()=>!guardGame().paused);
        await page.keyboard.down('v');
        await guard(true);
        await page.keyboard.up('v');
        await guard(false);
        await page.reload();
        await page.locator('[data-load="playerSmoke"]').click();
        await page.waitForFunction(()=>guardGame()?.started&&!document.querySelector('#loadingScreen.active'));
        assert.equal(await page.evaluate(async()=>(await import('/src/abilityBindings.js')).getGuardBinding(guardGame().player,'guardKey')[0]),'v');
        await page.keyboard.down('v');
        await guard(true);
        await page.keyboard.up('v');
        await guard(false);
      }
      assert.deepEqual(errors,[]);
      console.log(mobile?'PASS mobile touch Block press and release':'PASS desktop keyboard/mouse guard, rebind menu and save/reload');
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
