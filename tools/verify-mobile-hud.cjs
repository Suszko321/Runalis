// Production markup/styles + native touch contracts, isolated from campaign AI.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium,webkit,devices}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const root=process.cwd(),origin='http://mobile-hud.test';
(async()=>{
 const index=await fs.readFile('index.html','utf8');
 const styles=[...index.matchAll(/<link[^>]+rel="stylesheet"[^>]*>/g)].map(m=>m[0]).join('');
 for(const [engine,options] of [[chromium,{channel:'msedge',headless:true}],[webkit,{headless:true}]]){
  const browser=await engine.launch(options);
  try{
   const context=await browser.newContext({...devices['iPhone 13'],deviceScaleFactor:1,viewport:{width:844,height:390}});
   // Playwright's Windows WebKit reports zero despite coarse/touch emulation.
   if(engine===webkit)await context.addInitScript(()=>Object.defineProperty(navigator,'maxTouchPoints',{value:5}));
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route(origin+'/**',async route=>{
    const name=decodeURIComponent(new URL(route.request().url()).pathname);
    if(name==='/')return route.fulfill({contentType:'text/html',body:`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">${styles}<body class="mobile-input"><canvas id="game" width="1280" height="720"></canvas><div id="unitFramesHud"></div><div id="combatSkillHud"></div><div id="runalisMinimapHud"><div class="runalis-minimap-frame"><div class="runalis-minimap-title"><b>Orrakai</b><span>Map</span></div><canvas id="runalisMinimapCanvas" width="96" height="96"></canvas></div></div>`});
    const file=path.resolve(root,'.'+name);
    if(!file.startsWith(root+path.sep))return route.fulfill({status:403});
    try{
     let body=await fs.readFile(file);
     if(name==='/src/ui.js')body=body.toString()+'\nexport {playerUnitFrame,summonUnitFrame,hudSlot};';
     const type={'.css':'text/css','.js':'text/javascript','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2'}[path.extname(file)]||'application/octet-stream';
     await route.fulfill({contentType:type,body});
    }catch{await route.fulfill({status:404});}
   });
   await page.goto(origin);
   await page.evaluate(async()=>{
    const {createMobileControls}=await import('/src/mobileControls.js');
    const {injectRunalisUiStyles}=await import('/src/uiStyles.js');injectRunalisUiStyles();
    const {createPlayer,chooseClass}=await import('/src/player.js');
    const {playerUnitFrame,summonUnitFrame,hudSlot}=await import('/src/ui.js');
    const {getAbilityById}=await import('/src/data.js');
    document.body.insertAdjacentHTML('beforeend','<div id="trackedQuestHud"><b>The road to Orrakai</b><div class="tracked-quest-objectives">Speak to the guild steward about a new contract.</div></div>');
    const player=createPlayer('Waver, Keeper of the Tide');chooseClass(player,'waverider');
    const game={player,canvas:document.querySelector('#game'),camera:{x:0,y:0},primaryControllerActive:false,isActorInterfaceBusy:()=>false};
    window.ids=['hydromancerWaterTorrent','hydromancerBubbleWard','hydromancerMendingCurrent','hydromancerTidalCut','waveriderSummonReefGolem'];
    // The rendered slots are the same function the real combat HUD uses.
    window.paint=(slots=window.ids)=>{
     player.loadout.abilitySlots=slots;
     document.querySelector('#unitFramesHud').innerHTML=playerUnitFrame(player)+`<div class="party-frame-list">${Array.from({length:8},(_,i)=>summonUnitFrame({kind:'reefGolem',reefFragment:true,hp:108,maxHp:108,displayName:'Reef Golem Fragment '+(i+1)},player)).join('')}</div>`;
     document.querySelector('#combatSkillHud').innerHTML=slots.filter(Boolean).map((id,i)=>hudSlot({key:i+1,name:getAbilityById(id)?.name||id,abilityId:id,iconPlayer:player,ready:true,cooldownPercent:i===0?65:0,cooldownText:'4.2',chargeText:'1/2',rechargePercent:30,resourceFailed:i===1,channelActive:i===2})).join('');
     controls.update(window.uiClock=(window.uiClock||0)+1);
    };
    const actions={unlock(){},cancelCharge(){window.cancelled=(window.cancelled||0)+1;},abilityName:id=>getAbilityById(id)?.name,menu(){window.menuClicked=true;},pause(){window.pauseClicked=true;}};
    window.controls=createMobileControls(game,actions);window.game=game;window.paint();
   });
   let cases=0;
   for(const [width,height,safe,safeTop=0,safeBottom=0]of [[480,320,0],[480,320,44],[568,320,0],[568,320,44],[640,360,0],[844,390,0],[844,390,44],[932,430,44],[1024,768,0],[320,568,0],[390,844,0],[430,932,0],[320,568,0,47,34],[390,844,0,47,34]]){
    await page.setViewportSize({width,height});
    await page.evaluate(([s,t,b])=>{document.body.style.setProperty('--mobile-safe-left',s+'px');document.body.style.setProperty('--mobile-safe-right',s+'px');document.body.style.setProperty('--mobile-safe-bottom',(s?21:b)+'px');document.body.style.setProperty('--mobile-safe-top',(s?6:t)+'px');},[safe,safeTop,safeBottom]);
    await page.evaluate(()=>paint());
    const fixedSlots=await page.locator('.mobile-skill').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return{name:el.dataset.hold,x:r.x,y:r.y};}));
    for(let count=0;count<=5;count++){
     await page.evaluate(n=>{window.paint(Array.from({length:5},(_,i)=>i<n?window.ids[i]:null));},count);
     const bounds=await page.evaluate(()=>[...document.querySelectorAll('#mobileStick,#mobileControls button,#unitFramesHud,#runalisMinimapHud,#trackedQuestHud')].filter(el=>el.getClientRects().length).map(el=>{const r=el.getBoundingClientRect();return{name:el.dataset.hold||el.dataset.action||el.id,x:r.x,y:r.y,w:r.width,h:r.height};}));
     assert.equal(bounds.filter(b=>b.name.startsWith('ability')).length,count,JSON.stringify({width,height,count,bounds,skills:await page.locator('.mobile-skill').evaluateAll(els=>els.map(el=>({hidden:el.hidden,id:el.dataset.hold,display:getComputedStyle(el).display,parent:getComputedStyle(el.parentElement).display}))),root:await page.locator('#mobileControls').getAttribute('class')}));
     for(const b of bounds.filter(b=>b.name.startsWith('ability'))){const fixed=fixedSlots.find(s=>s.name===b.name);assert.equal(b.x,fixed.x,`${b.name} moved horizontally as skills were learned`);assert.equal(b.y,fixed.y,`${b.name} moved vertically as skills were learned`);}
     const clipped=await page.evaluate(()=>{const frame=document.querySelector('.player-unit-frame'),r=frame.getBoundingClientRect();return [...frame.querySelectorAll('.unit-title-row,.unit-bar-row')].filter(el=>el.getBoundingClientRect().right>r.right+1).map(el=>({class:el.className,width:getComputedStyle(el).width,parentWidth:getComputedStyle(el.parentElement).width}));});
     assert.deepEqual(clipped,[],`${width}x${height}: player HUD content overflow`);
     const utilities=['sprint','dash','interact'].map(name=>bounds.find(b=>b.name===name));
     assert(utilities.every(b=>Math.abs(b.x-utilities[0].x)<1),'Utilities must share the right-edge column');
     assert(utilities[0].y+utilities[0].h<utilities[1].y&&utilities[1].y+utilities[1].h<utilities[2].y,'Sprint, Dodge, Interact order');
     for(const a of bounds){
      assert(a.x>=safe-.5&&a.x+a.w<=width-safe+.5&&a.y>=(safe?6:safeTop)-.5&&a.y+a.h<=height-(safe?21:safeBottom)+.5,`${engine.name()} ${width}x${height} ${count}: offscreen ${JSON.stringify(a)}`);
      if(a.name.startsWith('ability')||['attack','dash','sprint','interact'].includes(a.name))assert(a.w>=40&&a.h>=40,'Touch target too small');
      const circular=b=>!['menu','pause','unitFramesHud','runalisMinimapHud','trackedQuestHud'].includes(b.name);
      for(const b of bounds){if(a===b)continue;const overlaps=circular(a)&&circular(b)?Math.hypot(a.x+a.w/2-b.x-b.w/2,a.y+a.h/2-b.y-b.h/2)<(a.w+b.w)/2+2:Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>1&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>1;
       assert(!overlaps,`${engine.name()} ${width}x${height} skills ${count}: overlap ${a.name}/${b.name} ${JSON.stringify([a,b])}`);
      }
     }
     cases++;
    }
   }
   await page.setViewportSize({width:844,height:390});
   await page.evaluate(()=>{document.body.style.cssText='';paint();});
   const first=page.locator('[data-hold="ability0"]');
   assert(await page.locator('.summon-unit-frame').first().evaluate(el=>{const s=getComputedStyle(el);return s.backgroundImage==='none'&&s.backgroundColor==='rgba(0, 0, 0, 0)'&&s.borderTopWidth==='0px'&&s.boxShadow==='none'&&getComputedStyle(el.querySelector('.unit-portrait')).display==='none';}));
   assert.equal(await first.locator('.mobile-skill-icon').innerHTML(),await page.locator('#combatSkillHud .combat-hud-icon').first().innerHTML());
   assert.equal(await first.locator('small').innerText(),'4.2');
   assert.equal(await first.locator('.mobile-skill-shade').evaluate(el=>el.style.height),'65%');
   assert.equal(await first.locator('.mobile-skill-charges').innerText(),'1/2');
   assert.equal(await first.evaluate(el=>getComputedStyle(el).borderRadius),'50%');
   assert.equal(await page.locator('[data-hold="attack"]').evaluate(el=>getComputedStyle(el).borderRadius),'50%');
   assert(await page.locator('[data-hold="ability1"]').evaluate(el=>el.classList.contains('resource-low')));
   assert(await page.locator('[data-hold="ability2"] .mobile-skill-channel').isVisible());
   await page.evaluate(()=>{document.querySelector('#combatSkillHud .combat-hud-slot').classList.add('locked');controls.update(++uiClock);});
   assert(await first.isDisabled());
   // Sparse slots keep their original input names, rather than shifting bindings.
   await page.evaluate(()=>paint([null,ids[1],null,ids[3],null]));
   assert.deepEqual(await page.locator('.mobile-skill:visible').evaluateAll(els=>els.map(el=>el.dataset.hold)),['ability1','ability3']);
   await page.evaluate(()=>paint());
   async function pointer(selector,type,id=1,dx=0){await page.locator(selector).evaluate((el,{type,id,dx})=>{const r=el.getBoundingClientRect();el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',clientX:r.x+r.width/2+dx,clientY:r.y+r.height/2}));},{type,id,dx});}
   await pointer('#mobileStick','pointerdown',1,40);
   await pointer('[data-hold="attack"]','pointerdown',2);
   assert(await page.evaluate(()=>controls.input.moveX>.9&&controls.input.attackPressed&&controls.input.attackHeld));
   await page.waitForTimeout(800);
   assert(await page.evaluate(()=>controls.input.attackHeld));
   await pointer('[data-hold="attack"]','pointerup',2);
   assert(await page.evaluate(()=>controls.input.attackReleased&&!controls.input.attackHeld&&controls.input.moveX>.9));
   await pointer('#mobileStick','pointerup');
   for(const name of ['ability0','sprint','dash','interact']){
    await page.evaluate(()=>controls.endFrame());await pointer(`[data-hold="${name}"]`,'pointerdown');
    assert(await page.evaluate(n=>controls.input[n+'Pressed']&&controls.input[n+'Held'],name));
    await pointer(`[data-hold="${name}"]`,'pointerup');assert(await page.evaluate(n=>controls.input[n+'Released']&&!controls.input[n+'Held'],name));
   }
   await pointer('[data-hold="attack"]','pointerdown');await pointer('[data-hold="attack"]','pointercancel');
   assert(await page.evaluate(()=>!controls.input.attackHeld&&!controls.input.attackReleased&&cancelled>0));
   await page.locator('[data-action="menu"]').tap();await page.locator('[data-action="pause"]').tap();assert(await page.evaluate(()=>menuClicked&&pauseClicked));
   await page.evaluate(()=>{game.paused=true;controls.update(1e9);});assert(!(await page.locator('#mobileStick').isVisible()));
   await page.evaluate(()=>{game.paused=false;game.primaryControllerActive=true;controls.update(1e9);});assert(!(await page.locator('#mobileControls').isVisible()));
   await page.evaluate(()=>{game.primaryControllerActive=false;controls.update(1e9);});
   await fs.mkdir('tmp/mobile-hud',{recursive:true});
   await page.screenshot({path:`tmp/mobile-hud/${engine.name()}-landscape.png`});
   await page.setViewportSize({width:320,height:568});await page.evaluate(()=>controls.update(1e9));await page.screenshot({path:`tmp/mobile-hud/${engine.name()}-portrait.png`});
   // Desktop never instantiates touch controls and retains original computed HUD geometry.
   const desktop=await browser.newPage({viewport:{width:1280,height:720}});
   await desktop.route(origin+'/**',async route=>{const name=new URL(route.request().url()).pathname;if(name==='/')return route.fulfill({contentType:'text/html',body:`<!doctype html>${styles}<div id="unitFramesHud"></div>`});const file=path.resolve(root,'.'+name);await route.fulfill({body:await fs.readFile(file),contentType:file.endsWith('.css')?'text/css':'text/javascript'});});
   await desktop.goto(origin);
   assert(await desktop.evaluate(async()=>{const {createMobileControls}=await import('/src/mobileControls.js');return createMobileControls({}, {})===null&&getComputedStyle(document.querySelector('#unitFramesHud')).width==='326px';}));
   assert.deepEqual(errors,[]);
   console.log(`${engine.name()}: ${cases} responsive/safe-area/skill-count layouts; icons/states, sparse bindings, hold/release/cancel, menu/pause, blocked/controller and desktop contracts passed`);
  }finally{await browser.close();}
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
