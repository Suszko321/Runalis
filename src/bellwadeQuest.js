import {TILE} from './data.js';
import {setStoryFlag} from './storyProgress.js';
import {startQuest,updateQuestStageCompletion,recordPartyPoiDiscovery} from './dialogueSystem.js';
import {entryParty,requestPartyEntry} from './partyEntrySystem.js';
import {activateManualDungeonArena} from './dungeonArenaSystem.js';
import {makeEnemy} from './overworldUtils.js';
import {findNearestActorPassablePoint,hasLineOfSight} from './world.js';
import {objectInInteractionRange} from './interactionRange.js';
import {playSfx} from './audioSystem.js';
import {addStatusText} from './floatingText.js';
import {eligibleBellwadeMercy,cleanWaterPlan} from './bellwadeDialogue.js';
import {updateBellwadePassage} from './bellwadeCombat.js';
import {bellwadePoint as point,bellwadeState,BELLWADE_GATE,BELLWADE_QUEST,BELLWADE_MILL,BELLWADE_ROOM,
  DROWNED_BLOOM,DAWNS_TITHE,isBellwadeMill,bellwadeGateBlocks,BELLWADE_DELEGATION,insideBellwadeConfrontation,
  BELLWADE,BELLWADE_NELLA_POINT,BELLWADE_BLOCKADE_X,PILGRIM_CROSSING,
  bellwadeMillDeduction,hasBellwadeMillKey,hasBellwadeProof} from './bellwadeQuestData.js';

const owner=actor=>actor?.questOwner||actor;
const note=(world,text)=>{world.bellwadeNotice=text;};
const set=(actor,key,value=true)=>setStoryFlag(owner(actor),'bellwade.'+key,value);
const confirmActions=new Set(['forcePassage','confirmCull','fightTavin','confirmMercy','fightLysa']);
const near=(actor,x,y,r)=>Math.hypot(actor.x-x*TILE,actor.y-y*TILE)<r;
const localSurface=world=>world?.mode==='overworld'&&!!world.tiles?.[100]?.[250]?.bellwadeAuthored;
const flag=(s,key)=>!!s[key];

export function projectBellwadeGate(world,actor){
 if(world?.mode!=='overworld')return;
 world.bellwadeGate=bellwadeState(actor).bridgeOpen?null:BELLWADE_GATE;
}

export function bellwadeBlocksPartyTravel(game,destination){
 const w=game.world,gate=w?.bellwadeGate;
 if(!gate||!localSurface(w)||destination.x<BELLWADE.x*TILE||destination.x>(BELLWADE.x+BELLWADE.w)*TILE||
    destination.y<BELLWADE.y*TILE||destination.y>(BELLWADE.y+BELLWADE.h)*TILE)return false;
 const deck=PILGRIM_CROSSING;
 const east=destination.x>=gate.x+gate.w;
 const separated=entryParty(game.player).some(a=>a.x>=deck.x*TILE&&a.x<=(deck.x+deck.w)*TILE&&
  a.y>=(deck.y-2)*TILE&&a.y<=(deck.y+deck.h+2)*TILE&&
  (a.x>=gate.x+gate.w)!==east);
 if(separated)game.log?.('Pilgrim Crossing is closed between you. Meet on the same bank before entering together.');
 return separated;
}

export function installBellwadeQuestSurface(objects){
 const roleById={bram:'bram',maera:'maera',lysa:'lysa',ivo:'ivo',sella:'sella'};
 for(const [short,role]of Object.entries(roleById)){
  const o=objects.find(o=>o.id==='bellwade-resident-'+short);
  Object.assign(o,{npcId:o.id,bellwadeNpc:role,hideLabel:false,interactable:true,questProtected:true});
 }
 Object.assign(objects.find(o=>o.bellwadeNpc==='bram'),{scale:1.08,dirX:1,dirY:.6,forceLabel:true,
  equipment:{weapon:null,helm:'knightHelm',chest:'knightChest'},pants:'#27343a',boots:'#352e28'});
 for(const role of ['baker','grower','dyer','ferrier']){
  const o=objects.find(o=>o.id==='bellwade-resident-'+role);
  Object.assign(o,{npcId:o.id,bellwadeNpc:role,interactable:true});
  if(role==='dyer'||role==='ferrier')o.hideLabel=false;
 }
 const obj=(id,name,x,y,extra={})=>objects.push({id:'bellwade-'+id,name,...point(x,y),kind:'signpost',r:14,...extra});
 const prop=(id,name,x,y,art,show)=>obj(id,name,x,y,{kind:'worldDressing',bellwadeArt:art,bellwadeShow:show,interactable:false,
  decorative:true,hideLabel:true,drawRadius:310});
 const inspect=(id,name,x,y,action,art)=>obj(id,name,x,y,{bellwadeAction:action,bellwadeArt:art,interactable:true});
 const npc=(id,name,x,y,role,shirt,hair,bodyType='male',show)=>obj(id,name,x,y,{kind:'npc',npcId:'bellwade-'+id,bellwadeNpc:role,
  stationary:true,disposition:'friendly',questProtected:true,bodyType,shirt,hair,skin:'#bb8f68',interactable:true,bellwadeShow:show});
 npc('nella','Nella Pike',...BELLWADE_NELLA_POINT,'nella','#487987','#594639','female','nella');
 npc('tavin-ward','Tavin Reed',228,90,'tavinWard','#6e7156','#684830','male','spared');
 obj('mill-entrance','Bellwade Old Mill',233,113,{kind:'dungeonEntrance',dungeonId:BELLWADE_MILL,seed:BELLWADE_MILL,bellwadeArt:'entranceMat',
  bellwadeMillEntrance:true,dungeonName:'Bellwade Old Mill',theme:'mine',depth:1,tier:2,recommendedLevel:8,forceLabel:true});
 inspect('wash-stain','Stained Service Drain',243.15,93,'stain');
 inspect('wash-barrel','Workshop Wash Barrels',237.25,92.1,'barrels');
 inspect('wash-pay','Workshop Pay Slip',240,92.2,'pay','papers');
 obj('outfall-watch','Mill Outfall',229.5,120.8,{npcId:'bellwade-outfall-watch',bellwadeNpc:'outfall'});
 prop('grille','Toll Grille',242.2,97.15,'grille');
 for(const [i,y]of [97.25,99.05,100.85,102.65].entries())
  prop('road-wagon-'+i,'Chained Wagon',BELLWADE_BLOCKADE_X,y,'roadWagon','closed');
 prop('crossing-chain','Wagon Chain',BELLWADE_BLOCKADE_X-.3,100,'bridgeChain','closed');
 prop('casks','Freshwater Casks',248.9,102.9,'waterCasks','casks');
 prop('tally-memorial','The Household Tally',235.3,91.4,'papers','memorial');
 for(const [i,x,y,shirt]of [[0,250,98.15,'#7e775a'],[1,250,102.25,'#626a75'],[2,249.2,101.25,'#766555']])
  obj('delegation-'+i,'Downstream Resident',x,y,{kind:'npc',stationary:true,shirt,disposition:'friendly',
   hideLabel:true,interactable:false,bellwadeShow:'delegation'});
 for(const [i,x,y]of [[0,243.1,99.45],[1,240.4,102]])
  obj('watch-'+i,'Bellwade Watch',x,y,{kind:'npc',npcId:'bellwade-watch-'+i,bellwadeNpc:'watch',bellwadeWatch:true,
    stationary:true,disposition:'friendly',shirt:'#365961',equipment:{weapon:null,helm:'crackedIronCap',chest:'leatherVest'},interactable:true});
}

export function updateBellwadeJournal(actor){
 const p=owner(actor),s=bellwadeState(p);
 if(!p||(!s.started&&!s.bridgeOpen))return;
 if(!p.quests?.active?.[BELLWADE_QUEST]&&!p.quests?.completed?.[BELLWADE_QUEST])startQuest(p,BELLWADE_QUEST);
 let quest=p.quests?.active?.[BELLWADE_QUEST];
 if(quest&&s.bridgeOpen){
  quest.resolutionId=s.bridgeHow;
  quest.outcomeSummary={
   killed:'Nella’s delegation verified that the nightly discharge stopped after Tavin’s death. The wagons are gone and Bram has raised the grille.',
   spared:'Tavin withdrew from the rite. The delegation verified clear discharge and received clean spring water. Bram reopened the deck.',
   force:'Bram’s watch dispersed the blockade. Pilgrim Crossing is open. The downstream discharge was not resolved by the watch.',
   cull:'Nella Pike and the three downstream delegates were killed at the blockade. The wagons were removed and the grille raised. The cull did nothing to stop the mill discharge.'
  }[s.bridgeHow];
 }
 const deduction=bellwadeMillDeduction(s),millKey=hasBellwadeMillKey(s);
 const investigationText=s.tally&&!s.ledger?'Compare Nella’s tally with Sella’s ledger, or watch the outfall at the evening bell.':
  s.ledger&&!s.tally&&!s.culled?'Ask Nella for the dates in her tally, or watch the outfall at the evening bell.':
  s.culled?'Watch the mill outfall at the evening bell and tell Ivo where the pulse comes from.':
  'Compare Nella’s tally with Sella’s ledger, or watch the mill outfall at the evening bell.';
 for(let i=0;i<5&&(quest=p.quests.active[BELLWADE_QUEST]);i++){
  for(const objective of quest.objectives){
   if(objective.flag==='bellwade.millLead')objective.current=s.bridgeOpen||deduction||millKey?objective.required||1:0;
   else if(s.bridgeOpen||flag(s,objective.flag?.split('.')[1]))objective.current=objective.required||1;
  }
  if(!updateQuestStageCompletion(p,BELLWADE_QUEST))break;
 }
 quest=p.quests.active[BELLWADE_QUEST];
 const journal=quest||p.quests.completed[BELLWADE_QUEST];
 if(!journal)return;
 journal.bellwadeNotes=[
  s.tally&&'Nella marked surges on the tenth and twelfth, both at the evening bell.',
  s.ledger&&'Sella’s ledger records no rinse on the twelfth. The shop was shut for repairs.',
  s.dumping&&'Sella’s workshop sent stained wash down its service drain.',
  (s.sellaReported||s.restitution)&&'The workshop drain is capped.',
  s.tally&&s.ledger&&'A surge on the twelfth rules out the shop rinse as its source.',
  s.witnessed&&(s.sellaReported||s.restitution?'The pulse came from the millrace while the shop drain was dry.':'The evening pulse came from the mill outfall.'),
  s.currentRead&&'The Waverider reading found a deeper pulse down the millrace, separate from the workshop wash.',
  s.lysaLead&&'Tavin took the river lane after his rounds.',
  millKey&&'Ivo’s key opens the mill door beside the waterwheel.'
 ].filter(Boolean);
 journal.bellwadeLead=s.report?'Maera has the dispatch and knows what happened at the collector.':
  s.lysaDefeated?'Optional: Bring the sealed dispatch to Maera at the ward.':
  hasBellwadeProof(s)?(s.lysaAtCollector?'Optional: Find Lysa in the collector behind the mill’s service hatch.':
   'Optional: Show Lysa the notes, second channel and dispatch. Look for her in town or at the collector.'):
  !quest&&!s.entered&&!s.tavin?(millKey?'Optional: Use Ivo’s key at the mill door beside the waterwheel.':deduction?
   'Optional: Take your deduction to Ivo Bell for the Old Mill key.':'Optional: '+investigationText+' Ivo Bell has the mill key.'):'';
 if(quest?.currentStageId==='traceDischarge'||quest?.currentStageId==='oldMill'){
  quest.currentStageTitle=millKey?'Enter the Old Mill':deduction?'Take your deduction to Ivo Bell':'Trace the evening discharge';
  quest.currentStageText=millKey?'Follow the river lane from the market and use Ivo’s key at the door beside the waterwheel.':
   deduction?'Find Ivo on the lane beside the mill and show him what separates the surge from Sella’s wash.':investigationText+' Ivo Bell has the mill key.';
  quest.objectives[0].label=quest.currentStageTitle;
 }
 if(quest?.currentStageId!=='reopen')return;
 const casks=s.tavin==='spared'&&!s.cleanCasks;
 if(s.verified&&casks){
  quest.currentStageTitle='Arrange clean spring-water casks';
  quest.currentStageText='Arrange clean spring-water casks for the downstream families with Nella or through Sella’s restitution.';
 }else if(casks){
  quest.currentStageTitle='Verify the discharge and arrange clean water';
  quest.currentStageText='Ask Nella to verify that the mill discharge has stopped. Arrange clean spring-water casks for the downstream families with Nella or through Sella’s restitution.';
 }else{
  quest.currentStageTitle='Ask Nella to verify that the discharge has stopped';
  quest.currentStageText='Return to Nella by the wagons. The delegation can check the mill outfall at the next bell.';
 }
 quest.objectives[0].label=quest.currentStageTitle;
}

export function bellwadeAllowsMillEntry(game,actor){
 const p=game.player;
 if(hasBellwadeMillKey(bellwadeState(p)))return true;
 set(p,'started');updateBellwadeJournal(p);
 game.log?.('The Old Mill is locked. Ivo Bell has the key. Ask him on the river lane.');
 addStatusText(actor,'Old Mill locked · Ask Ivo Bell',{color:'#f4d598'});
 return false;
}

function openBridge(actor,world,how){
 if(bellwadeState(actor).bridgeOpen)return false;
 resetBellwadeCull(world);
 set(actor,'bridgeOpen');set(actor,'bridgeHow',how);projectBellwadeGate(world,actor);
 world.bellwadeSaveNeeded=true;
 note(world,{
  force:'The watch advances behind shields. Nella signals her people back and the wagons roll clear. Bram raises the grille. The nightly discharge continues.',
  cull:'Nella and the three delegates are dead. The watch removes the wagons and Bram raises the grille.'
 }[how]||'Nella’s ferriers pull the wagons aside. Bram cranks the grille up. Pilgrim Crossing is open.');
 return true;
}

function canReopen(s){
 return !!(s.verified&&s.dischargeStopped&&(s.tavin==='killed'||s.tavin==='spared'&&s.cleanCasks));
}

export function resolveBellwadeChoice(action,actor,world,npcId){
 const s=bellwadeState(actor);
 if(confirmActions.has(action)){
  if(!world.bellwadeDecision)world.bellwadeDecision={action,actor,npcId};
  return;
 }
 set(actor,'started');
 switch(action){
  case 'bramAccount':case 'askSellaEvidence':case 'askMillKey':set(actor,'heard');break;
  case 'nellaAccount':
   set(actor,'heard');set(actor,'tally');
   break;
  case 'wardPlan':
   set(actor,'heard');set(actor,'wardPlan');set(actor,'treatment');
   note(world,'Maera sets a rota for rounds and agrees to keep the ward open. Tavin never had to carry the town alone.');
   break;
  case 'lysaLead':set(actor,'lysaLead');set(actor,'heard');break;
  case 'ledger':
   set(actor,'ledger');set(actor,'heard');set(actor,'dumping');break;
  case 'millKey':
   if(npcId==='bellwade-resident-ivo'&&bellwadeMillDeduction(s)&&!hasBellwadeMillKey(s)){
    set(actor,'millKey');set(actor,'heard');world.bellwadeSaveNeeded=true;
   }
   break;
  case 'reportSella':
   if(s.dumping){set(actor,'sellaReported');set(actor,'heard');world.bellwadeSaveNeeded=true;}break;
  case 'restitution':
   if(s.dumping){set(actor,'restitution');set(actor,'cleanCasks');world.bellwadeSaveNeeded=true;
    note(world,'Sella agrees to fund a wash cart and sends clean casks and linens to the downstream families.');}break;
  case 'sketch':set(actor,'sketch');set(actor,'heard');break;
  case 'casks':
   if(!s.culled){set(actor,'cleanCasks');world.bellwadeSaveNeeded=true;
    note(world,'Nella reserves a wagon for casks drawn from Bellwade’s uphill spring.');}break;
  case 'verifyAndCasks':
  case 'verify':
   if(s.dischargeStopped&&!s.verified&&!world.bellwadeBeat&&npcId===(s.culled?'bellwade-outfall-watch':'bellwade-nella')){
    if(action==='verifyAndCasks'&&s.tavin==='spared'&&!s.culled&&!s.cleanCasks){
     set(actor,'cleanCasks');world.bellwadeSaveNeeded=true;
     note(world,'Nella sends a wagon for the spring-water casks before leading the ferriers to the outfall.');
    }
    world.bellwadeBeat={type:'verify',left:2.6};
   }
   break;
  case 'waitEvening':
   if(!s.dischargeStopped&&!world.bellwadeBeat){
    world.bellwadeBeat={type:'pulse',left:2.5};
    note(world,'You settle on the bank to watch the water at the evening bell.');
   }
   break;
  case 'readCurrent':
   if(actor.classId==='waverider'&&!s.dischargeStopped){
    set(actor,'currentRead');set(actor,'heard');set(actor,'hatchLead');
   }
   break;
  case 'deny':note(world,'Lysa says she taught Tavin a rite. She asks what, exactly, you think that proves.');break;
  case 'moveLysa':
   if(hasBellwadeProof(s)&&!s.lysaDefeated){set(actor,'lysaConfronted');set(actor,'lysaAtCollector');note(world,'Lysa leaves for the collector. The dispatch said there was one more pickup.');}
   break;
  case 'reportLysa':
   if(s.lysaDefeated&&!s.report){set(actor,'report');world.bellwadeSaveNeeded=true;note(world,s.tavin==='spared'?
    'Maera reads the dispatch to Tavin. He asks to speak with the ferriers about what he chose after the first complaints.':
    'Maera reads the names aloud at the chapel. Tavin did send the sickness downstream, she says. Someone else profited from it. She places the tally beneath the bell.');}
   break;
 }
 const after=bellwadeState(actor);
 if(bellwadeMillDeduction(after)&&!after.millLead)set(actor,'millLead');
 if(canReopen(after))openBridge(actor,world,after.tavin);
 updateBellwadeJournal(actor);
}

export function handleBellwadeInteraction(view,object){
 const world=view.world,actor=view.player,s=bellwadeState(actor),action=object.bellwadeAction;
 if(!action)return false;
 if(!objectInInteractionRange(actor,object)||!hasLineOfSight(world,actor.x,actor.y,object.x,object.y))return true;
 set(actor,'started');
 switch(action){
  case 'stain':set(actor,'dumping');note(world,'The ditch reeks of alum and bitter ash. The same black stain marks the shop’s wash barrels.');break;
  case 'barrels':set(actor,'dumping');note(world,'Stained hoops and matching wash drips lead straight to Sella’s drain. Someone has tried to scrub the marks away.');break;
  case 'pay':set(actor,'dumping');note(world,'“Two silver for the extra rinse. Nothing to the ferrier.” The shop’s seal is stamped beneath the payment.');break;
  case 'medicine':set(actor,'treatment');note(world,'Tavin’s bag still holds Maera’s fever draught and fresh dressings. The names on the packets match her rounds.');break;
  case 'notes':set(actor,'notes');note(world,'Tavin’s ritual notes record one outlet and his own consent. “Lysa taught me the words.” There is no second channel in his drawing.');break;
  case 'sluice':set(actor,'hatchLead');note(world,'Pale saw marks cut across the old sluice braces. Follow the new seam west to the service hatch.');break;
  case 'hatch':
   if(s.sketch||s.hatchLead||s.witnessed||s.collector){set(actor,'hatchOpen');note(world,'The old iron ring releases. A newer channel hums behind the hatch.');}
   else note(world,'There is a ring under the tar. Examine the fresh sluice work to see which way the plank lifts.');
   break;
  case 'collector':
   if(s.hatchOpen){set(actor,'collector');note(world,'The added branch siphons power upstream of the waste outlet. Two vessel mounts are empty. It was never part of the mill’s flow.');}break;
  case 'dispatch':
   if(s.hatchOpen){set(actor,'dispatch');note(world,'Last Dawn dispatch: “Lysa Venn, your pickups match the host’s log. Keep the diversion concealed from Reed. Final pickup at the collector.”');}break;
  case 'tally':note(world,'Ivo Bell. The keeper’s twins. Seven fields by the ford. The names are still legible above the waterline.');break;
  case 'safety':note(world,'Keep to the raised grates. Leave the marked channel as soon as the water stirs or the roots begin to move.');break;
  case 'station':
   if(world.dungeonState?.bellwadeBattle==='collector'&&world.bossArena?.phase==='active'&&!object.activated){
    object.activated=true;object.interactable=false;
    const boss=world.enemies.find(e=>e.bellwadeBoss==='collector'&&e.hp>0&&!e.dead);
    const attack=boss?.bellwadeAttack;
    const interrupted=attack?.key==='vessel'&&attack.station===object.bellwadeStation&&!attack.released;
    if(interrupted)attack.vesselInterrupted=true;
    world.effects.push({kind:'bellwadeVesselDrain',x:object.x,y:object.y,age:0,ttl:.58,duration:.58,
     ...(interrupted?{sourceX:boss.x,sourceY:boss.y}:null)});
    note(world,'The vessel drains into its stone cradle. Lysa can no longer draw a burst from this station.');
   }
   break;
 }
 if(hasBellwadeProof(bellwadeState(actor))&&!s.proofNoted){set(actor,'proofNoted');note(world,'The notes, the second channel, and the dates on the dispatch agree. Lysa has more to answer for.');}
 updateBellwadeJournal(actor);
 return true;
}

export function markBellwadeEntered(actor){
 set(actor,'started');set(actor,'entered');
 updateBellwadeJournal(actor);
}

function startBattle(game,roomId){
 const w=game.world,room=BELLWADE_ROOM[roomId],tavin=roomId==='sluice';
 const party=entryParty(game.player),count=party.length,scale=[1,1.5,1.93,2.3][count-1];
 const hp=Math.round((tavin?580:740)*scale);
 const id=tavin?DROWNED_BLOOM:DAWNS_TITHE,name=tavin?'The Drowned Bloom':'Lysa Venn, the Dawn’s Tithe';
 const e=makeEnemy(tavin?'brute':'cultist',id,name,tavin?30:10,tavin?7:14,{
  hp,maxHp:hp,damage:tavin?18:20,level:tavin?8:10,combatLevel:tavin?8:10,baseCombatXp:tavin?140:170,
  xp:tavin?140:170,speed:tavin?51:75,r:tavin?24:16,radius:tavin?24:16,bossName:name,bossId:id,bossRewardId:id,
  isBoss:true,isDungeonMainBoss:true,arenaDormant:true,noRespawn:true,eliteInitialized:true,bellwadeBoss:roomId,bellwadeRest:1.1
 });
 w.dungeonState.bellwadeBattle=roomId;
 w.enemies.push(e);activateManualDungeonArena(w,room,party,e);
 note(w,tavin?'Tavin grips the board. The roots reach for the sluice walls.':'Lysa breaks the first seal. The collector chambers answer in turn.');
}

function startCull(world){
 const objects=world.continentRuntime?.allObjects||world.objects;
 const roster=BELLWADE_DELEGATION.map(([id,x,y])=>({npc:objects.find(o=>o.id===id),x,y}));
 if(roster.some(({npc})=>!npc))return;
 const enemies=roster.map(({npc,x,y})=>makeEnemy('human',npc.id+'-cull',npc.name,x,y,{
  humanoid:true,bodyType:npc.bodyType,skin:npc.skin,shirt:npc.shirt,hair:npc.hair,
  hp:48,damage:7,speed:68,r:12,level:6,combatLevel:6,eliteInitialized:true,
  rewardSuppressed:true,noRespawn:true,bellwadeCullMember:true
 }));
 for(const e of enemies){e.homeX=e.x;e.homeY=e.y;}
 world.bellwadeCull={enemies};
 world.enemies.push(...enemies);
 note(world,'Nella and the three delegates draw their weapons. Stay on the wagons’ side of the deck. If the party retreats, the delegation will regroup.');
}

export function resetBellwadeCull(world){
 if(!world?.bellwadeCull)return false;
 delete world.bellwadeCull;
 world.enemies=world.enemies.filter(e=>!e.bellwadeCullMember);
 return true;
}

function updateCull(game){
 const w=game.world,p=game.player,encounter=w.bellwadeCull;
 if(!encounter)return;
 const present=entryParty(p).filter(a=>a.hp>0&&!a.dead&&!a.remove&&!a.networkDisconnected&&!a.controllerDisconnected&&
  !['downed','beingRevived','dead','respawning'].includes(a.lifeState)&&insideBellwadeConfrontation(a));
 if(game.coopPartyWipe||!present.length){
  resetBellwadeCull(w);
  note(w,'The confrontation ends and the delegates regroup. The crossing is still closed.');
 }else if(encounter.enemies.every(e=>e.deathHandled)){
  set(p,'culled');set(p,'started');set(p,'heard');
  openBridge(p,w,'cull');
 }else{
  const retreating=present.find(a=>!insideBellwadeConfrontation(a,30));
  if(retreating&&!encounter.warned){
   encounter.warned=true;
   addStatusText(retreating,'Leaving the deck resets the fight',{color:'#f4d598',ttl:2.4});
   note(w,'Stay on the deck. If the party withdraws, the delegation will regroup.');
  }
  for(const e of encounter.enemies)if(!e.deathHandled&&!insideBellwadeConfrontation(e)){
   e.x=e.homeX;e.y=e.homeY;
  }
 }
}

function decisionAllowed(action,actor,w,s,source){
 if(!source||!objectInInteractionRange(actor,source)||!hasLineOfSight(w,actor.x,actor.y,source.x,source.y))return false;
 if(action==='forcePassage'||action==='confirmCull')return localSurface(w)&&!s.bridgeOpen&&!w.bellwadeBeat&&!w.bellwadeCull&&
  (action==='forcePassage'?source.bellwadeNpc==='bram':source.bellwadeNpc==='nella'&&insideBellwadeConfrontation(actor));
 if(!isBellwadeMill(w)||w.bossArena?.phase==='active')return false;
 if(action==='fightLysa')return source.bellwadeNpc==='collectorLysa'&&s.hatchOpen&&hasBellwadeProof(s)&&!s.lysaDefeated;
 return source.bellwadeNpc==='tavin'&&!s.tavin&&
  (action==='fightTavin'||action==='confirmMercy'&&eligibleBellwadeMercy(actor)&&cleanWaterPlan(s));
}

function applyDecision(game,{actor,action,npcId}){
 const w=game.world;
 const valid=()=>entryParty(game.player).includes(actor)&&actor.hp>0&&!actor.dead&&!actor.networkDisconnected&&
  !actor.controllerDisconnected&&decisionAllowed(action,actor,w,bellwadeState(actor),w.objects.find(o=>o.npcId===npcId));
 if(!valid())return;
 const commit=()=>{
  if(game.world!==w||!valid())return;
  if(action==='forcePassage'){
   set(actor,'started');set(actor,'heard');w.bellwadeBeat={type:'force',left:2.6};
   note(w,'Bram calls the watch forward. Nella tells her neighbours to let go of the chains and step back.');
  }else if(action==='confirmCull'){
   startCull(w);
  }else if(action==='confirmMercy'){
   const tavin=w.objects.find(o=>o.npcId===npcId);
   w.effects.push({kind:'bellwadeEnding',outcome:'mercy',x:tavin.x,y:tavin.y,age:0,ttl:1.35,duration:1.35});
   set(actor,'tavin','spared');set(actor,'dischargeStopped');
   note(w,'Tavin withdraws his consent. The roots fall slack. Maera will take him back to the ward.'+
    (bellwadeState(actor).culled?' You can inspect the outfall at the next bell.':''));w.bellwadeSaveNeeded=true;
  }else{
   if(action==='fightLysa')set(actor,'lysaConfronted');
   startBattle(game,action==='fightLysa'?'collector':'sluice');
  }
 };
 const title={forcePassage:'Back the watch and disperse the barricade',confirmCull:'a permanent confrontation to kill Nella Pike and the three downstream delegates',confirmMercy:'Let Tavin withdraw from the rite',
  fightTavin:'Confront the Drowned Bloom',fightLysa:'Confront Lysa in the collector'}[action];
 if(requestPartyEntry(game,{key:'bellwade:'+action,title,kind:'decision',initiator:actor,commit}))commit();
}

export function recordBellwadeBossDefeat(world,actor,enemy){
 if(!enemy.bellwadeBoss)return;
 if(enemy.bellwadeBoss==='sluice'&&!bellwadeState(actor).tavin){
  set(actor,'tavin','killed');set(actor,'dischargeStopped');
  note(world,'Tavin falls. The surge ebbs out of the sluice. '+(bellwadeState(actor).culled?
   'You can inspect the outfall at the next bell.':'Ask Nella to witness the clear outlet.'));
 }else if(enemy.bellwadeBoss==='collector'&&!bellwadeState(actor).lysaDefeated){
  set(actor,'lysaDefeated');note(world,'The last vessel goes dark. You can take the dispatch to Maera when you’re ready.');
 }
 world.dungeonState.bellwadeBattle=null;
 world.dungeonState.bellwadeRetry=null;
 world.bossArena=null;world.arenaBarriers=[];
 world.effects=(world.effects||[]).filter(e=>!e.bellwadeHazard);
 world.effects.push({kind:'bellwadeEnding',outcome:enemy.bellwadeBoss==='sluice'?'collapse':'blackout',
  x:enemy.x,y:enemy.y,dirX:enemy.dirX,age:0,ttl:1.05,duration:1.05});
 world.bellwadeSaveNeeded=true;
 updateBellwadeJournal(actor);
}

export function resetBellwadeBattle(world){
 if(!isBellwadeMill(world))return false;
 if(world.dungeonState.bellwadeBattle)world.dungeonState.bellwadeRetry=world.dungeonState.bellwadeBattle;
 world.dungeonState.bellwadeBattle=null;
 world.enemies=world.enemies.filter(e=>!e.bellwadeBoss);
 world.bossArena=null;world.arenaBarriers=[];
 world.effects=(world.effects||[]).filter(e=>!e.bellwadeHazard&&e.kind!=='bellwadeVesselDrain'&&e.kind!=='bellwadeEnding');
 for(const o of world.objects)if(o.bellwadeAction==='station'){o.interactable=true;o.activated=false;}
 return true;
}

function updateBeat(game,dt){
 const w=game.world,p=game.player,t=w.bellwadeBeat;
 if(!t)return;
 t.left-=dt;
 if(t.type==='force'){
  const progress=Math.max(0,Math.min(1,(2.6-t.left)/2.4));
  for(const o of w.objects){
   if(o.bellwadeWatch){
    const home=o.homeX??o.x;
    o.x=home+progress*(BELLWADE_GATE.x-58-home);o.dirX=1;o.dirY=0;o.isMoving=progress<1;o.walkTime=progress*8;
   }
   if(o.bellwadeArt==='roadWagon'||o.bellwadeArt==='bridgeChain')o.bellwadeSlide=Math.max(0,progress-.32)*85;
  }
 }
 if(t.type==='verify'||t.type==='pulse'){
  if(!t.rang){t.rang=true;playSfx('quest',{volume:.42});}
  if(t.type==='pulse'&&t.left<1.35&&!t.visible&&!bellwadeState(p).dischargeStopped){
   t.visible=true;w.effects.push({kind:'enemyPulse',layer:'front',...point(232.5,121.8),color:'#a78b57',radius:80,ttl:1.4,age:0});
  }
 }
 if(t.left>0)return;
 delete w.bellwadeBeat;
 if(t.type==='force'){
  openBridge(p,w,'force');
 }else if(t.type==='verify'&&bellwadeState(p).dischargeStopped){
  set(p,'verified');
  const s=bellwadeState(p);
  note(w,s.culled?'At the evening bell the outfall runs clear. The mill is no longer sending its discharge downriver.':
   'At the evening bell, Nella’s ferriers confirm the mill runs clear. '+(s.bridgeOpen?'':s.tavin==='spared'&&!s.cleanCasks?
    'Nella asks for spring-water casks before moving the wagons.':'The delegation agrees to clear the road.'));
 }else if(t.type==='pulse'&&!bellwadeState(p).dischargeStopped){
  set(p,'witnessed');set(p,'heard');set(p,'millLead');set(p,'hatchLead');
  note(w,'At the bell a brown pulse pushes out of the millrace. '+(bellwadeState(p).sellaReported?
   'Sella’s capped drain is still dry.':'It is a separate current from the workshop wash.')+' Tell Ivo what you saw.');
 }
 w.bellwadeSaveNeeded=true;
}

const show=(o,visible)=>{o.depleted=!visible;};
export function updateBellwade(game,dt=0){
 const p=game?.player,w=game?.world;
 if(!p||!w||game.onlineSession?.role==='guest')return;
 const surface=w.mode==='overworld'&&(w.bellwadeGate||entryParty(p).some(a=>near(a,242,103,1400)))&&localSurface(w);
 const mill=isBellwadeMill(w);
 if(!surface&&!mill)return;
 if(surface){
  updateCull(game);
  projectBellwadeGate(w,p);
  for(const actor of entryParty(p)){
   if(bellwadeGateBlocks(w,actor.x,actor.y)){
    const landing=findNearestActorPassablePoint(w,(actor.x<BELLWADE_GATE.x+BELLWADE_GATE.w/2?BELLWADE_GATE.x-18:BELLWADE_GATE.x+BELLWADE_GATE.w+18),actor.y,12);
    Object.assign(actor,landing,{currentPosition:landing,moveTarget:null});
   }
   if(!bellwadeState(p).started&&actor.x<BELLWADE_GATE.x&&near(actor,240,100,160)){
    set(p,'started');recordPartyPoiDiscovery(actor,'bellwade','Bellwade');
   }
  }
 }
 if(mill){
  const state=bellwadeState(p);
  if(!state.dischargeStopped)updateBellwadePassage(w,p,dt);
  else w.bellwadePractice=null;
  if(!state.tavin&&!w.bellwadeHeardNames&&entryParty(p).some(a=>near(a,30,17,105))){
   w.bellwadeHeardNames=true;note(w,'From beyond the service passage: “Ivo Bell. The keeper’s twins. The fields beside the ford…”');
  }
  if(!state.lysaAtCollector&&!state.lysaDefeated&&hasBellwadeProof(state)&&entryParty(p).some(a=>near(a,13,16,185)))
   set(p,'lysaAtCollector');
 }
 if(w.bellwadeDecision&&!game.dialogue?.active){
  const d=w.bellwadeDecision;delete w.bellwadeDecision;applyDecision(game,d);
 }
 updateBeat(game,dt);
 const s=bellwadeState(p);
 if(!s.bridgeOpen&&canReopen(s))openBridge(p,w,s.tavin);
 const objects=surface?(w.continentRuntime?.allObjects||w.objects):w.objects;
 const signature=JSON.stringify([s,w.bellwadeBeat?.type,w.dungeonState?.bellwadeBattle,!!w.bellwadeCull]);
 if(w.bellwadePresentation!==signature){
  w.bellwadePresentation=signature;
  if(surface)w.bellwadeDrainClosed=!!(s.sellaReported||s.restitution);
  for(const o of objects){
   if(o.bellwadeShow)show(o,({closed:!s.bridgeOpen,casks:s.cleanCasks,spared:s.tavin==='spared',
    nella:!s.culled&&!w.bellwadeCull,delegation:!s.bridgeOpen&&!w.bellwadeCull,
    memorial:s.report&&s.tavin==='killed'})[o.bellwadeShow]);
   if(o.bellwadeWatch){
    show(o,true);
    if(w.bellwadeBeat?.type!=='force'){o.x=o.homeX??o.x;o.dirX=0;o.dirY=1;o.isMoving=false;}
   }
   if(o.bellwadeNpc==='lysa')show(o,!s.lysaAtCollector&&!s.lysaDefeated);
   if(o.id==='bellwade-shop-drain')o.bellwadeCapped=!!(s.sellaReported||s.restitution);
   if(o.id==='bellwade-grille')o.activated=!!s.bridgeOpen;
   if(o.id==='pilgrim-crossroads-sign')o.talk=s.bridgeOpen?
    'West: Bellwade across Pilgrim Crossing. North-east: Broken Chapel. South-east: Hunter Camp.':
    'Pilgrim Crossing is closed to the west. The eastern road and the separate southern route remain open.';
   if(o.bellwadeAction==='hatch')o.activated=!!s.hatchOpen;
   if(o.bellwadeNpc==='tavin')show(o,!s.tavin&&w.dungeonState?.bellwadeBattle!=='sluice');
   if(o.bellwadeNpc==='collectorLysa')show(o,!!s.lysaAtCollector&&hasBellwadeProof(s)&&!s.lysaDefeated&&w.dungeonState?.bellwadeBattle!=='collector');
   if(o.bellwadeAction==='station')show(o,!!s.hatchOpen&&!s.lysaDefeated);
   if(o.bellwadeAction==='tally')show(o,!(s.report&&s.tavin==='killed'));
  }
  if(mill){
   for(let y=17;y<20;y++)w.tiles[y][17].passable=!!s.hatchOpen;
  }
  updateBellwadeJournal(p);
 }
 if(w.bellwadeNotice){game.log?.(w.bellwadeNotice);delete w.bellwadeNotice;}
 if(w.bellwadeSaveNeeded){delete w.bellwadeSaveNeeded;game.save?.(false);}
}
