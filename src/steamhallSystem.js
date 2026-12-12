import {menuDirection,directionalMenuItem} from './menuNavigation.js';
import {canReachSteamhallStation} from './interactionTargets.js';
import {ITEMS} from './data.js';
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
import {createWorld} from './world.js';
import {captureContinentalState,restoreContinentalState} from './continentPersistence.js';
import {commitPartyEconomySave,showLoadingScreen,hideLoadingScreen} from './gameSave.js';
import {clearPartyTravelCombatState} from './hubSystem.js';
import {STEAMHALL,HARBOUR,STEWARDSHIP,FOLLOWING,BERTHS,FITTINGS,SOUNDINGS,RESTORATION,
 STEAMHALL_PROSPECTS,STEAMHALL_QUESTS,PURPOSES,FACILITIES,STEAMHALL_MODE,STEAMHALL_TOLL,STEAMHALL_SURFACE_ARRIVAL,STEAMHALL_ZONE_ARRIVAL} from './steamhallData.js';
import {createSteamhallWorld,insideSteamhallHall,steamPoint,estatePoint} from './steamhallSite.js';

import {getSkillLevel,getSkillProgress,addSkillXP,syncLegacySkills} from './skills.js';

function train(p,id,xp){
 addSkillXP(p.skillState,id,xp);
 syncLegacySkills(p);
}
function fittingLock(p,key){
 const s=facts(p);
 if(!s.repaired)return 'Repair the harbour beacon first.';
 if(key==='keel'&&!s.parcel)return 'Find Edda’s parcel at Lantern Bank.';
 if(key==='condenser'&&!s.survey)return 'Survey Reed Cut first.';
 if(key==='condenser'&&getSkillLevel(owner(p).skillState,'seamanship')<2)return 'Requires Seamanship 2.';
 return '';
}
function routeLock(s,key){
 if(key==='home')return s.voyage?'':'Sail from Steamhall first';
 if(!s.repaired)return 'Restore the beacon';
 if(key==='reed'&&!s.keel)return 'Fit the shoal keel';
 if(key==='fen'&&!s.condenser)return 'Fit the condenser';
 return '';
}
const freightRuns=[
 {to:'landing',cargo:'sealed letters',item:'emberleaf'},
 {to:'reed',cargo:'gauge lanterns',item:'ironScrap'},
 {to:'fen',cargo:'empty timber sleds',item:'echorynSoftwood'}
];
const freightCount=s=>Number.isSafeInteger(s.runs)&&s.runs>=0?s.runs:0;
const nextFreight=s=>freightRuns[freightCount(s)%freightRuns.length];
const berthAt=npc=>Object.keys(BERTHS).find(key=>npc?.id==='steamhall-'+BERTHS[key].chart);
const WORK_POSTS={workshop:[275.5,19],infirmary:[284,15],archives:[257,5],quarters:[273,4],shrine:[285,4],barn:[255,30],garden:[274,27]};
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
const founder=p=>p===owner(p)&&!p.networkRemote;
const affiliatePosts={maraSmith:'workshop',sisterElian:'infirmary',kaelenDusk:'archives',bram:'quarters',
 orrakaiWaterDistribution:'garden',orrakaiWellStoresAttendant:'barn',covenantPhysician:'infirmary','bellwade-nella':'garden'};
const objectsToRites=m=>m.factionId==='covenantOfLight'||m.profession==='herbalist'||['sisterElian','covenantPhysician','maraVell'].includes(m.id);
function availablePost(member,id,doctrine){
 if(doctrine==='forbidden'&&objectsToRites(member))return false;
 const prospect=STEAMHALL_PROSPECTS[member.id];
 if(!id||!FACILITIES[id])return false;
 if(member.assignment===id)return true;
 if(member.id==='steamhall-ida')return id==='infirmary'||id==='garden';
 if(prospect)return id===prospect.interest;
 return member.remotePost===id||affiliatePosts[member.id]===id||member.id==='maraVell'&&id==='infirmary';
}
function rosterLabel(member){
 return member.status==='affiliate'?'Affiliate · stays at their post'+(member.assignment?' · '+FACILITIES[member.assignment]?.name:''):
  member.assignment?'Assigned · '+FACILITIES[member.assignment]?.name:'Unassigned';
}
function ledgerChoice(p){
 if(!p.networkRemote)return option('ledger','Read the Order Ledger.','');
 const roster=Object.values(charter(p)?.members||{}).map(m=>m.name+' · '+rosterLabel(m)).join('. ');
 return option('ledgerSummary','Review the Order roster.',(roster||'There are no members on the roster.')+'. The founder handles assignments and purchases.');
}
const sync=(p,id)=>{
 p=owner(p);
 for(let i=0;i<STEAMHALL_QUESTS[id].stages.length;i++){
  const q=p.quests?.active?.[id];
  if(!q)return;
  const stage=STEAMHALL_QUESTS[id]?.stages.find(candidate=>candidate.id===q.currentStageId);
  if(stage){
   q.currentStageTitle=stage.title;q.currentStageText=stage.text;
   for(const objective of q.objectives)objective.label=stage.objectives[0].label;
  }
  for(const o of q.objectives)o.current=facts(p)[o.flag?.split('.')[1]]?o.required:0;
  if(!updateQuestStageCompletion(p,id))return;
 }
};
function journal(p){
 p=owner(p);
 const s=facts(p),o=charter(p);
 if(s.voyage&&!s.delivered&&!p.quests?.active?.[SOUNDINGS])startQuest(p,SOUNDINGS);
 if(o?.founded&&!s.convoy&&!p.quests?.active?.[RESTORATION])startQuest(p,RESTORATION);
 if(o?.facilities?.quarters)mark(p,'quarters');
 if(o?.facilities?.barn)mark(p,'barn');
 if(o?.members?.['steamhall-kit']?.assignment==='quarters')mark(p,'runner');
 for(const id of Object.keys(STEAMHALL_QUESTS))sync(p,id);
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
 if((role==='toll'||role==='fitting')&&p.networkRemote)return node(npc,'A player on the host device can make purchases for this estate.',[]);
 if(role==='toll')return node(npc,!access(p)?'The road stays closed until the crossing is clear.':
  STEAMHALL_TOLL+' gold for the gate. It goes toward the hinges. You may come and go after that.',access(p)&&!s.tollPaid?[
   {id:'payToll',text:'Pay the toll ('+STEAMHALL_TOLL+' gold)',close:true,steamhallAction:'payToll'},
   {id:'declineToll',text:'Not now',close:true}
  ]:[]);
 if(role==='fitting'){
  const choices=[],lines=['SteamHull · Seamanship '+getSkillLevel(owner(p).skillState,'seamanship')];
  for(const [key,f] of Object.entries(FITTINGS)){
   const cost=f.cost+' '+ITEMS[f.item].name,lock=fittingLock(p,key);
   const missing=countItem(p,f.item)<f.cost;
   lines.push(f.name+' — '+(s[key]?'Installed. '+f.benefit:lock||cost+'. '+(missing?'You need more '+ITEMS[f.item].name+'.':f.benefit)));
   if(!s[key]&&!lock&&!missing)choices.push({id:key==='reinforced'?'upgradeGangway':'fit:'+key,text:'Install '+f.name+' ('+cost+')',close:true,steamhallAction:'fit:'+key});
  }
  return node(npc,lines.join('\n'),choices);
 }
 if(!access(p))return node(npc,'The old approach is closed. Speak to the people at Pilgrim Crossing first.',[]);
 if(role==='sylvester'){
  const choices=[
   option('history','What is this place?','Steamhall. The old fellowship kept a lamp here for travellers. Trade fell away after the Blight, and one winter nobody came back.'),
   option('harbour','How do I get the ship running?',s.repaired?'The harbour is working. Board at the wharf and use the route chart.':
    s.component?'You have the lens. Fit it at the harbour beacon.':s.service?'The service door is open. The lens is on the rack behind it.':
    s.pressure?'The pressure is gone. Unbolt the service door beside the valve.':s.inspected?'Bleed the old service line by the workshop, then unbolt the door. The spare lens ought to still be on its rack.':
    'Follow the yard east. Inspect the dark beacon beside the ship, then check the service door by the workshop.'),
   option('stewardship','Could I make this place my own?',s.home?
    'The hearth is working and your Personal Chest is open. Ask Orrin Vale in the yard just south of the hall to join. Bring his answer back to me. The Order Ledger is on the hall’s east side.':
    'Take the hearth fittings from the stores outside, west of the hall entrance. Bring them inside to the hearth. That will open your Personal Chest.'),
   option('cat','You’re a cat.','Very good. Now keep your wet boots off the good bench.')
  ];
  choices.push(option('guide','What needs doing next?',!s.voyage?'Repair the beacon and take the SteamHull to Lantern Bank.':
   !s.parcel?'Find Edda at Lantern Bank. Her parcel holds a sketch of the shoals.':
   !s.keel?'Bring three softwood to the fitting station north of the ship. A shoal keel will get you to Reed Cut.':
   !s.survey?'Sail to Reed Cut. Read the striped depth gauge on the east bank.':
   !s.condenser?'Four Iron Scrap at the drydock gets us a condenser. Then we can run all the way to Cinder Quay.':
   s.delivered?'Load freight at the onboard chart. Visit the named stop and unload here for supplies. Seamanship 4 increases the return cargo.':
   !s.manifest?'Look east of Cinder Quay for the last crew manifest.':'Use any route chart for the river line. The Ledger handles decorations, construction and duty rosters.'));
  if(s.home)choices.push(option('grounds','How do I improve the estate?','Use the Ledger in the east room to decorate. Found an Order to build. Kit needs quarters. Rue, Vesper and Bram wait west along the barn road. Construction and supply collections train Stewardship.'));
  if(founder(p)&&s.manifest&&!s.delivered)choices.push(option('delivered','Hand over the salt-stained manifest.','My sister signed this. She got the last families out. I’ll hang the old river pennant again. You’ve earned it.'));
  if(founder(p)&&s.runner&&s.barn&&!s.convoy)choices.push(option('convoy','Open the timber run with Kit.','A dry cart and a runner who knows the bends. The quarters and barn will bring in extra timber now.'));
  if(founder(p)&&s.home&&!o?.founded&&!o?.facilities?.workshop)choices.push(option('homeWorkshop','Repair the workbench · 2 Iron Scrap.',
   'Bring your scrap to the bench, and I’ll show you which fittings still hold.'));
  if(s.home&&!s.recognized)choices.push(option('recognition','Could Orrakai recognize my claim?','Ask Warden Mael when you see him in Orrakai. The fellowship’s old claim lapsed. The hall and ship are yours to use while he thinks it over.'));
  if(founder(p)&&s.home&&s.founder&&!o?.founded&&!o?.purpose)for(const [i,name] of PURPOSES.entries())
   choices.push(option('purpose:'+i,'Found with a purpose · '+name,'An intention is enough to begin. Confirm your charter when you’re ready.'));
  if(founder(p)&&!o?.founded&&o?.purpose&&s.founder&&s.home)
   choices.push(option('found','Confirm the founding.','There. You have a charter. Use the Order Ledger to choose a name, put people to work and decide what comes next.'));
  if(o?.founded){
   choices.push(ledgerChoice(p));
   choices.push(option('orderWork','What should the Order work on?',!o.facilities.workshop?
    'Start with the workshop. Set aside two pieces of Iron Scrap and approve the repair in the Ledger. Orrin knows his way around a bench.':
    !s.staffed?'Give a member a post beside a working facility. When there is something to collect, you will find it under Reports.':
    !o.doctrine?'There are people here now who will have to live by your decisions. Read the doctrines in the Ledger and tell them where you stand.':
    'Check Reports when you return. You can change work assignments as people and materials come in.'));
  }
  return node(npc,s.greeted?(!founder(p)&&!o?.founded?'The founder recruits and signs the charter. I can show you around in the meantime.':'The wharf’s east of the threshold. The hearth is where you left it.'):
   'Mind the third board. It’s worse than it looks. Yes, that was me. If you came for the ship, it isn’t sailing. If you came for the hall, wipe your boots.',choices);
 }
 if(['chart','return','office'].includes(role)){
  const here=berthAt(npc),choices=[],lines=['SteamHull · '+(BERTHS[here]?.name||'Port office')];
  for(const [key,stop] of Object.entries(BERTHS)){
   if(here===key)continue;
   const lock=here&&here!=='home'&&key!=='home'&&routeLock(s,here)||routeLock(s,key);
   lines.push(stop.name+' — '+(lock||'Open'));
   if(here&&!lock&&(here==='home'||s.voyage))choices.push({id:choices.length?'sail:'+key:'sail',label:'Sail to '+stop.name+'.',steamhallAction:'sail:'+key,close:true});
  }
  if(s.delivered){
   const run=nextFreight(s),destination=BERTHS[run.to].name;
   if(s.freight)lines.push('Aboard · '+run.cargo+' for '+destination+'.');
   else if(s.receipt)lines.push('Unload your return cargo at the Steamhall chart.');
   else lines.push('Freight · '+run.cargo+' to '+destination+'.');
   if(here==='home'&&founder(p)&&!s.freight){
    if(s.receipt)choices.push({id:'unload',text:'Unload '+s.receipt+' '+ITEMS[run.item].name,steamhallAction:'unload',close:true});
    else if(!routeLock(s,run.to))choices.push(option('load','Load freight for '+destination+'.','Cargo secured. Sail to '+destination+' and return here for supplies.'));
   }
  }
  lines.push(here?'Gather your party at the chart to sail.':'Ask Edda for the shoal chart. Board at the east wharf.');
  return node(npc,lines.join('\n'),choices);
 }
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
  s.home?[ledgerChoice(p)]:[]);
 return null;
}

function npcId(npc){return npc?.npcId||npc?.id;}
function recruitment(npc,p){
 const id=npcId(npc),s=facts(p),o=charter(p),prospect=STEAMHALL_PROSPECTS[id];
 if(!id||!npc?.name||npc.depleted||npc.hostile||!access(p)||npc.steamhallNpc&&!['prospect','dockhand'].includes(npc.steamhallNpc))return null;
 if(!['npc','merchant','bankService','guildClerk'].includes(npc.kind)&&!npc.npcId&&!npc.guildContractVendor)return null;
 const nella=id==='bellwade-nella'&&!bellwadeState(p).culled;
 if(!founded(p)&&!(s.home&&(prospect||nella)))return null;
 if(o?.members?.[id])return {id,outcome:'existing',reply:'We already have an agreement. Look for my work in the Order Ledger.'};
 if(id==='steamhall-dockhand')return s.delivered?
  {id,outcome:'affiliate',post:'archives',reply:'You found the manifest. I’ll keep a copy of every sailing for your archives. I still need to work this dock.'}:
  {id,outcome:'conditional',reply:'Find the last manifest and give it to Sylvester. Then we can talk about keeping records together.'};
 if(id==='wardenMael')return {id,outcome:'refusal',reply:'I answer to Orrakai and to the Empire. I can recognize a claim. I cannot exchange my commission for your charter.'};
 if(id==='lightwardenCaelen'||/callworth/i.test(npc.name))return {id,outcome:'refusal',reply:'My vows bind me to the Covenant. I’ll judge your Order by the people it helps.'};
 if(id==='maraVell'){
  if(!o?.facilities?.infirmary||o.doctrine==='forbidden')return {id,outcome:'conditional',reply:'Orrakai needs my remedies. If you build an infirmary and keep its work safe, I can send advice without leaving my patients.'};
  return {id,outcome:'affiliate',reply:'I’ll help your infirmary from here. My patients still need to find me at the Root & Retort.'};
 }
 if(npc.livingAdventurer)return {id,outcome:'affiliate',reply:'I’d keep my Guild contract, but I can take on work for your people between expeditions.'};
 if(nella)return {id,outcome:'affiliate',reply:'The river families need me at the crossing. I’ll send news and help people find your door.'};
 if(Object.hasOwn(affiliatePosts,id)){
  const post=affiliatePosts[id],name=FACILITIES[post].name;
  if(!o?.facilities?.[post])return {id,outcome:'conditional',reply:'I could help from here once you have a working '+name+'.'};
  if(npc.factionId==='covenantOfLight'&&o.doctrine==='forbidden')return {id,outcome:'refusal',reply:'I cannot answer to the Covenant and sponsor private rites.'};
  return {id,outcome:'affiliate',reply:'I must remain at my post. Put my name against the '+name+' and I’ll send what I can.'};
 }
 if(id==='steamhall-kit'&&!o?.facilities?.quarters)return {id,outcome:'conditional',reply:'I can run supplies, but I need a proper bunk when I come off the road. The expanded quarters are still closed.'};
 if(prospect&&['archives','shrine','barn'].includes(prospect.interest)){
  const f=FACILITIES[prospect.interest];
  if(!o?.facilities?.[prospect.interest])return {id,outcome:'conditional',reply:'Build the '+f.name+' first. Then we can talk.'};
  return {id,outcome:'member',reply:'I’ll join. Assign me to the '+f.name+' in the Ledger.'};
 }
 if(prospect)return {id,outcome:'member',reply:id==='steamhall-orrin'?'Count me in. Put me on the workshop in the Order Ledger once the bench is repaired.':
  id==='steamhall-ida'?'I’ll stay. Assign me to the Physic Garden or Infirmary in the Order Ledger.':'I’ll run supplies for the Order. Put me down for the quarters in the Ledger.'};
 // Only persistent speakers with a live dialogue path can affiliate. Their world duties stay intact.
 if((!npc.npcId&&!npc.dialogueId)||!['npc','merchant','bankService','guildClerk'].includes(npc.kind)||npc.temporary||npc.decorative||npc.disposition==='hostile')return null;
 if(npc.factionId==='covenantOfLight'&&o.doctrine==='forbidden')
  return {id,outcome:'refusal',reply:'Word of your private rites has reached the Covenant. I cannot sign your charter.'};
 const role=[npc.workRole,npc.role,npc.instructorType,npc.kind].join(' ').toLowerCase();
 if(/guard|warden|captain|commander|peacekeeper|bank/.test(role))
  return {id,outcome:'refusal',reply:'I hold a position of trust here. Your banner would leave people wondering whose orders I follow.'};
 const standing=owner(p).factionReputation?.[npc.factionId]||0;
 const trust=owner(p).companions?.[npc.companionId||id]?.relationship||0;
 if(standing<0||trust<0)return {id,outcome:'refusal',reply:'We have unfinished business. Set that right before asking me to put my name on your rolls.'};
 const post=npc.workshopService||/smith|artisan|craft/.test(role)?'workshop':
  /healer|medic|physician/.test(role)?'infirmary':/farm|herb/.test(role)?'garden':
  /merchant|trade|vendor/.test(role)||npc.skillMerchant?'barn':npc.instructorType?'archives':'quarters';
 if(!o.facilities[post])return {id,outcome:'conditional',reply:'I can only help at a distance. Get the '+FACILITIES[post].name+' running and ask me again.'};
 if(!s.recognized&&standing<2&&trust<1)
  return {id,outcome:'conditional',reply:'I need someone to vouch for your Order. Ask Sylvester about recognition from Warden Mael.'};
 return {id,outcome:'affiliate',post,reply:'I can send supplies to the '+FACILITIES[post].name+'. My neighbours still need me here, so count me as an affiliate.'};
}

export function steamhallSharedChoices(npc,p){
 const result=recruitment(npc,p),choices=[];
 if(result)choices.push(option('recruit',founder(p)?'Discuss joining my Order.':'Ask about the Order.',
  !founder(p)&&['member','affiliate'].includes(result.outcome)?'I’m willing to discuss it. Ask the founder to make the offer.':result.reply));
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
  if(!founder(p)||!offer||!['member','affiliate'].includes(offer.outcome))return;
  const data=ensureOrder(owner(p));
  const order=data.steamhall||={members:{},facilities:{},history:[]};
  if(Object.keys(order.members).length>=64||order.members[offer.id])return;
  const prospect=STEAMHALL_PROSPECTS[offer.id];
  order.members[offer.id]={id:offer.id,name:npc.name,status:offer.outcome,
   profession:prospect?.profession||npc.workRole||npc.instructorType||(npc.livingAdventurer?'adventurer':'liaison'),
   remotePost:offer.post||'',factionId:npc.factionId||'',assignment:'',loyalty:0};
  history(order,npc.name+' joined as '+(offer.outcome==='member'?'a member.':'an affiliate.'));
  mark(p,'founder');
 }else if(action.startsWith('purpose:')&&founder(p)&&s.home&&s.founder&&o&&!o.founded){
  o.purpose=PURPOSES[Number(action.slice(8))]||PURPOSES[0];
 }else if(action==='found'&&founder(p)&&s.home&&s.founder&&o?.purpose&&!o.founded){
  Object.assign(o,{founded:true,name:'The Steamhall Fellowship',title:'Founder',color:'#a98252',symbol:'lamp',description:''});
  history(o,'Your Order was founded at Steamhall.');mark(p,'founded');
  startQuest(owner(p),FOLLOWING);
 }else if(action==='load'&&founder(p)&&s.delivered&&berthAt(npc)==='home'&&!s.freight&&!s.receipt){
  mark(p,'freight',nextFreight(s).to);
 }else if(action==='unload'&&founder(p)&&s.receipt&&berthAt(npc)==='home'){
  w.steamhallDecision={action,actor:p,id:npc.id};
 }else if(action==='delivered'&&npc?.steamhallNpc==='sylvester'&&founder(p)&&s.manifest&&!s.delivered){
  mark(p,'delivered');train(p,'seamanship',220);
 }else if(action==='convoy'&&npc?.steamhallNpc==='sylvester'&&founder(p)&&s.runner&&s.barn&&!s.convoy){
  mark(p,'convoy');train(p,'stewardship',180);history(o,'Kit opened the timber run.');
 }else if(action.startsWith('fit:')||action.startsWith('sail:')||action==='ledger'||action==='homeWorkshop'||action==='payToll'||action==='upgradeGangway'){
  w.steamhallDecision={action,actor:p,id:npc?.id};
 }
 journal(p);
}

function placeParty(game,point){
 clearPartyTravelCombatState(game);
 for(const [i,actor] of entryParty(game.player).entries()){
  const arrival=findNearestActorPassablePoint(game.world,point.x+((i%2)*2-1)*16,point.y+Math.floor(i/2)*36,12);
  Object.assign(actor,arrival,{currentPosition:{...arrival},currentZone:game.world.name,moveTarget:null,vx:0,vy:0});
  for(const summon of actor.summons||[])Object.assign(summon,arrival);
 }
 const p=game.player;
 Object.assign(game.camera,{x:p.x-(game.canvas?.width||0)/2,y:p.y-(game.canvas?.height||0)/2});
}

function travel(game,actor,source,route){
 const origin=game.world,p=game.player;
 const valid=()=>game.world===origin&&!game.transitioning&&access(p)&&facts(p).tollPaid&&
  (!route.destination||!routeLock(facts(p),route.destination))&&
  yardNpc(origin,source.id)===source&&objectInInteractionRange(actor,source)&&
  entryParty(p).every(a=>a.hp>0&&!a.dead&&!a.downedState&&!a.networkDisconnected&&!a.controllerDisconnected&&Math.hypot(a.x-source.x,a.y-source.y)<180);
 if(!valid()){game.log?.('Gather the party at '+source.name+'.');return;}
 const commit=()=>{
  if(!valid())return;
  const apply=()=>{
   if(game.destroyed||game.world!==origin)return;
   const sameSurface=origin.mode==='overworld'&&!route.local;
   if(origin.mode==='overworld'&&!sameSurface){
    captureContinentalState(game);
    game.steamhallSurfaceWorld=origin;
   }
   if(!sameSurface)game.world=route.local?createSteamhallWorld():game.steamhallSurfaceWorld||createWorld({player:p});
   game.overworldState=null;
   if(!route.local){
    game.world.continentRuntime?.activate([route.point],p,true);
    if(!sameSurface)restoreContinentalState(game);
   }
   if(route.destination)mark(p,'berth',route.destination);
   if(route.destination&&facts(p).freight===route.destination){
    mark(p,'freight',false);
    mark(p,'receipt',getSkillLevel(p.skillState,'seamanship')>=4?3:2);
    game.log?.('Freight exchanged. Return to the SteamHull chart at Steamhall to unload.');
   }
   if(route.voyage){
    if(!facts(p).voyage)train(p,'seamanship',90);
    mark(p,'voyage');mark(p,'nellaLead',!!charter(p)?.members?.['bellwade-nella']&&!bellwadeState(p).culled);
   }
   game.world.steamhallView=steamhallPresentation(p,game.world);
   placeParty(game,route.point);
   game.world.continentRuntime?.refresh(game);
   updateSteamhall(game);journal(p);save(game);
  };
  if(typeof document==='undefined'){apply();return;}
  game.transitioning=true;showLoadingScreen(route.title);
  requestAnimationFrame(()=>setTimeout(()=>{
   try{
    game.transitioning=false;
    if(valid())apply();
   }finally{game.transitioning=false;hideLoadingScreen();}
  },160));
 };
 if(requestPartyEntry(game,{key:'steamhall:'+route.title,title:route.title,kind:'travel',initiator:actor,commit}))commit();
}

function depart(game,actor,id,destination){
 const w=game.world,s=facts(game.player),o=yardNpc(w,id);
 if(!o||!Object.hasOwn(BERTHS,destination)||routeLock(s,destination))return;
 const here=berthAt(o),stop=BERTHS[destination],local=destination==='home';
 if(!here||here===destination||(here==='home')!==(w.mode===STEAMHALL_MODE))return;
 if(here!=='home'&&(!s.voyage||routeLock(s,here)&&!local))return;
 travel(game,actor,o,{title:stop.name,local,voyage:!local,destination,
  point:local?estatePoint(...stop.point):steamPoint(...stop.point)});
}

function unloadFreight(game,actor,id){
 const p=game.player,s=facts(p),chart=yardNpc(game.world,id);
 if(actor!==p||!s.delivered||![2,3].includes(s.receipt)||!chart||berthAt(chart)!=='home'||!objectInInteractionRange(p,chart))return;
 const cargo=nextFreight(s),inventory=structuredClone(p.inventory),skill={...p.skillState.skills.seamanship},before={...s};
 if(!addItem(p,cargo.item,s.receipt)){game.log?.('Make room for the cargo first.');return;}
 mark(p,'receipt',0);mark(p,'runs',freightCount(s)+1);train(p,'seamanship',75);
 if(!commitPartyEconomySave(game,p)){
  p.inventory=inventory;p.skillState.skills.seamanship=skill;syncLegacySkills(p);
  setStoryFlag(p,'steamhall',before);
  game.log?.('Could not save. Your cargo is still aboard.');return;
 }
 game.log?.('Unloaded '+before.receipt+' '+ITEMS[cargo.item].name+'. +75 Seamanship.');
}

function purchase(game,actor,id,field){
 const w=game.world,p=game.player,s=facts(p),source=yardNpc(w,id);
 if(!source||!objectInInteractionRange(actor,source)||!access(p))return;
 if(actor.networkRemote){game.log?.('Ask a player on the host device to make the purchase.');return;}
 const upgrade=field!=='tollPaid';
 if(upgrade?source.steamhallNpc!=='fitting'||!Object.hasOwn(FITTINGS,field)||fittingLock(p,field):source.steamhallNpc!=='toll')return;
 if(s[field])return;
 const {item,cost}=FITTINGS[field]||{};
 if(upgrade?countItem(actor,item)<cost:actor.gold<STEAMHALL_TOLL){
  game.log?.(upgrade?'Bring '+cost+' '+ITEMS[item].name+'.':'The toll is '+STEAMHALL_TOLL+' gold. Sylvester will be here when you have it.');return;
 }
 const skill=upgrade?{...p.skillState.skills.seamanship}:null;
 const gold=actor.gold,inventory=upgrade?structuredClone(actor.inventory):null,flags={...s};
 if(upgrade){
  if(!removeItem(actor,item,cost))return;
  train(p,'seamanship',105);
 }else actor.gold-=STEAMHALL_TOLL;
 mark(p,field);
 if(!commitPartyEconomySave(game,actor)){
  actor.gold=gold;
  if(inventory){actor.inventory=inventory;p.skillState.skills.seamanship=skill;syncLegacySkills(p);}
  setStoryFlag(p,'steamhall',flags);
  game.log?.('The purchase could not be saved. Your payment was restored.');return;
 }
 journal(p);
 w.steamhallView=steamhallPresentation(p,w);
 if(!upgrade)w.steamhallGateOpening={x:source.x,y:source.y,elapsed:0};
 playSfx('quest');game.log?.(upgrade?'SteamHull · '+FITTINGS[field].name+' installed. +105 Seamanship.':'Sylvester lifts the gate latch and slips inside.');
}

export function steamhallPresentation(p,w){
 const s=facts(p),o=charter(p);
 return {access:access(p),paid:!!s.tollPaid,repaired:!!s.repaired,home:!!s.home,service:!!s.service,
  pressure:!!s.pressure,reinforced:!!s.reinforced,visit:!!s.voyage,atLanding:w.mode==='overworld',
  berth:s.berth||'landing',cargo:!!(s.freight||s.receipt),keel:!!s.keel,condenser:!!s.condenser,pennant:!!s.delivered,decor:o?.decor||{},
  name:o?.founded?o.name:null,color:o?.color,symbol:o?.symbol,facilities:o?.facilities||{}};
}

export function handleSteamhallInteraction(view,o){
 if(!o.steamhallAction)return false;
 const game=view.hostGame||view,actor=view.player,s=facts(game.player),state=charter(game.player);
 if(!access(game.player))return true;
 if(!canReachSteamhallStation(game.world,actor,o))return true;
 switch(o.steamhallAction){
 case 'enter':
  if(!s.tollPaid){
   game.log?.('The gate is locked. Speak to Sylvester at the toll post.');
   break;
  }
  travel(game,actor,o,{title:'Steamhall',local:true,point:steamPoint(...STEAMHALL_ZONE_ARRIVAL)});
  break;
 case 'exit':
  travel(game,actor,o,{title:'Pilgrim Road',local:false,point:steamPoint(...STEAMHALL_SURFACE_ARRIVAL)});
  break;
 case 'register':game.log?.('The fellowship kept this coast open with a signal lamp. Take the service stair for its head lens.');break;
 case 'beacon':
  if(!game.player.quests?.active?.[HARBOUR]&&!s.repaired)startQuest(game.player,HARBOUR);
  if(s.component&&!s.repaired){mark(game.player,'lensInstalled');progress(game,'repaired');playSfx('quest');game.log?.('The signal lamp lights and the steamship’s running lamps answer. Board the gangway and use the route chart.');}
  else if(!s.inspected){progress(game,'inspected');game.log?.('The beacon is missing its lens. Find the bleed valve by the workshop in the hall.');}
  else game.log?.(s.repaired?'The lamp is sending the harbour signal. Board the gangway and use the route chart.':'The lens is in the lower service room. Follow the hall workshop’s valve and door.');
  break;
 case 'valve':
  if(!s.inspected)game.log?.('The copper line runs from the wharf to the service door. Check the beacon first.');
  else if(!s.pressure){progress(game,'pressure');playSfx('craft');game.log?.('Trapped steam vents from the line. The pressure lock releases with a heavy clunk. Unbolt the adjacent service door.');}
  else game.log?.('The line is already vented. Check the service door beside it.');
  break;
 case 'service':
  if(s.service){game.log?.('The service door is open. The lens rack is inside.');}
  else if(s.pressure){progress(game,'service');game.log?.('The latch lifts. Check the lens rack on the other side of the service door.');}
  else game.log?.(s.inspected?'The door holds against its pressure lock. Open the bleed valve beside the copper line.':'Speak to Sylvester and inspect the harbour beacon first.');
  break;
 case 'lens':if(s.service&&!s.component){progress(game,'component');game.log?.('Recovered the copper signal lens. Fit it at the wharf beacon.');}break;
 case 'salvage':
  if(s.stewardship&&!s.salvage){progress(game,'salvage');game.log?.('Recovered the hearth fittings. Take them to the hearth.');}
  else if(!s.stewardship)game.log?.('Ask Sylvester about making the hall your home.');
  break;
 case 'hearth':
  if(s.salvage&&!s.home){progress(game,'home');playSfx('quest');game.log?.('The hearth draws again. Your Personal Chest is open. Find Orrin in the yard south of the hall.');}
  else if(!s.salvage)game.log?.('Bring the hearth fittings from the stores west of the hall entrance.');
  break;
 case 'board':game.log?.(s.repaired?'Follow the ramp onto the steamship and use its route chart.':'The ship stays moored until the beacon works.');break;
 case 'chest':
  if(s.home&&actor.networkRemote&&game.onlineSession?.delegateService(actor,{type:'bank'},o))break;
  if(!s.home)game.log?.('Restore the hearth and bunks to unlock your Personal Chest.');
  else if(!game.banking?.open(actor,o))game.log?.('Close your other menu and try the Personal Chest again.');
  break;
 case 'survey':
  if(!s.keel)game.log?.('The post marks a shallow channel. Ask Edda at Lantern Bank.');
  else if(!s.survey){
   train(game.player,'seamanship',110);progress(game,'survey');
   game.log?.('Three feet at low tide. Fit a condenser at Steamhall to reach Cinder Quay. +110 Seamanship.');
  }else game.log?.('The low-water mark points downriver toward Cinder Quay.');
  break;
 case 'manifest':
  if(s.condenser&&!s.manifest){progress(game,'manifest');game.log?.('The last page bears a paw print. Take the manifest to Sylvester.');}
  else game.log?.('A shipping chest bearing the old fellowship seal.');
  break;
 case 'parcel':
  if(s.lead&&!s.parcel&&addItem(actor,'emberleaf',2)){
   progress(game,'parcel');game.log?.('The parcel holds dried herbs and a shoal chart. Fit a shoal keel at Steamhall.');
  }
  break;
 case 'bench':
  if(state?.facilities?.workshop)openWorkshopService(view,o,'craft');
  else game.log?.('A working bench needs 2 Iron Scrap. Ask Sylvester or check the Order Ledger.');
  break;
 }
 return true;
}

export function updateSteamhall(game,dt=0){
 const {world:w,player:p}=game;
 if(!p||!['overworld',STEAMHALL_MODE].includes(w?.mode)||game.onlineSession?.role==='guest')return;
 const s=facts(p),o=charter(p),display=steamhallPresentation(p,w);
 const prospectPosts=Object.keys(STEAMHALL_PROSPECTS).map(id=>o?.members?.[id]?.assignment||'');
 const key=JSON.stringify([display,s.greeted,s.component,s.salvage,s.stewardship,s.lead,s.parcel,s.manifest,prospectPosts]);
 if(w.steamhallProjection!==key){
  if(!w.steamhallProjection)journal(p);
  w.steamhallProjection=key;w.steamhallView=display;
  const set=(id,fields)=>{const t=yardNpc(w,'steamhall-'+id);if(t)Object.assign(t,fields);};
  set('toll',{depleted:display.paid&&!w.steamhallGateOpening,interactable:!display.paid});
  set('parcel',{depleted:!s.lead||!!s.parcel});
  set('bench',{workshopService:o?.facilities?.workshop?'craftsman':null});
  set('lens',{depleted:!s.service||!!s.component});
  set('salvage',{depleted:!s.stewardship||!!s.salvage});
  for(const key of ['landing','reed','fen'])set(key+'-ship',{depleted:!s.voyage||display.berth!==key});
  set('manifest',{depleted:!!s.manifest});
  set('barn-sign',{name:o?.facilities?.barn?'Carriage Barn':'Old Barn Yard'});
  set('hearth',{kind:s.home?'campfire':'questInteractable',steamhallAction:s.home?null:'hearth',name:s.home?'Steamhall Hearth':'Restore Hearth and Bunks'});
  Object.keys(STEAMHALL_PROSPECTS).forEach((id,i)=>{
   const npc=yardNpc(w,id);if(!npc)return;
   const post=WORK_POSTS[prospectPosts[i]];
   const origin=i<3?estatePoint(276+i*3,28):estatePoint(260+(i-3)*4,36);
   const point=post?estatePoint(post[0]+i*.45,post[1]):origin;
   Object.assign(npc,point,{steamhallInterior:insideSteamhallHall(point),depleted:!s.stewardship});
  });
 }
 if(!game.dialogue?.active&&w.steamhallDecision){
  const d=w.steamhallDecision;delete w.steamhallDecision;
  if(d.action==='ledger')openSteamhallLedger(game,d.actor);
  else if(d.action==='homeWorkshop')repairHomeWorkbench(game,d.actor);
  else if(d.action==='unload')unloadFreight(game,d.actor,d.id);
  else if(d.action==='payToll')purchase(game,d.actor,d.id,'tollPaid');
  else if(d.action==='upgradeGangway'||d.action.startsWith('fit:'))purchase(game,d.actor,d.id,d.action==='upgradeGangway'?'reinforced':d.action.slice(4));
  else if(d.action.startsWith('sail:'))depart(game,d.actor,d.id,d.action.slice(5));
 }
 const opening=w.steamhallGateOpening;
 if(opening){
  opening.elapsed+=dt;
  const cat=yardNpc(w,'steamhall-toll'),gate=yardNpc(w,'steamhall-entrance'),t=Math.min(1,opening.elapsed/1.2);
  if(cat&&gate){
   cat.x=opening.x+(gate.x-opening.x)*t;
   cat.y=opening.y+(gate.y-opening.y)*t;
   cat.isMoving=t<1;
   if(t===1){cat.depleted=true;delete w.steamhallGateOpening;}
  }
 }
 if(w.mode===STEAMHALL_MODE&&!game.dialogue?.active&&game.dialogue&&game.started){
  const cat=yardNpc(w,'steamhall-sylvester');
  const a=cat&&entryParty(p).find(actor=>Math.hypot(actor.x-cat.x,actor.y-cat.y)<150);
  if(!s.greeted&&a){
   if(!a.networkRemote)game.setUiOwner?.(a);
   startQuest(p,STEAMHALL);
   if(openDialogue(game.dialogue,cat,a,w))progress(game,'greeted');
  }else if(s.greeted&&cat&&dt>0)moveCustodian(w,p,cat,s,dt);
 }
 if(o?.founded&&(!o.nextReport||p.worldMemory?.elapsed>=o.nextReport))resolveOrderWork(game,o);
}

function moveCustodian(w,p,cat,s,dt){
 const nearby=entryParty(p).some(a=>Math.hypot(a.x-cat.x,a.y-cat.y)<65);
 if(nearby)return;
 const routes=[[281,35.6],[281,30],[280,25],[285,24],[290,24],[294,23],[290,24],[285,24],[281,30],
  [281,33],[267,33],[258,33],[267,33],[281,33]];
 const waiting=!s.repaired&&p.quests?.active?.[HARBOUR];
 const target=estatePoint(...routes[waiting?2:w.steamhallCatStop||0]);
 const dx=target.x-cat.x,dy=target.y-cat.y,d=Math.hypot(dx,dy);
 if(d<4){
  w.steamhallCatWait=(w.steamhallCatWait||0)+dt;
  if(!waiting&&w.steamhallCatWait>12){w.steamhallCatStop=((w.steamhallCatStop||0)+1)%routes.length;w.steamhallCatWait=0;}
  return;
 }
 const advance=Math.min(d,46*dt);
 const x=cat.x+dx/d*advance,y=cat.y+dy/d*advance;
 if(isActorPositionPassable(w,x,y,5)){cat.x=x;cat.y=y;}
}

function resolveOrderWork(game,o){
 const now=Math.floor(game.player.worldMemory?.elapsed||0);
 if(!o.nextReport){o.nextReport=now+(o.facilities.barn?150:180);return;}
 if(now<o.nextReport)return;
 o.nextReport=now+(o.facilities.barn?150:180);
 const eligible=Object.values(o.members).filter(m=>availablePost(m,m.assignment,o.doctrine)&&o.facilities[m.assignment]);
 const previous=eligible.findIndex(member=>member.id===o.lastReportWorker);
 const preferred=o.doctrine==='shelter'?'garden':o.doctrine==='study'?'archives':o.doctrine==='forbidden'?'shrine':null;
 const worker=previous<0?eligible.find(member=>member.assignment===preferred)||eligible[0]:eligible[(previous+1)%eligible.length];
 if(!worker||o.stock)return;
 const item=FACILITIES[worker.assignment].supply;
 if(!item)return;
 o.lastReportWorker=worker.id;
 const skill=getSkillLevel(game.player.skillState,'stewardship');
 const timber=facts(game.player).convoy&&item==='echorynSoftwood';
 const qty=1+Number(o.steward===worker.id)+Number(skill>=3)+Number(!!timber)+Number(worker.assignment===preferred);
 o.stock={item,qty,worker:worker.name};worker.loyalty=Math.min(10,(worker.loyalty||0)+1);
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
  if(removeItem(p,bench.item,bench.cost)){order.facilities.workshop=true;train(p,'stewardship',95);history(order,'Repaired the workshop.');}
 })){game.log?.('The workbench is ready for crafting.');}
}

function editCharter(game,actor,action){
 if(actor!==game.player||!facts(actor).home||!charter(actor))return false;
 const p=actor,o=charter(p);
 const before={skill:{...p.skillState.skills.stewardship},order:structuredClone(o),inventory:structuredClone(p.inventory),quests:structuredClone(p.quests),
  guildRoster:structuredClone(p.worldMemory?.livingAdventurers),
  flags:structuredClone(facts(p)),reputation:structuredClone(p.factionReputation)};
 action(o,p);
 journal(p);
 if(commitPartyEconomySave(game,p))return true;
 p.skillState.skills.stewardship=before.skill;syncLegacySkills(p);
 p.yourOrder.steamhall=before.order;p.inventory=before.inventory;p.quests=before.quests;
 setStoryFlag(p,'steamhall',before.flags);p.factionReputation=before.reputation;
 if(p.worldMemory)p.worldMemory.livingAdventurers=before.guildRoster;
 game.log?.('The change could not be saved. Your charter and supplies were restored.');
 return false;
}

export function handleSteamhallLedgerInput(input){
 const layer=document.getElementById('yourOrderLedger');
 if(!layer)return false;
 if(input.cancelPressed||input.backPressed){layer.querySelector('[data-ledger-close]')?.click();return true;}
 const controls=[...layer.querySelectorAll('button:not([disabled]),select:not([disabled])')];
 const selected=controls.includes(document.activeElement)?document.activeElement:controls[0];
 const direction=menuDirection(input);
 if(selected?.tagName==='SELECT'&&['left','right'].includes(direction)){
  const next=Math.max(0,Math.min(selected.options.length-1,selected.selectedIndex+(direction==='right'?1:-1)));
  if(next!==selected.selectedIndex){selected.selectedIndex=next;selected.dispatchEvent(new Event('change'));}
 }else if(direction){
  const target=directionalMenuItem(controls,selected,direction);
  target?.focus();target?.scrollIntoView({block:'nearest'});
 }
 if(input.confirmPressed&&selected?.tagName==='BUTTON')selected.click();
 return true;
}

export function openSteamhallLedger(game,actor){
 if(typeof document==='undefined'||!facts(game.player).home)return false;
 if(actor.networkRemote)return false;
 const editable=actor===game.player;
 const data=ensureOrder(game.player);
 data.steamhall??={members:{},facilities:{},history:[]};
 document.getElementById('yourOrderLedger')?.remove();
 const layer=document.createElement('section'),panel=document.createElement('article');
 layer.id='yourOrderLedger';layer.className='steamhall-ledger active';
 layer.dataset.ownerSlot=String(actor.slot||actor.playerNumber||1);layer.append(panel);
 layer.setAttribute('role','dialog');layer.setAttribute('aria-label','Order Ledger');
 const close=()=>{layer.remove();game.canvas?.focus?.();};
 game.keys?.clear();
 layer.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();}});
 layer.addEventListener('click',e=>{if(e.target===layer)close();});
 document.body.append(layer);
 const render=()=>{
  const focus=document.activeElement?.getAttribute('aria-label');
  const o=charter(game.player);
  panel.replaceChildren();
  const add=(tag,label,parent=panel)=>{const e=document.createElement(tag);e.textContent=label;parent.append(e);return e;};
  const button=(label,run,parent=panel)=>{const b=add('button',label,parent);b.type='button';b.onclick=run;return b;};
  let status;
  const act=(fn,report)=>{const ok=editCharter(game,actor,fn);render();if(report||!ok)panel.querySelector('[role=status]').textContent=ok?report:'Could not save. Your previous state was restored.';};

  const header=add('header','');add('h2','Order Ledger',header);button('Close',close,header).dataset.ledgerClose='';
  status=add('p','');status.setAttribute('role','status');
  add('p',editable?'The founder manages assignments and spends their own materials.':'Read-only. The founder manages assignments and spends their own materials.');
  const progressRow=add('div','');progressRow.className='estate-skills';
  for(const [key,label] of [['stewardship','Stewardship'],['seamanship','Seamanship']]){
   const {level,xp,next}=getSkillProgress(game.player.skillState,key);
   const card=add('div','',progressRow);
   add('strong',label+' · '+level,card);
   const bar=add('progress','',card);bar.max=next;bar.value=xp;
   add('small',xp+' / '+next+' XP',card);
  }
  add('p','Build and collect supplies for Stewardship. At level 3 each report yields an extra item. Refit the SteamHull and survey Reed Cut for Seamanship.');
  add('h3','Furnishings');
  const decor=add('div','');decor.className='estate-decor';
  for(const [slot,title] of [['rug','Hearth rug'],['west','West porch'],['east','East porch'],['quay','Wharf']]){
   const label=add('label',title,decor),select=add('select','',label);
   select.setAttribute('aria-label',title);select.disabled=!editable;
   const options=slot==='rug'?{plain:'Oat linen',wine:'Madder red',teal:'Deep teal',gold:'Marigold'}:
    {plain:'Clear',lamp:'Copper lantern',roses:'Rose urn',banner:'House colours'};
   if(slot!=='rug'&&facts(game.player).delivered)options.pennant='River pennant';
   for(const [value,text] of Object.entries(options)){
    const entry=add('option',text,select);entry.value=value;entry.selected=o.decor?.[slot]===value;
   }
   select.onchange=()=>act(order=>{if(Object.hasOwn(options,select.value))(order.decor??={})[slot]=select.value;});
  }
  if(!o.founded){add('p','Sylvester can charter an Order once Orrin or another willing founder joins you.');return;}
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
  add('h3','Steamhall · '+Object.keys(o.facilities).length+' / '+Object.keys(FACILITIES).length+' facilities');
  add('p','The quarters and ceremony room stand on the north foundations. Find the archives northwest and the barn west of the gate.');
  for(const [id,f] of Object.entries(FACILITIES)){
   const row=add('div',''),available=countItem(game.player,f.item);row.className='estate-row';
   const cost=f.cost+' '+ITEMS[f.item].name;
   add('p',f.name+' · '+(o.facilities[id]?'Installed':'Available')+'. '+f.service,row);
   if(o.facilities[id])continue;
   add('p','Requires a restored home and '+cost+'. '+(available<f.cost?'Founder has '+available+'.':'Materials ready.'),row);
   const b=button('Build '+f.name+' · '+cost,()=>{
    if(o.facilities[id]||countItem(actor,f.item)<f.cost)return;
    act((data,p)=>{
     if(!data.facilities[id]&&removeItem(p,f.item,f.cost)){data.facilities[id]=true;train(p,'stewardship',95);history(data,'Built '+f.name+'.');}
    },f.name+' installed. +95 Stewardship.');
   },row);
   b.disabled=!editable||available<f.cost;
  }
  add('h3','Members · '+Object.keys(o.members).length+' / 64');
  add('p','Speak to Kit in the hall yard and Rue, Vesper and Bram on the west road. Each needs a suitable workplace. A resident with 2 loyalty and an assignment can serve as steward for +1 supply on their shift.');
  for(const m of Object.values(o.members)){
   const row=add('div','');add('p',m.name+' · '+m.profession+' · '+rosterLabel(m)+' · Loyalty '+(m.loyalty||0),row);
   const select=document.createElement('select');row.append(select);select.setAttribute('aria-label','Assign '+m.name);
   const blank=add('option','No assignment',select);blank.value='';
   const prospect=STEAMHALL_PROSPECTS[m.id];
   if(m.remotePost&&FACILITIES[m.remotePost])add('p','Remote support · '+FACILITIES[m.remotePost].name,row);
   if(prospect)add('p','Preferred work · '+FACILITIES[prospect.interest].name,row);
   for(const [id,f] of Object.entries(FACILITIES))if(o.facilities[id]&&availablePost(m,id,o.doctrine)){
    const opt=add('option',f.name,select);opt.value=id;opt.selected=m.assignment===id;
   }
   select.onchange=()=>act((o,p)=>{
    if(select.value&&(!o.facilities[select.value]||!availablePost(m,select.value,o.doctrine)))return;
    m.assignment=select.value;
    if(m.assignment){
     mark(p,'staffed');
     if(m.assignment===prospect?.interest&&!m.firstPreferredWork){
      m.firstPreferredWork=true;m.loyalty=(m.loyalty||0)+1;
      history(o,m.name+' took up their preferred work at the '+FACILITIES[m.assignment].name+'.');
     }
    }
   });
   if(o.doctrine==='forbidden'&&objectsToRites(m))add('p','Will not work while private rites are sanctioned.',row);
   if(m.status==='member'){
    if(o.steward===m.id)add('strong','House steward · +1 supply on duty',row);
    else if(m.loyalty>=2&&m.assignment)button('Appoint '+m.name+' as steward',()=>act(order=>{
     order.steward=m.id;history(order,m.name+' accepted the steward’s keys.');
    }),row);
   }
   const adventurer=(game.player.worldMemory?.livingAdventurers||[]).find(record=>record.id===m.id);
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
    if(o.steward===m.id)delete o.steward;
    delete o.members[m.id];history(o,m.name+' was released from their obligations.');
   }),row);
  }
  add('h3','Doctrine');
  add('p','Shelter adds one garden supply per report. Study favours the archives. Private rites favour the ceremony room but cost the trust of healers.');
  if(!facts(actor).staffed)add('p','Assign a member to a working facility to ratify a doctrine.');
  else for(const [id,label] of [['shelter','Shelter for travellers'],['study','Open study'],['forbidden','Permit private rites and forbidden research']]){
   if(id==='forbidden'&&!o.facilities.shrine)continue;
   const b=button(label,()=>act((o,p)=>{
    o.doctrine=id;mark(p,'doctrine');history(o,'Ratified: '+label+'.');
    for(const m of Object.values(o.members)){
     if(objectsToRites(m)&&id==='forbidden'){
      m.loyalty=Math.max(-10,(m.loyalty||0)-2);m.assignment='';history(o,m.name+' withdrew from assigned duties over the private rites.');
     }
    }
   }));
   b.disabled=o.doctrine===id;
  }
  add('h3','Reports and history');
  if(!o.stock)add('p',Object.values(o.members).some(m=>m.assignment)?
   'Next shift in '+Math.max(0,Math.ceil((o.nextReport||0)-(game.player.worldMemory?.elapsed||0)))+' seconds of world time. Only one delivery can wait here.':
   'Assign a worker to start receiving supplies.');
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
  if(o.stock)add('p',o.stock.qty+' × '+ITEMS[o.stock.item].name+' ready. Collect for +40 Stewardship.');
  if(o.stock)button('Collect supplies · '+o.stock.worker,()=>act((o,p)=>{
   if(o.stock&&addItem(p,o.stock.item,o.stock.qty)){
    history(o,o.stock.worker+' delivered '+o.stock.qty+' '+ITEMS[o.stock.item].name+'.');
    delete o.stock;train(p,'stewardship',40);
   }
  }));
  if(!editable)for(const control of panel.querySelectorAll('button:not([data-ledger-close]),input,select'))control.disabled=true;
  if(focus)[...panel.querySelectorAll('[aria-label]')].find(el=>el.getAttribute('aria-label')===focus)?.focus();
  for(const line of o.history.slice(-12).reverse())add('p',line);
 };
 render();panel.querySelector('button')?.focus();
 return true;
}
