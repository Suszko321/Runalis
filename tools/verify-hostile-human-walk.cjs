const assert=require('node:assert/strict');
const {readFile,writeFile}=require('node:fs/promises');
const {resolve,sep}=require('node:path');
const {chromium,webkit,devices}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const root=process.cwd(),url='http://human-walk.test';
(async()=>{
  for(const [engine,launch,settings] of [[chromium,{channel:'msedge',headless:true},{}],
    [webkit,{headless:true},{...devices['iPhone 13'],viewport:{width:844,height:390}}]]){
    const browser=await engine.launch(launch);
    try{
      const page=await browser.newPage(settings),errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.route(url+'/**',async route=>{
        const name=decodeURIComponent(new URL(route.request().url()).pathname);
        if(name==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Hostile human locomotion</title>'});
        const file=resolve(root,'.'+name);if(!file.startsWith(root+sep))return route.fulfill({status:403});
        try{await route.fulfill({body:await readFile(file),contentType:file.endsWith('.png')?'image/png':file.endsWith('.json')?'application/json':'text/javascript'});}catch{await route.fulfill({status:404});}
      });
      await page.goto(url);
      const result=await page.evaluate(async()=>{
        const {getHumanoidEnemyActor,isHumanoidEnemy}=await import('/src/humanoidEnemies.js');
        const {getHumanAnimationPose}=await import('/src/playerAnimationController.js');
        const {drawEnemy}=await import('/src/render.js');
        const {drawHumanActor}=await import('/src/humanRenderer.js');
        const {drawAct2Enemy}=await import('/src/act2Art.js');
        const {drawSeraphActor}=await import('/src/seraphSprites.js');
        const {ENEMY_OUTFIT_SETS}=await import('/src/enemyEquipmentData.js');
        const {spriteArtStatus}=await import('/src/spriteArt.js');
        const {applyPixelArtContext}=await import('/src/visualStyle.js');
        const check=(ok,message)=>{if(!ok)throw Error(message);};
        const canvas=document.createElement('canvas');canvas.width=240;canvas.height=220;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        const reference=document.createElement('canvas');reference.width=240;reference.height=220;
        const rc=reference.getContext('2d',{willReadFrequently:true});
        let clock=10;
        Object.defineProperty(performance,'now',{configurable:true,value:()=>clock*1000});
        let nextId=0;
        const make=(kind,bodyType='male',faction='roadless')=>({id:`walk-human-${nextId++}`,kind,name:'Human locomotion review',
          x:400,y:400,hp:100,maxHp:100,damage:5,speed:70,bodyType,visualFactionId:faction});
        for(const body of ['male','female'])for(const faction of Object.keys(ENEMY_OUTFIT_SETS))for(const kind of ['roadlessBandit','archer','cultist','shieldKnight']){
          drawEnemy(ctx,make(kind,body,faction),{x:280,y:250});
        }
        for(let i=0;i<250&&!spriteArtStatus().every(a=>a.ready||a.failed);i++)await new Promise(r=>setTimeout(r,20));
        check(spriteArtStatus().filter(a=>a.failed).length===0,'Human art assets must decode');
        for(const kind of ['human','humanoid','bandit','roadlessBandit','archer','cultist','demonCultist','shieldKnight'])for(const fps of [20,30,60,120]){
          const e=make(kind);clock=10;getHumanoidEnemyActor(e,clock);
          const keys=new Set();
          for(let i=1;i<=fps;i++){
            clock=10+i/fps;e.x+=70/fps;
            const actor=getHumanoidEnemyActor(e,clock),pose=getHumanAnimationPose(actor,{now:clock});
            check(actor.isMoving&&pose.state==='walk',kind+' must enter the shared human walk');keys.add(pose.gaitKey);
            check(Math.abs(actor.walkTime-i/fps*9)<1e-7,'Enemy clock must match the player/NPC nine-tick clock');
            const duplicate=getHumanoidEnemyActor(e,clock+.0001);
            check(duplicate.walkTime===actor.walkTime,'Another viewport cannot accelerate the gait');
          }
          check(keys.size===4,kind+' must reach all four player walk poses in one second');
          clock+=.2;const stopped=getHumanoidEnemyActor(e,clock);
          check(!stopped.isMoving&&getHumanAnimationPose(stopped,{now:clock}).state==='idle','Stopped enemies must plant their feet');
          e.x+=1000;check(!getHumanoidEnemyActor(e,clock+.01).isMoving,'Teleports are not walking');
        }
        const gallery=document.createElement('canvas');gallery.width=1280;gallery.height=Object.keys(ENEMY_OUTFIT_SETS).length*160;
        const g=gallery.getContext('2d');g.fillStyle='#343f35';g.fillRect(0,0,gallery.width,gallery.height);
        let cases=0,renders=0;
        for(const [row,faction] of Object.keys(ENEMY_OUTFIT_SETS).entries())for(const body of ['male','female'])for(const kind of ['roadlessBandit','archer','cultist','shieldKnight'])for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]){
          const e=make(kind,body,faction);clock=20;getHumanoidEnemyActor(e,clock);
          const feet=new Set();
          for(let tick=1;tick<=36;tick++){
            clock=20+tick/30;e.x+=dx*70/30;e.y+=dy*70/30;
            const actor=getHumanoidEnemyActor(e,clock);
            if(tick%4)continue;
            const camera={x:e.x-120,y:e.y-150};
            applyPixelArtContext(ctx);applyPixelArtContext(rc);
            ctx.clearRect(0,0,240,220);drawAct2Enemy(ctx,e,camera,()=>drawEnemy(ctx,e,camera));
            rc.clearRect(0,0,240,220);drawHumanActor(rc,{...actor,isMoving:true},camera,{scale:1});
            const a=ctx.getImageData(88,154,64,24).data,b=rc.getImageData(88,154,64,24).data;
            let hash=2166136261,opaque=0;
            for(let i=0;i<a.length;i++){
              if(a[i]!==b[i])return {failure:`Hostile feet differ from the shared rig: ${kind}/${body}/${faction}/${dx},${dy} tick ${tick}`,actual:canvas.toDataURL(),reference:reference.toDataURL()};
              hash=Math.imul(hash^a[i],16777619);if(i%4===3&&a[i])opaque++;
            }
            check(opaque>50,'Walking feet must be visible');feet.add(hash);renders++;
            if(body==='male'&&kind==='shieldKnight'&&dx===1&&tick%8===0)g.drawImage(canvas,(tick/8-1)*240,row*160-40);
          }
          check(feet.size>=3,`${kind}/${body}/${faction}/${dx},${dy} feet must change throughout movement`);cases++;
          check(e.hp===100&&e.damage===5&&e.speed===70,'Rendering must preserve combat statistics');
        }
        for(const sprite of ['bannerGuard','glassBow']){
          const e={...make('archer'),seraphSprite:sprite};clock=50;getHumanoidEnemyActor(e,clock);
          check(drawSeraphActor(ctx,e,{x:280,y:250})===false,'Human Act II troops must delegate to the player rig');
          e.x+=4;clock+=.05;check(getHumanAnimationPose(getHumanoidEnemyActor(e,clock),{now:clock}).state==='walk','Act II human walk');
        }
        const guardian={...make('shieldKnight'),name:'Kaedros, the Last Banner',isBoss:true,seraphSprite:'lastStandBastion',act2Boss:'lastStandBastion'};
        clock=60;getHumanoidEnemyActor(guardian,clock);const guardianFeet=new Set();
        for(let i=1;i<=30;i++){
          clock=60+i/30;guardian.x+=2;ctx.clearRect(0,0,240,220);
          check(drawSeraphActor(ctx,guardian,{x:guardian.x-120,y:250}),'Human guardian retains its own art');
          const bytes=ctx.getImageData(88,132,64,30).data;let hash=2166136261;for(const v of bytes)hash=Math.imul(hash^v,16777619);guardianFeet.add(hash);
        }
        check(guardianFeet.size>3,'Human guardian legs must use the active shared gait');
        const caster=make('cultist');caster.telegraph={x:500,y:400,time:.2,maxTime:.6};
        check(getHumanAnimationPose(getHumanoidEnemyActor(caster,70),{now:70}).state!=='walk','Casting keeps its action priority');
        for(const kind of ['wraith','gravePriest','gravebound','ashWolf','brute','hollowling'])check(!isHumanoidEnemy(make(kind)),'Nonhuman identities must remain unchanged');
        const {createPlayer}=await import('/src/player.js');
        const {createEnemyArchetype}=await import('/src/enemyBehaviors.js');
        const {updateEnemies}=await import('/src/combat.js');
        for(const kind of ['roadlessBandit','archer','cultist','demonCultist','shieldKnight']){
          const player=Object.assign(createPlayer('Enemy walk integration'),{x:800,y:500,hp:100000,maxHp:100000});
          const enemy=createEnemyArchetype(kind,'Human pursuit',12,15,{id:'human-integration-'+kind,x:400,y:500,
            awakened:true,aggro:3,specialCooldown:99,chargeCooldown:99,attackCooldown:99});
          const world={mode:'overworld',width:40,height:40,tiles:Array.from({length:40},()=>Array.from({length:40},()=>({passable:true,biome:'grass'}))),enemies:[enemy],objects:[],effects:[],drops:[]};
          clock=80;getHumanoidEnemyActor(enemy,clock);const keys=new Set(),start=enemy.x;
          for(let tick=0;tick<60;tick++){
            clock+=1/60;updateEnemies(1/60,player,world,()=>{},clock);
            const actor=getHumanoidEnemyActor(enemy,clock),pose=getHumanAnimationPose(actor,{now:clock});
            if(pose.state==='walk')keys.add(pose.gaitKey);
          }
          check(enemy.x>start+20&&keys.size===4,kind+' actual pursuit must drive all four shared walking poses');
        }
        return {cases,renders,gallery:gallery.toDataURL()};
      });
      assert.deepEqual(errors,[]);
      if(result.failure){for(const name of ['actual','reference'])await writeFile('tmp/hostile-walk-'+name+'.png',Buffer.from(result[name].split(',')[1],'base64'));throw Error(result.failure);}
      if(process.env.RUNALIS_HUMAN_WALK_REVIEW)await writeFile(process.env.RUNALIS_HUMAN_WALK_REVIEW,Buffer.from(result.gallery.split(',')[1],'base64'));
      console.log(`PASS ${engine.name()}: hostile clocks at four frame rates, ${result.cases} body/faction/direction cases, ${result.renders} shared-foot comparisons, Act II routing, guardian steps and five real AI pursuit fixtures`);
    }finally{await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});

