const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const launch=require('./browser-game-smoke.cjs');
const origin=process.env.RUNALIS_URL||'http://127.0.0.1:18785';

(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    for(const mobile of [false,true]){
      const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:720},isMobile:mobile,hasTouch:mobile});
      const errors=[];page.on('pageerror',error=>errors.push(error.message));
      await page.route('**/src/main.js*',route=>route.fulfill({contentType:'text/javascript',
        body:fs.readFileSync('src/main.js','utf8')+'\nwindow.sinfulGame=()=>currentGame;'}));
      await launch(page,origin);
      await page.waitForFunction(()=>sinfulGame()?.started&&!document.querySelector('#loadingScreen.active'));
      await page.evaluate(async()=>{
        const {unlockActiveAbility,assignAbilityToSlot}=await import('/src/abilityLoadoutSystem.js');
        const {getAbilityMastery}=await import('/src/abilityMasterySystem.js');
        const {selectAbilityMorph}=await import('/src/abilityMorphSystem.js');
        const g=sinfulGame(),p=g.player,id='oathkeeperDivineLeap';
        unlockActiveAbility(p,id,{autoAssignEmpty:false});getAbilityMastery(p,id,true).level=20;
        if(!selectAbilityMorph(p,id,'sinner').ok||!assignAbilityToSlot(p,0,id).ok)throw Error('Could not equip Wraithstep');
      });
      const meter=page.locator('#unitFramesHud .unit-bar-row').filter({has:page.locator('.unit-bar.sin')});
      await meter.waitFor();assert.match(await meter.innerText(),/Sin\s+0\/10/);
      const review=await page.evaluate(async()=>{
        const {onSubclassKill,getSubclassCombatState}=await import('/src/subclassCombat.js');
        const {unlockActiveAbility,assignAbilityToSlot}=await import('/src/abilityLoadoutSystem.js');
        const {getAbilityMastery}=await import('/src/abilityMasterySystem.js');
        const {selectAbilityMorph}=await import('/src/abilityMorphSystem.js');
        const {useAbility}=await import('/src/combat.js');
        const {drawOathkeeperEffect}=await import('/src/oathkeeperArt.js');
        const {resolveSubclassAbility}=await import('/src/subclassVariants.js');
        const {drawActionStateVisuals}=await import('/src/combatVisualsRenderer.js');
        const g=sinfulGame(),p=g.player;
        for(let i=0;i<5;i++)onSubclassKill(p,{kind:'roadlessBandit',hp:0},g.world,performance.now()/1000);
        const canvas=document.createElement('canvas');canvas.width=640;canvas.height=370;
        const ctx=canvas.getContext('2d');
        const effects=['wraithDeparture','wraithArrival'].map((geometry,i)=>{
          ctx.clearRect(0,0,640,370);
          const x=150+320*i,y=200;
          drawOathkeeperEffect(ctx,{kind:'subclassAbility',subclassId:'sinner',abilityId:'oathkeeperDivineLeap',
            geometry,x,y,radius:i?115:90,age:.13,ttl:.55},{x:0,y:0});
          const pixels=ctx.getImageData(x-118,75,236,245).data;
          let crimson=0,neutral=0;
          for(let j=0;j<pixels.length;j+=4)if(pixels[j+3]){
            if(pixels[j]>pixels[j+1]*1.6&&pixels[j]>pixels[j+2]*1.5)crimson++;
            else if(Math.abs(pixels[j]-pixels[j+1])<18)neutral++;
          }
          return {crimson,neutral};
        });
        ctx.clearRect(0,0,640,370);
        p.abilityCharge={active:true,abilityId:'oathkeeperOathStrike',subclassId:'sinner',blastRadius:100,level:2,progress:1};
        drawActionStateVisuals(ctx,p,{x:p.x-320,y:p.y-185});
        p.abilityCharge=null;
        const ring=[[473,185],[167,185],[320,338],[320,32]].map(([x,y])=>ctx.getImageData(x,y,1,1).data[3]);
        const id='oathkeeperLastRite';
        unlockActiveAbility(p,id,{autoAssignEmpty:false});getAbilityMastery(p,id,true).level=20;
        p.spiritAwakened=true;p.maxSpirit=p.spirit=100;
        if(!selectAbilityMorph(p,id,'sinner').ok||!assignAbilityToSlot(p,1,id).ok||!useAbility(1,p,g.world,()=>{}))throw Error('Could not cast Reclaim');
        p.visualAction=null;
        const reclaim=getSubclassCombatState(p).oath.reclaim;
        const sample=(x,active)=>{
          ctx.clearRect(0,0,640,370);reclaim.remaining=active?4:0;
          drawActionStateVisuals(ctx,p,{x:p.x-x,y:p.y-185});
          const [r,g,,alpha]=ctx.getImageData(x,160,1,1).data;
          return alpha>20&&r>g*2;
        };
        const aura=sample(250,true)&&sample(380,true)&&!sample(380,false);
        return {name:resolveSubclassAbility(p,'oathkeeperDivineLeap').subclassName,effects,ring,aura};
      });
      await page.waitForFunction(()=>document.querySelector('#unitFramesHud .unit-bar.sin + b')?.textContent==='5/10');
      assert.equal(await meter.locator('.unit-bar.sin > div').evaluate(node=>node.style.width),'50%');
      assert.match(await meter.locator('.unit-bar.sin > div').evaluate(node=>getComputedStyle(node).backgroundImage),/225, 70, 80/);
      assert.equal(review.name,'Sinful');assert(review.effects.every(fx=>fx.crimson>50&&fx.neutral>50));
      assert(review.ring.every(alpha=>alpha>70),'The charge preview shows the same radius in every direction');
      assert(review.aura,'Reclaim draws a red glow at the caster and removes it on expiry');
      assert.deepEqual(errors,[]);await page.close();
      console.log(`PASS ${mobile?'landscape touch':'desktop'} Sin HUD, Wraithstep, radial charge and the Reclaim glow`);
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
