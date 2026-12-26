// Use an isolated profile. Tap the real voice path and inspect its decoded
// output, independent of the system speaker volume or attached hardware.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const site=(process.argv[2]||process.env.RUNALIS_URL||'http://127.0.0.1:8768').replace(/\/$/,'')+'/';
async function check(browser,mobile){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:760},isMobile:mobile,hasTouch:mobile});
  const errors=[],clips=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.url().includes('/assets/voices/'))clips.push([r.status(),r.url().split('/').pop()]);});
  await page.goto(site,{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>document.querySelector('#profileList')?.childElementCount>0,null,{timeout:90000});
  const prompt=page.locator('#homeScreenPrompt [data-home-screen-continue]');
  if(await prompt.isVisible())await prompt.click();
  await page.locator('#mainMenu:not([inert]) #newGameBtn').waitFor({timeout:30000});
  const version=await page.locator('meta[name="runalis-release"]').getAttribute('content');
  if(process.argv[3])assert.equal(version,process.argv[3]);
  assert.equal(clips.length,0,'Voice assets must not be preloaded');
  await page.evaluate(async version=>{
    const mod=name=>import('./src/'+name+'.js'+(version==='development'?'':'?v='+version));
    const [system,voices,mixer,opening,player,cast,index]=await Promise.all(
      ['dialogueSystem','dialogueVoice','audioSystem','act1OpeningSystem','player','voiceCast','voiceIndex'].map(mod));
    const world=opening.createMaraHouseWorld(),mara=world.objects.find(n=>n.npcId==='maraVell');
    const actor=player.createPlayer('Voice review');
    const state=system.createDialogueState();
    const audio=mixer.createAudioSystem();
    const review=window.review={system,voices,world,mara,actor,state,audio,cast,index};
    const button=document.createElement('button');
    button.id='speakMara';
    button.setAttribute('style','position:fixed;top:5px;left:5px;z-index:2147483647;padding:20px;');
    button.textContent='Speak';
    document.body.append(button);
    button.onclick=()=>{
      audio.unlock();
      const tap=review.tap=audio.ctx.createAnalyser();
      tap.fftSize=2048;
      audio.master.connect(tap);
      system.openDialogue(state,mara,actor,world);
    };
  },version);
  await page.locator('#speakMara').click();
  await page.waitForFunction(()=>{
    const {tap,audio}=review;
    if(!tap||audio.musicDuck.gain.value>.8)return false;
    const samples=new Float32Array(tap.fftSize);
    tap.getFloatTimeDomainData(samples);
    return samples.some(n=>Math.abs(n)>.012);
  },null,{timeout:14000});
  const result=await page.evaluate(()=>{
    const {system,voices,world,mara,actor,state,audio,cast,index}=review;
    const current=()=>cast.voiceLine(state.speakerId,state.speakerName,state.fullText);
    const first=current().key;
    if(!voices.isSpeaking(state)||!index.recordings.has(first))throw Error('No Mara clip');
    for(let i=0;i<8;i++)system.updateDialogue(state,10);
    const save=JSON.parse(JSON.stringify(system.serializeDialogueState(state)));
    if(!save.lineComplete)throw Error('Reveal failed');
    const option=state.options.findIndex(o=>o.response&&!o.disabled);
    if(option<0||!system.chooseDialogueOption(state,actor,world,option))throw Error('No reply');
    if(state.speakerId!=='player'||voices.isSpeaking(state))throw Error('Player answer voiced');
    for(let i=0;i<12&&state.speakerId==='player';i++){
      system.updateDialogue(state,10);
      system.updateDialogueInput(state,{confirmPressed:true,confirmHeld:false},actor,world);
    }
    if(!voices.isSpeaking(state)||!index.recordings.has(current().key))throw Error('No NPC reply');
    review.save=save;
    return {first,next:current().key,speaker:state.speakerName};
  });
  await page.waitForFunction(()=>review.audio.musicDuck.gain.value<.65&&review.voices.isSpeaking(review.state));
  await page.waitForTimeout(550);
  await page.evaluate(()=>{
    const {system,voices,world,mara,actor,state,save}=review;
    system.closeDialogue(state,{immediate:true});
    if(voices.isSpeaking(state))throw Error('Playback after close');
    system.restoreDialogueState(state,save,actor,world);
    if(voices.isSpeaking(state))throw Error('Completed line replayed');
    voices.setDialogueVolume(0);
    system.openDialogue(state,mara,actor,world);
    if(voices.isSpeaking(state))throw Error('Mute failed');
    system.closeDialogue(state,{immediate:true});
  });
  await page.waitForFunction(()=>review.audio.musicDuck.gain.value>.96);
  assert.deepEqual(clips,[[200,result.first+'.mp3'],[200,result.next+'.mp3']]);
  assert.deepEqual(errors,[]);
  console.log('PASS',mobile?'mobile':'desktop',version,result.speaker,result.first,result.next);
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.RUNALIS_BROWSER||'msedge',headless:true});
  try{for(const mobile of [false,true])await check(browser,mobile);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
