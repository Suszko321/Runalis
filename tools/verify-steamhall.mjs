import assert from 'node:assert/strict';
import {createWorld,isPassable,isActorPositionPassable} from '../src/world.js';
import {createPlayer,chooseClass,addItem,countItem} from '../src/player.js';
import {createDialogueState,openDialogue,chooseDialogueOption,closeDialogue} from '../src/dialogueSystem.js';
import {setStoryFlag} from '../src/storyProgress.js';
import {answerPartyEntry,updatePartyEntry} from '../src/partyEntrySystem.js';
import {hireGuildAdventurer,setGuildCompanionDuty,updateLivingAdventurers,getHiredAdventurer} from '../src/livingAdventurers.js';
import {createCapitalHubWorld} from '../src/hubSystem.js';
import {createSaveState,applySaveToGame} from '../src/gameSave.js';
import {handleSteamhallInteraction,steamhallSharedChoices,applySteamhallDialogue,updateSteamhall} from '../src/steamhallSystem.js';
import {steamPoint} from '../src/steamhallSite.js';
import {STEAMHALL,HARBOUR,STEWARDSHIP} from '../src/steamhallData.js';

function make(name='Explorer'){
 const p=createPlayer(name);chooseClass(p,'oathkeeper');p.dialogueSettings={instantText:true,showPlayerResponses:false};return p;
}
function game(){
 const player=make(),world=createWorld();
 return {player,world,started:true,dialogue:createDialogueState(),camera:{x:0,y:0},canvas:{width:900,height:600},log:console.log,save:()=>true};
}
const object=(g,id)=>g.world.continentRuntime.findObject('steamhall-'+id)||g.world.objects.find(o=>o.id===id);
const facts=g=>g.player.story.flags.steamhall;
const place=(g,pos,p=g.player)=>{
 Object.assign(p,pos,{currentPosition:{...pos}});g.world.continentRuntime.activate([pos],g.player);updateSteamhall(g);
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
const gate=steamPoint(280,34);
assert(!isPassable(g.world,gate.x,gate.y));
unlock(g);
assert(isPassable(g.world,gate.x,gate.y));
assert.equal(g.world.continentRuntime.findObject('steamhall-hall').name,'Steamhall');
place(g,steamPoint(280,21));
assert(facts(g).greeted&&g.dialogue.active);
assert(g.player.quests.completed[STEAMHALL]);
closeDialogue(g.dialogue,{immediate:true});
choose(g,'sylvester','harbour');
use(g,'beacon');use(g,'service');assert(!facts(g).service);use(g,'valve');use(g,'service');use(g,'lens');use(g,'beacon');
assert(facts(g).repaired&&!facts(g).home);
assert.equal(g.player.quests.active[HARBOUR].currentStageId,'voyage');
choose(g,'chart','sail');
assert(facts(g).voyage&&g.player.quests.completed[HARBOUR]);
choose(g,'return','sail');
assert(g.player.x<300*32);
const saved=createSaveState(g);
const reload=game();
assert(applySaveToGame(reload,saved));
updateSteamhall(reload);
assert(facts(reload).repaired&&facts(reload).voyage&&facts(reload).greeted);
assert(!reload.dialogue.active);
const home=game();
unlock(home);place(home,steamPoint(280,21));closeDialogue(home.dialogue,{immediate:true});
choose(home,'sylvester','stewardship');use(home,'salvage');use(home,'hearth');
addItem(home.player,'ironScrap',2);choose(home,'sylvester','homeWorkshop');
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
assert(!reachable(terrain.world,[255,100],[280,30],bounds));
unlock(terrain);
assert(reachable(terrain.world,[255,100],[280,30],bounds));
const door=object(terrain,'hall-front-door');door.opened=true;
assert(!reachable(terrain.world,[280,20],[270,13],[268,287,11,22]));
setStoryFlag(terrain.player,'steamhall.service');
updateSteamhall(terrain);
assert(reachable(terrain.world,[280,20],[270,13],[268,287,11,22]));
for(const [x,y] of [[264,19],[272,14],[280,4],[299,7],[297,25]]){
 const oldPlayer=make('Older save');
 Object.assign(oldPlayer,steamPoint(x,y));
 const old=createSaveState({player:oldPlayer,world:terrain.world}),fresh=game();
 assert(applySaveToGame(fresh,old));
 updateSteamhall(fresh);
 assert(isActorPositionPassable(fresh.world,fresh.player.x,fresh.player.y,10),[x,y]);
 assert(!fresh.player.story.flags.steamhall?.greeted);
}
const candidates=[
 {id:'durableVendor',kind:'npc',name:'Test Vendor',skillMerchant:true},
 {id:'durableVillager',kind:'npc',name:'Test Villager'},
 {id:'durableGuard',kind:'npc',name:'Test Guard',workRole:'guard'},
 {id:'wardenMael',npcId:'wardenMael',kind:'npc',name:'Warden Mael'},
 {id:'maraVell',kind:'npc',name:'Mara Vell'},
 {id:'lightwardenCaelen',kind:'npc',name:'Cardinal Callworth'}
];
for(const npc of candidates)assert(steamhallSharedChoices(npc,home.player).some(o=>o.id==='recruit'),npc.name);
setStoryFlag(home.player,'steamhall.recognized');
home.player.yourOrder.steamhall.facilities.quarters=true;
for(const npc of candidates){
 applySteamhallDialogue('recruit',home.player,home.world,npc);
 applySteamhallDialogue('recruit',home.player,home.world,npc);
}
const records=home.player.yourOrder.steamhall.members;
assert.deepEqual(Object.keys(records),['steamhall-orrin','durableVendor','durableVillager','durableGuard']);
assert.equal(records.durableVendor.status,'affiliate');
assert.equal(records.durableGuard.status,'member');
assert.equal(home.world.objects.filter(o=>o.id==='steamhall-orrin').length,1);
const residentReload=game();
assert(applySaveToGame(residentReload,createSaveState(home)));
updateSteamhall(residentReload);
assert.deepEqual(Object.keys(residentReload.player.yourOrder.steamhall.members),Object.keys(records));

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
