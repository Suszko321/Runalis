import assert from 'node:assert/strict';
import {createPlayer,chooseClass,migratePlayer} from '../src/player.js';
import {spendSkillTreeNode,canSpendSkillTreeNode,respecSkillTree,selectWaveriderCorePact} from '../src/skillTreeSystem.js';
import {unlockActiveAbility,assignAbilityToSlot,normalizeAbilityManagementState} from '../src/abilityLoadoutSystem.js';
import {getAbilityMorphOptions,selectAbilityMorph,getSelectedAbilityMorph} from '../src/abilityMorphSystem.js';
import {getAbilityMastery} from '../src/abilityMasterySystem.js';
import {useAbility,updateCombat,updateSummons} from '../src/combat.js';
import {applyTargetDamage} from '../src/enemyBehaviors.js';
import {getSunkenPressureState,updateSunkenPressure} from '../src/sunkenPressureSystem.js';
import {summonTactics} from '../src/summonPositioning.js';
import {getAbilityById} from '../src/data.js';
import {getAbilityUseChargeProfile} from '../src/abilityChargeSystem.js';
import {summonEvolutionPresentation,SUMMON_VISUAL_MILESTONES} from '../src/summonEvolution.js';
import {normalizeProfileSave} from '../src/saveProfiles.js';
import {sanitizeForSave} from '../src/gameSave.js';
import {WAVERIDER_SUMMONS} from '../src/waveriderSummonData.js';

const {reefGolem:reef,seaNymph:nymph}=WAVERIDER_SUMMONS;
let now=100;
Object.defineProperty(globalThis,'performance',{value:{now:()=>now*1000},configurable:true});
const aim={combatAimX:1,combatAimY:0,hasAim:true};
const tiles=Array.from({length:40},()=>Array.from({length:40},()=>({passable:true,biome:'grass'})));
const world=()=>({mode:'dungeon',width:40,height:40,tiles,objects:[],effects:[],enemies:[],drops:[]});
const enemy=(x,y)=>({id:'target',name:'Target',kind:'rat',x,y,hp:10000,maxHp:10000,radius:11,aggro:3});
const logs=[];
const log=m=>logs.push(m);
function actor(classId='waverider'){
  const p=createPlayer('Reef review');chooseClass(p,classId);
  p.skillState.combat.level=40;
  for(const skill of Object.values(p.skillState.skills))skill.level=40;
  migratePlayer(p);Object.assign(p,{id:'waver',x:420,y:420,dirX:1,dirY:0,gold:20,spiritAwakened:true,spirit:1000,maxSpirit:1000});
  p.hp=p.maxHp;
  return p;
}
function learn(p,spec){
  for(const node of ['hydromancy_root','hydromancy_torrent_initiate','hydromancy_flow_discipline']){
    if(p.skillTree.spent[node])continue;
    const result=spendSkillTreeNode(p,node);assert(result.ok,`${node}: ${result.reason}`);
  }
  if(!p.knownAbilities.includes(spec.id))assert(selectWaveriderCorePact(p,spec.id,now).ok);
  assert(assignAbilityToSlot(p,0,spec.id).ok);
}
function cast(p,w){assert(useAbility(0,p,w,log,now,aim),logs.at(-1));}
function ready(p,w,spec,morph){
  learn(p,spec);getAbilityMastery(p,spec.id,true).level=10;
  assert(selectAbilityMorph(p,spec.id,morph,now).ok);
  cast(p,w);
  return p.summons[0];
}

for(const [spec,other] of [[reef,nymph],[nymph,reef]]){
  const p=actor();
  learn(p,spec);
  assert(!canSpendSkillTreeNode(p,other.node).ok);
  assert(!spendSkillTreeNode(p,other.node).ok);
  assert(!unlockActiveAbility(p,other.id));
  p.knownAbilities.push(other.id);p.loadout.abilitySlots[1]=other.id;
  normalizeAbilityManagementState(p);
  assert(!p.knownAbilities.includes(other.id));assert(!p.loadout.abilitySlots.includes(other.id));
  assert.equal(getAbilityUseChargeProfile(p,getAbilityById(spec.id)).eligible,false);
  assert.deepEqual(getAbilityMorphOptions(p,spec.id).map(m=>[m.id,m.requiredMastery]),[['base',1],['sunken',5],['cryomancer',10]]);
  assert(!selectAbilityMorph(p,spec.id,'sunken',now).ok);
  const w=world();cast(p,w);
  const saved=normalizeProfileSave(sanitizeForSave(p));
  assert(saved.knownAbilities.includes(spec.id));assert(!saved.knownAbilities.includes(other.id));assert.equal(saved.loadout.abilitySlots[0],spec.id);
  assert(!selectWaveriderCorePact(p,other.id,now).ok);
  assert(respecSkillTree(p).ok);assert.equal(p.summons.length,1);assert(p.knownAbilities.includes(spec.id));
  cast(p,w);
  updateSummons(0,p,w,log,now);
  assert(!p.summons.length);assert(!selectWaveriderCorePact(p,other.id,now).ok);
  now+=30;
  learn(p,other);assert(p.knownAbilities.includes(other.id));
}
{
  const corrupted=actor();learn(corrupted,nymph);
  corrupted.skillTree.version=19;
  delete corrupted.skillTree.waveriderSummonPact;
  delete corrupted.skillTree.earnedWaveriderPact;
  corrupted.skillTree.spent[reef.node]=1;corrupted.knownAbilities.push(reef.id);
  const repaired=normalizeProfileSave(sanitizeForSave(corrupted));
  assert(!repaired.skillTree.spent[reef.node]&&!repaired.skillTree.spent[nymph.node]);
  assert(repaired.knownAbilities.includes(reef.id)&&!repaired.knownAbilities.includes(nymph.id));
}
assert(!selectWaveriderCorePact(actor('gravecaller'),reef.id).ok);
console.log('PASS exclusive free Core pacts, direct unlock and slot guards, morph mastery gates, respec and profile ownership');

for(const morph of ['base','sunken','cryomancer']){
  const p=actor(),w=world(),s=ready(p,w,reef,morph);
  assert(!summonTactics(s).ranged);assert(s.armour>=23);
  assert(!selectAbilityMorph(p,reef.id,morph==='sunken'?'cryomancer':'sunken',now).ok);
  for(const [tier,level] of SUMMON_VISUAL_MILESTONES.entries()){
    getAbilityMastery(p,reef.id).level=level;
    updateSummons(0,p,w,log,now);
    assert.equal(summonEvolutionPresentation(s,p).tier,tier);
  }
  const roundTrip=normalizeProfileSave(sanitizeForSave(p));
  assert.equal(getSelectedAbilityMorph(roundTrip,reef.id),morph==='base'?null:morph);
  assert.equal(roundTrip.summons[0].summonVisualMastery,50);
  const max=s.maxHp,damage=s.damage,startId=s.id;
  if(morph==='base'){
    applyTargetDamage(enemy(s.x+20,s.y),s,max*4,w,log,{now,rootPlayer:p});
    assert.equal(p.summons.filter(child=>child.reefFragment).length,2,'a lethal hit creates both fragments before saving');
  }else{s.hp=0;s.dead=true;s.alive=false;}
  updateSummons(0,p,w,log,now);
  assert.equal(p.summons.length,2);
  assert.equal(p.cooldowns[reef.id],undefined,'cooldown waits for the living group');
  for(const child of p.summons){
    assert(child.reefFragment&&child.id.startsWith(startId));assert(child.maxHp<max&&child.damage<damage);
    assert.equal(child.summonMorph,morph);assert.equal(child.summonVisualTier,4);
  }
  const savedPair=normalizeProfileSave(sanitizeForSave(p));
  assert(savedPair.summons.every(child=>child.reefFragment&&child.summonVisualTier===4));
  const child=p.summons[0];child.attackCooldown=0;
  const foe=enemy(child.x+22,child.y);w.enemies=[foe];
  updateSummons(0,p,w,log,now);
  assert(foe.hp<foe.maxHp);assert.equal(foe.targetSummonId,child.id);
  if(morph==='sunken'){
    assert(getSunkenPressureState(p)?.targets.has(foe));
    let tick=0;updateSunkenPressure(p,w,now+.55,(_e,value)=>tick+=value,()=>{});assert(tick>0);
  }
  if(morph==='cryomancer')assert(foe.slowTimer>0);
  child.hp=0;child.alive=false;updateSummons(0,p,w,log,now);assert.equal(p.summons.length,1);
  p.summons[0].hp=0;updateSummons(0,p,w,log,now);assert.equal(p.summons.length,0);
  assert(Number.isFinite(p.cooldowns[reef.id]));assert(!useAbility(0,p,w,log,now,aim));
  now+=30;cast(p,w);cast(p,w);updateSummons(0,p,w,log,now);assert(!p.summons.length,'dismissal cannot split');
}
{
  const p=actor(),w=world();learn(p,reef);
  p.summons=Array.from({length:7},(_,i)=>({id:`other-${i}`,kind:'wolf',hp:10,maxHp:10,alive:true}));
  assert(!useAbility(0,p,w,log,now,aim));assert.match(logs.at(-1),/two companion spaces/);
}
console.log('PASS Reef Golem frontline, one bounded split, fragment morphs, group cooldowns, save progression and clean dismissal');

for(const morph of ['base','sunken','cryomancer']){
  const p=actor(),w=world(),s=ready(p,w,nymph,morph);
  assert(summonTactics(s).ranged);
  for(const [tier,level] of SUMMON_VISUAL_MILESTONES.entries()){
    getAbilityMastery(p,nymph.id).level=level;
    updateSummons(0,p,w,log,now);
    assert.equal(summonEvolutionPresentation(s,p).tier,tier);
  }
  const saved=normalizeProfileSave(sanitizeForSave(p));
  assert.equal(saved.summons[0].summonVisualTier,4);
  assert.equal(getSelectedAbilityMorph(saved,nymph.id),morph==='base'?null:morph);
  const ally={...actor(),id:'ally',x:s.x+30,y:s.y,hp:4,maxHp:120,summons:[]};
  const alliedSummon={id:'ally-summon',kind:'wolf',kindTag:'summon',alive:true,x:s.x+45,y:s.y,hp:85,maxHp:85};
  ally.summons.push(alliedSummon);p.coop={players:[ally]};
  const foe=enemy(s.x+130,s.y);w.enemies=[foe];
  updateSummons(0,p,w,log,now);
  assert(ally.hp>4);assert.equal(foe.hp,foe.maxHp,'healing takes precedence over offense');
  assert(!(s.nymphFrostCooldown>0),'healing does not trigger Frostbloom');
  ally.hp=ally.maxHp;ally.buffs={bubbleWard:{until:now+12,flatAbsorb:9}};
  p.buffs={bubbleWard:{until:now+12,flatAbsorb:9}};
  s.attackCooldown=0;updateSummons(0,p,w,log,now);
  assert(alliedSummon.buffs?.bubbleWard?.flatAbsorb>0,'wards extend to an allied summon');
  assert.equal(foe.hp,foe.maxHp,'shielding takes precedence over offense');
  const shield=alliedSummon.buffs.bubbleWard.flatAbsorb;
  const shielded=applyTargetDamage(foe,alliedSummon,shield+6,w,log,{now});
  assert.equal(shielded.hpDamage,6,'the summoned ally absorbs real incoming damage');
  const loadedAlly=normalizeProfileSave(ally);
  assert(!loadedAlly.summons[0].buffs?.bubbleWard&&alliedSummon.buffs.bubbleWard,'profile normalization clears temporary wards without mutating the live ally');
  s.attackCooldown=0;updateSummons(0,p,w,log,now);
  assert(foe.hp<foe.maxHp);assert(w.effects.some(f=>f.kind==='waveriderSummonBolt'));
  if(morph==='sunken'){
    const hp=foe.hp;
    assert(getSunkenPressureState(p)?.targets.has(foe));
    now+=.65;updateCombat(p,w,aim,0,now,log);assert(foe.hp<hp,'the existing Sunken update delivers the burn');
  }
  if(morph==='cryomancer')assert(foe.slowTimer>0);
  const close=enemy(s.x+25,s.y);w.enemies=[close];const before=s.x;
  updateSummons(.12,p,w,log,now);assert(s.x<before,'ranged companion retreats from a nearby foe');
}
console.log('PASS Sea Nymph triage, allied summons, priority casts, ranged evasion and both offensive morphs');

{
  const p=actor(),w=world(),s=ready(p,w,nymph,'cryomancer');
  Object.assign(s,{x:400,y:400,attackCooldown:0});
  p.buffs={bubbleWard:{until:now+100,flatAbsorb:10}};
  const foe={...enemy(560,400),id:'primary',slowTimer:8};
  const nearby={...enemy(580,410),id:'nearby'};
  const elite={...enemy(575,380),id:'elite',eliteModifier:'armoured'};
  const boss={...enemy(580,370),id:'boss',isBoss:true};
  const excluded=[
    {...enemy(651,400),id:'outside'},
    {...enemy(640,400),id:'blocked'},
    {...enemy(580,420),id:'friendly',friendly:true},
    {...enemy(580,420),id:'dormant',arenaDormant:true},
    {...enemy(580,420),id:'invulnerable',invulnerable:true},
    {...enemy(580,420),id:'temporary-immunity',invulnerableUntil:now+100},
    {...enemy(580,420),id:'transforming',veyreignTransform:0},
    {...enemy(580,420),id:'dead',dead:true},
    {...enemy(580,420),id:'removed',remove:true}
  ];
  w.encounterBarriers=[{x:608,y:388,w:12,h:24}];
  w.enemies=[foe,nearby,elite,boss,...excluded];
  const bursts=()=>w.effects.filter(f=>f.subclassId==='cryomancer'&&f.geometry==='burst');
  updateSummons(0,p,w,log,now);
  assert.equal(bursts().length,1);
  assert.deepEqual([bursts()[0].x,bursts()[0].y,bursts()[0].radius],[560,400,90]);
  assert.equal(foe.slowTimer,8,'a stronger existing slow is preserved');
  assert.equal(nearby.slowTimer,3);assert.equal(nearby.hp,nearby.maxHp,'Frostbloom spreads control, not an extra damage award');
  assert.equal(elite.slowTimer,3*.58);assert.equal(boss.slowTimer,3*.28);
  for(const target of excluded)assert(!(target.slowTimer>0),`${target.id} must not be chilled by the area burst`);
  assert.equal(s.nymphFrostCooldown,7);
  const saved=normalizeProfileSave(sanitizeForSave(p));
  assert.equal(saved.summons[0].nymphFrostCooldown,7,'remaining relative cooldown survives reload');
  const reloadedWorld=world();reloadedWorld.enemies=[{...enemy(560,400),id:'reload-target'}];
  saved.buffs={bubbleWard:{until:now+100,flatAbsorb:10}};saved.summons[0].attackCooldown=0;
  updateSummons(0,saved,reloadedWorld,log,now);
  assert(!reloadedWorld.effects.some(f=>f.subclassId==='cryomancer'&&f.geometry==='burst'),'reloading cannot bypass the frost cooldown');
  updateSummons(0,p,w,log,now);assert.equal(s.nymphFrostCooldown,7,'zero simulation time cannot advance the cooldown');
  s.attackCooldown=0;nearby.slowTimer=0;now+=1;
  updateSummons(1,p,w,log,now);
  assert.equal(bursts().length,1);assert.equal(nearby.slowTimer,0,'ordinary bolts cannot bypass the frost cooldown');
  s.attackCooldown=0;now+=6;updateSummons(6,p,w,log,now);
  assert.equal(bursts().length,2);assert.equal(nearby.slowTimer,3,'area frost returns after seven simulation seconds');
  assert.match(getAbilityMorphOptions(p,nymph.id).find(m=>m.id==='cryomancer').ability.desc,/Frostbloom/);
}
console.log('PASS Glacial Frostbloom area slow, independent target resistance, walls and exclusions, support priority, cooldown and save');

for(const spec of [reef,nymph])for(const morph of ['base','sunken','cryomancer']){
  for(const [tier,level] of SUMMON_VISUAL_MILESTONES.entries()){
    if(level<({base:1,sunken:5,cryomancer:10})[morph])continue;
    const p=actor(),w=world(),s=ready(p,w,spec,morph);
    getAbilityMastery(p,spec.id).level=level;
    if(spec===nymph)p.buffs={bubbleWard:{until:now+3,flatAbsorb:10}};
    const foe=enemy(s.x+(spec===reef?22:145),s.y);w.enemies=[foe];
    updateSummons(0,p,w,log,now);
    assert.equal(s.summonVisualTier,tier);assert(foe.hp<foe.maxHp,`${spec.name}/${morph} at Mastery ${level} must attack`);
    assert.equal(!!getSunkenPressureState(p)?.targets.has(foe),morph==='sunken');
    assert.equal((foe.slowTimer||0)>0,morph==='cryomancer');
    assert.equal(w.effects.some(f=>f.subclassId==='cryomancer'&&f.geometry==='burst'),spec===nymph&&morph==='cryomancer');
  }
}
{
  const p=actor(),w=world();const s=ready(p,w,reef,'base');
  p.summons.push(...Array.from({length:6},(_,i)=>({id:`companion-${i}`,kind:'wolf',x:p.x+70,y:p.y+i*40,hp:10,maxHp:10,alive:true})));
  s.hp=0;s.alive=false;updateSummons(0,p,w,log,now);
  assert.equal(p.summons.length,8);assert.equal(p.summons.filter(a=>a.reefFragment).length,2);
  const owner=actor(),arena=world(),another=ready(owner,arena,reef,'base');
  another.hp=0;another.alive=false;owner.hp=0;updateSummons(0,owner,arena,log,now);
  assert.equal(owner.summons.length,0,'owner defeat does not create fragments');
}
console.log('PASS every reachable combat evolution and inherited morph, summon cap, and owner-death cleanup');
