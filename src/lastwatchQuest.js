import {TILE} from './data.js';
import {setStoryFlag} from './storyProgress.js';
import {startQuest,updateQuestStageCompletion} from './dialogueSystem.js';
import {entryParty,requestPartyEntry} from './partyEntrySystem.js';
import {makeEnemy} from './overworldUtils.js';
import {findNearestActorPassablePoint,hasLineOfSight} from './world.js';
import {objectInInteractionRange} from './interactionRange.js';
import {addStatusText} from './floatingText.js';
import {playSfx} from './audioSystem.js';
import {applyEnemyHealthDamage} from './combatPower.js';
import {isLastwatchCrypts} from './lastwatchCrypts.js';
import {LASTWATCH_ANCHORS,LASTWATCH_ENTRANCE_ID,LASTWATCH_GATES,LASTWATCH_RETURN,
 insideLastwatch,lastwatchPoint as point,setLastwatchGateOpen} from './lastwatchLayout.js';
import {LASTWATCH_QUEST,LASTWATCH_CREW,LASTWATCH_LANES,lastwatchPactEligible,lastwatchState} from './lastwatchQuestData.js';
import {startLastwatchLich,resetLastwatchLich,updateLastwatchCrypt} from './lastwatchCombat.js';

const living=a=>a&&a.hp>0&&!a.dead&&!a.remove&&!['downed','beingRevived','dead','respawning'].includes(a.lifeState);
const connected=a=>!a.networkDisconnected&&!a.controllerDisconnected;
const inside=a=>insideLastwatch(a.x,a.y)&&a.x>=69*TILE&&a.x<92*TILE&&a.y>=148*TILE&&a.y<175*TILE;
const north=a=>a.y+12<145*TILE&&a.x>=65*TILE&&a.x<=80*TILE&&a.y>=135*TILE;
const closeEnough=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y)<=r;
const set=(p,key,v=true)=>setStoryFlag(p,'lastwatch.'+key,v);
const objects=w=>w.continentRuntime?.allObjects||w.objects;
const crewId=role=>'lastwatch-crew-'+role;
const lastwatchNpc=(id,role,name,p,extra={})=>({id,npcId:id,name,kind:'npc',lastwatchNpc:role,
 ...p,r:16,hideLabel:false,deferTalkObjective:true,...extra});
const passageBlocker=(a,gate)=>a&&a.x+(a.r||12)>=gate.x*TILE&&a.x-(a.r||12)<(gate.x+gate.w)*TILE&&
 a.y+(a.r||12)>=gate.y*TILE&&a.y-(a.r||12)<(gate.y+gate.h)*TILE;

export function installLastwatchResidents(list){
 for(const [role,name,p] of LASTWATCH_CREW)list.push(lastwatchNpc(crewId(role),role,name,p,
  {shirt:role==='alda'?'#874c39':'#424e60',hair:'#554336',skin:'#c99975',lastwatchCrew:true}));
 list.push(lastwatchNpc('lastwatch-inside-release','release','North Grille Release',point(75.4,150),{lastwatchArt:'winch'}));
 for(const [id,name,p] of [['sentry','Skeleton Sentry',LASTWATCH_ANCHORS.lookout],
   ['patrol','Buried Garrison Patrol',point(78,161)],['keeper','Undead Gatekeeper',LASTWATCH_ANCHORS.southWinch]])
  list.push(lastwatchNpc('lastwatch-undead-'+id,'undead',name,p,{lastwatchArt:'undead',depleted:true}));
 for(const [i,p] of [point(83,159),point(79,168),point(82,170)].entries()){
  list.push({id:'lastwatch-siege-'+i,kind:'worldDressing',lastwatchArt:'siege',lastwatchPreview:true,
   ...p,decorative:true,interactable:false,hideLabel:true});
 }
 list.push({id:'lastwatch-supply-cart',kind:'worldDressing',propType:'supplyWagon',...point(89,158.4),
  decorative:true,interactable:false,hideLabel:true,lastwatchArt:'cart'});
 for(const [id,propType,p] of [['bandages','medicineCrates',point(85.5,155)],['survivor-cot','bedroll',point(86.7,156.2)]])
  list.push({id:'lastwatch-aftermath-'+id,kind:'worldDressing',propType,...p,
   lastwatchGuildAftermath:true,depleted:true,decorative:true,interactable:false,hideLabel:true});
}

export function updateLastwatchJournal(player){
 const s=lastwatchState(player);
 if(!s.started&&!s.admitted&&!s.ending)return;
 if(!player.quests?.active?.[LASTWATCH_QUEST]&&!player.quests?.completed?.[LASTWATCH_QUEST])startQuest(player,LASTWATCH_QUEST);
 for(let i=0;i<6;i++){
  const q=player.quests?.active?.[LASTWATCH_QUEST];if(!q)break;
  for(const o of q.objectives)o.current=s.ending||s[o.flag?.split('.')[1]]?o.required:0;
  if(s.ending){
   q.resolutionId=s.ending;
   q.outcomeSummary=s.ending==='guild'?
    'The Sepulchral Lich fell. Alda’s crew holds the fort and both gatehouses are open.':
    'The Guild crew fell to the pact. The lich’s garrison holds both gatehouses and keeps South Fen Road open.';
  }
  if(!updateQuestStageCompletion(player,LASTWATCH_QUEST)){
   if(s.pact&&!s.ending){
    q.currentStageTitle='Fulfil the lich’s pact: defeat the remaining Guild crew at Lastwatch.';
    q.currentStageText=s.betrayalBegun?'Defeat the surviving crew. Renn holds the north-side winch.':
     'Return to the parade yard and confront Captain Alda Rusk.';
    q.objectives[0].label=q.currentStageTitle;
   }
   break;
  }
 }
}

function checkpoint(game,key,value=true){
 set(game.player,key,value);
 game.world.lastwatchSaveNeeded=true;
 updateLastwatchJournal(game.player);
}

export function projectLastwatchGates(world,northOpen,southOpen){
 if(world?.mode!=='overworld')return;
 const old=world.lastwatchGates;
 for(const [gate,open] of [['north',northOpen],['south',southOpen]]){
  if(old&&old[gate]===open)continue;
  if(!setLastwatchGateOpen(world,gate,open))continue;
  if(old){
   world.lastwatchGateMotion ||= {};
   world.lastwatchGateMotion[gate]={open,start:performance.now()};
  }
 }
 world.lastwatchGates={north:northOpen,south:southOpen};
}

export function lastwatchAllowsCryptEntry(game,actor,entrance){
 if(entrance.id!==LASTWATCH_ENTRANCE_ID)return false;
 const s=lastwatchState(game.player);
 if(s.briefed&&(s.southOpen||entryParty(game.player).every(inside))&&!game.world.lastwatchBattle)return true;
 const text=game.world.lastwatchBattle||!s.courtyardCleared?'Clear the courtyard first':
  !s.briefed?'Speak to Captain Alda Rusk':'Gather your party in the courtyard';
 game.log?.('Burial stair secured. '+text+'.');addStatusText(actor,text,{color:'#d8ba83'});return false;
}

export function lastwatchJoinPoint(game,fallback){
 const w=game.world;
 if(w.mode!=='overworld'||!inside(game.player)||!w.tiles[146]?.[73]?.lastwatchGateClosed)return fallback;
 const p=point(73,143);
 return findNearestActorPassablePoint(w,p.x,p.y,12);
}

function soldier(role,id,name,p,stats={}){
 return makeEnemy(role,id,name,p.x/TILE-.5,p.y/TILE-.5,{
  lastwatchTransient:true,noRespawn:true,level:6,combatLevel:6,homeX:p.x,homeY:p.y,
  homeGuard:true,leashRadius:415,aggroRange:226,speed:54,attackRate:1.4,...stats
 });
}

function startYard(game){
 const w=game.world,n=entryParty(game.player).length,enemies=[];
 for(const [lane,sites] of Object.entries(LASTWATCH_LANES))for(const [i,[x,y]] of sites.entries()){
  enemies.push(soldier('hollowling','lastwatch-'+lane+'-'+i,'Blighted Corpse',point(x,y),{
   factionId:'guard',lastwatchLane:lane,hp:42+6*(n-1),damage:6,lastwatchTransient:true,rewardSuppressed:true
  }));
 }
 w.lastwatchBattle={kind:'yard',enemies,elapsed:0,cleared:{},miraAlive:true,assist:0};
 w.enemies.push(...enemies);
 game.log?.('Mira is pinned at the supply cart. The dead are pressing the south stairs.');
 playSfx('bossSlam',{volume:.38});
}

function spawnCastellan(game,battle){
 const w=game.world,n=entryParty(game.player).length;
 const p=point(82,161),hp=Math.round(260*[1,1.5,1.85,2.15][n-1]);
 const e=soldier('hollowling','lastwatch-fallen-castellan','The Fallen Castellan',p,{
  hp,maxHp:hp,damage:11,xp:95,baseCombatXp:95,r:20,radius:20,level:8,combatLevel:8,
  elite:true,eliteInitialized:true,eliteModifier:'regenerator',eliteModifiers:['regenerator'],
  eliteHealRemaining:Math.ceil(hp*.18),lastwatchCastellan:true,lastwatchRecoverAt:hp*.62,
  factionId:'guard',hasDetectedPlayer:true,aggro:true,suppressEliteRoll:true,visualVictim:'soldier',
  rewardSuppressed:!!lastwatchState(game.player).castellanPaid
 });
 battle.castellan=e;battle.enemies.push(e);w.enemies.push(e);
 if(!battle.support.stairs){
  const flank=soldier('hollowling','lastwatch-flanking-corpse','Blighted Corpse',point(81,171),{
   hp:42,damage:6,rewardSuppressed:true,aggro:true
  });
  battle.enemies.push(flank);w.enemies.push(flank);
 }
 game.log?.('The Fallen Castellan backs toward the burial stair.');
 playSfx('boss',{volume:.42});
}

function finish(game,ending){
 const w=game.world;
 set(game.player,'ending',ending);checkpoint(game,'southOpen');
 const p=point(78,175);
 w.effects.push({kind:'enemyPulse',...p,radius:90,ttl:1.4,age:0,color:'#ddb985'});
 playSfx('quest',{volume:.75});
 game.log?.(ending==='lich'?'The buried garrison raises both grilles. Lastwatch belongs to the dead.':'The Guild raises the south grille. South Fen Road is open.');
}

function startBetrayal(game){
 const s=lastwatchState(game.player),w=game.world,n=entryParty(game.player).length;
 const roster=LASTWATCH_CREW.filter(([role])=>role!=='mira'||s.miraAlive!==false);
 const enemies=roster.map(([role,name,home])=>{
  const npc=objects(w).find(o=>o.id===crewId(role));
  const p=role==='alda'?LASTWATCH_ANCHORS.briefing:home;
  return soldier(role==='iven'?'archer':'roadlessBandit',crewId(role)+'-hostile',name,p,{
   hp:(role==='alda'?86:52)+9*(n-1),damage:role==='alda'?11:7,speed:61,humanoid:true,
   skin:npc?.skin,shirt:npc?.shirt,hair:npc?.hair,rewardSuppressed:true,lastwatchBetrayer:true,lastwatchNpc:role
  });
 });
 w.lastwatchBattle={kind:'betrayal',enemies};w.enemies.push(...enemies);
}

function resetSurfaceBattle(w){
 delete w.lastwatchBattle;
 w.enemies=w.enemies.filter(e=>!e.lastwatchTransient);
}

function updateYard(game,b,dt){
 const w=game.world;b.elapsed+=dt;
 if(!b.castellan&&b.elapsed>2){
  b.assist-=dt;
  if(b.assist<=0){
   b.assist=3.8;
   for(const [lane,anchor] of [['supplies',LASTWATCH_ANCHORS.staging],['stairs',LASTWATCH_ANCHORS.southWinch]]){
    const e=b.enemies.find(e=>e.lastwatchLane===lane&&living(e)&&hasLineOfSight(w,anchor.x,anchor.y,e.x,e.y));
    if(e&&e.hp>1){
     applyEnemyHealthDamage(e,Math.min(3,e.hp-1));
     w.effects.push({kind:'enemyPulse',x:e.x,y:e.y,radius:18,ttl:.23,age:0,color:'#d6a772'});
    }
   }
  }
 }
 for(const lane of Object.keys(LASTWATCH_LANES)){
  if(b.cleared[lane]==null&&b.enemies.filter(e=>e.lastwatchLane===lane).every(e=>e.deathHandled)){
   b.cleared[lane]=b.elapsed;
   if(lane==='supplies'&&b.miraAlive)game.log?.('Mira is clear of the cart. Iven takes up his bow.');
   if(lane==='stairs')game.log?.('Brann and Alda secure the gatehouse stairs.');
  }
 }
 if(b.elapsed>75&&b.cleared.supplies==null&&b.miraAlive){
  b.miraAlive=false;game.log?.('Mira falls beside the supply cart. The remaining Guild crew holds the line.');
 }
 if(b.cleared.supplies!=null&&b.cleared.stairs!=null&&!b.castellan){
  b.support={supplies:b.miraAlive&&b.cleared.supplies<=b.cleared.stairs+6,
   stairs:b.cleared.stairs<=b.cleared.supplies+6};
  spawnCastellan(game,b);
 }
 if(b.castellan&&living(b.castellan)&&b.support.supplies){
  b.assist-=dt;
  const source=LASTWATCH_ANCHORS.staging,e=b.castellan;
  if(b.assist<=0&&hasLineOfSight(w,source.x,source.y,e.x,e.y)){
   b.assist=3.6;
   applyEnemyHealthDamage(e,Math.min(6,Math.max(0,e.hp-1)));
   w.effects.push({kind:'enemyPulse',x:e.x,y:e.y,radius:25,ttl:.22,age:0,color:'#e2be85'});
   playSfx('attack',{volume:.23,throttle:.5});
  }
 }
 if(b.castellan&&b.enemies.every(e=>e.deathHandled)){
  checkpoint(game,'miraAlive',b.miraAlive);checkpoint(game,'support',b.support);
  checkpoint(game,'courtyardCleared');
  resetSurfaceBattle(w);w.lastwatchDemonstration=2.5;
  const p=point(87,166);
  w.effects.push({kind:'lastwatchDemonstration',...p,ttl:1.95,age:0});
  game.log?.('A corpse drags itself up the burial stair. A Guild fighter knocks it back down and bars the door.');
 }
}

function projectActors(w,s){
 const b=w.lastwatchBattle;
 for(const o of objects(w)){
  if(o.lastwatchCrew){
   const role=o.lastwatchNpc;
   o.depleted=s.ending==='lich'||s.betrayalBegun||role==='mira'&&(s.miraAlive===false||b?.miraAlive===false);
   o.interactable=role==='renn'||(!b&&!w.lastwatchDemonstration&&s.courtyardCleared);
   o.hideLabel=!o.interactable;
   if(role==='alda'&&s.courtyardCleared)Object.assign(o,LASTWATCH_ANCHORS.briefing);
   if(role==='mira'&&s.southOpen)Object.assign(o,point(87,155));
  }else if(o.lastwatchNpc==='undead')o.depleted=s.ending!=='lich';
  else if(o.lastwatchNpc==='release')o.depleted=!!s.southOpen||!!s.betrayalBegun;
  else if(o.lastwatchPreview)o.depleted=!!b||!!s.courtyardCleared;
  else if(o.lastwatchGuildAftermath)o.depleted=s.ending!=='guild';
  else if(o.lastwatchGuildDressing||o.id==='lastwatch-supply-cart')o.depleted=s.ending==='lich';
  else if(o.id===LASTWATCH_ENTRANCE_ID)o.lastwatchSecured=!s.briefed;
 }
}

function updateSurface(game,dt){
 const w=game.world,p=game.player,s=lastwatchState(p),party=entryParty(p);
 if(w.tiles[145]?.[73]?.lastwatchSurface!=='threshold')return;
 if(!s.started&&party.some(a=>living(a)&&north(a))){
  checkpoint(game,'started');
  playSfx('bossSlam',{volume:.24});
  game.log?.('Metal strikes stone beyond the grille. A Guild lookout holds the winch.');
 }
 const present=party.filter(a=>living(a)&&connected(a));
 if(w.lastwatchPassage){
  const passage=w.lastwatchPassage;
  passage.left-=dt;
  const divided=party.some(inside)&&party.some(a=>a.y+(a.r||12)<LASTWATCH_GATES.north.y*TILE);
  if(passage.direction==='enter'?party.every(inside):party.every(north))delete w.lastwatchPassage;
  else if((game.coopPartyWipe||passage.left<=0||party.some(a=>!connected(a)))&&
   !divided&&!party.some(a=>passageBlocker(a,LASTWATCH_GATES.north)))delete w.lastwatchPassage;
 }
 const b=w.lastwatchBattle;
 if(b){
  const inCombatArea=a=>inside(a)||b.kind==='betrayal'&&north(a);
  if(game.coopPartyWipe||!present.some(inCombatArea))resetSurfaceBattle(w);
  else if(b.kind==='yard')updateYard(game,b,dt);
  else if(b.enemies.every(e=>e.deathHandled)){resetSurfaceBattle(w);finish(game,'lich');}
 }
 if(!w.lastwatchBattle&&!game.coopPartyWipe&&!game.dialogue?.active){
  if(s.admitted&&!s.courtyardCleared&&present.length===party.length&&party.every(inside))startYard(game);
  else if(s.betrayalBegun&&!s.ending&&present.some(inside))startBetrayal(game);
 }
 if(w.lastwatchDemonstration){
  w.lastwatchDemonstration-=dt;if(w.lastwatchDemonstration<=0)delete w.lastwatchDemonstration;
 }
 // A crossing party can delay the north grille's descent, never raise it.
 const northOccupied=w.lastwatchGates?.north&&party.some(a=>passageBlocker(a,LASTWATCH_GATES.north));
 projectLastwatchGates(w,!!(s.southOpen||w.lastwatchPassage||s.betrayalBegun||northOccupied),!!s.southOpen);
 const signature=JSON.stringify([s,w.lastwatchBattle?.kind,w.lastwatchBattle?.miraAlive,!!w.lastwatchDemonstration]);
 if(w.lastwatchPresentation!==signature){w.lastwatchPresentation=signature;projectActors(w,s);}
 if(s.ending==='lich'&&party.some(a=>insideLastwatch(a.x,a.y))){
  const patroller=w.continentRuntime?.findObject('lastwatch-undead-patrol')||w.objects.find(o=>o.id==='lastwatch-undead-patrol');
  if(patroller){
   w.lastwatchPatrolTime=(w.lastwatchPatrolTime||0)+dt;
   patroller.x=point(78,161).x+Math.sin(w.lastwatchPatrolTime*.62)*83;
  }
 }
}

function permitted(action,actor,w,s,o,party){
 if(!o||!living(actor)||!connected(actor)||!objectInInteractionRange(actor,o))return false;
 if(o.lastwatchNpc!=='release'&&!hasLineOfSight(w,actor.x,actor.y,o.x,o.y))return false;
 switch(action){
 case 'admit':return o.lastwatchNpc==='renn'&&north(actor)&&!s.southOpen&&!s.betrayalBegun&&!w.lastwatchPassage&&party.every(a=>north(a)||inside(a));
 case 'retreat':return o.lastwatchNpc==='release'&&!s.southOpen&&!s.betrayalBegun&&!w.lastwatchPassage&&party.every(a=>inside(a)||north(a));
 case 'brief':return o.lastwatchNpc==='alda'&&s.courtyardCleared&&!s.briefed&&!w.lastwatchBattle&&!w.lastwatchDemonstration;
 case 'report':return o.lastwatchNpc==='alda'&&s.lichDefeated&&!s.pact&&!s.ending&&!w.lastwatchBattle;
 case 'betray':return o.lastwatchNpc==='alda'&&s.pact&&!s.betrayalBegun&&!s.ending;
 case 'pact':case 'fightLich':return s.briefed&&!s.pact&&!s.lichDefeated&&!w.lastwatchBattle&&isLastwatchCrypts(w)&&
  w.bossArena?.phase!=='active'&&party.every(a=>closeEnough(a,o,465))&&
  (action==='fightLich'?(o.lastwatchNpc==='lich'||o.lastwatchAction==='challenge'):o.lastwatchNpc==='lich'&&lastwatchPactEligible(actor));
 default:return false;
 }
}

export function queueLastwatchChoice(action,actor,world,id){
 if(!world.lastwatchDecision)world.lastwatchDecision={action,actor,id};
}

export function applyLastwatchChoice(game,{action,actor,id}){
 const w=game.world,p=game.player,o=w.objects.find(o=>o.npcId===id||o.id===id);
 const valid=()=>w===game.world&&entryParty(p).includes(actor)&&permitted(action,actor,w,lastwatchState(p),o,entryParty(p));
 if(!valid()){
  game.log?.('The party is too far away or the situation has changed.');
  return false;
 }
 const commit=()=>{
  if(!valid())return;
  if(action==='admit'||action==='retreat'){
   if(action==='admit')checkpoint(game,'admitted');
   w.lastwatchPassage={direction:action==='admit'?'enter':'leave',left:28};
   projectLastwatchGates(w,true,false);playSfx('quest',{volume:.38});
  }else if(action==='brief')checkpoint(game,'briefed');
  else if(action==='report')finish(game,'guild');
  else if(action==='pact')checkpoint(game,'pact');
  else if(action==='fightLich')startLastwatchLich(game);
  else if(action==='betray'){checkpoint(game,'betrayalBegun');startBetrayal(game);}
 };
 if(['admit','retreat','pact','fightLich','betray'].includes(action)){
  const title={admit:'Fort Lastwatch together',retreat:'the north approach together',pact:'a permanent pact to turn on the Lastwatch Guild crew',
   fightLich:'the Sepulchral Lich’s vault',betray:'combat with the Lastwatch Guild crew'}[action];
  if(requestPartyEntry(game,{key:'lastwatch:'+action,title,kind:'decision',initiator:actor,commit}))commit();
 }else commit();
 return true;
}

export function handleLastwatchInteraction(game,object){
 if(object?.lastwatchAction==='challenge'){
  applyLastwatchChoice(game.hostGame||game,{action:'fightLich',actor:game.player,id:object.id});return true;
 }
 if(object?.lastwatchAction==='lantern'){
  const w=game.world,e=(w.lastwatchBattle||w.lastwatchGallery)?.enemies.find(e=>e.id===object.lastwatchTarget);
  if(living(e)){applyEnemyHealthDamage(e,e.hp+1);playSfx('enemyDeath',{volume:.35});}
  return true;
 }
 return false;
}

export function recordLastwatchLichDefeat(world,player,enemy){
 if(!enemy.lastwatchBoss||world.lastwatchBattle?.boss!==enemy||lastwatchState(player).pact||!entryParty(player).some(living))return false;
 set(player,'lichDefeated');world.lastwatchSaveNeeded=true;
 delete world.dungeonState.lastwatchRetry;
 resetLastwatchLich(world);
 updateLastwatchJournal(player);
 return true;
}

export function recordLastwatchCastellanDefeat(world,player,enemy){
 if(world.lastwatchBattle?.castellan!==enemy)return;
 if(lastwatchState(player).castellanPaid)enemy.rewardSuppressed=true;
 else{
  set(player,'castellanPaid');
  world.lastwatchSaveNeeded=true;
 }
}

export function updateLastwatch(game,dt=0,{restoring=false}={}){
 if(game.onlineSession?.role==='guest')return;
 const w=game.world,p=game.player;
 if(w.lastwatchDecision&&!game.dialogue?.active){
  const d=w.lastwatchDecision;delete w.lastwatchDecision;applyLastwatchChoice(game,d);
 }
 if(w.mode==='overworld'&&(w.lastwatchGates||lastwatchState(p).southOpen||
  entryParty(p).some(a=>insideLastwatch(a.x,a.y)||north(a))))updateSurface(game,dt);
 if(isLastwatchCrypts(w))updateLastwatchCrypt(game,dt);
 if(w.lastwatchSaveNeeded&&!restoring){delete w.lastwatchSaveNeeded;game.save?.(false);}
}

export function resetLastwatchOnWipe(game){
 const w=game.world;
 if(w.mode==='overworld'&&w.lastwatchBattle)resetSurfaceBattle(w);
 if(isLastwatchCrypts(w)){
  if(w.lastwatchBattle?.kind==='lich')w.dungeonState.lastwatchRetry=true;
  resetLastwatchLich(w);
 }
}
