import assert from 'node:assert/strict';
import {createTradeSystem} from '../src/tradeSystem.js';
import {interact,nearestObject} from '../src/gameInteraction.js';
import {createWorld,isPassable,isActorPositionPassable,moveActorWithCollision} from '../src/world.js';
import {createPlayer,chooseClass,addItem,countItem} from '../src/player.js';
import {createDialogueState,openDialogue,chooseDialogueOption,closeDialogue} from '../src/dialogueSystem.js';
import {setStoryFlag} from '../src/storyProgress.js';
import {answerPartyEntry,updatePartyEntry} from '../src/partyEntrySystem.js';
import {hireGuildAdventurer,setGuildCompanionDuty,updateLivingAdventurers,getHiredAdventurer} from '../src/livingAdventurers.js';
import {createCapitalHubWorld} from '../src/hubSystem.js';
import {createSaveState,applySaveToGame,writeProfiles,readProfiles} from '../src/gameSave.js';
import {handleSteamhallInteraction,steamhallSharedChoices,applySteamhallDialogue,updateSteamhall} from '../src/steamhallSystem.js';
import {steamPoint,estatePoint,createSteamhallWorld} from '../src/steamhallSite.js';
import {STEAMHALL,HARBOUR,STEWARDSHIP} from '../src/steamhallData.js';

function make(name='Explorer'){
 const p=createPlayer(name);chooseClass(p,'oathkeeper');p.dialogueSettings={instantText:true,showPlayerResponses:false};return p;
}
function game(){
 const player=make(),world=createWorld();
 return {player,world,started:true,dialogue:createDialogueState(),camera:{x:0,y:0},canvas:{width:900,height:600},log:console.log,save:()=>true};
}
const object=(g,id)=>g.world.continentRuntime?.findObject('steamhall-'+id)||g.world.objects.find(o=>o.id==='steamhall-'+id||o.id===id);
const facts=g=>g.player.story.flags.steamhall;
const place=(g,pos,p=g.player)=>{
 Object.assign(p,pos,{currentPosition:{...pos}});g.world.continentRuntime?.activate([pos],g.player);updateSteamhall(g);
};
const unlock=g=>{setStoryFlag(g.player,'bellwade.bridgeOpen');updateSteamhall(g);};
function choose(g,id,option,p=g.player){
 const o=object(g,id);assert(o,id);
 place(g,{x:o.x,y:o.y+12},p);
 if(!g.dialogue.active)assert(openDialogue(g.dialogue,o,p,g.world));
 const i=g.dialogue.options.findIndex(o=>o.id===option);
 assert(i>=0,JSON.stringify({id,option,options:g.dialogue.options,facts:facts(g)}));
 assert(chooseDialogueOption(g.dialogue,p,g.world,i));
 closeDialogue(g.dialogue,{immediate:true});
 updateSteamhall(g);
}
function use(g,id){const o=object(g,id);assert(o,id);place(g,{x:o.x,y:o.y});assert(handleSteamhallInteraction(g,o));updateSteamhall(g);}
const g=game();
const gate=steamPoint(280,8);
unlock(g);
assert(!isPassable(g.world,gate.x,gate.y));
assert(!object(g,'hall'));
use(g,'entrance');assert.equal(g.world.mode,'overworld');
g.player.gold=0;
choose(g,'toll','declineToll');assert(!facts(g)?.tollPaid);
choose(g,'toll','payToll');assert(!facts(g)?.tollPaid);
g.player.gold=1;g.save=()=>false;
choose(g,'toll','payToll');assert(!facts(g)?.tollPaid&&g.player.gold===1);
g.save=()=>true;
choose(g,'toll','payToll');assert(facts(g).tollPaid&&g.player.gold===0);
assert(isPassable(g.world,gate.x,gate.y));
const unlocked=createSaveState(g);
assert(applySaveToGame(g,unlocked));
assert(facts(g).tollPaid&&g.player.gold===0&&object(g,'toll').depleted);
use(g,'entrance');
assert.equal(g.world.mode,'steamhall');
assert(facts(g).greeted&&g.dialogue.active);
assert(g.player.quests.completed[STEAMHALL]);
closeDialogue(g.dialogue,{immediate:true});
use(g,'exit');assert.equal(g.world.mode,'overworld');
use(g,'entrance');assert.equal(g.world.mode,'steamhall');
choose(g,'sylvester','harbour');
use(g,'beacon');
const betweenSteps=game();
assert(applySaveToGame(betweenSteps,createSaveState(g)));
assert.equal(betweenSteps.player.quests.active[HARBOUR].currentStageId,'pressure');
assert(!facts(betweenSteps).pressure);
use(g,'service');assert(!facts(g).service);use(g,'valve');use(g,'service');use(g,'lens');use(g,'beacon');
assert(facts(g).repaired&&!facts(g).home);
const wider=steamPoint(54,32);
assert(!isPassable(g.world,wider.x,wider.y));
addItem(g.player,'ironScrap',3);
g.save=()=>false;
choose(g,'fitting','upgradeGangway');
assert(!facts(g).reinforced&&countItem(g.player,'ironScrap')===3);
g.save=()=>true;
choose(g,'fitting','upgradeGangway');
applySteamhallDialogue('upgradeGangway',g.player,g.world,object(g,'fitting'));
updateSteamhall(g);
assert(facts(g).reinforced&&isPassable(g.world,wider.x,wider.y)&&countItem(g.player,'ironScrap')===0);
assert.equal(g.player.quests.active[HARBOUR].currentStageId,'voyage');
choose(g,'chart','sail');
assert(facts(g).voyage&&g.player.quests.completed[HARBOUR]);
updateSteamhall(g);
assert.equal(g.world.steamhallView.atLanding,true);
choose(g,'return','sail');
updateSteamhall(g);
assert.equal(g.world.steamhallView.atLanding,false);
assert(g.player.x<300*32);
// A voyage alone must support the entire river line without founding an Order.
assert(g.player.quests.active.steamhallSoundings);
addItem(g.player,'echorynSoftwood',3);addItem(g.player,'ironScrap',4);
const tryDecision=(id,action)=>{
 const source=object(g,id);place(g,{x:source.x,y:source.y+10});
 applySteamhallDialogue(action,g.player,g.world,source);updateSteamhall(g);
};
tryDecision('chart','sail:fen');assert.equal(g.world.mode,'steamhall');
tryDecision('fitting','fit:keel');assert(!facts(g).keel);
choose(g,'chart','sail');choose(g,'dockhand','lead');use(g,'parcel');choose(g,'return','sail');
const xp={...g.player.skillState.skills.seamanship};
g.save=()=>false;
choose(g,'fitting','fit:keel');
assert.deepEqual(g.player.skillState.skills.seamanship,xp);
assert(!facts(g).keel&&countItem(g.player,'echorynSoftwood')===3);
g.save=()=>true;
choose(g,'fitting','fit:keel');
assert(facts(g).keel&&countItem(g.player,'echorynSoftwood')===0);
tryDecision('fitting','fit:condenser');assert(!facts(g).condenser);
choose(g,'chart','sail:reed');
assert.equal(facts(g).berth,'reed');
assert(isActorPositionPassable(g.world,g.player.x,g.player.y,10));
use(g,'survey');
const surveyXp={...g.player.skillState.skills.seamanship};
use(g,'survey');assert.deepEqual(g.player.skillState.skills.seamanship,surveyXp);
assert(applySaveToGame(g,createSaveState(g)));updateSteamhall(g);
assert.equal(facts(g).berth,'reed');
choose(g,'reed-chart','sail');choose(g,'fitting','fit:condenser');
choose(g,'chart','sail:fen');
assert(isActorPositionPassable(g.world,g.player.x,g.player.y,10));
use(g,'manifest');
choose(g,'fen-chart','sail:reed');assert.equal(facts(g).berth,'reed');
choose(g,'reed-chart','sail:landing');assert.equal(facts(g).berth,'landing');
choose(g,'return','sail');choose(g,'sylvester','delivered');
assert(g.player.quests.completed.steamhallSoundings&&!facts(g).home);
assert(g.player.skillState.skills.seamanship.level>=2);
console.log('Independent SteamHull river line, failed fitting rollback, landing reload and inter-port travel passed.');
choose(g,'chart','load');assert.equal(facts(g).freight,'landing');
choose(g,'chart','sail:reed');assert(!facts(g).receipt);
choose(g,'reed-chart','sail:landing');assert.equal(facts(g).receipt,2);
choose(g,'return','sail');
const cargoBefore=countItem(g.player,'emberleaf');
g.save=()=>false;
choose(g,'chart','unload');
assert.equal(countItem(g.player,'emberleaf'),cargoBefore);assert.equal(facts(g).receipt,2);
g.save=()=>true;
choose(g,'chart','unload');tryDecision('chart','unload');
assert.equal(countItem(g.player,'emberleaf'),cargoBefore+2);assert.equal(facts(g).runs,1);
const saved=createSaveState(g);
const reload=game();
assert(applySaveToGame(reload,saved));
updateSteamhall(reload);
assert(facts(reload).repaired&&facts(reload).voyage&&facts(reload).greeted);
assert(!reload.dialogue.active);
const home=game();
unlock(home);setStoryFlag(home.player,'steamhall.tollPaid');use(home,'entrance');closeDialogue(home.dialogue,{immediate:true});
choose(home,'sylvester','stewardship');use(home,'salvage');use(home,'hearth');
addItem(home.player,'ironScrap',2);
home.save=()=>false;
choose(home,'sylvester','homeWorkshop');
assert(!home.player.yourOrder.steamhall.facilities.workshop&&countItem(home.player,'ironScrap')===2);
home.save=()=>true;
choose(home,'sylvester','homeWorkshop');
assert(home.player.yourOrder.steamhall.facilities.workshop&&countItem(home.player,'ironScrap')===0);
choose(home,'orrin','recruit');choose(home,'sylvester','purpose:0');choose(home,'sylvester','found');
assert(facts(home).home&&facts(home).founded&&!facts(home).repaired);
assert(home.player.quests.completed[STEWARDSHIP]);
assert.equal(home.player.yourOrder.steamhall.members['steamhall-orrin'].id,'steamhall-orrin');
const partner=make('Crew');
partner.slot=2;partner.active=true;partner.questOwner=g.player;g.player.coop={players:[partner]};
const chart=object(g,'chart');
place(g,{x:chart.x+15,y:chart.y+10},partner);
choose(g,'chart','sail');
assert(g.partyEntryReady);
answerPartyEntry(g,partner,false);
assert(!g.partyEntryReady&&partner.x<300*32);
choose(g,'chart','sail');
assert(!answerPartyEntry(g,g.player,true));
assert(g.partyEntryReady);
assert(answerPartyEntry(g,partner,true));
assert(!g.partyEntryReady&&partner.x>307*32&&g.player.x>307*32);
console.log('Steamhall campaign gate, greeting, harbour round trip, reload, independent founding, and unanimous couch travel passed.');

function reachable(w,start,end,area){
 const queue=[start],seen=new Set([start.join()]);
 for(let i=0;i<queue.length;i++){
  const [x,y]=queue[i];
  if(x===end[0]&&y===end[1])return true;
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
   const next=[x+dx,y+dy],key=next.join(),point=steamPoint(...next);
   if(next[0]<area[0]||next[0]>area[1]||next[1]<area[2]||next[1]>area[3]||seen.has(key))continue;
   seen.add(key);
   if(isActorPositionPassable(w,point.x,point.y,10))queue.push(next);
  }
 }
 return false;
}
const terrain=game(),bounds=[230,329,0,120];
assert(reachable(terrain.world,[255,100],[280,36],bounds));
assert(reachable(terrain.world,[280,36],[281,11],bounds));
assert(!object(terrain,'hall')&&!object(terrain,'ship'));
const estate=createSteamhallWorld();
const local=[0,82,0,60];
assert(reachable(estate,[37,46],[35,32],local));
assert(reachable(estate,[37,46],[52,30],local));
assert(reachable(estate,[37,46],[14,40],local));
assert(reachable(estate,[37,46],[16,12],local));
const door=estate.objects.find(o=>o.id==='steamhall-hall-front-door');door.opened=true;
assert(!reachable(estate,[36,29],[26,22],[24,43,20,31]));
estate.steamhallView={service:true};
assert(reachable(estate,[36,29],[26,22],[24,43,20,31]));
for(const [x,y] of [[264,19],[272,14],[297,25]]){
 const oldPlayer=make('Older save');
 setStoryFlag(oldPlayer,'bellwade.bridgeOpen');setStoryFlag(oldPlayer,'steamhall.greeted');setStoryFlag(oldPlayer,'steamhall.repaired');
 Object.assign(oldPlayer,steamPoint(x,y));
 const old=createSaveState({player:oldPlayer,world:terrain.world}),fresh=game();
 delete old.player.steamhallZoneLayout;
 assert(applySaveToGame(fresh,old));
 assert.equal(fresh.world.mode,'steamhall');
 assert(isActorPositionPassable(fresh.world,fresh.player.x,fresh.player.y,10),[x,y]);
 assert(facts(fresh).tollPaid&&facts(fresh).repaired&&facts(fresh).greeted);
 assert.equal(fresh.world.objects.filter(o=>o.name==='Sylvester').length,1);
}
const candidates=[
 {id:'durableVendor',kind:'npc',name:'Test Vendor',skillMerchant:true},
 {id:'durableVillager',kind:'npc',name:'Test Villager'},
 {id:'durableGuard',kind:'npc',name:'Test Guard',workRole:'guard'}
];
for(const npc of candidates)assert.equal(steamhallSharedChoices(npc,home.player).length,0,npc.name);
const nella={id:'bellwade-nella',kind:'npc',name:'Nella'};
assert(steamhallSharedChoices(nella,home.player).some(o=>o.id==='recruit'));
const visitorAsRecruiter=make('Potential founder');
visitorAsRecruiter.questOwner=home.player;
const ida=object(home,'ida');
assert.match(steamhallSharedChoices(ida,visitorAsRecruiter).find(o=>o.id==='recruit').response,/founder/);
applySteamhallDialogue('recruit',visitorAsRecruiter,home.world,ida);
assert(!home.player.yourOrder.steamhall.members['steamhall-ida']);
choose(home,'ida','recruit');choose(home,'kit','recruit');
applySteamhallDialogue('recruit',home.player,home.world,nella);
applySteamhallDialogue('recruit',home.player,home.world,nella);
const records=home.player.yourOrder.steamhall.members;
assert.deepEqual(Object.keys(records),['steamhall-orrin','steamhall-ida','bellwade-nella']);
assert.equal(records['bellwade-nella'].status,'affiliate');
assert.equal(home.world.objects.filter(o=>o.id==='steamhall-orrin').length,1);

const hallDoor=object(home,'hall-front-door'),wall=hallDoor.front;
for(const side of [-1,1])for(const dx of [-8,0,8]){
 const actor={x:hallDoor.x+dx,y:wall+side*45};
 hallDoor.opened=false;
 moveActorWithCollision(actor,home.world,0,-side*110,12);
 assert(side===1?actor.y>wall-32:actor.y<wall);
 hallDoor.opened=true;
 moveActorWithCollision(actor,home.world,0,-side*100,12);
 assert(side===1?actor.y<wall-32:actor.y>wall);
}
const chest=object(home,'chest'),visitor=make('Visitor');
Object.assign(home.player,{x:chest.x,y:chest.y+18});
Object.assign(visitor,{x:chest.x+29,y:chest.y+18,active:true,slot:2,questOwner:home.player});
const visitorGame={...home};
visitorGame.player.coop={players:[visitor]};
let chestOpens=0;
visitorGame.trading=createTradeSystem(visitorGame);
visitorGame.banking={open(){chestOpens++;return true;}};
for(let i=0;i<60;i++)visitorGame.trading.update(.1);
assert(visitorGame.trading.snapshot(home.player).nearby.length);
assert.equal(nearestObject(visitorGame).id,chest.id);
interact(visitorGame);
assert.equal(chestOpens,1);
assert(!visitorGame.trading.isBusy(home.player));
delete home.player.coop;
const residentReload=game();
assert(applySaveToGame(residentReload,createSaveState(home)));
updateSteamhall(residentReload);
assert.deepEqual(Object.keys(residentReload.player.yourOrder.steamhall.members),Object.keys(records));

choose(g,'return','sail');
answerPartyEntry(g,g.player,true);answerPartyEntry(g,partner,true);
assert.equal(g.world.mode,'steamhall');
for(const cancel of ['disconnect','timeout']){
 place(g,{x:chart.x+10,y:chart.y+12},g.player);
 choose(g,'chart','sail',partner);
 assert(g.partyEntryReady&&g.partyEntryReady.initiator===partner);
 assert(!answerPartyEntry(g,g.player,true));
 if(cancel==='disconnect')partner.networkDisconnected=true;
 else g.partyEntryReady.deadline=performance.now()-1;
 updatePartyEntry(g);
 assert(!g.partyEntryReady&&g.player.x<300*32&&partner.x<300*32);
 partner.networkDisconnected=false;
}
console.log('Route geometry, legacy collision repair, recruitment identity, protected refusals and vote timeout/disconnect passed.');

const orrin=object(home,'orrin'),oldPost={x:orrin.x,y:orrin.y};
home.player.yourOrder.steamhall.members['steamhall-orrin'].assignment='workshop';
updateSteamhall(home);
assert.equal(object(home,'orrin'),orrin);
assert.notDeepEqual({x:orrin.x,y:orrin.y},oldPost);
const postGame=game();
assert(applySaveToGame(postGame,createSaveState(home)));
updateSteamhall(postGame);
assert.deepEqual({x:object(postGame,'orrin').x,y:object(postGame,'orrin').y},{x:orrin.x,y:orrin.y});
const crewGame={...home,world:createCapitalHubWorld()};
const vendor=crewGame.world.objects.find(n=>n.guildContractVendor);
Object.assign(home.player,{x:vendor.x,y:vendor.y,gold:1000});
assert(hireGuildAdventurer(crewGame,vendor,home.player,()=>.25));
updateLivingAdventurers(crewGame,0);
const guildCrew=getHiredAdventurer(crewGame.world);
assert(steamhallSharedChoices(guildCrew,home.player).some(o=>o.id==='recruit'));
applySteamhallDialogue('recruit',home.player,crewGame.world,guildCrew);
assert.equal(home.player.yourOrder.steamhall.members[guildCrew.id].status,'affiliate');
assert(setGuildCompanionDuty(crewGame,guildCrew.id,false));
updateLivingAdventurers(crewGame,0);assert(!getHiredAdventurer(crewGame.world));
assert(setGuildCompanionDuty(crewGame,guildCrew.id,true));
updateLivingAdventurers(crewGame,0);
assert.equal(getHiredAdventurer(crewGame.world).id,guildCrew.id);
assert.deepEqual(getHiredAdventurer(crewGame.world).equipment,guildCrew.equipment);
assert.equal(crewGame.world.objects.filter(o=>o.id===guildCrew.id).length,1);
console.log('Authored resident relocation survives reload, and field duty reuses the existing Guild identity and equipment.');

const storage=new Map();
globalThis.localStorage={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,String(value)),
 removeItem:key=>storage.delete(key)};
const paidByCrew=game();
paidByCrew.profileId='captain';unlock(paidByCrew);paidByCrew.player.gold=7;
const payer=make('Toll payer');payer.gold=1;payer.profileId='payer';payer.slot=2;payer.active=true;
const soloWorld=createCapitalHubWorld();Object.assign(payer,soloWorld.spawn);
assert(writeProfiles({
 captain:{id:'captain',name:'Captain',state:createSaveState(paidByCrew)},
 payer:{id:'payer',name:'Toll payer',state:createSaveState({world:soloWorld,player:payer})}
}));
payer.questOwner=paidByCrew.player;paidByCrew.player.coop={players:[payer]};
choose(paidByCrew,'toll','payToll',payer);
const durable=readProfiles();
assert(facts(paidByCrew).tollPaid&&payer.gold===0&&paidByCrew.player.gold===7);
assert(durable.captain.state.player.story.flags.steamhall.tollPaid);
assert.equal(durable.payer.state.player.gold,0);
assert.equal(durable.payer.state.player.x,soloWorld.spawn.x);
assert(!durable.payer.state.player.story.flags.steamhall?.tollPaid);
delete globalThis.localStorage;
console.log('The couch payer and host campaign commit together while the payer retains their independent save location.');

const contact=game();
unlock(contact);
setStoryFlag(contact.player,'steamhall.home');
contact.player.yourOrder={steamhall:{founded:true,members:{},facilities:{barn:true},history:[]}};
const merchant={kind:'merchant',name:'River trader',npcId:'river-trader',dialogueId:'trade',factionId:'outpost'};
const invite=()=>applySteamhallDialogue('recruit',contact.player,contact.world,merchant);
const members=contact.player.yourOrder.steamhall.members;
contact.player.factionReputation={outpost:0};
invite();assert(!members[merchant.npcId]);
contact.player.factionReputation.outpost=2;invite();invite();
assert.equal(Object.keys(members).length,1);
assert.equal(members[merchant.npcId].remotePost,'barn');
assert.equal(members[merchant.npcId].status,'affiliate');
assert.equal(merchant.dialogueId,'trade');
console.log('Standing unlocks a persistent merchant affiliation while preserving their trade dialogue.');
