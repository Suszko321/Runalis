import assert from 'node:assert/strict';
import {createPlayer,chooseClass} from '../src/player.js';
import {createWorld,isActorPositionPassable,moveActorWithCollision,hasLineOfSight} from '../src/world.js';
import {createDialogueState,openDialogue,chooseDialogueOption,closeDialogue} from '../src/dialogueSystem.js';
import {updateEnemies} from '../src/combat.js';
import {getBasicEnemyAttack} from '../src/enemyAttackPresentation.js';
import {enterDungeon,exitDungeon,returnDungeonToNavStone} from '../src/dungeonSystem.js';
import {createSaveState,applySaveToGame} from '../src/gameSave.js';
import {answerPartyEntry} from '../src/partyEntrySystem.js';
import {hasPendingBossReward,claimBossFirstClear} from '../src/bossRewardSystem.js';
import {handleBellwadeInteraction,updateBellwade} from '../src/bellwadeQuest.js';
import {bellwadePoint as pt,bellwadeState,BELLWADE,BELLWADE_QUEST,BELLWADE_DELEGATION,BELLWADE_GATE,DROWNED_BLOOM,DAWNS_TITHE,insideBellwadeConfrontation} from '../src/bellwadeQuestData.js';

const player=(classId,subclass)=>{const p=createPlayer(classId);chooseClass(p,classId,undefined,{startingSubclass:subclass});return p;};
function session(classId,subclass){
 const p=player(classId,subclass),world=createWorld(),logs=[];
 const g={player:p,world,dialogue:createDialogueState(),canvas:{width:960,height:540},camera:{x:0,y:0},log:t=>logs.push(t),logLines:[],save:()=>true};
 Object.assign(p,pt(243,101));p.dialogueSettings={showPlayerResponses:false};
 world.continentRuntime.refresh(g);updateBellwade(g);
 return g;
}
const object=(g,id)=>g.world.objects.find(o=>o.id===id)||g.world.continentRuntime?.findObject(id);
const actorNear=(p,o,x=0,y=20)=>Object.assign(p,{x:o.x+x,y:o.y+y});
function talk(g,id,actor=g.player){
 const n=object(g,id);
 assert(n&&!n.depleted,id);
 actorNear(actor,n);
 assert(openDialogue(g.dialogue,n,actor,g.world));
 return g.dialogue.options.map(o=>o.id);
}
function choose(g,id,actor=g.dialogue.actor){
 const i=g.dialogue.options.findIndex(o=>o.id===id);
 assert(i>=0,id+': '+g.dialogue.options.map(o=>o.id).join(','));
 assert(chooseDialogueOption(g.dialogue,actor,g.world,i),id);
 const reply=g.dialogue.currentNodeId?.startsWith('__reply:')?g.dialogue.text:null;
 if(reply||g.dialogue.phase==='CLOSING')closeDialogue(g.dialogue,{immediate:true});
 updateBellwade(g);
 return reply;
}
const leave=g=>closeDialogue(g.dialogue,{immediate:true});
function inspect(g,id,actor=g.player){
 const o=object(g,id);assert(o,id);actorNear(actor,o,0,0);
 assert(handleBellwadeInteraction({...g,player:actor},o));
 updateBellwade(g);
}
function unlockMill(g,actor=g.player){
 if(state(g).millKey||state(g).entered)return;
 talk(g,'bellwade-outfall-watch',actor);choose(g,'waitEvening');updateBellwade(g,2.7);
 talk(g,'bellwade-resident-ivo',actor);choose(g,'millKey');
}
function enter(g,commit=false){
 unlockMill(g);
 const o=object(g,'bellwade-mill-entrance');assert(o);actorNear(g.player,o);
 assert.equal(enterDungeon(g,o,{partyEntryCommitted:commit}),true);
 assert.equal(g.world.dungeonId,'bellwadeOldMill');
}
function exit(g,commit=false,forced=false){
 const o=object(g,'bellwade-mill-surface');
 assert.equal(exitDungeon(g,forced?{...o,force:true}:o,{partyEntryCommitted:commit}),true);
 updateBellwade(g);
 assert.equal(g.world.mode,'overworld');
}
function reload(g){
 const snapshot=JSON.parse(JSON.stringify(createSaveState(g)));
 assert(applySaveToGame(g,snapshot));
 updateBellwade(g);
}
const state=g=>bellwadeState(g.player);
function crossesLocalRiver(w){
 const visited=new Set(),queue=[[221,101]];
 for(let i=0;i<queue.length;i++){
  const [x,y]=queue[i];
  if(x===265&&y===100)return true;
  for(const [dx,dy]of [[0,1],[0,-1],[1,0],[-1,0]]){
   const xx=x+dx,yy=y+dy,key=xx+','+yy;
   if(xx<BELLWADE.x-1||xx>BELLWADE.x+BELLWADE.w||yy<BELLWADE.y||yy>=BELLWADE.y+BELLWADE.h||visited.has(key))continue;
   visited.add(key);
   if(isActorPositionPassable(w,...Object.values(pt(xx,yy)),12))queue.push([xx,yy]);
  }
 }
 return false;
}
function fight(g,actor=g.player){
 assert(talk(g,'bellwade-tavin-sluice',actor).includes('fightTavin'));
 choose(g,'fightTavin',actor);
}
function defeat(g,id){
 const e=g.world.enemies.find(o=>o.id===id);assert(e&&e.hp>0&&g.world.bossArena?.phase==='active');
 for(let i=0;i<90;i++)updateEnemies(.05,g.player,g.world,g.log,i*.05,g);
 assert(e.bellwadeRound>0,'boss attacks actually update');
 e.hp=0;
 updateEnemies(.016,g.player,g.world,g.log,5,g);updateBellwade(g);
 assert(hasPendingBossReward(g.player,id),'first-clear record');
 assert.equal(g.world.objects.filter(o=>o.firstClearBossId===id).length,1);
 assert(claimBossFirstClear(g,id));assert(!claimBossFirstClear(g,id));
}
function verifyWater(g,source='bellwade-nella'){
 talk(g,source);choose(g,'verify');
 updateBellwade(g,2.7);
}
const quest=g=>g.player.quests.active[BELLWADE_QUEST];
const journal=g=>[quest(g).currentStageTitle,quest(g).currentStageText,quest(g).objectives[0].label].join('\n');
function spare(g){
 enter(g);talk(g,'bellwade-tavin-sluice');choose(g,'hearTavin');choose(g,'offerCare');choose(g,'confirmMercy');
 assert.equal(state(g).tavin,'spared');exit(g);
}
function proposeCull(g,actor=g.player){
 assert(!talk(g,'bellwade-nella',actor).includes('confirmCull'));choose(g,'proposeCull');
 assert(g.dialogue.options.some(o=>o.id==='confirmCull'&&o.text.includes('permanent')));
}
const cullEnemies=g=>g.world.bellwadeCull?.enemies||[];
function defeatCullMembers(g,targets){
 for(const e of targets)e.hp=0;
 updateEnemies(.016,g.player,g.world,g.log,5,g);updateBellwade(g);
}

{
 const g=session('oathkeeper');
 const door=object(g,'bellwade-mill-entrance');
 const tryDoor=()=>{actorNear(g.player,door);return enterDungeon(g,door);};
 assert(!tryDoor()&&!g.partyEntryReady&&!state(g).entered&&!state(g).heard);
 talk(g,'bellwade-resident-lysa');assert.match(choose(g,'lysaLead'),/Ivo.*key/);
 talk(g,'bellwade-resident-ivo');assert.match(choose(g,'sketch'),/one outlet/);
 assert(!talk(g,'bellwade-resident-ivo').includes('millKey'));leave(g);
 assert(!tryDoor()&&!state(g).millLead);
 talk(g,'bellwade-resident-bram');choose(g,'accuseSella');
 assert.match(g.dialogue.text,/dumps her wash.*caused the surge/);
 assert.match(choose(g,'askSellaEvidence'),/wash barrels.*drain/);
 assert(!state(g).sellaReported);
 inspect(g,'bellwade-wash-pay');
 talk(g,'bellwade-resident-bram');choose(g,'accuseSella');
 assert.match(choose(g,'reportSella'),/drain capped.*evening bell/);
 assert(state(g).sellaReported&&!tryDoor());
 unlockMill(g);
 assert(state(g).witnessed&&state(g).millKey&&!state(g).dischargeStopped);
 assert(quest(g).bellwadeNotes.some(note=>note.includes('drain was dry')));
 reload(g);assert(quest(g).bellwadeNotes.some(note=>note.includes('drain was dry')));
 assert(tryDoor());
 console.log('PASS locked mill, misleading leads, early accusation, capped drain, outfall deduction and saved key');
}
for(const first of ['tally','ledger']){
 const g=session('oathkeeper');
 const tally=()=>{talk(g,'bellwade-nella');return choose(g,'nellaAccount');};
 const ledger=()=>{talk(g,'bellwade-resident-sella');return choose(g,'ledger');};
 if(first==='tally'){
  assert.match(tally(),/twelfth.*Sella/);
  assert.match(ledger(),/twelfth.*Ivo/);
 }else{
  assert.match(ledger(),/twelfth.*Nella/);
  assert.match(tally(),/twelfth.*Ivo/);
 }
 assert.match(journal(g),/Take your deduction to Ivo Bell/);
 assert(!state(g).millKey);
 talk(g,'bellwade-resident-ivo');assert.match(choose(g,'millKey'),/sluice braces.*Take my key/);
 assert(!state(g).witnessed&&state(g).millKey);
 enter(g);
}
{
 const g=session('oathkeeper'),guest=player('waverider');
 Object.assign(guest,{questOwner:g.player,slot:2,active:true,joined:true,dialogueSettings:{showPlayerResponses:false}});
 g.player.coop={players:[guest]};
 talk(g,'bellwade-outfall-watch',guest);choose(g,'readCurrent');
 talk(g,'bellwade-resident-ivo',guest);choose(g,'millKey');
 assert(state(g).currentRead&&state(g).millKey&&!state(g).witnessed);
 assert(!guest.story.flags.bellwade?.millKey);
}
{
 const g=session('oathkeeper');
 Object.assign(state(g),{started:true,heard:true,millLead:true,entered:true});
 reload(g);enter(g);
 assert(!state(g).millKey,'a legacy visit grants continued access without fabricating a key award');
}
console.log('PASS both records orders, a guest Waverider deduction shared with the host, and legacy access');

{
 const g=session('gravecaller'),w=g.world;
 assert(g.player.quests.active[BELLWADE_QUEST]);
 assert(!talk(g,'bellwade-nella').includes('confirmCull'));choose(g,'nellaAccount');
 assert(state(g).heard&&state(g).tally,'Nella can introduce the standoff before Bram');
 assert(!talk(g,'bellwade-resident-bram').includes('proposeCull'));leave(g);
 talk(g,'bellwade-watch-0');assert.match(g.dialogue.text,/Captain Tolliver/);leave(g);
 for(const [start,delta]of [[pt(240,100),600],[pt(262,100),-600]]){
  const a={...start,r:12};moveActorWithCollision(a,w,delta,0,12);
  assert(delta>0?a.x>249*32&&a.x<BELLWADE_GATE.x:a.x>BELLWADE_GATE.x+BELLWADE_GATE.w);
 }
 assert(!hasLineOfSight(w,...Object.values(pt(245,100)),...Object.values(pt(253,100))));
 assert(!isActorPositionPassable(w,...Object.values(pt(247,95)),12));
 assert(!crossesLocalRiver(w),'closed crossing has no local water or bank bypass');
 Object.assign(g.player,pt(259,100));reload(g);assert(g.world.bellwadeGate);
 assert(g.player.x>=258*32&&!state(g).bridgeOpen,'previous east-side save remains on its own bank');
 Object.assign(g.player,pt(252,100));reload(g);
 assert(g.player.x>=BELLWADE_GATE.x+BELLWADE_GATE.w,'a save beside the former east edge remains on that side');
 enter(g);
 assert(!talk(g,'bellwade-tavin-sluice').includes('hearTavin'));leave(g);
 fight(g);assert(state(g).tavin===undefined);
 assert(returnDungeonToNavStone(g));enter(g);assert(g.world.bellwadeRetryPoint);
 assert(!g.world.enemies.some(e=>e.bellwadeBoss),'failed attempt resets');
 fight(g);reload(g);
 assert(!g.world.enemies.some(e=>e.bellwadeBoss));
 fight(g);defeat(g,DROWNED_BLOOM);
 assert.equal(state(g).tavin,'killed');assert(state(g).dischargeStopped);
 assert(g.player.quests.active[BELLWADE_QUEST]);exit(g);verifyWater(g);
 assert.equal(state(g).bridgeHow,'killed');assert(!g.world.bellwadeGate);assert(g.player.quests.completed[BELLWADE_QUEST]);
 assert(crossesLocalRiver(g.world),'verified closure reopening restores the deck');
 assert(!state(g).lysaConfronted);
 reload(g);assert(!g.world.bellwadeGate);enter(g);
 assert(object(g,'bellwade-tavin-sluice').depleted);assert(!hasPendingBossReward(g.player,DROWNED_BLOOM));
 inspect(g,'bellwade-fresh-sluice');inspect(g,'bellwade-collector-hatch');
 inspect(g,'bellwade-order-dispatch');inspect(g,'bellwade-collector-coils');
 exit(g);assert(!talk(g,'bellwade-resident-lysa').includes('presentProof'));leave(g);
 const completed=()=>g.player.quests.completed[BELLWADE_QUEST];
 assert.doesNotMatch(completed().bellwadeLead,/Lysa/);
 enter(g);inspect(g,'bellwade-ritual-notes');
 assert.match(completed().bellwadeLead,/Show Lysa/);
 exit(g);talk(g,'bellwade-resident-lysa');choose(g,'presentProof');choose(g,'moveLysa');
 assert.match(completed().bellwadeLead,/Find Lysa in the collector/);
 enter(g);talk(g,'bellwade-lysa-collector');choose(g,'presentProof');choose(g,'fightLysa');
 inspect(g,'bellwade-vessel-0');assert(object(g,'bellwade-vessel-0').activated);
 assert(returnDungeonToNavStone(g));enter(g);
 assert(!object(g,'bellwade-vessel-0').activated);
 talk(g,'bellwade-lysa-collector');choose(g,'presentProof');choose(g,'fightLysa');defeat(g,DAWNS_TITHE);
 exit(g);talk(g,'bellwade-resident-maera');choose(g,'reportLysa');
 assert(state(g).report);assert.equal(state(g).bridgeHow,'killed');reload(g);assert(state(g).lysaDefeated);
 assert.match(completed().bellwadeLead,/Maera has the dispatch/);
 console.log('PASS closed gate, non-eligible clear and retry, killed bridge resolution, out-of-order evidence, collector fight and return to Maera');
}

for(const [classId,morph]of [['oathkeeper','sinful'],['thornbinder','fae']]){
 const g=session(classId,morph);
 enter(g);
 talk(g,'bellwade-tavin-sluice');choose(g,'hearTavin');
 assert(!g.dialogue.options.some(o=>o.id==='offerCare'));
 assert(!g.world.enemies.some(e=>e.bellwadeBoss));leave(g);exit(g);
 talk(g,'bellwade-resident-maera');choose(g,'wardPlan');
 spare(g);assert(!hasPendingBossReward(g.player,DROWNED_BLOOM));
 assert.match(journal(g),/verify.*discharge.*stopped/i);assert.match(journal(g),/spring-water casks/);
 verifyWater(g);assert(!state(g).bridgeOpen);
 assert.match(journal(g),/Arrange clean spring-water casks/);assert.doesNotMatch(journal(g),/verify|discharge has stopped/i);
 // Recreate the stale copy found in older saves while preserving earned flags.
 Object.assign(quest(g),{currentStageTitle:'Show Nella that the discharge has stopped',currentStageText:'Return to Nella.'});
 quest(g).objectives[0].label=quest(g).currentStageTitle;
 reload(g);
 assert.match(journal(g),/Arrange clean spring-water casks/);assert.doesNotMatch(journal(g),/verify|discharge has stopped/i);
 talk(g,'bellwade-nella');choose(g,'casks');assert.equal(state(g).bridgeHow,'spared');
 reload(g);assert(!object(g,'bellwade-tavin-ward').depleted);
 if(classId==='thornbinder'){
  enter(g);inspect(g,'bellwade-ritual-notes');inspect(g,'bellwade-fresh-sluice');inspect(g,'bellwade-collector-hatch');
  inspect(g,'bellwade-collector-coils');inspect(g,'bellwade-order-dispatch');
  actorNear(g.player,object(g,'bellwade-lysa-collector'));updateBellwade(g);
  talk(g,'bellwade-lysa-collector');choose(g,'presentProof');choose(g,'fightLysa');defeat(g,DAWNS_TITHE);
  exit(g);talk(g,'bellwade-resident-maera');choose(g,'reportLysa');assert(state(g).report);
 }
 console.log('PASS '+classId+' '+morph+' unprepared retreat, consent withdrawal, casks, and spared return state');
}

for(const timing of ['after mercy','before the mill','Sella’s restitution','one handoff']){
 const g=session('oathkeeper');
 talk(g,'bellwade-resident-maera');assert.match(g.dialogue.text,/arrange spring-water casks with Nella first/);choose(g,'wardPlan');
 if(timing!=='before the mill')spare(g);
 if(timing==='Sella’s restitution'){
  inspect(g,'bellwade-wash-pay');talk(g,'bellwade-resident-sella');choose(g,'restitution');assert(state(g).restitution);
 }else if(timing==='one handoff'){
  talk(g,'bellwade-nella');choose(g,'verifyAndCasks');
 }else{
  talk(g,'bellwade-nella');choose(g,'casks');
 }
 assert(state(g).cleanCasks);assert(!state(g).verified&&!state(g).bridgeOpen);
 if(timing==='before the mill'){reload(g);assert(state(g).cleanCasks);spare(g);}
 assert.match(journal(g),/Ask Nella to verify/);assert.doesNotMatch(journal(g),/casks/);
 if(timing==='one handoff')updateBellwade(g,2.7);
 else verifyWater(g);
 assert.equal(state(g).bridgeHow,'spared');assert(!quest(g));
 console.log('PASS mercy with casks '+timing+', followed by verification');
}

{
 const g=session('waverider');
 inspect(g,'bellwade-wash-pay');talk(g,'bellwade-resident-bram');choose(g,'accuseSella');choose(g,'reportSella');
 assert(object(g,'bellwade-shop-drain').bellwadeCapped);assert(!state(g).dischargeStopped);
 talk(g,'bellwade-outfall-watch');choose(g,'readCurrent');assert(state(g).currentRead&&state(g).hatchLead&&!state(g).collector);
 talk(g,'bellwade-outfall-watch');choose(g,'waitEvening');updateBellwade(g,2.7);assert(state(g).witnessed);
 talk(g,'bellwade-resident-bram');choose(g,'askForce');assert(!state(g).bridgeOpen);leave(g);
 talk(g,'bellwade-resident-bram');choose(g,'askForce');choose(g,'forcePassage');updateBellwade(g,2.7);
 assert.equal(state(g).bridgeHow,'force');assert(!state(g).dischargeStopped&&!state(g).culled);
 reload(g);assert(!g.world.bellwadeGate);assert(!state(g).culled);assert(!object(g,'bellwade-nella').depleted);enter(g);
 assert(!talk(g,'bellwade-tavin-sluice').includes('hearTavin'));leave(g);
 fight(g);defeat(g,DROWNED_BLOOM);exit(g);verifyWater(g);
 assert(state(g).dischargeStopped);assert.equal(state(g).bridgeHow,'force');
 console.log('PASS Waverider investigation, Sella closure versus actual pulse, deliberate force passage, and later cleanup');
}

for(const classId of ['gravecaller','oathkeeper']){
 const g=session(classId);
 proposeCull(g);leave(g);updateBellwade(g);
 assert(!cullEnemies(g).length&&!state(g).culled&&g.world.bellwadeGate);
 proposeCull(g);choose(g,'confirmCull');
 const firstAttempt=cullEnemies(g);
 assert.deepEqual(firstAttempt.map(e=>e.id),BELLWADE_DELEGATION.map(([id])=>id+'-cull'));
 assert(firstAttempt.every(e=>insideBellwadeConfrontation(e)&&isActorPositionPassable(g.world,e.x,e.y,e.r)));
 assert(!state(g).culled&&g.world.bellwadeGate);
 g.world.continentRuntime.refresh(g);assert(firstAttempt.every(e=>g.world.enemies.includes(e)));
 Object.assign(g.player,pt(249,100));
 Object.assign(g.camera,{x:g.player.x-480,y:g.player.y-270});
 let attacked=false;
 for(let i=0;i<40&&!attacked;i++){
  updateEnemies(.05,g.player,g.world,g.log,i*.05,g);
  attacked=firstAttempt.some(e=>getBasicEnemyAttack(e));
 }
 assert(attacked,'the delegation fights through normal enemy combat');
 Object.assign(g.player,pt(245,101));updateBellwade(g);
 assert(g.world.bellwadeCull.warned&&cullEnemies(g).length,'a retreat warning precedes the reset');
 Object.assign(g.player,pt(237,101));updateBellwade(g);
 assert(!cullEnemies(g).length&&!object(g,'bellwade-nella').depleted&&g.world.bellwadeGate);
 proposeCull(g);choose(g,'confirmCull');defeatCullMembers(g,cullEnemies(g).slice(0,1));
 assert(!state(g).culled&&g.world.bellwadeGate);
 g.player.hp=0;updateBellwade(g);
 assert(!cullEnemies(g).length&&!object(g,'bellwade-nella').depleted&&!state(g).culled);
 g.player.hp=g.player.maxHp;
 proposeCull(g);choose(g,'confirmCull');defeatCullMembers(g,cullEnemies(g).slice(0,1));
 reload(g);assert(!cullEnemies(g).length&&!object(g,'bellwade-nella').depleted&&!state(g).culled);
 proposeCull(g);choose(g,'confirmCull');assert(cullEnemies(g).every(e=>e.hp===e.maxHp));
 defeatCullMembers(g,cullEnemies(g));
 assert.equal(state(g).culled,true);assert.equal(state(g).bridgeHow,'cull');
 assert(!state(g).dischargeStopped&&!state(g).verified&&!state(g).cleanCasks);
 assert(!g.world.bellwadeGate&&object(g,'bellwade-grille').activated&&crossesLocalRiver(g.world));
 assert(BELLWADE_DELEGATION.every(([id])=>object(g,id).depleted));
 assert(['bram','maera','sella','baker'].every(id=>!object(g,'bellwade-resident-'+id).depleted));
 assert.match(g.player.quests.completed[BELLWADE_QUEST].outcomeSummary,/Nella Pike and the three downstream delegates/);
 reload(g);
 assert(BELLWADE_DELEGATION.every(([id])=>object(g,id).depleted));
 assert(!cullEnemies(g).length&&!g.world.bellwadeGate);
 assert(!talk(g,'bellwade-resident-bram').includes('proposeCull'));assert.match(g.dialogue.text,/dead/);leave(g);
 if(classId==='gravecaller'){enter(g);fight(g);defeat(g,DROWNED_BLOOM);exit(g);}
 else{talk(g,'bellwade-resident-maera');choose(g,'wardPlan');spare(g);}
 verifyWater(g,'bellwade-outfall-watch');
 assert(state(g).dischargeStopped&&state(g).verified&&!state(g).cleanCasks);
 assert.equal(state(g).bridgeHow,'cull');assert(!quest(g));
 enter(g);inspect(g,'bellwade-ritual-notes');inspect(g,'bellwade-fresh-sluice');inspect(g,'bellwade-collector-hatch');
 inspect(g,'bellwade-collector-coils');inspect(g,'bellwade-order-dispatch');
 actorNear(g.player,object(g,'bellwade-lysa-collector'));updateBellwade(g);
 talk(g,'bellwade-lysa-collector');choose(g,'presentProof');choose(g,'fightLysa');defeat(g,DAWNS_TITHE);
 exit(g);talk(g,'bellwade-resident-maera');choose(g,'reportLysa');reload(g);
 assert(state(g).lysaDefeated&&state(g).report&&state(g).verified&&state(g).culled);
 assert.equal(g.player.quests.completed[BELLWADE_QUEST].resolutionId,'cull');
 console.log('PASS cull confirmation, bounded roster, retreat, defeat, save retry, reopening and independent '+state(g).tavin+' cleanup with Lysa');
}

{
 const g=session('gravecaller'),earner=player('thornbinder','petalknight');
 Object.assign(earner,{questOwner:g.player,slot:2,playerNumber:2,active:true,joined:true});
 g.player.coop={players:[earner]};earner.dialogueSettings={showPlayerResponses:false};
 unlockMill(g,earner);
 Object.assign(earner,pt(256,100));
 const millDoor=object(g,'bellwade-mill-entrance');
 actorNear(g.player,millDoor);
 assert.equal(enterDungeon(g,millDoor),false);
 assert(!g.partyEntryReady,'a split party cannot shortcut the closed crossing with a local instance transition');
 Object.assign(earner,pt(230,101));
 talk(g,'bellwade-resident-maera');choose(g,'wardPlan');enter(g,true);
 assert(!talk(g,'bellwade-tavin-sluice').includes('hearTavin'));leave(g);
 talk(g,'bellwade-tavin-sluice',earner);choose(g,'hearTavin');choose(g,'offerCare');choose(g,'confirmMercy');
 assert(g.partyEntryReady);assert.equal(g.partyEntryReady.initiator,earner);
 assert(!answerPartyEntry(g,g.player,true));assert(!state(g).tavin);
 assert(answerPartyEntry(g,earner,true));assert.equal(state(g).tavin,'spared');
 console.log('PASS Player 2 class owns the mercy option and both players must approve');
}

{
 const g=session('gravecaller'),guest=player('thornbinder','petalknight');
 Object.assign(guest,{questOwner:g.player,slot:2,active:true,joined:true,dialogueSettings:{showPlayerResponses:false}});
 g.player.coop={players:[guest]};
 proposeCull(g,guest);choose(g,'confirmCull');
 assert.equal(g.partyEntryReady.initiator,guest);
 assert(!answerPartyEntry(g,g.player,true));assert(!answerPartyEntry(g,guest,false));
 assert(!cullEnemies(g).length&&g.world.bellwadeGate&&!state(g).culled);
 proposeCull(g,guest);choose(g,'confirmCull');
 assert(!answerPartyEntry(g,guest,true));assert(!cullEnemies(g).length);
 assert(answerPartyEntry(g,g.player,true));
 g.coopPartyWipe=true;defeatCullMembers(g,cullEnemies(g));
 assert(!state(g).culled&&g.world.bellwadeGate&&!cullEnemies(g).length);
 g.coopPartyWipe=false;
 proposeCull(g,guest);choose(g,'confirmCull');
 assert(!answerPartyEntry(g,g.player,true));assert(answerPartyEntry(g,guest,true));
 defeatCullMembers(g,cullEnemies(g));
 assert.equal(state(g).culled,true);assert.equal(state(g).bridgeHow,'cull');
 assert(!guest.story.flags.bellwade?.culled&&!guest.quests.completed[BELLWADE_QUEST]);
 console.log('PASS P2-initiated cull requires both votes, a simultaneous wipe cancels completion, and credit belongs to the host campaign only');
}
