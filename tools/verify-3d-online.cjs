// Run with a local PeerServer from a disposable prefix. Never use public signalling here.
// npm install --prefix tmp/rtc-fixture peer@1.0.2 --ignore-scripts --no-audit --no-fund
const {PeerServer}=require('../tmp/rtc-fixture/node_modules/peer');
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const server=require('./pages-server.cjs');
const assert=require('node:assert/strict');
(async()=>{
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  const port=Number(process.env.PEER_PORT||18962);
  PeerServer({port,host:'127.0.0.1',path:'/signal'});
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
  const errors=[];
  async function page() {
    const p=await browser.newPage({viewport:{width:960,height:620}});
    p.on('console',m=>{if(/^(ERROR|SCRIPT ERROR|USER ERROR):|peerjs|WebRTC/i.test(m.text()))console.log(m.text().slice(0,230));});
    p.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});
    await p.addInitScript(port=>{window.RUNALIS_NETWORK_CONFIG={host:'127.0.0.1',port,secure:false,path:'/signal',config:{iceServers:[]}};},port);
    await p.goto('http://127.0.0.1:'+server.address().port+'/Runalis/3d/index.html');
    await p.locator('#creator [type=submit]').click();
    await p.locator('#hud').waitFor();
    return p;
  }
  const select=(p,text)=>p.locator('#choices button').filter({hasText:text}).click({timeout:6000});
  const key='runalis-3d-oathkeeper-v1';
  const read=p=>p.evaluate(k=>localStorage.getItem(k),key);
  const host=await page(),guest=await page();
  const start=await read(guest);
  try {
    for(const p of [host,guest]) {
      await p.keyboard.press('Escape');
      await select(p,'Co-op party');
    }
    await select(host,'Host online room');
    await host.locator('#roomCode').waitFor({timeout:10000});
    const code=await host.inputValue('#roomCode');
    await select(host,'Play');
    await select(guest,'Join online room');
    await guest.fill('#inviteCode',code);
    await select(guest,'Connect');
    await guest.waitForFunction(()=>document.querySelector('#relay').videoWidth>0,null,{timeout:15000});
    await host.locator('#allies span').waitFor({timeout:4000});
    await guest.keyboard.down('s');await guest.waitForTimeout(980);await guest.keyboard.up('s');
    await guest.keyboard.press('q');await guest.waitForTimeout(850);
    const stats=await guest.locator('#remoteStats').innerText();
    console.log(stats);
    assert.ok(/P2/.test(stats));
    assert.ok(Number(stats.match(/(\d+) spirit/)[1])<40);
    await guest.screenshot({path:'tmp/pages-verification/3d-remote.png'});
    await guest.keyboard.press('Escape');
    await select(guest,'Leave room');
    await host.locator('#allies span').waitFor({state:'detached',timeout:6500});
    assert.equal(await read(guest),start);
    assert.deepEqual(errors,[]);
    console.log('PASS localhost WebRTC data, video, guest skill, drop out and isolated save');
  } catch(e) {
    for(const p of [host,guest]) console.log((await p.locator('body').innerText()).slice(-490));
    throw e;
  } finally {await browser.close();server.close();}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1);});
