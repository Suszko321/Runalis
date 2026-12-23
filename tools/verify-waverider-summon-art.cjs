const assert = require('node:assert/strict');
const {readFile,writeFile} = require('node:fs/promises');
const {resolve,sep} = require('node:path');
const {chromium,webkit,devices} = require(process.env.RUNALIS_NODE_MODULES + '/playwright');

const url = 'http://waverider.test';
const root = process.cwd();
const modes = [
  {engine:chromium,launch:{channel:'msedge',headless:true},page:{}},
  {engine:webkit,launch:{headless:true},page:{...devices['iPhone 13'],viewport:{width:844,height:390}}}
];

async function verify({engine,launch,page:settings}) {
  const browser = await engine.launch(launch);
  try {
    const page = await browser.newPage(settings);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route(`${url}/**`, async route => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if(path==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Waverider summon art</title>'});
      const file=resolve(root,`.`+path);
      if(!file.startsWith(root+sep))return route.fulfill({status:403});
      const contentType=file.endsWith('.png')?'image/png':file.endsWith('.svg')?'image/svg+xml':'text/javascript';
      try{return await route.fulfill({contentType,body:await readFile(file)});}
      catch{return route.fulfill({status:404});}
    });
    await page.goto(url);
    const result=await page.evaluate(async capture => {
      const {asset}=await import('/src/spriteArt.js');
      const {WAVERIDER_SUMMON_ATLASES,drawWaveriderSummon}=await import('/src/waveriderSummonArt.js');
      const {SUMMON_VISUAL_MILESTONES,summonEvolutionPresentation}=await import('/src/summonEvolution.js');
      // Check the source cell and its mirror before scene lighting and cast
      // shadows. The perspective packing check lives in verify-actor-reactions.
      const drawPose=(ctx,actor)=>drawWaveriderSummon(ctx,actor,summonEvolutionPresentation(actor,{}),80,128);
      const {getAbilityById}=await import('/src/data.js');
      const {resolveAbilityMorph}=await import('/src/subclassVariants.js');
      const {getSkillTreeLayout}=await import('/src/skillTreeSystem.js');
      const {skillTreeIconMarkup}=await import('/src/skillTreeIconArt.js');
      const {abilitySummary}=await import('/src/uiInformation.js');
      const check=(value,message)=>{if(!value)throw Error(message);};
      const all=()=>WAVERIDER_SUMMON_ATLASES.map(asset);
      for(let i=0;i<150&&all().some(a=>!a.ready);i++)await new Promise(resolve=>setTimeout(resolve,20));
      check(all().every((a,i)=>a.ready&&a.image.width===(WAVERIDER_SUMMON_ATLASES[i].includes('-nymph-')?768:1024)&&a.image.height===720),'Atlas dimensions and decoding');
      const canvas=document.createElement('canvas');canvas.width=canvas.height=160;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      const mirror=document.createElement('canvas');mirror.width=mirror.height=160;
      const mirrorCtx=mirror.getContext('2d',{willReadFrequently:true});
      const collage=document.createElement('canvas');collage.width=800;collage.height=1072;
      const sheet=collage.getContext('2d');sheet.fillStyle='#283436';sheet.fillRect(0,0,800,1072);
      const rows=Array.from({length:5},(_,i)=>SUMMON_VISUAL_MILESTONES[i]);
      const poses=[['idle',0],['walk',0],['walk',.6],['attack',0],['cast',.16],['hurt',0]];
      const variants=new Set();
      let frames=0;
      for(const [index,name] of WAVERIDER_SUMMON_ATLASES.entries()){
        const [,kind,morph]=name.split('-');
        const rate=kind==='fragment'?1.2:.9;
        const samples=kind==='nymph'?poses:[...poses,['walk',3.5/12/rate],['walk',5.5/12/rate]];
        let previousHeight=0;
        for(const [tier,mastery] of rows.entries()){
          const hashes=new Set();
          for(const [frame,[reviewAnimation,reviewAnimationTime]] of samples.entries()){
            const actor={kind:kind==='nymph'?'seaNymph':'reefGolem',reefFragment:kind==='fragment',summonMorph:morph,
              summonVisualMastery:mastery,reviewAnimation,reviewAnimationTime,dirX:1};
            const before=JSON.stringify(actor);
            ctx.clearRect(0,0,160,160);drawPose(ctx,actor);
            check(before===JSON.stringify(actor),'Art must not mutate summon');
            const pixels=ctx.getImageData(0,0,160,160).data;
            mirrorCtx.clearRect(0,0,160,160);
            drawPose(mirrorCtx,{...actor,dirX:-1});
            const left=mirrorCtx.getImageData(0,0,160,160).data;
            for(let y=0;y<160;y++)for(let x=0;x<160;x++)for(let channel=0;channel<4;channel++){
              check(left[(y*160+x)*4+channel]===pixels[(y*160+159-x)*4+channel],`${name} stage ${tier+1} frame ${frame} facing registration`);
            }
            let hash=2166136261,top=160,bottom=0,count=0;
            for(let i=0;i<pixels.length;i+=4){
              const alpha=pixels[i+3];
              check(alpha===0||alpha===255,'Sprites must keep hard pixel edges');
              if(!alpha)continue;
              const y=Math.floor(i/640),x=i/4%160;
              check(x>16&&x<143&&y>12&&y<155,`${name} stage ${tier+1} frame ${frame} clipped near ${x}, ${y}`);
              top=Math.min(top,y);bottom=Math.max(bottom,y);count++;
              hash=Math.imul(hash^i^pixels[i]^pixels[i+1]<<8^pixels[i+2]<<16,16777619);
            }
            check(count>230,`${name} stage ${tier+1} frame ${frame} was empty`);
            hashes.add(hash);frames++;
            if(frame===0){
              variants.add(hash);
              const height=bottom-top;
              check(height>previousHeight,`${name} failed to grow at stage ${tier+1}`);
              previousHeight=height;
              sheet.drawImage(canvas,tier*126+140,index*114-30);
              if(tier===0){sheet.fillStyle='#e6dfc9';sheet.font='12px sans-serif';sheet.fillText(`${kind} · ${morph}`,12,index*114+75);}
            }
          }
          check(hashes.size===samples.length,`${name} stage ${tier+1} has a duplicate pose`);
        }
      }
      check(variants.size===45,'All family, morph and mastery silhouettes must have distinct artwork');
      const {beginWaveriderMotion,finishWaveriderMotion}=await import('/src/waveriderSummonMotion.js');
      const motionReview=document.createElement('canvas');motionReview.width=1280;motionReview.height=1440;
      const motionSheet=motionReview.getContext('2d');motionSheet.fillStyle='#283436';motionSheet.fillRect(0,0,1280,1440);
      const nativeNow=performance.now.bind(performance),nativeDraw=ctx.drawImage.bind(ctx);
      let clock=100,drawnFrame=-1;
      Object.defineProperty(performance,'now',{configurable:true,value:()=>clock*1000});
      ctx.drawImage=(...args)=>{drawnFrame=args[1]/128;return nativeDraw(...args);};
      const paint=actor=>{drawnFrame=-1;ctx.clearRect(0,0,160,160);drawPose(ctx,actor);return drawnFrame;};
      try{
        for(const [index,name] of WAVERIDER_SUMMON_ATLASES.entries()){
          const [,kind,morph]=name.split('-');
          for(const mastery of rows){
            const actor={kind:kind==='nymph'?'seaNymph':'reefGolem',reefFragment:kind==='fragment',summonMorph:morph,
              summonVisualMastery:mastery,x:300,y:300,dirX:1,dirY:0,moving:true};
            const sequence=[];
            for(let tick=0;tick<120;tick++){
              clock=100+tick/60;
              const before=beginWaveriderMotion(actor);actor.x+=(kind==='nymph'?175:kind==='fragment'?170:145)/60;
              actor.walkTime=(tick+1)/60*5;finishWaveriderMotion(actor,before,1/60);
              const snapshot=JSON.stringify(actor),frame=paint(actor);sequence.push(frame);
              check(JSON.stringify(actor)===snapshot,'Runtime movement painting must not mutate actors');
              check(paint(actor)===frame,'A second viewport must not advance the gait');
              if(kind==='nymph')check(frame===[0,1,0,2][Math.floor(clock*4)%4],'Nymph movement must preserve the idle float');
              if(mastery===50&&tick%15===0)motionSheet.drawImage(canvas,tick/15*160,index*160);
            }
            if(kind!=='nymph'){
              const changes=sequence.filter((frame,i)=>!i||frame!==sequence[i-1]);
              const footfalls=changes.filter(frame=>frame===1||frame===2).length;
              check(footfalls>=3&&footfalls<=(kind==='fragment'?6:5),'Additional passing frames must not speed up the footfalls');
              check(sequence.includes(6)&&sequence.includes(7),'Both new passing-step sprites must play during travel');
              for(let i=1;i<changes.length;i++)check(!(changes[i-1]===1&&changes[i]===2||changes[i-1]===2&&changes[i]===1),'Runtime opposite steps need planted passing poses');
            }
            actor.moving=false;
            for(let tick=0;tick<4;tick++){
              const before=beginWaveriderMotion(actor);finishWaveriderMotion(actor,before,.05);clock+=.05;
            }
            if(kind!=='nymph')check(paint(actor)===0,'Stopped golem feet must settle');
            actor.attackAnimationUntil=clock+.22;check(paint(actor)===3,'Attack windup overrides locomotion');
            clock+=.12;check(paint(actor)===4,'Attack release overrides locomotion');
            actor.lastHitAt=clock;check(paint(actor)===5,'Hurt reaction overrides locomotion');
          }
          motionSheet.fillStyle='#e6dfc9';motionSheet.font='11px sans-serif';motionSheet.fillText(`${name} · quarter-second samples`,8,index*160+14);
        }
      }finally{Object.defineProperty(performance,'now',{configurable:true,value:nativeNow});ctx.drawImage=nativeDraw;}
      const ids=['waveriderSummonReefGolem','waveriderSummonSeaNymph'];
      const {createPlayer,chooseClass,migratePlayer}=await import('/src/player.js');
      const {selectWaveriderCorePact}=await import('/src/skillTreeSystem.js');
      const preview=createPlayer('Pact review');chooseClass(preview,'waverider');
      const nodes=ids.map((id,index)=>{
        if(index>0)check(selectWaveriderCorePact(preview,id).ok,'Preview the alternate Core pact');
        const visible=getSkillTreeLayout('hydromancy',preview).nodes.filter(node=>node.core&&ids.includes(node.unlocksAbility));
        check(visible.length===1&&visible[0].unlocksAbility===id,'Only one pact occupies the Core tier');
        return visible[0];
      });
      const icons=nodes.map(skillTreeIconMarkup);
      check(icons.every(icon=>icon.includes('combat-icons/'))&&icons[0]!==icons[1],'Pacts need separate icons');
      const iconsHost=document.createElement('div');iconsHost.innerHTML=icons.join('');
      await Promise.all([...iconsHost.querySelectorAll('img')].map(img=>img.decode()));
      for(const node of nodes){
        const base=getAbilityById(node.unlocksAbility);
        for(const morph of ['sunken','cryomancer']){
          const form=resolveAbilityMorph({classId:'waverider'},base,morph);
          check(form.summonType===base.summonType&&abilitySummary(form)===form.desc,'Morph tooltip describes the summoned form');
        }
      }
      const {assignAbilityToSlot}=await import('/src/abilityLoadoutSystem.js');
      const {getAbilityMastery}=await import('/src/abilityMasterySystem.js');
      const {selectAbilityMorph}=await import('/src/abilityMorphSystem.js');
      const {useAbility,updateSummons}=await import('/src/combat.js');
      const {drawWorldEffects}=await import('/src/combatVisualsRenderer.js');
      const player=createPlayer('Glacial art review');chooseClass(player,'waverider');
      check(selectWaveriderCorePact(player,'waveriderSummonSeaNymph').ok,'Choose the nymph Core pact');
      player.skillState.combat.level=40;for(const skill of Object.values(player.skillState.skills))skill.level=40;
      migratePlayer(player);Object.assign(player,{x:400,y:400,spiritAwakened:true,spirit:1000,maxSpirit:1000});
      const abilityId='waveriderSummonSeaNymph',now=performance.now()/1000;
      getAbilityMastery(player,abilityId,true).level=10;
      check(selectAbilityMorph(player,abilityId,'cryomancer',now).ok,'Glacial morph');
      check(assignAbilityToSlot(player,0,abilityId).ok,'Assign nymph');
      const world={mode:'dungeon',width:40,height:40,tiles:Array.from({length:40},()=>Array.from({length:40},()=>({passable:true,biome:'grass'}))),objects:[],enemies:[],effects:[],drops:[]};
      check(useAbility(0,player,world,()=>{},now,{combatAimX:1,combatAimY:0,hasAim:true}),'Summon glacial nymph');
      const summon=player.summons[0];Object.assign(summon,{x:400,y:400});
      player.buffs={bubbleWard:{until:now+100,flatAbsorb:10}};
      world.enemies=[{id:'primary',kind:'rat',x:560,y:400,hp:10000,maxHp:10000,radius:11,aggro:3},
        {id:'secondary',kind:'rat',x:580,y:420,hp:10000,maxHp:10000,radius:11,aggro:3}];
      updateSummons(0,player,world,()=>{},now);
      check(world.enemies.every(e=>e.slowTimer===3),'Live Glacial bolt applies area frost');
      const frost=world.effects.find(f=>f.subclassId==='cryomancer'&&f.geometry==='burst');
      check(frost?.radius===90,'Live burst uses its gameplay radius');
      const frostCanvas=document.createElement('canvas');frostCanvas.width=frostCanvas.height=320;
      const fc=frostCanvas.getContext('2d',{willReadFrequently:true}),frostReview=document.createElement('canvas');
      frostReview.width=960;frostReview.height=320;
      const fr=frostReview.getContext('2d');fr.fillStyle='#283436';fr.fillRect(0,0,960,320);
      const frostHashes=new Set();
      for(const [index,age] of [0,.25,.5].entries()){
        const effect={...frost,age},before=JSON.stringify(effect);
        fc.clearRect(0,0,320,320);drawWorldEffects(fc,{effects:[effect]},{x:frost.x-160,y:frost.y-160},'front');
        check(JSON.stringify(effect)===before,'Frost rendering must not advance combat');
        const pixels=fc.getImageData(0,0,320,320).data;let count=0,hash=2166136261;
        for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]){count++;hash=Math.imul(hash^i^pixels[i]^pixels[i+3],16777619);}
        check(count>200,'Frost burst must remain visible');frostHashes.add(hash);
        fr.drawImage(frostCanvas,index*320,0);
      }
      check(frostHashes.size===3,'Frost burst has distinct impact and fading frames');
      return {frames,forms:variants.size,sheet:capture?collage.toDataURL():null,frost:capture?frostReview.toDataURL():null,motion:capture?motionReview.toDataURL():null};
    },!!process.env.RUNALIS_WAVERIDER_REVIEW);
    assert.deepEqual(errors,[]);
    assert.equal(result.frames,330);
    assert.equal(result.forms,45);
    if(result.sheet)await writeFile(process.env.RUNALIS_WAVERIDER_REVIEW,Buffer.from(result.sheet.split(',')[1],'base64'));
    if(result.frost)await writeFile(process.env.RUNALIS_WAVERIDER_REVIEW.replace(/\.png$/,'.frost.png'),Buffer.from(result.frost.split(',')[1],'base64'));
    if(result.motion)await writeFile(process.env.RUNALIS_WAVERIDER_REVIEW.replace(/\.png$/,'.motion.png'),Buffer.from(result.motion.split(',')[1],'base64'));
    console.log(`PASS ${engine.name()} ${result.frames} crops and mirrors, ${result.forms} movement timelines and action priorities, icons/tooltips, live Glacial AoE and frost effect frames`);
  } finally { await browser.close(); }
}

(async()=>{for(const mode of modes)await verify(mode);})().catch(error=>{console.error(error);process.exitCode=1;});
