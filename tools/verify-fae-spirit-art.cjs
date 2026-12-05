const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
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
  for(const role of roles){
    const columns=role==='fairy'?6:8,kind=role==='fairy'?'flap':'walk';
    const image=await loadImage(`assets/art/sprites/fae-spirit-${role}-${kind}.png`);
    assert.equal(image.width,columns*128);assert.equal(image.height,560);
    const canvas=createCanvas(image.width,560),ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
    const original=await loadImage(`assets/art/sprites/fae-spirit-${role}.png`);
    const old=createCanvas(original.width,560),oc=old.getContext('2d');oc.drawImage(original,0,0);
    for(let tier=0;tier<5;tier++){
      const hashes=[];
      const reference=oc.getImageData(0,tier*112,128,112).data;
      let top=112,bottom=0;
      for(let y=0;y<112;y++)for(let x=0;x<128;x++)if(reference[(y*128+x)*4+3]){top=Math.min(top,y);bottom=Math.max(bottom,y);}
      const first=ctx.getImageData(0,tier*112,128,112).data;
      for(let pose=0;pose<columns;pose++){
        const d=ctx.getImageData(pose*128,tier*112,128,112).data;
        let count=0;
        for(let i=0;i<d.length;i+=4){
          assert(d[i+3]===0||d[i+3]===255);
          if(!d[i+3])continue;count++;
          const x=i/4%128,y=Math.floor(i/4/128);
          assert(x>1&&x<126&&y>1&&y<110,`${role} motion cell clipping: ${tier}/${pose}`);
          if(role==='fairy')assert(x>16&&x<112,'Detached wing sliver outside the Fairy silhouette');
        }
        for(let y=0;y<112;y++)for(let x=0;x<128;x++){
          const q=(y-top)/(bottom-top+1),i=(y*128+x)*4;
          const fixed=role==='fairy'?q>.2&&q<.5&&x>61&&x<67:q<.64;
          if(!fixed)continue;
          const r=role==='fairy'?first:reference;
          assert.equal(d[i+3],r[i+3],`${role} body alpha drift`);
          if(d[i+3])for(let k=0;k<3;k++)assert.equal(d[i+k],r[i+k],`${role} body colour drift`);
        }
        assert(count>250);hashes.push(crypto.createHash('sha256').update(d).digest('hex'));
      }
      assert.equal(new Set(hashes).size,columns,`${role} has duplicate motion drawings in stage ${tier}`);
    }
    console.log(`PASS ${role}: dedicated ${columns}-frame ${kind} at every mastery stage`);
  }
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    const page=await browser.newPage();
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await launchGame(page,process.env.RUNALIS_URL||'http://127.0.0.1:8768');
    const result=await page.evaluate(async roles=>{
      const {asset}=await import('/src/spriteArt.js');
      const {drawFaeSpirit}=await import('/src/faeSpiritArt.js');
      await Promise.all(roles.flatMap(role=>[asset('fae-spirit-'+role).settled,
        asset(`fae-spirit-${role}-${role==='fairy'?'flap':'walk'}`).settled]));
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
        const columns=faeSpiritRole==='fairy'?6:8;
        const period=faeSpiritRole==='fairy'?.96:faeSpiritRole==='golem'?1.44:1.32,step=period/columns;
        const first=sample(0),held=sample(step*.5),advanced=sample(step*2+.001);
        const gait=Array.from({length:columns},(_,i)=>sample(i*step+.001));
        const wrapped=sample(period+.001);
        s.reviewAnimation='attack';const windup=sample(.05),release=sample(.2);
        s.reviewAnimation='idle';const idle=sample(0);s.dirX=-1;const reversed=sample(0);
        const planted=new Set(gait).size===columns&&wrapped===first;
        let stable=true;
        {
          delete s.reviewAnimation;delete s.reviewAnimationTime;
          const frames=[];
          const sampleContext={save(){},restore(){},translate(){},scale(x){this.facing=x;},
            drawImage(image,sx){frames.push([sx/128,this.facing]);}};
          s.faeSpiritPose={frame:8,facing:1,flap:2};
          for(let i=0;i<8;i++){
            s.dirX=i%2?.015:-.015;s.moving=i%4!==3;
            drawFaeSpirit(sampleContext,s,{tier:3,scale:1.125},150,220);
          }
          s.faeSpiritPose={frame:0,facing:1,flap:2};drawFaeSpirit(sampleContext,s,{tier:3,scale:1.125},150,220);
          stable=frames.length===9&&frames.slice(0,8).every(([frame,side])=>frame===2&&side===1)&&frames[8][0]===(faeSpiritRole==='fairy'?2:0);
        }
        return {faeSpiritRole,held:first===held,advanced:first!==advanced,planted,stable,attack:windup!==release,mirrored:idle!==reversed};
      });}finally{performance.now=clock;}
    },roles);
    for(const r of result)assert(r.held&&r.advanced&&r.planted&&r.stable&&r.attack&&r.mirrored,JSON.stringify(r));
    assert.deepEqual(errors,[]);
    console.log('PASS dedicated step/flap sheets, full cycles, steady simulation pose/facing across repeated draws, and unchanged ground attack crops');
    if(process.env.RUNALIS_FAE_PREVIEW){
      const output=process.env.RUNALIS_FAE_PREVIEW;fs.mkdirSync(output,{recursive:true});
      const preview=await page.evaluate(async()=>{
        const {beginFaeSpiritMotion,finishFaeSpiritMotion}=await import('/src/faeSpiritMotion.js');
        const {drawFaeSpirit}=await import('/src/faeSpiritArt.js');
        const actors=['golem','fairy','hunter'].map(faeSpiritRole=>({faeSpiritRole,x:0,y:0,dirX:1,moving:true}));
        const world={},canvas=document.createElement('canvas');canvas.width=840;canvas.height=320;
        const ctx=canvas.getContext('2d'),frames=[];
        const strip=document.createElement('canvas');strip.width=1120;strip.height=560;
        const st=strip.getContext('2d');st.fillStyle='#20332e';st.fillRect(0,0,1120,560);st.imageSmoothingEnabled=false;
        const clock=performance.now;
        try{for(let i=0;i<96;i++){
          performance.now=()=>i/30*1000;
          ctx.fillStyle='#20332e';ctx.fillRect(0,0,840,320);
          ctx.fillStyle='#e5ceac';ctx.font='18px Georgia';
          ['Tree Golem','Fairy','Hunter'].forEach((name,j)=>ctx.fillText(name,85+j*280,28));
          ctx.save();ctx.scale(2,2);
          for(const [j,s] of actors.entries()){
            const before=beginFaeSpiritMotion(s,world);s.x+=6;s.moving=true;
            finishFaeSpiritMotion(s,before,1/30);
            drawFaeSpirit(ctx,s,{tier:2,scale:1},65+j*140,135);
          }
          ctx.restore();frames.push(canvas.toDataURL('image/png'));
          if([0,5,11,16,22,27,33,38].includes(i)){
            const column=[0,5,11,16,22,27,33,38].indexOf(i);
            for(let j=0;j<3;j++)st.drawImage(canvas,j*280,30,280,290,column*140,j*180,140,145);
          }
        }}finally{performance.now=clock;}
        return {frames,strip:strip.toDataURL('image/png')};
      });
      preview.frames.forEach((data,i)=>fs.writeFileSync(path.join(output,`frame-${String(i).padStart(3,'0')}.png`),Buffer.from(data.split(',')[1],'base64')));
      fs.writeFileSync(path.join(output,'step-contact-sheet.png'),Buffer.from(preview.strip.split(',')[1],'base64'));
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
