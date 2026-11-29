const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.RUNALIS_NODE_MODULES+'/playwright');

(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try {
    const page=await browser.newPage();
    await page.route('http://score.test/**',async route=>{
      const file=new URL(route.request().url()).pathname.slice(1);
      if(file==='')return route.fulfill({contentType:'text/html',body:'<!doctype html>'});
      if(!['audioSystem.js','journeyMusic.js'].includes(file))return route.abort();
      return route.fulfill({contentType:'text/javascript',path:path.join(__dirname,'../src',file)});
    });
    await page.goto('http://score.test/');
    const result=await page.evaluate(async saveAudio=>{
      const {createAudioSystem,classifyAdaptiveMusicThreats}=await import('/audioSystem.js');
      const mixer=createAudioSystem(), rate=24000, length=48;
      const ctx=new OfflineAudioContext(2,length*rate,rate);
      // Offline rendering suspends at each frame checkpoint. The production
      // scheduler can enqueue audio at that exact time just as on a running device.
      mixer.ctx=new Proxy(ctx,{get(target,key){
        if(key==='state')return 'running';
        const value=target[key];
        return typeof value==='function'?value.bind(target):value;
      }});
      mixer.unlocked=true;
      mixer.musicGain=ctx.createGain();
      const master=ctx.createGain();master.gain.value=.5;
      mixer.musicGain.connect(master);master.connect(ctx.destination);
      mixer.noiseBuffer=ctx.createBuffer(1,rate*.6,rate);
      const noise=mixer.noiseBuffer.getChannelData(0);let seed=77;
      for(let i=0;i<noise.length;i++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;noise[i]=seed/2147483648-1;}
      const voices=[],transitions=[];
      const note=mixer.scoreNote.bind(mixer);
      mixer.scoreNote=(voice,pitch,at,duration,volume)=>{
        voices.push({voice,at,mode:mixer.musicMode});note(voice,pitch,at,duration,volume);
      };
      const party=[{x:0,y:0,hp:100}],enemy={x:70,y:0,hp:10};
      for(const flags of [{friendly:true},{trainingDummy:true},{returningHome:true},{dormant:true},{dead:true}]){
        if(classifyAdaptiveMusicThreats([{...enemy,aggro:1,...flags}],party,1).combat)throw Error('False danger cue');
      }
      if(!classifyAdaptiveMusicThreats([{...enemy,hasDetectedPlayer:true}],party,1).combat)throw Error('Missed detection cue');
      function frame(t){
        enemy.aggro=t>=28&&t<38?1:0;
        const flags=classifyAdaptiveMusicThreats([enemy],party,t);
        const prev=mixer.musicMode;
        mixer.updateMusic({...flags,paused:t>=44});
        if(mixer.musicMode!==prev)transitions.push({mode:mixer.musicMode,time:t,step:mixer.musicStep});
      }
      frame(0);
      const checkpoints=[];
      for(let t=.25;t<length;t+=.25){
        checkpoints.push(ctx.suspend(t).then(()=>{frame(t);return ctx.resume();}));
      }
      // Each suspend promise resumes the same render. No real-time sleeps needed.
      const buffer=await ctx.startRendering();
      await Promise.all(checkpoints);
      const left=buffer.getChannelData(0),right=buffer.getChannelData(1);
      const rms=(start,end)=>{
        let energy=0;for(let i=start*rate;i<end*rate;i++)energy+=left[i]*left[i];
        return Math.sqrt(energy/((end-start)*rate));
      };
      let peak=0;
      for(let i=0;i<left.length;i++)peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
      const summary={transitions,opening:rms(0,3),developed:rms(19,27),danger:rms(29,37),
        paused:rms(47,48),peak,firstDrum:voices.find(n=>n.voice==='drum'&&n.mode==='combat')?.at,
        firstFlute:voices.find(n=>n.voice==='flute')?.at};
      if(!saveAudio)return {summary};
      const bytes=new Uint8Array(44+left.length*4),view=new DataView(bytes.buffer);
      for(const [at,id] of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']])for(let i=0;i<4;i++)bytes[at+i]=id.charCodeAt(i);
      view.setUint32(4,bytes.length-8,true);view.setUint32(16,16,true);
      view.setUint16(20,1,true);view.setUint16(22,2,true);view.setUint32(24,rate,true);
      view.setUint32(28,rate*4,true);view.setUint16(32,4,true);view.setUint16(34,16,true);view.setUint32(40,bytes.length-44,true);
      for(let i=0;i<left.length;i++){view.setInt16(44+i*4,left[i]*32767,true);view.setInt16(46+i*4,right[i]*32767,true);}
      const base64=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob([bytes]));});
      return {summary,base64};
    },!!process.argv[2]);
    const s=result.summary;
    assert.deepEqual(s.transitions.map(t=>t.mode),['explore','combat','explore']);
    assert(s.transitions[2].step>12,'return to the developed exploration theme');
    assert(s.firstFlute>3 && s.firstDrum>=28 && s.firstDrum<28.1);
    assert(s.developed>s.opening*1.25 && s.danger>s.opening && s.peak<.95 && s.paused<.00001);
    if(result.base64)fs.writeFileSync(process.argv[2],Buffer.from(result.base64,'base64'));
    console.log(s);
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
