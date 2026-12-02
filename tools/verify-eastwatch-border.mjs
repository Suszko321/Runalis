import assert from 'node:assert/strict';
import {EASTWATCH,EASTWATCH_GATE_Y,EASTWATCH_NOTICE,eastwatchTile,insideActOne} from '../src/eastwatchBorder.js';
import {TILE} from '../src/data.js';
import {CONTINENT_VERSION} from '../src/continentDefinition.js';
import {createWorld,isActorPositionPassable,moveActorWithCollision} from '../src/world.js';
import {addItem,createPlayer,countItem} from '../src/player.js';
import {migrateSaveState} from '../src/gameSave.js';
import {enterDungeon} from '../src/dungeonSystem.js';
import {nearestNavStone} from '../src/navStoneNetwork.js';
import {setStoryFlag} from '../src/storyProgress.js';
import {travelAvailability,travelByStone,worldMemory} from '../src/worldExploration.js';

const {east,south,thickness,gateNorth,gateSouth}=EASTWATCH;
const player=createPlayer('Eastwatch verification'),world=createWorld({player});
const runtime=world.continentRuntime,game={player,world,log(){}};
const keep=world.navStones.find(stone=>stone.id==='nav-hearthmereFrontier-demonCultLair');
const castle=world.navStones.find(stone=>stone.id==='nav-hearthmereFrontier-castleVeyr');
const eastern=world.navStones.find(stone=>!insideActOne(stone.x,stone.y));
assert(keep&&castle&&eastern);
assert(insideActOne(castle.x,castle.y));
assert(isActorPositionPassable(world,castle.x,castle.y,12));
for(let y=0;y<south+thickness;y++)for(let x=east;x<east+thickness;x++){
 const opening=y>=gateNorth&&y<gateSouth;
 assert.equal(eastwatchTile(x,y),opening?'gate':'wall');
 assert.equal(world.tiles[y][x].passable,opening);
 assert(!isActorPositionPassable(world,(x+.5)*TILE,(y+.5)*TILE,12));
}
for(let x=0;x<east+thickness;x++)for(let y=south;y<south+thickness;y++){
 assert.equal(world.tiles[y][x].structureId,'eastwatch-border');
 assert(!isActorPositionPassable(world,(x+.5)*TILE,(y+.5)*TILE,12));
}

const start={x:(east-2)*TILE,y:EASTWATCH_GATE_Y*TILE};
const walkThrough=()=>{
 Object.assign(player,start);
 for(let i=0;i<32;i++)moveActorWithCollision(player,world,12,0,12);
 return player.x>(east+thickness)*TILE;
};
assert.equal(walkThrough(),false);
setStoryFlag(player,'story.act1Complete');
assert.equal(walkThrough(),false,'Campaign completion by itself cannot open the gate');
setStoryFlag(player,'story.act1Complete',false);
assert.notEqual(nearestNavStone(world,eastern,player),eastern);

Object.assign(player,keep);
const memory=worldMemory(player);
memory.stones[keep.id]={...keep};
memory.stones[eastern.id]={...eastern};
addItem(player,'fieldRations',1);
const rationCount=countItem(player,'fieldRations');
assert.equal(travelAvailability(game,eastern.id).reason,EASTWATCH_NOTICE);
assert.equal(travelByStone(game,eastern.id),false);
assert.equal(countItem(player,'fieldRations'),rationCount);
const easternDungeon=runtime.allObjects.find(o=>o.kind==='dungeonEntrance'&&!insideActOne(o.x,o.y));
assert(easternDungeon);
assert.equal(enterDungeon(game,easternDungeon),false);
assert.equal(game.world,world);

const save={geographyVersion:CONTINENT_VERSION,worldMode:'overworld',worldRegionId:'blackfenBasin',player:{...player,x:eastern.x,y:eastern.y}};
const relocated=migrateSaveState(save);
assert.deepEqual(relocated.player.currentPosition,{x:keep.x,y:keep.y});
assert.equal(relocated.worldRegionId,'hearthmereFrontier');
assert(relocated.player.worldMemory.stones[eastern.id],'The eastern attunement persists');
const displaced=migrateSaveState({...save,worldMode:'saintOrvane'});
assert.equal(displaced.worldMode,'overworld');
assert.deepEqual(displaced.player.currentPosition,{x:keep.x,y:keep.y});

setStoryFlag(player,'story.malakarDefeated');
runtime.update(game,0);
assert.equal(world.eastwatchOpen,true);
assert.equal(walkThrough(),true);
assert(isActorPositionPassable(world,player.x,player.y,12));
assert(!isActorPositionPassable(world,(east+1)*TILE,(gateNorth-1)*TILE,12));
assert(!isActorPositionPassable(world,(east-2)*TILE,(south+1)*TILE,12));
assert.equal(nearestNavStone(world,eastern,player),eastern);
const returned=migrateSaveState({...save,player:{...save.player,story:player.story}});
assert.equal(returned.player.x,eastern.x);
assert.equal(returned.player.y,eastern.y);
const veteran=migrateSaveState({...save,player:{...save.player,completedBossFirstKills:{malakar:true}}});
assert.equal(veteran.player.x,eastern.x,'A saved Malakar first kill also opens passage');
setStoryFlag(player,'story.malakarDefeated',false);
player.guildHunting={joined:true,passage:true};
runtime.update(game,0);
assert.equal(world.eastwatchOpen,true);
assert.equal(walkThrough(),true);
assert.equal(travelAvailability(game,eastern.id).reason===EASTWATCH_NOTICE,false);
const guildArrival=migrateSaveState({...save,worldMode:'saintOrvane',player:{...save.player,story:player.story,guildHunting:player.guildHunting}});
assert.equal(guildArrival.worldMode,'saintOrvane');
assert(!guildArrival.player.story.flags.malakarDefeated);
console.log('PASS Eastwatch blocks the sealed routes, preserves attunements, recovers old saves and opens through either progression path');
