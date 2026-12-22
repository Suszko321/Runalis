import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const {createCanvas,Image}=createRequire(import.meta.url)(process.env.RUNALIS_CANVAS_MODULE||'@napi-rs/canvas');
globalThis.document={addEventListener(){},createElement:()=>createCanvas(1,1)};
globalThis.Image=class extends Image{set src(url){super.src=fs.readFileSync(fileURLToPath(url));}};
const {ITEMS}=await import('../src/data.js');
const {asset}=await import('../src/spriteArt.js');
const {drawEquippedArt}=await import('../src/equipmentArt.js');
const {BOSS_ARMORY_ART}=await import('../src/bossArmoryArtData.js');
const {itemIconMarkup,getGearVisualProfile}=await import('../src/gearVisualStyle.js');
const {itemSprite,drawItemSprite}=await import('../src/itemSprite.js');
const items=Object.values(ITEMS);
const sheets=new Set();
const catalogue=items.map(item=>{
 const profile=getGearVisualProfile(item.id,item);
 const icon=itemSprite(item,profile);
 assert(icon,'No sprite for '+item.id);
 const [name,index,cols,rows]=icon;
 assert(Number.isInteger(index)&&index>=0&&index<cols*rows,item.id+' outside '+name);
 assert(itemIconMarkup(item).includes(name+'.png'),item.id+' menu and world sprites differ');
 sheets.add(name);
 if(BOSS_ARMORY_ART[item.id])sheets.add(BOSS_ARMORY_ART[item.id].sheet);
 return {item,icon,profile};
});
await Promise.all([...sheets].map(name=>asset(name).settled));
const canvas=createCanvas(180,180),ctx=canvas.getContext('2d');
const visible=(x,y,side)=>ctx.getImageData(x,y,side,side).data.some((n,i)=>i%4===3&&n>32);
let weapons=0;
for(const {item,icon,profile} of catalogue){
 const [name,,cols,rows]=icon;
 const {image,ready}=asset(name);
 assert(ready&&image.width%cols===0&&image.height%rows===0,'Invalid sheet '+name);
 ctx.clearRect(0,0,180,180);
 assert(drawItemSprite(ctx,icon,90,90,32)&&visible(74,74,32),'Empty drop '+item.id);
 if(item.slot!=='weapon')continue;
 weapons++;
 for(const side of [-1,1]){
  ctx.clearRect(0,0,180,180);
  assert(drawEquippedArt(ctx,item.id,profile,90,90,side),'No weapon '+item.id);
  assert(visible(0,0,180),'Empty weapon '+item.id);
  assert(visible(86,86,9),'Detached grip '+item.id);
 }
}
console.log('PASS',items.length,'inventory and loot sprites,',weapons,'weapons in both orientations');
