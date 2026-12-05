const assert=require('node:assert/strict');
const crypto=require('node:crypto');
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
      // Freeze only the review clock so the Fairy's 1px hover cannot affect hashes.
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
        const step=faeSpiritRole==='golem'?.24:.22;
        const first=sample(0),held=sample(.2),advanced=sample(faeSpiritRole==='fairy'?.45:step*2+.001);
        const gait=faeSpiritRole==='fairy'?null:Array.from({length:6},(_,i)=>sample(i*step+.001));
        const wrapped=gait?sample(6*step+.001):first;
        s.reviewAnimation='attack';const windup=sample(.05),release=sample(.2);
        s.reviewAnimation='idle';const idle=sample(0);s.dirX=-1;const reversed=sample(0);
        const planted=!gait||(gait[0]===gait[1]&&gait[3]===gait[4]&&gait[2]===gait[5]&&
          new Set(gait).size===3&&!gait.includes(idle)&&wrapped===first);
        let stable=true;
        if(faeSpiritRole!=='fairy'){
          delete s.reviewAnimation;delete s.reviewAnimationTime;
          const frames=[];
          const sampleContext={save(){},restore(){},translate(){},scale(x){this.facing=x;},
            drawImage(image,sx){frames.push([sx/128,this.facing]);}};
          s.faeSpiritPose={frame:2,facing:1};
          for(let i=0;i<8;i++){
            s.dirX=i%2?.015:-.015;s.moving=i%4!==3;
            drawFaeSpirit(sampleContext,s,{tier:3,scale:1.125},150,220);
          }
          s.faeSpiritPose={frame:0,facing:1};drawFaeSpirit(sampleContext,s,{tier:3,scale:1.125},150,220);
          stable=frames.length===9&&frames.slice(0,8).every(([frame,side])=>frame===2&&side===1)&&frames[8][0]===0;
        }
        return {faeSpiritRole,held:first===held,advanced:first!==advanced,planted,stable,attack:windup!==release,mirrored:idle!==reversed};
      });}finally{performance.now=clock;}
    },roles);
    for(const r of result)assert(r.held&&r.advanced&&r.planted&&r.stable&&r.attack&&r.mirrored,JSON.stringify(r));
    assert.deepEqual(errors,[]);
    console.log('PASS atlas loading, planted footfalls, continuous walk loop, steady simulation pose and facing across repeated draws, and unchanged attack crops');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
