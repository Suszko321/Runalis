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
      const {drawSummonAsset}=await import('/src/codeAssets.js');
      const {WAVERIDER_SUMMON_ATLASES}=await import('/src/waveriderSummonArt.js');
      const {SUMMON_VISUAL_MILESTONES}=await import('/src/summonEvolution.js');
      const {getAbilityById}=await import('/src/data.js');
      const {resolveAbilityMorph}=await import('/src/subclassVariants.js');
      const {getSkillTreeLayout,SKILL_TREE_NODES}=await import('/src/skillTreeSystem.js');
      const {skillTreeIconMarkup}=await import('/src/skillTreeIconArt.js');
      const {abilitySummary}=await import('/src/uiInformation.js');
      const check=(value,message)=>{if(!value)throw Error(message);};
      const all=()=>WAVERIDER_SUMMON_ATLASES.map(asset);
      for(let i=0;i<150&&all().some(a=>!a.ready);i++)await new Promise(resolve=>setTimeout(resolve,20));
      check(all().every(a=>a.ready&&a.image.width===768&&a.image.height===720),'Atlas dimensions and decoding');
      const canvas=document.createElement('canvas');canvas.width=canvas.height=160;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      const mirror=document.createElement('canvas');mirror.width=mirror.height=160;
      const mirrorCtx=mirror.getContext('2d',{willReadFrequently:true});
      const collage=document.createElement('canvas');collage.width=800;collage.height=1072;
      const sheet=collage.getContext('2d');sheet.fillStyle='#283436';sheet.fillRect(0,0,800,1072);
      const rows=Array.from({length:5},(_,i)=>SUMMON_VISUAL_MILESTONES[i]);
      const poses=[['idle',0],['walk',0],['walk',1],['attack',0],['cast',.16],['hurt',0]];
      const variants=new Set();
      let frames=0;
      for(const [index,name] of WAVERIDER_SUMMON_ATLASES.entries()){
        const [,kind,morph]=name.split('-');
        let previousHeight=0;
        for(const [tier,mastery] of rows.entries()){
          const hashes=new Set();
          for(const [frame,[reviewAnimation,reviewAnimationTime]] of poses.entries()){
            const actor={kind:kind==='nymph'?'seaNymph':'reefGolem',reefFragment:kind==='fragment',summonMorph:morph,
              summonVisualMastery:mastery,reviewAnimation,reviewAnimationTime,dirX:1};
            const before=JSON.stringify(actor);
            ctx.clearRect(0,0,160,160);drawSummonAsset(ctx,actor,{},80,128);
            check(before===JSON.stringify(actor),'Art must not mutate summon');
            const pixels=ctx.getImageData(0,0,160,160).data;
            if(kind==='nymph'){
              mirrorCtx.clearRect(0,0,160,160);
              drawSummonAsset(mirrorCtx,{...actor,dirX:-1},{},80,128);
              const left=mirrorCtx.getImageData(0,0,160,160).data;
              for(let y=0;y<160;y++)for(let x=0;x<160;x++)for(let channel=0;channel<4;channel++){
                check(left[(y*160+x)*4+channel]===pixels[(y*160+159-x)*4+channel],`${name} stage ${tier+1} frame ${frame} facing registration`);
              }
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
          check(hashes.size===6,`${name} stage ${tier+1} has a duplicate pose`);
        }
      }
      check(variants.size===45,'All family, morph and mastery silhouettes must have distinct artwork');
      const ids=['hydromancy_reef_pact','hydromancy_nymph_pact'];
      const icons=ids.map(id=>skillTreeIconMarkup(SKILL_TREE_NODES[id]));
      check(icons.every(icon=>icon.includes('combat-icons/'))&&icons[0]!==icons[1],'Pacts need separate icons');
      const iconsHost=document.createElement('div');iconsHost.innerHTML=icons.join('');
      await Promise.all([...iconsHost.querySelectorAll('img')].map(img=>img.decode()));
      for(const [i,id] of ids.entries()){
        const node=getSkillTreeLayout('hydromancy').nodes.find(n=>n.id===id);
        check(node.mutuallyExclusiveWith.includes(ids[1-i]),'Skill tree must display the paired branch');
        const base=getAbilityById(node.unlocksAbility);
        for(const morph of ['sunken','cryomancer']){
          const form=resolveAbilityMorph({classId:'waverider'},base,morph);
          check(form.summonType===base.summonType&&abilitySummary(form)===form.desc,'Morph tooltip describes the summoned form');
        }
      }
      return {frames,forms:variants.size,sheet:capture?collage.toDataURL():null};
    },!!process.env.RUNALIS_WAVERIDER_REVIEW);
    assert.deepEqual(errors,[]);
    assert.equal(result.frames,270);
    assert.equal(result.forms,45);
    if(result.sheet)await writeFile(process.env.RUNALIS_WAVERIDER_REVIEW,Buffer.from(result.sheet.split(',')[1],'base64'));
    console.log(`PASS ${engine.name()} ${result.frames} runtime art crops, 90 mirrored nymph poses, ${result.forms} independent forms and stages, matching icons and tooltips`);
  } finally { await browser.close(); }
}

(async()=>{for(const mode of modes)await verify(mode);})().catch(error=>{console.error(error);process.exitCode=1;});
