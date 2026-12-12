import assert from 'node:assert/strict';
import {content} from '../3d/content.js';
import {fresh,readSave,choices,objectives,answer,defeat,inspect,loadout,saveKey} from '../3d/story.js';
import {PROFILE_KEY} from '../src/gameSave.js';

assert.notEqual(saveKey,PROFILE_KEY);
assert.throws(()=>readSave('bad'));
assert.throws(()=>readSave(JSON.stringify({...fresh(),stage:'bogus'})));
assert.throws(()=>readSave(JSON.stringify({...fresh(),kills:['madeUp']})));
assert.deepEqual(content.skills.map(s=>s.level),[2,3]);
assert.deepEqual(content.enemies.map(e=>e.id),content.quest.stages[5].objectives.filter(o=>o.enemyId).map(o=>o.enemyId));
assert.equal(content.clues.length,5);

for(const recipient of ['wardenMael','lightwardenCaelen']) {
  let state = fresh();
  function reload(){
    const copy = readSave(JSON.stringify(state));
    assert.deepEqual(copy,state);
    state = copy;
  }
  function speak(actor,...answers) {
    let id = objectives(state)[actor];
    for (const key of answers) {
      while (content.nodes[id]?.nextNodeId) id=content.nodes[id].nextNodeId;
      const option=choices(state,id).find(c=>c.id===key);
      assert(option,id+' has no available '+key);
      answer(state,option);
      reload();
      id=option.nextNodeId||id;
    }
  }
  assert(!choices(state,'maraMercyOpening').some(o=>o.id==='next'));
  speak('maraVell','who','where','caravan','next');
  speak('wardenMael','mara','continue','grateful','unknown','searching','noCoin','acceptAid');
  assert(!objectives(state).orrakaiWaterDistribution);
  speak('orrakaiWellStoresAttendant','collect');
  speak('orrakaiWaterDistribution','refugees');
  speak('orrakaiLowerGateGuard','record');
  speak('orrakaiSickVillager','deliver');
  speak('wardenMael','well','finish');
  speak('lightwardenCaelen','saved','thanks','payment','paid');
  assert.equal(state.stage,'investigateOldWell');
  assert.equal(inspect(state,'oldWellRedWax'),undefined);
  defeat(state,'oldWellLastDawnRitualist',10,56);
  defeat(state,'oldWellLastDawnRitualist',1,1);
  reload();
  assert.deepEqual(state.lantern,[10,56]);
  inspect(state,'oldWellBrokenLantern');
  assert.equal(inspect(state,'oldWellBrokenLantern'),undefined);
  for(const enemy of content.enemies) defeat(state,enemy.id,1,1);
  assert.equal(state.kills.length,3);
  for(const clue of content.clues){inspect(state,clue.id);reload();}
  assert.equal(state.stage,'returnOldWellEvidence');
  assert(loadout({...state,equipment:'ironwoodShield'}).stamina>loadout(state).stamina);
  assert(loadout({...state,equipment:'oathsteelMace'}).damage>loadout(state).damage);
  speak(recipient,recipient==='wardenMael'?'custody':'account');
  assert(!state.flags.includes('mercy.brokenLanternHeld'));
  assert(state.flags.includes(recipient==='wardenMael'?'mercy.lanternWithMael':'mercy.lanternWithCallworth'));
  speak('covenantHealingRite','watch');
  assert.equal(objectives(state).covenantHealingRite,'watch');
  state.flags.push('mercy.riteFinished');
  speak('act1MarkedVillager','record');
  speak('lightwardenCaelen','cooperate','returnHome');
  speak('maraVell','investigate','rest');
  assert.equal(state.stage,'complete');
  assert.deepEqual(state.rewards,{ashCoin:20,fieldRations:5,renown:80});
  assert.deepEqual(objectives(state),{});
  console.log('PASS 3D Mercy, '+recipient+' custody, duplicate kills and clues, gear and save round trips');
}
