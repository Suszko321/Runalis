const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  for(const [name,width,height] of [['landscape',844,390],['portrait',390,844]]){
   const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:8768/art-lab.html');
   for(const css of ['style.css','lexicon.css','mobile-text.css'])await page.addStyleTag({url:'http://127.0.0.1:8768/'+css});
   await page.evaluate(async()=>{
    document.body.classList.add('mobile-input');
    const {renderMobileDialogue}=await import('/src/mobileText.js');
    const {createDialogueState,openDialogue,updateDialogue,updateDialogueInput,closeDialogue}=await import('/src/dialogueSystem.js');
    const {createPlayer}=await import('/src/player.js');
    const {createCapitalHubWorld}=await import('/src/hubSystem.js');
    const player=createPlayer('Mobile test'),world=createCapitalHubWorld(),dialogue=createDialogueState();
    player.dialogueSettings={instantText:true};
    const game={player,world,dialogue,mobileControls:true,
     routeDialogueInput:(...args)=>updateDialogueInput(...args),
     closeConversation:()=>closeDialogue(dialogue,{immediate:true})};
    openDialogue(dialogue,world.objects.find(o=>o.npcId==='orenFenwick'),player,world);
    for(let i=0;i<180;i++)updateDialogue(dialogue,1/30);
    window.testDialogue=dialogue;
    window.paintDialogue=()=>renderMobileDialogue(game);
    renderMobileDialogue(game);
    window.paintTimer=setInterval(window.paintDialogue,50);
   });
   await page.locator('[data-mobile-dialogue-choice]').first().waitFor();
   assert.equal(await page.locator('[data-mobile-dialogue-history]').count(),0);
   assert.equal(await page.locator('.mobile-dialogue-text').evaluate(el=>getComputedStyle(el).fontSize),'20px');
   assert.equal(await page.locator('[data-mobile-dialogue-choice]').first().evaluate(el=>getComputedStyle(el).fontSize),'18px');
   assert(await page.locator('.mobile-dialogue-portrait').evaluate(el=>el.getBoundingClientRect().width>=76));
   assert(await page.locator('[data-mobile-dialogue-choice]').first().evaluate(el=>el.getBoundingClientRect().height>=44));
   await page.screenshot({path:'tmp/mobile-dialogue-'+name+'.png'});
   await page.locator('[data-mobile-dialogue-choice]').first().tap();
   await page.waitForFunction(()=>testDialogue.phase!=='AWAITING_CHOICE');
   await page.evaluate(()=>{
    testDialogue.phase='AWAITING_CHOICE';testDialogue.transitionLock=0;
    testDialogue.options=Array.from({length:24},(_,i)=>({label:'Discuss the caravan and passengers '+i,disabled:i===0}));
    paintDialogue();
   });
   await page.locator('[data-mobile-dialogue-choice="23"]').scrollIntoViewIfNeeded();
   assert(await page.locator('[data-mobile-dialogue-choice="23"]').isVisible());
   assert(await page.locator('[data-mobile-dialogue-choice="0"]').isDisabled());
   assert(await page.locator('#mobileDialogue').evaluate(el=>el.scrollWidth<=innerWidth));
   await page.locator('#mobileDialogue header button').tap();
   await page.locator('#mobileDialogue').waitFor({state:'detached'});
   assert.deepEqual(errors,[]);
   console.log('PASS '+name+' fonts, larger portrait, no History, real choices, long scroll and Leave');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
