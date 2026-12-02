import assert from 'node:assert/strict';
import {createWorld,isActorPositionPassable} from '../src/world.js';
import {createPlayer,addItem,countItem} from '../src/player.js';
import {travelAvailability,travelByStone} from '../src/worldExploration.js';
import {selectInteractionTarget,isTravelInteraction} from '../src/interactionTargets.js';

function fixture(){
 const world=createWorld(),player=createPlayer('Nav Stone traveller');
 const source=world.navStones.find(s=>s.id==='nav-hearthmereFrontier-outpost');
 const target=world.navStones.find(s=>s.id==='nav-hearthmereFrontier-demonCultLair');
 Object.assign(player,{x:source.x,y:source.y});
 player.worldMemory={stones:{[source.id]:{...source},[target.id]:{...target}},elapsed:10,lastDanger:10};
 addItem(player,'fieldRations',2);
 const party=[player,...Array.from({length:3},(_,i)=>Object.assign(createPlayer('P'+(i+2)),{x:source.x,y:source.y,active:true,joined:true}))];
 player.coop={players:party.slice(1)};
 const game={world,player,camera:{x:0,y:0},canvas:{width:960,height:540},input:{attackHeld:true},log(){},save(){}};
 return {game,source,target,party};
}
{
 const {game,source,target,party}=fixture();
 assert(isTravelInteraction(source));
 assert.equal(selectInteractionTarget({objects:[source]},game.player),source,'Nearby stone is the same selected target used by the prompt');
 assert.equal(selectInteractionTarget({objects:[source]},{x:source.x+500,y:source.y}),null);
 game.world.enemies.push({id:'at-source',x:source.x+10,y:source.y,hp:100,aggro:3},{id:'at-destination',x:target.x,y:target.y,hp:100,aggro:3});
 game.world.continentRuntime.previewAt=()=>{throw Error('Enemy preview must not gate Nav travel');};
 for(const p of party){p.combatState={attacking:true,heavyChargeActive:true,heavyChargeReady:true};p.hitFlash=1;}
 assert(travelAvailability(game,target.id).ok,'Enemies, active attacks, hit flash and recent danger do not block travel');
 const health=party.map(p=>p.hp);
 assert(travelByStone(game,target.id));assert.equal(countItem(game.player,'fieldRations'),1);
 for(const [i,p] of party.entries()){
  assert(Math.hypot(p.x-target.x,p.y-target.y)<50);assert(isActorPositionPassable(game.world,p.x,p.y,12));
  assert.equal(p.hp,health[i]);assert(!p.combatState.attacking&&!p.combatState.heavyChargeActive,'Travel cancels committed attack input');
 }
 assert(!game.input.attackHeld);assert.equal(game.player.worldMemory.elapsed,130);
 console.log('PASS real four-player travel with enemies at both ends and recent/active combat; one ration, valid landings, preserved HP and cancelled attacks');
}
for(const reason of ['unknown','no-rations','dead','downed','separated','obstructed','guest']){
 const {game,target,party}=fixture();
 if(reason==='unknown')delete game.player.worldMemory.stones[target.id];
 if(reason==='no-rations')game.player.inventory=game.player.inventory.filter(e=>e.id!=='fieldRations');
 if(reason==='dead')party[2].hp=0;
 if(reason==='downed')party[2].lifeState='downed';
 if(reason==='separated')party[2].x+=1000;
 if(reason==='obstructed')game.world.tiles[Math.floor(target.y/32)][Math.floor(target.x/32)]={biome:'wall',passable:false};
 if(reason==='guest')game.onlineSession={role:'guest'};
 const rations=countItem(game.player,'fieldRations'),position={x:game.player.x,y:game.player.y};
 assert(!travelAvailability(game,target.id).ok,reason);assert(!travelByStone(game,target.id),reason);
 assert.equal(countItem(game.player,'fieldRations'),rations);assert.deepEqual({x:game.player.x,y:game.player.y},position);
}
console.log('PASS discoveries, rations, living/gathered party, landing collision and host authority still gate travel without spending on failure');
