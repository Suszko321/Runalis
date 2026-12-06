const assert = require('node:assert/strict');
const {chromium} = require(process.env.RUNALIS_NODE_MODULES + '/playwright');

(async () => {
  const browser = await chromium.launch({channel:'msedge',headless:true});
  try {
    const page = await browser.newPage();
    const base = process.env.RUNALIS_URL || 'http://127.0.0.1:8766';
    await page.route(`${base}/class-melee-review`, route => route.fulfill({contentType:'text/html',body:'<!doctype html><canvas width="360" height="360"></canvas>'}));
    await page.goto(`${base}/class-melee-review`);
    const result = await page.evaluate(async () => {
      const {createPlayer,chooseClass,migratePlayer} = await import('/src/player.js');
      const {applyBloodline} = await import('/src/bloodlineSystem.js');
      const {unlockActiveAbility} = await import('/src/abilityLoadoutSystem.js');
      const {getAbilityMastery} = await import('/src/abilityMasterySystem.js');
      const {selectAbilityMorph} = await import('/src/abilityMorphSystem.js');
      const {cycleHydromancerFlow} = await import('/src/classPassives.js');
      const {useAbility} = await import('/src/combat.js');
      const {drawActionStateVisuals,drawWorldEffects} = await import('/src/combatVisualsRenderer.js');
      const {drawPlayerGroundIndicator} = await import('/src/playerGroundIndicator.js');
      const ctx = document.querySelector('canvas').getContext('2d',{willReadFrequently:true});
      const check = (condition,message) => { if(!condition) throw Error(message); };
      const oathkeeper={x:180,y:180,hp:100,dirX:1,dirY:0,classId:'oathkeeper',
        buffs:{defense:{sourceAbilityId:'oathkeeperBulwarkOfLight',timer:2,reduction:.3}}};
      const camera={x:0,y:0};
      const hasPixels=()=>ctx.getImageData(0,0,360,360).data.some((value,i)=>i%4===3&&value>0);
      drawActionStateVisuals(ctx,oathkeeper,camera);
      check(!hasPixels(),'An Oathkeeper ward must not draw a floating directional marker');
      delete oathkeeper.buffs.defense;
      oathkeeper.activeChannel={abilityId:'oathkeeperLitanyOfIron',profile:'litany',dirX:-1,dirY:0,elapsed:.5};
      drawActionStateVisuals(ctx,oathkeeper,camera);
      check(!hasPixels(),'Litany must not draw a floating directional marker either');
      drawPlayerGroundIndicator(ctx,oathkeeper,camera,1,false);
      check(!hasPixels(),'The shared ground cursor stays hidden outside combat');
      drawPlayerGroundIndicator(ctx,oathkeeper,camera,1,true);
      check(hasPixels(),'The shared ground cursor still shows in combat');
      ctx.clearRect(0,0,360,360);
      const tiles = Array.from({length:48},() => Array.from({length:48},() => ({passable:true,biome:'grass'})));
      const options = [
        ['oathkeeper','oathkeeperOathStrike','base',68],
        ['oathkeeper','oathkeeperOathStrike','holyknight',96],
        ['oathkeeper','oathkeeperOathStrike','sinner',110,true],
        ['oathkeeper','oathkeeperBastionBash','base',78],
        ['oathkeeper','oathkeeperBastionBash','holyknight',106],
        ['oathkeeper','oathkeeperJudgmentSmite','holyknight',110],
        ['oathkeeper','oathkeeperDivineLeap','base',68,true],
        ['oathkeeper','oathkeeperDivineLeap','holyknight',100,true],
        ['oathkeeper','oathkeeperDivineLeap','sinner',95,true],
        ['fellhunter','fellhunterPracticalStrike','base',64],
        ['waverider','hydromancerTidalCut','base',96],
        ['waverider','hydromancerTidalCut','sunken',96],
        ['waverider','hydromancerRiptideStep','base',78,true],
        ['waverider','hydromancerRiptideStep','sunken',78,true],
        ['gravecaller','graveSpark','deathknight',102],
        ['oathkeeper','crimsonFeast','base',104]
      ];
      const input = {combatAimX:1,combatAimY:0,hasAim:true};
      function cast(classId,id,morph,{enemies=[],barriers=[],aim=input,charge=null,flow=false}={}) {
        const now = performance.now()/1000;
        const player = createPlayer('Reach review');
        chooseClass(player,classId);
        if(id==='crimsonFeast') applyBloodline(player,'vampire');
        player.skillState.combat.level=33;
        for(const skill of Object.values(player.skillState.skills)) skill.level=33;
        migratePlayer(player);
        Object.assign(player,{x:400,y:400,dirX:aim.combatAimX,dirY:aim.combatAimY,spiritAwakened:true,stamina:1000,spirit:1000});
        unlockActiveAbility(player,id,{autoAssignEmpty:false});
        getAbilityMastery(player,id,true).level=20;
        selectAbilityMorph(player,id,morph,now);
        player.loadout.abilitySlots=[id];
        if(flow) for(let i=0;i<3;i++) cycleHydromancerFlow(player,now);
        const world={mode:'dungeon',width:48,height:48,tiles,objects:[],effects:[],drops:[],enemies,encounterBarriers:barriers};
        const messages=[];
        check(useAbility(0,player,world,message=>messages.push(message),now,aim,charge),`${id}/${morph} failed to cast: ${messages.join(', ')}`);
        const effects=world.effects.filter(fx=>fx.kind==='classMeleeReach');
        const dualBlast=id==='oathkeeperDivineLeap'&&morph==='sinner';
        check(effects.length===(dualBlast?2:1),`${id}/${morph} must show every damage area even when it misses`);
        if(dualBlast){
          check(effects[1].x===400&&effects[1].y===400&&effects[1].radius<effects[0].radius,'Wraithstep departure blast stays at the launch point');
          checkRendered(effects[1],'Wraithstep departure');
        }
        return effects;
      }
      function enemy(reach,distance,offset=0,radius=0) {
        const heading=reach.angle+offset;
        return {id:'target',kind:'rat',x:reach.x+distance*Math.cos(heading),y:reach.y+distance*Math.sin(heading),radius,hp:10000,maxHp:10000};
      }
      function checkRendered(reach,label) {
        // Deliberately use only the reach layer to verify it without decorative effects.
        const camera={x:reach.x-180,y:reach.y-180};
        const alpha=(distance,offset) => ctx.getImageData(
          Math.floor(180+Math.cos(reach.angle+offset)*distance),
          Math.floor(180+Math.sin(reach.angle+offset)*distance),1,1).data[3];
        for(const age of [0,reach.ttl*.75]) {
          ctx.clearRect(0,0,360,360);
          drawWorldEffects(ctx,{effects:[{...reach,age}],enemies:[]},camera,'behind');
          const interior=alpha(reach.radius*.65,reach.halfAngle*.8);
          check(age ? interior>0&&interior<25 : interior>=40,`${label} reach fill must appear and fade`);
          check(alpha(reach.radius+6,0)===0,`${label} draws beyond its reach`);
          if(reach.halfAngle) check(alpha(reach.radius*.65,reach.halfAngle+.2)===0,`${label} draws beyond its sweep angle`);
        }
      }
      for(const [classId,id,morph,minRadius,radial=false] of options) {
        const label=`${id}/${morph}`;
        const [reach]=cast(classId,id,morph);
        check(reach.radius>=minRadius && !!reach.halfAngle!==radial,`${label} has wrong reach geometry`);
        const near=enemy(reach,3,0);
        const flank=enemy(reach,reach.radius*.93,reach.halfAngle*.81);
        const overlap=enemy(reach,reach.radius+5,0,8);
        const far=enemy(reach,reach.radius+12,0,8);
        for(const [target,hit] of [[near,true],[flank,true],[overlap,true],[far,false]]) {
          const [castReach]=cast(classId,id,morph,{enemies:[target]});
          check(castReach.x===reach.x&&castReach.y===reach.y&&castReach.radius===reach.radius,`${label} moved the effect away from its collision origin`);
          check((target.hp<10000)===hit,`${label} disagrees with its reach at ${target.x}, ${target.y}`);
        }
        if(!radial) {
          const rear=enemy(reach,reach.radius*.7,Math.PI,8);
          cast(classId,id,morph,{enemies:[rear]});
          check(rear.hp===10000,`${label} hit behind its sweep`);
        }
        checkRendered(reach,label);
      }
      const [oath]=cast('oathkeeper','oathkeeperOathStrike','base');
      const blocked=enemy(oath,55);
      cast('oathkeeper','oathkeeperOathStrike','base',{enemies:[blocked],barriers:[{x:420,y:380,w:6,h:40}]});
      check(blocked.hp===10000,'Oath Strike hit through a barrier');
      const group=Array.from({length:5},(_,i)=>({...enemy(oath,24+i*6),id:`pack-${i}`}));
      cast('oathkeeper','oathkeeperOathStrike','base',{enemies:group});
      check(group.filter(target=>target.hp<10000).length===3,'Oath Strike must retain its target cap');
      const [north]=cast('oathkeeper','oathkeeperOathStrike','base',{aim:{...input,combatAimX:0,combatAimY:-1}});
      check(north.angle===-Math.PI/2,'Reach did not follow the actual cast aim');
      checkRendered(north,'north-facing Oath Strike');
      const chargedFlow={charge:{level:2},flow:true};
      const [uncharged]=cast('waverider','hydromancerTidalCut','base');
      const [tidal]=cast('waverider','hydromancerTidalCut','base',chargedFlow);
      check(Math.abs(tidal.radius-uncharged.radius*1.25*1.2)<.001,'Tidal Cut must apply charge and Flow to the same radius once');
      const edge=enemy(tidal,tidal.radius-1);
      cast('waverider','hydromancerTidalCut','base',{...chargedFlow,enemies:[edge]});
      check(edge.hp<10000,'Empowered Tidal Cut missed inside its charged reach');
      checkRendered(tidal,'charged and empowered Tidal Cut');
      return options.length;
    });
    assert.equal(result,16);
    console.log(`PASS ${result} melee skill forms, hit/miss boundaries, barrier occlusion, fading reach and the shared combat cursor`);
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error);process.exitCode=1;});
