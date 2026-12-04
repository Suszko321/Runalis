import assert from 'node:assert/strict';
import {createPlayer} from '../src/player.js';
import {createDungeonWorld,transitionDungeonFloor} from '../src/dungeonSystem.js';
import {interact,nearestObject} from '../src/gameInteraction.js';
const player=createPlayer('Floor regression');let logs=0;
const game={player,log:()=>logs++,camera:{x:0,y:0},canvas:{width:960,height:600}};
let ordinaryFloors=0;
for(const theme of ['grave','mine','demon','ruin','thorn','holy','cosmic'])for(let seed=0;seed<3;seed++){
 game.world=createDungeonWorld({theme,seed:`floor-regression-${seed}`});
 while(game.world.floor<game.world.totalFloors){
  const from=game.world.floor,s=game.world.objects.find(o=>o.kind==='dungeonStairs'&&o.direction==='down');assert(s);assert(transitionDungeonFloor(game,s));assert.equal(game.world.floor,from+1);ordinaryFloors++;
 }
 const last=game.world.floor,up=game.world.objects.find(o=>o.kind==='dungeonStairs'&&o.direction==='up');assert(transitionDungeonFloor(game,up));assert.equal(game.world.floor,last-1);
 const down=game.world.objects.find(o=>o.kind==='dungeonStairs'&&o.direction==='down');assert(transitionDungeonFloor(game,down));assert.equal(game.world.floor,last);
}
console.log(`PASS: ${ordinaryFloors} ordinary dungeon transitions and return visits across seven themes.`);
