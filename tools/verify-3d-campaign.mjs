import assert from 'node:assert/strict';
import { mission, resolve, eat } from '../3d/campaign.js';
import { fresh,readSave,loadout } from '../3d/story.js';
import { content } from '../3d/content.js';

export function play(policy={},until='end',classId='oathkeeper') {
  let s={...fresh(),classId,stage:'complete',rewards:{fieldRations:5,renown:80}};
  for (let i=0;i<170;i++) {
    const m=mission(s);
    assert.ok(m.name && m.title,m.id);
    if (m.id===until) return s;
    if (m.destination) {
      assert.ok(resolve(s,m.id,'travel'));
      continue;
    }
    if (!m.foe) assert.ok(m.text,m.id);
    const key = m.foe ? 'defeat' : policy[m.id] || m.required || m.options[0].id;
    if (m.required) assert.equal(resolve(s,m.id,m.options.find(o=>o.id!==m.required).id),false);
    assert.ok(resolve(s,m.id,key),m.id);
    assert.equal(resolve(s,m.id,key),false);
    s=readSave(JSON.stringify(s));
  }
  assert.fail('expedition did not finish');
}

for (const policy of [{},{echoryn:'lastwatch',eastwatch:'blackfenLanding',copperPipe:'eastwatch',domainRoad0:'unfinishedHour',act2Sluice:'divert'},
    {bram:'forcePassage',domainRoad0:'forgottenOssuary',act2Sluice:'seal','act2-lastStandBastion-keeper':'duel',
      'act2-forgottenOssuary-keeper':'duel','act2-unfinishedHour-keeper':'duel'}]) {
  const s=play(policy);
  const ids=s.journey.events.map(([id])=>id);
  assert.equal(ids.includes('lastwatchSepulchralLich'),policy.echoryn==='lastwatch');
  assert.equal(ids.includes('verified'),!policy.echoryn&&!policy.bram);
  assert.equal(ids.includes('eastValve'),policy.act2Sluice==='divert');
  assert.equal(ids.includes('eddaShore'),!policy.copperPipe);
  assert.equal(s.rewards.fieldRations,policy.bram?45:37);
  assert.equal(s.rewards.pilgrimRoadPermit,1);
  assert.equal(s.rewards.renown,800+Object.values(content.campaign.act2).reduce((n,q)=>n+q.rewards.xp.renown,0));
  assert.ok(s.flags.includes('act2.reportsRead'));
  assert.equal(s.journey.relics.length,3);
  assert.ok(ids.indexOf('severedCauseway')<ids.indexOf('concordantGate'));
  s.journey.events.splice(3,1);
  assert.throws(()=>mission(s),/checkpoint/);
}
for (const [classId,c] of Object.entries(content.classes)) {
  assert.equal(c.skills.length,2);
  for (const subclassId of c.paths) {
    const saved=readSave(JSON.stringify({...fresh(),classId,subclassId}));
    assert.ok(loadout(saved).damage>0 && loadout(saved).speed>0);
  }
}
assert.throws(()=>readSave(JSON.stringify({...fresh(),subclassId:'fae'})));
for (const id of ['thornbinder','oathkeeper','fellhunter']) {
  const s=play({maera:'wardPlan'},'pilgrimCrossing',id);
  assert.equal(s.journey.events.some(([key])=>key==='withdraw'),id!=='fellhunter');
  assert.equal(s.journey.events.some(([key])=>key==='tavin'),id==='fellhunter');
}
for (const [maera,outcome] of [['pass','killed'],['wardPlan','spared']]) {
  const {journey}=play({verified:'trace',maera},'pilgrimCrossing');
  const log=Object.fromEntries(journey.events);
  assert.equal(log['order-dispatch'],'record');
  assert.equal(log.lysaVenn,'defeat');
  assert.equal(log['reportLysa'+outcome],'reportLysa');
}
assert.equal(resolve(play({echoryn:'lastwatch'},'aldaRusk'),'aldaRusk','listen'),false);
for(const lichTerms of ['pact','decline']){
  const {journey}=play({echoryn:'lastwatch',aldaRusk:'listen',lich:'terms',lichTerms},'mireHound','gravecaller');
  assert.equal(journey.events.filter(([id])=>id.startsWith('lastwatch-crew-')).length,lichTerms==='pact'?5:0);
  assert.equal(journey.events.some(([id])=>id==='lastwatchSepulchralLich'),lichTerms==='decline');
}
const stock=play({},'act2Vara');
while (eat(stock)) assert.ok(stock.rewards.fieldRations>=8);
assert.equal(stock.rewards.fieldRations,8);
assert.ok(resolve(stock,'act2Vara','pledge'));
assert.equal(stock.rewards.fieldRations,0);
console.log('3D campaign routes, trials, decisions, rewards and reload passed');
