// Input-only smoke for starting paths and independent 3D characters.
const { chromium }=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const assert=require('node:assert/strict');
const server=require('./pages-server.cjs');
(async()=>{
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  const browser=await chromium.launch({channel:'msedge',headless:true});
  const p=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  p.on('console',m=>{if (/^(ERROR|SCRIPT ERROR|USER ERROR):/.test(m.text())) errors.push(m.text());});
  p.on('pageerror',e=>errors.push(e.message));
  const select=label=>p.locator('#choices button').filter({hasText:label}).click();
  const press=key=>p.keyboard.press(key);
  const ready=async()=>{await p.locator('#hud').waitFor();await p.waitForTimeout(450);};
  const load=async label=>{
    await Promise.all([p.waitForEvent('load'),select(label)]);
    await ready();
  };
  const slots=async()=>{await press('Escape');await select('3D characters');};
  try {
    await p.goto('http://127.0.0.1:'+server.address().port+'/Runalis/');
    await p.click('#runalis3DBtn');
    await p.click('#creator [type=submit]');
    await ready();
    const original=()=>p.evaluate(()=>localStorage.getItem('runalis-3d-oathkeeper-v1'));
    const before=await original();
    await slots();
    await select('Slot 2');
    let first=true;
    for (const [name,path] of [['Thornbinder','Fae'],['Fellhunter','Bloodhound'],['Waverider','Cryomancer'],
        ['Lightbringer','Dawnblade'],['Oathkeeper','Holyknight'],['Gravecaller','Acolyte'],
        ['Thornbinder','Petalknight'],['Fellhunter','Hellstalker'],['Waverider','Sunken'],
        ['Lightbringer','Sunscorched'],['Oathkeeper','Sinful'],['Gravecaller','Deathknight']]) {
      if(process.env.PATHS&&!process.env.PATHS.split(",").includes(path))continue;
      if(!first){
        await press('Escape');await select('Restart 3D adventure');await select('Restart 3D chapter');
      }
      await p.selectOption('[name=classId]',{label:name});
      await p.selectOption('[name=path]',{label:path});
      await p.waitForTimeout(340);
      if(path==='Fae')await p.screenshot({path:'tmp/pages-verification/3d-classes.png'});
      if(first)await p.click('#creator [type=submit]');
      else await Promise.all([p.waitForEvent('load'),p.click('#creator [type=submit]')]);
      first=false;
      await ready();
      assert.match(await p.locator('#vitals').innerText(),new RegExp(path,'i'));
      await press('q');await p.waitForTimeout(320);
      await press('r');await p.waitForTimeout(500);
      assert.deepEqual(errors,[]);
      const data=await p.evaluate(()=>JSON.parse(localStorage.getItem('runalis-3d-slot-2-v1')));
      assert.equal(data.classId,name.toLowerCase());
      assert.ok(data.subclassId);
      await press('Escape');await select('Edit appearance');
      assert.equal(await p.locator('#creator [name=classId]').count(),0);
      await p.click('[aria-label="Travel coat 6"]');
      await p.click('#creator [type=submit]');
      const edited=await p.evaluate(()=>JSON.parse(localStorage.getItem('runalis-3d-slot-2-v1')));
      assert.equal(edited.appearance.coat,5);
      assert.deepEqual(edited.career,data.career);
      assert.equal(edited.subclassId,data.subclassId);
      console.log('PASS',name,path);
    }
    await slots();await load('Slot 1');
    assert.equal(await original(),before);
    assert.deepEqual(errors,[]);
    console.log('PASS original 3D character restored');
  } catch(e) {
    console.error(await p.locator('body').innerText(),errors);
    throw e;
  } finally {await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
