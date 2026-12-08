import assert from 'node:assert/strict';
import {createWorld,isActorPositionPassable} from '../src/world.js';
import {createCapitalHubWorld,enterCapitalHub,useHubService} from '../src/hubSystem.js';
import {createPlayer} from '../src/player.js';
import {ORRAKAI_SURFACE_GATE,ORRAKAI_SURFACE_ARRIVAL,ORRAKAI_SURFACE_GATE_ID} from '../src/orrakaiExterior.js';
import {WAYSIDE_GRAVES,isInsideWaysideGraves} from '../src/orrakaiWaysideGraves.js';
import {DEVELOPER_STORAGE_KEYS} from '../src/developerWorldPersistence.js';
import {createSaveState,applySaveToGame} from '../src/gameSave.js';

const oldGate={id:'desktop-old-town-gate',kind:'capitalGate',gateId:'south',name:'Orrakai Town Gate',
 x:(WAYSIDE_GRAVES.tileX+.5)*32,y:(WAYSIDE_GRAVES.tileY+.5)*32};
const keptProp={id:'desktop-kept-prop',kind:'worldDressing',x:320,y:288};
globalThis.localStorage={getItem:key=>key===DEVELOPER_STORAGE_KEYS.published?JSON.stringify({echoryn:{
 mapId:'echoryn',deletedObjectIds:[ORRAKAI_SURFACE_GATE_ID],addedObjects:[oldGate,keptProp]
}}):null};

for(const scenario of ['desktop-override','stale-cache','missing-gate','legacy-return','town-reload','saved-gate-flags']){
 const p=createPlayer('PC exit'),surface=createWorld(),g={player:p,world:surface,camera:{x:0,y:0},canvas:{width:1280,height:800},log(){},logLines:[]};
 const gate=surface.continentRuntime.findObject(ORRAKAI_SURFACE_GATE_ID);
 assert(gate,'An old desktop override cannot delete the current gate');
 assert(!surface.continentRuntime.findObject(oldGate.id));
 assert(surface.continentRuntime.findObject(keptProp.id));
 assert(surface.continentRuntime.findObject('continent-saint-orvane-south-gate'));
 Object.assign(p,gate);
 const enemy=surface.continentRuntime.allEnemies[0];enemy.hp-=7;const hp=enemy.hp,id=enemy.id;
 assert(enterCapitalHub(g,gate));
 if(scenario==='stale-cache')Object.assign(gate,{x:35.5*32,y:88.5*32});
 if(scenario==='missing-gate')g.capitalReturnWorld={continentId:'runalis',objects:[],spawn:{x:1000,y:1000}};
 if(scenario==='legacy-return'){g.capitalReturnWorld=null;g.overworldState={mode:'capital',tiles:[],returnPoint:{x:35.5*32,y:88.5*32}};}
 if(scenario==='town-reload')assert(applySaveToGame(g,JSON.parse(JSON.stringify(createSaveState(g)))));
 if(scenario==='saved-gate-flags')p.worldMemory.continent.entities[gate.id]={kind:'object',remove:true,depleted:true};
 p.moveTarget={x:1200,y:1500};g.player.moveTarget={x:1200,y:1500};
 const exit=g.world.objects.find(o=>o.kind==='capitalExit');assert(useHubService(g,exit));
 assert.equal(g.world.continentId,'runalis');assert.equal(g.world.mode,'overworld');
 const current=g.world.continentRuntime.findObject(ORRAKAI_SURFACE_GATE_ID);assert.equal(current.x,ORRAKAI_SURFACE_GATE.x);assert.equal(current.y,ORRAKAI_SURFACE_GATE.y);
 assert(g.world.objects.includes(current)&&!current.depleted,'Correct gate remains loaded and usable');
 assert(Math.hypot(g.player.x-ORRAKAI_SURFACE_ARRIVAL.x,g.player.y-ORRAKAI_SURFACE_ARRIVAL.y)<1,'Arrival stays at the northwest approach');
 assert(!isInsideWaysideGraves(g.player.x,g.player.y));
 assert(isActorPositionPassable(g.world,g.player.x,g.player.y,12));assert.equal(g.player.moveTarget,null);assert.equal(g.player.dirY,1);
 assert.equal(g.world.continentRuntime.allEnemies.find(e=>e.id===id).hp,hp,'Enemy wounds survive rebuilding');
 console.log('PASS '+scenario+': PC service exit uses northwest gate, clears movement and retains surface progress');
}
