const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.RUNALIS_NODE_MODULES + '/playwright');

(async () => {
  const browser = await chromium.launch({channel:'msedge',headless:true});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:800}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const base = process.env.RUNALIS_URL || 'http://127.0.0.1:18785';
    const reference = process.env.RUNALIS_KEEP_REFERENCE;
    const software=!!process.env.RUNALIS_KEEP_SOFTWARE;
    if(software)await page.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,options){return get.call(this,type,type==='2d'?{...options,willReadFrequently:true}:options);};
    });
    await page.route('**/keep-performance-fixture', route => route.fulfill({contentType:'text/html',body:'<!doctype html><title>Keep performance</title>'}));
    if(reference){
      await page.route('**/src/lastDawnKeepArt-reference.js',route=>route.fulfill({contentType:'text/javascript',body:fs.readFileSync(reference,'utf8')}));
      const renderer=fs.readFileSync(path.join(__dirname,'../src/render.js'),'utf8').replace('./lastDawnKeepArt.js','./lastDawnKeepArt-reference.js');
      await page.route('**/src/render-keep-reference.js',route=>route.fulfill({contentType:'text/javascript',body:renderer}));
    }
    await page.goto(base + '/keep-performance-fixture');
    const report = await page.evaluate(async compareReference => {
      const art = await import('/src/lastDawnKeepArt.js');
      const oldArt = compareReference?await import('/src/lastDawnKeepArt-reference.js'):null;
      const {keepPoint} = await import('/src/lastDawnKeepLayout.js');
      const {orrakaiArchitectureReady} = await import('/src/orrakaiRenderer.js');
      const {asset,spriteArtStatus} = await import('/src/spriteArt.js');
      const {createWorld} = await import('/src/world.js');
      const {createPlayer,chooseClass} = await import('/src/player.js');
      const {draw} = await import('/src/render.js');
      const oldDraw = compareReference?(await import('/src/render-keep-reference.js')).draw:null;
      const world = createWorld(), player = createPlayer('Keep profile');
      chooseClass(player,'oathkeeper');
      const canvas = document.createElement('canvas');
      canvas.width=1100;canvas.height=700;document.body.append(canvas);
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled=false;
      const gate = keepPoint(0,-2), hall = keepPoint(0,12);
      const cameraFor = (actor,width=canvas.width,height=canvas.height) => ({x:actor.x-width/2,y:actor.y-height/2});
      function keep(viewer,camera,viewport,renderer=art) {
        const layers = [];
        renderer.drawLastDawnKeepGround(ctx,world,camera,viewport);
        renderer.queueLastDawnKeepLayers(ctx,world,viewer,camera,layers,viewport);
        for(const layer of layers.sort((a,b)=>a.sortY-b.sortY))layer.drawActor();
        renderer.drawLastDawnKeepRoof(ctx,world,viewer,camera,viewport);
        return layers.length;
      }
      const drawImage = ctx.drawImage.bind(ctx), fillRect = ctx.fillRect.bind(ctx);
      const filter = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'filter');
      let ops;
      ctx.drawImage=(...args)=>{if(ops)ops.images++;return drawImage(...args);};
      ctx.fillRect=(...args)=>{if(ops)ops.rects++;return fillRect(...args);};
      if(filter)Object.defineProperty(ctx,'filter',{get(){return filter.get.call(this);},set(value){if(ops&&value!=='none')ops.filters++;filter.set.call(this,value);}});
      asset('terrain-core');
      for(let i=0;i<100&&(!orrakaiArchitectureReady()||!spriteArtStatus().every(s=>s.ready||s.failed));i++)await new Promise(r=>setTimeout(r,30));
      if(!orrakaiArchitectureReady()||!asset('terrain-core').ready)throw Error('Keep art failed to decode');
      const camera = cameraFor(gate);
      Object.assign(player,gate);
      world.continentRuntime.activate([player],player);
      for(let i=0;i<8;i++)draw(ctx,world,player,camera);
      const measure = (step,frames=60) => {
        const durations=[];
        const start=performance.now();
        for(let i=0;i<frames;i++){
          const t=performance.now();step(i);durations.push(performance.now()-t);
        }
        // Force all queued canvas work to finish before recording elapsed time.
        ctx.getImageData(0,0,canvas.width,canvas.height);
        durations.sort((a,b)=>a-b);
        return {meanMs:+((performance.now()-start)/frames).toFixed(3),submitP95Ms:+durations[Math.floor(frames*.95)].toFixed(3)};
      };
      const walkCamera = i => ({x:camera.x+Math.floor(i/3),y:camera.y+i});
      ops={images:0,rects:0,filters:0};
      const layersAtGate=keep(player,camera),work=ops;
      ops=null;
      const keepOnly=measure(i=>{ctx.clearRect(0,0,canvas.width,canvas.height);keep(player,walkCamera(i));});
      const fullScene=measure(i=>draw(ctx,world,player,walkCamera(i)));
      const paired=[];
      if(oldDraw){
        for(let i=0;i<8;i++)oldDraw(ctx,world,player,walkCamera(i));
        for(let trial=0;trial<3;trial++){
          const samples={};
          const variants=trial%2?[['current',draw],['reference',oldDraw]]:[['reference',oldDraw],['current',draw]];
          for(const [name,renderer] of variants)samples[name]=measure(i=>renderer(ctx,world,player,walkCamera(i)));
          paired.push(samples);
        }
      }
      const distantCamera=cameraFor(keepPoint(0,-24));
      const layersUpRoad=keep(player,distantCamera);
      const split={width:550,height:350};
      const splitLayers=keep(player,cameraFor(gate,split.width,split.height),split);
      const fullLayers=keep(player,cameraFor(gate,split.width,split.height));
      function sample(viewer,cam,renderer){
        ctx.clearRect(0,0,canvas.width,canvas.height);keep(viewer,cam,undefined,renderer);
        return ctx.getImageData(0,0,canvas.width,canvas.height).data;
      }
      const inside={...player,...hall}, outside={...player,...gate};
      const hallCamera=cameraFor(hall);
      const open=sample(inside,hallCamera),closed=sample(outside,hallCamera),openAgain=sample(inside,hallCamera);
      let different=0,same=true;
      for(let i=0;i<open.length;i+=4){
        if(open[i]!==closed[i]||open[i+3]!==closed[i+3])different++;
        if(open[i]!==openAgain[i]||open[i+3]!==openAgain[i+3])same=false;
      }
      const shift=7, shifted=sample(outside,{...hallCamera,x:hallCamera.x+shift});
      let stable=0;
      for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width-shift;x++){
        const from=(y*canvas.width+x+shift)*4,to=(y*canvas.width+x)*4;
        if(closed[from]===shifted[to]&&closed[from+1]===shifted[to+1]&&closed[from+2]===shifted[to+2]&&closed[from+3]===shifted[to+3])stable++;
      }
      const parity=oldArt?[['gate',outside,camera],['closed hall',outside,hallCamera],['open hall',inside,hallCamera]].map(([label,viewer,cam])=>{
        const current=sample(viewer,cam),reference=sample(viewer,cam,oldArt);
        let visible=0,changed=0,alphaChanged=0;
        for(let i=0;i<current.length;i+=4){
          if(!current[i+3]&&!reference[i+3])continue;
          visible++;
          if(Math.abs(current[i+3]-reference[i+3])>3)alphaChanged++;
          // Near-transparent antialias edges can differ by several unpremultiplied RGB values.
          const a=current[i+3]/255,b=reference[i+3]/255;
          if(Math.max(Math.abs(current[i]*a-reference[i]*b),Math.abs(current[i+1]*a-reference[i+1]*b),Math.abs(current[i+2]*a-reference[i+2]*b),Math.abs(a-b)*255)>3)changed++;
        }
        return {label,visible,changed,alphaChanged};
      }):[];
      return {work,layersAtGate,layersUpRoad,splitLayers,fullLayers,keepOnly,fullScene,paired,cutaway:{different,same},stable:stable/((canvas.width-shift)*canvas.height),parity};
    },!!reference);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify(report,null,2));
    assert(report.cutaway.different>10000 && report.cutaway.same,'The two viewers must retain independent cutaways');
    if(!process.argv.includes('--baseline')){
      assert.equal(report.work.filters,0,'Warm Keep frames should not filter masonry again');
      assert.equal(report.work.rects,0,'Warm outside frames should copy static art rather than repaint it');
      assert.equal(report.layersUpRoad,0,'Keep layers should not be queued when the camera is still up the road');
      assert(report.splitLayers<report.fullLayers,'Split-screen must cull to the visible area of its view');
      assert(report.stable>.999,'Masonry and roof textures must stay registered as the camera moves');
      for(const view of report.parity){
        // Chromium's default and software canvas paths sample filtered masonry differently.
        assert(view.alphaChanged/view.visible<.001,`${view.label} silhouette diverged from baseline`);
        assert(view.changed/view.visible<(software ? .01 : .04),`${view.label} colors diverged from baseline`);
      }
    }
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
