import assert from 'node:assert/strict';
import {fixture} from './benchmark-oathkeeper-identity.mjs';
import {getSinMeter,getSubclassCombatState,onSubclassKill,onSubclassDamaged,mitigateSubclassDamage} from '../src/subclassCombat.js';
import {getCombatTechniqueState} from '../src/combatExpansion.js';
import {actorPresentation} from '../src/onlinePresentation.js';
import {normalizeProfileSave} from '../src/saveProfiles.js';
import {sanitizeForSave} from '../src/gameSave.js';
import {resolveSubclassAbility} from '../src/subclassVariants.js';
import {selectAbilityMorph} from '../src/abilityMorphSystem.js';
import {updateAbilityInput,updateCombat} from '../src/combat.js';
import {applyAbilityCharge,getAbilityChargeTime} from '../src/chargeSystem.js';
import {applyAbilityMastery} from '../src/abilityMasterySystem.js';
import {abilityScaling,abilitySummary} from '../src/uiInformation.js';
import {getTauntTarget} from '../src/tankTaunt.js';

const strike='oathkeeperOathStrike',leap='oathkeeperDivineLeap',swords='oathkeeperHallowedBlades',heavenbreaker='oathkeeperHeavenbreakerJudgment';
const run=(c,duration)=>{for(let t=0;t<duration;t+=.025)c.tick();};
const sin=(c,enemy={kind:'roadlessBandit',hp:0})=>onSubclassKill(c.p,enemy,c.w,c.now());
const fill=(c,count=10)=>{for(let i=0;i<count;i++)sin(c);};
const formation=c=>getCombatTechniqueState(c.p)?.statuses.oathBlades;
function test(name,fn){fn();console.log('PASS '+name);}

test('Sinful earns Sin from its owner’s real killing blows on non-undead foes',()=>{
 const c=fixture([strike],'sinner'),ally=fixture([strike],'sinner');
 c.p.coop={players:[ally.p]};
 assert.equal(getSinMeter(c.p),0);
 for(const kind of ['gravebound','wraith','veyrWraith','hollowling','gravePriest','skeletonKnight'])sin(c,{kind,hp:0});
 for(const flags of [{vampire:true},{friendly:true},{trainingDummy:true},{rewardSuppressed:true},{summonedByBoss:true}])sin(c,{kind:'bandit',hp:0,...flags});
 onSubclassDamaged(c.p,40,c.w.enemies[0],c.w,c.now());
 assert.equal(getSinMeter(c.p),0);
 c.w.enemies[0].hp=1;
 assert(c.cast());assert.equal(c.w.enemies[0].hp,0);assert.equal(getSinMeter(c.p),1);
 sin(c,c.w.enemies[0]);assert.equal(getSinMeter(c.p),1,'duplicate death callback');
 assert.equal(getSinMeter(ally.p),0,'co-op ally has a separate meter');
 fill(c,20);run(c,10);assert.equal(getSinMeter(c.p),10);
 const presentation=actorPresentation(c.p,new Map([[c.p,'actor:host']]));
 assert.equal(presentation.sin,10);
 assert.equal(getSinMeter({networkPresentation:presentation}),10);
 const loaded=normalizeProfileSave(sanitizeForSave(c.p));
 assert.equal(loaded.abilityMorphs[strike],'sinner');assert.equal(getSinMeter(loaded),0);
 assert.equal(resolveSubclassAbility(loaded,strike).subclassName,'Sinful');
 updateCombat(c.p,{...c.w},{},.025,c.now(),()=>{});assert.equal(getSinMeter(c.p),10);
 c.p.hp=0;c.tick();assert.equal(getSinMeter(c.p),0);
 assert.equal(getSinMeter(fixture([strike],'holyknight').p),null);
});

test('Full Sin increases damage and actual melee and channel coverage',()=>{
 for(const [ability,edge] of [[strike,142],['oathkeeperLitanyOfIron',159]]){
  const measure=(family,stacks)=>{
   const c=fixture([ability],family,2);
   c.w.enemies[1].x=c.p.x+edge;c.w.enemies[1].y=c.p.y;
   fill(c,stacks);assert(c.cast());if(ability!==strike)run(c,.6);
   return c.w.enemies.map(e=>e.maxHp-e.hp);
  };
  const base=measure('sinner',0),full=measure('sinner',10);
  assert(base[0]>0&&full[0]>base[0]*1.35,ability);
  assert.equal(base[1],0);assert(full[1]>0,ability);
  assert.deepEqual(measure('holyknight',10),measure('holyknight',0));
 }
});

test('Gravecleaver, Heavenbreaker and Requiem spend every stack once for damage',()=>{
 for(const [id,original] of [[strike,false],[heavenbreaker,true],[heavenbreaker,false]]){
  const measure=stacks=>{
   const c=fixture(original?[id,strike]:[id],'sinner');
   if(original)assert(selectAbilityMorph(c.p,id,'base',c.now()).ok);
   fill(c,stacks);
   const spirit=c.p.spirit;c.p.spirit=0;
   assert(!c.cast());assert.equal(getSinMeter(c.p),stacks,'Rejected casts leave Sin intact');
   c.p.spirit=spirit;
   assert(c.cast());assert.equal(getSinMeter(c.p),0,'Accepted casts empty Sin immediately');
   if(id===heavenbreaker&&!original){
    assert.equal(c.damage(),0,'Requiem still waits for its warning');
    fill(c,2);run(c,.7);assert.equal(getSinMeter(c.p),2,'The pending blast leaves newly earned Sin intact');
   }
   return c.damage();
  };
  const base=measure(0),half=measure(5),full=measure(10);
  assert(base>0);assert(Math.abs(half/base-1.6)<.06);assert(Math.abs(full/base-2.2)<.06);
 }
 const holy=fixture([heavenbreaker,strike],'sinner');
 assert(selectAbilityMorph(holy.p,heavenbreaker,'holyknight',holy.now()).ok);
 fill(holy);assert(holy.cast());assert.equal(getSinMeter(holy.p),10,'Heavenfall keeps its Resolve rules');
 const lethal=fixture([strike],'sinner');fill(lethal);lethal.w.enemies[0].hp=1;
 assert(lethal.cast());assert.equal(getSinMeter(lethal.p),1,'A kill can refill Sin after the spend');
});

test('All three Sin spenders charge through the hotbar and blast in every direction',()=>{
 for(const [id,original,tapCost] of [[strike,false,16],[heavenbreaker,true,32],[heavenbreaker,false,32]]){
  const charge=full=>{
   const c=fixture(original?[id,strike]:[id],'sinner',5);
   if(original)assert(selectAbilityMorph(c.p,id,'base',c.now()).ok);
   const a=resolveSubclassAbility(c.p,id);
   assert.equal(a.cost,tapCost);
   const chargeTime=getAbilityChargeTime(c.p,a);
   const tap=applyAbilityMastery(c.p,a),effective=applyAbilityMastery(c.p,applyAbilityCharge(a,{level:full?2:0}));
   const [north,south,edge,behindWall,outside]=c.w.enemies;
   Object.assign(north,{x:400,y:355});Object.assign(south,{x:400,y:450});
   Object.assign(edge,{x:400+tap.range*1.18,y:400,radius:0});
   Object.assign(behindWall,{x:330,y:400});Object.assign(outside,{x:400,y:680});
   c.w.encounterBarriers=[{x:366,y:375,w:14,h:50}];
   const input={...c.input,ability0Pressed:true,ability0Held:true};
   // Three stacks are below the returning-sword threshold.
   fill(c,3);
   Object.assign(c.p,{spirit:tap.cost});
   assert(updateAbilityInput(c.p,c.w,input,0,c.now(),()=>{}));
   assert(c.p.abilityCharge?.blastRadius>0);assert.equal(getSinMeter(c.p),3);
   const release={...c.input,ability0Held:false,ability0Released:true};
   if(full){
    assert(!updateAbilityInput(c.p,c.w,release,chargeTime,c.now()+1,()=>{}),'Tap Spirit cannot pay for full charge');
    assert.equal(c.p.spirit,tap.cost);assert.equal(getSinMeter(c.p),3);assert.equal(c.damage(),0);
    assert(updateAbilityInput(c.p,c.w,input,0,c.now(),()=>{}));
   }
   c.p.spirit=c.p.maxSpirit;
   assert(updateAbilityInput(c.p,c.w,release,full?chargeTime:0,c.now(),()=>{}));
   assert.equal(c.p.maxSpirit-c.p.spirit,effective.cost);assert.equal(getSinMeter(c.p),0);
   if(id===heavenbreaker&&!original){
    assert.equal(c.damage(),0);c.p.y+=18;c.tick();
    assert.equal(c.w.effects.find(fx=>fx.geometry==='oathWarning')?.y,c.p.y,'The warning follows the caster');
    run(c,.65);
   }
   const reach=c.w.effects.find(fx=>fx.kind==='classMeleeReach');
   assert.deepEqual([reach?.x,reach?.y],[c.p.x,c.p.y]);assert.equal(reach.halfAngle,0);
   assert(north.hp<north.maxHp&&south.hp<south.maxHp,'The blast hits both sides of the caster');
   assert.equal(edge.hp<edge.maxHp,full,'Only a full charge reaches the edge target');
   assert.equal(behindWall.hp,behindWall.maxHp);assert.equal(outside.hp,outside.maxHp);
   return {radius:reach.radius,damage:north.maxHp-north.hp,cost:effective.cost};
  };
  const tap=charge(false),full=charge(true);
  assert(Math.abs(full.radius/tap.radius-1.3)<.001);
  assert(Math.abs(full.damage/tap.damage-1.5)<.06);
  assert(full.cost>tap.cost*1.4);
 }
});

test('Wraithstep detonates at the launch and the collision-checked landing',()=>{
 const c=fixture([leap],'sinner',4);
 const [departure,arrival,overlap,behindWall]=c.w.enemies;
 departure.x=365;arrival.x=588;overlap.x=490;behindWall.x=640;
 c.w.encounterBarriers=[{x:605,y:340,w:8,h:160}];
 assert(c.cast());assert(c.p.x>500&&c.p.x<605);
 assert(departure.hp<departure.maxHp&&arrival.hp<arrival.maxHp);
 assert.equal(overlap.maxHp-overlap.hp,arrival.maxHp-arrival.hp,'overlap takes the stronger blast once');
 assert.equal(behindWall.hp,behindWall.maxHp);
 assert.deepEqual(c.w.effects.filter(f=>f.geometry?.startsWith('wraith')).map(f=>[f.geometry,f.x]),[['wraithDeparture',400],['wraithArrival',c.p.x]]);
 const blocked=fixture([leap],'sinner');
 blocked.p.radius=10;blocked.w.encounterBarriers=[{x:412,y:350,w:32,h:100}];
 assert(!blocked.cast());assert.equal(blocked.damage(),0);assert(!blocked.w.effects.some(e=>e.geometry?.startsWith('wraith')));
});

test('Four overhead swords orbit, strike faster, and last 20 seconds',()=>{
 const c=fixture([swords],'sinner'),e=c.w.enemies.pop();fill(c);
 assert(c.cast());const f=formation(c);
 assert.equal(f.blades.length,4);assert.equal(f.until-c.now(),20);
 assert.equal(f.range,f.ability.range*1.35);
 assert.match(abilityScaling(resolveSubclassAbility(c.p,swords)),/20 seconds/);
 const x=f.blades[0].x;run(c,.25);assert.notEqual(f.blades[0].x,x);
 assert(f.blades.every(b=>b.y<c.p.y-55));c.w.enemies.push(e);
 const strikes=[];let hp=e.hp;
 while(c.now()<103){c.tick();if(e.hp<hp){hp=e.hp;strikes.push(c.now());}}
 assert(strikes.length>=4);assert(strikes[1]-strikes[0]<.7);
 run(c,16);assert.equal(formation(c),f);run(c,1.1);assert.equal(formation(c),undefined);
});

test('Reclaim scales with Sin without consuming it, and delayed warning uses the scaled radius',()=>{
 const healed=stacks=>{
  const c=fixture(['oathkeeperLastRite','oathkeeperJudgmentSmite'],'sinner',2);fill(c,stacks);
  const hp=c.p.hp=Math.floor(c.p.maxHp*.3);assert(c.cast());return {c,recovered:c.p.hp-hp};
 };
 const base=healed(0),{c,recovered}=healed(10);
 assert(Math.abs(recovered/base.recovered-.28/.18)<.04);assert.equal(getSinMeter(c.p),10);
 assert(c.cast(1));const pending=getSubclassCombatState(c.p).oath.pending[0];
 assert.equal(pending.a.subclassRadius,applyAbilityMastery(c.p,resolveSubclassAbility(c.p,'oathkeeperJudgmentSmite')).range*1.35);
 assert.equal(c.w.effects.find(f=>f.geometry==='oathWarning').radius,pending.a.subclassRadius);
 assert.equal(c.damage(),0);run(c,.4);assert(c.damage()>0);assert.equal(getSinMeter(c.p),10);
});

test('Charged Impaling Sentence follows the caster and taunts eligible targets only on impact',()=>{
 const id='oathkeeperJudgmentSmite',c=fixture([id],'sinner',5);fill(c,3);
 const [north,south,boss,behindWall,outside]=c.w.enemies;
 Object.assign(north,{x:400,y:410});Object.assign(south,{x:400,y:550});
 Object.assign(boss,{x:435,y:460,isBoss:true});Object.assign(behindWall,{x:480,y:460});Object.assign(outside,{x:165,y:460});
 c.w.encounterBarriers=[{x:455,y:435,w:5,h:60}];
 const a=resolveSubclassAbility(c.p,id),chargeTime=getAbilityChargeTime(c.p,a);
 assert(a.canCharge);assert(updateAbilityInput(c.p,c.w,{...c.input,ability0Pressed:true},0,c.now(),()=>{}));
 assert(updateAbilityInput(c.p,c.w,{...c.input,ability0Held:false,ability0Released:true},chargeTime,c.now(),()=>{}));
 assert.equal(getSinMeter(c.p),3);assert.equal(getTauntTarget(north,c.w,c.now()),null);
 c.p.y=460;c.tick();
 const warning=c.w.effects.find(f=>f.geometry==='oathWarning');
 assert.deepEqual([warning.x,warning.y],[400,460]);
 const base=applyAbilityMastery(c.p,a).range;
 assert(Math.abs(warning.radius/base-1.3*1.105)<.001);
 run(c,.4);
 for(const enemy of [north,south]){
  assert(enemy.hp<enemy.maxHp);assert.equal(getTauntTarget(enemy,c.w,c.now()),c.p);
 }
 assert(boss.hp<boss.maxHp);assert.equal(getTauntTarget(boss,c.w,c.now()),null);
 for(const enemy of [behindWall,outside]){
  assert.equal(enemy.hp,enemy.maxHp);assert.equal(getTauntTarget(enemy,c.w,c.now()),null);
 }
});

test('Reclaim restores only the caster, pulses for six seconds, and reduces incoming damage',()=>{
 const id='oathkeeperLastRite',c=fixture([id],'sinner');
 const ally={x:c.p.x,y:c.p.y,hp:10,maxHp:100};c.p.coop={players:[ally]};
 c.p.hp=Math.floor(c.p.maxHp*.2);
 assert.match(abilitySummary(resolveSubclassAbility(c.p,id)),/crimson aura lasts 6 seconds/i);
 const before=c.p.hp;assert(c.cast());const immediate=c.p.hp;
 assert(immediate>before);assert.equal(ally.hp,10);
 c.p.visualHitUntil=c.now()+10;
 assert.equal(mitigateSubclassDamage(c.p,null,100,c.now()),90);
 run(c,1.05);assert(c.p.hp>immediate);assert.equal(ally.hp,10);
 const pulse=c.p.hp-immediate;
 assert(actorPresentation(c.p,new Map([[c.p,'actor:host']])).subclassState.oath.reclaim.remaining>0);
 assert(!getSubclassCombatState(normalizeProfileSave(sanitizeForSave(c.p))));
 run(c,5);assert.equal(getSubclassCombatState(c.p)?.oath?.reclaim,null);
 assert.equal(c.p.hp-immediate,pulse*6);
 assert.equal(mitigateSubclassDamage(c.p,null,100,c.now()),100);
 const expired=c.p.hp;run(c,1);assert.equal(c.p.hp,expired);
});
