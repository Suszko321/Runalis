import assert from 'node:assert/strict';
import {createPlayer,chooseClass,migratePlayer} from '../src/player.js';
import {getAbilityById} from '../src/data.js';
import {unlockActiveAbility,assignAbilityToSlot} from '../src/abilityLoadoutSystem.js';
import {getAbilityMastery} from '../src/abilityMasterySystem.js';
import {selectAbilityMorph} from '../src/abilityMorphSystem.js';
import {resolveSubclassAbility} from '../src/subclassVariants.js';
import {useAbility,updateSummons,updateCombat,updateEnemies} from '../src/combat.js';
import {applyTargetDamage} from '../src/enemyBehaviors.js';
import {getTauntTarget} from '../src/tankTaunt.js';
import {getAbilityIconPath} from '../src/combatTechniqueIcons.js';
import {wireClone,parseWire} from '../src/onlineProtocol.js';
import {beginFaeSpiritMotion,finishFaeSpiritMotion} from '../src/faeSpiritMotion.js';
import {getSubclassCombatState} from '../src/subclassCombat.js';
import {sanitizeForSave} from '../src/gameSave.js';
import {normalizeProfileSave} from '../src/saveProfiles.js';
import {abilitySummary,abilityScaling} from '../src/uiInformation.js';

const ids=['thornbinderSummonThornlings','thornbinderSummonElderThornbeast'];
let seconds=100;
const now=()=>seconds;
Object.defineProperty(performance,'now',{configurable:true,value:()=>seconds*1000});
const world=()=>({mode:'dungeon',width:32,height:24,tiles:Array.from({length:24},()=>Array.from({length:32},()=>({passable:true,biome:'grass'}))),enemies:[],objects:[],effects:[],drops:[]});
const actor=(id,morph='fae')=>{const p=createPlayer('Fae review');chooseClass(p,'thornbinder');
 for(const skill of Object.values(p.skillState.skills))skill.level=20;migratePlayer(p);
 Object.assign(p,{id:'fae-review',x:260,y:320,spiritAwakened:true,maxSpirit:1000,spirit:1000});
 unlockActiveAbility(p,id,{autoAssignEmpty:false});getAbilityMastery(p,id,true).level=20;assert.ok(assignAbilityToSlot(p,0,id).ok);
 if(morph)assert.ok(selectAbilityMorph(p,id,morph).ok);return p;};
const tick=(p,w,duration)=>{for(let i=1;i<=Math.ceil(duration*60);i++){seconds+=1/60;updateCombat(p,w,{},1/60,now(),()=>{});updateSummons(1/60,p,w,()=>{},now());}};
const test=(name,fn)=>{fn();console.log('PASS '+name);};
const spawn=(p,w)=>{assert.ok(useAbility(0,p,w,()=>{},now(),{combatAimX:1,combatAimY:0,hasAim:true}));return p.summons;};
for(const [index,id] of ids.entries()){
 test(`${id}: persistent Fae companions retain summon controls`,()=>{
  const p=actor(id),q=actor(id,null),w=world(),originalWorld=world();spawn(p,w);spawn(q,originalWorld);
  assert.equal(p.summons.length,index?1:3);assert.equal(p.summons.length,q.summons.length);
  for(let i=0;i<p.summons.length;i++){
   const a=p.summons[i],b=q.summons[i];assert.equal(a.kind,'thornbeast');assert.equal(a.summonMorph,'fae');assert.match(a.displayName,/^Fae /);
   assert.equal(a.evolutionStage,index?'elderThornbeast':'thornling');assert.equal(a.expiresAt,undefined);
   for(const key of ['maxHp','damage','speed','attackRate','attackRange','summonPath','thornlingRole']){
    if(index||key==='summonPath')assert.equal(a[key],b[key],key);
   }
  }
  if(!index){
   const [golem,fairy,hunter]=p.summons;
   assert.deepEqual(p.summons.map(s=>s.faeSpiritRole),['golem','fairy','hunter']);
   assert(golem.armour>hunter.armour&&golem.maxHp>hunter.maxHp&&hunter.maxHp>fairy.maxHp);
   assert(hunter.damage>golem.damage&&golem.damage>=fairy.damage);
  }
  tick(p,w,61);assert.equal(p.summons.length,index?1:3);
  const spirit=p.spirit;assert.ok(useAbility(0,p,w,()=>{},now()));assert.equal(p.spirit,spirit);
  tick(p,w,.05);assert.equal(p.summons.length,0);assert.equal(useAbility(0,p,w,()=>{},now()),false);
  const a=resolveSubclassAbility(p,id);assert.equal(a.summonType,'thornbeast');assert(a.cost<getAbilityById(id).cost);
  assert.match(abilitySummary(a,p),index?/wounded players receive healing/:/fairy heals and wards wounded allies/);assert.match(abilityScaling(a),/Summoning.*Warding/);
  if(!index){assert.equal(a.name,'Summon Fae Spirits');assert.notEqual(getAbilityIconPath(a),getAbilityIconPath(getAbilityById(id)));}
 });
 if(index)test(`${id}: targeted healing prioritizes an injured ally, falls back to the owner and stays quiet`,()=>{
  const p=actor(id),ally=actor(id),w=world();p.coop={players:[ally]};spawn(p,w);
  const floats=p.floatingTexts?.length||0;p.hp-=Math.min(20,p.maxHp-1);ally.hp-=10;const before=p.hp,allyBefore=ally.hp;
  tick(p,w,2.3);assert.equal(p.hp,before);assert(ally.hp>allyBefore);assert.equal(p.floatingTexts?.length||0,floats);
  const heals=w.effects.filter(e=>e.phase==='mend');assert.equal(heals.length,1);assert.ok(heals.every(e=>e.ttl<=.91));
  ally.hp=ally.maxHp;tick(p,w,3);assert(p.hp>before);
  p.hp=p.maxHp;w.effects=[];tick(p,w,5);assert.equal(p.hp,p.maxHp);assert.ok(!w.effects.some(e=>e.phase==='mend'));
  p.hp-=10;p.summons.forEach(s=>{s.hp=0;});const after=p.hp;tick(p,w,5);assert.equal(p.hp,after);assert.equal(p.summons.length,0);
 });
 test(`${id}: real attacks apply Faerie Fire with normal summon damage and boss-safe control`,()=>{
  for(const isBoss of [false,true]){
   const p=actor(id),w=world();spawn(p,w);const lead=p.summons[0];
   const e={id:'target',name:'Target',kind:'rat',x:lead.x+15,y:lead.y,hp:100000,maxHp:100000,radius:12,aggro:3,combatTargetKind:'summon',combatTargetId:lead.id,isBoss};w.enemies=[e];
   tick(p,w,3);assert.ok(e.hp<e.maxHp);assert.ok(e.subclassWeakenedUntil>now());assert.ok(w.effects.some(f=>f.geometry==='faerieFire'));
   assert.equal(e.verdantWound,undefined);assert.ok(getAbilityMastery(p,id).lifetimeDamage>0);
   assert.ok(getSubclassCombatState(p).afflictions.size<=64);if(isBoss)assert.ok(!e.rootUntil);else assert.ok(e.rootUntil>0);
  }
 });
 test(`${id}: saves retain the Fae body, source skill and passive healing`,()=>{
  const p=actor(id),w=world();spawn(p,w);const loaded=normalizeProfileSave(sanitizeForSave(p));migratePlayer(loaded);
  assert.equal(loaded.summons.length,index?1:3);loaded.summons.forEach(s=>{assert.equal(s.summonMorph,'fae');assert.equal(s.sourceAbilityId,id);});
  loaded.hp=Math.floor(loaded.maxHp*.72);const before=loaded.hp;tick(loaded,world(),5);assert.ok(loaded.hp>before);
 });
}
test('Fae pack and elder identities remain correct when both old evolution nodes are learned',()=>{
 for(const [index,id] of ids.entries()){const p=actor(id);p.skillTree.spent.warding_thornling_grove=1;p.skillTree.spent.warding_elder_beast=1;
  spawn(p,world());assert.equal(p.summons.length,index?1:3);assert.equal(p.summons[0].evolutionStage,index?'elderThornbeast':'thornling');}
});
test('terrain blocks companion damage and Faerie Fire through a wall',()=>{
 const p=actor(ids[1]),w=world();spawn(p,w);const s=p.summons[0];s.x=303;s.y=320;
 for(let y=0;y<w.height;y++)w.tiles[y][10].passable=false;
 const e={id:'wall-target',kind:'rat',x:340,y:320,hp:10000,maxHp:10000,radius:12,aggro:3,combatTargetKind:'summon',combatTargetId:s.id};w.enemies=[e];tick(p,w,.2);
 assert.equal(e.hp,e.maxHp);assert.equal(e.subclassWeakenedUntil,undefined);
});

test('the Golem taunts multiple engaged foes, absorbs damage, and the Hunter adapts when control changes',()=>{
 const p=actor(ids[0]),w=world();spawn(p,w);
 const [golem,fairy,hunter]=p.summons;
 Object.assign(golem,{x:320,y:320});Object.assign(fairy,{x:280,y:385});Object.assign(hunter,{x:300,y:355});
 const foe=(id,x,y,owner=p)=>({id,kind:'rat',x,y,hp:10000,maxHp:10000,radius:12,aggro:3,
  attackCooldown:90,combatTargetKind:owner===p?'player':'summon',combatTargetId:owner.id});
 const first=foe('first',347,320),second=foe('second',364,345,fairy),boss={...foe('boss',350,295),isBoss:true};
 w.enemies=[first,second,boss];tick(p,w,.12);
 assert.equal(getTauntTarget(first,w,now()),golem);assert.equal(getTauntTarget(second,w,now()),golem);
 assert.equal(getTauntTarget(boss,w,now()),null);
 updateEnemies(.016,p,w,()=>{},now());assert.equal(first.combatTargetKind,'summon');assert.equal(first.combatTargetId,golem.id);
 tick(p,w,.25);assert(hunter.faeSpiritMelee,'The Hunter closes while the Golem holds aggro');
 const frontline={x:golem.x,y:golem.y};
 golem.x+=220;tick(p,w,.03);assert(!hunter.faeSpiritMelee,'The Hunter switches to range when its tank is out of reach');
 Object.assign(golem,frontline);tick(p,w,.03);assert(hunter.faeSpiritMelee,'The Hunter closes again once its tank returns');
 assert(w.effects.some(fx=>fx.geometry==='faeSpiritStrike'));
 const unwarded=applyTargetDamage(first,golem,20,w,()=>{},{now:now()}).hpDamage;
 assert(unwarded>0&&unwarded<20,'Golem armour mitigates a real enemy hit');
 golem.hp=0;tick(p,w,.05);assert.equal(getTauntTarget(first,w,now()),null);
 Object.assign(first,{combatTargetKind:'summon',combatTargetId:hunter.id});
 const distance=Math.hypot(first.x-hunter.x,first.y-hunter.y);tick(p,w,.3);
 assert(!hunter.faeSpiritMelee&&hunter.attackRange>=90);
 assert(Math.hypot(first.x-hunter.x,first.y-hunter.y)>distance,'The Hunter disengages and creates firing distance');
 tick(p,w,1.25);assert(w.effects.some(fx=>fx.geometry==='faeSpiritBolt'),'The remaining spirits can use ranged attacks');
});

test('the Fairy shields its wounded Golem first and delivers healing to companions and co-op allies',()=>{
 const p=actor(ids[0]),partner=actor(ids[1]),w=world();p.coop={players:[partner]};spawn(p,w);
 const [golem,fairy,hunter]=p.summons;
 Object.assign(golem,{x:300,y:320,hp:golem.maxHp*.72,lastHitAt:now()});
 Object.assign(fairy,{x:260,y:337});Object.assign(hunter,{x:235,y:290});
 Object.assign(partner,{x:260,y:360,hp:partner.maxHp*.8});
 tick(p,w,.02);assert(golem.buffs.defense.faeSpiritWard);assert(!partner.buffs?.defense?.faeSpiritWard);
 const hit={x:golem.x+15,y:golem.y};
 const protectedDamage=applyTargetDamage(hit,golem,12,w,()=>{},{now:now()}).hpDamage;
 assert(protectedDamage<Math.ceil(12*(1-golem.armour/100)),'A ward mitigates a real enemy hit on a companion');
 const before=golem.hp;tick(p,w,1.2);assert(golem.hp>before,'Pink-gold healing flight can land on a companion');
 assert(w.effects.some(fx=>fx.phase==='mendArrival'&&fx.spiritMend));
 partner.hp=partner.maxHp*.42;const partnerHp=partner.hp;
 tick(p,w,3.1);assert(partner.hp>partnerHp,'The Fairy heals an injured co-op player');
 assert(!golem.buffs.defense,'The ward expires normally');
 const restored=normalizeProfileSave(sanitizeForSave(p));
 assert.deepEqual(restored.summons.map(s=>s.faeSpiritRole),['golem','fairy','hunter']);
 assert(!restored.summons.some(s=>s.buffs?.defense?.faeSpiritWard));
});

test('legacy Fae Thornlings upgrade once without replenishing casualties or changing IDs',()=>{
 const p=actor(ids[0],null),w=world();spawn(p,w);p.summons.pop();
 p.summons.forEach(s=>{s.summonMorph='fae';s.hp=s.maxHp*.5;});
 const idsBefore=p.summons.map(s=>s.id);
 assert(selectAbilityMorph(p,ids[0],'fae',now()).ok);
 tick(p,w,.05);assert.deepEqual(p.summons.map(s=>s.id),idsBefore);
 assert.deepEqual(p.summons.map(s=>s.faeSpiritRole),['golem','fairy']);
 const health=p.summons.map(s=>s.maxHp);
 tick(p,w,.05);assert.deepEqual(p.summons.map(s=>s.maxHp),health);
 assert.ok(p.summons.every(s=>Math.abs(s.hp/s.maxHp-.5)<.02));
});

test('a surviving Fairy wards the player, retreats and lands its secondary ranged attack',()=>{
 const p=actor(ids[0]),w=world();tick(p,w,.02);spawn(p,w);
 const [golem,fairy,hunter]=p.summons;golem.hp=hunter.hp=0;
 p.hp=p.maxHp*.73;Object.assign(fairy,{x:p.x+45,y:p.y});
 const e={id:'pressure',kind:'rat',x:fairy.x+10,y:fairy.y,radius:12,hp:10000,maxHp:10000,
  combatTargetKind:'summon',combatTargetId:fairy.id};
 w.enemies=[e];tick(p,w,.02);assert(p.buffs.defense?.faeSpiritWard);
 const distance=Math.hypot(fairy.x-e.x,fairy.y-e.y);tick(p,w,.35);
 assert(Math.hypot(fairy.x-e.x,fairy.y-e.y)>distance);
 tick(p,w,3.25);assert(e.hp<e.maxHp);assert(!p.buffs.defense?.faeSpiritWard);assert.deepEqual(p.summons,[fairy]);
});

test('ground spirits walk while following, hold their facing vertically, and plant their feet when stopped',()=>{
 const p=actor(ids[0]),w=world();spawn(p,w);
 const ground=p.summons.filter(s=>s.faeSpiritRole!=='fairy');
 Object.assign(p,{dirX:1,dirY:0});tick(p,w,1.5);
 for(const s of ground)assert.equal(s.faeSpiritPose.frame,0);
 const seen=ground.map(()=>new Set());
 for(let frame=0;frame<260;frame++){
  p.x+=2.5;tick(p,w,1/60);
  if(frame>20)ground.forEach((s,i)=>seen[i].add(s.faeSpiritPose.frame));
 }
 for(const frames of seen)assert.deepEqual([...frames].sort((a,b)=>a-b),[1,2,3]);
 tick(p,w,1);for(const s of ground)assert.equal(s.faeSpiritPose.frame,0);
 for(const s of ground){
  const facing=s.faeSpiritPose.facing;
  for(let i=0;i<24;i++){
   const before=beginFaeSpiritMotion(s,w);
   s.moving=true;s.dirX=i%2?.03:-.03;s.x+=s.dirX;s.y+=2.8;
   finishFaeSpiritMotion(s,before,1/60);assert.equal(s.faeSpiritPose.facing,facing);
  }
  const before=beginFaeSpiritMotion(s,w);s.x+=700;finishFaeSpiritMotion(s,before,1/60);
  assert.equal(s.faeSpiritPose.frame,0,'A recall should land on the idle sprite');
  const snapshot=parseWire(JSON.stringify(wireClone(s)));assert.deepEqual(snapshot.faeSpiritPose,s.faeSpiritPose);
  assert.equal(sanitizeForSave(s).faeSpiritPose,undefined);
 }
});

test('Fairy travels and hovers with complete original wing poses and resumes the loop after casting',()=>{
 const s={faeSpiritRole:'fairy',x:0,y:0,dirX:1,attackAnimationUntil:0},reference={...s},w={};
 const seen=new Set(),attacks=new Set();
 for(let i=0;i<180;i++){
  const before=beginFaeSpiritMotion(s,w),resting=beginFaeSpiritMotion(reference,w);
  s.moving=i<60||i>=120;s.dirX=i%2?.02:-.02;
  if(s.moving){s.x+=s.dirX;s.y+=2;}
  if(i===90)s.attackAnimationUntil=1;
  finishFaeSpiritMotion(s,before,1/60);finishFaeSpiritMotion(reference,resting,1/60);
  assert.equal(s.faeSpiritPose.facing,1);
  const frame=s.faeSpiritPose.frame;
  if(frame>=4)attacks.add(frame);
  else{seen.add(frame);assert.equal(frame,reference.faeSpiritPose.frame,'Movement and casting do not reset the hover cycle');}
 }
 assert.deepEqual([...seen].sort(),[0,1,2,3]);assert.deepEqual([...attacks],[4,5]);
 const before=beginFaeSpiritMotion(s,w),pose={...s.faeSpiritPose};
 finishFaeSpiritMotion(s,before,0);assert.deepEqual(s.faeSpiritPose,pose,'Paused simulation does not advance wings');
});

test('Fae spirits hold formation when a stationary owner turns to aim',()=>{
 const p=actor(ids[0]),w=world();spawn(p,w);tick(p,w,1.5);
 const start=p.summons.map(({x,y})=>({x,y}));
 let farthest=0;
 for(const [dirX,dirY] of [[-1,0],[0,-1],[1,0],[0,1]]){
  Object.assign(p,{dirX,dirY,isMoving:false});tick(p,w,.5);
  p.summons.forEach((s,i)=>{farthest=Math.max(farthest,Math.hypot(s.x-start[i].x,s.y-start[i].y));});
 }
 assert(farthest<3,`Stationary aiming made spirits travel ${farthest.toFixed(1)} units`);
});

test('Fae spirits match an owner’s steady pace without alternating between running and stopping',()=>{
 for(const speed of [45,205]){
  const p=actor(ids[0]),w=world();spawn(p,w);tick(p,w,1.5);
  const spirits=[...p.summons],stops=spirits.map(()=>0);
  for(let frame=0;frame<132;frame++){
   const previous=spirits.map(({x,y})=>({x,y}));
   Object.assign(p,{x:p.x+speed/60,dirX:-1,dirY:0,isMoving:true});tick(p,w,1/60);
   if(frame>=42)spirits.forEach((s,i)=>{if(Math.hypot(s.x-previous[i].x,s.y-previous[i].y)<speed/120)stops[i]++;});
  }
  assert(stops.every(count=>count<=2),`At ${speed} units/s the spirits stopped on ${stops} of 90 frames`);
  assert(spirits.find(s=>s.faeSpiritRole==='golem').x>p.x,'The formation faces movement even when the owner aims backward');
  tick(p,w,1.25);assert(spirits.filter(s=>s.faeSpiritRole!=='fairy').every(s=>s.faeSpiritPose.frame===0));
 }
});

test('The walking Golem clears its owner on shallow southeast and southwest routes, then returns to the idle slot',()=>{
 const clearance=[];
 for(const side of [-1,1])for(const slope of [.15,.3,.5])for(const speed of [45,130,205]){
  const p=actor(ids[0]),w=world(),length=Math.hypot(1,slope),dx=side/length,dy=slope/length;
  getAbilityMastery(p,ids[0],true).level=50;
  Object.assign(p,{x:512,y:320,dirX:dx,dirY:dy});
  assert(useAbility(0,p,w,()=>{},now(),{hasAim:true,combatAimX:dx,combatAimY:dy}));
  const [golem]=p.summons;tick(p,w,1.5);
  const idle={x:62*dx-20*dy,y:62*dy+20*dx};
  let closest=Infinity,frontFrames=0;
  for(let frame=0;frame<120;frame++){
   p.x+=dx*speed/60;p.y+=dy*speed/60;p.isMoving=true;tick(p,w,1/60);
   if(frame>=50&&golem.y-p.y>=2){closest=Math.min(closest,Math.abs(golem.x-p.x));frontFrames++;}
  }
  if(frontFrames)clearance.push({side,slope,speed,closest:+closest.toFixed(1),frontFrames});
  assert((golem.x-p.x)*dx+(golem.y-p.y)*dy>0,'Walking Golem remains in front of the travelling party');
  p.isMoving=false;tick(p,w,1.5);
  assert(Math.hypot(golem.x-p.x-idle.x,golem.y-p.y-idle.y)<5,`Stopping restores the same idle placement for ${side}/${slope}/${speed}`);
 }
 assert([-1,1].every(side=>clearance.some(sample=>sample.side===side)),'The fixture must cover foreground Golem frames on both walks');
 assert(clearance.every(sample=>sample.closest>=70),JSON.stringify(clearance));
});

test('all five mastery thresholds increase role strength and survive the host snapshot codec',()=>{
 let earlierWard=0,earlierDamage=0;
 for(const level of [1,5,10,20,50]){
  const p=actor(ids[0]),w=world();tick(p,w,.02);p.hp=p.maxHp;spawn(p,w);
  getAbilityMastery(p,ids[0],true).level=level;
  const [golem,fairy,hunter]=p.summons;
  Object.assign(golem,{x:305,y:320,hp:golem.maxHp*.72,lastHitAt:now()});
  Object.assign(fairy,{x:245,y:352});Object.assign(hunter,{x:313,y:337});
  const e={id:'target',kind:'rat',x:328,y:320,hp:100000,maxHp:100000,radius:12,aggro:3,combatTargetKind:'player',combatTargetId:p.id};
  w.enemies=[e];tick(p,w,.05);
  const ward=golem.buffs.defense.reduction,damage=e.maxHp-e.hp;
  assert(ward>earlierWard);assert(damage>=earlierDamage&&damage>0);
  earlierWard=ward;earlierDamage=damage;
  const remote=parseWire(JSON.stringify(p.summons.map(s=>wireClone(s))));
  assert.deepEqual(remote.map(s=>s.faeSpiritRole),['golem','fairy','hunter']);
  assert(remote.every(s=>s.summonVisualMastery===level));assert(remote[2].faeSpiritMelee);
 }
});
console.log('Fae summon verification complete.');
