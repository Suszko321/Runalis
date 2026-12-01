import assert from 'node:assert/strict';
import {TILE} from '../src/data.js';
import {createWorld,isActorPositionPassable,moveActorWithCollision} from '../src/world.js';
import {createPlayer,chooseClass} from '../src/player.js';
import {enterDungeon,exitDungeon} from '../src/dungeonSystem.js';
import {createSaveState,applySaveToGame} from '../src/gameSave.js';
import {createDialogueState,updatePoiDiscovery} from '../src/dialogueSystem.js';
import {selectInteractionTarget} from '../src/interactionTargets.js';
import {restoreContinentalState} from '../src/continentPersistence.js';
import {
  VEYREIGN_ENTRANCE_ID,VEYREIGN_BLOCKERS,VEYREIGN_STAIRS,
  veyreignPoint,veyreignRect,veyreignSurfaceCell
} from '../src/veyreignSurfaceLayout.js';

const player=createPlayer('Castle Veyreign surface review');
chooseClass(player,'oathkeeper');
const world=createWorld({player});
const game={world,player,dialogue:createDialogueState(),canvas:{width:1120,height:720},camera:{x:0,y:0},log(){},logLines:[]};
const runtime=world.continentRuntime,entrance=runtime.findObject(VEYREIGN_ENTRANCE_ID);
const open=(x,y)=>{const p=veyreignPoint(x,y);return isActorPositionPassable(world,p.x,p.y,12);};
const walk=(actor,dx,dy)=>moveActorWithCollision(actor,world,dx*TILE,dy*TILE,12);
assert.equal(entrance.dungeonId,'castleVeyr');
assert.equal(entrance.structurePresentation,'surfaceRoom');
assert.equal(runtime.allObjects.filter(o=>o.kind==='dungeonEntrance'&&o.dungeonId==='castleVeyr').length,1);
assert(!runtime.allObjects.some(o=>o.majorPoiId==='castleVeyr'&&o.kind==='majorPoiPiece'),'Old castle sticker retired');

for(const [left,top,width,height] of VEYREIGN_BLOCKERS){
 for(let x=left;x<left+width;x++)for(let y=top;y<top+height;y++)assert(!open(x,y),`solid masonry at ${x},${y}`);
}
for(let y=-41;y<5;y++)for(let x=-26;x<28;x++){
 if(veyreignSurfaceCell(x,y)==='cliff')assert(!open(x,y),`solid cliff at ${x},${y}`);
}
const [stairLeft,,stairWidth]=VEYREIGN_STAIRS;
for(let x=stairLeft;x<stairLeft+stairWidth;x++){
 const actor=veyreignPoint(x,6);
 walk(actor,0,-20);
 assert(Math.abs(actor.y-veyreignPoint(x,-14).y)<1,`stair edge and gate aligned at ${x}`);
}
for(const x of [stairLeft-1,stairLeft+stairWidth,-12,14]){
 const actor=veyreignPoint(x,5);
 walk(actor,0,-10);
 assert(actor.y>veyreignPoint(x,0).y,`cliff blocks stair bypass at ${x}`);
}
for(const actor of runtime.allEnemies.filter(e=>e.majorPoiId==='castleVeyr')){
 assert(isActorPositionPassable(world,actor.x,actor.y,actor.radius||12),`clear guard footprint for ${actor.id}`);
}
const guard=runtime.findObject('castleVeyrGatekeeper');
player.worldMemory.continent.entities[guard.id]={kind:'enemy',hp:guard.hp-17,...veyreignPoint(-18,-16)};
restoreContinentalState(game);
assert.equal(guard.hp,player.worldMemory.continent.entities[guard.id].hp);
assert.deepEqual({x:guard.x,y:guard.y},{x:guard.homeX,y:guard.homeY});

Object.assign(player,veyreignPoint(0,5));
runtime.activate([player],player);
assert(updatePoiDiscovery(player,world).includes('gothicCastle'));
assert(!enterDungeon(game,entrance),'The estate approach is a surface path');
walk(player,0,-18);
assert(Math.abs(player.y-veyreignPoint(0,-13).y)<1);
const west=veyreignPoint(0,-13),east=veyreignPoint(0,-13);
walk(west,-16,0);
assert(Math.abs(west.x-veyreignPoint(-16,-13).x)<1,'The burial cloister is accessible from the court');
walk(east,8,0);
walk(east,0,-6);
walk(east,10,0);
assert(Math.hypot(east.x-veyreignPoint(18,-19).x,east.y-veyreignPoint(18,-19).y)<1,'The bloodglass ward is accessible behind the chapel');
assert(!enterDungeon(game,entrance),'The outer gate cannot start the dungeon');
walk(player,0,-10);
assert(Math.abs(player.y-veyreignPoint(0,-23).y)<1);
assert.equal(selectInteractionTarget(world,player)?.id,VEYREIGN_ENTRANCE_ID);
assert.notEqual(selectInteractionTarget(world,veyreignPoint(0,-29),200)?.id,VEYREIGN_ENTRANCE_ID,'Rear wall prevents stair interaction');
assert(enterDungeon(game,entrance));
assert.equal(game.world.dungeonId,'castleVeyr');
assert.equal(game.world.floor,1);
assert.equal(game.world.totalFloors,5);
assert.deepEqual(game.overworldState.returnPoint,entrance.surfaceReturn);

const saved=JSON.parse(JSON.stringify(createSaveState(game)));
saved.overworldState.entranceId=null;
saved.overworldState.returnPoint=veyreignPoint(0,1);
assert(applySaveToGame(game,saved));
assert(exitDungeon(game,{force:true}));
assert.deepEqual({x:game.player.x,y:game.player.y},entrance.surfaceReturn);
assert.equal(game.player.dirY,1);
assert.equal(game.camera.y,game.player.y-game.canvas.height/2);
walk(game.player,0,29);
assert(Math.abs(game.player.y-veyreignPoint(0,7).y)<1,'The full return route stays open');

const blocked=JSON.parse(JSON.stringify(createSaveState(game)));
Object.assign(blocked.player,veyreignPoint(8,-23));
const oldPosition={x:blocked.player.x,y:blocked.player.y};
assert(applySaveToGame(game,blocked));
const {x,y}=game.player;
assert(isActorPositionPassable(game.world,x,y,12));
assert(Math.hypot(x-oldPosition.x,y-oldPosition.y)<7*TILE);
assert(veyreignRect(VEYREIGN_STAIRS).x<640,'The castle remains inside Act I');
console.log('PASS Veyreign cliff, stairs, wards, discovery, interior-only entry, five-floor dungeon, legacy return and blocked save recovery');
