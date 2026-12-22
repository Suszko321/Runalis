// Run against the root development server with RUNALIS_NODE_MODULES set.
const assert = require('node:assert/strict');
const {chromium} = require(process.env.RUNALIS_NODE_MODULES + '/playwright');
const origin = process.env.RUNALIS_URL || 'http://127.0.0.1:8768';

(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route(origin+'/seams',route=>route.fulfill({contentType:'text/html',body:'<canvas width="160" height="160"></canvas>'}));
    await page.goto(origin+'/seams');
    const report=await page.evaluate(async()=>{
      const {drawHumanActor}=await import('/src/humanRenderer.js');
      const {prepareWorldArt}=await import('/src/worldArtLoading.js');
      const {ITEMS}=await import('/src/data.js');
      const {WEAPON_MOVESETS}=await import('/src/combatMoves.js');
      const {spriteArtStatus}=await import('/src/spriteArt.js');
      const ctx=document.querySelector('canvas').getContext('2d',{willReadFrequently:true});
      const directions=[[0,1],[1,0],[0,-1],[-1,0]];
      const ids=Object.keys(ITEMS);
      const chests=[null,'moonstagWardenChest','rivetedIronCuirass','orvaneMantle'];
      const legs=[null,'reinforcedLeatherLeggings','rivetedIronGreaves','starweaverLegs'];
      const moves=['sword','bow','staff'].map(type=>[ids.find(id=>ITEMS[id].weaponType===type),WEAPON_MOVESETS[type].moves[0]]);
      const gaps=[],missing=[],staticFeet=[];
      let strides=0,attacks=0;
      const render=actor=>{
        ctx.clearRect(0,0,160,160);
        drawHumanActor(ctx,actor,{x:0,y:0},{animationTime:0});
      };
      for(const bodyType of ['male','female']){
        const actor={bodyType,x:80,y:96,hp:100,hairStyle:bodyType==='female'?'ponytail':'short',isMoving:true};
        for(const [dirX,dirY] of directions){
          Object.assign(actor,{dirX,dirY,combatState:null,isMoving:true});
          for(const chest of chests)for(const leg of legs){
            actor.equipment={chest,legs:leg};
            await prepareWorldArt(()=>render(actor));
            for(const sprinting of [false,true]){
              actor.actionState={sprinting};
              const feet=new Set();
              for(let i=0;i<4;i++){
                actor.walkTime=(i+.05)/(sprinting?.72:.5);
                render(actor);strides++;
                const pixels=ctx.getImageData(60,46,40,70).data;
                for(let j=21;j<49;j++){
                  if(![17,18,19,20,21,22].some(k=>pixels[(j*40+k)*4+3]>=170))
                    gaps.push([bodyType,dirX,dirY,chest,leg,sprinting,i,j-50]);
                }
                // Compare solid silhouettes only, excluding the ground shadow.
                feet.add(pixels.slice(53*40*4).filter((_,k)=>k%4===3).map(a=>a>170?1:0).join(''));
              }
              if(feet.size<2)staticFeet.push([bodyType,dirX,dirY,chest,leg,sprinting]);
            }
          }
          actor.actionState={};actor.isMoving=false;
          for(const [weapon,attackMove] of moves){
            actor.equipment={weapon,chest:'orvaneMantle',legs:'starweaverLegs'};
            for(let i=0;i<=12;i++){
              actor.combatState={attacking:true,attackMove,attackElapsed:attackMove.duration*i/12,attackDirX:dirX,attackDirY:dirY};
              await prepareWorldArt(()=>render(actor));attacks++;
              const pix=ctx.getImageData(0,0,160,160).data;
              let count=0;
              for(let k=3;k<pix.length;k+=4)if(pix[k]>170)count++;
              if(count<550)missing.push([bodyType,weapon,dirX,dirY,i,count]);
            }
          }
        }
      }
      const equipped=[...chests.slice(1),...legs.slice(1),...moves.map(m=>m[0])];
      return {strides,attacks,gaps,staticFeet,missing,itemsPresent:equipped.every(id=>ITEMS[id]),failed:spriteArtStatus().filter(a=>a.failed)};
    });
    assert.deepEqual(errors,[]);
    assert(report.itemsPresent,'Missing item in the pose matrix');
    for(const field of ['failed','gaps','staticFeet','missing'])assert.deepEqual(report[field],[],field);
    console.log('PASS',report.strides,'walk/run poses with connected collar and waist rows and moving feet,',report.attacks,'populated attack renders');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
