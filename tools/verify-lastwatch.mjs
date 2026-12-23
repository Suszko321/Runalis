import {selectInteractionTarget} from '../src/interactionTargets.js';
import assert from 'node:assert/strict';
import {createWorld,isActorPositionPassable,moveActorWithCollision} from '../src/world.js';
import {createPlayer,chooseClass} from '../src/player.js';
import {getDashVelocity,updateStaminaActions} from '../src/combatActions.js';
import {useAbility} from '../src/combat.js';
import {createSaveState,applySaveToGame} from '../src/gameSave.js';
import {enterDungeon,exitDungeon,transitionDungeonFloor} from '../src/dungeonSystem.js';
import {getAct1WorldMapMarker} from '../src/worldMapData.js';
import {LASTWATCH_ANCHORS,LASTWATCH_CRYPTS_ID,LASTWATCH_ENTRANCE_ID,LASTWATCH_RETURN,lastwatchPoint as point,setLastwatchGateOpen} from '../src/lastwatchLayout.js';

const p=createPlayer('Lastwatch route audit');
chooseClass(p,'oathkeeper');p.capitalUnlocked=true;p.act1OpeningPending=false;
const game={player:p,world:createWorld(),camera:{x:0,y:0},canvas:{width:960,height:540},log:()=>{}};
const surface=game.world;
const loc=(x,y)=>surface.continentRuntime.allObjects.find(o=>o.id===x)||surface.continentRuntime.allObjects.find(o=>o.poiId===y);
const tileOf=o=>[Math.floor(o.x/32),Math.floor(o.y/32)];
const place=(x,y)=>Object.assign(game.player,point(x,y));
const pass=(world,x,y)=>isActorPositionPassable(world,...Object.values(point(x,y)),12);
const seenFrom=(world,origin,[x0,y0,x1,y1])=>{
 const seen=new Set(),queued=[origin];
 for(let i=0;i<queued.length;i++){
  const [x,y]=queued[i],key=x+':'+y;
  if(x<x0||y<y0||x>x1||y>y1||seen.has(key)||!pass(world,x,y))continue;
  seen.add(key);queued.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]);
 }
 return (x,y)=>seen.has(x+':'+y);
};
const survey=[0,104,120,200];
const north=[73,141],yard=[79,161],south=[77,182];
const approaches=seenFrom(surface,[62,79],[0,29,150,143]);
assert(approaches(...north)&&approaches(53,67)&&approaches(...tileOf(loc('ashenOrchardCellarEntrance'))));
const basement=loc(LASTWATCH_ENTRANCE_ID);
assert.equal(surface.continentRuntime.allObjects.filter(o=>o.kind==='dungeonEntrance'&&o.poiId===LASTWATCH_CRYPTS_ID).length,1);
assert.equal(getAct1WorldMapMarker('fortLastwatch').name,'Fort Lastwatch');
assert.equal(getAct1WorldMapMarker(LASTWATCH_CRYPTS_ID).name,'Lastwatch Crypts');
assert(loc('bellwade-grille')&&loc('eastwatch-gate'));

assert(!pass(surface,73,146)&&!pass(surface,78,176));
setLastwatchGateOpen(surface,'north',true);setLastwatchGateOpen(surface,'south',true);
const open=seenFrom(surface,north,survey);
assert(open(...yard)&&open(...south));
for(const a of Object.values(LASTWATCH_ANCHORS))assert(open(...tileOf(a)));
for(const [gate,start,blocked,other] of [['north',north,yard,south],['south',south,yard,north]]){
 assert(setLastwatchGateOpen(surface,gate,false));
 assert(!seenFrom(surface,start,survey)(...blocked),gate+' must cut off all local routes');
 assert(seenFrom(surface,yard,survey)(...other),gate+' must leave the other gate open');
 const direction=gate==='north'?1:-1;
 place(gate==='north'?73:78,gate==='north'?144:178);
 const actor=game.player;
 updateStaminaActions(actor,{dashPressed:true,moveY:direction},0,1);
 const dash=getDashVelocity(actor);assert(dash.y*direction>0);
 for(let i=0;i<12;i++)moveActorWithCollision(actor,surface,dash.x/60,dash.y/60,12);
 assert(gate==='north'?actor.y<145*32:actor.y>178*32);
 for(const [classId,ability] of [['oathkeeper','oathkeeperDivineLeap'],['waverider','hydromancerRiptideStep']]){
  const caster=createPlayer(classId);chooseClass(caster,classId);
  for(const s of Object.values(caster.skillState.skills))s.level=20;
  caster.knownAbilities.push(ability);
  Object.assign(caster,point(gate==='north'?73:78,gate==='north'?144:178),{spiritAwakened:true});
  caster.spirit=caster.maxSpirit;
  assert(useAbility(ability,caster,surface,()=>{},5,{combatAimX:0,combatAimY:direction}),ability);
  assert(gate==='north'?caster.y<145*32:caster.y>178*32,ability+' respects the closed threshold');
 }
 assert(setLastwatchGateOpen(surface,gate,true));
 const from=actor.y;
 moveActorWithCollision(actor,surface,0,direction*170,12);
 assert(Math.abs(actor.y-from)>150,gate+' leaves the full road open');
 actor.actionState=null;
}
console.log('PASS approach from the Old Well and Orchard, open traversal, independent closures, outboard bypass survey, dodge, Divine Leap and Riptide Step');

function reload(state=createSaveState(game)){
 assert(applySaveToGame(game,JSON.parse(JSON.stringify(state))));
}
place(65,175);reload();
assert(isActorPositionPassable(game.world,game.player.x,game.player.y,12),'old west-bank position relocates out of the new wall');
place(...yard);reload();
assert.deepEqual(tileOf(game.player),yard);
// This fixture isolates environment and save compatibility after authorization.
game.player.story.flags.lastwatch={admitted:true,courtyardCleared:true,briefed:true};
const entrance=game.world.continentRuntime.findObject(basement.id);
place(87,167);
for(let y=game.player.y;y>=entrance.y;y-=4){
 assert(isActorPositionPassable(game.world,entrance.x,y,12),'clear approach to the burial stair');
}
assert(isActorPositionPassable(game.world,entrance.x,entrance.y,12),'crypt interaction point is walkable');
place(87,166);
assert.equal(selectInteractionTarget(game.world,game.player)?.id,entrance.id);
assert(enterDungeon(game,entrance));
for(let floor=1;floor<=3;floor++){
 const w=game.world;
 assert.equal(w.name,'Lastwatch Crypts');
 assert.equal(w.floor,floor);
 const accessible=seenFrom(w,tileOf(w.spawn),[0,0,w.width-1,w.height-1]);
 const up=w.objects.find(o=>o.unsealedExit);
 assert(up&&!up.locked&&accessible(...tileOf(up)));
 assert(w.enemies.some(e=>e.miniBoss&&e.name==='Thorn-Mad Hermit'&&accessible(...tileOf(e))));
 const down=w.objects.find(o=>o.kind==='dungeonStairs'&&o.direction==='down');
 if(down){
  assert(accessible(...tileOf(down)));
  Object.assign(game.player,{x:down.x,y:down.y});
  assert(transitionDungeonFloor(game,down));
 }
 if(floor===3){
  assert(w.lastwatchVault&&accessible(...tileOf(w.lastwatchVault.anchor)));
  const r=w.rooms.find(room=>room.id===w.lastwatchVault.roomId);
  assert(!w.enemies.some(o=>o.x>=r.x*32&&o.x<(r.x+r.w)*32&&o.y>=r.y*32&&o.y<(r.y+r.h)*32));
  assert(w.enemies.some(e=>e.isDungeonMainBoss&&e.name==='Thornroot Matron'&&accessible(...tileOf(e))));
 }
}
const crypt=game.world;
Object.assign(game.player,crypt.lastwatchVault.anchor);
reload();
assert.deepEqual(game.world.lastwatchVault,crypt.lastwatchVault);
assert.deepEqual(tileOf(game.player),tileOf(crypt.lastwatchVault.anchor));
const legacy=JSON.parse(JSON.stringify(createSaveState(game)));
legacy.worldName='Thornroot Crypt';
legacy.worldDungeonState.name='Thornroot Crypt';
legacy.overworldState.returnPoint=point(82,166);
legacy.player.discoveredLocations[LASTWATCH_CRYPTS_ID]={id:LASTWATCH_CRYPTS_ID,name:'Thornroot Hollow',discoveredAt:42};
Object.assign(legacy.player,game.world.lastwatchVault.tomb);
for(const row of legacy.worldTiles)for(const tile of row)delete tile.lastwatchCrypt;
legacy.worldObjects=legacy.worldObjects.filter(o=>!o.id.startsWith('lastwatch-crypt-'));
legacy.worldObjects.find(o=>o.kind==='dungeonExit').name='Sealed Return Sigil';
reload(legacy);
assert.equal(game.player.discoveredLocations[LASTWATCH_CRYPTS_ID].discoveredAt,42);
assert.equal(game.player.discoveredLocations[LASTWATCH_CRYPTS_ID].name,'Lastwatch Crypts');
assert(isActorPositionPassable(game.world,game.player.x,game.player.y,12));
const exit=game.world.objects.find(o=>o.unsealedExit);
Object.assign(game.player,{x:exit.x,y:exit.y});
assert(exitDungeon(game,exit));
assert.deepEqual(tileOf(game.player),tileOf(LASTWATCH_RETURN));
console.log('PASS all three floors, clear vestibule exit, existing contract targets, empty vault, courtyard and crypt reload, legacy location migration and return');
