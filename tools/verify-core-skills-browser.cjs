const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const origin=process.env.RUNALIS_URL||'http://127.0.0.1:18785';

async function verify(browser,mobile){
  const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:720},
    isMobile:mobile,hasTouch:mobile});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/src/main.js*',route=>route.fulfill({contentType:'text/javascript',body:''}));
  await page.goto(origin);
  await page.evaluate(async mobile=>{
    const ui=await import('/src/ui.js');
    const {createPlayer,chooseClass,refreshClassUnlocks}=await import('/src/player.js');
    const {getAbilityRank}=await import('/src/abilityRanks.js');
    const {unlockActiveAbility}=await import('/src/abilityLoadoutSystem.js');
    const controller=await import('/src/inputController.js');
    const player=createPlayer('Core review');
    chooseClass(player,'thornbinder',undefined,{startingSubclass:'fae'});
    player.skillTree.bloodlineBonusPoints=15;
    unlockActiveAbility(player,'guard',{autoAssignEmpty:false});
    const game={player,world:{mode:'overworld',objects:[],enemies:[],width:640,height:480},
      camera:{x:0,y:0},logLines:[],log(line){this.logLines.push(line);},save(){},
      keys:{},input:{},canvas:document.querySelector('#game')};
    document.querySelector('#startupStatus')?.remove();
    document.querySelector('#mainMenu').classList.remove('active');
    document.querySelector('#app').classList.add('active');
    document.body.classList.toggle('mobile-input',mobile);
    ui.initUI(game);
    game.renderOwnedUI=()=>ui.renderUI(game.player,game.logLines,game);
    game.renderOwnedUI();
    ui.openGameMenuTab(game,'skills');
    const manager=controller.createControllerManager();
    manager.slots[0].connected=true;
    window.coreReview={player,game,createPlayer,chooseClass,refreshClassUnlocks,getAbilityRank,press(button){
      const slot=manager.slots[0];slot.prevButtons=[];slot.buttons=[];slot.buttons[button]=true;
      return ui.handleGameUiControllerInput(game,controller.getControllerInput(manager));
    }};
  },mobile);
  const core=page.locator('[data-core-skill="thornbinderThornLash"]');
  const detail=page.locator('[data-skill-tree-detail]');
  assert.equal(await page.locator('[data-core-skill][data-tree-row="0"]').count(),5);
  assert.match(await core.getAttribute('aria-label'),/Thorn Lash.*Fae.*Damage.*Q [/] RT.*Earned at Combat Level 2/);
  assert.equal(await core.locator('svg.technique-icon').count(),1);
  if(mobile) await core.tap();
  else {await core.focus();await core.press('Enter');}
  await detail.getByText('Earned at Combat Level 2',{exact:true}).waitFor();
  assert.equal(await detail.locator('[data-skill-tree-node]').count(),0);
  if(mobile)await detail.locator('[data-mobile-tree-close]').tap();
  await page.evaluate(()=>{
    const {player,game,refreshClassUnlocks}=coreReview;
    player.skillState.combat.level=2;
    refreshClassUnlocks(player);
    game.renderOwnedUI();
  });
  assert.match(await core.getAttribute('aria-label'),/Rank 1 [/] 5/);
  if(mobile)await core.tap();
  else await core.click();
  const upgrade=detail.getByRole('button',{name:'Upgrade to Rank 2 · 1 point'});
  if(mobile)await upgrade.tap();
  else await upgrade.click();
  const rank=id=>page.evaluate(id=>coreReview.getAbilityRank(coreReview.player,id),id);
  assert.equal(await rank('thornbinderThornLash'),2);
  if(!mobile){
    await page.locator('[data-skills-subtab="abilities"]').click();
    await page.locator('[data-select-ability-id="guard"]').focus();
    await page.locator('[data-select-ability-id="guard"]').evaluate(element=>element.click());
    await page.evaluate(()=>coreReview.press(3));
    assert.equal(await rank('guard'),2);
    assert.match(await page.locator('[data-ability-detail-pane]').innerText(),/Rank 2 [/] 5.*Mastery 1/s);
  }
  await page.evaluate(()=>{
    const review=coreReview;
    const wave=review.createPlayer('Waverider pact review');
    review.chooseClass(wave,'waverider',undefined,{startingSubclass:'sunken'});
    review.player=review.game.player=wave;
    review.game.uiState.skillsSubtab='trees';
    review.game.uiState.selectedSkillTreeId='hydromancy';
    review.game.uiState.selectedSkillTreeNodeId=null;
    review.game.renderOwnedUI();
  });
  const reef=page.locator('[data-core-skill="waveriderSummonReefGolem"]');
  const nymph=page.locator('[data-core-skill="waveriderSummonSeaNymph"]');
  assert.match(await reef.getAttribute('aria-label'),/Summon Sunken Reef Golem.*Earned at Combat Level 6/);
  if(mobile)await reef.tap();
  else await reef.click();
  const chooseNymph=detail.getByRole('button',{name:'Choose Sea Nymph pact'});
  if(mobile)await chooseNymph.tap();
  else {
    await chooseNymph.waitFor();
    await page.evaluate(()=>coreReview.press(3));
  }
  assert.match(await nymph.getAttribute('aria-label'),/Summon Sunken Sea Nymph.*Earned at Combat Level 6/);
  await page.evaluate(()=>{
    const {player,game,refreshClassUnlocks}=coreReview;
    player.skillState.combat.level=6;
    refreshClassUnlocks(player);
    game.renderOwnedUI();
  });
  assert.match(await nymph.getAttribute('aria-label'),/Rank 1 [/] 5/);
  assert.equal(await page.evaluate(()=>coreReview.player.loadout.abilitySlots[1]),'waveriderSummonSeaNymph');
  assert.deepEqual(errors,[]);
  console.log(`PASS ${mobile?'landscape touch':'desktop keyboard, mouse and simulated controller'} Core tiers, ranks and Waverider pact selection`);
  await page.close();
}

(async()=>{
  const desktop=await chromium.launch({channel:'msedge',headless:true});
  try{await verify(desktop,false);}finally{await desktop.close();}
  const mobile=await webkit.launch();
  try{await verify(mobile,true);}finally{await mobile.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
