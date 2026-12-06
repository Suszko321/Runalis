import assert from 'node:assert/strict';
import {waveFixture} from './benchmark-waverider-identity.mjs';
import {updateAbilityInput} from '../src/combat.js';
import {sanitizeOnlineInput} from '../src/onlineProtocol.js';
import {getAbilityUseChargeProfile} from '../src/abilityChargeSystem.js';

const id='hydromancerWaterTorrent';
const test=(name,check)=>{check();console.log('PASS '+name);};
const setup=(count=1,rank='normal')=>waveFixture(id,'cryomancer',count,rank);
function hold(c){
  assert(updateAbilityInput(c.p,c.w,{ability0Pressed:true,ability0Held:true},0,c.now(),()=>{}));
  assert.equal(c.p.activeChannel?.mode,'hold');assert(!c.p.abilityCharge);
}
const advance=(c,seconds)=>{for(let elapsed=0;elapsed<seconds;elapsed+=.025)c.tick();};

test('Frost Beam acquires the nearest visible foe, slows it, and jumps on defeat or lost sight',()=>{
  const c=setup(4);const [far,near,next,shielded]=c.w.enemies;
  Object.assign(far,{x:610,y:400});Object.assign(near,{x:400,y:465});
  Object.assign(next,{x:305,y:400});Object.assign(shielded,{x:430,y:400,invulnerable:true});
  c.input.mouseAimActive=true;c.input.mouseWorldX=600;c.input.mouseWorldY=400;c.input.pointerSteering=false;
  hold(c);c.tick();
  assert(near.hp<near.maxHp&&near.slowTimer>0);
  assert.equal(far.hp,far.maxHp);assert.equal(shielded.hp,shielded.maxHp);
  assert(c.p.activeChannel.dirY>.99);
  near.hp=0;advance(c,.27);
  assert(next.hp<next.maxHp);assert(c.p.activeChannel.dirX<-.99);
  c.w.encounterBarriers=[{x:358,y:360,w:3,h:80}];advance(c,.27);
  assert(far.hp<far.maxHp);assert(c.p.activeChannel.dirX>.99);
  far.x=1000;c.w.encounterBarriers=[];c.tick();assert(c.p.activeChannel.dirX<-.99);
});

test('Directional inputs override a lock and neutral input reacquires automatically',()=>{
  const c=setup(3);const [east,west,north]=c.w.enemies;
  Object.assign(east,{x:460,y:400});Object.assign(west,{x:290,y:400});Object.assign(north,{x:400,y:260});
  hold(c);c.tick();assert(c.p.activeChannel.dirX>.99);
  c.input.moveX=-1;advance(c,.27);assert(west.hp<west.maxHp);assert(c.p.activeChannel.dirX<-.99);
  c.input.rightStickAimY=-1;advance(c,.27);assert(north.hp<north.maxHp);assert(c.p.activeChannel.dirY<-.99);
  Object.assign(c.input,{moveX:0,rightStickAimY:0,mouseAimActive:true,mouseWorldX:290,mouseWorldY:400,pointerSteering:true});
  c.tick();assert(c.p.activeChannel.dirX<-.99);
  c.input.pointerSteering=false;c.tick();assert(c.p.activeChannel.dirX>.99);
  Object.assign(c.input,{mobile:true,mouseWorldX:400,mouseWorldY:260});c.tick();assert(c.p.activeChannel.dirY<-.99);
  Object.assign(c.input,{mobile:false,mouseAimActive:false,...sanitizeOnlineInput({combatAimX:-1,directionalAimActive:false}),ability0Held:true});
  c.tick();assert(c.p.activeChannel.dirX>.99,'Cached remote aim cannot mask auto targeting');
  c.input.directionalAimActive=true;c.tick();assert(c.p.activeChannel.dirX<-.99,'Remote input can steer explicitly');
});

test('Walls clip the manual beam and the channel pays Spirit and stops on release or depletion',()=>{
  const c=setup();const [enemy]=c.w.enemies;
  c.input.moveX=1;c.w.encounterBarriers=[{x:443,y:368,w:2,h:64}];
  assert.equal(c.a().name,'Frost Beam');assert.equal(c.a().costType,'spirit');
  assert.equal(getAbilityUseChargeProfile(c.p,id).maxCharges,1);
  const original=waveFixture(id,'base');assert(original.a().canCharge&&!original.a().frostBeam);
  const sunken=waveFixture(id,'sunken');assert(sunken.a().canCharge&&!sunken.a().frostBeam);
  const before=c.p.spirit;hold(c);const startup=c.p.spirit;
  assert(startup<before);advance(c,.7);assert(c.p.spirit<startup);
  assert.equal(enemy.hp,enemy.maxHp);assert(c.p.activeChannel.frostBeamLength>40&&c.p.activeChannel.frostBeamLength<43);
  c.input.ability0Held=false;c.input.ability0Released=true;c.tick();assert(!c.p.activeChannel);
  c.refresh();c.input.ability0Held=true;c.input.ability0Released=false;hold(c);c.p.spirit=0;
  advance(c,.3);assert(!c.p.activeChannel);
});

test('Sustained beam damage builds paced Chill without freezing bosses',()=>{
  for(const rank of ['normal','boss']){
    const c=setup(1,rank);const [enemy]=c.w.enemies;hold(c);advance(c,1.25);
    const entry=c.state().afflictions.get(enemy).effects.get('cryomancer');
    assert(enemy.slowTimer>0&&entry.brittleUntil>c.now());
    assert.equal(enemy.subclassFrozenUntil>c.now(),rank==='normal');
  }
});
