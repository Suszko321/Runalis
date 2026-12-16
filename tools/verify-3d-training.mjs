import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {fresh,readSave} from '../3d/story.js';
import {actor,cleanInput} from '../3d/party.js';
import {content} from '../3d/content.js';
import {getMasteryBonuses} from "../src/abilityMasterySystem.js";
import {refinement,assign,catalogue,enroll,hotbar,learned,mastery,morph,morphOptions,points,practice,purchase,train,valid,xp} from '../3d/career.js';
const fixtures=[];
for(const id in content.limits)for(const level of [1,5,10,19,20,29,30,50,100]){
  const expected=getMasteryBonuses({abilityMastery:{[id]:{level,xp:0}}},id);
  for(const [key,value] of Object.entries(refinement(id,level)))assert(Math.abs(expected[key]-value)<1e-12,id+' '+key);
}
let branches=0;
for(const [classId,c] of Object.entries(content.classes)){
  const find=id=>c.branches.find(n=>n.id===id);
  function create(subclassId){
    const s=enroll({...fresh(),classId,subclassId},true);
    xp(s,2e6);
    return s;
  }
  function buy(s,node){
    if(learned(s,node.id))return;
    for(const id of node.requirementMode==='any'?node.requires.slice(0,1):node.requires)buy(s,id===c.root.id?c.root:find(id));
    const before=points(s);
    assert(node===c.root?train(s,node.id):purchase(s,node),node.id);
    assert.equal(points(s),before-node.cost);
    assert(!purchase(s,node));
    if(node.choiceGroup)for(const other of c.branches.filter(n=>n.choiceGroup===node.choiceGroup))assert(!purchase(s,other));
  }
  for(const node of c.branches){
    const hero=create(null);
    assert(!purchase(hero,node));
    buy(hero,node);
    assert(valid(readSave(JSON.stringify(hero))));
    branches++;
  }
  const expert=create(null),first=c.core[0].id;
  const focused=c.branches.find(n=>n.expertise?.family===c.paths[0]);
  buy(expert,focused);
  assign(expert,0,first);
  assert.equal(hotbar(expert)[0].scale,content.expertise.outside);
  practice(expert,20000,{[first]:10});
  assert(morph(expert,first,c.paths[0]));
  assert.equal(hotbar(expert)[0].scale,content.expertise.aligned*refinement(first,mastery(expert,first).level).damage);
  const guest=create(null);
  assert.deepEqual(mastery(guest,first),{level:1,xp:0});
  assert(!morph(guest,first,c.paths[0]));
  assert.equal(hotbar(expert)[0].scale,content.expertise.aligned*refinement(first,mastery(expert,first).level).damage);
  assert.equal(valid({...guest,career:{...guest.career,nodes:['unknown']}}),false);
  for(const start of [null,...c.paths]){
    const s=create(start),id=c.core[0].id;
    const choices=morphOptions(s,id);
    assert.equal(choices.length,3);
    assert(!morph(s,id,choices[1].id));
    assert(assign(s,0,id));
    practice(s,2000,{[id]:100});
    assert.equal(mastery(s,id).level,5);
    assert(morph(s,id,choices[1].id));
    assert(!morph(s,id,choices[2].id));
    practice(s,20000,{[id]:100});
    assert(morph(s,id,choices[2].id));
    assert.equal(hotbar(readSave(JSON.stringify(s)))[0].form,choices[2].id);
    assert.equal(catalogue(s)[1].form,start||'base');
    const broken=structuredClone(s);
    broken.career.mastery[id].level=1;
    assert(!valid(broken));
    for(const a of content.forms[start||classId]){
      const hero=create(start);
      if(a.node)buy(hero,a.node===c.root.id?c.root:find(a.node));
      assert(assign(hero,0,a.id));
      const model=actor(readSave(JSON.stringify(hero)));
      assert.equal(model.skills[0].id,a.id);
      assert.equal(model.skills[0].index,a.index);
      fixtures.push(model);
    }
  }
}
console.log('PASS',branches,'branches, prerequisite chains, exclusivity, per-skill mastery and save validation');
mkdirSync('tmp',{recursive:true});
writeFileSync('tmp/training.json',JSON.stringify({input:cleanInput(),fixtures}));
const {status,stdout:output,stderr}=spawnSync(process.env.GODOT||'godot',['--headless','--path','3d/game','--script','../../tools/verify-3d-training.gd'],{timeout:60000,encoding:'utf8'});
assert.equal(status,0,stderr);
assert.doesNotMatch(stderr,/ERROR:|Failed|No cast/);
assert(output.includes('PASS'));
console.log(output);

