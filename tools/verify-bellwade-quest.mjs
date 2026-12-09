import assert from 'node:assert/strict';
import {createPlayer,chooseClass} from '../src/player.js';
import {createWorld,isActorPositionPassable,moveActorWithCollision,hasLineOfSight} from '../src/world.js';
import {createDialogueState,openDialogue,chooseDialogueOption,closeDialogue} from '../src/dialogueSystem.js';
import {updateEnemies} from '../src/combat.js';
import {enterDungeon,exitDungeon,returnDungeonToNavStone} from '../src/dungeonSystem.js';
import {createSaveState,applySaveToGame} from '../src/gameSave.js';
import {answerPartyEntry} from '../src/partyEntrySystem.js';
import {hasPendingBossReward,claimBossFirstClear} from '../src/bossRewardSystem.js';
import {handleBellwadeInteraction,updateBellwade} from '../src/bellwadeQuest.js';
import {bellwadePoint as pt,bellwadeState,BELLWADE_QUEST,DROWNED_BLOOM,DAWNS_TITHE} from '../src/bellwadeQuestData.js';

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
 if(g.dialogue.phase==='CLOSING')closeDialogue(g.dialogue,{immediate:true});
 updateBellwade(g);
}
const leave=g=>closeDialogue(g.dialogue,{immediate:true});
function inspect(g,id,actor=g.player){
 const o=object(g,id);assert(o,id);actorNear(actor,o,0,0);
 assert(handleBellwadeInteraction({...g,player:actor},o));
 updateBellwade(g);
}
function enter(g,commit=false){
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
   if(xx<218||xx>267||yy<85||yy>123||visited.has(key))continue;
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
function verifyWater(g){
 talk(g,'bellwade-nella');choose(g,'verify');
 updateBellwade(g,2.7);
}

{
 const g=session('gravecaller'),w=g.world;
 assert(g.player.quests.active[BELLWADE_QUEST]);
 for(const [start,delta]of [[pt(240,100),600],[pt(262,100),-600]]){
  const a={...start,r:12};moveActorWithCollision(a,w,delta,0,12);
  assert(delta>0?a.x<246*32:a.x>252*32);
 }
 assert(!hasLineOfSight(w,...Object.values(pt(245,100)),...Object.values(pt(253,100))));
 assert(!isActorPositionPassable(w,...Object.values(pt(247,95)),12));
 assert(!crossesLocalRiver(w),'closed crossing has no local water or bank bypass');
 Object.assign(g.player,pt(259,100));reload(g);assert(g.world.bellwadeGate);
 assert(g.player.x>=258*32&&!state(g).bridgeOpen,'previous east-side save remains on its own bank');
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
 enter(g);inspect(g,'bellwade-ritual-notes');
 exit(g);talk(g,'bellwade-resident-lysa');choose(g,'presentProof');choose(g,'moveLysa');
 enter(g);talk(g,'bellwade-lysa-collector');choose(g,'presentProof');choose(g,'fightLysa');
 inspect(g,'bellwade-vessel-0');assert(object(g,'bellwade-vessel-0').activated);
 assert(returnDungeonToNavStone(g));enter(g);
 assert(!object(g,'bellwade-vessel-0').activated);
 talk(g,'bellwade-lysa-collector');choose(g,'presentProof');choose(g,'fightLysa');defeat(g,DAWNS_TITHE);
 exit(g);talk(g,'bellwade-resident-maera');choose(g,'reportLysa');
 assert(state(g).report);assert.equal(state(g).bridgeHow,'killed');reload(g);assert(state(g).lysaDefeated);
 console.log('PASS closed gate, non-eligible clear and retry, killed bridge resolution, out-of-order evidence, collector fight and return to Maera');
}

for(const [classId,morph]of [['oathkeeper','sinful'],['thornbinder','fae']]){
 const g=session(classId,morph);
 enter(g);
 talk(g,'bellwade-tavin-sluice');choose(g,'hearTavin');
 assert(!g.dialogue.options.some(o=>o.id==='offerCare'));
 assert(!g.world.enemies.some(e=>e.bellwadeBoss));leave(g);exit(g);
 talk(g,'bellwade-resident-maera');choose(g,'wardPlan');
 enter(g);talk(g,'bellwade-tavin-sluice');choose(g,'hearTavin');choose(g,'offerCare');choose(g,'confirmMercy');
 assert.equal(state(g).tavin,'spared');assert(!hasPendingBossReward(g.player,DROWNED_BLOOM));
 exit(g);verifyWater(g);assert(!state(g).bridgeOpen);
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

{
 const g=session('waverider');
 inspect(g,'bellwade-wash-pay');talk(g,'bellwade-resident-bram');choose(g,'reportSella');
 assert(object(g,'bellwade-shop-drain').bellwadeCapped);assert(!state(g).dischargeStopped);
 talk(g,'bellwade-outfall-watch');choose(g,'readCurrent');assert(state(g).currentRead&&state(g).hatchLead&&!state(g).collector);
 talk(g,'bellwade-outfall-watch');choose(g,'waitEvening');updateBellwade(g,2.7);assert(state(g).witnessed);
 talk(g,'bellwade-resident-bram');choose(g,'askForce');assert(!state(g).bridgeOpen);leave(g);
 talk(g,'bellwade-resident-bram');choose(g,'askForce');choose(g,'forcePassage');updateBellwade(g,2.7);
 assert.equal(state(g).bridgeHow,'force');assert(!state(g).dischargeStopped);
 reload(g);assert(!g.world.bellwadeGate);enter(g);
 assert(!talk(g,'bellwade-tavin-sluice').includes('hearTavin'));leave(g);
 fight(g);defeat(g,DROWNED_BLOOM);exit(g);verifyWater(g);
 assert(state(g).dischargeStopped);assert.equal(state(g).bridgeHow,'force');
 console.log('PASS Waverider investigation, Sella closure versus actual pulse, deliberate force passage, and later cleanup');
}

{
 const g=session('gravecaller'),earner=player('thornbinder','petalknight');
 Object.assign(earner,{questOwner:g.player,slot:2,playerNumber:2,active:true,joined:true});
 g.player.coop={players:[earner]};earner.dialogueSettings={showPlayerResponses:false};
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
