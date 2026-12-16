// Packaged Edge integration. Start at an isolated journal checkpoint, then use only player inputs.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { play } from './verify-3d-campaign.mjs';
import { content } from '../3d/content.js';
import { worldMission as mission } from '../3d/campaign.js';
import { saveKey } from '../3d/story.js';
const require = createRequire(import.meta.url);
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const server=require('./pages-server.cjs');
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const browser=await chromium.launch({channel:'msedge',headless:true});
const p=await browser.newPage({viewport:{width:1280,height:800}});
const errors=[];
p.on('console',m=>{ if (/^(ERROR|SCRIPT ERROR|USER ERROR):/.test(m.text())) {console.error(m.text());errors.push(m.text());} });
p.on('pageerror',e=>errors.push(e.message));
const press=k=>p.keyboard.press(k);
const wait=t=>p.waitForTimeout(t);
const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);
const shot=id=>p.screenshot({path:'tmp/pages-verification/3d-'+id+'.png'});
const panel=p.locator('#panel');
const ready=async()=>{await p.locator('#hud').waitFor();await wait(480);};
async function walk(foe) {
  const dest=p.locator(foe?'#foe':'#prompt');
  const deadline=Date.now()+110000;
  await press('f');await wait(140);
  await p.keyboard.down('Shift'); await p.keyboard.down('w');
  try {
    while (!await dest.isVisible()) {
      assert.deepEqual(errors,[]);
      assert.ok(Date.now()<deadline,'Navigation timed out');
      await press('f');
      await wait(140);
    }
  } finally {await p.keyboard.up('w');await p.keyboard.up('Shift');}
  await wait(160);
}
async function step(policy) {
  const s=await read(),m=mission(s);
  console.log(m.area.id,m.id,m.name);
  await walk(m.foe);
  if (m.foe) {
    await press('f');
    if (m.role==='heart') {
      // Root hearts stay put. Walk into melee range instead of waiting for pursuit.
      await p.keyboard.down('w');
      try {
        for (let i=0;i<40 && await p.locator('#marker').isVisible();i++) {
          await press('f');await wait(90);
        }
        await wait(440);
      } finally {await p.keyboard.up('w');}
      await press('f');
    } else {await press('4');await wait(600);}
    await p.keyboard.down('j');
    try {
      for(let i=0;i<80 && (await read()).journey.events.length===s.journey.events.length;i++) {
        if (m.role==='heart' && i%8===4) {
          await p.keyboard.down('w');await wait(290);await p.keyboard.up('w');
        }
        await press('f'); await press('q');await wait(165);
        if (await panel.isVisible()) throw Error('Death');
      }
    } finally {await p.keyboard.up('j');}
  } else {
    const prompt=await p.locator('#prompt').innerText();
    console.log(prompt);
    await press('e');await wait(310);
    if (await panel.isVisible()) {
      const key=policy[m.id]||m.required;
      await press(String(key?m.options.findIndex(o=>o.id===key)+1:1));
      if (await panel.isVisible()) await press('1');
    } else if (!m.destination || !prompt.includes(m.name)) return;
  }
  await wait(270);
  const after=await read();
  assert.notDeepEqual(after.journey,s.journey,m.id);
  if(m.id==='orchardCustodian'){
    assert.ok(after.career.chests[m.id],'Custodian first-clear chest');
    await shot('custodian-cleared');
  }
  if (m.destination || after.journey.area!==s.journey.area) {
    await shot(after.journey.area);
    if (after.journey.area==='ashenOrchard') {
      await p.reload();await ready();
      assert.deepEqual((await read()).journey,after.journey);
    }
  }
}
try {
  const policy=JSON.parse(process.env.ROUTE||'{}');
  const start=process.argv[2]||'passage', stop=process.argv[3]||'end';
  const s=play(policy,start,process.env.HERO||'oathkeeper');
  if (['verified','aldaRusk'].includes(start)) {
    const site=content.atlas.sites[s.journey.area];
    s.position=[site.east+1.6,site.south+1.5,0];
    s.zone='road';
  }
  Object.assign(s,{equipment:'oathsteelMace',kills:content.enemies.map(e=>e.id),clues:content.clues.map(c=>c.id)});
  if(start==='passage') delete s.journey;
  await p.goto('http://127.0.0.1:'+server.address().port+'/Runalis/');
  await p.evaluate(([key,s])=>localStorage.setItem(key,JSON.stringify(s)),[saveKey,s]);
  await p.click('#runalis3DBtn');
  await ready();
  for(let i=0;i<180;i++) {
    if (mission(await read()).id===stop) break;
    await step(policy);
  }
  assert.equal(mission(await read()).id,stop);
  assert.deepEqual(errors,[]);
  console.log('PASS packaged expedition',start,stop);
} catch(e) {
  console.error((await read())?.position,errors.slice(0,3));console.error(await p.locator('body').innerText());
  await shot('expedition-failure');
  throw e;
} finally {await browser.close();server.close();}
