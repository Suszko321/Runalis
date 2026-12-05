const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const {createCanvas,loadImage}=require(process.env.RUNALIS_CANVAS_MODULE);
const {chromium}=require(process.env.RUNALIS_NODE_MODULES+'/playwright');
const launchGame=require('./browser-game-smoke.cjs');
const roles=['golem','fairy','hunter'];

(async()=>{
  for(const role of roles){
    const image=await loadImage(`assets/art/sprites/fae-spirit-${role}.png`);
    assert.equal(image.width,768);assert.equal(image.height,560);
    const canvas=createCanvas(768,560),ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
    const colours=new Set(),stages=[];
    for(let tier=0;tier<5;tier++){
      const poses=[];
      for(let pose=0;pose<6;pose++){
        const data=ctx.getImageData(pose*128,tier*112,128,112).data;
        let count=0;
        for(let i=0;i<data.length;i+=4){
          assert(data[i+3]===0||data[i+3]===255,'No soft edges');
          if(!data[i+3])continue;
          const x=i/4%128,y=Math.floor(i/4/128);
          assert(x>1&&x<126&&y>1&&y<110,`${role} clipped at tier ${tier}, pose ${pose}`);
          count++;colours.add(`${data[i]},${data[i+1]},${data[i+2]}`);
        }
        assert(count>250,`${role} empty frame`);
        poses.push(crypto.createHash('sha256').update(data).digest('hex'));
      }
      assert.equal(new Set(poses).size,6,`${role} must have six distinct drawn poses`);
      stages.push(poses[0]);
    }
    assert.equal(new Set(stages).size,5);assert(colours.size<=32);
    console.log(`PASS ${role}: 30 distinct, padded pixel-art cells; binary alpha; ${colours.size} colours`);
  }
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    const page=await browser.newPage();
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await launchGame(page,process.env.RUNALIS_URL||'http://127.0.0.1:8768');
    const result=await page.evaluate(async roles=>{
      const {asset}=await import('/src/spriteArt.js');
      const {drawFaeSpirit}=await import('/src/faeSpiritArt.js');
      await Promise.all(roles.map(role=>asset('fae-spirit-'+role).settled));
      const c=document.createElement('canvas');c.width=c.height=300;
      const ctx=c.getContext('2d',{willReadFrequently:true});
      const clock=performance.now;performance.now=()=>10000;
      try{return roles.map(faeSpiritRole=>{
        const s={faeSpiritRole,dirX:1,reviewAnimation:'walk',attackCooldown:0};
        const sample=time=>{
          s.reviewAnimationTime=time;const before=JSON.stringify(s);
          ctx.clearRect(0,0,300,300);
          if(!drawFaeSpirit(ctx,s,{tier:3,scale:1.125},150,220))throw Error('Missing renderer');
          if(JSON.stringify(s)!==before)throw Error('Renderer mutated simulation state');
          let hash=0,count=0;
          for(const value of ctx.getImageData(0,0,300,300).data){hash=(hash*31+value)>>>0;if(value)count++;}
          if(!count)throw Error('Empty rendering');return hash;
        };
        const period={golem:1.44,fairy:.96,hunter:1.32}[faeSpiritRole];
        const columns=faeSpiritRole==='fairy'?6:8,step=period/columns;
        const gait=Array.from({length:columns},(_,i)=>sample(i*step+.001));
        const first=sample(0),held=sample(step*.5),wrapped=sample(period+.001);
        s.reviewAnimation='attack';const windup=sample(.05),release=sample(.2);
        s.reviewAnimation='idle';const idle=sample(0);s.dirX=-1;const reversed=sample(0);
        const expectedCount=faeSpiritRole==='fairy'?4:3;
        const planted=new Set(gait).size===expectedCount&&wrapped===first&&(faeSpiritRole==='fairy'||!gait.includes(idle));
        {
          delete s.reviewAnimation;delete s.reviewAnimationTime;
          const frames=[],atlas=asset('fae-spirit-'+faeSpiritRole).image;
          const sampleContext={save(){},restore(){},translate(){},scale(x){this.facing=x;},
            drawImage(image,sx,sy,w,h){
              if(image!==atlas||w!==128||h!==112)throw Error('Expected a complete crop from the original atlas');
              frames.push([sx/128,this.facing]);
            }};
          for(let i=0;i<8;i++){
            s.faeSpiritPose={frame:2,facing:1};
            s.dirX=i%2?.015:-.015;s.moving=i%4!==3;
            drawFaeSpirit(sampleContext,s,{tier:3,scale:1.125},150,220);
          }
          for(let frame=0;frame<6;frame++){
            s.faeSpiritPose={frame,facing:-1};drawFaeSpirit(sampleContext,s,{tier:3,scale:1.125},150,220);
          }
          const stable=frames.length===14&&frames.slice(0,8).every(([frame,side])=>frame===2&&side===1)&&
            frames.slice(8).every(([frame,side],index)=>frame===index&&side===-1);
          return {faeSpiritRole,held:first===held,planted,stable,attack:windup!==release,mirrored:idle!==reversed};
        }
      });}finally{performance.now=clock;}
    },roles);
    for(const r of result)assert(r.held&&r.planted&&r.stable&&r.attack&&r.mirrored,JSON.stringify(r));
    assert.deepEqual(errors,[]);
    console.log('PASS complete original sprite cells, both facings, walk and hover cycles, and original cast/attack poses');
    if(process.env.RUNALIS_FAE_MOTION_PREVIEW){
      const preview=await page.evaluate(async()=>{
        const {drawFaeSpirit}=await import('/src/faeSpiritArt.js');
        const c=document.createElement('canvas');c.width=1024;c.height=384;
        const ctx=c.getContext('2d');ctx.fillStyle='#20332e';ctx.fillRect(0,0,c.width,c.height);
        for(const [row,role] of ['golem','fairy','hunter'].entries()){
          const period={golem:1.44,fairy:.96,hunter:1.32}[role];
          for(let phase=0;phase<8;phase++)drawFaeSpirit(ctx,{faeSpiritRole:role,dirX:1,reviewAnimation:'walk',
            reviewAnimationTime:period*phase/8+.001},{tier:2,scale:1},64+phase*128,107+row*126);
        }
        return c.toDataURL('image/png').split(',')[1];
      });
      fs.writeFileSync(process.env.RUNALIS_FAE_MOTION_PREVIEW,Buffer.from(preview,'base64'));
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
