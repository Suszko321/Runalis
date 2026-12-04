import assert from 'node:assert/strict';
import {createPlayer,chooseClass} from '../src/player.js';
import {createDungeonWorld,createOverworldReturnState,exitDungeon,transitionDungeonFloor} from '../src/dungeonSystem.js';
import {enterCoopDownedState,handleActorZeroHpForCoop,processReviveInput,recoverFallenCoopActors,updateCoopReviveTimers} from '../src/coopReviveSystem.js';
import {assignAbilityToSlot,unlockActiveAbility} from '../src/abilityLoadoutSystem.js';
import {getPartyCameraFocus,leaveCouchCoopPlayer} from '../src/couchCoop.js';
import {answerPartyEntry,handlePartyEntryInput,partyEntrySnapshot,updatePartyEntry} from '../src/partyEntrySystem.js';
import {createWorld} from '../src/world.js';
import {enterTower,exitTower} from '../src/towerSystem.js';
import {enterSideZone,exitSideZone} from '../src/sideZoneSystem.js';

let now=1000;
Object.defineProperty(performance,'now',{configurable:true,value:()=>now});
function setup(){
 const player=createPlayer('Host'), ally=createPlayer('Guest');
 for(const p of [player,ally]){chooseClass(p,'oathkeeper');Object.assign(p,{hp:100,maxHp:100,gold:100});}
 Object.assign(ally,{active:true,joined:true,slot:2,profileId:'guest'});
 player.coop={players:[ally],enabled:true};
 const world=createDungeonWorld({dungeonId:'coop-polish-test',floor:1,playerCount:2});
 const game={player,world,log(){},camera:{},canvas:{width:800,height:600}};
 return {game,player,ally,world,stairs:world.objects.find(o=>o.kind==='dungeonStairs'&&o.direction==='down')};
}

{
 const {game,world,stairs,player,ally}=setup();
 const guestView={hostGame:game,player:ally};
 const startDown=()=>transitionDungeonFloor(guestView,stairs);
 game.getAllControllerInputsForUi=()=>[{confirmPressed:true}];
 game.getActorForControllerInput=()=>ally;
 assert.equal(startDown(),false);
 assert.match(partyEntrySnapshot(game).title,/Floor 2/);
 assert.equal(partyEntrySnapshot(game).members[partyEntrySnapshot(game).initiator].name,'Guest');
 handlePartyEntryInput(game);
 assert.equal(game.partyEntryReady.answers.size,0,'Interaction must not vote');
 answerPartyEntry(game,player,true);
 assert.equal(game.world,world);
 answerPartyEntry(game,ally,false);
 assert.equal(game.world,world);
 startDown();now+=10001;updatePartyEntry(game);
 assert.equal(game.world,world);
 assert.equal(game.partyEntryReady,null);
 startDown();ally.controllerDisconnected=true;updatePartyEntry(game);
 assert.equal(game.world,world);
 assert.equal(game.partyEntryReady,null);
 ally.controllerDisconnected=false;
 assert(!transitionDungeonFloor(game,{...stairs,locked:true}));
 assert.equal(game.partyEntryReady,null);
 startDown();answerPartyEntry(game,player,true);assert(answerPartyEntry(game,ally,true));
 assert.equal(game.world.floor,2);
 const up=game.world.objects.find(object=>object.kind==='dungeonStairs'&&object.direction==='up');
 assert(!transitionDungeonFloor(game,up));
 answerPartyEntry(game,ally,true);
 assert.equal(game.world.floor,2);
 assert(answerPartyEntry(game,player,true));
 assert.equal(game.world.floor,1);
 console.log('PASS P2 starts down and P1 starts up. Initiator votes separately. Decline, timeout, disconnect and locks preserve the floor');
}

function setReturn(game) {
 const surface=createWorld();
 game.overworldState=createOverworldReturnState({...game,world:surface},surface.spawn);
 game.world.dungeonState.cleared=true;
 return {id:'test-return',name:'Surface',act2SurfaceExit:true,kind:'dungeonExit'};
}

for(const who of ['player','ally']){
 const ctx=setup(),{game,player,ally,world}=ctx,fallen=ctx[who],survivor=fallen===player?ally:player;
 const exit=setReturn(game);
 world.objects.push(exit);
 world.bossArena={phase:'active'};
 const encounterEnemy=world.enemies[0];encounterEnemy.hp=17;
 Object.assign(survivor,{hp:81,stamina:62,spirit:11});
 let wipes=0;
 game.handlePlayerDefeated=()=>wipes++;
 enterCoopDownedState(game,fallen,1);
 updateCoopReviveTimers(game,0,20.99);
 assert.equal(fallen.lifeState,'downed');
 updateCoopReviveTimers(game,0,22);
 assert.equal(fallen.lifeState,'dead');
 assert.equal(fallen.gold,88);
 assert.equal(wipes,0);
 if(fallen===player){
   Object.assign(survivor,{networkRemote:true,x:588,y:613});
   assert.deepEqual(getPartyCameraFocus(player),{x:588,y:613});
 }
 assert.equal(game.world,world);
 assert.equal(encounterEnemy.hp,17);
 assert.deepEqual([survivor.hp,survivor.stamina,survivor.spirit,survivor.gold],[81,62,11,100]);
 const view=survivor===player?game:{hostGame:game,player:ally};
 assert(!exitDungeon(view,exit));
 assert(!game.partyEntryReady);
 world.bossArena.phase='cleared';
 assert(!exitDungeon(view,exit));
 assert.equal(game.world,world);
 assert(answerPartyEntry(game,survivor,true));
 assert.equal(game.world.mode,'overworld');
 assert.equal(fallen.lifeState,'alive');
 assert.equal(fallen.gold,88);
 assert.deepEqual([survivor.hp,survivor.stamina,survivor.spirit,survivor.gold],[81,62,11,100]);
 console.log(`PASS ${fallen.name} bleedout keeps the survivor and encounter intact. Voluntary surface travel recovers the fallen after the seal lifts`);
}

{
 const {game,player,ally}=setup();
 const exit=setReturn(game);
 game.world.objects.push(exit);
 assert(!exitDungeon(game,exit));
 answerPartyEntry(game,ally,true);
 assert.equal(game.world.mode,'dungeon');
 assert(answerPartyEntry(game,player,true));
 assert.equal(game.world.mode,'overworld');
 console.log('PASS voluntary surface exit with two living players waits for both votes');
}

{
 const {game,player,ally}=setup();
 game.world=createWorld();
 const approach={...game.world.spawn,name:'Tower Approach'};
 const guestView={hostGame:game,player:ally};
 assert(!enterTower(game,1,approach));
 answerPartyEntry(game,ally,true);assert(answerPartyEntry(game,player,true));
 game.world.cleared=true;
 assert(!enterTower(guestView,2,approach));
 answerPartyEntry(game,player,true);assert.equal(game.world.floor,1);
 assert(answerPartyEntry(game,ally,true));assert.equal(game.world.floor,2);
 assert(!exitTower(guestView));answerPartyEntry(game,player,false);
 assert.equal(game.world.mode,'tower');
 assert(!exitTower(guestView));answerPartyEntry(game,ally,true);
 assert(answerPartyEntry(game,player,true));assert.equal(game.world.mode,'overworld');
 assert(!enterSideZone(game,{...approach,sideZoneType:'abandonedMine'}));
 answerPartyEntry(game,ally,true);assert(answerPartyEntry(game,player,true));
 assert(!exitSideZone(guestView));answerPartyEntry(game,ally,true);
 assert.equal(game.world.mode,'sideZone');
 assert(answerPartyEntry(game,player,true));assert.equal(game.world.mode,'overworld');
 console.log('PASS tower stairs, tower exit and side-zone exit use the same unanimous vote');
}

{
 const {game,player,ally}=setup();
 Object.assign(ally,{x:player.x,y:player.y});
 player.hp=0;handleActorZeroHpForCoop(game,player,1);
 assert(processReviveInput(game,ally,{confirmPressed:true},0,2));
 for(let i=0;i<3;i++){
   ally.reviveAction.cursor=ally.reviveAction.targetCenter;
   processReviveInput(game,ally,{confirmPressed:true},0,3+i);
 }
 assert.equal(player.hp,100);
 assert.equal(player.gold,100);
 let wipes=0;
 game.handlePlayerDefeated=options=>{assert(options.partyWipe);wipes++;};
 enterCoopDownedState(game,player,10);updateCoopReviveTimers(game,0,31);
 ally.hp=0;handleActorZeroHpForCoop(game,ally,32);
 updateCoopReviveTimers(game,0,35);
 assert.equal(wipes,1);
 assert.deepEqual([player.gold,ally.gold],[88,88]);
 recoverFallenCoopActors(game);
 assert(player.hp>0&&ally.hp>0);
 console.log('PASS timed teammate revive and one party wipe with one penalty per defeated character');
}

{
 const {game,player}=setup();
 let wipes=0;
 game.handlePlayerDefeated=()=>wipes++;
 enterCoopDownedState(game,player,1);updateCoopReviveTimers(game,0,22);
 player.coop.players=[];
 updateCoopReviveTimers(game,0,23);
 assert.equal(wipes,1);
 assert.equal(player.gold,88);
 console.log('PASS a fallen host can recover if the last survivor leaves the session');
}

{
 const {player}=setup();
 for(const id of ['oathkeeperOathStrike','oathkeeperDivineLeap'])unlockActiveAbility(player,id,{autoAssignEmpty:false});
 assignAbilityToSlot(player,0,'oathkeeperOathStrike');assignAbilityToSlot(player,1,'oathkeeperDivineLeap');
 assignAbilityToSlot(player,1,'oathkeeperOathStrike');
 assert.deepEqual(player.loadout.abilitySlots.slice(0,2),['oathkeeperDivineLeap','oathkeeperOathStrike']);
 console.log('PASS placing an assigned skill into an occupied slot swaps the two skills');
}

{
 const {game,player,ally}=setup();
 let refusedWrites=0;
 Object.defineProperty(globalThis,'window',{configurable:true,value:{
   localStorage:{getItem(){return null;},setItem(){refusedWrites++;throw Error('quota');}}
 }});
 ally.hp=64;ally.gold=182;
 assert.equal(leaveCouchCoopPlayer(game,ally),false);
 assert(refusedWrites>0);
 assert.equal(player.coop.players[0],ally);
 assert.deepEqual([ally.hp,ally.gold],[64,182]);
 console.log('PASS failed storage write retains the unsaved player and progress');
}
