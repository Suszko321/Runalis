import {createAudioSystem} from './audioSystem.js';
import {voiceLine,travellerVoice} from './voiceCast.js';
import {recordings} from './voiceIndex.js';

// One foreground conversation per device. Keep the audio graph, abort
// signals and speech queue out of save files and multiplayer snapshots.
let current=null;
const volumeKey='runalis.dialogueVolume';
let volume=1;
try {
  const saved=globalThis.localStorage?.getItem(volumeKey);
  if(saved!=null&&[0,.4,.7,1].includes(Number(saved)))volume=Number(saved);
}catch{/* Restricted storage still permits playback. */}

export const dialogueVolume=()=>volume;
export function setDialogueVolume(level){
  volume=Math.max(0,Math.min(1,Number(level)||0));
  if(!volume)stopVoice();
  else if(current?.gain)current.gain.gain.setTargetAtTime(volume,current.audio.ctx.currentTime,.02);
  try{localStorage.setItem(volumeKey,String(volume));return true;}catch{return false;}
}

export const isSpeaking=owner=>current!==null&&current.owner===owner;

export function stopVoice(owner){
  if(!current||(owner&&current.owner!==owner))return;
  const job=current;
  current=null;
  clearTimeout(job.timer);
  job.request?.abort();
  if(job.source?.buffer){
    job.source.onended=null;
    job.source.stop();
    job.source.disconnect();
    job.gain.disconnect();
  }
  if(job.speech){
    job.speech.onend=job.speech.onerror=null;
    globalThis.speechSynthesis?.cancel();
  }
  if(job.ducked)job.audio.duckDialogue(false);
}

function arm(job,delay,callback){
  clearTimeout(job.timer);
  job.timer=setTimeout(()=>{if(current===job)callback();},delay);
}

function duck(job){
  if(!job.ducked){
    job.audio.duckDialogue(true);
    job.ducked=true;
  }
}

// Never send dynamic quest or party text to a network voice. Prefer
// a matching register and accent among installed English voices.
function localVoice(voices,voice){
  const female=voice?.lead[1]==='f';
  const accent=voice?.lead[0]==='b'?'en-gb':'en-us';
  function score(v){
    const high=/\b(zira|samantha|susan|victoria|karen|moira|hazel|ava|allison|serena|tessa|fiona|female)\b/i.test(v.name);
    const low=/\b(david|mark|alex|daniel|fred|tom|aaron|george|james|oliver|arthur|reed|ralph|male)\b/i.test(v.name);
    return (female?high-low:low-high)*3+Number(v.lang.toLowerCase()===accent);
  }
  return voices.filter(v=>v.localService===true&&/^en([-_]|$)/i.test(v.lang))
    .sort((a,b)=>score(b)-score(a))[0];
}

function speakLocal(job,parts){
  const synth=globalThis.speechSynthesis;
  if(!synth||!globalThis.SpeechSynthesisUtterance)return stopVoice(job.owner);
  // Chromium can truncate long utterances. Queue one sentence group at a time.
  const chunks=parts.flatMap(({voice,text})=>
    (text.match(/.{1,145}(?:[.!?](?=\s|$)|\s+|$)|.{1,145}/gu)||[]).map(line=>({voice,line})));
  function next(){
    if(current!==job)return;
    if(!chunks.length)return stopVoice(job.owner);
    const {voice,line}=chunks.shift();
    const installed=localVoice(synth.getVoices(),voice);
    if(!installed)return stopVoice(job.owner);
    const speech=new SpeechSynthesisUtterance(line.trim());
    speech.voice=installed;
    speech.lang=installed.lang;
    speech.rate=voice?.speed||1;
    speech.pitch=voice?(voice.lead[1]==='f'?1.06:.91)-voice.echo*.6+(voice.mix-.6)*.3:1;
    speech.volume=volume*.7;
    speech.onend=()=>{
      if(job.speech!==speech)return;
      job.speech=null;
      next();
    };
    speech.onerror=()=>{if(current===job)stopVoice(job.owner);};
    job.speech=speech;
    duck(job);
    arm(job,18000,()=>stopVoice(job.owner));
    try{synth.speak(speech);}catch{stopVoice(job.owner);}
  }
  if(synth.getVoices().length)next();
  else arm(job,550,next);
}

async function play(job,take){
  const {audio,owner}=job;
  if(recordings.has(take.key)&&audio.unlock()){
    const request=job.request=new AbortController();
    const fallback=()=>{
      if(current!==job||job.request!==request)return;
      job.request=null;
      request.abort();
      speakLocal(job,take.parts);
    };
    // A late download must never replay over a later reply, even if decoding
    // finished after cancellation. Only static, known keys go on the wire.
    arm(job,4500,fallback);
    let buffer;
    try{
      const url=new URL(`../assets/voices/${take.key}.mp3`,import.meta.url);
      const response=await fetch(url,{signal:request.signal});
      if(!response.ok)return fallback();
      buffer=await audio.ctx.decodeAudioData(await response.arrayBuffer());
    }catch{return fallback();}
    if(current!==job||job.request!==request)return;
    job.request=null;
    const source=audio.ctx.createBufferSource();
    const gain=job.gain=audio.ctx.createGain();
    source.buffer=buffer;
    gain.gain.value=volume;
    source.connect(gain);
    gain.connect(audio.master);
    source.onended=()=>{if(current===job)stopVoice(owner);};
    duck(job);
    arm(job,buffer.duration*1000+3000,()=>stopVoice(owner));
    source.start();
    job.source=source;
  }else speakLocal(job,take.parts);
}

export function playVoice(owner,id,name,text,npc){
  stopVoice();
  if(!volume||!globalThis.document)return;
  const actor=npc?.livingAdventurer?travellerVoice(npc):
    name==='Orrakai Town Guard'?npc?.name:null;
  const take=voiceLine(id,name,text,actor);
  if(!take)return;
  const job=current={owner,audio:createAudioSystem()};
  play(job,take).catch(()=>{if(current===job)stopVoice(owner);});
}

export function voiceDialogue(state){
  if(!state.active||state.phase==='CLOSING'||state.actor?.networkRemote)return stopVoice(state);
  const npc=state.world?.objects?.find(o=>o.id===state.npcObjectId);
  playVoice(state,state.speakerId,state.speakerName,state.fullText,npc);
}
