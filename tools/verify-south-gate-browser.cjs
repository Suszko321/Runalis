const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const launch=require('./browser-game-smoke.cjs');
const base=process.env.RUNALIS_URL||'http://127.0.0.1:8774';

(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try {
    for(const mobile of [false,true]){
      const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.route('**/src/main.js*',route=>route.fulfill({contentType:'text/javascript',
        body:fs.readFileSync('src/main.js','utf8')+'\nwindow.gateGame=()=>currentGame;'}));
      if(!mobile)await page.addInitScript(()=>{
        localStorage.setItem('runalis.runtimeWorldOverrides.v1',JSON.stringify({echoryn:{
          mapId:'echoryn',deletedObjectIds:['capital-gate-prototype'],
          addedObjects:[{id:'old-desktop-gate',name:'Orrakai Town Gate',kind:'capitalGate',gateId:'south',x:1552,y:560,r:30}]
        }}));
      });
      await launch(page,base);
      await page.waitForFunction(()=>gateGame()?.started&&!document.querySelector('#loadingScreen.active'));
      const interact=()=>mobile?page.getByRole('button',{name:'Interact',exact:true}).tap():page.keyboard.press('e');
      await page.evaluate(()=>{
        const g=gateGame(),gate=g.world.objects.find(o=>o.id==='orrakaiSouthGate');
        Object.assign(g.player,{x:gate.x,y:gate.y});
      });
      await interact();
      await page.waitForFunction(()=>gateGame().world.mode==='overworld');
      const arrival=await page.evaluate(async()=>{
        const g=gateGame(),{ORRAKAI_SURFACE_ARRIVAL}=await import('/src/orrakaiExterior.js');
        const gate=g.world.continentRuntime.findObject('capital-gate-prototype');
        return {near:Math.hypot(g.player.x-ORRAKAI_SURFACE_ARRIVAL.x,g.player.y-ORRAKAI_SURFACE_ARRIVAL.y)<1,
          gateLoaded:g.world.objects.includes(gate),obsolete:!!g.world.continentRuntime.findObject('old-desktop-gate')};
      });
      assert.deepEqual(arrival,{near:true,gateLoaded:true,obsolete:false});
      const nearest=await page.evaluate(async()=>{
        const g=gateGame(),{moveActorWithCollision}=await import('/src/world.js');
        const {ORRAKAI_SOUTH_ROAD}=await import('/src/orrakaiExterior.js');
        for(const [tx,ty] of ORRAKAI_SOUTH_ROAD.points.slice(1,3)){
          const x=tx*32,y=ty*32;
          for(let n=0;n<400;n++){
            const dx=x-g.player.x,dy=y-g.player.y,d=Math.hypot(dx,dy);
            if(d<2)break;
            const scale=Math.min(4,d)/d;
            moveActorWithCollision(g.player,g.world,dx*scale,dy*scale,12);
          }
          if(Math.hypot(g.player.x-x,g.player.y-y)>8)throw Error('Road collision');
        }
        g.world.continentRuntime.refresh(g);
        return (await import('/src/gameInteraction.js')).nearestObject(g)?.id;
      });
      assert.equal(nearest,'nav-hearthmereFrontier-outpost');
      await page.evaluate(()=>{
        const g=gateGame(),gate=g.world.continentRuntime.findObject('capital-gate-prototype');
        Object.assign(g.player,{x:gate.x,y:gate.y+32});
      });
      await interact();
      await page.waitForFunction(()=>gateGame().world.mode==='capital');
      assert.deepEqual(errors,[]);
      console.log(`PASS ${mobile?'landscape touch':'desktop keyboard with a stale map override'} exits at the northwest gate, can walk the Nav Stone road, and re-enters town`);
      await page.close();
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
