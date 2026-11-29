const assert = require('node:assert/strict');
const {chromium} = require(process.env.RUNALIS_NODE_MODULES + '/playwright');

(async () => {
  const browser = await chromium.launch({channel:'msedge',headless:true});
  try {
    const page = await browser.newPage();
    await page.route('**/feedback-test', route => route.fulfill({contentType:'text/html',body:'<!doctype html>'}));
    await page.goto((process.env.RUNALIS_PREVIEW_URL || 'http://127.0.0.1:8768')+'/feedback-test');
    const summary = await page.evaluate(async () => {
      const {ABILITIES} = await import('/src/data.js');
      const {CLASS_SUBCLASSES} = await import('/src/subclassData.js');
      const {VAMPIRE_MORPHS} = await import('/src/vampireData.js');
      const {resolveAbilityMorph} = await import('/src/subclassVariants.js');
      const {skillFeedback} = await import('/src/skillFeedback.js');
      const {drawWorldEffects} = await import('/src/combatVisualsRenderer.js');
      const {playAbilityAudioEvent} = await import('/src/abilityAudio.js');
      const {createAudioSystem} = await import('/src/audioSystem.js');
      const mixer = createAudioSystem(), canvas = document.createElement('canvas');
      canvas.width = canvas.height = 144;
      const ctx = canvas.getContext('2d',{willReadFrequently:true});
      async function renderSound(stage,ability,level=0) {
        const audio = new OfflineAudioContext(1,10000,24000);
        mixer.ctx = audio;
        mixer.sfxGain = audio.createGain();
        mixer.sfxGain.connect(audio.destination);
        mixer.noiseBuffer = audio.createBuffer(1,12000,24000);
        const noise = mixer.noiseBuffer.getChannelData(0);
        for(let i=0;i<noise.length;i++)noise[i]=Math.sin(i*i*.37);
        mixer.unlock = () => true;
        mixer.lastSfx.clear();
        playAbilityAudioEvent(stage,ability,{level});
        const pcm = (await audio.startRendering()).getChannelData(0);
        let peak = 0, hash = 2166136261;
        for (const v of pcm) {
          peak = Math.max(peak,Math.abs(v));
          hash = Math.imul(hash ^ Math.round(v*32767),16777619);
        }
        if (!(peak>.001 && peak<1)) throw Error('Invalid '+stage+' audio '+ability.name);
        return hash;
      }
      let forms = 0;
      for (const base of ABILITIES) {
        const images = new Set(), sounds = new Set();
        const choices = CLASS_SUBCLASSES[base.classId] || VAMPIRE_MORPHS[base.id] || [];
        for (const choice of [null,...choices]) {
          const a = resolveAbilityMorph({classId:base.classId},base,choice);
          const {motion,material} = skillFeedback(a);
          ctx.clearRect(0,0,144,144);
          const effect = {kind:'abilityPresentation',abilityId:a.id,subclassId:a.subclassId,vampireMorph:a.vampireMorph,
            colors:a.colors,motion,particleShape:material.shape,x:72,y:72,radius:32,ttl:.5,age:.15};
          drawWorldEffects(ctx,{effects:[effect]},{x:0,y:0},'front');
          const pixels = ctx.getImageData(0,0,144,144).data;
          if (!pixels.some(v=>v)) throw Error('Blank cast '+a.name);
          images.add(canvas.toDataURL());
          effect.phase='impact';
          const frames=new Set();
          for (const age of [.015,.09,.22]) {
            ctx.clearRect(0,0,144,144);
            effect.age=age;
            drawWorldEffects(ctx,{effects:[effect]},{x:0,y:0},'front');
            if (!ctx.getImageData(0,0,144,144).data.some(v=>v)) throw Error('Blank impact '+a.name);
            frames.add(canvas.toDataURL());
          }
          if(frames.size!==3) throw Error('Static impact '+a.name);

          const hashes = new Set();
          const castHash = await renderSound('cast',a);
          hashes.add(castHash);
          hashes.add(await renderSound('impact',a));
          if (hashes.size!==2) throw Error('Impact repeats cast '+a.name);
          if (a.canCharge) {
            for (const [stage,level] of [['chargeStart',0],['chargeTier',1],['chargeTier',2]]) {
              hashes.add(await renderSound(stage,a,level));
            }
            if (hashes.size!==5) throw Error('Missing charge progression '+a.name);
          }
          sounds.add(castHash);
          forms++;
        }
        if(images.size!==choices.length+1 || sounds.size!==choices.length+1)throw Error('Indistinct forms '+base.id);
      }
      return {skills:ABILITIES.length,forms};
    });
    assert(summary.forms > summary.skills);
    console.log(summary);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
