import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {fresh,saveKey} from '../3d/story.js';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const server=require('./pages-server.cjs');
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const browser=await chromium.launch({channel:'msedge',headless:true});
const mobile=process.argv.includes('touch');
const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:800},hasTouch:mobile,isMobile:mobile});
const errors=[];
p.on('console',m=>{if(/^(ERROR|SCRIPT ERROR|USER ERROR):/.test(m.text())){ if(errors.length<3) console.log(m.text());errors.push(m.text());}});
p.on('pageerror',e=>{console.log(e.message); errors.push(e.message);});
const press=key=>p.keyboard.press(key);
const wait=ms=>p.waitForTimeout(ms);
const shot=name=>p.screenshot({path:'tmp/pages-verification/3d-'+name+'.png'});
const read=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey);
const ready=async()=>{await p.locator('#hud').waitFor();await wait(650);};
const root='http://127.0.0.1:'+server.address().port+'/Runalis/';
try {
  await p.goto(root);
  if (!mobile) {
    const save={...fresh(),stage:'investigateOldWell',zone:'road',classId:'gravecaller'};
    await p.evaluate(([key,save])=>localStorage.setItem(key,JSON.stringify(save)),[saveKey,save]);
  }
  if (mobile) await p.locator('#homeScreenPrompt button').last().tap();
  await p.click('#runalis3DBtn');
  if(!mobile)await ready();
  if (mobile) {
    const tap=key=>p.locator('[data-action="'+key+'"]').tap();
    await p.locator('#creator').waitFor();
    await p.locator('#creator input').fill('Lyra');
    await p.locator('[name=classId]').selectOption('waverider');
    await p.locator('[name=path]').selectOption('cryomancer');
    await p.locator('[name=pact]').selectOption('seaNymph');
    await p.locator('[aria-label="Mantle 4"]').tap();
    await wait(560);
    await shot('creator');
    await p.locator('#creator [type=submit]').tap();
    await ready();
    const s=await read();
    assert.equal(s.name,'Lyra');
    assert.equal(s.appearance.dye,3);
    assert.equal(s.pact,'seaNymph');
    await tap('summon');
    await p.locator('#companion').filter({hasText:/Sea Nymph [0-9]/}).waitFor({timeout:5000});
    await tap('focus');await wait(300);
    await shot('mobile');
    await tap('use');
    await p.locator('#panel').waitFor();
    while (await p.locator('#panel').isVisible()) await p.locator('#choices button').first().tap();
    await wait(500);
    await tap('focus');await wait(250);
    const cdp=await p.context().newCDPSession(p);
    const at=async(selector,id)=>{
      const b=await p.locator(selector).boundingBox();
      return {x:b.x+b.width/2,y:b.y+b.height/2,id};
    };
    const stick=await at('#stick',1), guard=await at('[data-action=guard]',2);
    const event=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    await event('touchStart',[stick]);
    await event('touchStart',[stick,guard]);
    await event('touchMove',[{...stick,y:stick.y-45},guard]);
    await p.locator('#stance').filter({hasText:'Guard'}).waitFor({timeout:4000});
    await p.locator('#prompt').filter({hasText:'Downstairs'}).waitFor({timeout:6500});
    await event('touchEnd',[]);
    await tap('use');await wait(600);
    assert.equal((await read()).zone,'shop');
    await p.setViewportSize({width:390,height:844});await wait(700);
    await shot('portrait');
    console.log('PASS touch creation, pact, dialogue, simultaneous guard and walk, door, rotation');
  } else {
    await press('F2');await p.locator('#allies span').waitFor({timeout:6000});
    await press('r');
    await p.locator('#companion').filter({hasText:/Skeleton Henchman/}).waitFor({timeout:6000});
    await press('g');
    await p.locator('#allies').filter({hasText:/Lich/}).waitFor({timeout:6000});
    await shot('split');
    assert.match(await p.locator('#companion').textContent(),/Skeleton Henchman/);
    assert.match(await p.locator('#allies').textContent(),/Lich/);
    await p.keyboard.down('ArrowUp');await wait(920);await p.keyboard.up('ArrowUp');
    await wait(350);console.log(await p.locator('#allies').innerText());
    await p.locator('#choices button').filter({hasText:'Oathsteel Mace'}).click({timeout:11000});
    await wait(310);
    assert.equal((await read()).kills.length,1);
    await p.evaluate(()=>{
      window.pads=[null,1,2].map(i=>i&&({index:i,buttons:Array.from({length:16},(_,j)=>({pressed:j===9})),axes:[0,0,0,0]}));
      Object.defineProperty(navigator,'getGamepads',{value:()=>window.pads});
    });
    await p.locator('#allies span').nth(2).waitFor({timeout:6500});
    await wait(650);await shot('four');
    await p.evaluate(()=>window.pads=[]);
    await press('F2');await p.locator('#allies span').waitFor({state:'detached',timeout:6000});
    await wait(500);await shot('solo');
    assert.equal((await read()).classId,'gravecaller');
    console.log('PASS split, summons, extra simulated controllers, disconnect, keyboard leave');
  }
  assert.deepEqual(errors.slice(0,4),[]);
} catch(e) {
  console.log((await p.locator('body').innerText()).slice(-680));
  await shot(mobile?'touch-failure':'party-failure');
  throw e;
} finally {await browser.close();server.close();}
