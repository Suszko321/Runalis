import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { content } from '../3d/content.js';
import { fresh,saveKey } from '../3d/story.js';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const server=require('./pages-server.cjs');
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const browser=await chromium.launch({channel:'msedge',headless:true});
const p=await browser.newPage({viewport:{width:1280,height:800}});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
p.on('console',m=>{if(/^(ERROR|SCRIPT ERROR|USER ERROR):/.test(m.text()) && errors.length<5) errors.push(m.text());});
const press=key=>p.keyboard.press(key);
const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);
const wait=t=>p.waitForTimeout(t);
const shot=name=>p.screenshot({path:'tmp/pages-verification/3d-'+name+'.png'});
const ready=async()=>{await p.locator('#hud').waitFor();await wait(800);};
const status=async()=>console.log((await read()).position,await p.locator('#location').innerText(),await p.locator('#marker span').textContent(),errors);
async function go(site){
  await press('v');await p.locator('#survey').waitFor();
  await p.selectOption('#survey select',{label:site});
  await p.click('[data-map=go]');await wait(300);
  await press('f');await wait(240);
  await p.keyboard.down('Shift');await p.keyboard.down('w');
  let reached=false;
  try {
    for(let i=0;i<500;i++) {
      if(i%25===0)await status();
      assert.deepEqual(errors,[]);
      if(await p.locator('#marker').getAttribute('data-target')!=='pin'){reached=true;break;}
      await press('f');await wait(100);
    }
  } finally {await p.keyboard.up('w');await p.keyboard.up('Shift');}
  assert.ok(reached,site);
  await wait(450);await status();
}
try{
  await p.goto('http://127.0.0.1:'+server.address().port+'/Runalis/');
  const s={...fresh(),stage:'complete',zone:'road',kills:content.enemies.map(e=>e.id),clues:content.clues.map(c=>c.id),rewards:{renown:80,fieldRations:5}};
  if(process.argv.includes("east")) s.position=[1886,402,0];
  if(process.argv.includes('hunt')) s.position=[144,69.5,-Math.PI/2];
  if(process.argv.includes('camp')){
    s.position=[-7.3,37.8,1.5];
    s.pack={goods:{riverReed:1},stones:[],timers:{}};
  }
  await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[saveKey,s]);
  await p.click('#runalis3DBtn');await ready();
  if(process.argv.includes('hunt')){
    await p.locator('#foe').waitFor({timeout:6000});
    await press('f');await press('r');await wait(900);
    await press('q');await p.keyboard.down('j');
    for(let i=0;i<70 && !(await read()).pack?.goods.boneShard;i++) {
      await press('f');await wait(180);
    }
    await p.keyboard.up('j');
    assert.equal((await read()).pack.goods.boneShard,1);
    assert.equal((await read()).journey.events.length,0);
    await p.reload();await ready();await wait(1400);
    assert.equal(await p.locator('#foe').isVisible(),false);
    assert.deepEqual(errors,[]);
    console.log('PASS independent Gravebound, persistent drop, cooldown and intact journal');
  }else if(process.argv.includes('camp')){
    await p.locator('#collect').waitFor();
    if(/Campfire/.test(await p.locator('#collect').innerText())) {
      await p.keyboard.down('w');
      await p.waitForFunction(()=>document.querySelector('#collect').textContent.includes('Emberleaf'),null,{timeout:2500});
      await p.keyboard.up('w');
    }
    await shot('forage');
    await press('x');await wait(400);
    assert.equal((await read()).pack.goods.emberleaf,1);
    if(!await p.locator('#collect').isVisible()){
      await p.keyboard.down('s');await p.locator('#collect').waitFor({timeout:3000});await p.keyboard.up('s');
    }
    await p.click('#collect');
    await p.getByText(/Make Bitter Stew/).click({timeout:5000});
    await shot('camp');
    await p.reload();await ready();
    assert.deepEqual((await read()).pack.goods,{riverReed:0,emberleaf:0,bitterStew:1});
    assert.deepEqual(errors,[]);
    console.log('PASS gather at South Gate, craft at fire and reload');
  }else if(process.argv.includes('east')){
    await go('Zarynth · Trade Ward');await shot('east');
    await go('The Unfinished Hour');await shot('west');
    assert.equal((await read()).journey.events.length,0);
    console.log('PASS crossing the ravine in both directions');
  }else{
    await press('v');await p.locator('#survey').waitFor();
    await p.click('[data-map=all]');await shot('continent');
    await p.click('[data-map=clear]');
    await press('f');await wait(300);
    await p.keyboard.down('d');await p.keyboard.down('w');
    await p.locator('#collect').filter({hasText:/Nav Stone/}).waitFor({timeout:6000});
    await p.keyboard.up('w');await p.keyboard.up('d');
    await press('x');await wait(300);
    assert.equal((await read()).pack.stones.length,1);
    await go('Ashen Orchard');
    await shot('orchard-hike');
    await wait(3500);
    const before=await read();
    assert.equal(before.journey.events.length,0);
    assert.ok(before.position[0]>85);
    await p.reload();await ready();
    assert.deepEqual((await read()).position,before.position);
    assert.match(await p.locator('#location').innerText(),/Ashen Orchard/i);
    await go('Bellwade');
    await shot('bellwade-hike');
    assert.equal((await read()).journey.events.length,0);
    await go('Caravan Wreck');
    assert.equal((await read()).journey.events.length,0);
    console.log('PASS off-quest exploration, reload and return with no quest changes');
  }
} catch(e){await status();await shot('hike-failure');throw e;}
finally {await browser.close();server.close();}
