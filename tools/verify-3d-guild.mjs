// No save seeding or simulated scene actions. Read frame telemetry for continuity assertions.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {content} from '../3d/content.js';
import {saveKey} from '../3d/story.js';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const server=require('./pages-server.cjs');
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const browser=await chromium.launch({channel:'msedge',headless:true});
const p=await browser.newPage({viewport:{width:1366,height:800}});
const errors=[];
p.on('console',m=>{if(/^(ERROR|SCRIPT ERROR|USER ERROR):/.test(m.text())&&errors.length<5){console.error(m.text());errors.push(m.text());}});
p.on('pageerror',e=>{console.error(e);errors.push(e.message);});
await p.addInitScript(()=>{
  Object.defineProperty(window,'chapter',{configurable:true,set(obj){
    const frame=obj.frame;
    obj.frame=raw=>{window.lastFrame=JSON.parse(raw);frame(raw);};
    Object.defineProperty(window,'chapter',{value:obj});
  }});
});
const press=k=>p.keyboard.press(k),wait=t=>p.waitForTimeout(t);
const select=label=>p.locator('#choices button').filter({hasText:label}).first().click({timeout:5500});
const wellFirst=process.argv.includes('--well-first');
const reconnect=process.argv.includes('--reconnect');
const shot=id=>p.screenshot({path:'tmp/pages-verification/'+(wellFirst?'well-first':reconnect?'reconnect':'guild')+'-'+id+'.png'});
const read=()=>p.evaluate(k=>[k,'runalis-3d-slot-2-v1'].map(key=>JSON.parse(localStorage.getItem(key))),saveKey);
const frame=()=>p.evaluate(()=>window.lastFrame);
const panel=p.locator('#panel');
async function create(name,id,path) {
  await p.locator('#creator input').fill(name);
  await p.selectOption('[name=classId]',id);
  if(path)await p.selectOption('[name=path]',path);
  await p.selectOption('[name=style]',path?'2':'0');
  await p.locator('[aria-label="Travel coat '+(path?5:2)+'"]').click();
  await p.locator('[aria-label="Mantle '+(path?4:1)+'"]').click();
  await wait(650);await shot(name);
  await p.click('#creator [type=submit]');await wait(800);
}
async function walk(target) {
  await press('f');await wait(200);
  const start=Date.now();
  let follow=false;
  await p.keyboard.down('w');
  try{
    while(Date.now()-start<37000) {
      const v=await frame();
      if(v.near && (!target||v.near===target) && !(reconnect && target==='guildBoard' && !v.guests.length && v.distance>1.22))return;
      if(v.guests[0]?.distance>2){
        await press('h');
        if (!follow)await p.keyboard.down('ArrowUp');
        follow=true;
      }else if(follow){follow=false;await p.keyboard.up('ArrowUp');}
      await press('f');await wait(120);
    }
    throw Error('Unreachable '+target);
  }finally{await p.keyboard.up('w');await p.keyboard.up('ArrowUp');await wait(260);}
}
async function interact(target,dialogue=true){
  await walk(target);
  const v=await frame();
  console.log('use',v.near,v.place,v.hp,v.guests[0]?.distance);
  await press('e');await wait(420);
  if(!dialogue)return;
  for(let i=0;i<45&&await panel.isVisible();i++)await press('1');
  await wait(280);
}
async function addGuest(createNew){
  await press('Escape');await select('Co-op party');
  if(createNew){await select('Create guest');await create('Bram','oathkeeper');}
  else{await select('Next guest');await select('Bram');}
  await select('Join on keyboard');
  await p.locator('#allies span').waitFor({timeout:6000});await wait(500);
}
async function equip(key,name){
  await press(key);await select('Equipment & supplies');await select(name);
  await select('Equip '+name);await press('Escape');await wait(340);
}
async function toggleGuest(joining){
  await press('F2');
  await p.waitForFunction(n=>window.lastFrame.guests.length===n,joining?1:0,{timeout:6000});
  await wait(260);
}
async function finishWell(){
  const keys=['w','ArrowUp','j','l'];
  const release=async()=>{for(const k of keys)await p.keyboard.up(k);};
  try{
    for(let i=0;i<300;i++){
      const v=await frame();
      if(await panel.isVisible()){
        await release();await select('Ironwood Shield');await wait(280);continue;
      }
      if((await read())[0].kills.length===3)break;
      if(i%15===0)console.log('well',v.target,v.distance,v.hp,v.guests[0].hp);
      await press('f');await press('h');
      if(v.distance>2.4 || !v.foe.name)await p.keyboard.down('w');else await p.keyboard.up('w');
      if(v.guests[0].distance>1)await p.keyboard.down('ArrowUp');else await p.keyboard.up('ArrowUp');
      if(v.foe.name){
        await p.keyboard.down('l');await p.keyboard.down('j');await press('q');await press('y');
        if(!v.hp)await press('i');
      }
      await wait(160);
    }
  }finally{await release();}
  assert.equal((await read())[0].kills.length,3);
  await shot('clear');
  for(let i=0;i<5;i++)await interact();
  assert.equal((await read())[0].stage,'returnOldWellEvidence');
  await interact('wardenMael');
  // Step around Mael's desk on the market side before heading north.
  await press('f');await wait(200);
  await p.keyboard.down('a');await wait(520);await p.keyboard.up('a');
  await interact('covenantHealingRite');
  await panel.waitFor({timeout:50000});
  for(let i=0;i<40&&await panel.isVisible();i++)await press('1');
  for(const id of ['lightwardenCaelen','retort','up','maraVell'])await interact(id);
  assert.equal((await read())[0].stage,'complete');
  await interact('down');await interact('shopDoor');
}
const contract='guild-hunt-roadlings';
try{
  await p.goto('http://127.0.0.1:'+server.address().port+'/Runalis/');
  await p.click('#runalis3DBtn');
  await create('Iris','thornbinder','fae');
  await addGuest(true);
  await shot('pair');
  for(const name of ['maraVell','down','shopDoor','wardenMael','orrakaiSickVillager','orrakaiWellStoresAttendant','orrakaiWaterDistribution','orrakaiLowerGateGuard','wardenMael','lightwardenCaelen'])await interact(name);
  if(wellFirst)await finishWell();
  await press('F6');await wait(450);
  if(reconnect)await toggleGuest(false);
  await interact('guildBoard',false);await select('Boots on Hollow Road');
  await select('Accept for Iris');
  if(reconnect){
    await select('Leave board');
    assert.equal((await read())[1].career.guild[contract],undefined);
    await toggleGuest(true);
    await press('e');await select('Boots on Hollow Road');
  }
  await select('Accept for Bram');await shot('board');await select('Leave board');
  await wait(550);
  await interact('guildClue',false);
  const before=await frame();
  await p.keyboard.down('ArrowRight');await wait(680);await p.keyboard.up('ArrowRight');
  const after=await frame();
  console.log('clue',before.px,before.pz,after.px,after.pz,before.guests[0].z,after.guests[0].z);
  assert.equal(after.yaw,before.yaw);assert.equal(after.px,before.px);assert.equal(after.pz,before.pz);
  assert.equal(after.guests[0].yaw,before.guests[0].yaw);
  assert.equal(after.guests[0].uid,before.guests[0].uid);
  assert.ok(Math.hypot(after.guests[0].x-before.guests[0].x,after.guests[0].z-before.guests[0].z)>.4);
  await shot('clue');
  await select('Follow the tracks');await wait(480);
  const start=Date.now();let moving=false;
  await p.keyboard.down('l');
  try{
    for(let i=0;Date.now()-start<90000;i++){
      const v=await frame();
      if(i%10===0)console.log('combat',v.target,v.distance,v.hp,v.foe.name,v.guests[0].hp,v.guests[0].distance,(await read()).map(s=>s.career.guild[contract].count));
      if(!v.hp && v.guests[0].revive){
        await p.keyboard.up('ArrowUp');moving=false;
        await press('i');await wait(330);continue;
      }
      if(v.target==='guildBoard'||v.target==='cart'||v.target==='orrakaiSouthGate')break;
      if(await panel.isVisible()){
        for(const k of ['w','ArrowUp','j','l'])await p.keyboard.up(k);
        moving=false;await press('1');await wait(250);await p.keyboard.down('l');continue;
      }
      await press('f');await press('h');
      const guestRange=Math.hypot(v.guests[0].x-v.tx,v.guests[0].z-v.tz);
      if(guestRange>2.2&&!moving){moving=true;await p.keyboard.down('ArrowUp');}
      if(guestRange<=2.2&&moving){moving=false;await p.keyboard.up('ArrowUp');}
      if(v.distance>2.8)await p.keyboard.down('w');else await p.keyboard.up('w');
      if(v.distance<3.2||v.foe.name){await press('y');await press('q');await p.keyboard.down('j');}
      if(i===12)await shot('combat');
      await wait(165);
    }
  }finally{for(const k of ['w','ArrowUp','j','l'])await p.keyboard.up(k);}
  const won=await read();
  console.log('results',won.map(s=>[s.level,s.career.guild[contract],s.career.bag]));
  for(const s of won){assert.equal(s.career.guild[contract].count,4);assert.ok(s.level>=4);}
  await wait(1350);await press('r');await press('t');
  await p.waitForFunction(()=>window.lastFrame.summons.includes('Forest Fairy'),null,{timeout:7500});await wait(540);await shot('spirits');
  assert.match((await frame()).summons,/Forest Fairy/);
  const finds=won.map(s=>content.items[s.career.bag[s.classId==='thornbinder'?3:4]]);
  await equip('F3',finds[0].name);await equip('F4',finds[1].name);
  await press('F3');await select('Core skills');await select('Learn Briar-Touched');await select('Thorn Lash');await select('Upgrade rank');
  await select('Thorn Lash');await select('Assign to 5');await press('Escape');await wait(450);
  await press('F4');await select('Core skills');await select('Learn Oathbound Vanguard');await press('Escape');await wait(450);
  await shot('gear');
  if(reconnect){
    const earned=(await read())[1].career;
    await toggleGuest(false);await toggleGuest(true);
    assert.deepEqual((await read())[1].career,earned);
    assert.equal((await frame()).guests[0].uid,earned.uid);
  }
  await interact('guildBoard',false);await select('Boots on Hollow Road');await select('Claim for Iris');await select('Claim for Bram');
  await shot('paid');await select('Leave board');await wait(430);
  const saved=await read();
  for(let i=0;i<2;i++){
    assert.equal(saved[i].career.gear[finds[i].slot],finds[i].id);
    assert.equal(saved[i].career.root,true);
  }
  assert.equal(saved[0].career.bar[4],'thornbinderThornLash');
  assert.equal(saved[0].career.ranks.thornbinderThornLash,2);
  assert.equal(saved[1].career.bar[0],'oathkeeperOathStrike');
  for(const s of saved){assert.equal(s.career.gold,16);assert.equal(s.career.renown,18);}
  await p.click('#return');await p.click('#runalis3DBtn');await p.locator('#hud').waitFor();await wait(650);
  await addGuest(false);
  const restored=await read();
  if(wellFirst)assert.equal(restored[0].stage,"complete");
  for(let i=0;i<2;i++){
    assert.deepEqual(saved[i].career,restored[i].career);
    assert.deepEqual(saved[i].appearance,restored[i].appearance);
  }
  await shot('rejoined');
  assert.deepEqual(errors,[]);console.log('PASS Fae and Oathkeeper party proof');
}catch(e){console.error(await frame(),await p.locator('body').innerText(),errors);await shot('failure');throw e;}
finally{await browser.close();server.close();}
