import {services,spare,swap,transact,portNames} from './harbour.js';
import {content} from './content.js';
import {readSave} from './story.js';

const journal='runalis-3d-transfer-v1';
const encode=s=>{const raw=JSON.stringify(s);readSave(raw);return raw;};
// Only the two named 3D slots participate. A crash before journal removal
// rolls back both writes. Never replace a third version from another tab.
export function recover(storage,slots){
  const raw=storage.getItem(journal);
  if(!raw)return;
  const rows=JSON.parse(raw);
  if(!Array.isArray(rows)||rows.length!==2||rows[0].key===rows[1].key)throw Error('Invalid trade record.');
  for(const {key,before,after} of rows){
    if(!slots.includes(key)||readSave(before).career.uid!==readSave(after).career.uid||
      ![before,after].includes(storage.getItem(key)))throw Error('Trade conflict. Check other open Runalis tabs.');
  }
  for(const r of rows)if(storage.getItem(r.key)!==r.before)storage.setItem(r.key,r.before);
  storage.removeItem(journal);
}
export function storeChanges(storage,slots,changes){
  if(storage.getItem(journal))throw Error('Reopen Runalis to recover the interrupted trade.');
  const rows=changes.map(({key,original,draft})=>{
    const before=storage.getItem(key);
    if(!slots.includes(key)||before===null||original.career.uid!==draft.career.uid||
      JSON.stringify(readSave(before).career)!==JSON.stringify(original.career))throw Error('Character changed. Reload before trading.');
    return {key,before,after:encode(draft)};
  });
  if(rows.length===1){storage.setItem(rows[0].key,rows[0].after);return;}
  if(rows.length!==2||rows[0].key===rows[1].key)throw Error('Select two different characters.');
  storage.setItem(journal,JSON.stringify(rows));
  try{
    for(const r of rows)storage.setItem(r.key,r.after);
    storage.removeItem(journal);
  }catch(error){recover(storage,slots);throw error;}
}
export function ballot(guests,now,required=[...guests.keys()]){
  const remaining=new Set(required),seats=new Map(guests);
  return (input,time)=>{
    if(time-now>=10000||guests.size!==seats.size)return 'cancel';
    for(const [id,g] of seats){
      if(guests.get(id)!==g||!input[id]||input[id].input.dodge)return 'cancel';
      if(input[id].input.use)remaining.delete(id);
    }
    return remaining.size?'wait':'yes';
  };
}
const name=s=>s.name||content.classes[s.classId].name;
const item=id=>content.items[id].name;
export function counters({members,show,close,commit,confirm}){
  function open(place,s=members()[0]){
    const host=members()[0],publicDesk=place==='market'||place==='bank';
    const {offers,text}=services(structuredClone(s),place);
    const rows=[['Leave',close]];
    if(publicDesk){
      for(const other of members())if(other!==s)rows.push(['Serve '+name(other),()=>open(place,other)]);
      rows.push([place==='market'?'Personal vault':'Market supplies',()=>open(place==='market'?'bank':'market',s)]);
      if(place==='market')for(const guest of members().slice(1))rows.push(['Trade with '+name(guest),()=>trade(host,guest)]);
    }else if(place==='home'){
      rows.push(['Harbour supplies',()=>open('market')]);
      if(s.career.estate?.hearth)rows.push(['Personal chest',()=>open('bank')]);
    }
    for(const a of offers){
      rows.push([(a.enabled?'':'Locked · ')+a.label,()=>{
        if(!a.enabled)return open(place,s);
        const run=()=>{
          const draft=transact(s,place,a.id);
          if(!draft)return close();
          if(commit([{original:s,draft}],a.to)&&!a.to)open(place,s);
        };
        if(a.to||s!==host)confirm(a.label,run,a.to?null:s);
        else run();
      }]);
    }
    const title=place==='market'?'Quartermaster':place==='bank'?'Personal vault':place==='home'?'Sylvester · SteamHull':portNames[place];
    show(name(s)+'   ◆   '+(portNames[place]||'Exchange'),title,text,rows);
  }
  function trade(host,guest,left){
    const from=left?guest:host;
    const rows=[['Back',()=>open('market')]];
    for(const id of spare(from)){
      if(!left){rows.push(['Offer '+item(id),()=>trade(host,guest,id)]);continue;}
      if(id===left)continue;
      const offer=name(host)+' gives '+item(left)+' for '+name(guest)+'’s '+item(id);
      rows.push([offer,()=>confirm(offer,()=>{
        const a=structuredClone(host),b=structuredClone(guest);
        if(!swap(a,b,left,id))return close();
        if(commit([{original:host,draft:a},{original:guest,draft:b}]))open('market');
      },guest)]);
    }
    show('Exchange · saved local characters','Trade with '+name(guest),'Choose unequipped gear belonging to '+name(from)+'. Both characters must agree.',rows);
  }
  return open;
}

