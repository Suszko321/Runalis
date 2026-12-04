import assert from 'node:assert/strict';
import {createPlayer,chooseClass} from '../src/player.js';
import {createWorld,isActorPositionPassable} from '../src/world.js';
import {createDialogueState} from '../src/dialogueSystem.js';
import {createProceduralSideZoneWorld,updateSideZoneState} from '../src/sideZoneSystem.js';
import {createDungeonWorld,enterDungeon,exitDungeon} from '../src/dungeonSystem.js';
import {updateEnemies} from '../src/combat.js';
import {initializeDungeonArena} from '../src/dungeonArenaSystem.js';
import {syncBossReturnPortals,canUseBossReturnPortal,returnToZoneEntrance} from '../src/bossReturnPortals.js';
import {rememberRepeatableInstance,restoreRepeatableInstance} from '../src/instanceEncounterMemory.js';
import {createSaveState,applySaveToGame} from '../src/gameSave.js';
import {CONTINENT_REGIONS} from '../src/continentDefinition.js';
import {makeEnemy} from '../src/overworldUtils.js';
import {interact} from '../src/gameInteraction.js';
import {answerPartyEntry} from '../src/partyEntrySystem.js';
function game(w,p=createPlayer('Portal review')){chooseClass(p,'oathkeeper');Object.assign(p,w.spawn);p.hp=p.maxHp=100000;return {world:w,player:p,dialogue:createDialogueState(),canvas:{width:1280,height:800},camera:{x:0,y:0},log(){},logLines:[],shake(){}};}
const portals=w=>w.objects.filter(o=>o.returnPortal);
const kill=(g,b)=>{b.hp=0;updateEnemies(0,g.player,g.world,g.log,0,g);};
const check=(name,fn)=>{fn();console.log('PASS',name);};
check('Grove portal appears at Mother victory with other guards alive; routes all players to Edda; restores without a corpse',()=>{
 const w=createProceduralSideZoneWorld({type:'hollowGrove'}),g=game(w),b=w.enemies.find(e=>e.groveMother);
 syncBossReturnPortals(w);assert.equal(portals(w).length,0);b.hp=1;syncBossReturnPortals(w);assert.equal(portals(w).length,0);
 const forged={id:'forged',kind:'sideZoneExit',returnPortal:true,bossVictoryPortal:true,returnRecordKey:'missing'};w.objects.push(forged);assert(!canUseBossReturnPortal(w,forged));syncBossReturnPortals(w);assert(!w.objects.includes(forged));
 kill(g,b);updateSideZoneState(g);assert(w.enemies.some(e=>!e.groveMother&&e.hp>0));assert(!w.cleared);
 const portal=portals(w)[0];assert.equal(portals(w).length,1);assert(portal.returnToZoneEntrance);assert(canUseBossReturnPortal(w,portal));assert(isActorPositionPassable(w,portal.x,portal.y,12));
 g.player.coop={players:Array.from({length:3},(_,i)=>Object.assign(createPlayer('P'+(i+2)),{active:true,joined:true,x:b.x,y:b.y}))};
 Object.assign(g.player,{x:portal.x,y:portal.y});interact(g);assert.equal(g.world,w);assert(g.partyEntryReady);
 const party=[g.player,...g.player.coop.players];
 for(const member of party.slice(0,-1))answerPartyEntry(g,member,true);
 assert.equal(g.player.x,portal.x);
 assert(answerPartyEntry(g,party.at(-1),true));
 for(const p of [g.player,...g.player.coop.players]){assert(Math.hypot(p.x-w.spawn.x,p.y-w.spawn.y)<100);assert(isActorPositionPassable(w,p.x,p.y,p.r||12));}
 assert(w.objects.some(o=>o.groveSkull));w.enemies=w.enemies.filter(e=>e!==b);w.objects=w.objects.filter(o=>!o.returnPortal);syncBossReturnPortals(w);syncBossReturnPortals(w);assert.equal(portals(w).length,1);
 const state=JSON.parse(JSON.stringify(createSaveState(g)));state.worldObjects=state.worldObjects.filter(o=>!o.returnPortal);const loaded=game(createWorld());assert(applySaveToGame(loaded,state));assert.equal(portals(loaded.world).length,1);
 rememberRepeatableInstance(g);const restored=createProceduralSideZoneWorld({type:'hollowGrove'});assert(restoreRepeatableInstance(restored,g.player));assert.equal(portals(restored).length,1);
 const record=Object.values(restored.dungeonState.bossReturns)[0];restored.enemies.push({...b,dead:false,hp:b.maxHp});syncBossReturnPortals(restored);assert.equal(portals(restored).length,0);assert(!Object.values(restored.dungeonState.bossReturns).includes(record));
});
check('all ten side-zone types: existing wardens leave portals; zones without bosses do not invent one',()=>{
 for(const type of ['hollowGrove','abandonedMine','ashenFarmstead','graveyardCellar','failedPurificationSite','confessionVault','choirReliquary','lightstormScar','namelessVault','worldrootRift']){
  const w=createProceduralSideZoneWorld({type,regionId:'aureateMarches'}),g=game(w),b=w.enemies.find(e=>e.miniBoss);syncBossReturnPortals(w);assert.equal(portals(w).length,0);if(!b)continue;kill(g,b);updateSideZoneState(g);assert.equal(portals(w).length,1,type);assert(!portals(w)[0].returnToZoneEntrance);assert(isActorPositionPassable(w,portals(w)[0].x,portals(w)[0].y,12));
  w.enemies=w.enemies.filter(e=>e!==b);rememberRepeatableInstance(g);const restored=createProceduralSideZoneWorld({type,regionId:'aureateMarches'});assert(restoreRepeatableInstance(restored,g.player));assert.equal(portals(restored).length,1,type+' re-entry');
 }
});
check('a non-final floor boss permits a return without completing the dungeon or unlocking its final rewards',()=>{
 const surface=createWorld(),g=game(surface),entrance={id:'portal-floor-test',dungeonId:'portal-floor-test',name:'Floor test',...surface.spawn};assert(enterDungeon(g,entrance));const w=g.world,room=w.rooms[0],b=makeEnemy('gravebound','floor-boss','Floor Guardian',room.x+2,room.y+2,{isBoss:true,hp:100,maxHp:100});w.enemies.push(b);initializeDungeonArena(w);kill(g,b);assert(!w.dungeonState.cleared);const portal=portals(w)[0];assert(portal&&canUseBossReturnPortal(w,portal));assert(w.objects.filter(o=>o.kind==='dungeonExit'&&!o.returnPortal).every(o=>o.locked));assert(exitDungeon(g,portal));assert.equal(g.world.mode,'overworld');assert(Math.hypot(g.player.x-entrance.x,g.player.y-entrance.y)<64);
});
check('an authored miniboss leaves its own return while the main boss and final rewards remain locked',()=>{
 const w=createDungeonWorld({dungeonId:'castleVeyr-legacy-layout-test',floor:3}),g=game(w),mini=w.enemies.find(e=>e.miniBoss),main=w.enemies.find(e=>e.isDungeonMainBoss);assert(mini&&main);kill(g,mini);assert.equal(portals(w).length,1);assert(canUseBossReturnPortal(w,portals(w)[0]));assert(main.hp>0);assert(!w.dungeonState.cleared);assert(w.objects.filter(o=>o.chestType==='boss').every(o=>o.locked));
});
