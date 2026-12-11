import assert from 'node:assert/strict';
import {createWorld,isActorPositionPassable,moveActorWithCollision} from '../src/world.js';
import {createPlayer,chooseClass,migratePlayer} from '../src/player.js';
import {createDialogueState,openDialogue,chooseDialogueOption,closeDialogue} from '../src/dialogueSystem.js';
import {createSaveState,applySaveToGame} from '../src/gameSave.js';
import {enterDungeon,exitDungeon,transitionDungeonFloor} from '../src/dungeonSystem.js';
import {updateCombat,updateEnemies,updateSummons,useAbility} from '../src/combat.js';
import {unlockActiveAbility} from '../src/abilityLoadoutSystem.js';
import {answerPartyEntry} from '../src/partyEntrySystem.js';
import {hasPendingBossReward,claimBossFirstClear} from '../src/bossRewardSystem.js';
import {LASTWATCH_ANCHORS,LASTWATCH_RETURN,lastwatchPoint as point} from '../src/lastwatchLayout.js';
import {LASTWATCH_LICH,LASTWATCH_QUEST,lastwatchPactEligible,lastwatchState} from '../src/lastwatchQuestData.js';
import {handleLastwatchInteraction,lastwatchJoinPoint,resetLastwatchOnWipe,updateLastwatch} from '../src/lastwatchQuest.js';

const player=(classId='oathkeeper',subclass)=>{
 const p=createPlayer(classId);chooseClass(p,classId,null,{startingSubclass:subclass});
 p.dialogueSettings={instantText:true,showPlayerResponses:false};return p;
};
function game(classId,subclass){
 const p=player(classId,subclass),logs=[];
 const g={player:p,world:createWorld(),camera:{x:0,y:0},canvas:{width:960,height:540},dialogue:createDialogueState(),
  log:line=>logs.push(line),logs,save:()=>true};
 place(g,LASTWATCH_ANCHORS.lookout);
 updateLastwatch(g);
 return g;
}
const s=g=>lastwatchState(g.player);
const obj=(g,id)=>g.world.objects.find(o=>o.id===id)||g.world.continentRuntime?.findObject(id);
function place(g,pos,a=g.player){
 Object.assign(a,pos,{currentPosition:{...pos}});
 g.world.continentRuntime?.activate([pos],g.player);
}
function talk(g,id,a=g.player){
 const o=obj(g,id);assert(o&&!o.depleted,id);
 place(g,{x:o.x,y:o.y+20},a);updateLastwatch(g);
 assert(openDialogue(g.dialogue,o,a,g.world));
 return g.dialogue.options.map(x=>x.id);
}
function choose(g,id){
 const i=g.dialogue.options.findIndex(o=>o.id===id);
 assert(i>=0,JSON.stringify({id,stage:s(g),options:g.dialogue.options.map(o=>o.id)}));
 assert(chooseDialogueOption(g.dialogue,g.dialogue.actor,g.world,i));
}
function finishLine(g){closeDialogue(g.dialogue,{immediate:true});updateLastwatch(g);}
function action(g,npc,id,a=g.player){talk(g,npc,a);choose(g,id);finishLine(g);}
function cross(g){
 for(const p of [g.player,...g.player.coop?.players||[]])place(g,point(74,151),p);
 updateLastwatch(g);
}
function kill(g,actors){
 for(const e of actors)e.hp=0;
 updateEnemies(.016,g.player,g.world,g.log,5,g);
 updateLastwatch(g);
}
function lane(g,lane){kill(g,g.world.lastwatchBattle.enemies.filter(e=>e.lastwatchLane===lane));}
function courtyard(g,order=['supplies','stairs'],delay=8){
 if(!s(g).admitted)action(g,'lastwatch-crew-renn','admit');
 cross(g);lane(g,order[0]);updateLastwatch(g,delay);lane(g,order[1]);
 const b=g.world.lastwatchBattle;assert(b.castellan&&!s(g).courtyardCleared&&!g.world.lastwatchGates.south);
 kill(g,b.enemies.filter(e=>e.hp>0));updateLastwatch(g,2.6);
 assert(s(g).courtyardCleared&&!s(g).briefed);
}
function descend(g){
 if(!s(g).briefed)action(g,'lastwatch-crew-alda','brief');
 place(g,point(87,166));const stair=obj(g,'thornrootDungeonEntrance');
 assert(enterDungeon(g,stair));assert.equal(g.world.name,'Lastwatch Crypts');
 for(let i=g.world.floor;i<3;i++){
  const stairs=g.world.objects.find(o=>o.kind==='dungeonStairs'&&o.direction==='down');
  place(g,{x:stairs.x,y:stairs.y});assert(transitionDungeonFloor(g,stairs));
 }
 place(g,g.world.lastwatchVault.anchor);updateLastwatch(g);
}
function surface(g){
 const stair=g.world.objects.find(o=>o.unsealedExit);
 assert(exitDungeon(g,stair));updateLastwatch(g);
 assert.deepEqual({x:g.player.x,y:g.player.y},LASTWATCH_RETURN);
}
function reload(g){
 const snapshot=JSON.parse(JSON.stringify(createSaveState(g)));
 assert(applySaveToGame(g,snapshot));updateLastwatch(g);
}

{
 const g=game();
 const pressGrille=(gate,x,y,direction,edge)=>{
  place(g,point(x,y));
  for(let step=0;step<100;step++){
   updateLastwatch(g,1/60);
   assert.equal(g.world.lastwatchGates[gate],false,'pressing against '+gate+' must not raise it');
   moveActorWithCollision(g.player,g.world,0,direction*2.5,12);
  }
  assert((edge-g.player.y)*direction>=12);
 };
 pressGrille('north',73,143,1,145*32);
 assert(!s(g).admitted);
 Object.assign(g.player.story.flags.lastwatch,{admitted:true,courtyardCleared:true,briefed:true});
 pressGrille('south',78,172,1,175*32);
 g.player.story.flags.lastwatch.lichDefeated=true;
 pressGrille('south',78,172,1,175*32);
 pressGrille('south',78,180,-1,178*32);
 assert(!s(g).southOpen);
}
console.log('PASS walking into the north grille before admission and both faces of the south grille before Alda’s report');

{
 const g=game();
 assert(!g.world.lastwatchGates.north&&!g.world.lastwatchGates.south);
 assert(g.player.quests.active[LASTWATCH_QUEST]);
 assert(!enterDungeon(g,obj(g,'thornrootDungeonEntrance')));
 talk(g,'lastwatch-crew-renn');choose(g,'leave');finishLine(g);assert(!s(g).admitted);
 action(g,'lastwatch-crew-renn','admit');assert(g.world.lastwatchGates.north&&!g.world.lastwatchGates.south);
 place(g,point(73,147.75));updateLastwatch(g);
 assert(g.world.lastwatchGates.north,'the open north grille stays raised until the player clears its edge');
 cross(g);assert(!g.world.lastwatchGates.north&&g.world.lastwatchBattle);
 action(g,'lastwatch-inside-release','retreat');place(g,LASTWATCH_ANCHORS.lookout);updateLastwatch(g);
 assert(s(g).admitted&&!g.world.lastwatchBattle&&!g.world.lastwatchGates.north);
 action(g,'lastwatch-crew-renn','admit');
 courtyard(g);assert.deepEqual(s(g).support,{supplies:true,stairs:false});
 place(g,point(87,166));assert(!enterDungeon(g,obj(g,'thornrootDungeonEntrance')));
 descend(g);
 assert(!talk(g,'lastwatch-vault-lich').includes('terms'));finishLine(g);
 const challenge=obj(g,'lastwatch-rite');place(g,{x:challenge.x,y:challenge.y});
 assert(handleLastwatchInteraction(g,challenge));
 const b=g.world.lastwatchBattle;
 assert(b?.boss&&b.lanterns.length===3);
 for(const l of b.lanterns)kill(g,[l.e]);
 assert(!s(g).lichDefeated&&!s(g).southOpen);
 resetLastwatchOnWipe(g);updateLastwatch(g);
 assert(s(g).briefed&&!s(g).lichDefeated);
 action(g,'lastwatch-vault-lich','fightLich');
 assert(g.world.lastwatchBattle?.boss);
 kill(g,[g.world.lastwatchBattle.boss]);
 assert(s(g).lichDefeated&&!s(g).southOpen&&hasPendingBossReward(g.player,LASTWATCH_LICH));
 assert.equal(g.world.objects.filter(o=>o.firstClearBossId===LASTWATCH_LICH).length,1);
 reload(g);assert(s(g).lichDefeated&&!s(g).southOpen);
 assert(claimBossFirstClear(g,LASTWATCH_LICH)&&!claimBossFirstClear(g,LASTWATCH_LICH));
 surface(g);
 assert(!g.world.lastwatchGates.south);
 action(g,'lastwatch-crew-alda','report');
 assert(s(g).ending==='guild'&&g.world.lastwatchGates.north&&g.world.lastwatchGates.south);
 reload(g);assert.equal(g.player.quests.completed[LASTWATCH_QUEST].resolutionId,'guild');
}
console.log('PASS safe admission, retreat, cart priority, sealed stair, unrelated-class descent, optional lanterns, lich wipe and first-clear, formal Guild reopening');

{
 const g=game();
 action(g,'lastwatch-crew-renn','admit');
 cross(g);
 assert(lastwatchJoinPoint(g,point(74,151)).y<145*32);
 lane(g,'supplies');updateLastwatch(g,8);lane(g,'stairs');
 kill(g,[g.world.lastwatchBattle.castellan]);
 assert(s(g).castellanPaid&&!s(g).courtyardCleared);
 resetLastwatchOnWipe(g);reload(g);
 lane(g,'supplies');updateLastwatch(g,8);lane(g,'stairs');
 assert(g.world.lastwatchBattle.castellan.rewardSuppressed);
}
console.log('PASS new partners start on the safe side and a Castellan retry has no second payout');

for(const [classId,proof] of [['gravecaller',false],['oathkeeper',true]]){
 const g=game(classId,classId==='gravecaller'?'deathknight':undefined);
 if(proof)g.player.story.flags.bellwade={culled:true,bridgeHow:'cull'};
 courtyard(g,['stairs','supplies'],77);assert(s(g).miraAlive===false&&s(g).support.stairs);
 descend(g);
 assert(talk(g,'lastwatch-vault-lich').includes('terms'));
 choose(g,'terms');choose(g,'decline');assert(g.dialogue.options.some(o=>o.id==='fightLich'));finishLine(g);
 assert(!s(g).pact&&!g.world.lastwatchBattle);
 talk(g,'lastwatch-vault-lich');choose(g,'terms');choose(g,'pact');finishLine(g);
 assert(s(g).pact&&!s(g).southOpen&&!s(g).lichDefeated);
 reload(g);assert(s(g).pact);
 surface(g);action(g,'lastwatch-crew-alda','betray');
 const roster=g.world.lastwatchBattle.enemies;
 assert(roster.some(e=>e.name==='Renn Vale')&&!roster.some(e=>e.name==='Mira Dorn'));
 assert(g.world.lastwatchGates.north&&!g.world.lastwatchGates.south);
 resetLastwatchOnWipe(g);reload(g);
 assert(g.world.lastwatchBattle?.enemies.length===roster.length&&!s(g).ending);
 kill(g,g.world.lastwatchBattle.enemies);
 assert(s(g).ending==='lich'&&s(g).southOpen&&!s(g).lichDefeated&&!hasPendingBossReward(g.player,LASTWATCH_LICH));
 reload(g);
 assert(g.world.lastwatchGates.north&&g.world.lastwatchGates.south);
 assert(obj(g,'lastwatch-crew-renn').depleted&&!obj(g,'lastwatch-undead-sentry').depleted&&!g.world.lastwatchBattle);
 assert.equal(g.player.quests.completed[LASTWATCH_QUEST].resolutionId,'lich');
}
const force=player();force.story.flags.bellwade={bridgeHow:'force',bridgeOpen:true,tavin:'killed',dischargeStopped:true};
assert(!lastwatchPactEligible(force));
console.log('PASS Gravecaller and Bellwade cull pact, force exclusion, decline, optional casualty, Renn, betrayal wipe, reload, and undead occupation without lich loot');

{
 const g=game(),guest=player('gravecaller','acolyte');
 Object.assign(guest,{slot:2,playerNumber:2,active:true,joined:true,questOwner:g.player});
 g.player.coop={players:[guest]};
 place(g,point(74,142),guest);
 action(g,'lastwatch-crew-renn','admit',guest);
 assert.equal(g.partyEntryReady.initiator,guest);assert(!answerPartyEntry(g,guest,false));
 assert(!s(g).admitted&&!g.world.lastwatchGates.north);
 action(g,'lastwatch-crew-renn','admit',guest);
 answerPartyEntry(g,guest,true);assert(answerPartyEntry(g,g.player,true));
 place(g,point(74,151));guest.networkDisconnected=true;updateLastwatch(g,35);
 assert(g.world.lastwatchGates.north&&!g.world.lastwatchBattle,
  'a passage remains open while the party is divided and a disconnected guest is on the north side');
 guest.networkDisconnected=false;
 cross(g);courtyard(g,['supplies','stairs'],0);
 assert.deepEqual(s(g).support,{supplies:true,stairs:true});
 action(g,'lastwatch-crew-alda','brief',guest);
 place(g,point(87,166));place(g,point(86,166),guest);
 assert(!enterDungeon(g,obj(g,'thornrootDungeonEntrance')));
 answerPartyEntry(g,guest,true);assert(answerPartyEntry(g,g.player,true));
 assert(g.world.mode==='dungeon'&&isActorPositionPassable(g.world,guest.x,guest.y,12));
 for(let i=1;i<3;i++){
  const down=g.world.objects.find(o=>o.kind==='dungeonStairs'&&o.direction==='down');
  place(g,{x:down.x,y:down.y});
  transitionDungeonFloor(g,down);
  answerPartyEntry(g,guest,true);assert(answerPartyEntry(g,g.player,true));
 }
 place(g,g.world.lastwatchVault.anchor,guest);place(g,g.world.lastwatchVault.anchor);
 updateLastwatch(g);
 talk(g,'lastwatch-vault-lich',guest);choose(g,'terms');choose(g,'pact');finishLine(g);
 assert.equal(g.partyEntryReady.initiator,guest);
 assert(!answerPartyEntry(g,g.player,false));assert(!s(g).pact);
 talk(g,'lastwatch-vault-lich',guest);choose(g,'terms');choose(g,'pact');finishLine(g);
 answerPartyEntry(g,guest,true);assert(answerPartyEntry(g,g.player,true));
 assert(s(g).pact&&!guest.story.flags.lastwatch?.pact);
}
console.log('PASS P2 admission, votes and decline, two-lane coordination, shared crypt transitions and host-owned pact');

for(const [classId,ability,range,weapon] of [
 ['oathkeeper','oathkeeperOathStrike',42,'oathkeepersMace'],
 ['fellhunter','fellhunterThrowingDaggers',150,'hunterBow'],
 ['gravecaller','gravecallerSummonLich',84,null]
]){
 const g=game(classId);
 g.player.story.flags.lastwatch={started:true,admitted:true,courtyardCleared:true,briefed:true};
 descend(g);action(g,'lastwatch-vault-lich','fightLich');
 const actor=g.player,w=g.world,boss=w.lastwatchBattle.boss;
 actor.skillState.combat.level=12;
 for(const skill of Object.values(actor.skillState.skills))skill.level=12;
 if(weapon)actor.equipment.weapon=weapon;
 migratePlayer(actor);actor.spiritAwakened=true;
 unlockActiveAbility(actor,ability,{autoAssignEmpty:false});
 // These runs isolate outgoing weapon, projectile, and summon damage while
 // allowing the boss to run its normal attack and reanimation cycle.
 actor.invulnerableUntil=performance.now()/1000+120;
 const dt=.05,zero=performance.now()/1000;
 let casts=0;
 for(let i=1;i<=1600&&boss.hp>0;i++){
  const now=zero+i*dt;
  if(i%8===1){
   const p={x:boss.x-range,y:boss.y};
   if(isActorPositionPassable(w,p.x,p.y,12))place(g,p);
   actor.spirit=actor.maxSpirit;
   if(classId!=='gravecaller'||!actor.summons.some(e=>e.hp>0)){
    if(useAbility(ability,actor,w,g.log,now,{hasAim:true,combatAimX:1,combatAimY:0}))casts++;
   }
  }
  updateCombat(actor,w,{},dt,now,g.log);
  updateSummons(dt,actor,w,g.log,now);
  updateEnemies(dt,actor,w,g.log,now,g);
  updateLastwatch(g,dt);
 }
 if(!s(g).lichDefeated&&boss.hp<=0)updateEnemies(dt,actor,w,g.log,zero+90,g);
 assert(casts&&s(g).lichDefeated,JSON.stringify({classId,casts,hp:boss.hp,log:g.logs.slice(-6)}));
}
console.log('PASS native melee, projectiles and summon damage each complete the lich fight in controlled damage fixtures');
