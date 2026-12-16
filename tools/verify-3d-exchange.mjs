import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {enroll} from '../3d/career.js';
import {saveKey,readSave,fresh} from '../3d/story.js';
import {content} from '../3d/content.js';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const server=require('./pages-server.cjs');
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const browser=await chromium.launch({channel:'msedge',headless:true});
const p=await browser.newPage({viewport:{width:1280,height:800}});
p.setDefaultTimeout(12000);
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
p.on('console',m=>{if(/^(ERROR|SCRIPT ERROR|USER ERROR):/.test(m.text()))errors.push(m.text());});
const key=k=>p.keyboard.press(k),wait=t=>p.waitForTimeout(t);
const guest='runalis-3d-slot-2-v1';
const read=async k=>readSave(await p.evaluate(k=>localStorage.getItem(k),k));
const pick=text=>p.locator('#choices button').filter({hasText:text}).click();
const blade=content.items.noviceBlade.name,robe=content.items.apprenticeRobe.name;
const start=async()=>{
  await p.locator('#hud').waitFor({timeout:60000});await wait(800);
  await key('Escape');await pick('Co-op party');await pick('Next guest');await pick('Bram');
  await pick('Join on keyboard');await p.locator('#allies span').waitFor();await wait(600);
};
try{
  const host=enroll({...fresh(),name:'Lina',stage:'complete',zone:'road',position:[8.6,9.6,0]});
  const other=enroll({...fresh(),name:'Bram'});
  other.career.gold=40;
  await p.goto('http://127.0.0.1:'+server.address().port+'/Runalis/');
  await p.evaluate(entries=>entries.forEach(([k,s])=>localStorage.setItem(k,JSON.stringify(s))),[[saveKey,host],[guest,other]]);
  await p.click('#runalis3DBtn');
  await start();
  const propose=async()=>{
    await p.locator('#prompt').filter({hasText:'Quartermaster'}).waitFor();
    await key('e');await pick('Trade with Bram');await pick('Offer '+blade);await pick('Lina gives');
    await p.locator('#speaker').filter({hasText:'Bram'}).waitFor();await wait(300);
  };
  await propose();await key('b');await p.locator('#panel').waitFor({state:'hidden'});
  assert.deepEqual((await read(guest)).career,other.career);
  await propose();await p.screenshot({path:'tmp/pages-verification/3d-trade.png'});
  await key('i');await pick('Serve Bram');await pick('Buy 3');await wait(300);await key('i');await pick('Leave');
  const a=await read(saveKey),b=await read(guest);
  assert.equal(a.career.bag.filter(x=>x==='apprenticeRobe').length,2);
  assert.equal(b.career.bag.filter(x=>x==='noviceBlade').length,2);
  assert.equal(a.career.gold,0);assert.equal(b.career.gold,22);assert.equal(b.pack.goods.ironScrap,3);
  await p.reload();await start();
  assert.deepEqual((await read(guest)).career,b.career);
  assert.deepEqual((await read(saveKey)).career,a.career);
  assert.deepEqual(errors,[]);
  console.log('PASS Orrakai counter, rejected trade, approved gear swap, guest purchase, save and rejoin',blade,robe);
} catch(e) {console.error((await p.locator('body').innerText()).slice(-900),errors.slice(0,4));throw e;}
finally{await browser.close();server.close();}
