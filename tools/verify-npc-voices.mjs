import assert from 'node:assert/strict';
import fs from 'node:fs';
import {takes} from './npc-voice-script.mjs';
import {manifest} from './prepare-npc-voices.mjs';
import {malakarReplies,malakarHandoff,ritualLines} from '../src/encounterDialogue.js';
import {voiceLine} from '../src/voiceCast.js';
import {recordings} from '../src/voiceIndex.js';
import {playVoice,stopVoice,isSpeaking,setDialogueVolume,voiceDialogue} from '../src/dialogueVoice.js';
import {CAMPAIGN_DIALOGUES} from '../src/act1CampaignData.js';
import {createAudioSystem} from '../src/audioSystem.js';

assert.equal(fs.readFileSync('src/voiceIndex.js','utf8').replaceAll('\r',''),manifest);
assert.deepEqual(fs.readdirSync('assets/voices').sort(),takes.map(t=>t.key+'.mp3').sort());
for(const {key,parts} of takes){
  assert(recordings.has(key));
  assert(parts.every(p=>p.voice?.lead&&p.voice?.shade&&p.text&&!/[“”]/.test(p.text)));
  assert(fs.statSync('assets/voices/'+key+'.mp3').size>1000,key);
}
const interruption=voiceLine('Ash Marshal','Ash Marshal',ritualLines[2]);
assert(recordings.has(interruption.key));
assert.deepEqual(interruption.parts.map(p=>p.voice.lead),['am_onyx','bm_daniel']);
for(const reply of Object.values(malakarReplies)){
  const line=voiceLine('Malakar','Malakar',malakarHandoff(reply));
  assert(recordings.has(line.key));
  assert.equal(line.parts.length,2);
  assert(!line.parts.some(p=>p.text.includes('mantle opens')));
}
const mara='Mara Vell',text=CAMPAIGN_DIALOGUES.maraMercyOpening.text;
const intro=voiceLine('maraVell',mara,text);
assert(recordings.has(intro.key));
assert.equal(voiceLine('player','You','Talk.'),undefined);
assert.equal(voiceLine('narration','Decision','Confirm.'),undefined);
assert.equal(voiceLine('root','Edda’s Rest','The skull is silent.'),undefined);
const scene=voiceLine('lightwardenCaelen','Cardinal Callworth',CAMPAIGN_DIALOGUES.act1Confront.text);
assert.deepEqual(scene.parts.map(p=>p.voice.lead),['bm_george','bm_daniel','bm_george','bm_daniel']);
assert(scene.parts.every(p=>!p.text.includes('says')&&!p.text.includes('lays out')));
console.log('PASS',takes.length,'recordings,',new Set(takes.flatMap(t=>t.parts.map(p=>JSON.stringify(p.voice)))).size,'voice profiles, multi-actor dialogue and stage directions');

// Simulate a non-cancellable decode finishing after another person starts.
const owner={},mixer=createAudioSystem(),started=[],spoken=[],urls=[];
let resolveDecode,cancels=0;
globalThis.document={};
mixer.unlock=()=>true;
mixer.ctx={
  decodeAudioData:()=>new Promise(resolve=>{resolveDecode=resolve;}),
  createBufferSource:()=>({start(){started.push(this.buffer);},connect(){},disconnect(){},stop(){}}),
  createGain:()=>({gain:{},connect(){},disconnect(){}})
};
globalThis.fetch=async url=>{urls.push(url.href);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(0)};};
globalThis.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
globalThis.speechSynthesis={
  getVoices:()=>[{localService:false,lang:'en-GB',name:'Hazel online'},{localService:true,lang:'en-US',name:'David'},{localService:true,lang:'en-GB',name:'Hazel'}],
  speak:speech=>spoken.push(speech),cancel:()=>cancels++
};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
playVoice(owner,'maraVell',mara,text);
await tick();
assert.equal(urls.length,1);
assert(urls[0].endsWith('/'+intro.key+'.mp3'));
playVoice(owner,'maraVell',mara,'Welcome, Rowan.');
assert.equal(spoken[0].voice.name,'Hazel');
assert.equal(spoken[0].text,'Welcome, Rowan.');
resolveDecode({duration:3});
await tick();
assert.equal(started.length,0);
assert(isSpeaking(owner));
spoken[0].onend();
assert(!isSpeaking(owner));
playVoice(owner,'wardenMael','Warden Mael','Goodnight, Rowan.');
assert.equal(spoken.at(-1).voice.name,'David');
stopVoice({});
assert(isSpeaking(owner));
setDialogueVolume(0);
assert(!isSpeaking(owner));
assert.equal(cancels,1);
playVoice(owner,'maraVell',mara,text);
assert(!isSpeaking(owner));
setDialogueVolume(1);
voiceDialogue({active:true,speakerName:mara,fullText:text,actor:{networkRemote:true}});
assert.equal(urls.length,1);
globalThis.fetch=async()=>({ok:false});
playVoice(owner,'maraVell',mara,text);
await tick();
assert(isSpeaking(owner));
assert.equal(spoken.at(-1).voice.name,'Hazel');
stopVoice();
speechSynthesis.getVoices=()=>[{name:'Online',lang:'en-GB',localService:false}];
playVoice(owner,'maraVell',mara,'Another changing line.');
assert(!isSpeaking(owner));
assert.equal(spoken.length,3);
console.log('PASS late decode, local-only speech, register, remote ownership, mute, failed clip and no offline voice');
