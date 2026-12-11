import {TILE} from './data.js';
import {bellwadeState} from './bellwadeQuestData.js';
import {ensureOrder} from './yourOrder.js';
import {setStoryFlag} from './storyProgress.js';
import {startQuest,updateQuestStageCompletion,openDialogue} from './dialogueSystem.js';
import {entryParty,requestPartyEntry} from './partyEntrySystem.js';
import {objectInInteractionRange} from './interactionRange.js';
import {findNearestActorPassablePoint,hasLineOfSight,isActorPositionPassable} from './world.js';
import {addItem,countItem,removeItem} from './player.js';
import {playSfx} from './audioSystem.js';
import {setGuildCompanionDuty} from './livingAdventurers.js';
import {openWorkshopService} from './workshopService.js';
import {clearPartyTravelCombatState} from './hubSystem.js';
import {STEAMHALL,HARBOUR,STEWARDSHIP,FOLLOWING,STEAMHALL_HALL,STEAMHALL_DOCK,STEAMHALL_LANDING,
 STEAMHALL_PROSPECTS,PURPOSES,FACILITIES} from './steamhallData.js';
import {inSteamhall,inSteamhallLanding,insideSteamhallHall,steamPoint} from './steamhallSite.js';

const WORK_POSTS={workshop:[275.5,19],infirmary:[284,15],archives:[285,13],quarters:[270,20],shrine:[282,15],garden:[274,27]};
const owner=p=>p?.questOwner||p;
const facts=p=>owner(p)?.story?.flags?.steamhall||{};
const charter=p=>owner(p)?.yourOrder?.steamhall;
const access=p=>bellwadeState(p).bridgeOpen===true;
const yardNpc=(w,id)=>w.continentRuntime?.findObject(id)||w.objects?.find(o=>o.id===id);
const mark=(p,id,value=true)=>setStoryFlag(owner(p),'steamhall.'+id,value);
const history=(o,line)=>{
 o.history??=[];o.history.push(line);if(o.history.length>40)o.history.shift();
};
const founded=p=>!!charter(p)?.founded;
const sync=(p,id)=>{
 p=owner(p);
 for(let i=0;i<6;i++){
  const q=p.quests?.active?.[id];
  if(!q)return;
  for(const o of q.objectives)o.current=facts(p)[o.flag?.split('.')[1]]?o.required:0;
  if(!updateQuestStageCompletion(p,id))return;
 }
};
function journal(p){
 for(const id of [STEAMHALL,HARBOUR,STEWARDSHIP,FOLLOWING])sync(p,id);
}
function save(game){game.save?.(false);}
function progress(game,id,value=true){
 mark(game.player,id,value);journal(game.player);save(game);
}

const option=(id,text,response)=>({id,label:text,text,response,steamhallAction:id,closeAfterResponse:true,saveCheckpoint:true});
const leave={id:'leave',label:'Leave.',text:'Leave.',close:true};
const node=(npc,text,choices)=>({id:'steamhall-dialogue-'+npc.steamhallNpc,speaker:npc.name,text,
 runtimeChoices:[...choices,leave],appendNpcQuestOptions:false});

export function steamhallDialogue(npc,p,w){
 const role=npc.steamhallNpc,s=facts(p),o=charter(p);
 if(!role)return null;
 if(!access(p))return node(npc,'The old approach is closed. Speak to the people at Pilgrim Crossing first.',[]);
 if(role==='sylvester'){
  const choices=[
   option('history','What is this place?','Steamhall. The old fellowship kept a lamp here for travellers. Trade fell away after the Blight, and one winter nobody came back.'),
   option('harbour','How do I get the ship running?',s.repaired?'The harbour is working. Board at the wharf and use the route chart.':
    s.component?'You have the lens. Fit it at the harbour beacon.':s.inspected?'Bleed the old service line by the workshop, then unbolt the door. The spare lens ought to still be on its rack.':
    'Follow the yard east. Inspect the dark beacon beside the ship, then check the service door by the workshop.'),
   option('stewardship','Could I make this place my own?',s.home?
    'You already have a home. If you want to found an Order, ask a willing person to stand with you. The folk in the yard can tell you what they need.':
    'Use the hall while you decide. If you want a home, take the hearth fittings from the service yard, then set them at the hearth.'),
   option('cat','You’re a cat.','Very good. Now keep your wet boots off the good bench.')
  ];
  if(s.home&&!o?.founded&&!o?.facilities?.workshop)choices.push(option('homeWorkshop','Repair the workbench · 2 Iron Scrap.',
   'Bring your scrap to the bench, and I’ll show you which fittings still hold.'));
  if(s.home&&!s.recognized)choices.push(option('recognition','Could Orrakai recognize my claim?','Ask Warden Mael when you see him in Orrakai. The fellowship’s old claim lapsed. The hall and ship are yours to use while he thinks it over.'));
  if(s.home&&s.founder&&!o?.founded&&!o?.purpose)for(const [i,name] of PURPOSES.entries())
   choices.push(option('purpose:'+i,'Found with a purpose · '+name,'An intention is enough to begin. Confirm your charter when you’re ready.'));
  if(!o?.founded&&o?.purpose&&s.founder&&s.home)
   choices.push(option('found','Confirm the founding.','There. You have a charter. Use the Order Ledger to choose a name, put people to work and decide what comes next.'));
  if(o?.founded){
   choices.push(option('ledger','Open the Order Ledger.','Your charter, assignments and reports are all there. The living quarters still do what living quarters do.'));
   choices.push(option('orderWork','What should the Order work on?',!o.facilities.workshop?
    'Start with the workshop. Set aside two pieces of Iron Scrap and approve the repair in the Ledger. Orrin knows his way around a bench.':
    !s.staffed?'Give a member a post beside a working facility. When there is something to collect, you will find it under Reports.':
    !o.doctrine?'There are people here now who will have to live by your decisions. Read the doctrines in the Ledger and tell them where you stand.':
    'Check Reports when you return. You can change work assignments as people and materials come in.'));
  }
  return node(npc,s.greeted?'The wharf’s east of the threshold. The hearth is where you left it.':
   'Mind the third board. It’s worse than it looks. Yes, that was me. If you came for the ship, it isn’t sailing. If you came for the hall, wipe your boots.',choices);
 }
 if(role==='chart'||role==='return'){
  const onShip=role==='chart',ready=onShip?s.repaired:s.voyage;
  const route=onShip?'Lantern Bank':'Steamhall';
  return node(npc,ready?'Available berth · '+route+'. The party must agree before departure.':
   'The signal is dark. Steamhall’s beacon must be restored before departure.',ready?
    [{id:'sail',label:'Sail to '+route+'.',steamhallAction:onShip?'sail:landing':'sail:home',close:true}]:[]);
 }
 if(role==='office')return node(npc,'Steamhall and Lantern Bank share one coastal reach. '+(s.repaired?
  'The route is open. Take the boarding ramp and speak to the onboard chart.':'Repair the beacon to open both directions.'),[]);
 if(role==='prospect'){
  const prospect=STEAMHALL_PROSPECTS[npc.id];
  const post=o?.members?.[npc.id]?.assignment;
  return node(npc,post?'I’ll be at the '+FACILITIES[post]?.name+' if you need me.':prospect?.line||'Have you spoken to Sylvester?',[]);
 }
 if(role==='dockhand')return node(npc,s.nellaLead?
  'Nella said you might come. The household upriver left a parcel beside the inland marker.':
  'I kept a parcel by the inland marker for any traveller willing to come this far.',
  s.voyage?[option('lead','Ask about the parcel.','Follow the planks inland and look by the marker. You can return from the route chart.')]:[]);
 if(role==='ledger')return node(npc,'The Order Ledger records your charter and the work entrusted to its members.',
  o?.founded?[option('ledger','Read the Order Ledger.','')]:[]);
 return null;
}

function npcId(npc){return npc?.npcId||npc?.id;}
function recruitment(npc,p){
 const id=npcId(npc),s=facts(p),o=charter(p),prospect=STEAMHALL_PROSPECTS[id];
 if(!id||!npc?.name||npc.depleted||npc.hostile||!access(p)||npc.steamhallNpc&&npc.steamhallNpc!=='prospect')return null;
 if(!['npc','merchant','bankService','guildClerk'].includes(npc.kind)&&!npc.npcId&&!npc.guildContractVendor)return null;
 const nella=id==='bellwade-nella'&&!bellwadeState(p).culled;
 if(!founded(p)&&!(s.home&&(prospect||nella)))return null;
 if(o?.members?.[id])return {id,outcome:'existing',reply:'We already have an agreement. Look for my work in the Order Ledger.'};
 if(id==='wardenMael')return {id,outcome:'refusal',reply:'I answer to Orrakai and to the Empire. I can recognize a claim. I cannot exchange my commission for your charter.'};
 if(id==='lightwardenCaelen'||/callworth/i.test(npc.name))return {id,outcome:'refusal',reply:'My vows bind me to the Covenant. I’ll judge your Order by the people it helps.'};
 if(id==='maraVell'){
  if(!o?.facilities?.infirmary||o.doctrine==='forbidden')return {id,outcome:'conditional',reply:'Orrakai needs my remedies. If you build an infirmary and keep its work safe, I can send advice without leaving my patients.'};
  return {id,outcome:'affiliate',reply:'I’ll help your infirmary from here. My patients still need to find me at the Root & Retort.'};
 }
 if(npc.livingAdventurer)return {id,outcome:'affiliate',reply:'I’d keep my Guild contract, but I can take on work for your people between expeditions.'};
 if(nella)return {id,outcome:'affiliate',reply:'The river families need me at the crossing. I’ll send news and help people find your door.'};
 if(prospect)return {id,outcome:'member',reply:'I’ll put my name down. I can stay here and help with the work I know.'};
 if(npc.questId||npc.bellwadeNpc||npc.lastwatchNpc||npc.guildContractVendor||npc.instructorType)
  return {id,outcome:'refusal',reply:'People depend on finding me here. I won’t leave that duty for a new charter.'};
 const merchant=npc.shopId||npc.shopType||npc.tailorService||npc.skillMerchant||npc.workshopService||npc.kind==='merchant'||/merchant|trader|smith/i.test(npc.name);
 if(merchant)return {id,outcome:'affiliate',reply:'I can trade with your people, provided I keep my own counter and customers.'};
 const guard=npc.workRole==='guard'||/watch|guard|sergeant/i.test(npc.name);
 if(guard&&!o?.facilities?.quarters)return {id,outcome:'conditional',reply:'If you want someone on the watch, set up quarters first. I still owe my shifts here.'};
 if(!s.recognized&&!guard)return {id,outcome:'conditional',reply:'I’d like to know whose claim this is before I give my word. Ask Mael to put Steamhall on the record.'};
 if(o?.doctrine==='forbidden')return {id,outcome:'refusal',reply:'I’ve heard what you allow below the hall. I don’t want my name on that charter.'};
 return {id,outcome:'member',reply:'I’ll sign. My work here still needs doing, but I can make time for Steamhall.'};
}

export function steamhallSharedChoices(npc,p){
 const result=recruitment(npc,p),choices=[];
 if(result)choices.push(option('recruit','Discuss joining my Order.',result.reply));
 if(npcId(npc)==='wardenMael'&&facts(p).recognition&&!facts(p).recognized)
  choices.push(option('recognize','I found Steamhall. Sylvester says the old fellowship’s claim has lapsed.',
   'I can recognize your claim provisionally. Keep the place safe and honour your obligations. We’ll speak again when there’s something to put on the record.'));
 return choices;
}

export function applySteamhallDialogue(action,p,w,npc){
 const s=facts(p),o=charter(p);
 if(action==='harbour')startQuest(owner(p),HARBOUR);
 else if(action==='stewardship'){
  startQuest(owner(p),STEWARDSHIP);mark(p,'stewardship');
 }else if(action==='recognition'&&s.home)mark(p,'recognition');
 else if(action==='recognize'&&npcId(npc)==='wardenMael'&&s.recognition)mark(p,'recognized');
 else if(action==='lead'&&s.voyage)mark(p,'lead');
 else if(action==='recruit'){
  const offer=recruitment(npc,p);
  if(!offer||!['member','affiliate'].includes(offer.outcome))return;
  const data=ensureOrder(owner(p));
  const order=data.steamhall||={members:{},facilities:{},history:[]};
  if(Object.keys(order.members).length>=64||order.members[offer.id])return;
  const prospect=STEAMHALL_PROSPECTS[offer.id];
  order.members[offer.id]={id:offer.id,name:npc.name,status:offer.outcome,
   profession:prospect?.profession||npc.workRole||npc.instructorType||(npc.livingAdventurer?'adventurer':'liaison'),
   assignment:'',loyalty:0};
  history(order,npc.name+' joined as '+(offer.outcome==='member'?'a member.':'an affiliate.'));
  mark(p,'founder');
 }else if(action.startsWith('purpose:')&&s.home&&s.founder&&o&&!o.founded){
  o.purpose=PURPOSES[Number(action.slice(8))]||PURPOSES[0];
 }else if(action==='found'&&s.home&&s.founder&&o?.purpose&&!o.founded){
  Object.assign(o,{founded:true,name:'The Steamhall Fellowship',title:'Founder',color:'#a98252',symbol:'lamp',description:''});
  history(o,'Your Order was founded at Steamhall.');mark(p,'founded');
  startQuest(owner(p),FOLLOWING);
 }else if(action.startsWith('sail:')||action==='ledger'||action==='homeWorkshop'){
  w.steamhallDecision={action,actor:p,id:npc?.id};
 }
 journal(p);
}

function depart(game,actor,id,toLanding){
 const w=game.world,p=game.player,point=steamPoint(...(toLanding?STEAMHALL_LANDING:STEAMHALL_DOCK));
 const valid=()=>{
  const s=facts(p),o=yardNpc(w,id);
  return w===game.world&&!game.loading&&!game.transitioning&&access(p)&&(toLanding?s.repaired:s.voyage)&&o&&
   (toLanding?inSteamhall(actor.x,actor.y):inSteamhallLanding(actor.x,actor.y))&&
   objectInInteractionRange(actor,o)&&entryParty(p).every(a=>a.hp>0&&!a.dead&&!a.downedState&&!a.networkDisconnected&&!a.controllerDisconnected&&Math.hypot(a.x-o.x,a.y-o.y)<180);
 };
 if(!valid()){game.log?.('Gather the whole party at the route chart.');return;}
 const commit=()=>{
  if(!valid())return;
  clearPartyTravelCombatState(game);
  for(const [i,a] of entryParty(p).entries()){
   const arrival=findNearestActorPassablePoint(w,point.x+((i%2)*2-1)*16,point.y+Math.floor(i/2)*36,12);
   Object.assign(a,arrival,{currentPosition:{...arrival},moveTarget:null,vx:0,vy:0,steamhallVoyage:toLanding});
   for(const summon of a.summons||[])Object.assign(summon,arrival);
  }
  game.camera={x:p.x-(game.canvas?.width||0)/2,y:p.y-(game.canvas?.height||0)/2};
  if(toLanding){
   mark(p,'voyage');mark(p,'nellaLead',!!charter(p)?.members?.['bellwade-nella']&&!bellwadeState(p).culled);
  }
  w.continentRuntime?.refresh(game);
  playSfx('quest',{volume:.55});journal(p);save(game);
 };
 if(requestPartyEntry(game,{key:'steamhall-voyage:'+toLanding,title:toLanding?'Lantern Bank':'Steamhall',
  kind:'travel',initiator:actor,commit}))commit();
}

export function handleSteamhallInteraction(view,o){
 if(!o.steamhallAction)return false;
 const game=view.hostGame||view,actor=view.player,s=facts(game.player),state=charter(game.player);
 if(!access(game.player))return true;
 if(!objectInInteractionRange(actor,o)||!hasLineOfSight(game.world,actor.x,actor.y,o.x,o.y))return true;
 switch(o.steamhallAction){
 case 'register':game.log?.('The fellowship kept this coast open with a signal lamp. Take the service stair for its head lens.');break;
 case 'beacon':
  if(!game.player.quests?.active?.[HARBOUR]&&!s.repaired)startQuest(game.player,HARBOUR);
  if(s.component&&!s.repaired){mark(game.player,'lensInstalled');progress(game,'repaired');playSfx('quest');game.log?.('The signal lamp lights and the steamship’s running lamps answer.');}
  else if(!s.inspected){progress(game,'inspected');game.log?.('The beacon is missing its lens. Search the service room by the workshop.');}
  else game.log?.(s.repaired?'The lamp is sending the harbour signal.':'The lens is in the lower service room.');
  break;
 case 'valve':
  if(!s.inspected)game.log?.('The copper line runs from the wharf to the service door. Check the beacon first.');
  else if(!s.pressure){progress(game,'pressure');playSfx('craft');game.log?.('Trapped steam vents from the line. The pressure lock releases with a heavy clunk.');}
  break;
 case 'service':
  if(s.pressure){progress(game,'service');game.log?.('The latch lifts. Check the lens rack on the other side of the service door.');}
  else game.log?.(s.inspected?'The door holds against its pressure lock. Open the bleed valve beside the copper line.':'Speak to Sylvester and inspect the harbour beacon first.');
  break;
 case 'lens':if(s.service&&!s.component){progress(game,'component');game.log?.('Recovered the copper signal lens. Fit it at the wharf beacon.');}break;
 case 'salvage':if(s.stewardship&&!s.salvage){progress(game,'salvage');game.log?.('Recovered the hearth fittings. Take them to the hearth.');}break;
 case 'hearth':if(s.salvage&&!s.home){progress(game,'home');playSfx('quest');game.log?.('The hearth draws again. The bunks are ready to use.');}break;
 case 'board':game.log?.(s.repaired?'Follow the ramp onto the steamship and use its route chart.':'The ship stays moored until the beacon works.');break;
 case 'chest':
  if(s.home&&actor.networkRemote&&game.onlineSession?.delegateService(actor,{type:'bank'},o))break;
  if(s.home)game.banking?.open(actor,o);
  break;
 case 'parcel':
  if(s.lead&&!s.parcel&&addItem(actor,'emberleaf',2)){
   progress(game,'parcel');game.log?.('The parcel holds dried herbs and a thank-you from the landing.');
  }
  break;
 case 'bench':
  if(state?.facilities?.workshop)openWorkshopService(view,o,'craft');
  else game.log?.('A working bench needs 2 Iron Scrap. Ask Sylvester or check the Order Ledger.');
  break;
 }
 return true;
}

export function updateSteamhall(game){
 const {world:w,player:p}=game;
 if(!p||w?.mode!=='overworld'||game.onlineSession?.role==='guest')return;
 const s=facts(p),o=charter(p),enabled=access(p);
 const display={access:enabled,repaired:!!s.repaired,home:!!s.home,service:!!s.service,pressure:!!s.pressure,visit:!!s.voyage,
  name:o?.founded?o.name:null,color:o?.color,symbol:o?.symbol,facilities:o?.facilities||{}};
 const prospectPosts=Object.keys(STEAMHALL_PROSPECTS).map(id=>o?.members?.[id]?.assignment||'');
 const key=JSON.stringify([display,s.greeted,s.component,s.salvage,s.stewardship,s.lead,s.parcel,prospectPosts]);
 if(w.steamhallProjection!==key){
  const firstProjection=!w.steamhallProjection;
  w.steamhallProjection=key;w.steamhallView=display;
  if(firstProjection){
   for(const actor of entryParty(p)){
    const inside=inSteamhall(actor.x,actor.y),invalidBerth=!enabled&&inSteamhallLanding(actor.x,actor.y);
    const surface=w.tiles[Math.floor(actor.y/TILE)]?.[Math.floor(actor.x/TILE)]?.steamhallSurface;
    const blocked=(inside||surface)&&!isActorPositionPassable(w,actor.x,actor.y,actor.radius||12);
    if(!enabled&&(inside||invalidBerth)||blocked){
     const anchor=!enabled||surface==='water'?steamPoint(281,36):{x:actor.x,y:actor.y};
     const point=findNearestActorPassablePoint(w,anchor.x,anchor.y,actor.radius||12);
     Object.assign(actor,point,{currentPosition:{...point},moveTarget:null,vx:0,vy:0});
    }
   }
  }
  const set=(id,fields)=>{const t=yardNpc(w,'steamhall-'+id);if(t)Object.assign(t,fields);};
  set('parcel',{depleted:!s.lead||!!s.parcel});
  set('bench',{workshopService:o?.facilities?.workshop?'craftsman':null});
  set('lens',{depleted:!s.service||!!s.component});
  set('salvage',{depleted:!s.stewardship||!!s.salvage});
  set('landing-ship',{depleted:!s.voyage});
  set('hearth',{kind:s.home?'campfire':'questInteractable',steamhallAction:s.home?null:'hearth',name:s.home?'Steamhall Hearth':'Restore Hearth and Bunks'});
  Object.keys(STEAMHALL_PROSPECTS).forEach((id,i)=>{
   const npc=yardNpc(w,id);if(!npc)return;
   const post=WORK_POSTS[prospectPosts[i]];
   const origin=steamPoint(276+i*3,28);
   const point=post?steamPoint(post[0]+i*.45,post[1]):origin;
   Object.assign(npc,point,{steamhallInterior:insideSteamhallHall(point),depleted:!s.stewardship});
  });
 }
 if(!game.dialogue?.active&&w.steamhallDecision){
  const d=w.steamhallDecision;delete w.steamhallDecision;
  if(d.action==='ledger')openSteamhallLedger(game,d.actor);
  else if(d.action==='homeWorkshop')repairHomeWorkbench(game,d.actor);
  else depart(game,d.actor,d.id,d.action==='sail:landing');
 }
 if(enabled&&!s.greeted&&!game.dialogue?.active&&game.dialogue&&game.started){
  const h=STEAMHALL_HALL;
  const a=entryParty(p).find(a=>a.x>=h.x*TILE&&a.x<(h.x+h.w)*TILE&&a.y>=h.y*TILE&&a.y<(h.y+h.h-1)*TILE);
  const cat=a&&yardNpc(w,'steamhall-sylvester');
  if(cat){
   if(!a.networkRemote)game.setUiOwner?.(a);
   startQuest(p,STEAMHALL);
   if(openDialogue(game.dialogue,cat,a,w)){progress(game,'greeted');}
  }
 }
 if(o?.founded&&(!o.nextReport||p.worldMemory?.elapsed>=o.nextReport))resolveOrderWork(game,o);
}

function resolveOrderWork(game,o){
 const now=Math.floor(game.player.worldMemory?.elapsed||0);
 if(!o.nextReport){o.nextReport=now+180;return;}
 if(now<o.nextReport)return;
 o.nextReport=now+180;
 const eligible=Object.values(o.members).filter(m=>m.assignment&&o.facilities[m.assignment]);
 const worker=eligible.find(m=>m.assignment===(o.doctrine==='shelter'?'garden':o.doctrine==='study'?'archives':o.doctrine==='forbidden'?'shrine':null))||eligible[0];
 if(!worker||o.stock)return;
 const item={garden:'emberleaf',infirmary:'bloodmossFortifier',workshop:'ironScrap',archives:'arcaneDust',quarters:'echorynSoftwood',shrine:'arcaneDust'}[worker.assignment];
 if(!item)return;
 o.stock={item,qty:1,worker:worker.name};worker.loyalty=Math.min(10,(worker.loyalty||0)+1);
 history(o,worker.name+' completed work at '+FACILITIES[worker.assignment].name+'.');
 save(game);
}

function repairHomeWorkbench(game,actor){
 if(actor!==game.player||!facts(actor).home)return;
 const data=ensureOrder(actor);
 data.steamhall??={members:{},facilities:{},history:[]};
 const bench=FACILITIES.workshop;
 if(data.steamhall.facilities.workshop)return;
 if(countItem(actor,bench.item)<bench.cost){game.log?.('The workbench needs 2 Iron Scrap.');return;}
 if(editCharter(game,actor,(order,p)=>{
  if(removeItem(p,bench.item,bench.cost)){order.facilities.workshop=true;history(order,'Repaired the workshop.');}
 })){game.log?.('The workbench is ready for crafting.');}
}

function editCharter(game,actor,action){
 if(actor!==game.player||!facts(actor).home||!charter(actor))return false;
 const p=actor,o=charter(p);
 const before={order:structuredClone(o),inventory:structuredClone(p.inventory),quests:structuredClone(p.quests),
  guildRoster:structuredClone(p.worldMemory?.livingAdventurers),
  flags:structuredClone(facts(p)),reputation:structuredClone(p.factionReputation)};
 action(o,p);
 journal(p);
 if(game.save?.(false)!==false)return true;
 p.yourOrder.steamhall=before.order;p.inventory=before.inventory;p.quests=before.quests;
 setStoryFlag(p,'steamhall',before.flags);p.factionReputation=before.reputation;
 if(p.worldMemory)p.worldMemory.livingAdventurers=before.guildRoster;
 game.log?.('The change could not be saved. Your charter and supplies were restored.');
 return false;
}

export function openSteamhallLedger(game,actor){
 if(typeof document==='undefined'||!founded(game.player))return false;
 if(actor!==game.player){game.log?.('The founder manages the charter. Ask Sylvester about current work.');return true;}
 document.getElementById('yourOrderLedger')?.remove();
 const layer=document.createElement('section'),panel=document.createElement('article');
 layer.id='yourOrderLedger';layer.className='steamhall-ledger active';layer.append(panel);
 layer.setAttribute('role','dialog');layer.setAttribute('aria-label','Order Ledger');
 const close=()=>{layer.remove();game.canvas?.focus?.();};
 game.keys?.clear();
 layer.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();}});
 layer.addEventListener('click',e=>{if(e.target===layer)close();});
 document.body.append(layer);
 const render=()=>{
  const o=charter(actor);
  panel.replaceChildren();
  const add=(tag,label,parent=panel)=>{const e=document.createElement(tag);e.textContent=label;parent.append(e);return e;};
  const button=(label,run,parent=panel)=>{const b=add('button',label,parent);b.type='button';b.onclick=run;return b;};
  const act=fn=>{editCharter(game,actor,fn);render();};
  const header=add('header','');add('h2','Order Ledger',header);button('Close',close,header);
  add('h3',o.name);add('p',o.title+' · '+o.purpose);
  add('p',facts(actor).recognized?'Provisionally recognized by Orrakai.':'Independent charter. Sylvester can explain recognition.');
  const form=add('form','');
  const fields=[['name','Name',36],['title','Leadership title',24],['description','Declaration',120]];
  for(const [key,label,limit] of fields){
   const l=add('label',label,form),input=document.createElement('input');
   Object.assign(input,{name:key,maxLength:limit,value:o[key]||''});l.append(input);
  }
  const banner=add('label','Banner',form),symbol=document.createElement('select');
  symbol.name='symbol';
  for(const chosen of ['lamp','anchor','cross','book']){const entry=add('option',chosen,symbol);entry.value=chosen;entry.selected=o.symbol===chosen;}
  banner.append(symbol);
  const color=document.createElement('input');Object.assign(color,{type:'color',name:'color',value:o.color||'#a98252'});banner.append(color);
  const submit=add('button','Save charter',form);submit.type='submit';
  form.onsubmit=e=>{
   e.preventDefault();const fields=new FormData(form);
   act(o=>{
    const text=(key,length)=>String(fields.get(key)||'').trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,length);
    o.name=text('name',36)||'The Steamhall Fellowship';o.title=text('title',24)||'Founder';
    o.description=text('description',120);o.symbol=fields.get('symbol');o.color=fields.get('color');
   });
  };
  add('h3','Steamhall');
  for(const [id,f] of Object.entries(FACILITIES)){
   const label=f.name+' · '+(o.facilities[id]?f.service:f.cost+' '+({ironScrap:'Iron Scrap',echorynSoftwood:'Echoryn Softwood'}[f.item]));
   if(o.facilities[id])add('p',label);
   else{
    const b=button('Build '+label,()=>{
     if(countItem(actor,f.item)<f.cost)return;
     act((data,p)=>{if(!data.facilities[id]&&removeItem(p,f.item,f.cost)){data.facilities[id]=true;history(data,'Built '+f.name+'.');}});
    });
    b.disabled=countItem(actor,f.item)<f.cost;
   }
  }
  add('h3','Members');
  for(const m of Object.values(o.members)){
   const row=add('div','');add('p',m.name+' · '+m.status+' · '+m.profession+' · '+(m.assignment?FACILITIES[m.assignment]?.name:'Available'),row);
   const select=document.createElement('select');row.append(select);select.setAttribute('aria-label','Assign '+m.name);
   const blank=add('option','No assignment',select);blank.value='';
   const prospect=STEAMHALL_PROSPECTS[m.id];
   if(prospect)add('p','Preferred work · '+FACILITIES[prospect.interest].name,row);
   for(const [id,f] of Object.entries(FACILITIES))if(o.facilities[id]&&(m.status==='member'||['archives','workshop'].includes(id))){
    const opt=add('option',f.name,select);opt.value=id;opt.selected=m.assignment===id;
   }
   select.onchange=()=>act((o,p)=>{
    m.assignment=select.value;
    if(m.assignment){
     mark(p,'staffed');
     if(m.assignment===prospect?.interest&&!m.firstPreferredWork){
      m.firstPreferredWork=true;m.loyalty=(m.loyalty||0)+1;
      history(o,m.name+' took up their preferred work at the '+FACILITIES[m.assignment].name+'.');
     }
    }
   });
   const adventurer=(actor.worldMemory?.livingAdventurers||[]).find(record=>record.id===m.id);
   if(adventurer){
    const active=adventurer.hired&&m.fieldDuty;
    button(active?'End field assignment':'Assign as field companion',()=>act(order=>{
     if(!adventurer.hired||active)setGuildCompanionDuty(game,m.id,!active);
     for(const member of Object.values(order.members))member.fieldDuty=false;
     m.fieldDuty=!active;
     history(order,m.name+(active?' returned to Guild duties.':' took a field assignment.'));
    }),row);
   }
   button('Release '+m.name,()=>act(o=>{
    if(adventurer?.hired&&m.fieldDuty)setGuildCompanionDuty(game,m.id,false);
    delete o.members[m.id];history(o,m.name+' was released from their obligations.');
   }),row);
  }
  add('h3','Doctrine');
  if(!facts(actor).staffed)add('p','Assign a member to a working facility to ratify a doctrine.');
  else for(const [id,label] of [['shelter','Shelter for travellers'],['study','Open study'],['forbidden','Permit private rites and forbidden research']]){
   if(id==='forbidden'&&!o.facilities.shrine)continue;
   const b=button(label,()=>act((o,p)=>{
    o.doctrine=id;mark(p,'doctrine');history(o,'Ratified: '+label+'.');
    for(const m of Object.values(o.members)){
     if(m.profession==='herbalist'&&id==='forbidden'){
      m.loyalty=(m.loyalty||0)-2;m.assignment='';history(o,m.name+' withdrew from assigned duties over the private rites.');
     }
    }
   }));
   b.disabled=o.doctrine===id;
  }
  add('h3','Reports and history');
  if(facts(actor).voyage&&facts(actor).staffed&&!o.landingPetition){
   add('p','Edda Shore sent word that two displaced households need shelter before the next tide.');
   const petition=(choice,line,standing)=>act((order,p)=>{
    order.landingPetition=choice;history(order,line);
    if(standing){p.factionReputation??={};p.factionReputation.covenantOfLight=(p.factionReputation.covenantOfLight||0)+standing;}
   });
   button('Give the households the spare bunks',()=>petition('sheltered','Edda brought both households in from Lantern Bank. The Covenant took notice.',2));
   button('Refer them to Orrakai',()=>petition('referred','Edda carried the households’ names to Orrakai.'));
  }
  const supplies=Object.keys(o.facilities).length;
  add('p',o.doctrine&&supplies>=3&&Object.keys(o.members).length>=3?'Established Institution':facts(actor).recognized?'Recognized Order':'Founding Fellowship');
  if(o.stock)button('Collect supplies · '+o.stock.worker,()=>act((o,p)=>{if(addItem(p,o.stock.item,o.stock.qty))delete o.stock;}));
  for(const line of o.history.slice(-12).reverse())add('p',line);
 };
 render();panel.querySelector('button')?.focus();
 return true;
}
