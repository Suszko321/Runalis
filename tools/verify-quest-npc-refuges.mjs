import assert from 'node:assert/strict';
import {createPlayer} from '../src/player.js';
import {applyTargetDamage,createEnemyArchetype} from '../src/enemyBehaviors.js';
import {beginBasicEnemyAttack,getBasicEnemyAttack} from '../src/enemyAttackPresentation.js';
import {updateEnemies} from '../src/combat.js';
import {damageNearbyParty} from '../src/bossSystem.js';
import {createDialogueState,openDialogue} from '../src/dialogueSystem.js';
import {questNpcRefugeAt} from '../src/questNpcRefuges.js';

let now = 10;
Object.defineProperty(globalThis,'performance',{value:{now:()=>now*1000},configurable:true});
const npcX = 640;
const y = 640;

function setup({npcId='act1ReliefScout',disposition='neutral',mode='overworld'} = {}) {
  const npc = {kind:'npc',id:npcId,npcId,name:'Scout',x:npcX,y,r:14,disposition,talk:'Tell me what you found.'};
  const tiles = Array.from({length:48},()=>Array.from({length:48},()=>({biome:'grass',passable:true})));
  const world = {mode,width:48,height:48,tiles,objects:[npc],enemies:[],effects:[],drops:[]};
  const player = Object.assign(createPlayer('Witness'),{id:'witness',x:npcX+137,y});
  const dialogue = createDialogueState();
  const game = {world,player,dialogue,canvas:{width:900,height:600},renderCamera:{x:340,y:340}};
  const step = (frames=1) => {
    for(let i=0;i<frames;i++) {
      now+=1/60;
      updateEnemies(1/60,player,world,()=>{},now,game);
    }
  };
  return {npc,world,player,dialogue,step};
}

for (const kind of ['roadlessBandit','archer','brute']) {
  const {npc,world,player,dialogue,step} = setup();
  const enemy = createEnemyArchetype(kind,kind,26,20,{x:npcX+166,y,awakened:true,aggro:1,attackCooldown:10});
  world.enemies.push(enemy);
  step();
  assert.equal(enemy.combatTargetId,player.id,kind+' should acquire the exposed player');
  player.x = npcX+52;
  assert.ok(openDialogue(dialogue,npc,player,world));
  assert.ok(beginBasicEnemyAttack(enemy,player,now,240));
  const before = player.hp;
  const startX = enemy.x;
  step(30);
  assert.ok(enemy.x>startX,kind+' should retreat from the buffer');
  assert.equal(enemy.combatTargetId,null);
  assert.equal(getBasicEnemyAttack(enemy),null);
  assert.equal(applyTargetDamage(enemy,player,30,world).hpDamage,0);
  damageNearbyParty(enemy,player,world,350,25);
  assert.equal(player.hp,before);
  assert.ok(dialogue.active);
  step(120);
  assert.equal(enemy.combatTargetId,null,kind+' should stay off the protected target');
  player.x = npcX+142;
  step(1);
  assert.equal(enemy.combatTargetId,player.id,kind+' should reacquire after the player leaves');
}

for (const data of [{npcId:'act1ReliefScout',disposition:'hostile'},{npcId:'unrelatedResident'}]) {
  const {world,player,step} = setup(data);
  player.x = npcX+50;
  const enemy = createEnemyArchetype('archer','Archer',24,20,{x:npcX+126,y,awakened:true,aggro:1});
  world.enemies.push(enemy);
  step();
  assert.equal(questNpcRefugeAt(world,player),null);
  assert.equal(enemy.combatTargetId,player.id);
  assert.ok(applyTargetDamage(enemy,player,20,world).hpDamage>0);
}

{
  const {world,player,npc,dialogue,step} = setup({npcId:'orchardTamsin',disposition:'friendly',mode:'dungeon'});
  player.x = npcX+54;
  const ally = Object.assign(createPlayer('Outside'),{id:'outside',x:npcX+182,y,active:true,joined:true,playerNumber:2});
  player.coop = {players:[ally]};
  const intruder = createEnemyArchetype('basicBeast','Intruder',22,20,{x:npcX+72,y});
  const archer = createEnemyArchetype('archer','Archer',28,20,{x:npcX+251,y,attackCooldown:10});
  world.enemies.push(intruder,archer);
  assert.ok(openDialogue(dialogue,npc,player,world));
  step(85);
  assert.ok(!questNpcRefugeAt(world,intruder));
  assert.equal(archer.combatTargetId,ally.id);
  assert.equal(applyTargetDamage(archer,player,20,world).hpDamage,0);
  assert.ok(applyTargetDamage(archer,ally,20,world).hpDamage>0);
  npc.disposition = 'hostile';
  step();
  assert.equal(questNpcRefugeAt(world,player),null);
  assert.ok(applyTargetDamage(archer,player,20,world).hpDamage>0);
}

console.log('PASS friendly and neutral quest NPC buffers, attack cancellation and retreat, safe dialogue, hostile and ambient NPC exclusions, and separate co-op targets');
