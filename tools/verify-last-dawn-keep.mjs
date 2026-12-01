import assert from 'node:assert/strict';
import {TILE} from '../src/data.js';
import {createWorld,isActorPositionPassable,moveActorWithCollision} from '../src/world.js';
import {createPlayer,chooseClass} from '../src/player.js';
import {createDialogueState,updatePoiDiscovery} from '../src/dialogueSystem.js';
import {enterDungeon,exitDungeon} from '../src/dungeonSystem.js';
import {createSaveState,applySaveToGame} from '../src/gameSave.js';
import {selectInteractionTarget} from '../src/interactionTargets.js';
import {KEEP_ENTRANCE_ID,KEEP_BLOCKERS,keepPoint,insideKeepBounds,insideKeepHall} from '../src/lastDawnKeepLayout.js';

const world=createWorld();
const player=createPlayer('Keep walk-through');
chooseClass(player,'oathkeeper');
Object.assign(player,keepPoint(0,-3));
world.continentRuntime.activate([player],player);
const game={world,player,dialogue:createDialogueState(),canvas:{width:1100,height:680},camera:{x:0,y:0},log(){},logLines:[]};
const descent=world.continentRuntime.findObject(KEEP_ENTRANCE_ID);
assert.equal(descent.dungeonId,'demonCultLair');
assert.equal(descent.structurePresentation,'surfaceRoom');
assert.equal(world.continentRuntime.allObjects.filter(o=>o.dungeonId==='demonCultLair'&&o.kind==='dungeonEntrance').length,1);
assert(!world.continentRuntime.allObjects.some(o=>o.majorPoiId==='redSealKeep'&&o.pieceType==='keep'));

for(const [x,y,w,h] of KEEP_BLOCKERS)for(let row=y;row<y+h;row++)for(let col=x;col<x+w;col++){
  const p=keepPoint(col,row);
  assert(!isActorPositionPassable(world,p.x,p.y,12),`solid Keep masonry at ${col},${row}`);
}
for(const x of [-2,-1,0,1,2]){
  const actor=keepPoint(x,-2);
  moveActorWithCollision(actor,world,0,6*TILE,12);
  assert(Math.abs(actor.y-keepPoint(x,4).y)<1,'outer gate passage admits a full footprint across its width');
}
for(const side of [-1,1]){
  const walker=keepPoint(0,11);
  moveActorWithCollision(walker,world,side*3*TILE,0,12);
  moveActorWithCollision(walker,world,0,TILE,12);
  moveActorWithCollision(walker,world,side*3*TILE,0,12);
  assert.deepEqual({x:Math.round(walker.x),y:Math.round(walker.y)},keepPoint(side*6,12),'both side wings are walkable');
  assert(insideKeepHall(walker.x,walker.y));
  const courtyard=keepPoint(side*6,9);
  assert(!insideKeepHall(courtyard.x,courtyard.y),'courtyard outside a wing keeps its closed roof');
}

// The perimeter gate and the hall doorway are walk-through thresholds.
moveActorWithCollision(player,world,0,4*TILE,12);
assert(Math.abs(player.y-keepPoint(0,1).y)<1);
assert(updatePoiDiscovery(player,world).includes('demonCultLair'));
assert.notEqual(selectInteractionTarget(world,player)?.id,descent.id);
assert.equal(enterDungeon(game,descent),false);
assert.equal(game.world.mode,'overworld');
moveActorWithCollision(player,world,0,7*TILE,12);
assert(Math.abs(player.y-keepPoint(0,8).y)<1,'walk into the hall without changing world');
assert.notEqual(selectInteractionTarget(world,player)?.id,descent.id);
assert.equal(enterDungeon(game,descent),false,'dungeon entry still requires the stair landing');
assert.notEqual(selectInteractionTarget(world,keepPoint(0,17),110)?.id,descent.id,'the rear wall blocks the stair prompt');
moveActorWithCollision(player,world,0,5*TILE,12);
assert.equal(selectInteractionTarget(world,player)?.id,descent.id);
assert(enterDungeon(game,descent));
assert.equal(game.world.mode,'dungeon');
assert.equal(game.world.floor,1);
assert.equal(game.world.totalFloors,4);
assert.equal(game.world.entranceId,KEEP_ENTRANCE_ID);
assert.deepEqual(game.overworldState.returnPoint,descent.surfaceReturn);

// An active expedition saved before the exterior change still resolves its
// stable entrance when it returns to the surface.
const saved=JSON.parse(JSON.stringify(createSaveState(game)));
saved.overworldState.returnPoint=keepPoint(0,1.35);
assert(applySaveToGame(game,saved));
assert.equal(game.world.entranceId,KEEP_ENTRANCE_ID);
assert(exitDungeon(game,{force:true}));
assert(insideKeepBounds(game.player.x,game.player.y,descent.surfaceRoom));
assert.equal(game.player.x,descent.surfaceReturn.x);
assert.equal(game.player.y,descent.surfaceReturn.y);
assert.equal(game.player.dirY,-1);
moveActorWithCollision(game.player,game.world,0,-17*TILE,12);
assert(game.player.y<keepPoint(0,0).y,'the route from the stairs to the road stays open');

const blockedSave=JSON.parse(JSON.stringify(createSaveState(game)));
const oldPosition=keepPoint(-8,11);
Object.assign(blockedSave.player,oldPosition);
assert(applySaveToGame(game,blockedSave));
assert(isActorPositionPassable(game.world,game.player.x,game.player.y,12));
assert(Math.hypot(game.player.x-oldPosition.x,game.player.y-oldPosition.y)<3*TILE);
console.log('PASS Keep wall footprints, both walk-through gates, interior-only stair interaction, four-floor descent and saved return inside the hall.');
