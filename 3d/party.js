import {enroll,hotbar,catalogue} from './career.js';
import { content } from './content.js';
import { loadout } from './story.js';

export const palettes=['194f80','9f3445','487351','6f5189','af722d','344045',...content.shades];
export const skins=['d79b73','ffd1bd','b97854','7a4a35','3f261d','b8b0a8','f4d8cd','e8b49f','c98f5f','9a7458','5b3326','21140f',...content.shades];
export const hair=['25150d','6b3b22','d8c891','e8edf5','9e2f2a','101725','0b0d12','4a2b18','b35b2a','b8c0ca','482f55','314c35',...content.shades];
export const eyes=['050507','b38a46','53341d','d8952e','6da06e','74a7d8'];
export const styles=['Helm','Cropped','Long','Crest','Hood','Shaved','Tied'];
function forms(s) {
  const {bound,lich,calls,water}=content.summons;
  const form=(kind,spec,skill={})=>({kind,name:spec.name,health:spec.health||spec.hp,damage:spec.damage,
    rate:spec.rate||1.14,reach:spec.range>100?8:2.16,armour:spec.armour||0,specter:s.subclassId==='acolyte',
    hue:spec.color?.slice(1)||(kind==='reefGolem'?'4db8aa':kind==='seaNymph'?'60c4ef':'c9c8bc'),
    cost:skill.cost||22,cd:skill.cd||18});
  if (s.classId==='gravecaller') {
    const id=s.subclassId||'base';
    return {bound:form('bound',bound[id]),call:form('lich',lich[id],content.summons.other.gravecallerSummonLich)};
  }
  if (s.classId==='thornbinder') {
    if(s.subclassId==='fae'&&s.grove!=='elder')return {call:form('fae',{name:'Fae Spirits',health:1,damage:.52,rate:1.21,color:'#ca83ed'},content.forms.fae[2])};
    const elder=s.grove==='elder',rose=s.subclassId==='petalknight';
    const skill=content.summons.other[elder?'thornbinderSummonElderThornbeast':'thornbinderSummonThornlings'];
    return {call:{rose,...form(elder?'elder':'thornling',{name:rose?(elder?'Rose Siegebeast':'Rose Sentinel'):elder?'Elder Thornbeast':'Thornling',
      health:elder?2.6:.44,damage:elder?1.55:.48,rate:elder?1.65:1.12,color:'#a54264'},skill)}};
  }
  if (s.classId==='waverider') {
    const kind=s.pact||'reefGolem';
    return {call:form(kind,water[kind],calls.find(o=>o.summonType===kind))};
  }
  return {};
}
export function actor(s) {
  if(!s.career) s=enroll({...s});
  const {classId,subclassId}=s;
  const a=s.appearance||{};
  const skills=catalogue(s);
  const creature=(id,grove=s.grove)=>forms({...s,grove,subclassId:skills.find(a=>a.id===id)?.form||subclassId});
  const creatures=creature(classId==='thornbinder'?'thornbinderSummonThornlings':'summonLich');
  if(classId==='gravecaller')creatures.call=creature('gravecallerSummonLich').call;
  if(classId==='thornbinder')creatures.elder=creature('thornbinderSummonElderThornbeast','elder').call;
  return {classId,subclassId,uid:s.career.uid,level:s.level,forms:creatures,skills:hotbar(s),appearanceKey:JSON.stringify([classId,subclassId,a]),stats:loadout(s),
    name:s.name||content.classes[classId].name, hue:palettes[a.dye]||content.paths[subclassId]?.colors[0].slice(1),
    coat:palettes[a.coat]||palettes[a.dye]||content.paths[subclassId]?.colors[0].slice(1),lining:palettes[a.lining]||'b57648',
    style:a.style||0, skin:skins[a.skin]||skins[0], hair:hair[a.hair]||hair[0], eyes:eyes[a.eyes]||eyes[0], frame:a.frame||0,
    pact:s.pact||'reefGolem'};
}

const axes=['forward','right','turn','tilt','lookX','lookY'];
const buttons=['attack','guard','strike','leap','use','focus','dodge','summon','running','third','fourth','fifth','channel','lock','cycle'];
export function cleanInput(raw={}) {
  const data={};
  for (const k of axes) data[k]=Number.isFinite(raw[k])?Math.max(-1,Math.min(1,raw[k])):0;
  for (const k of buttons) data[k]=raw[k]===true;
  if(Array.isArray(raw.heldSkills))data.heldSkills=Array.from({length:5},(_,i)=>raw.heldSkills[i]===true);
  return data;
}

const keymap={ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right',
  Numpad1:'third',Numpad2:'fourth',Numpad3:'fifth',KeyZ:'running',KeyU:'turnLeft',KeyO:'turnRight',KeyN:'up',KeyM:'down',KeyH:'focus',KeyI:'use',KeyL:'attack',
  Comma:'lock',Period:'cycle',KeyP:'guard',KeyB:'dodge',KeyY:'strike',KeyT:'leap',KeyG:'summon'};
export function localParty(notify,playing,defaultActor) {
  const guests=new Map(), keys=new Set(), taps=new Set(), history=new Map();
  function clear() {keys.clear(); taps.clear();}
  function remove(id) {
    const g=guests.get(id);
    if (!g) return;
    guests.delete(id);
    if (id==='keys') clear();
    g.leave?.();
    notify(g.data.name+' left the party','info');
  }
  function add(id,data,remote) {
    if (guests.has(id) || guests.size>=3 || [...guests.values()].some(g=>g.data.uid===data.uid)) return false;
    guests.set(id,{data, ...remote});
    notify(data.name+' joined the party','holy');
    return true;
  }
  function toggle(id) {
    if (guests.has(id)) remove(id);
    else if (!add(id,defaultActor())) notify('All four seats are occupied.','info');
  }
  function key(e) {
    if (e.target.matches('input,select,textarea') || !playing()) return;
    if (e.code==='F2') {
      if (!e.repeat && e.type==='keydown') toggle('keys');
    } else if (guests.has('keys') && keymap[e.code]) {
      const k=keymap[e.code];
      if (e.type==='keyup') keys.delete(k);
      else if (!e.repeat) {keys.add(k);taps.add(k);}
    } else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }
  window.addEventListener('keydown',key,true);
  window.addEventListener('keyup',key,true);
  window.addEventListener('blur',clear);
  function sample(active) {
    const pads=navigator.getGamepads?.()||[];
    const inputs={};
    for (const pad of pads) {
      if (!pad || pad.index===0 && !guests.has('pad0')) continue;
      const id='pad'+pad.index;
      const previous=history.get(id)||[], down=pad.buttons.map(b=>b.pressed);
      history.set(id,down);
      const edge=i=>!!down[i]&&!previous[i];
      if (active && edge(9)) toggle(id);
      const axis=i=>Math.abs(pad.axes[i])>.17?pad.axes[i]:0;
      inputs[id]=cleanInput({forward:-axis(1),right:axis(0),turn:axis(2),tilt:axis(3),attack:down[7],
        heldSkills:[2,12,13,4,15].map(i=>down[i]),lock:edge(11),cycle:edge(8),guard:down[6],use:edge(0),dodge:edge(1),strike:edge(2),channel:down[2],focus:edge(3),leap:edge(12),fourth:edge(4),third:edge(13),fifth:edge(15),summon:edge(5),running:down[10]});
    }
    const held=k=>keys.has(k)||taps.has(k);
    inputs.keys=cleanInput({heldSkills:['strike','leap','third','fourth','fifth'].map(held),forward:held('forward')-held('back'),right:held('right')-held('left'),
      turn:held('turnRight')-held('turnLeft'),tilt:held('down')-held('up'),attack:held('attack'),guard:held('guard'),
      ...Object.fromEntries(buttons.slice(2).map(k=>[k,k==='channel'?held('strike'):k==='running'?held(k):taps.has(k)]))});
    taps.clear();
    const result={};
    for (const [id,g] of guests) {
      if (id.startsWith('pad')&&!inputs[id]) {remove(id);continue;}
      result[id]={actor:g.data,input:g.sample?.()||inputs[id]};
    }
    return result;
  }
  return {guests,clear,remove,add,sample};
}
