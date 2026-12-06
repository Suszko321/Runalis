const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');

async function verify(browser,preview){
  const page=await browser.newPage({viewport:{width:920,height:850}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/fae-wings-fixture',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Fae attachment review</title>'}));
  await page.goto((process.env.RUNALIS_URL||'http://127.0.0.1:18785')+'/fae-wings-fixture');
  const report=await page.evaluate(async()=>{
    const {drawFaeWings}=await import('/src/faeWingsArt.js');
    const {drawHumanActor}=await import('/src/humanRenderer.js');
    const {createPlayer,chooseClass}=await import('/src/player.js');
    const {prepareWorldArt}=await import('/src/worldArtLoading.js');
    const {WEAPON_MOVESETS}=await import('/src/combatMoves.js');
    const facings=[['down',0,1],['right',1,0],['up',0,-1],['left',-1,0]];
    const now=101,origin=64,size=128;
    const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;
    const pixels=()=>ctx.getImageData(0,0,size,size).data;
    const offset=(x,y)=>((origin+y)*size+origin+x)*4;
    const alpha=(data,x,y)=>data[offset(x,y)+3];
    const mask=(facing,bob=0,time=now)=>{
      ctx.clearRect(0,0,size,size);ctx.save();ctx.translate(origin,origin);
      drawFaeWings(ctx,{classId:'thornbinder',hp:100,buffs:{faeWings:{startedAt:100,until:117}}},{facing,bob,now:time});ctx.restore();
      return pixels();
    };
    const coverage=(data,x0,x1,y0,y1)=>{
      let sum=0;
      for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)sum+=alpha(data,x,y);
      return sum;
    };
    const [down,right,up,left]=facings.map(([facing])=>mask(facing));
    const sidesMirrored=left.every((value,index)=>{
      const pixel=Math.floor(index/4),column=pixel%size;
      return value===right[(pixel-column+size-1-column)*4+index%4];
    });
    const bobbed=mask('down',2);
    const followsBob=bobbed.every((value,index)=>index<size*8?!value:value===down[index-size*8]);
    const poseGeometry={sidesMirrored,followsBob,
      downSpreads:coverage(down,-37,-18,-39,-7)>0&&coverage(down,18,37,-39,-7)>0,
      upSpreadsFarther:coverage(up,27,43,-43,-10)>coverage(down,27,43,-43,-10),
      rightSweepsBack:coverage(right,-42,-14,-42,-2)>0&&coverage(right,0,42,-48,4)===0,
      rootsAtShoulders:alpha(down,4,-17)>0&&alpha(up,3,-16)>0&&alpha(right,-8,-17)>0,
      fades:coverage(mask('up',0,116.85),-44,44,-48,8)<coverage(up,-44,44,-48,8)&&!coverage(mask('up',0,117),-44,44,-48,8)};

    const sheet=document.createElement('canvas');sheet.width=880;sheet.height=990;document.body.append(sheet);
    const review=sheet.getContext('2d');review.imageSmoothingEnabled=false;
    review.fillStyle='#23302d';review.fillRect(0,0,sheet.width,sheet.height);
    const changed=(base,drawn,x,y)=>{
      const index=offset(x,y);
      return base[index]!==drawn[index]||base[index+1]!==drawn[index+1]||base[index+2]!==drawn[index+2]||base[index+3]!==drawn[index+3];
    };
    const actors=['male','female'].map(bodyType=>{
      const p=createPlayer('Wing preview');chooseClass(p,'thornbinder');
      Object.assign(p,{bodyType,hairStyle:bodyType==='female'?'long':'short',x:origin,y:origin,equipment:{}});
      return p;
    });
    const render=(actor,wards)=>{
      actor.buffs=wards?{faeWings:{startedAt:100,until:117}}:{};
      ctx.clearRect(0,0,size,size);drawHumanActor(ctx,actor,{x:0,y:0},{animationTime:now});
      return pixels();
    };
    const poses=['idle','walk','attack'];
    const setPose=(actor,pose)=>{
      actor.isMoving=pose==='walk';actor.walkTime=pose==='walk'?1.9:0;
      actor.equipment=pose==='attack'?{chest:'patchedRoadLeathers',weapon:'rootStaff'}:{};
      actor.combatState=pose==='attack'?{attacking:true,attackMove:WEAPON_MOVESETS.staff.moves[0],attackElapsed:.26}:{};
    };
    await prepareWorldArt(()=>{
      for(const actor of actors)for(const pose of poses){
        setPose(actor,pose);
        for(const [,x,y] of facings){Object.assign(actor,{dirX:x,dirY:y});render(actor,true);}
      }
    });
    const cases=[];
    for(const [bodyIndex,actor] of actors.entries())for(const [poseIndex,pose] of poses.entries()){
      setPose(actor,pose);
      const row=bodyIndex*3+poseIndex;
      for(const [col,[facing,dirX,dirY]] of facings.entries()){
        Object.assign(actor,{dirX,dirY});
        const base=render(actor,false),withWings=render(actor,true);
        review.drawImage(canvas,15,12,98,76,col*220+12,row*165+6,196,152);
        review.fillStyle='#e9d9b5';review.font='13px Georgia';review.fillText(`${actor.bodyType} · ${pose} · ${facing}`,col*220+14,row*165+155);
        let shoulder=0,head=0;
        for(let y=-25;y<-9;y++)for(let x=-33;x<=33;x++)if(changed(base,withWings,x,y))shoulder++;
        if(pose==='idle')for(let y=-48;y<-28;y++)for(let x=-7;x<=7;x++)if(changed(base,withWings,x,y))head++;
        cases.push({pose,facing,bodyType:actor.bodyType,shoulder,head});
      }
    }
    return {poseGeometry,cases};
  });
  if(preview)await page.locator('body > canvas').screenshot({path:preview});
  for(const [check,passed] of Object.entries(report.poseGeometry))assert(passed,check);
  for(const pose of report.cases){
    assert(pose.shoulder>50,`Missing shoulder-height wings: ${JSON.stringify(pose)}`);
    assert.equal(pose.head,0,`Wings cover the head: ${JSON.stringify(pose)}`);
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(`PASS ${report.cases.length} production avatar poses, shoulder roots, facing, body motion and fade`);
}

(async()=>{
  for(const [engine,options,preview] of [[chromium,{channel:'msedge',headless:true},process.env.RUNALIS_FAE_WINGS_PREVIEW],[webkit,{headless:true}]]){
    const browser=await engine.launch(options);
    try{await verify(browser,preview);}finally{await browser.close();}
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
