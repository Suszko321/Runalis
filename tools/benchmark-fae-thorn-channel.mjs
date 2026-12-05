// Warmed simulation benchmark. Run with Node's --cpu-prof to inspect the hot paths.
import assert from 'node:assert/strict';
import {createPlayer,chooseClass,migratePlayer} from '../src/player.js';
import {useAbility,updateCombat} from '../src/combat.js';
import {selectAbilityMorph} from '../src/abilityMorphSystem.js';
import {getAbilityMastery} from '../src/abilityMasterySystem.js';
import {unlockActiveAbility} from '../src/abilityLoadoutSystem.js';
import {getSubclassCombatState} from '../src/subclassCombat.js';
import {enemyTacticsStats,prepareEnemyTactics} from '../src/enemyTactics.js';

const ability='thornbinderThornLash';
const held={combatAimX:1,combatAimY:0,hasAim:true,ability0Held:true};
const dt=1/60,frames=300,rounds=7;
const quiet=()=>{};

function sample(scene,cast){
  const player=createPlayer('Lash performance');chooseClass(player,'thornbinder');
  Object.assign(player,{id:'caster',x:400,y:576,dirX:1,dirY:0,equipment:{}});
  for(const skill of Object.values(player.skillState.skills))skill.level=15;
  migratePlayer(player);player.spiritAwakened=true;player.spirit=player.maxSpirit=2000;
  unlockActiveAbility(player,ability,{autoAssignEmpty:false});player.loadout.abilitySlots[0]=ability;
  getAbilityMastery(player,ability,true).level=20;
  const now=performance.now()/1000+30;
  assert(selectAbilityMorph(player,ability,'fae',now).ok);
  let probes=0,peakShots=0;
  const enemies=Array.from({length:scene.count},(_,i)=>({id:`foe-${i}`,kind:'rat',name:'Target',
    x:scene.x+(i%12)*18,y:scene.y+Math.floor(i/12)*18,hp:100000,maxHp:100000,radius:12,r:12,attackCooldown:20}));
  const world={mode:'dungeon',width:48,height:40,tiles:Array.from({length:40},()=>Array.from({length:48},()=>({passable:true,biome:'grass'}))),
    enemies,objects:[],effects:[],drops:[],continentRuntime:{blocksAt(){probes++;return false;}}};
  updateCombat(player,world,held,0,now,quiet);player.spirit=player.maxSpirit;
  const spiritBefore=player.spirit;
  const input={...held,ability0Held:cast};
  if(cast)assert(useAbility(0,player,world,quiet,now,input));
  const started=performance.now();
  for(let frame=1;frame<=frames;frame++){
    updateCombat(player,world,input,dt,now+frame*dt,quiet);
    peakShots=Math.max(peakShots,getSubclassCombatState(player)?.shots.length||0);
    // Match the live effect lifetime without including enemy AI or Canvas draw.
    for(const fx of world.effects)fx.age=(fx.age||0)+dt;
    world.effects=world.effects.filter(fx=>fx.age<fx.ttl);
  }
  return {ms:performance.now()-started,probes,peakShots,
    damaged:enemies.filter(foe=>foe.hp<foe.maxHp).length,spiritSpent:spiritBefore-player.spirit};
}

function crowdAwareness(){
  const world={tiles:Array.from({length:24},()=>Array.from({length:24},()=>({passable:true,biome:'grass'}))),
    enemies:Array.from({length:144},(_,i)=>({id:`pack-${i}`,kind:'rat',name:'Target',x:110+i%12*19,
      y:110+Math.floor(i/12)*19,hp:1000,encounterGroupId:'pack'}))};
  prepareEnemyTactics(world,1);
  const started=performance.now();
  for(let sample=0;sample<20;sample++)prepareEnemyTactics(world,2+sample*.25);
  return {ms:performance.now()-started,candidates:enemyTacticsStats(world).candidates};
}

for(const scene of [{name:'empty',count:0},{name:'packed aim lane',count:96,x:560,y:504},
  {name:'crowd behind caster',count:144,x:64,y:468}]){
  for(const cast of [false,true]){
    sample(scene,cast);
    const runs=Array.from({length:rounds},()=>sample(scene,cast)).sort((a,b)=>a.ms-b.ms);
    console.log(JSON.stringify({scene:scene.name,cast,enemies:scene.count,frames,median:runs[Math.floor(rounds/2)],rangeMs:[runs[0].ms,runs.at(-1).ms]}));
  }
}
const awareness=Array.from({length:rounds},crowdAwareness).sort((a,b)=>a.ms-b.ms);
console.log(JSON.stringify({scene:'crowd awareness without casting',enemies:144,samples:20,median:awareness[Math.floor(rounds/2)]}));
