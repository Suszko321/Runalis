const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');

(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const root=process.cwd(),base='http://respawn.test';
  await page.route(base+'/**',async route=>{
   const pathname=decodeURIComponent(new URL(route.request().url()).pathname);
   if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'});
   const file=path.resolve(root,'.'+pathname);
   if(!file.startsWith(root+path.sep))return route.fulfill({status:403});
   try{
    let body=await fs.readFile(file);
    if(pathname==='/src/main.js')body=Buffer.from(body.toString().split('// GLOBAL GAME INSTANCE')[0]+'\nexport {RunalisGame};');
    const contentType={'.js':'text/javascript','.json':'application/json','.png':'image/png','.css':'text/css','.svg':'image/svg+xml'}[path.extname(file)]||'application/octet-stream';
    return route.fulfill({contentType,body});
   }catch{return route.fulfill({status:404});}
  });
  await page.goto(base);
  const checks=await page.evaluate(async()=>{
   const {RunalisGame}=await import('/src/main.js');
   const {createWorld,isActorPositionPassable}=await import('/src/world.js');
   const {createPlayer}=await import('/src/player.js');
   const {nearestNavStone,placeAtNavStone}=await import('/src/navStoneNetwork.js');
   const {insideActOne}=await import('/src/eastwatchBorder.js');
   const coop=await import('/src/coopReviveSystem.js');
   const {enterDungeon}=await import('/src/dungeonSystem.js');
   const {enterSideZone}=await import('/src/sideZoneSystem.js');
   const {enterTower}=await import('/src/towerSystem.js');
   const checks=[],check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
   const g=Object.assign(Object.create(RunalisGame.prototype),{world:createWorld(),player:createPlayer(),camera:{x:0,y:0},canvas:{width:960,height:600},input:{},logLines:[],save(){},shake(){},renderOwnedUI(){}});
   const stones=g.world.navStones.filter(s=>insideActOne(s.x,s.y));
   const known=stones[0],unknown=stones.find(s=>Math.hypot(s.x-known.x,s.y-known.y)>500);
   check(!!unknown,'Fixture has a closer undiscovered stone');
   Object.assign(g.player,{x:unknown.x,y:unknown.y});
   check(nearestNavStone(g.world,g.player)===null,'No discovery means no eligible Nav Stone');
   g.player.worldMemory={stones:{[known.id]:{...known,x:1,y:1},retiredStone:{x:unknown.x,y:unknown.y}}};
   check(nearestNavStone(g.world,g.player)===known,'A farther discovered stone beats the nearest unknown stone; live coordinates and IDs are authoritative');
   const memory=JSON.stringify(g.player.worldMemory);
   g.player.worldMemory=JSON.parse(memory);
   check(nearestNavStone(g.world,g.player)===known,'Saved discovery survives reload');
   const eastern={id:'test-east',kind:'navStone',x:30000,y:100};
   const borderWorld={continentId:'runalis',navStones:[known,eastern]};
   g.player.worldMemory.stones[eastern.id]={...eastern};
   check(nearestNavStone(borderWorld,eastern,g.player)===known,'A discovered but locked eastern stone remains excluded');
   delete g.player.worldMemory.stones[eastern.id];
   check(nearestNavStone({objects:[known,unknown]},unknown,g.player)===known,'Object-list fallback also filters discoveries');
   const finishDeath=()=>{g.deathScreen.update(performance.now()/1000+3.1);g.deathScreen.respawn();};
   Object.assign(g.player,{gold:100,hp:0});g.handlePlayerDefeated();
   check(document.querySelector('[data-death-respawn]').textContent.includes('discovered'),'Death prompt names discovered destinations');
   finishDeath();
   check(g.player.x===known.x&&g.player.y===known.y&&g.player.hp>0&&g.player.gold===88,'P1 respawns at a discovered stone with normal vitals and penalty');
   const allies=Array.from({length:3},(_,i)=>Object.assign(createPlayer('P'+(i+2)),{id:'ally-'+i,active:true,joined:true}));
   g.player.coop={players:allies};
   for(const [i,actor] of allies.entries()){
    Object.assign(actor,{x:unknown.x,y:unknown.y,worldMemory:{stones:{[unknown.id]:{...unknown}}}});
    g.respawnActorAtNavStone(actor);
    check(actor.x===known.x&&actor.y===known.y,'P'+(i+2)+' uses the existing shared party discovery owner, not undiscovered destinations');
   }
   const ally=allies[2];Object.assign(ally,{x:unknown.x,y:unknown.y,hp:0});
   coop.handleActorZeroHpForCoop(g,ally,0);coop.updateCoopReviveTimers(g,21,21);
   check(ally.hp>0&&ally.x===known.x&&ally.y===known.y,'P4 bleedout uses the discovered destination');
   for(const mode of ['dungeon','sideZone','tower']){
    Object.assign(g.player,{x:unknown.x,y:unknown.y});
    const entrance={id:'verify-known-'+mode,name:'Verification',x:unknown.x,y:unknown.y};
    if(mode==='dungeon')enterDungeon(g,entrance,{partyEntryCommitted:true});else if(mode==='sideZone')enterSideZone(g,entrance,{partyEntryCommitted:true});else enterTower(g,1,entrance,{partyEntryCommitted:true});
    check(g.world.mode===mode,'Entered '+mode+' fixture');
    g.player.hp=0;g.handlePlayerDefeated();finishDeath();
    check(g.world.mode==='overworld'&&g.player.x===known.x&&g.player.y===known.y,mode+' death returns to a discovered surface stone');
   }
   for(const actor of [g.player,...allies]){actor.hp=0;coop.handleActorZeroHpForCoop(g,actor,100);}
   finishDeath();
   check([g.player,...allies].every(a=>a.hp>0&&Math.hypot(a.x-known.x,a.y-known.y)<=64),'Four-player wipe restores party at the discovered stone');
   check(JSON.stringify(Object.keys(g.player.worldMemory.stones).sort())===JSON.stringify(Object.keys(JSON.parse(memory).stones).sort()),'Respawning never grants or removes discoveries');
   g.player.worldMemory.stones={};
   for(const actor of [g.player,...allies]){
    Object.assign(actor,{x:unknown.x,y:unknown.y});
    placeAtNavStone(g,actor);
    check(actor.x===g.world.spawn.x&&actor.y===g.world.spawn.y,'No-discovery fallback uses surface spawn for '+actor.name);
   }
   check(isActorPositionPassable(g.world,g.world.spawn.x,g.world.spawn.y,12),'Surface fallback is walkable');
   Object.assign(g.player,{x:unknown.x,y:unknown.y,hp:0});g.handlePlayerDefeated();
   check(document.querySelector('[data-death-respawn]').textContent.includes('starting point'),'No-discovery prompt describes the fallback');
   finishDeath();
   check(g.player.x===g.world.spawn.x&&g.player.y===g.world.spawn.y,'P1 full death with no discoveries uses surface spawn');
   enterDungeon(g,{id:'legacy-no-discovery',x:unknown.x,y:unknown.y},{partyEntryCommitted:true});
   delete g.world.dungeonState.surfaceReturnPoint;
   g.player.hp=0;g.handlePlayerDefeated();finishDeath();
   check(g.world.mode==='overworld'&&g.player.x===g.world.spawn.x&&g.player.y===g.world.spawn.y,'Legacy dungeon with no discoveries never lands at its unknown entrance stone');
   check(Object.keys(g.player.worldMemory.stones).length===0,'Fallback does not discover a Nav Stone');
   g.deathScreen.destroy();
   return checks;
  });
  assert.deepEqual(errors,[]);
  console.log('PASS '+checks.length+' discovered-only respawn contracts: '+checks.join('; '));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
