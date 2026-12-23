import assert from 'node:assert/strict';
import {bossBeat,visitBossTrail,stagedBoss} from '../src/bossSpectacle.js';
import {beginEnemyAttackPresentation,sampleEnemyAttackPresentation,syncEnemyAttackPresentation} from '../src/enemyAttackPresentation.js';
import {hallsOfState} from '../src/arenaArchitecture.js';

const repertoire={
 malakar:'cleave charge signature brand rupture decree',
 grove:'rake seeds hollow rain',orchard:'press reversal levy spokes',
 ironMire:'pick chain collapse flood bell',veyreign:'cleave hunt hearts eclipse cross',
 royal:'talons rain dive eclipse surge',lastwatch:'cold-edict raising',
 bellwade:'root channel surge vessel names',lastStandBastion:'charge shield standards cleave',
 forgottenOssuary:'toll names procession',unfinishedHour:'cross mirror prism',
 rootCrownedBehemoth:'roots rupture spore',warden:'bossRift bossRoots bossJudgment bossShockwave'
};
const basics=new Set();
let tested=0;
for(const [name,moves] of Object.entries(repertoire)){
 const e={name,kind:'brute',isBoss:true,x:0,y:0,hp:500};
 assert(stagedBoss(e));
 const techniques=new Set();
 for(const move of ['bossBasic',...moves.split(' ')]){
  const kind=move==='bossBasic'?move:'bossSpecial';
  const tell={kind,motion:move,time:1,maxTime:1,recovery:.8,x:40,y:60};
  beginEnemyAttackPresentation(e,tell,0);
  const wind=sampleEnemyAttackPresentation(e,.65),impact=sampleEnemyAttackPresentation(e,1);
  const b=bossBeat(e,impact),before=bossBeat(e,wind);
  assert.notDeepEqual([before.x,before.lift,before.turn],[b.x,b.lift,b.turn]);
  const xyz=[];
  visitBossTrail(e,impact,b,(...p)=>{assert(p.every(Number.isFinite));xyz.push(p);});
  assert(xyz.length>=8&&xyz.every(p=>p[4]>0));
  const signature=JSON.stringify([xyz,b.x,b.turn,b.lift]);
  const set=move==='bossBasic'?basics:techniques;
  assert(!set.has(signature),name+' repeated '+move);set.add(signature);
  tell.time=0;syncEnemyAttackPresentation(e,tell,1);syncEnemyAttackPresentation(e,tell,1.25);
  assert.equal(sampleEnemyAttackPresentation(e,1.3).phase,'recovery');
  assert.equal(sampleEnemyAttackPresentation(e,1.85),null);
  assert.equal(e.hp,500);tested++;
 }
}
const world={mode:'dungeon',rooms:[{id:'vault',x:2,y:2,w:18,h:19},{role:'boss',x:30,y:30,w:20,h:20}],lastwatchVault:{roomId:'vault'}};
assert.equal(hallsOfState(world).length,2);
console.log('PASS',tested,'boss moves, attack timing, varied trails and vault staging');
