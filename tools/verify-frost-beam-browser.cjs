const assert=require('node:assert/strict');
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const origin=process.env.RUNALIS_URL||'http://127.0.0.1:18785';

(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1300,height:950}}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(origin+'/combat-overhaul-lab.html?skill=hydromancerWaterTorrent&morph=cryomancer');
    await page.waitForFunction(()=>window.combatReview?.game.player.abilityMorphs?.hydromancerWaterTorrent==='cryomancer');
    await page.evaluate(()=>{
      const {game}=combatReview;
      game.dev.equip(['hydromancerWaterTorrent',null,null,null,'block']);
      Object.assign(game.player,{x:400,y:320,maxSpirit:100,spirit:100});
      const [near,far]=game.world.enemies;
      Object.assign(near,{x:320,y:320,hp:10000,maxHp:10000,speed:0,damage:0,trainingDummy:true});
      Object.assign(far,{x:400,y:145,hp:10000,maxHp:10000,speed:0,damage:0,trainingDummy:true});
    });
    await page.getByRole('button',{name:'Resume',exact:true}).click();
    await page.keyboard.down('q');
    await page.waitForFunction(()=>combatReview.game.player.activeChannel?.dirX<-.98);
    assert(await page.evaluate(()=>{
      const ctx=document.querySelector('#arena').getContext('2d');
      const [r,g,b]=ctx.getImageData(360,307,1,1).data;
      return b>180&&g>170&&r>140;
    }),'The pale frost core reaches the nearer target in Canvas');
    if(process.env.RUNALIS_FROST_PREVIEW){
      require('node:fs').mkdirSync(process.env.RUNALIS_FROST_PREVIEW,{recursive:true});
      await page.locator('#arena').screenshot({path:require('node:path').join(process.env.RUNALIS_FROST_PREVIEW,'held-frost-beam.png')});
    }
    const canvas=await page.locator('#arena').boundingBox();
    await page.mouse.move(canvas.x+canvas.width*.4,canvas.y+canvas.height*.24);
    await page.waitForFunction(()=>combatReview.game.player.activeChannel?.dirY<-.95);
    await page.waitForFunction(()=>combatReview.game.player.activeChannel?.dirX<-.98);
    await page.evaluate(()=>{combatReview.game.world.enemies[0].hp=0;});
    await page.waitForFunction(()=>combatReview.game.player.activeChannel?.dirY<-.95);
    await page.keyboard.up('q');await page.waitForFunction(()=>!combatReview.game.player.activeChannel);
    assert.deepEqual(errors,[]);
    console.log('PASS Frost Beam renders the lock, responds to mouse steering, retargets and stops on release');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
