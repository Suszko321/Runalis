import {counters,ballot,storeChanges,recover} from './exchange.js';
import {ports,hasVoyage,post} from './harbour.js';
import {enroll,xp,award,current,accept,equip} from './career.js';
import {ledger} from './ledger.js';
import { content } from './content.js';
import { fresh,saveKey,readSave,objectives,choices,answer,defeat,inspect,loadout,forage,make } from './story.js';
import { controls } from './input.js';
import { localParty,actor } from './party.js';
import { creator } from './creator.js';
import { touchControls } from './touch.js';
import { network } from './online.js';
import { openMap } from './map.js';
import { mission,resolve,eat,worldMission,outdoors } from './campaign.js';

const $ = id => document.getElementById(id);
const {quest,nodes,enemies,classes,paths,items,clues} = content;
const names = {
  exchange:'Quartermaster · market, vault & trade',home:'Sylvester · SteamHull',landing:'Lantern Bank · berth',reed:'Reed Cut · survey post',fen:'Cinder Quay · shipping chest',
  guildBoard:'Guild Factor',guildClue:'Torn carter’s bill',quarry:'Guild hunt',down:'Downstairs · Herb room', up:'Upstairs · Mara’s room', shopDoor:'South door · Orrakai',
  retort:'The Root & Retort', orrakaiSouthGate:'South Gate', cart:'Damaged cart', square:'Lower ward',market:'Market Steps',
  bend:'Pumping house',east:'Old Well',wellTrack:'Lower road',shopLane:'Apothecary lane',
  ...Object.fromEntries([...clues,...enemies].map(v=>[v.id,v.name]))
};
const rites = [
  'Callworth: “There is food for those who have not eaten. We will stay until everyone has been seen.”',
  'Neria places her hand on the child’s forehead. The coughing gradually subsides.',
  'The elderly man draws an easier breath. “I can speak again.” His wife begins to cry.',
  'The marked villager whispers: “The gate opens where the light falls.” Mael opens his notebook.'
];
let state, todo, stats, selected = 0, riteTime = 0, saveTimer, noticeTimer, sound, died = false;
const panel = $('panel');
const slots = [saveKey,'runalis-3d-slot-2-v1','runalis-3d-slot-3-v1'];
const selectedSlot = 'runalis-3d-active-slot';
let slot;
const seat = controls($('canvas'), menuKey);
const touch=touchControls(menuKey);
let vote=null,arrival=null,hall=null;
for(const [id,n] of Object.entries(content.harbour.prospects))names[id]=n.name;
for(const [id,f] of Object.entries(content.harbour.facilities))names['bench-'+id]=f.name;
let preview=null, guestChoice, hero, latest, retry=false;
const party=localParty(feedback,()=>!online.visiting && (panel.hidden||livePanel||!!vote) && !$('creator').open && !$('survey').open && $('loading').hidden,
  ()=>guestChoice||actor({...fresh(),classId:'gravecaller',name:'Guest'}));
const online=network(party,feedback,show,close,()=>latest);
let step, field, ration, pin, health=100;
const label = id => (step && id===(step.actor || 'objective')) ? step.name :
  names[id] || nodes[todo[id]]?.speaker || (id==='covenantHealingRite'?'Sister Neria':'');
let creating=false,tracking=false,goalText='',livePanel=false;
const roster=new Map(),meals={};
function members(){
  return [state,...[...party.guests.values()].map(g=>roster.get(g.data.uid)?.s).filter(Boolean)];
}
function persist(s){
  if(s===state)return save();
  const link=roster.get(s.career.uid);
  if(!link||link.key===slot||link.s!==s)return;
  if(!writeCharacter(link.key,s))return;
  const data=actor(s);
  if(guestChoice?.uid===data.uid)guestChoice=data;
  for(const g of party.guests.values())if(g.data.uid===data.uid)g.data=data;
}
function writeCharacter(key,s){
  try{
    const raw=localStorage.getItem(key);
    if(raw&&readSave(raw).career?.uid!==s.career.uid&&readSave(raw).career)throw Error('Slot changed');
    localStorage.setItem(key,JSON.stringify(s));return true;
  }catch{ $('warning').textContent='Could not save '+(s.name||'guest')+'. Check storage and other open tabs.';return false; }
}
function readyParty(){
  return latest?.hp>0&&latest.guests.length===party.guests.size&&latest.guests.every(g=>g.hp>0&&g.distance<=6&&party.guests.get(g.id)?.data.uid===g.uid);
}
function consent(title,run,guest=null){
  if(!readyParty()){
    close();feedback('Gather all living players within six metres.','info');return;
  }
  if(!party.guests.size)return run();
  const required=guest?[...party.guests].filter(([,g])=>g.data.uid===guest.career.uid).map(([id])=>id):undefined;
  if(guest&&!required.length)return close();
  const now=performance.now();
  const message=title+' · Use to accept, Dodge to decline';
  show('Party decision',title,'Waiting for '+(guest?guest.name:'all guests')+'. Keyboard guest · I accepts, B declines. Controller · A accepts, B declines.',[['Cancel',close]]);
  party.clear();livePanel=false;
  vote={check:ballot(party.guests,now,required),run,now,message};
}
function voteStep(guests){
  const now=performance.now(),result=vote.check(guests,now);
  $('eyebrow').textContent='Party decision · '+Math.max(0,Math.ceil(10-(now-vote.now)/1000))+'s';
  if(result==='wait')return;
  const run=vote.run;
  close();
  if(result==='yes'&&readyParty())run();
  else feedback('Cancelled · declined, timed out or party changed.','info');
}
const counter=counters({members,show,close,confirm:consent,commit(changes,to){
  try{
    const writes=changes.map(c=>({...c,key:c.original===state?slot:roster.get(c.original.career.uid)?.key}));
    storeChanges(localStorage,slots,writes);
    for(const {original,draft} of changes){
      Object.assign(original,draft);
      if(original===state){
        if(to){arrival=to;pin=null;close();}
        save();
      }else persist(original);
    }
    return true;
  }catch(e){close();$('warning').textContent='Transaction failed. '+e.message;return false;}
}});
function track(on){
  tracking=on;state.guildGuide=on;pin=null;save();
}
const records=ledger({show,close,persist,members,track,canChange(s,a){
  const v=s===state?latest:latest?.guests.find(g=>g.uid===s.career.uid);
  return v?.hp>0&&v.training&&!v.training.busy&&!v.training.recovery[a.id]&&!v.training.sources.includes(a.id);
},drink(s){
  const seatId=s===state?'leader':[...party.guests].find(([,g])=>g.data.uid===s.career.uid)?.[0];
  const hp=seatId==='leader'?health:latest?.guests.find(g=>g.id===seatId)?.hp;
  if(!seatId||!hp||hp>=loadout(s).maxHp)return false;
  meals[seatId]={heal:items.fieldRations.heal,stamina:items.fieldRations.stamina};
  return true;
}});
function guideHunt(){
  if(!tracking)return null;
  const group=members();
  const h=group.map(current).find(Boolean);
  if(!h)return {target:'guildBoard',label:'Guild Factor · South Gate'};
  const hunters=group.filter(s=>current(s)===h),entries=hunters.map(s=>s.career.guild[h.id]);
  const count=Math.min(...entries.map(g=>g.count));
  const label=h.title+'   ·   '+hunters.map((s,i)=>(s.name||classes[s.classId].name)+' '+entries[i].count+'/'+h.count).join('  /  ');
  if(count===h.count)return {target:'guildBoard',label:label+'   ·   Collect payment'};
  if(h.key==='orchard-rot')return {target:'story',label:label+'   ·   Follow Ashes of Orrakai into the cellar'};
  if(!['investigateOldWell','returnOldWellEvidence','witnessHealingRite','confrontEvidence','returnToMara','complete'].includes(state.stage))
    return {target:'story',label:label+'   ·   Finish Callworth’s briefing'};
  const clue=entries.find(g=>g.plan);
  return {id:h.id,key:h.key,target:clue?'quarry':'guildClue',name:h.target,count,plan:clue?.plan||'',label};
}
function inspectBill(){
  const h=members().map(current).find(Boolean);
  if(!h)return close();
  const choose=plan=>{
    for(const s of members())if(current(s)===h){s.career.guild[h.id].plan=plan;persist(s);}
    close();
  };
  show('Guild   ◆   '+h.title,'Torn carter’s bill',h.key==='roadlings'?
    'The wheels are clean. Claw marks climb the underside of the cart. Cut the harness to scatter the nest or strike the cargo bell to draw a pair together.':
    h.key==='ash-wolves'?'A blood trail leads south beyond the well. Follow it to the trees.':'A second toll ledger points east of the wreck. The bandits have lookouts.',
    [['Follow the tracks   ·   one at a time',()=>choose('quiet')],['Ring the cargo bell   ·   pairs',()=>choose('bell')]]);
}
function enrollGuest(key,s){
  enroll(s);
  if(!writeCharacter(key,s))return;
  roster.set(s.career.uid,{key,s});
  guestChoice=actor(s);partyMenu();
}
function createGuest(){
  const key=slots.find(k=>k!==slot&&localStorage.getItem(k)===null);
  if(!key)return guestPicker();
  close();
  creator({...fresh(),level:1},p=>preview=p,draft=>{
    if(!draft)return partyMenu();
    enrollGuest(key,enroll(draft,true));
  },true);
}
function newHero(restart=false){
  creating=true;
  creator({...fresh(),level:1},p=>preview=p,draft=>{
    if(!draft){if(restart){creating=false;close();}else $('return').click();return;}
    state=enroll(draft,true);creating=false;tracking=false;save();close();
    if(restart&&!$('warning').textContent)location.reload();
  },true);
}
function individual(index=0){
  const s=members()[index];
  if(s)records.book(s);else feedback('Select a saved guest in Co-op party first.','info');
}
function save() {
  if(creating)return;
  todo = objectives(state);
  stats = loadout(state);
  hero=actor(state);
  const h=state.career.estate;
  hall=h?.hearth?{buildings:h.buildings,decor:h.decor||{},crew:h.crew.map(id=>({id,job:post(h,id),name:names[id]}))}:null;
  $('vitals').querySelector('small').textContent=(state.name||paths[state.subclassId]?.name||classes[state.classId].name)+'  ·  Lv '+state.level;
  const stage = quest.stages.find(t => t.id === state.stage);
  $('stage').textContent = stage?.title || 'Chapter complete';
  $('count').textContent = '';
  let goal = stage?.objectives[0].label || 'Rest at the Root & Retort. Open the pause menu to replay.';
  if(state.stage==='speakWithMara')$('count').textContent='Esc   ·   Co-op party and character';
  if (state.stage === 'aidPlagueTents') {
    goal = Object.keys(todo).map(label).join('  ·  ');
    $('count').textContent = (3-Object.keys(todo).length) + ' / 3 errands';
  }
  if (state.stage === 'investigateOldWell') {
    goal = state.kills.length===enemies.length ? 'Search the ritual site and the fallen beast.' : 'Follow the lower road past the cart. Clear the pumping house and well.';
    $('count').textContent = state.kills.length+'/3 defeated   ·   '+state.clues.length+'/5 clues';
  }
  if (state.stage === 'returnOldWellEvidence') goal = 'Take the lantern through the South Gate to Mael or Callworth.';
  if (state.stage === 'confrontEvidence') goal = 'Compare patrol lists with Mael and Callworth.';
  if (state.stage === 'returnToMara') goal = 'Enter the Root & Retort through its south door. Find Mara upstairs.';
  if (todo.covenantHealingRite==='watch') goal = 'Stay beside the chapel lanterns during the rite.';
  step = worldMission(state);
  if (step) {
    const {id,actor,x,d,role,foe,area} = step;
    field = area.id==='town' ? null : {id,x,d,role,speaker:step.name,foe:foe||null,area,inside:!outdoors(area.id)};
    todo = {[actor || 'objective']:id};
    document.querySelector('aside small').textContent = '◆  '+(state.rewards.pilgrimRoadPermit?'Act II':'Ashes of Orrakai');
    $('stage').textContent=step.title;
    goal = step.destination ? step.name :
      (foe?'Defeat ':'')+step.name;
    $('count').textContent = step.end?'Expedition complete':area.name+'   ·   '+(state.rewards.pilgrimRoadPermit ?
      state.journey.relics.length+' / 3 witnesses' : state.journey.events.length+' records');
  }
  goalText=goal;
  $('goal').textContent = goal;
  try {
    localStorage.setItem(slot, JSON.stringify(state));
    $('save').textContent = '◆  Saved';
    $('warning').textContent = '';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => $('save').textContent='',1800);
  } catch {
    $('warning').textContent = '3D progress could not be saved. Check browser storage before leaving.';
  }
}

function focusOption(n) {
  const buttons = [...$('choices').children];
  selected = (n+buttons.length)%buttons.length;
  buttons.forEach((b,i)=>b.classList.toggle('current',i===selected));
  buttons[selected].scrollIntoView({block:'nearest'});
}
function show(heading,title,text,options) {
  livePanel=party.guests.size>0 && !died && (heading.includes('Select') || heading.includes('Mercy')||heading.includes('Evidence')||title==='Torn carter’s bill'||heading===step?.title||heading.includes('Equipment'));
  document.body.classList.toggle('reading',livePanel);
  touch.clear();
  if(!livePanel)party.clear();
  seat.clear();
  $('eyebrow').textContent = heading;
  $('speaker').textContent = title;
  $('line').textContent = text;
  $('choices').replaceChildren(...options.map(([description,run],i)=>{
    const b = document.createElement('button');
    b.textContent = (i+1)+'   ·   '+description;
    b.onclick = run;
    b.onpointerenter = () => focusOption(i);
    return b;
  }));
  panel.hidden = false;
  panel.scrollTop = 0;
  focusOption(0);
}
function close() {
  vote=null;
  document.body.classList.remove('reading');
  if(!livePanel)party.clear();
  livePanel=false;
  panel.hidden=true;
  seat.clear();touch.clear();
  $('canvas').focus();
}
function menuKey(key) {
  if ($('creator').open || $('survey').open) return true;
  if(panel.hidden && !online.visiting && latest && ['F3','F4','F6'].includes(key)){
    if(key==='F6')track(!tracking);
    else individual(key==='F3'?0:1);
    return true;
  }
  if (key==='KeyX' && panel.hidden && !online.visiting && !$('collect').hidden) {collect();return true;}
  if (key==='KeyV' && panel.hidden && !online.visiting && latest && !latest.inside) {survey();return true;}
  if (panel.hidden) {
    if (key!=='Escape' || !$('loading').hidden) return false;
    pause();
    return true;
  }
  if (key==='KeyE' || key==='Enter' || key==='Space') $('choices').children[selected]?.click();
  if (key.startsWith('Digit')) $('choices').children[Number(key.slice(-1))-1]?.click();
  if (key==='ArrowDown' || key==='KeyS') focusOption(selected+1);
  if (key==='ArrowUp' || key==='KeyW') focusOption(selected-1);
  if (key==='Escape' && !died) {if(online.connecting)online.stop();close();}
  return true;
}
function survey(){
  close();
  openMap(latest,pin,value=>{pin=value;close();},state.pack?.stones);
}
let nearby;
$('collect').onclick=collect;
function collect() {
  if(!nearby || !panel.hidden || online.visiting || died || latest.hp<=0) return;
  const find=content.campaign.finds[nearby];
  if(find.kind==='campfire') return supplies(true);
  if(!forage(state,nearby)) return;
  feedback(find.kind==='navStone'?find.name+'   ·   Marked on map':'+1   '+items[find.kind].name,'holy');
  save();
}
function supplies(atFire=false) {
  const goods=state.pack?.goods||{};
  const list=Object.entries(goods).filter(([,n])=>n).map(([k,n])=>n+' × '+items[k].name);
  const options=[['Back',atFire?close:pause]];
  for(const id of ['bitterStew','shrineTonic']) {
    if(!goods[id]) continue;
    const {heal,stamina,spirit=0,name}=items[id];
    if(health>=100 && latest.stamina>=stats.stamina && (!spirit||latest.spirit>=stats.maxSpirit)) continue;
    options.push(['Use '+name+'   ·   +'+heal+' HP, +'+stamina+' stamina'+(spirit?', +'+spirit+' spirit':''),()=>{
      goods[id]--;
      ration={heal,stamina,spirit};
      save();close();feedback(name+'   ·   +'+heal+' HP','holy');
    }]);
  }
  if(atFire) {
    for(const recipe of content.recipes){
      if(!items[recipe.id].stack && goods[recipe.id]) continue;
      const need=recipe.materials.map(([key,n])=>n+' '+items[key].name).join(' + ');
      const enough=recipe.materials.every(([key,n])=>(goods[key]||0)>=n);
      options.push([(enough?'Make ':'Need materials for ')+recipe.title+'   ·   '+need,()=>{
        if(make(state,recipe.id)) {save();supplies(true);}
      }]);
    }
  }
  const status=goods.thornCharm?'Thorn Charm equipped. +1 maximum spirit.':'A Thorn Charm grants +1 maximum spirit.';
  show('Expedition   ◆   '+(state.pack?.stones.length||0)+' Nav Stones',atFire?(content.campaign.finds[nearby]?.kind==='campfire'?content.campaign.finds[nearby].name:'Steamhall workshop'):'Field pack',
    (list.join('   ·   ')||'Your pack is empty.')+'   '+status+(goods.roughLegwraps?'   Legwraps equipped. +1 armour.':'')+(atFire?'':'   Cook and craft beside a campfire.'),options);
}
function pause() {
  if (online.visiting) return online.pause();
  const options = [['Resume',close]];
  if (latest && !latest.inside) options.push(['World map   ·   V',survey]);
  options.push(['Edit appearance',editCharacter]);
  members().forEach((s,i)=>options.push(['P'+(i+1)+' · '+(s.name||classes[s.classId].name)+' · Inventory & skills',()=>records.book(s)]));
  options.push([tracking?'Track campaign   ·   F6':'Track Guild board or hunt   ·   F6',()=>{track(!tracking);close();}]);
  options.push(['Co-op party   ·   '+(party.guests.size+1)+' / 4',partyMenu]);
  if (step) options.push(['Journey log',journal]);
  if (step && health<100 && state.rewards.fieldRations) options.push(['Eat field rations   ·   '+state.rewards.fieldRations+' left',()=>{
    close();
    if (!eat(state)) return feedback('Eight rations are set aside for the Bastion convoy.','info');
    ration={heal:items.fieldRations.heal,stamina:items.fieldRations.stamina};
    save();
    feedback('Field rations   +'+ration.heal+' HP','holy');
  }]);
  if (state.pack) options.push(['Field pack',()=>supplies()]);

  options.push(['3D characters   ·   Slot '+(slots.indexOf(slot)+1),characters]);
  options.push([touch.active?'Hide touch controls':'Show touch controls',()=>{touch.enable(!touch.active);close();}]);
  options.push(['Restart 3D adventure…',()=>show('New journey','Restart Mercy in Orrakai?',
    'This replaces 3D slot '+(slots.indexOf(slot)+1)+'. Your other characters and 2D profiles are separate.',
    [['Keep playing',close],['Restart 3D chapter',()=>{ close();newHero(true); }]])]);
  options.push(['Return to Runalis menu',()=>$('return').click()]);
  show('Runalis 3D   ◆   Prototype','Journey paused',
    touch.active?'Move with the left stick. Drag anywhere else to look. Face turns to the marker. Use interacts or revives. Hold attack or guard while moving.':
    'WASD moves. Hold Shift to run. V opens the map. X gathers or uses a campfire. Drag or arrows look. F faces the marker. [ locks and ] cycles targets. Guest uses comma and period. E interacts. J attacks, K guards and Space dodges. Q, R, 3, 4 and 5 cast assigned skills. F3 and F4 open character records. F6 switches Guild guidance. C calls a companion for Gravecallers, Thornbinders and Waveriders. F2 adds a keyboard guest.',options);
}
function editCharacter() {
  close();
  creator(state,p=>{preview=p;},draft=>{
    seat.clear();
    if (!draft) return;
    state=draft;
    save();close();
  });
}
function partyMenu() {
  const opts=[];
  if (online.hosting) opts.push(['Room code & settings',online.showRoom]);
  else if (party.guests.size<3 && window.RTCPeerConnection && $('canvas').captureStream) {
    opts.push(['Host online room',online.host]);
    if (!party.guests.size) opts.push(['Join online room',()=>online.join(state)]);
  }
  for (const [id,g] of party.guests) opts.push(['Leave   ·   '+g.data.name+'   ·   '+id,()=>{party.remove(id);close();}]);
  if (party.guests.size<3) {
    if (!party.guests.has('keys')) opts.push(['Join on keyboard   ·   F2',()=>{party.add('keys',guestChoice||actor({...fresh(),name:'Guest',classId:'gravecaller'}));close();}]);
    for (const pad of navigator.getGamepads?.()||[]) {
      if (!pad || party.guests.has('pad'+pad.index)) continue;
      opts.push(['Join on controller '+(pad.index+1),()=>{party.add('pad'+pad.index,guestChoice||actor(fresh()));close();}]);
    }
    if(slots.some(k=>k!==slot&&!localStorage.getItem(k)))opts.push(['Create guest character',createGuest]);
    opts.push(['Next guest   ·   '+(guestChoice?.name||'Gravecaller'),guestPicker]);
  }
  opts.push(['Back',pause]);
  show('Local co-op   ◆   '+(party.guests.size+1)+' / 4','Travelling party',
    'The host leads conversations and travel. Guests keep their own saves. Press Use three times beside a fallen friend within 20 seconds. Extra controllers join or leave with Start. Saved guests use their own slot. F3 and F4 open each inventory. Keyboard guest uses arrows to move, U/O to turn, N/M to tilt, H to face, I to revive, L to attack, P to guard, B to dodge, Y/T and Numpad 1–3 for skills and G to summon.',opts);
}
function guestPicker(){
  const available=Object.keys(classes).map(classId=>actor({...fresh(),classId}));
  for (const key of slots) {
    if (key===slot) continue;
    try {
      const raw=localStorage.getItem(key);
      if(raw){
        const s=enroll(readSave(raw));
        if([...party.guests.values()].some(g=>g.data.uid===s.career.uid))continue;
        if(!writeCharacter(key,s))continue;
        roster.set(s.career.uid,{key,s});available.unshift(actor(s));
      }
    } catch {feedback('Unreadable guest slot preserved.','info');}
  }
  show('Local co-op','Next guest','Choose a saved character or a temporary class for the next player.',
    [...available.map(g=>[g.name+'   ·   '+classes[g.classId].name,()=>{guestChoice=g;partyMenu();}]),['Back',partyMenu]]);
}
function characters() {
  const options=slots.map((key,i)=>{
    const name='Slot '+(i+1)+'   ·   ';
    try {
      const raw=localStorage.getItem(key);
      const s=readSave(raw);
      const m=mission(s);
      const title=(s.name?s.name+'   ·   ':'')+(paths[s.subclassId]||classes[s.classId]).name+'   ·   '+(m?.area.name||'Mercy in Orrakai');
      return [name+(raw?title:'New character')+(slot===key?'   ◆':''),()=>{
        if (slot===key) return close();
        try {
          localStorage.setItem(selectedSlot,key);
          location.reload();
        } catch { feedback('Could not change character. Check browser storage.','info'); }
      }];
    } catch { return [name+'Unreadable checkpoint   ·   Preserved',close]; }
  });
  show('Runalis 3D','Characters','Switch characters at their saved checkpoints. Choose a new character’s class before speaking to Mara.',
    [...options,['Back',pause]]);
}
function complete() {
  const r = state.rewards;
  show('Mercy in Orrakai   ◆   Complete','A Stranger’s Hearth',
    'You earned '+r.renown+' renown and '+r.fieldRations+' field rations'+(r.ashCoin?' and 20 ash coins':'')+'. Take the east fork by the damaged cart to investigate the caravan wreck.',
    [['Continue to Ashes of Orrakai',close],['Return to Runalis menu',()=>$('return').click()]]);
}
function talk(id) {
  const n = nodes[id];
  const opts = choices(state,id).map(o=>[o.label,()=>{
    const before=state.stage;
    answer(state,o);
    if(before!==state.stage&&['findWardenMael','investigateOldWell'].includes(state.stage)){
      for(const s of members()){
        if(xp(s,state.stage==='findWardenMael'?157:238,'intro:'+state.stage))feedback((s.name||s.classId)+' · Level '+s.level,'holy');
        if(s!==state)persist(s);
      }
    }
    save();
    const next = () => {
      if (state.stage==='complete') complete();
      else if (o.nextNodeId) talk(o.nextNodeId);
      else if (o.closeAfterResponse || o.id==='collect') close();
      else talk(id);
    };
    if (o.response) show('Mercy in Orrakai',n.speaker,o.response,[['Continue',next]]);
    else next();
  }]);
  if (!opts.length) opts.push(['Continue',()=>n.nextNodeId?talk(n.nextNodeId):close()]);
  show(seat.pad?'A   Select    ·    D-pad   Choose':'E   Select    ·    ↑ ↓   Choose    ·    Esc   Leave',n.speaker,n.text,opts);
}
function loot() {
  const options = ['oathsteelMace','ironwoodShield'].map(id=>{
    const gear = items[id];
    const label = gear.name+(id==='oathsteelMace'?'   ·   +10 strike damage':'   ·   +8 stamina, stronger guard');
    return [label,()=>{state.equipment=id;if(!state.career.bag.includes(id))state.career.bag.push(id);equip(state,id);save();close();feedback(gear.name+' equipped','holy');}];
  });
  show(classes[state.classId].name+'   ◆   Equipment',state.equipment?items[state.equipment].name:'Last Dawn spoils',
    'Choose one relic to keep. Manage equipment in Inventory & skills.',options);
}
function journal() {
  const {rewards:r,journey:j}=state;
  const log=Object.fromEntries(j.events);
  const history=[log.reportLysaspared||log.reportLysakilled?'Lysa exposed · dispatch delivered':'',
    log.lichTerms==='pact'?'Lich pact · Guild betrayed':log.echoryn==='lastwatch'?'Fort Lastwatch':log.bram==='forcePassage'?'Bellwade · discharge unresolved':
    log.withdraw?'Bellwade · Tavin spared':log.verified?'Bellwade · mill silenced':'', log['steamhall.voyage']?'Steamhall harbour open':'',
    log.eastwatch==='blackfenLanding'?'Blackfen Landing':log.eastwatch?'Black Pine Pass':'',
    ...j.relics.map(id=>content.campaign.domains[id].relic),log.act2Sluice].filter(Boolean);
  show('Expedition   ◆   '+step.area.name,step.title,
    r.renown+' renown  ·  '+r.fieldRations+' rations  ·  '+(r.ashCoin||0)+' ash coins. '+history.join('   ◆   '),[['Continue',close]]);
}
function expedition() {
  const m=step;
  if (m.destination) return consent(m.name,()=>{
    delete state.position;
    if (m.exit) state.exit=m.exit;
    if (resolve(state,m.id,'travel')) save();
  });
  const options=m.options.map(o=>[o.label,()=>{
    if (m.end) return journal();
    if(m.id==='steamhall.voyage')return consent('Sail to Lantern Bank',()=>{
      if(!resolve(state,m.id,o.id))return close();
      const site=content.atlas.sites.lanternBank;
      state.position=[site.east+1.6,site.south+1.5,0];
      state.zone='road';arrival='landing';pin=null;save();close();
    });
    if (!resolve(state,m.id,o.id)) {
      feedback('The mechanism resists. Check the housing and lens.','info');
      return close();
    }
    save();
    if (m.rewards) feedback('Pilgrim Road permit  ·  +720 renown','info');
    if (o.response) show(m.title,m.name,o.response,[['Continue',close]]);
    else close();
  }]);
  for (const [,label,text] of m.topics||[]) options.push([label,()=>show(m.title,m.name,text,[['Back',expedition]])]);
  show(m.title,m.name,m.text,options);
}
function use(id) {
  if(id==='exchange')return counter('market');
  if(id.startsWith('bench-')||Object.hasOwn(content.harbour.prospects,id)){
    const h=state.career.estate,n=content.harbour.prospects[id],job=n?post(h,id):id.slice(6);
    const f=content.harbour.facilities[job];
    const staff=h.crew.filter(k=>post(h,k)===job).map(k=>names[k]+' · loyalty '+(h.loyalty?.[k]||0));
    const options=[['Leave',close],['Open Order ledger',()=>counter('home')]];
    if(job==='workshop'&&h.buildings.includes(job))options.push(['Use crafting bench',()=>supplies(true)]);
    return show('Steamhall · '+f.name,n?.name||f.name,(n?n.line+' ':'')+f.service+' '+staff.join(' · '),options);
  }
  if(Object.hasOwn(ports,id))return counter(id);
  if(id==='guildBoard')return records.board();
  if(id==='guildClue')return inspectBill();
  if (step) return id===(step.actor||'objective') ? expedition() : undefined;
  if (todo[id]==='inspect') {
    const c = inspect(state,id);
    save();
    show('Old Well   ◆   Evidence '+state.clues.length+' / 5',c.name,c.message,[['Record clue',close]]);
  } else if (nodes[todo[id]]) talk(todo[id]);
}
function chime(type) {
  const pitch = {hurt:71,block:520,hit:135,miss:95,holy:645,evade:240}[type];
  if (!pitch || sound?.state!=='running') return;
  const o=sound.createOscillator(),g=sound.createGain(),t=sound.currentTime;
  o.type = type==='hurt'?'sawtooth':'triangle';
  o.frequency.value = pitch;
  o.frequency.exponentialRampToValueAtTime(type==='holy'?880:pitch*.36,t+.16);
  g.gain.value = type==='miss'?.018:.09;
  g.gain.exponentialRampToValueAtTime(.001,t+.21);
  o.connect(g).connect(sound.destination);
  o.start();o.stop(t+.22);
}
function enableAudio(){
  if (!sound && window.AudioContext) sound = new AudioContext();
  if (sound?.state==='suspended') sound.resume();
}
window.addEventListener('keydown',enableAudio,{once:true});
window.addEventListener('pointerdown',enableAudio,{once:true});
function feedback(message,type) {
  chime(type);
  $('notice').textContent=message;
  $('notice').style.color=({hurt:'#ff9978',block:'#94e7ff',miss:'#d5c5bc'})[type] || '';
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>$('notice').textContent='',type==='info'?3500:730);
}

function frame(raw) {
  const v = JSON.parse(raw);
  latest=v;
  const pack=state.pack, now=Date.now();
  nearby=v.resources?.find(id=>!pack?.stones.includes(id) && !(pack?.timers[id]>now));
  $('collect').hidden=!nearby || v.hp<=0;
  if(nearby) {
    const f=content.campaign.finds[nearby];
    const hint=(touch.active?'':seat.pad?'◀   ·   ':'X   ·   ')+(f.kind==='navStone'?'Mark ':f.kind==='campfire'?'Craft at ':'Gather ')+f.name;
    if($('collect').textContent!==hint) $('collect').textContent=hint;
  }
  const n=v.guests.length;
  document.body.classList.toggle('party',n>0);
  document.body.classList.toggle('grid',n>1);
  const box=$('allies');
  while(box.children.length>n) box.lastElementChild.remove();
  v.guests.forEach((g,i)=>{
    const badge=box.children[i]||box.appendChild(document.createElement('span'));
    badge.style.left=(i===1?2:52)+'%';
    badge.style.top=(i===0?3:53)+'%';
    const text='P'+(i+2)+'   '+g.name+'  ·  '+g.distance+' m\n'+(g.hp?
      g.hp+' HP   '+g.energy+' stamina   '+g.spirit+' spirit'+(g.revive?'   ◆ Use to revive':''):'Fallen   '+g.down+'s')+(g.summons?'\n'+g.summons:'');
    if(badge.textContent!==text) badge.textContent=text;
  });
  health = v.hp;
  const pad = seat.pad;
  const set = (id,value)=>{if ($(id).textContent!==value) $(id).textContent=value;};
  set('location',v.place);
  set('stance',(v.guard?'Guard  ·  ':'')+Math.ceil(v.hp)+' HP');
  $('hp').style.width = (100*v.hp/stats.maxHp)+'%';
  $('stamina').style.width = v.stamina/stats.stamina*100+'%';
  $('spirit').style.width = v.spirit/stats.maxSpirit*100+'%';
  const cooldown = t => t>0?'  '+t.toFixed(1)+'s':'';
  const hunt=guideHunt();
  set('goal',hunt?(hunt.target==='story'?goalText+'  ·  ':'')+hunt.label:goalText);
  const call=hero.forms.call?.kind==='fae' && !hero.skills.some(a=>a?.index===2)?null:hero.forms.call;
  set('companion',call?((pad?'RB':touch.active?'Call':'C')+'   '+call.name+cooldown(v.call)+(v.summons?'   ◆   '+v.summons:'')):v.summons);
  $('actions').querySelector('[data-action=summon]').hidden=!call;
  const labels=hero.skills.map((a,i)=>a?[(pad?['X','↓','→','LB','D-right']:['Q','R','3','4','5'])[i],a.name+cooldown(v.timers?.[i]||0)].join(' '):'').filter(Boolean);
  set('strike',labels.slice(0,2).join('    ·    ')||'F3 · Character');
  set('leap',labels.slice(2).join('    ·    '));
  set('controls',pad?'L  Move     R  Look     Y  Face     A  Interact     RT  Attack     LT  Guard     B  Dodge     ☰  Pause':
    'F3  Character    F6  Guild    WASD  Move    F  Face    E  Interact    J / LMB  Attack    K / RMB  Guard    Space  Dodge    Esc  Pause');
  const foe = $('foe');
  foe.hidden = !v.foe.name;
  if (!foe.hidden) {
    foe.firstElementChild.textContent = v.foe.name;
    foe.querySelector('i').style.width = v.foe.hp*100+'%';
    foe.lastElementChild.textContent = v.foe.windup>0?'◆  INCOMING  ◆':v.foe.delay>0?'Recovering':'';
  }
  const marker = $('marker');
  marker.hidden=!!nearby || !!v.near || (!foe.hidden && v.distance<5);
  const onscreen = v.x>.1 && v.x<.9 && v.y>.14 && v.y<.78;
  marker.style.left = (onscreen?v.x:.5-Math.sin(v.angle)*.37)*(n?50:100)+'%';
  marker.style.top = (onscreen?v.y:.46-Math.cos(v.angle)*.24)*(n>1?50:100)+'%';
  marker.firstElementChild.textContent = onscreen?'◆':'➤';
  marker.firstElementChild.style.transform = onscreen?'':'rotate('+(-v.angle-Math.PI/2)+'rad)';
  marker.lastElementChild.textContent = (v.target==='pin'?'Waypoint':v.target==='trailhead'&&!label(v.target)?'East fork':label(v.target))+'  ·  '+Math.ceil(v.distance)+' m';
  marker.dataset.target = v.target;
  $('prompt').hidden = !v.near || todo[v.near]==='watch';
  if (v.revive || v.hp<=0) $('prompt').hidden=false;
  set('prompt',v.hp<=0?'Fallen   ·   '+v.down+'s':(pad?'A':touch.active?'Use':'E')+'   ·   '+(v.revive?'Revive   × 3':label(v.near)));
}

async function start() {
  if (!window.Engine) throw new Error('The Godot engine is missing. Reload to try again.');
  const missing = Engine.getMissingFeatures({threads:false});
  if (missing.length) throw new Error('This browser needs '+missing.join(', ')+'. Try a desktop browser with hardware acceleration.');
  recover(localStorage,slots);
  const stored=localStorage.getItem(selectedSlot);
  slot=slots.includes(stored)?stored:saveKey;
  const rawSlot=localStorage.getItem(slot);
  creating=rawSlot===null;
  state=enroll(readSave(rawSlot));tracking=!!state.guildGuide;hero=actor(state);
  worldMission(state);
  todo = objectives(state);
  stats = loadout(state);
  window.addEventListener('pagehide',()=>{
    if(arrival||!latest || latest.inside || state.exit || state.stage!=='complete' || !['road','arena'].includes(state.zone)) return;
    const {px,pz,yaw}=latest;
    if(state.position && Math.hypot(px-state.position[0],pz-state.position[1])<2) return;
    state.position=[px,pz,yaw];
    save();
  });
  window.chapter = {
    start:()=>JSON.stringify({...state,wilds:content.campaign.wilds,resources:content.campaign.finds,...actor(state),atlas:content.atlas,enemies,clueIds:clues.map(c=>c.id),targets:Object.keys(todo)}),
    ready() {clearTimeout(window.startupTimer);$('loading').hidden=true;$('hud').hidden=false;if(creating)newHero();},
    checkpoint(zone) {
      $('prompt').hidden=true;
      $('collect').hidden=true;
      nearby=null;
      if (zone!=='road' && zone!=='arena') delete state.position;
      state.zone=zone;save();
    },
    track(x,z,yaw) {
      state.position=[x,z,yaw];
      delete state.exit;
      save();
    },
    clearPin(){pin=null;feedback('Waypoint reached','holy');},
    defeat(id,x,z,raw,boss,proof) {
      const evidence=JSON.parse(proof||"{}");
      const contributors=JSON.parse(raw);
      const hunt=content.contracts.find(h=>id.startsWith(h.id+'#'));
      const gains=[];
      for(const s of members()){
        if(!contributors.includes(s.career.uid))continue;
        const message=award(s,id,{hunt,boss,evidence:evidence[s.career.uid],dungeon:!!field?.inside,ordinary:!!content.campaign.wilds[id]});
        if(id.startsWith('orchard-cellar-')){
          const h=content.contracts.find(c=>c.key==='orchard-rot'),g=s.career.guild[h.id];
          if(g)g.count=Math.min(g.count+1,h.count);
        }
        if(message)gains.push((s.name||s.classId)+' · '+message);
        persist(s);
      }
      if(gains.length)feedback(gains.join(' / '),'holy');
      if(hunt)return;
      if(Object.hasOwn(content.campaign.wilds,id)){
        if(forage(state,id)){
          const wild=content.campaign.wilds[id];
          save();feedback(wild.name+'   ·   +1 '+items[wild.loot].name,'holy');
        }
        return;
      }
      if (step) {
        const name=step.name;
        if (resolve(state,id,'defeat')) { save(); feedback(name+' defeated','holy'); }
        return;
      }
      defeat(state,id,x,z);
      save();
      if (state.kills.length===1) loot();
      else feedback(enemies.find(e=>e.id===id).name+' defeated','holy');
    },
    death() {
      died = true;
      show(step?.area.name || 'The lower road','You have fallen','Your evidence, equipment and victories are safe. Watch for the red ring and guard or dodge as it expands.',
        [['Retry at checkpoint',()=>{
          if (!party.guests.size && !online.hosting) return location.reload();
          retry=true; died=false;close();
        }],['Return to Runalis menu',()=>$('return').click()]]);
    },
    watch(dt) {
      const beat = Math.floor(riteTime/5);
      if (riteTime===0 || beat!==Math.floor((riteTime+dt)/5)) feedback(rites[Math.floor((riteTime+dt)/5)],'info');
      riteTime+=dt;
      if (riteTime>=17) {
        state.flags.push('mercy.riteFinished');
        save();
        talk('act1Marked');
      }
    },
    input() {
      const wasOpen=!panel.hidden;
      if (preview) return JSON.stringify({preview});
      const input = seat.sample(party.guests.has('pad0'));
      const guests=party.sample((vote||livePanel||!wasOpen && panel.hidden) && !document.hidden);
      touch.apply(input);
      const stopped=(!livePanel&&(wasOpen || !panel.hidden)) || $('survey').open || document.hidden;
      online.input(input,stopped,vote?.message);
      if(vote){voteStep(guests);return 'null';}
      if (stopped || online.visiting) return 'null';
      if (retry) {retry=false;return '{"retry":true}';}
      if(livePanel){
        for(const key in input)input[key]=typeof input[key]==='number'?0:false;
        input.reading=true;
      }
      for(const [id,meal] of Object.entries(meals)){
        if(id==='leader')input.ration=meal;
        else if(guests[id])guests[id].input.ration=meal;
        delete meals[id];
      }
      if (ration) {input.ration=ration; ration=null;}
      const sail=arrival;arrival=null;
      return JSON.stringify({...input,guests,hero,sail,berths:hasVoyage(state),estate:hall,hunt:guideHunt(),stats,field,pin,exit:state.exit,stage:state.stage,targets:Object.keys(todo),rite:todo.covenantHealingRite==='watch'});
    }, use, frame, feedback
  };
  const engine = new Engine({executable:'vendor/godot',canvas:$('canvas'),canvasResizePolicy:2,
    onExit:()=>fail3D('The engine stopped. Reload to resume your checkpoint.'),
    onProgress:(n,total)=>{if(total){$('progress').max=total;$('progress').value=n;}}});
  $('canvas').addEventListener('webglcontextlost',()=>fail3D('Graphics context lost. Reload to resume.'));
  const version = document.querySelector('[name="runalis-release"]').content;
  await Promise.all([engine.init('vendor/godot'),engine.preloadFile('chapter.pck?v='+version,'chapter.pck')]);
  await engine.start({args:['--main-pack','chapter.pck']});
}
start().catch(error=>{clearTimeout(window.startupTimer);fail3D(error.message || 'Check browser storage and graphics support, then reload.');});
