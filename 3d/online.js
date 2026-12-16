// Only explicit hosting/joining loads PeerJS. The host streams the shared Godot
// canvas (never the desktop or microphone) and accepts bounded seat controls.
import { cleanInput,actor } from './party.js';
import { fresh,readSave } from './story.js';

const prefix='runalis3d-';
const edges=['use','strike','leap','focus','dodge','summon'];
const code=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>v.toString(16).padStart(2,'0')).join('');
const number=v=>Number.isFinite(v)?Math.max(0,Math.min(999,Math.round(v))):0;
function packet(data) {
  if(typeof data!=='string'||data.length>1300) return null;
  try {return JSON.parse(data);} catch {return null;}
}
function guestActor(data) {
  const {name,classId,subclassId,appearance,pact,grove}=data;
  if(typeof name!=='string'||typeof classId!=='string') throw Error('Invalid character');
  return actor(readSave(JSON.stringify({...fresh(),name:name.replace(/[\x00-\x1f]/g,' '),classId,subclassId,appearance,pact,grove})));
}

export function network(party,notify,show,close,status) {
  const $=id=>document.getElementById(id);
  let session=null, serial=0;
  const send=(link,data)=>{
    if(link?.open && !link.bufferSize && link.dataChannel?.bufferedAmount<64000) link.send(JSON.stringify(data));
  };
  function stop(reason) {
    const old=session;
    if (!old) return;
    session=null;
    clearTimeout(old.timeout);
    clearInterval(old.tick);
    for (const id of [...party.guests.keys()]) if (id.startsWith('net')) party.remove(id);
    old.stream?.getTracks().forEach(t=>t.stop());
    old.peer?.destroy();
    $('relay').srcObject=null;
    $('relay').hidden=true;
    $('remoteStats').hidden=true;
    document.body.classList.remove('visiting');
    if (reason) {
      close();
      show('Runalis 3D   ◆   Online','Room closed',reason,[['Resume solo',close]]);
    }
  }
  window.addEventListener('pagehide',()=>stop());
  function accept(room,link) {
    if (party.guests.size>=3 || room.pending>=4) return link.close();
    room.pending++;
    const id='net'+(++serial);
    let active=false, call, last=performance.now(), pending=cleanInput(), ended=false;
    const finish=()=>{
      if (ended) return;
      ended=true;room.pending--;
      clearInterval(timer);
      party.remove(id);
      call?.close();link.close();
    };
    const timer=setInterval(()=>{if(performance.now()-last>12000) finish();},1500);
    link.on('error',finish);link.on('close',finish);
    link.on('data',raw=>{
      const data=packet(raw);
      if (!data || session!==room || ended) return finish();
      last=performance.now();
      if (!active) {
        if (data.type!=='join' || data.version!==1) return finish();
        try {
          const hero=guestActor(data);
          active=party.add(id,hero,{
            sample(){
              if(performance.now()-last>400) pending=cleanInput();
              const result=pending;
              pending={...result,lookX:0,lookY:0};
              for(const key of edges) pending[key]=false;
              return result;
            },leave:finish,link
          });
          if (!active) return finish();
          room.stream??=$('canvas').captureStream(30);
          call=room.peer.call(link.peer,room.stream);
          call.on('close',finish);call.on('error',finish);
        } catch {finish();}
        return;
      }
      if(data.type!=='input') return finish();
      const next=cleanInput(data);
      for(const key of edges) next[key]||=pending[key];
      for (const key of ['lookX','lookY']) next[key]=Math.max(-1,Math.min(1,next[key]+pending[key]));
      pending=next;
    });
  }
  function openVisitor(room,character) {
    const link=room.peer.connect(prefix+room.key,{reliable:true});
    room.link=link;
    const lost=()=>{if(session===room)stop('The host disconnected. Your solo checkpoint is unchanged.');};
    link.on('close',lost);link.on('error',lost);
    link.on('open',()=>{
      const {name,classId,subclassId,appearance,pact,grove}=character;
      send(link,{type:'join',version:1,name:name||classId,classId,subclassId,appearance,pact,grove});
      room.tick=setInterval(()=>{
        send(link,{type:'input',...room.controls});
        for(const key of edges) room.controls[key]=false;
        room.controls.lookX=room.controls.lookY=0;
        if (performance.now()-room.last>15000) lost();
      },33);
    });
    link.on('data',raw=>{
      const d=packet(raw);
      if (!d || ![1,2,3].includes(d.seat)) return;
      room.last=performance.now();
      $('remoteStats').textContent='P'+(d.seat+1)+'   ·   '+number(d.hp)+' HP   ·   '+number(d.energy)+' stamina   ·   '+number(d.spirit)+' spirit'+
        (d.paused?'   ◆   Host paused':d.revive?'   ◆   Use to revive':'')+'   ·   '+String(d.goal||'').slice(0,120);
    });
    room.peer.on('call',call=>{
      if (session!==room || call.peer!==prefix+room.key || room.receiving) return call.close();
      room.receiving=true;
      call.on('close',lost);call.on('error',lost);
      call.on('stream',stream=>{
        if(session!==room||room.live) return;
        clearTimeout(room.timeout);
        const video=$('relay');
        video.srcObject=stream;
        video.hidden=false;
        $('remoteStats').hidden=false;
        document.body.classList.add('visiting');
        room.live=true;
        close();
        video.play().catch(()=>stop('This browser could not play the game stream.'));
      });
      call.answer();
    });
  }
  async function open(key,character) {
    if(session) return;
    const room={key:key||code(),hosting:!key,pending:0,last:performance.now(),controls:cleanInput()};
    session=room;
    show('Online co-op','Connecting…','Waiting for the room. The host controls story decisions.',[['Cancel',()=>{stop();close();}]]);
    const failed=()=>{if(session===room) stop('Unable to reach the room. Check the code and network or try again later.');};
    room.timeout=setTimeout(failed,23000);
    try {
      const {createOnlinePeer}=await import('../src/onlineTransport.js');
      if(session!==room) return;
      const peer=await createOnlinePeer(prefix+(key?code():room.key));
      if(session!==room) return peer.destroy();
      room.peer=peer;
      peer.on('error',failed);
      peer.on('disconnected',failed);
      peer.on('connection',link=>room.hosting?accept(room,link):link.close());
      peer.on('open',()=>{
        if (session!==room) return;
        if(!room.hosting) return openVisitor(room,character);
        clearTimeout(room.timeout);
        showRoom();
      });
    } catch { failed(); }
  }
  function showRoom(){
    show('Online co-op','Room open','Share this code only with people you trust. Guests see the full split-screen game canvas. The room closes when you leave this page.',
      [['Play',close],['Close room',()=>{stop();close();}]]);
    const input=document.createElement('input');
    input.value=session.key;input.readOnly=true;input.id='roomCode';input.onfocus=()=>input.select();
    $('line').append(document.createElement('br'),input);
  }
  function join(character){
    show('Online co-op','Enter room code','Join with your current class and appearance. Your solo campaign stays here.',
      [['Connect',()=>{
        const key=input.value.trim().toLowerCase();
        if (!/^[0-9a-f]{16}$/.test(key)) {input.setCustomValidity('Enter the 16-character code.');input.reportValidity();return;}
        open(key,character);
      }],['Back',close]]);
    const input=document.createElement('input');
    input.id='inviteCode';input.maxLength=16;input.placeholder='Room code';input.oninput=()=>input.setCustomValidity('');
    $('line').append(document.createElement('br'),input);input.focus();
  }
  return {
    get visiting(){return !!session&&!session.hosting;},
    get connecting(){return session&&!session.live&&!session.hosting;},
    get hosting(){return !!session?.hosting;},
    host:()=>open(null),join,showRoom,stop,
    pause(){show('Online co-op','Visiting a party','The host keeps playing. Your character is still in the world.',[['Resume',close],['Leave room',()=>{stop();close();}]]);},
    input(input,paused,decision){
      const room=session;
      if(!room) return;
      if(room.hosting) {
        if(performance.now()-room.last<100) return;
        room.last=performance.now();
        const frame=status();
        frame?.guests.forEach((g,i)=>send(party.guests.get(g.id)?.link,{seat:i+1,hp:g.hp,energy:g.energy,spirit:g.spirit,
          revive:g.revive,goal:decision||$('goal').textContent,paused}));
      } else {
        const next=cleanInput(paused?{}:input);
        if (!paused) {
          for (const key of edges) next[key]||=room.controls[key];
          for (const key of ['lookX','lookY']) next[key]+=room.controls[key];
        }
        room.controls=next;
      }
    }
  };
}
