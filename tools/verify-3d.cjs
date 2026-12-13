// RUNALIS_VERIFY_3D=1 node tools/verify-pages.cjs
// Continue the packaged 2D smoke in the very same tab. Never write a save or move an actor via script.
const path = require('node:path');
const assert = require('node:assert/strict');

module.exports = async function verifyChapter(page,out) {
  const errors = [];
  page.on('console', msg => {
    if (/^(ERROR|SCRIPT ERROR|USER ERROR):/.test(msg.text())) errors.push(msg.text());
  });
  const profile = () => page.evaluate(()=>localStorage.getItem('runalis-profiles-v7-slim-save'));
  const checkpoint = () => page.evaluate(()=>JSON.parse(localStorage.getItem('runalis-3d-oathkeeper-v1')));
  const before = await profile();
  assert(before);
  const press = key => page.keyboard.press(key);
  const wait = ms => page.waitForTimeout(ms);
  const shot = name => page.screenshot({path:path.join(out,name+'.png')});
  const panel = page.locator('#panel');
  const prompt = page.locator('#prompt');
  const ready = async () => {
    await page.waitForSelector('#hud',{timeout:30000});
    await wait(320);
  };
  async function walkUntil(selector,timeout=18000) {
    if (await page.locator(selector).isVisible()) return;
    const end = Date.now()+timeout;
    await press('f');
    await wait(110);
    await page.keyboard.down('w');
    try {
      while (!(await page.locator(selector).isVisible())) {
        if (Date.now()>end) throw Error('Could not reach '+selector);
        await press('f');
        await wait(130);
      }
    } finally { await page.keyboard.up('w'); }
    await wait(170);
  }
  async function interact(expected) {
    await walkUntil('#prompt:not([hidden])');
    const text = await prompt.innerText();
    console.log('Interact', text);
    if (expected) assert(text.includes(expected),text+' expected '+expected);
    await press('e');
    await wait(250);
  }
  async function dialogue() {
    await panel.waitFor({timeout:4000});
    for (let i=0;i<52 && await panel.isVisible();i++) await press('1');
    await panel.waitFor({state:'hidden',timeout:1200});
    await wait(250);
  }
  async function talk(expected) {
    await interact(expected);
    await dialogue();
  }
  async function fight(n) {
    await walkUntil('#foe:not([hidden])');
    await press('f');
    await press('4');
    await wait(680);
    await press('f');
    await press('q');
    await page.mouse.move(770,440);
    await page.mouse.down();
    try {
      for (let i=0;i<45 && (await checkpoint()).kills.length<n;i++) {
        await press('f');
        await wait(170);
      }
    } finally {await page.mouse.up();}
    assert((await checkpoint()).kills.length>=n,'Enemy still standing');
    await wait(200);
  }
  try {
    await page.click('#runalis3DBtn');
    await page.locator('#creator [type=submit]').click();
    await ready();
    assert(page.url().endsWith('/Runalis/3d/index.html'));
    await talk('Mara');
    await interact('Downstairs');
    await interact('South door');
    await talk('Mael');
    await talk('Sick Villager');
    await talk('Well Stores');
    await talk('Steward');
    await talk('Guard');
    await talk('Mael');
    await press('f');
    await page.keyboard.down('w');
    await wait(410);
    await page.keyboard.up('w');
    await wait(230);
    await shot('orrakai');
    await talk('Callworth');
    await walkUntil('#marker[data-target="orrakaiSouthGate"]');
    await press('f');
    await page.keyboard.down('w');
    await wait(1180);
    await page.keyboard.up('w');
    await wait(230);
    await shot('south-gate');
    await walkUntil('#foe:not([hidden])');
    await press('f');
    await page.keyboard.down('k');
    await page.getByText(/Block  *−/).first().waitFor({timeout:9000});
    await page.keyboard.up('k');
    await press('Space');
    await page.locator('#notice').filter({hasText:'Dodge'}).waitFor({timeout:1600});
    await panel.waitFor({timeout:52000});
    assert.match(await panel.innerText(),/fallen/);
    await shot('retry');
    await page.getByRole('button',{name:/Retry at checkpoint/}).click();
    await page.waitForLoadState('load');
    await ready();
    assert.equal((await checkpoint()).zone,'road');
    await fight(1);
    await page.getByRole('button',{name:/Oathsteel Mace/}).click();
    assert.equal((await checkpoint()).equipment,'oathsteelMace');
    await walkUntil('#foe:not([hidden])');
    await press('f');
    await wait(320);
    await shot('old-well');
    await fight(2);
    if ((await checkpoint()).kills.length<3) await fight(3);
    for (let i=0;i<5;i++) await talk();
    assert.equal((await checkpoint()).stage,'returnOldWellEvidence');
    await talk('Mael');
    await talk('Neria');
    await panel.waitFor({timeout:43000});
    await dialogue();
    await talk('Callworth');
    await interact('Root');
    await interact('Upstairs');
    await talk('Mara');
    const end = await checkpoint();
    assert.equal(end.stage,'complete');
    assert.equal(end.rewards.renown,80);
    assert.equal(end.rewards.fieldRations,5);
    assert.equal(end.kills.length,3);
    assert.equal(end.clues.length,5);
    await page.reload();
    await ready();
    assert.deepEqual(await checkpoint(),end);
    assert.equal(await profile(),before);
    // Only the browser Gamepad API is simulated. Check a menu edge and a real movement axis.
    await page.evaluate(()=>{
      window.pad={mapping:'standard',buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,1,0,0]};
      Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad]});
    });
    await page.locator('#controls').filter({hasText:'RT'}).waitFor({timeout:3000});
    await page.evaluate(()=>{window.pad.axes[1]=0;window.pad.buttons[9].pressed=true;});
    await panel.waitFor({timeout:3000});
    await page.evaluate(()=>{window.pad.buttons[9].pressed=false;window.pad.buttons[0].pressed=true;});
    await panel.waitFor({state:'hidden',timeout:3000});
    await page.click('#return');
    await page.waitForSelector('#profileList [data-load]');
    assert.equal(await profile(),before);
    await page.addInitScript(()=>{
      if (!location.pathname.includes('/3d/')) return;
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args) {
        return type.includes('webgl') ? null : get.call(this,type,...args);
      };
    });
    await page.click('#runalis3DBtn');
    await page.locator('#status').filter({hasText:/WebGL/i}).waitFor({timeout:8000});
    await shot('unsupported');
    await page.click('#loading a');
    await page.waitForSelector('#profileList [data-load]');
    assert.equal(await profile(),before);
    assert.deepEqual(errors,[]);
    console.log('PASS 3D quest, retry, loot, reload, isolated 2D save, simulated controller, WebGL failure and return');
  } catch (error) {
    await shot('3d-failure');
    console.error(await page.locator('body').innerText(),errors);
    throw error;
  }
};
