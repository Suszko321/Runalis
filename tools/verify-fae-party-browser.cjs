const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const launch=require('./browser-game-smoke.cjs');
const origin=process.env.RUNALIS_URL||'http://127.0.0.1:18783';

(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    for(const mobile of [false,true]){
      const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1220,height:780},
        isMobile:mobile,hasTouch:mobile});
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.addInitScript(()=>{
        window.pads=[];
        navigator.getGamepads=()=>pads;
        window.pad=(i,pressed=-1)=>{pads[i]={id:'Fae test pad '+i,index:i,connected:true,mapping:'standard',
          axes:[0,0,0,0],buttons:Array.from({length:17},(_,j)=>({pressed:j===pressed,value:Number(j===pressed)}))};};
      });
      await page.route('**/src/main.js*',route=>route.fulfill({contentType:'text/javascript',
        body:fs.readFileSync('src/main.js','utf8')+'\nwindow.faeGame=()=>currentGame;'}));
      await launch(page,origin);
      await page.waitForFunction(()=>faeGame()?.started&&!document.querySelector('#loadingScreen.active'));
      if(!mobile){
        await page.evaluate(async()=>{
          const {asset}=await import('/src/spriteArt.js');
          window.faeStageAtlases=['summons-ancient','summon-evolution-fae-elder',
            'fae-spirit-golem','fae-spirit-fairy','fae-spirit-hunter'].map(asset);
        });
        await page.waitForFunction(()=>faeStageAtlases.every(atlas=>atlas?.ready));
        const visuals=await page.evaluate(async()=>{
          const {drawSummonAsset}=await import('/src/codeAssets.js');
          const {drawHumanActor}=await import('/src/humanRenderer.js');
          const {synchronizeSummonEvolution}=await import('/src/summonEvolution.js');
          const {hudPortraitUrl}=await import('/src/hudPortrait.js');
          const canvas=document.createElement('canvas');canvas.width=200;canvas.height=166;
          const ctx=canvas.getContext('2d',{willReadFrequently:true});
          const sheet=document.createElement('canvas');sheet.width=790;sheet.height=414;
          const preview=sheet.getContext('2d');preview.fillStyle='#202b27';preview.fillRect(0,0,sheet.width,sheet.height);
          preview.fillStyle='#e8d4aa';preview.font='14px Georgia';
          const results=['golem','fairy','hunter',null].map((role,row)=>{
            const columns=[1,5,10,20,50];
            const mastery=columns.map((level,column)=>{
              const id=role?'thornbinderSummonThornlings':'thornbinderSummonElderThornbeast';
              const p={abilityMastery:{[id]:{level}}};
              const s={kind:'thornbeast',summonMorph:'fae',evolutionStage:role?'thornling':'elderThornbeast',sourceAbilityId:id,
                faeSpiritRole:role,x:0,y:0,dirX:1,hp:50,maxHp:100,walkTime:.8};
              synchronizeSummonEvolution(s,p);
              return ['idle','walk','attack'].map(animation=>{
                Object.assign(s,{reviewAnimation:animation,reviewAnimationTime:.17});
                ctx.clearRect(0,0,200,166);
                drawSummonAsset(ctx,s,p,100,132);
                if(role&&animation==='idle')drawSummonAsset(preview,s,p,235+column*117,123+row*126);
                const bytes=ctx.getImageData(0,0,200,166).data;
                let hash=0,count=0;
                for(let i=0;i<bytes.length;i+=4){
                  if(!bytes[i+3])continue;
                  if(role&&bytes[i+3]!==255)throw Error('Fae spirit sprite has a soft alpha edge');
                  count++;hash=(hash*31+bytes[i]+bytes[i+1]*3+bytes[i+2]*5+i)>>>0;
                }
                return count?hash:null;
              });
            });
            return {distinctTiers:new Set(mastery.map(tier=>tier[0])).size,animated:mastery.every(frames=>
              !frames.includes(null)&&new Set(frames).size>=(role?3:2))};
          });
          ['Fae Tree Golem','Fae Forest Fairy','Fae Hunter Spirit'].forEach((label,i)=>preview.fillText(label,20,105+i*126));
          [1,5,10,20,50].forEach((level,i)=>preview.fillText(`Mastery ${level}`,200+i*117,24));
          const portraits=['golem','fairy','hunter'].map(faeSpiritRole=>hudPortraitUrl({kind:'thornbeast',summonMorph:'fae',
            evolutionStage:'thornling',faeSpiritRole,summonVisualMastery:20},{}));
          // Render at the walking regression's minimum lateral clearance and
          // check the owner's central silhouette against every contact pose.
          const summonId='thornbinderSummonThornlings';
          const owner={x:100,y:110,dirY:.3,isMoving:true,classId:'thornbinder',abilityMastery:{[summonId]:{level:50}}};
          const golem={kind:'thornbeast',summonMorph:'fae',evolutionStage:'thornling',sourceAbilityId:summonId,faeSpiritRole:'golem'};
          synchronizeSummonEvolution(golem,owner);
          let bodyPixelsCovered=0;
          for(const side of [-1,1]){
            owner.dirX=side;
            ctx.clearRect(0,0,200,166);
            drawHumanActor(ctx,owner,{x:0,y:0},{animationTime:.2});
            const body=ctx.getImageData(92,65,16,40).data;
            if(!body.some((value,i)=>i%4===3&&value))throw Error('Expected a visible owner silhouette');
            for(const dy of [2,25,50])for(let frame=0;frame<4;frame++){
              golem.faeSpiritPose={frame,facing:side};
              ctx.clearRect(0,0,200,166);
              drawSummonAsset(ctx,golem,owner,100+side*70,110+dy);
              const overlap=ctx.getImageData(92,65,16,40).data;
              for(let i=3;i<body.length;i+=4)if(body[i]&&overlap[i])bodyPixelsCovered++;
            }
          }
          return {results,bodyPixelsCovered,portraitCount:new Set(portraits).size,sheet:sheet.toDataURL('image/png')};
        });
        assert.deepEqual(visuals.results,Array.from({length:4},()=>({distinctTiers:5,animated:true})));
        assert.equal(visuals.portraitCount,3,'Each spirit gets a separate HUD portrait');
        assert.equal(visuals.bodyPixelsCovered,0,'The foreground Golem leaves the walking owner’s central silhouette visible');
        if(process.env.RUNALIS_FAE_PREVIEW){
          fs.mkdirSync(process.env.RUNALIS_FAE_PREVIEW,{recursive:true});
          fs.writeFileSync(path.join(process.env.RUNALIS_FAE_PREVIEW,'fae-spirit-evolutions.png'),Buffer.from(visuals.sheet.split(',')[1],'base64'));
        }
        console.log('PASS animated Golem, Fairy, Hunter and Elder art at all five mastery tiers');
      }
      await page.evaluate(async()=>{
        const {createPlayer,chooseClass,migratePlayer}=await import('/src/player.js');
        const {unlockActiveAbility,assignAbilityToSlot}=await import('/src/abilityLoadoutSystem.js');
        const {selectAbilityMorph}=await import('/src/abilityMorphSystem.js');
        const {getAbilityMastery}=await import('/src/abilityMasterySystem.js');
        const {createSaveState,readProfiles,writeProfiles}=await import('/src/gameSave.js');
        const {COOP_CAMERA_KEY}=await import('/src/coopCamera.js');
        localStorage.setItem(COOP_CAMERA_KEY,'forced');
        const g=faeGame();
        const create=(name,classId,morph,skills,profileId)=>{
          const p=createPlayer(name);chooseClass(p,classId);
          for(const s of Object.values(p.skillState.skills))s.level=25;
          Object.assign(p,g.world.spawn,{profileId,spiritAwakened:true,act1OpeningPending:false});
          migratePlayer(p);p.spirit=p.maxSpirit;
          for(const [i,id] of skills.entries()){
            unlockActiveAbility(p,id,{autoAssignEmpty:false});getAbilityMastery(p,id,true).level=20;
            if(!selectAbilityMorph(p,id,morph).ok||!assignAbilityToSlot(p,i,id).ok)throw Error('Could not equip '+id);
          }
          p.story.flags.opening={introPlayed:true,maraConversationComplete:true};
          return p;
        };
        const host=create('Acolyte','gravecaller','acolyte',['summonLich','gravecallerSummonLich'],'playerSmoke');
        const fae=create('Fae partner','thornbinder','fae',['thornbinderSummonThornlings','thornbinderRosebiteBurst',
          'thornbinderBriarHook','thornbinderLivingBriar'],'faePartner');
        g.applySave(createSaveState({...g,player:host}));
        writeProfiles({...readProfiles(),faePartner:{id:'faePartner',name:fae.name,updated:Date.now(),state:createSaveState({...g,player:fae})}});
        pad(0);pad(1,9);
      });
      const profile=page.locator('[data-coop-load]:not([disabled])').filter({hasText:'Fae partner'});
      await profile.waitFor();
      await page.evaluate(()=>pad(1));await profile.click();
      await page.waitForFunction(()=>faeGame().player.coop.players.length===1);
      await page.evaluate(async()=>{
        const g=faeGame(),{enterDungeon}=await import('/src/dungeonSystem.js');
        enterDungeon(g,{...g.world.spawn,id:'fae-party-review',dungeonId:'fae-party-review',name:'Fae party review'});
      });
      const ready=page.locator('#partyEntryPanel').getByRole('button',{name:'Accept',exact:true});
      await ready.first().click();await ready.last().click();
      await page.waitForFunction(()=>faeGame().world.mode==='dungeon'&&faeGame().getSplitScreenMembers()?.length===2);
      const combat=await page.evaluate(async()=>{
        const {useAbility,attack,updateCombat,updateSummons}=await import('/src/combat.js');
        const {getFaeCombatLabel}=await import('/src/subclassCombat.js');
        const g=faeGame(),w=g.world,a=g.player,p=a.coop.players[0],now=performance.now()/1000;
        const aim={hasAim:true,combatAimX:1,combatAimY:0},log=()=>{};
        const room=[...w.rooms].sort((a,b)=>b.w*b.h-a.w*a.h)[0];
        Object.assign(p,{x:room.cx*32-10,y:room.cy*32,spirit:1000,maxSpirit:1000,poiArrival:null});
        Object.assign(a,{x:p.x-70,y:p.y+20,poiArrival:null});
        a.spirit=a.maxSpirit=1000;
        w.enemies=[];w.effects=[];
        for(const index of [0,1])if(!useAbility(index,a,w,log,now,aim))throw Error('Acolyte summon failed');
        if(!useAbility(0,p,w,log,now,aim)||!useAbility(1,p,w,log,now,aim))throw Error('Fae activation failed');
        a.hp=a.maxHp*.4;
        const e={id:'fae-review-enemy',name:'Telegraph target',kind:'rat',x:p.x+84,y:p.y,hp:20000,maxHp:20000,
          radius:11,attackCooldown:90,combatTargetKind:'player',combatTargetId:p.id};
        w.enemies.push(e);
        const before=a.hp;
        if(!useAbility(3,p,w,log,now,aim))throw Error('Fae Living Briar failed');
        let heal;
        for(let i=0;i<156;i++){
          const t=now+i/60;
          if(i===0){
            if(!attack(p,w,log,t,aim)||!p.combatState.attackMove||p.thornbinderFormVisual)throw Error('Wildshape did not preserve the normal weapon attack');
          }
          updateCombat(p,w,aim,1/60,t,log);
          updateSummons(1/60,p,w,log,t);
          updateSummons(1/60,a,w,log,t);
          heal ||= w.effects.find(effect=>effect.phase==='mend'&&!effect.spiritMend&&Math.abs(effect.endX-a.x)<5);
          for(const effect of w.effects)effect.age=(effect.age||0)+1/60;
          w.effects=w.effects.filter(effect=>effect.age<effect.ttl);
        }
        e.telegraph={kind:'slam',radius:28,time:.9,maxTime:1.1,locked:true,color:'#ff9d72'};
        if(!heal)throw Error('Could not trace the healing flight to the Acolyte');
        window.faeReview={effects:w.effects.map(e=>({...e})),p2:p};
        return {allyHealing:a.hp-before,army:a.summons.length,fae:p.summons.map(s=>s.faeSpiritRole),injuredTarget:e.hp<e.maxHp,
          pursuit:p.summons.some(s=>s.targetEnemyId===e.id),label:getFaeCombatLabel(p,now+2.6)};
      });
      assert(combat.allyHealing>0&&combat.army>=2&&combat.injuredTarget&&combat.pursuit,JSON.stringify(combat));
      assert.deepEqual(combat.fae,['golem','fairy','hunter']);
      assert.match(combat.label,/^Wings Unbound 15s$/,'The wings are still active during ordinary combat');
      if(process.env.RUNALIS_FAE_PREVIEW){
        const out=process.env.RUNALIS_FAE_PREVIEW;
        fs.mkdirSync(out,{recursive:true});
        await page.screenshot({path:path.join(out,mobile?'mobile-fae-acolyte.png':'desktop-fae-acolyte.png')});
      }
      await page.evaluate(async()=>{
        const {transitionDungeonFloor}=await import('/src/dungeonSystem.js');
        const g=faeGame(),stair=g.world.objects.find(o=>o.kind==='dungeonStairs'&&o.direction==='down');
        transitionDungeonFloor({hostGame:g,player:g.player.coop.players[0]},stair);
      });
      await ready.first().click();await ready.last().click();
      await page.waitForFunction(()=>faeGame().world.floor===2&&!faeReview.p2.buffs.faeWings);
      assert.deepEqual(await page.evaluate(()=>faeReview.p2.summons.map(s=>s.faeSpiritRole)),['golem','fairy','hunter'],'Floor travel retains the live formation');
      await page.evaluate(()=>{
        const g=faeGame(),p=g.player.coop.players[0];
        g.world.enemies=[];
        if(!g.leaveCoopSessionForActor(p))throw Error('Fae did not save before leaving');
        pad(1,0);
      });
      await profile.waitFor();await page.evaluate(()=>pad(1));await profile.click();
      await page.waitForFunction(()=>faeGame().player.coop.players.length===1);
      const saved=await page.evaluate(()=>{
        const p=faeGame().player.coop.players[0];
        return {same:p===faeReview.p2,summons:p.summons.filter(s=>s.summonMorph==='fae').length,
          wings:!!p.buffs.faeWings,morph:p.abilityMorphs.thornbinderRosebiteBurst};
      });
      assert.deepEqual(saved,{same:false,summons:0,wings:false,morph:'fae'});
      assert.equal(await page.evaluate(async()=>{
        const {useAbility}=await import('/src/combat.js'),g=faeGame(),p=g.player.coop.players[0];
        p.spirit=p.maxSpirit=1000;
        if(!useAbility(p.loadout.abilitySlots.indexOf('thornbinderSummonThornlings'),p,g.world,()=>{}))return -1;
        return new Set(p.summons.map(s=>s.id)).size;
      }),3,'The rejoined profile can summon exactly one new pack');
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(`PASS ${mobile?'mobile landscape':'desktop'} split-screen Fae/Acolyte healing, summons, dungeon travel and dropout/rejoin`);
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
