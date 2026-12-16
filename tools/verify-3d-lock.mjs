// The seeded checkpoint puts three Old Well enemies inside cycling distance.
import {fresh,saveKey} from '../3d/story.js';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const server=require('./pages-server.cjs');
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const browser=await chromium.launch({channel:'msedge'});
try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(/^(ERROR|SCRIPT ERROR|USER ERROR):/.test(m.text()))errors.push(m.text());});
  await page.goto('http://127.0.0.1:'+server.address().port+'/Runalis/');
  await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),
    [saveKey,{...fresh(),stage:'investigateOldWell',zone:'arena',position:[9,49,0]}]);
  await page.click('#runalis3DBtn');
  await page.locator('#hud').waitFor();
  const press=k=>page.keyboard.press(k);
  await press('F2');
  await page.locator('#allies span').waitFor();
  const foe=page.locator('#foe').locator(':scope > :first-child');
  const guest=page.locator('#allies');
  await press('[');
  await foe.filter({hasText:'◎'}).waitFor({timeout:5000});
  const first=await foe.textContent();
  assert.ok(!(await guest.textContent()).includes('◎'));
  await press(',');
  await guest.filter({hasText:'◎'}).waitFor({timeout:5000});
  const other=(await guest.textContent()).split('◎')[1].split('·')[0].trim();
  await press(']');
  await page.waitForFunction(n=>document.querySelector('#foe').firstElementChild.textContent!==n,first,{timeout:5000});
  assert.ok((await guest.textContent()).includes(other));
  assert.ok((await foe.textContent()).includes('◎'));
  await page.screenshot({path:'tmp/pages-verification/lock.png'});
  await press('[');
  await page.waitForFunction(()=>!document.querySelector('#foe').firstElementChild.textContent.includes('◎'),null,{timeout:5000});
  assert.ok((await guest.textContent()).includes(other));
  assert.deepEqual(errors,[]);
  console.log('PASS independent lock, guest lock, host cycle and release',first,other);
}finally{await browser.close();server.close();}
