const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const artifacts=process.env.RUNALIS_FAE_ARTIFACTS||'docs/fae-thorn-channel';
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto((process.env.RUNALIS_URL||'http://127.0.0.1:8768')+'/combat-overhaul-lab.html?skill=thornbinderThornLash&morph=fae');
  await page.waitForFunction(()=>window.combatReview?.game.player);await page.waitForTimeout(1000);
  await page.evaluate(()=>{const g=combatReview.game;g.world.enemies=[];g.player.spiritAwakened=true;g.player.spirit=g.player.maxSpirit;});
  await page.locator('#pause').click();await page.locator('#arena').click({position:{x:250,y:300}});
  const box=await page.locator('#arena').boundingBox();
  await page.mouse.move(box.x+box.width*.58,box.y+box.height*320/600);
  await page.evaluate(async()=>{
   const {getSubclassCombatState}=await import('/src/subclassCombat.js');
   window.readLashBarrage=()=>{
    const p=combatReview.game.player,shots=getSubclassCombatState(p)?.shots||[];
    for(const lead of shots.filter(s=>s.barrageIndex===0)){
     const volley=shots.filter(s=>s.barrage===lead.barrage&&s.travelled>0);
     if(volley.length===3)return {channel:p.activeChannel?.subclassMode,shots:volley.map(s=>({x:s.x,y:s.y,speed:s.speed,aim:s.aim,travelled:s.travelled})),spirit:p.spirit};
    }
    return null;
   };
  });
  await page.keyboard.down('4');
  const state=await (await page.waitForFunction(()=>window.readLashBarrage())).jsonValue();
  assert.equal(state.channel,'projectileChannel');
  const [lead,second,third]=state.shots;
  const side=shot=>(shot.y-lead.y)*lead.aim.x-(shot.x-lead.x)*lead.aim.y;
  assert(side(second)<0&&side(third)>0,'The live barrage opens left and right of the lead');
  const angle=shot=>Math.atan2(shot.aim.y*lead.aim.x-shot.aim.x*lead.aim.y,shot.aim.x*lead.aim.x+shot.aim.y*lead.aim.y);
  assert(Math.abs(angle(second)+.3)<.01&&Math.abs(angle(third)-.3)<.01,'The live side lanes have the authored spread');
  for(const [ahead,behind] of [[lead,second],[second,third]]){
   const gap=(ahead.travelled-behind.travelled)/lead.speed;
   assert(Math.abs(gap-.055)<.025,`Expected a 55 ms launch gap within browser frame timing, saw ${gap}s`);
  }
  assert(state.shots.every(s=>Math.abs(s.speed-570*1.15)<.01));
  fs.mkdirSync(artifacts,{recursive:true});await page.locator('#arena').screenshot({path:`${artifacts}/stream.png`});
  await page.keyboard.up('4');await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>combatReview.game.player.activeChannel),null);
  const frames=await page.evaluate(async()=>{
   const {drawFaeButterfly}=await import('/src/subclassArt.js'),colors=['#d29ee4','#a5f1ef','#446b57'];
   const canvas=document.createElement('canvas');canvas.id='butterfly-frames';canvas.width=256;canvas.height=80;document.body.appendChild(canvas);
   const ctx=canvas.getContext('2d');ctx.fillStyle='#222b28';ctx.fillRect(0,0,256,80);const fingerprints=[];
   for(let i=0;i<4;i++){drawFaeButterfly(ctx,32+i*64,40,{x:1,y:0},[0,.08,.16,.23][i],colors,3);fingerprints.push([...ctx.getImageData(i*64,0,64,80).data].join(','));}
   return {distinct:new Set(fingerprints).size};
  });
  assert(frames.distinct>=3,'Butterfly visibly flaps through multiple pixel frames');
  await page.locator('#butterfly-frames').screenshot({path:`${artifacts}/butterfly-frames.png`});
  assert.deepEqual(errors,[]);fs.writeFileSync(`${artifacts}/browser-verification.json`,JSON.stringify({pass:true,state,errors},null,2));console.log(JSON.stringify({pass:true,shots:state.shots.length,errors}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
