import assert from 'node:assert/strict';
import {content} from '../3d/content.js';
import {resolve,worldMission,outdoors} from '../3d/campaign.js';
import {fresh,readSave,forage,make,loadout} from '../3d/story.js';

const {sites}=content.atlas;
assert.ok(sites.choirRavine.east<sites.zarynth.east);
assert.ok(sites.blackPinePass.east<sites.saintOrvane.east && sites.blackfenLanding.east<sites.saintOrvane.east);
for(const path of [{},{echoryn:'lastwatch',eastwatch:'blackfenLanding',domainRoad0:'unfinishedHour'},
    {bram:'forcePassage',domainRoad0:'forgottenOssuary'}]){
  const s={...fresh(),stage:'complete',zone:'road',position:[75,83,1],rewards:{renown:80,fieldRations:5}};
  for(let i=0;i<180;i++){
    const m=worldMission(s);
    assert.deepEqual(s.position,[75,83,1]);
    if(m.end) break;
    if(m.destination){
      assert.ok(!outdoors(m.area.id)||!outdoors(m.destination),m.name);
      if(outdoors(m.destination)) assert.ok(sites[m.exit],m.name);
    }
    if(outdoors(m.area.id) && m.area.id!=='town') assert.ok(sites[m.area.id],m.id);
    const key=m.destination?'travel':m.foe?'defeat':path[m.id]||m.required||m.options[0].id;
    assert.ok(resolve(s,m.id,key),m.id);
  }
  assert.ok(worldMission(s).end);
}
const s=fresh();
const hit=(id,t=1000)=>forage(s,id,t);
assert.ok(hit('nav-hearthmereFrontier-outpost'));
assert.equal(hit('nav-hearthmereFrontier-outpost'),false);
assert.ok(hit('outpostHerb1'));
assert.equal(hit('outpostHerb1'),false);
assert.equal(make(s,'bitterStew'),false);
assert.ok(hit('outpostReed1'));
assert.ok(make(s,'bitterStew'));
assert.ok(hit('outpostHerb1',47000));
assert.ok(hit('outpostHerb2',47000));
for(const id of ['gravecap-0','gravecap-1']) assert.ok(hit(id,47000));
assert.ok(make(s,'thornCharm'));
assert.equal(make(s,'thornCharm'),false);
const mob=Object.values(content.campaign.wilds).find(m=>m.loot==='boneShard');
assert.ok(hit(mob.id,48000));
assert.equal(hit(mob.id,48001),false);
for(const id of ['thornwoodReed-1','thornwoodReed-2']) assert.ok(hit(id,49000));
assert.ok(make(s,'roughLegwraps'));
const saved=readSave(JSON.stringify(s));
assert.equal(loadout(saved).maxSpirit,41);
assert.equal(loadout(saved).armour,1);
assert.equal(saved.pack.goods.bitterStew,1);
assert.throws(()=>readSave(JSON.stringify({...s,position:[2200,45,0]})));
assert.throws(()=>readSave(JSON.stringify({...s,pack:{goods:{bitterStew:-1},stones:[],timers:{}}})));
console.log('PASS physical surface destinations, branching campaign, persistent drops, recipes and equipment');
