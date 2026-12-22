import fs from 'node:fs';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';
const {createCanvas,Image}=createRequire(import.meta.url)(process.env.RUNALIS_CANVAS_MODULE);
globalThis.document={addEventListener(){},createElement:()=>createCanvas(1,1)};globalThis.Image=class extends Image{set src(v){super.src=fs.readFileSync(fileURLToPath(v));}};
const {drawCustomHead}=await import('../src/headArt.js');
const {humanHeadLayout}=await import('../src/humanHeadLayout.js');const {drawWearableArt}=await import('../src/equipmentArt.js');const {asset,spriteArtStatus}=await import('../src/spriteArt.js');const {ITEMS}=await import('../src/data.js');const {getGearVisualProfile}=await import('../src/gearVisualStyle.js');const {armorMotionFamily}=await import('../src/armorMotionArt.js');
const canvas=createCanvas(120,120),ctx=canvas.getContext('2d');
for(const bodyType of ['male','female'])for(const hairStyle of ['short','ponytail','long','shaved']){
 const h=humanHeadLayout({bodyType,hairStyle,facing:'down'}),neckX=bodyType==='female'&&hairStyle==='ponytail'?2:0;assert.equal(h.mouth.x,neckX);assert.equal(h.chin.x,neckX);assert.equal(h.brow.x,neckX);
}
drawWearableArt(ctx,getGearVisualProfile('leatherArmor',ITEMS.leatherArmor||{}),'down',60,80);
for(let i=0;i<100&&spriteArtStatus().some(a=>!a.ready&&!a.failed);i++)await new Promise(r=>setTimeout(r,10));
let count=0;
for(const family of ['leather','plate','cloth']){
 const id=Object.keys(ITEMS).find(id=>ITEMS[id].slot==='chest'&&armorMotionFamily(getGearVisualProfile(id,ITEMS[id]),'chest')===family),profile=getGearVisualProfile(id,ITEMS[id]);
 for(const facing of ['down','right','up','left'])for(const pose of [{state:'idle'},{state:'walk',gaitKey:2},{state:'charge'},{state:'attack',attacking:true,phase:'strike'}]){
  ctx.clearRect(0,0,120,120);assert(drawWearableArt(ctx,profile,facing,60,80,0,pose));const data=ctx.getImageData(0,0,120,57).data;
  for(let i=3;i<data.length;i+=4)assert.equal(data[i],0,`${family}/${facing}/${pose.state}: chest paints head area`);count++;
 }
}
drawCustomHead(ctx,{facing:'up'});
asset('human-female');
for(let i=0;i<100&&spriteArtStatus().some(a=>!a.ready&&!a.failed);i++)await new Promise(r=>setTimeout(r,10));
// Compare the face anchor to the actual front-facing atlas neck, independently
// of the layout's offset constant. Pixel centres sit half a pixel inside a cell.
ctx.clearRect(0,0,120,120);ctx.drawImage(asset('human-female').image,0,0);
const collar=ctx.getImageData(0,33,64,1).data,neckPixels=[];
for(let x=0;x<64;x++){const i=x*4;if(collar[i+3]&&collar[i]>151&&collar[i+1]>92&&collar[i]>collar[i+1]*1.1)neckPixels.push(x);}
assert(neckPixels.length);
const neckCenter=(Math.min(...neckPixels)+Math.max(...neckPixels)+1)/2-32;
for(const hairStyle of ['tied','ponytail'])assert.equal(humanHeadLayout({bodyType:'female',hairStyle,facing:'down'}).chin.x,neckCenter);
for(const facing of ['right','up','left'])assert.equal(humanHeadLayout({bodyType:'female',hairStyle:'tied',facing}).originX,0);
for(const bodyType of ['male','female'])for(const hairStyle of ['short','ponytail','long','shaved']){
 ctx.clearRect(0,0,120,120);ctx.save();ctx.translate(60,80);drawCustomHead(ctx,{bodyType,hairStyle,facing:'up',skin:'#ffd1bd',hair:'#245ded'});ctx.restore();
 const neck=ctx.getImageData(60,54,1,5).data;
 for(let i=3;i<neck.length;i+=4)assert(neck[i]>0,`${bodyType}/${hairStyle}: north-facing neck has a gap`);
}
console.log(`PASS: front heads use their torso neck anchor; ${count} chest/direction/pose renders leave the head area untouched.`);
