const {creatorTestOrigin,classRow,chooseCreatorClass,listCreatorClasses}=require('./creator-browser-controls.cjs');
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const out='docs/creator-class-information';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true}),errors=[],report=[];
 try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}});page.on('pageerror',e=>errors.push(e.message));
 await page.goto(creatorTestOrigin+'/creator-lab.html');await page.waitForSelector(classRow);
 await page.evaluate(async()=>{
  window.creatorInfoReview={creator:await import('/src/characterCreator.js'),data:await import('/src/subclassData.js'),morph:await import('/src/abilityMorphSystem.js')};
  const r=creatorInfoReview,o=document.querySelector('#characterCreatorOverlay');r.game=o.__runalisGame;
  r.creator.closeCharacterCreator();r.game.player.hiddenClassUnlocks={eldritch:true};r.creator.openCharacterCreator(r.game);
  r.baseline=JSON.stringify(r.game.player);
  const l=document.createElement('link');l.rel='stylesheet';l.href='/lexicon.css';document.head.append(l);
 });
 await page.waitForFunction(()=>[...document.styleSheets].some(s=>s.href?.includes('creator-class-information.css')));
 await page.waitForTimeout(150);
 const palette=await page.evaluate(async()=>{
  const {creator,game}=creatorInfoReview;
  const {APPEARANCE_SHADES}=await import('/src/appearancePalette.js');
  const {normalizeProfileSave}=await import('/src/saveProfiles.js');
  const overlay=document.querySelector('#characterCreatorOverlay');
  const fields={skinColor:'skinColors',hairColor:'hairColors',eyeColor:'eyeColors',shirtColor:'shirtColors',pantsColor:'pantsColors',bootColor:'bootColors'};
  for(const [field,group] of Object.entries(fields)){
   const options=creator.CHARACTER_CREATOR_OPTIONS[group],seen=new Map();
   for(let i=0;i<options.length;i++){
    const row=overlay.querySelector(`[data-creator-field="${field}"]`),draft=overlay.__creatorWorkingAppearance;
    seen.set(draft[field],row.querySelector('strong i').style.getPropertyValue('--swatch'));
    row.querySelector('[data-creator-next]').click();
   }
   if(seen.size!==options.length||APPEARANCE_SHADES.some(shade=>seen.get(shade.id)!==shade.value))throw Error('Invalid colour cycle for '+field);
   if(field==='eyeColor'&&seen.has('red'))throw Error('Red remains selectable');
  }
  const appearance={...game.player.appearance,eyeColor:'mulberryPink',skinColor:'petalPink',hairColor:'heatherPurple',
    shirtColor:'paleAquamarine',pantsColor:'amethystPurple',bootColor:'deepAquamarine'};
  const copy=structuredClone(game.player);
  creator.applyAppearanceToPlayer(copy,appearance);
  const saved=normalizeProfileSave(JSON.parse(JSON.stringify(copy)));
  creator.applyAppearanceToPlayer(saved,creator.ensurePlayerAppearance(saved));
  if(JSON.stringify(creator.getAppearanceColors(saved.appearance))!==JSON.stringify(creator.getAppearanceColors(appearance)))throw Error('New shades did not survive reload');
  const legacy=structuredClone(copy);legacy.classId='gravecaller';legacy.appearance.eyeColor='red';
  creator.applyAppearanceToPlayer(legacy,creator.ensurePlayerAppearance(legacy));
  if(legacy.eyeColor!=='#e34b56')throw Error('Existing red eyes changed on load');
  creator.closeCharacterCreator();creator.openCharacterCreator({...game,player:legacy});
  const eyes=()=>overlay.querySelector('[data-creator-field="eyeColor"]');
  if(!eyes().getAttribute('aria-label').includes('Legacy eye colour'))throw Error('Legacy red eye draft changed unprompted');
  eyes().querySelector('[data-creator-prev]').click();
  if(overlay.__creatorWorkingAppearance.eyeColor!=='paleAquamarine')throw Error('Legacy eyes cannot cycle into the current palette');
  creator.closeCharacterCreator();creator.openCharacterCreator(game);
  return {fields:Object.keys(fields).length,shades:APPEARANCE_SHADES.length};
 });
 assert.deepEqual(palette,{fields:6,shades:6});
 console.log('PASS six new shades in every existing colour selector, appearance save round trip, and legacy red eye rendering with the option removed');
 const classes=await listCreatorClasses(page);
 for(const id of classes){
  await chooseCreatorClass(page,id);
  const result=await page.evaluate(id=>{
   const r=creatorInfoReview,root=document.querySelector('[data-creator-class-detail]');
   const cards=[...root.querySelectorAll('[data-creator-morph-theme]')];
   const rgb=c=>(c.match(/[\d.]+/g)||[]).slice(0,3).map(v=>Number(v)*(c.startsWith('color(srgb')?255:1));
   const luminance=c=>rgb(c).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
   const text=[...root.querySelectorAll('p,h2,h3,h4,small,.creator-insight-mastery-badge')].filter(e=>!e.closest('details'));
   const contrasts=text.map(e=>{
    const color=getComputedStyle(e).color;let bg=e;
    while(bg&&getComputedStyle(bg).backgroundColor==='rgba(0, 0, 0, 0)')bg=bg.parentElement;
    const background=getComputedStyle(bg||root).backgroundColor;
    const [a,b]=[luminance(color),luminance(background)].sort((a,b)=>b-a);
    return {text:e.textContent.trim(),ratio:(a+.05)/(b+.05),size:parseFloat(getComputedStyle(e).fontSize)};
   });
   return {id,expected:r.data.CLASS_SUBCLASSES[id]||[],actual:cards.map(c=>c.dataset.creatorMorphTheme),
    names:cards.map(c=>c.querySelector('h4').textContent),levels:cards.map(c=>c.querySelector('.creator-insight-mastery-badge').textContent),
    expectedLevels:r.morph.MORPH_MASTERY_LEVELS,copy:root.innerText,
    minContrast:Math.min(...contrasts.map(c=>c.ratio)),poorContrast:contrasts.filter(c=>c.ratio<4.5),
    minimumBodySize:Math.min(...[...root.querySelectorAll('.creator-insight-dossier p:not(.creator-insight-morph-explainer)')].map(e=>parseFloat(getComputedStyle(e).fontSize))),
    playerUntouched:JSON.stringify(r.game.player)===r.baseline};
  },id);
  assert.deepEqual(result.actual,result.expected);assert(result.playerUntouched);
  assert(result.minimumBodySize>=14);assert.deepEqual(result.poorContrast,[],id+' unreadable text');
  assert.match(result.copy,/Starts with/);assert.match(result.copy,/25% XP/);assert.doesNotMatch(result.copy,/undefined|NaN|chosen grave doctrine/);
  if(result.actual.length){assert.match(result.copy,/Each skill's mastery/);assert.match(result.copy,/Abilities/);assert.deepEqual(result.levels,result.expectedLevels.map(n=>'Mastery '+n));}
  else assert.match(result.copy,/No subclass morphs/);
  await page.screenshot({path:`${out}/${id}-1920.png`});report.push(result);
 }
 const layouts=[];
 for(const [width,height]of [[1920,1080],[1440,900],[1366,768],[1280,720],[800,600],[640,360]]){
  await page.setViewportSize({width,height});
  for(const id of classes){
   await chooseCreatorClass(page,id);await page.waitForTimeout(30);
   const layout=await page.evaluate(()=>{
    const o=document.querySelector('#characterCreatorOverlay'),sheet=o.querySelector('.creator-insight-dossier'),footer=o.querySelector('.creator-actions'),pane=o.querySelector('.creator-details');
    const a=footer.getBoundingClientRect(),b=pane.getBoundingClientRect(),c=sheet.getBoundingClientRect(),header=o.querySelector('.creator-insight-dossier-header').getBoundingClientRect(),clipped=[];
    const walker=document.createTreeWalker(sheet,NodeFilter.SHOW_TEXT);
    for(let node=walker.nextNode();node;node=walker.nextNode()){
     if(!node.textContent.trim()||node.parentElement.closest('svg'))continue;
     const range=document.createRange();range.selectNodeContents(node);
     for(const r of range.getClientRects())if(r.top<header.bottom-1||r.bottom>b.bottom+1||r.left<c.left-1||r.right>c.right+1)clipped.push({text:node.textContent.trim(),rect:r.toJSON(),sheet:c.toJSON()});
    }
    return {scrollHeight:sheet.scrollHeight,height:sheet.clientHeight,scrollWidth:sheet.scrollWidth,width:sheet.clientWidth,noScroll:sheet.scrollHeight<=sheet.clientHeight+2&&sheet.scrollWidth<=sheet.clientWidth+2,
     footerFits:a.bottom<=innerHeight+1&&a.top>=0,bodySize:parseFloat(getComputedStyle(sheet.querySelector('p')).fontSize),clipped,
     cards:[...sheet.querySelectorAll('[data-creator-morph-theme]')].map(c=>c.dataset.creatorMorphTheme),
     selected:o.__creatorWorkingState.classId,playerUntouched:JSON.stringify(creatorInfoReview.game.player)===creatorInfoReview.baseline};
   });
   if(layout.clipped.length||!layout.noScroll){await page.screenshot({path:`${out}/${id}-${width}-overflow.png`});console.log(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('.creator-details > *, .creator-insight-core-info > *, .creator-insight-morph-overview > *')].map(e=>({class:e.className,y:e.getBoundingClientRect().y,height:e.getBoundingClientRect().height})))));}
   assert.deepEqual(layout.clipped,[],id+' clipped text '+width+'x'+height);
   assert(layout.noScroll&&layout.footerFits,id+' requires scrolling at '+width+' '+JSON.stringify(layout));
   assert(layout.bodySize>=(height>650&&width>1030?14:11));assert(layout.playerUntouched);assert.equal(layout.selected,id);
   layouts.push({width,height,id,...layout});
   if(id==='waverider'||id==='gravecaller')await page.screenshot({path:`${out}/${id}-${width}.png`});
  }
  await page.locator(classRow).focus();
  const reachable=await page.evaluate(classes=>{
   const select=creatorInfoReview.creator.handleCharacterCreatorControllerInput;
   const overlay=document.querySelector('#characterCreatorOverlay');
   const ids=new Set();
   for(const id of classes){
    select({rightPressed:true});
    ids.add(overlay.__creatorWorkingState.classId);
   }
   return [...ids];
  },classes);
  assert.equal(reachable.length,classes.length,'Controller cannot reach every class at '+width);

 }
 assert.deepEqual(errors,[]);
 fs.writeFileSync(`${out}/verification.json`,JSON.stringify({classes:report,layouts,viewports:6,errors},null,2));
 console.log(`PASS: all ${classes.length} selectable classes fit on one page at six sizes (${layouts.length} layouts), no clipped text or scrolling, text contrast >=4.5:1, controller cycling, unchanged player state and unified layout.`);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});


