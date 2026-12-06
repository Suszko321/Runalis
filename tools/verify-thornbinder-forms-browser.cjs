const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,webkit,devices}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const origin=process.env.RUNALIS_URL||'http://127.0.0.1:8768';
const capture=process.env.RUNALIS_THORN_PREVIEW;

async function screenshot(page,name,selector){
  if(!capture)return;
  fs.mkdirSync(capture,{recursive:true});
  const options={path:path.join(capture,name+'.png')};
  if(selector)await page.locator(selector).screenshot(options);
  else await page.screenshot(options);
}

async function desktop(browser){
  const page=await browser.newPage({viewport:{width:1250,height:900}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
    window.thornPad={
      index:0,id:'Runalis test controller',mapping:'standard',connected:true,axes:[0,0,1,0],
      buttons:Array.from({length:17},()=>({pressed:false,touched:false,value:0}))
    };
    window.thornPadEnabled=false;
    Object.defineProperty(navigator,'getGamepads',{value:()=>window.thornPadEnabled?[window.thornPad]:[]});
  });
  const padButton=(index,held)=>page.evaluate(([i,pressed])=>{
    thornPad.buttons[i]={pressed,touched:pressed,value:pressed?1:0};
  },[index,held]);

  for(const family of ['base','fae','petalknight']){
    await page.goto(origin+'/combat-overhaul-lab.html?skill=thornbinderBriarHook&morph='+family+'&weapon=hunterBow');
    await page.waitForFunction(()=>window.combatReview?.game?.player?.equipment?.weapon==='hunterBow');
    await page.evaluate(async family=>{
      const {game}=combatReview,p=game.player;
      const {selectAbilityMorph}=await import('/src/abilityMorphSystem.js');
      const {IRONROOT_SLAM,WILDSHAPE}=await import('/src/thornbinderFormProfiles.js');
      game.dev.equip([IRONROOT_SLAM,WILDSHAPE,null,null,null]);
      game.dev.setMastery(IRONROOT_SLAM,20);
      game.dev.setMastery(WILDSHAPE,20);
      if(!selectAbilityMorph(p,WILDSHAPE,family).ok)throw Error('Could not select Wildshape');
      p.maxSpirit=p.spirit=1000;
      game.world.enemies.length=0;
      for(const [x,y] of family==='fae'?[[94,-8],[170,7]]:[[79,-27],[86,23]]){
        game.dev.spawn('melee',p.x+x,p.y+y);
        const enemy=game.world.enemies.at(-1);
        Object.assign(enemy,{hp:10000,maxHp:10000,damage:1,speed:14,aggro:4,attackCooldown:90});
      }
    },family);
    const box=await page.locator('#arena').boundingBox();
    await page.mouse.move(box.x+box.width*.55,box.y+box.height*320/600);
    await page.locator('#pause').click();
    await page.mouse.move(box.x+box.width*.55,box.y+box.height*320/600);
    const controller=family==='petalknight';
    if(controller){
      await page.evaluate(()=>{window.thornPadEnabled=true;});
      await page.waitForTimeout(90);
      await padButton(7,true);
    }else await page.keyboard.down('1');
    await page.waitForFunction(()=>combatReview.game.player.abilityCharge?.level===2);
    await screenshot(page,family+'-ironroot-ready','#arena');
    if(controller)await padButton(7,false); else await page.keyboard.up('1');
    await page.waitForFunction(()=>combatReview.game.world.enemies.every(e=>e.hp<e.maxHp));
    assert.equal(await page.evaluate(()=>combatReview.game.player.equipment.weapon),'hunterBow');
    await screenshot(page,family+'-ironroot-hit','#arena');
    if(family!=='base'){
      const tell=await page.evaluate(()=>{
        const {game,draw}=combatReview;
        const enemy=game.world.enemies[0];
        game.paused=true;
        const ctx=game.canvas.getContext('2d');
        const samples=()=>ctx.getImageData(Math.round(enemy.x)-36,Math.round(enemy.y)-36,72,72).data;
        const original=enemy.telegraph,effects=game.world.effects;
        const warning={kind:'slam',radius:28,time:.9,maxTime:1.1,locked:true,color:'#ff9d72'};
        game.world.effects=[];
        enemy.telegraph=null;
        draw();
        const plain=samples();
        enemy.telegraph=warning;
        draw();
        const only=samples();
        game.world.effects=effects;
        draw();
        const combined=samples();
        enemy.telegraph=null;
        draw();
        const without=samples();
        enemy.telegraph=original;
        game.paused=false;
        const delta=(a,b,i)=>Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
        let reference=0,retained=0;
        for(let i=0;i<only.length;i+=4){
          if(delta(only,plain,i)<150)continue;
          reference++;
          if(delta(combined,without,i)>75&&delta(combined,only,i)<95)retained++;
        }
        return {reference,retained};
      });
      assert(tell.reference>=60&&tell.retained/tell.reference>.55,
        family+' effects should leave the enemy tell outline legible '+JSON.stringify(tell));
    }

    await page.evaluate(family=>{
      const p=combatReview.game.player;
      p.spirit=p.maxSpirit=1000;
      if(family==='fae')p.hp=Math.floor(p.maxHp*.5);
    },family);
    await page.locator('#arena').click({position:{x:Math.round(box.width*.55),y:Math.round(box.height*320/600)}});
    if(controller){await padButton(3,true);await page.waitForTimeout(75);await padButton(3,false);}
    else {
      await page.keyboard.down('2');
      await page.waitForTimeout(55);
      await page.keyboard.up('2');
    }
    await page.waitForFunction(family=>{
      const p=combatReview.game.player;
      return family==='fae'?!!p.buffs.faeWings:!!p.thornbinderFormVisual;
    },family,{timeout:3500}).catch(async error=>{
      throw Error(family+' Wildshape: '+await page.locator('#log').innerText(),{cause:error});
    });
    if(family==='fae'){
      await page.keyboard.press('Space');
      await page.waitForFunction(()=>combatReview.game.player.combatState.attackMove?.weaponType==='bow');
      assert(await page.evaluate(()=>{
        const {player,world}=combatReview.game;
        return player.buffs.faeWings&&!player.thornbinderFormVisual&&!world.effects.some(e=>e.phase==='volley');
      }));
      await screenshot(page,'fae-wings-bow-attack','#arena');
      continue;
    }
    if(controller){
      await page.waitForFunction(()=>!combatReview.game.world.effects.some(e=>e.phase==='slam'));
      await padButton(3,true);
      await page.waitForFunction(()=>combatReview.game.player.actionState?.blocking);
      await page.evaluate(async()=>{
        const {applyDefensiveDamage}=await import('/src/combatActions.js');
        const {player,world}=combatReview.game;
        applyDefensiveDamage(player,25,()=>{},world.enemies[0],world);
      });
      await padButton(3,false);
      await page.waitForFunction(()=>combatReview.game.world.effects.some(e=>e.phase==='reflect'));
      await screenshot(page,'petalknight-rose-reflect','#arena');
      await page.waitForFunction(()=>!combatReview.game.player.actionState?.blocking);
    }
    const startY=await page.evaluate(()=>combatReview.game.player.y);
    for(let step=1;step<=3;step++){
      const hp=await page.evaluate(()=>combatReview.game.world.enemies.reduce((sum,e)=>sum+e.hp,0));
      if(controller){
        await page.evaluate(()=>{thornPad.axes[1]=.38;});
        await page.waitForTimeout(65);
        await page.evaluate(()=>{thornPad.axes[1]=0;});
        await padButton(5,true);
        await page.waitForTimeout(65);
        await padButton(5,false);
      }else{
        await page.keyboard.down('s');
        await page.waitForTimeout(55);
        await page.keyboard.up('s');
        await page.keyboard.press('Space');
      }
      await page.waitForFunction(step=>combatReview.game.world.effects.some(e=>e.step===step&&e.phase==='swing'),step);
      await screenshot(page,family+'-wildshape-'+step,'#arena');
      await page.waitForFunction(hp=>combatReview.game.world.enemies.reduce((sum,e)=>sum+e.hp,0)<hp,hp);
      await page.waitForTimeout(205);
    }
    assert(await page.evaluate(y=>combatReview.game.player.y>y,startY));
    assert(!await page.evaluate(()=>combatReview.game.player.thornbinderFormVisual));
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS keyboard and mouse aim, controller RT/Y/RB, two approaching enemies, and movement between all three form attacks');
}

async function touch(browser){
  const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:844,height:390}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'maxTouchPoints',{value:5});
    Element.prototype.requestFullscreen=async()=>{throw Error('Emulated device');};
  });
  await page.route('**/src/main.js*',r=>r.fulfill({contentType:'text/javascript',
    body:fs.readFileSync('src/main.js','utf8')+'\nwindow.thornTouchGame=()=>currentGame;'}));
  await page.goto(origin+'/');
  await page.waitForFunction(()=>document.querySelector('#profileList')?.childElementCount>0);
  const home=page.locator('#homeScreenPrompt [data-home-screen-continue]');
  if(await home.isVisible())await home.tap();
  await page.evaluate(async()=>{
    const {createPlayer,chooseClass,migratePlayer}=await import('/src/player.js');
    const {writeProfiles,createSaveState}=await import('/src/gameSave.js');
    const {createCapitalHubWorld}=await import('/src/hubSystem.js');
    const {getAbilityMastery}=await import('/src/abilityMasterySystem.js');
    const {selectAbilityMorph}=await import('/src/abilityMorphSystem.js');
    const {unlockActiveAbility}=await import('/src/abilityLoadoutSystem.js');
    const {IRONROOT_SLAM,WILDSHAPE}=await import('/src/thornbinderFormProfiles.js');
    const p=createPlayer('Thorn touch test');
    chooseClass(p,'thornbinder');
    p.skillState.combat.level=20;
    migratePlayer(p);
    p.act1OpeningPending=false;
    p.capitalUnlocked=true;
    p.spiritAwakened=true;
    p.spirit=p.maxSpirit;
    p.story.flags.opening={introPlayed:true,maraConversationComplete:true};
    p.loadout.abilitySlots=[IRONROOT_SLAM,WILDSHAPE,null,null,null];
    for(const id of [IRONROOT_SLAM,WILDSHAPE]){
      unlockActiveAbility(p,id);
      getAbilityMastery(p,id,true).level=20;
      if(!selectAbilityMorph(p,id,'petalknight').ok)throw Error('Could not select Petalknight');
    }
    const world=createCapitalHubWorld();
    Object.assign(p,world.spawn);
    if(!writeProfiles({thornTap:{id:'thornTap',name:p.name,updated:1,state:createSaveState({player:p,world})}}))throw Error('Could not seed touch profile');
  });
  await page.reload();
  await page.locator('[data-load="thornTap"]').tap();
  await page.waitForFunction(()=>thornTouchGame()?.started&&document.querySelector('[data-hold="ability0"]:not([hidden])')&&
    !document.querySelector('#loadingScreen')?.classList.contains('active'));
  const slam=page.locator('[data-hold="ability0"]');
  const pointer={pointerId:7,pointerType:'touch',isPrimary:true,bubbles:true};
  await slam.dispatchEvent('pointerdown',{...pointer,buttons:1});
  await page.waitForFunction(()=>thornTouchGame().player.abilityCharge?.level===2);
  await slam.dispatchEvent('pointerup',{...pointer,buttons:0});
  await page.waitForFunction(()=>thornTouchGame().world.effects.some(e=>e.phase==='slam'&&e.family==='petalknight'&&e.level===2));
  await page.locator('[data-hold="ability1"]').tap();
  await page.waitForFunction(()=>!!thornTouchGame().player.thornbinderFormVisual);
  for(let step=1;step<=3;step++){
    await page.locator('[data-hold="attack"]').tap();
    await page.waitForFunction(step=>thornTouchGame().world.effects.some(e=>e.phase==='swing'&&e.step===step),step);
    await page.waitForTimeout(220);
  }
  assert(!await page.evaluate(()=>thornTouchGame().player.thornbinderFormVisual));
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS mobile WebKit touch on a loaded Thornbinder save, shieldless Ironroot charge/release and all three Wildshape hits');
}

(async()=>{
  const edge=await chromium.launch({channel:'msedge',headless:true});
  try{await desktop(edge);}finally{await edge.close();}
  const mobile=await webkit.launch({headless:true});
  try{await touch(mobile);}finally{await mobile.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
