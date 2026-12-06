const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createCanvas}=require(process.env.RUNALIS_CANVAS_MODULE);
(async()=>{
 const {drawCryoBeam}=await import('../src/cryomancerArt.js');
 const canvas=createCanvas(640,640),c=canvas.getContext('2d');
 const hash=()=>{let h=0,count=0;const d=c.getImageData(0,0,640,640).data;for(let i=0;i<d.length;i+=4)if(d[i+3]){count++;h=(h*31+d[i]+d[i+1]*3+d[i+2]*5+i)>>>0;}return {h,count};};
 let cases=0;
 for(let direction=0;direction<8;direction++)for(const length of [3,24,100,240])for(const contact of [false,true]){
  const angle=direction*Math.PI/4,channel={dirX:Math.cos(angle),dirY:Math.sin(angle),elapsed:.4,frostBeamLength:length,frostBeamContact:contact};
  const before=JSON.stringify(channel);
  c.clearRect(0,0,640,640);c.globalAlpha=.8;c.fillStyle='#aabbcc';c.imageSmoothingEnabled=true;
  drawCryoBeam(c,channel,320,333);const first=hash();
  assert(first.count>0);assert.equal(c.globalAlpha,.8);assert.equal(c.imageSmoothingEnabled,true);
  // napi Canvas caches the fillStyle getter across restore; verify its actual
  // restored paint output rather than the stale getter string.
  c.fillRect(0,0,1,1);const restored=c.getImageData(0,0,1,1).data;
  [170,187,204].forEach((v,i)=>assert(Math.abs(restored[i]-v)<=1));
  assert.equal(JSON.stringify(channel),before);
  c.clearRect(0,0,640,640);drawCryoBeam(c,channel,320,333);assert.deepEqual(hash(),first,'Repeated cameras must not advance particles');
  c.clearRect(0,0,640,640);channel.elapsed=.8;drawCryoBeam(c,channel,320,333);
  assert.notEqual(hash().h,first.h,'Frost stream must animate');cases++;
 }
 for(const length of [0,2,NaN,Infinity]){
  c.clearRect(0,0,640,640);drawCryoBeam(c,{dirX:1,dirY:0,elapsed:0,frostBeamLength:length},320,333);assert.equal(hash().count,0);
 }
 c.clearRect(0,0,640,640);
 drawCryoBeam(c,{dirX:1,dirY:0,elapsed:.4,frostBeamLength:40},120,213);
 const bytes=c.getImageData(0,0,640,640).data;
 for(let y=0;y<640;y++)for(let x=166;x<640;x++)assert.equal(bytes[(y*640+x)*4+3],0,'A clipped empty beam cannot draw a distant impact');
 const sheet=createCanvas(900,360),sc=sheet.getContext('2d');sc.fillStyle='#202c31';sc.fillRect(0,0,900,360);
 sc.font='17px Georgia';sc.fillStyle='#e5d3ae';sc.fillText('Frost Beam — channel and contact',24,28);
 for(const [i,elapsed] of [.12,.5,1,1.6].entries()){
  drawCryoBeam(sc,{dirX:1,dirY:0,elapsed,frostBeamLength:360,frostBeamContact:i>0},28,85+i*78);
  drawCryoBeam(sc,{dirX:.82,dirY:-.572,elapsed,frostBeamLength:260,frostBeamContact:i>0},490,110+i*78);
 }
 fs.mkdirSync('tmp/frost-beam-art',{recursive:true});fs.writeFileSync('tmp/frost-beam-art/beam-phases.png',sheet.toBuffer('image/png'));
 console.log(`PASS ${cases} Frost Beam direction/length/contact cases, deterministic phases, animation, context/actor preservation and clipped empty endpoint`);
})().catch(error=>{console.error(error);process.exitCode=1;});
