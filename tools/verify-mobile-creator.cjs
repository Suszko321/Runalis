const {chromium,webkit,devices}=require(process.env.RUNALIS_NODE_MODULES ? require('node:path').join(process.env.RUNALIS_NODE_MODULES, 'playwright') : 'playwright');
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const root=path.resolve(__dirname,'..');
const origin='http://runalis-creator.test';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.json':'application/json','.svg':'image/svg+xml','.mp3':'audio/mpeg','.woff2':'font/woff2'};

async function pageFor(browser,settings,errors){
 const page=await browser.newPage(settings);
 page.on('pageerror',error=>errors.push(error.message));
 await page.route(origin+'/**',route=>{
  const pathname=new URL(route.request().url()).pathname;
  const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
  return route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
 });
 return page;
}
const row=(page,id)=>page.locator('[data-creator-field="'+id+'"]');
const value=(page,id)=>row(page,id).locator('strong').innerText();
function next(page,id,touch=false){
 const button=row(page,id).getByRole('button',{name:/Next/});
 return touch ? button.tap() : button.click();
}
async function verifyGallery(browser,settings,errors,mobile){
 const page=await pageFor(browser,settings,errors);
 await page.goto(origin+'/creator-lab.html');
 await page.waitForFunction(()=>[...document.styleSheets].some(sheet=>sheet.href?.endsWith('creator-class-information.css')));
 if(mobile){
  await page.addStyleTag({url:origin+'/mobile-controls.css'});
  await page.evaluate(()=>document.body.classList.add('mobile-input'));
 }
 const dimensions=await page.evaluate(()=>{
  const r=s=>document.querySelector(s).getBoundingClientRect();
  const panels=['.creator-details','.creator-stage','.creator-controls'].map(r);
  const content=document.querySelector('.creator-fields');
  return {viewport:[innerWidth,innerHeight], panelHeights:['#characterCreatorOverlay','.creator-unified','.creator-heading','.creator-controls','.creator-actions'].map(s=>[s,Math.round(r(s).height)]),fieldHeight:content.clientHeight, fieldScroll:content.scrollHeight, rows:[...content.children].map(e=>[e.className,Math.round(e.getBoundingClientRect().height)]), columns:panels[0].right<=panels[1].left&&panels[1].right<=panels[2].left,
   portrait:innerHeight>innerWidth, overflowing:[...document.querySelectorAll('.creator-columns > *, .creator-control,.creator-actions')].some(e=>e.scrollWidth>e.clientWidth+2),
   buttonsFit:r('.creator-actions').bottom<=innerHeight+1, fieldsFit:content.scrollHeight<=content.clientHeight+2};
 });
 assert(!dimensions.overflowing);
 if(!dimensions.portrait){
  if(!dimensions.fieldsFit&&process.env.RUNALIS_CREATOR_PREVIEW)await page.screenshot({path:path.join(process.env.RUNALIS_CREATOR_PREVIEW,'layout-failure.png')});
  assert(dimensions.columns&&dimensions.buttonsFit,JSON.stringify(dimensions));
  if(!mobile)assert(dimensions.fieldsFit,JSON.stringify(dimensions));
 }
 assert.equal(await page.getByRole('heading',{name:'Character Creator'}).count(),1);
 assert.equal(await page.locator('[data-creator-row]').count(),10);
 assert.equal(await value(page,'subclass'),'Original');
 assert.equal(await row(page,'subclass').locator('svg').count(),1);
 assert.equal(await row(page,'class').evaluate(control=>control.nextElementSibling?.dataset.creatorField),'subclass');
 assert.equal(await page.locator('[data-creator-proceed],[data-creator-field="faceStyle"],[data-creator-field="facialHair"],[data-creator-field="accentColor"],.creator-step-badge').count(),0);

 const name=page.locator('[data-creator-name]');
 await name.fill('Mara of Orrakai');
 const classes=[];
 for(let i=0;i<5;i++){
  classes.push(await value(page,'class'));
  const result=await page.evaluate(async()=>{
   const root=document.querySelector('#characterCreatorOverlay'), id=root.__creatorWorkingState.classId;
   const {CLASS_SUBCLASSES}=await import('/src/subclassData.js');
   const panel=root.querySelector('[data-creator-class-detail]');
   return {id,expected:CLASS_SUBCLASSES[id]||[],shown:[...panel.querySelectorAll('[data-creator-morph-theme]')].map(e=>e.dataset.creatorMorphTheme),
    copy:panel.innerText,demo:root.__creatorDemo.classId,uncommitted:!root.__runalisGame.player.classId};
  });
  assert.equal(result.demo,result.id);
  assert(result.uncommitted);
  assert.deepEqual(result.shown,result.expected);
  assert.match(result.copy,/First Core Skill.*Lv 2/);
  assert.match(result.copy,/Strengths/);
  assert.match(result.copy,/Tradeoffs/);
  await next(page,'class',mobile);
 }
 assert.equal(new Set(classes).size,5);
 assert(!classes.includes('Lightbringer')&&!classes.includes('Princess')&&!classes.includes('Eldritch')&&!classes.includes('Classless'));
 assert.equal(await value(page,'class'),classes[0]);
 assert.equal(await value(page,'hairStyle'),'Short');
 await next(page,'hairStyle',mobile);
 assert.equal(await value(page,'hairStyle'),'Shaved');
 await next(page,'bodyType',mobile);
 assert.equal(await value(page,'hairStyle'),'Tied');
 await next(page,'hairStyle',mobile);
 assert.equal(await value(page,'hairStyle'),'Long');
 await next(page,'bodyType',mobile);
 assert.equal(await value(page,'hairStyle'),'Short');
 const draftName='Mara of Orrakai ';
 await name.fill(draftName);
 for(let i=0;i<12;i++){
  await page.getByRole('button',{name:'Random Look'}).click();
  assert.equal(await name.inputValue(),draftName);
  assert.equal(await value(page,'class'),classes[0]);
  assert((await value(page,'bodyType')==='Male'?['Short','Shaved']:['Tied','Long']).includes(await value(page,'hairStyle')));
 }
 if(!mobile){
  await page.evaluate(async()=>{
   const {handleCharacterCreatorControllerInput}=await import('/src/characterCreator.js');
   document.querySelector('[data-creator-field="class"]').focus();
   handleCharacterCreatorControllerInput({rightPressed:true});
   handleCharacterCreatorControllerInput({downPressed:true});
   if(document.activeElement.dataset.creatorField!=='subclass')throw Error('Controller could not reach Subclass below Class');
   handleCharacterCreatorControllerInput({rightPressed:true});
   for(let i=0;i<8;i++)handleCharacterCreatorControllerInput({downPressed:true});
   if(document.activeElement.dataset.creatorField!=='bootColor')throw Error('Controller could not reach Boots');
  });
  assert.equal(await value(page,'class'),classes[1]);
  assert.equal(await value(page,'subclass'),'Fae');
  await row(page,'subclass').press('ArrowRight');
  assert.equal(await value(page,'subclass'),'Petalknight');
  assert.match(await page.locator('[data-creator-morph-theme="petalknight"]').innerText(),/guards.+reflects/);
  await next(page,'class');
  assert.equal(await value(page,'subclass'),'Original');
 }else{
  await next(page,'subclass',true);
  assert.equal(await value(page,'subclass'),'Acolyte');
  assert.equal(await page.getByText('Gather Soul Fragments to heal allies and command undead.',{exact:true}).filter({visible:true}).count(),1);
  await next(page,'class',true);
  assert.equal(await value(page,'subclass'),'Original');
 }
 const output=process.env.RUNALIS_CREATOR_PREVIEW;
 if(output){
  fs.mkdirSync(output,{recursive:true});
  if(!mobile){
   while(await value(page,'class')!=='Gravecaller')await next(page,'class');
  }
  await page.waitForTimeout(1250);
  await page.screenshot({path:path.join(output,'creator-'+settings.viewport.width+'.png')});
 }
 await page.locator('[data-creator-code-input]').fill('incorrect');
 await page.getByRole('button',{name:'Unlock',exact:true}).click();
 assert.match(await page.locator('[data-creator-code-status]').innerText(),/does not answer/);
 const source=fs.readFileSync(path.join(root,'src/characterCreator.js'),'utf8');
 const code=source.match(/CREATOR_SECRET_CODE = '([^']+)'/)[1];
 await page.locator('[data-creator-code-input]').fill(code);
 await page.locator('[data-creator-code-input]').press('Enter');
 assert.equal(await value(page,'class'),'Eldritch');
 assert.equal(await row(page,'subclass').count(),0);
 assert(await page.evaluate(()=>document.querySelector('#characterCreatorOverlay').__runalisGame.player.hiddenClassUnlocks.eldritch));
 await next(page,'class',mobile);
 assert.notEqual(await value(page,'class'),'Eldritch');
 await page.locator('[data-creator-code-input]').fill('Princess');
 const unlock=page.getByRole('button',{name:'Unlock',exact:true});
 await (mobile ? unlock.tap() : unlock.click());
 assert.equal(await value(page,'class'),'Princess');
 assert.equal(await value(page,'subclass'),'Fae');
 assert(await row(page,'subclass').getByRole('button',{name:'Next Subclass'}).isDisabled());
 assert.match(await page.locator('[data-creator-class-detail]').innerText(),/Ready when learned/);
 assert.equal(await page.locator('#characterCreatorOverlay').evaluate(node=>node.__creatorDemo.classId),'princess');
 await page.getByRole('button',{name:'Back',exact:true}).click();
 assert.equal(await page.locator('#characterCreatorOverlay.active').count(),0);
 await page.close();
}

async function verifyNewGame(browser,errors,princess=false,settings={viewport:{width:1280,height:720}}){
 const page=await pageFor(browser,settings,errors);
 await page.goto(origin+'/');
 await page.locator('#createProfileBtn').click();
 await page.locator('#characterCreatorOverlay.active').waitFor();
 await page.getByRole('button',{name:'Back',exact:true}).click();
 await page.locator('#createProfileBtn').waitFor();
 await page.locator('#createProfileBtn').click();
 await page.locator('#characterCreatorOverlay.active').waitFor();
 if(princess){
  await page.locator('[data-creator-code-input]').fill('Princess');
  await page.getByRole('button',{name:'Unlock',exact:true}).click();
  await page.getByRole('button',{name:'Back',exact:true}).click();
  await page.reload();
  await page.locator('#createProfileBtn').click();
 }
 await next(page,'class');
 if(princess){
  await next(page,'class');
  assert.equal(await value(page,'class'),'Princess');
 }else{
  await next(page,'subclass',!!settings.hasTouch);
  assert.equal(await value(page,'subclass'),'Fae');
 }
 await page.locator('[data-creator-name]').fill('Unified Hero');
 await next(page,'bodyType');
 await page.locator('#characterCreatorOverlay').evaluate(overlay=>{window.creatorTestGame=overlay.__runalisGame;});
 await page.getByRole('button',{name:'Start Game'}).click();
 await page.waitForFunction(()=>document.querySelector('#caravanCinematic'));
 const saved=await page.evaluate(async()=>{
  const g=window.creatorTestGame;
  const {readProfiles}=await import('/src/gameSave.js');
  const p=readProfiles()[g.profileId]?.state?.player;
  return {classId:g.player.classId,className:g.player.className,variant:p?.classVariant||null,startingSubclass:p?.startingSubclass||null,name:g.player.name,hair:g.player.hairStyle,stored:p?.name,storedClass:p?.classId,
   face:g.player.appearance.faceStyle,facialHair:g.player.appearance.facialHair,accent:g.player.appearance.accentColor};
 });
 assert.deepEqual(saved,{classId:'thornbinder',className:princess?'Princess':'Thornbinder',variant:princess?'princess':null,startingSubclass:princess?null:'fae',name:'Unified Hero',hair:'tied',stored:'Unified Hero',storedClass:'thornbinder',face:'balanced',facialHair:'none',accent:'brass'});
 await page.evaluate(async()=>{
  const {openCharacterCreator}=await import('/src/characterCreator.js');
  openCharacterCreator(window.creatorTestGame);
 });
 assert(await row(page,'class').getByRole('button',{name:'Next Class'}).isDisabled());
 assert.equal(await value(page,'class'),princess?'Princess':'Thornbinder');
 assert.equal(await value(page,'subclass'),'Fae');
 await row(page,'subclass').press('ArrowRight');
 assert.equal(await value(page,'subclass'),'Fae');
 assert(await page.getByRole('button',{name:'Save Appearance'}).isVisible());
 await page.close();
}

(async()=>{
 const errors=[];
 const edge=await chromium.launch({channel:'msedge',headless:true});
 try{
  await verifyGallery(edge,{viewport:{width:1280,height:590}},errors,false);
  await verifyNewGame(edge,errors);
  await verifyNewGame(edge,errors,true);
 }finally{await edge.close();}
 const mobile=await webkit.launch({headless:true});
 try{
  await verifyNewGame(mobile,errors,true,{...devices['iPhone 13'],viewport:{width:844,height:390}});
  await verifyNewGame(mobile,errors,false,{...devices['iPhone 13'],viewport:{width:844,height:390}});
  assert.deepEqual(errors,[]);
  console.log('PASS Princess unlock, class cycling, persistence, caravan creation and locked appearance editing in Edge and mobile WebKit.');
  for(const [width,height] of [[844,390],[640,360],[390,844]])await verifyGallery(mobile,{...devices['iPhone 13'],viewport:{width,height}},errors,true);
 }finally{await mobile.close();}
 assert.deepEqual(errors,[]);
 console.log('PASS desktop and mobile creator layout, all class details, preview timelines, controller reachability, unlock code, hair rules, random looks, menu return, caravan launch and saved player.');
})().catch(error=>{console.error(error);process.exitCode=1;});
