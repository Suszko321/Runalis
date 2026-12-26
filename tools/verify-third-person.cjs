const {chromium}=require(process.env.RUNALIS_PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const launch=require('./browser-game-smoke.cjs');
const base=process.env.RUNALIS_URL||'http://127.0.0.1:8768';

(async()=>{
 const browser=await chromium.launch({channel:process.env.RUNALIS_BROWSER||'msedge'});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,340));});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|WebGL: INVALID/.test(m.text()))errors.push(m.text().slice(0,150));});
  await page.route('**/src/main.js*',r=>r.fulfill({contentType:'text/javascript',
   body:fs.readFileSync('src/main.js','utf8')+'\nwindow.reviewGame=()=>currentGame;'}));
  await launch(page,base);
  await page.locator('#loadingScreen.active').waitFor({state:'hidden',timeout:60000});
  const wait=f=>page.waitForFunction(f,null,{timeout:15000});
  await wait(()=>reviewGame()?.orbit?.renderer?.ground);
  const before=await page.evaluate(()=>{
   const {player,orbit}=reviewGame();
   return {x:player.x,y:player.y,zoom:orbit.zoom,classic:orbit.classic};
  });
  assert.equal(before.classic,false);
  await page.keyboard.down('ArrowRight');
  await wait(()=>reviewGame().orbit.yaw>.53);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.down('w');
  await wait(()=>reviewGame().input.moveX>.35);
  await page.waitForTimeout(200);await page.keyboard.up('w');
  assert(await page.evaluate(start=>reviewGame().player.x>start.x+2,before));
  await page.mouse.move(665,340);await page.mouse.wheel(0,-120);
  await wait(()=>reviewGame().orbit.zoom<180);
  await page.keyboard.press('F6');
  await wait(()=>reviewGame().orbit.classic);
  await page.keyboard.press('F7');
  await wait(()=>reviewGame().orbit.firstPerson&&!reviewGame().orbit.classic);
  await page.keyboard.press('F7');
  await wait(()=>reviewGame().orbit.classic&&!reviewGame().orbit.firstPerson);
  await page.keyboard.press('F6');
  await wait(()=>!reviewGame().orbit.classic);
  console.log('PASS shoulder view, keyboard orbit, relative movement, zoom and both F6 transitions');
  await page.evaluate(async()=>{
   const g=reviewGame(),p=g.player;
   const {createDungeonWorld}=await import('/src/dungeonSystem.js');
   const w=createDungeonWorld({dungeonId:'grave',theme:'grave',seed:'world-review-grave'});
   const room=w.rooms[1]||w.rooms[0];
   g.world=w;p.x=(room.x+room.w/2)*32;p.y=(room.y+4)*32;
   const enemy=w.enemies.find(e=>e.hp>0);
   Object.assign(enemy,{x:p.x+70,y:p.y,hp:9000,maxHp:9000,stun:50});
   w.enemies=[enemy];
   g.orbit.yaw=Math.PI/2;
  });
  await wait(()=>reviewGame().orbit.world?.mode==='dungeon');
  await page.keyboard.press('l');
  await wait(()=>reviewGame().orbit.lock);
  const zoom=await page.evaluate(()=>reviewGame().orbit.zoom);
  await page.keyboard.down('F7');
  await page.keyboard.down('F7'); // key repeat must not bounce out
  await page.keyboard.up('F7');
  await wait(()=>reviewGame().orbit.firstPerson&&reviewGame().orbit.lock&&reviewGame().input.firstPersonView);
  await page.mouse.wheel(0,120);
  await page.keyboard.down('a');
  await wait(()=>Math.abs(reviewGame().input.moveY)>.45);
  await page.keyboard.up('a');
  await page.evaluate(()=>{reviewGame().player.equipment.weapon='orvaneBellblade';});
  await page.mouse.down();await page.waitForTimeout(70);await page.mouse.up();
  await wait(()=>reviewGame().player.combatState.attackId>0&&reviewGame().player.combatState.attackMove?.firstPersonMelee);
  assert.equal(await page.evaluate(()=>reviewGame().player.combatState.attackMove.range),67);
  await page.waitForTimeout(800);
  assert(await page.evaluate(()=>!reviewGame().orbit.unavailable));
  assert.equal(await page.evaluate(()=>reviewGame().orbit.zoom),zoom);
  console.log('PASS F7 from classic, dungeon transfer, lock, first-person strafing, zoom isolation and weapon attack');
  await page.evaluate(async()=>{
   const game=reviewGame(),p=game.player;
   const {createContinentalWorld}=await import('/src/continentWorld.js');
   p.x=48.5*32;p.y=51.5*32;
   const world=game.world=createContinentalWorld({skipPublishedOverride:true,player:p});
   world.continentRuntime.activate([p],p,true);world.continentRuntime.update(game,0);
  });
  await wait(()=>reviewGame().orbit.renderer.patch.w===reviewGame().world);
  await page.waitForTimeout(300);
  assert(await page.evaluate(()=>!reviewGame().orbit.lock&&!reviewGame().orbit.unavailable));
  assert(await page.evaluate(()=>reviewGame().orbit.firstPerson));
  await page.keyboard.down('ArrowUp');
  await wait(()=>reviewGame().orbit.eyePitch<-.12);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.press('F7');
  await wait(()=>!reviewGame().orbit.classic&&!reviewGame().orbit.firstPerson&&!reviewGame().input.firstPersonView&&reviewGame().orbit.focus);
  assert.deepEqual(errors,[]);
  console.log('PASS open-world streaming, lock release, assets and WebGL');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
