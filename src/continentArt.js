// A modular, explicitly pixelated scenery kit. Every new silhouette is built
// from native world-pixel drawings and drawn without image
// smoothing. Art caches do not contain gameplay or alter collision.
import {provinceRects,scenery,shade,gate,brazier,glow,surfaceRect,material} from './highlandArt.js';
import {drawTownBuildingArt} from './environmentArt.js';
import {drawOrrakaiWallArt,drawOrrakaiWallCap} from './orrakaiRenderer.js';
import {drawForestKit} from './echorynRenderer.js';
import {makeNativeScenery} from './nativeSceneryArt.js';
import {WORLD_ART_STANDARD} from './worldArtDirection.js';

const MAX_ASSETS=160,pieces=new Map();
const floorPatterns=new WeakMap();
let cacheBytes=0;
const PALETTES={
 frontier:{ink:'#20261e',dark:'#3b4035',stone:'#666950',light:'#93917a',roof:'#5c4233',roofLight:'#866045',gold:'#b39b62',glass:'#879e8c',wood:'#6f5339',green:'#3c523b'},
 timber:{ink:'#231e19',dark:'#3e3428',stone:'#756b53',light:'#a49577',roof:'#614032',roofLight:'#96553e',gold:'#c3a267',glass:'#b19d68',wood:'#795538',green:'#50633e'},
 pass:{ink:'#192622',dark:'#303f35',stone:'#656b58',light:'#939782',roof:'#3d4840',roofLight:'#687763',gold:'#b6a679',glass:'#718f88',wood:'#625139',green:'#273e35'},
 aureate:{ink:'#333832',dark:'#666c5b',stone:'#c7c7a8',light:'#f0e5ba',roof:'#927942',roofLight:'#c3a365',gold:'#d9b95f',glass:'#537f98',wood:'#958362',green:'#698156'},
 imperial:{ink:'#282623',dark:'#48443a',stone:'#827d67',light:'#b8ae90',roof:'#763a38',roofLight:'#ae6250',gold:'#c9a064',glass:'#a38d63',wood:'#826044',green:'#617148'},
 fen:{ink:'#172a28',dark:'#2e4842',stone:'#586554',light:'#8b977c',roof:'#575b3e',roofLight:'#889273',gold:'#ac9f65',glass:'#739b8d',wood:'#685b3e',green:'#416450'},
 cosmic:{ink:'#272631',dark:'#45414e',stone:'#c0c1b3',light:'#e8e3cf',roof:'#767089',roofLight:'#b9afc8',gold:'#c8b978',glass:'#8a89b4',wood:'#656368',green:'#656f68'},
 blackglass:{ink:'#151d25',dark:'#273041',stone:'#4a5764',light:'#889caa',roof:'#3d4557',roofLight:'#778095',gold:'#9cacbd',glass:'#918db5',wood:'#5b6570',green:'#465563'}
};
const SCENERY={
 Tower:'tower',Pollard:'oak',Granary:'cottage',Abbey:'chapel',Market:'trade',Wagon:'cart',
 Fountain:'fountain',Cairn:'slate',Ruin:'ruins',House:'inn'
};
const KNOWN=new Set(['Court','Wall','House','Granary','Abbey','Tower','Gate','Pine','Willow','Farm','Market','Ruin','Aqueduct','CausewayPier','Spire','Sign','InscribedWall','TimberStack','Wagon','Fountain','Scales','Stairs','Boardwalk','FishRack','ReedBed','WardStakes','Bell','Brazier','Sluice','Cairn','SignalStandard','BellFrame','StarInstrument','Waterwheel','DyeLine','StormHarp','GlassBloom','MadderBed','Pollard','SailMill','FerryHull']);

export function drawContinentalObject(ctx,o,camera,player=null){
 if(!o?.propType?.startsWith('continent'))return false;
 const type=o.propType.slice(9);if(!KNOWN.has(type))return false;
 const x=Math.round(o.x-camera.x),y=Math.round(o.y-camera.y),w=Math.max(16,Math.round(o.artWidth||96)),h=Math.max(16,Math.round(o.artHeight||128));
 if(x+w/2<-32||x-w/2>ctx.canvas.width+32||y<-32||y-h>ctx.canvas.height+32)return true;
 ctx.save();ctx.imageSmoothingEnabled=false;
 // Roof/pier fading follows proximity behind their own silhouette, and is
 // presentation-only. It cannot remove walls or change traversable space.
 const canopy=type==='Pine'||type==='Pollard'||type==='Willow';
 if((canopy||o.fadeBehind)&&player&&Math.abs(player.x-o.x)<w*.5&&player.y<o.y+22&&player.y>o.y-h)ctx.globalAlpha*=canopy?.12:.3;
 if(type==='Wall'&&o.style==='orrakai'){
  // Exterior objects are specified around the centre of the wall footprint.
  const vertical=h>w;
  drawOrrakaiWallArt(ctx,x-w/2,y-h/2,w,h,vertical,{x:o.x-x,y:o.y-y});
  ctx.restore();return true;
 }
 if(type==='Farm'){
  const cols=Math.ceil(w/145),rows=Math.ceil(h/100);
  const sw=w/cols,sh=h/rows;
  const name=o.style==='wheat'||o.style==='aureate'?'wheat':'crop';
  let drawn=false;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   drawn=scenery(ctx,name,x-w/2+sw*(i+.5),y-h+sh*(j+1),sw,sh);
  }
  if(drawn){ctx.restore();return true;}
 }
 if(type==='Gate'&&gate(ctx,x,y+10,w,h)){ctx.restore();return true;}
 if(type==='Brazier'&&brazier(ctx,x,y,h)){ctx.restore();return true;}
 if(SCENERY[type]){
  const tall=type==='Tower',tree=type==='Pollard';
  const nw=tall?Math.max(w,h*.62):tree?w*.68:w,nh=tree?Math.max(h,w)*.68:h;
  if(!o.fadeBehind&&player&&player.y+18<o.y&&player.y>o.y-nh&&Math.abs(player.x-o.x)<nw*.48)ctx.globalAlpha*=.3;
  const variant=Number(o.variant||0);
  let name=SCENERY[type];
  if(type==='Ruin'||o.ruined)name=['vault','ruins','rubble','ivy'][variant%4];
  else if(type==='Tower'&&o.style!=='orrakai')name='keep';
  else if(type==='House')name=({aureate:'manor',fen:'cottage',pass:'smith'})[o.style]||'inn';
  else if(type==='Market')name=o.style==='cosmic'?'tent':variant%2?'produce':'forge';
  shade(ctx,x+nw*.15,y,nw*.72,Math.min(48,nh*.23));
  if(scenery(ctx,name,x,y,nw,nh)){
   if(tall)glow(ctx,x-nw*(name==='keep' ? .13 : 0),y-nh*.84,99,.63);
   if(type==='House'||type==='Market')glow(ctx,x+nw*.21,y-nh*.35,86,.33);
   ctx.restore();return true;
  }
 }
 if(type==='Wall'&&o.style!=='frontier'){
  const surface=material('slabs');
  if(surface){
   surfaceRect(ctx,surface,x-w/2,y-h,w,h,o.x-w/2,o.y-h);
   ctx.fillStyle='rgba(12,11,18,.35)';ctx.fillRect(x-w/2,y-h+6,w,h-6);
   ctx.fillStyle='#897d69';ctx.fillRect(x-w/2,y-h,w,2);
   ctx.fillStyle='#1c191d';ctx.fillRect(x-w/2,y-4,w,4);
   ctx.restore();return true;
  }
 }
 if(type==='Wall'&&o.style==='frontier'){
  const cameraOrigin={x:o.x-x,y:o.y-y};
  if(o.stoneCap)drawOrrakaiWallCap(ctx,x-w/2,y-h,w,h,cameraOrigin);
  else drawOrrakaiWallArt(ctx,x-w/2,y-h,w,h,!!o.vertical,cameraOrigin);
  ctx.restore();return true;
 }
 if(type==='House'&&o.useExistingArt&&drawTownBuildingArt(ctx,o.buildingIndex||0,x,y,h,w)){ctx.restore();return true;}
 if(type==='Pine'&&drawForestKit(ctx,o.kitIndex??(o.style==='pass'?4+Number(o.variant||0)%2:1),x,y,w*.7,h*.7)){ctx.restore();return true;}
 if(type==='Willow'&&drawForestKit(ctx,1,x,y,w*.66,h*.66)){ctx.restore();return true;}
 // Large horizontal courts reuse a native material swatch. A whole capital
 // court used 14 MiB by itself and could evict nearby buildings every frame.
 const artW=type==='Court'?140:w,artH=type==='Court'?120:h;
 const key=[type,o.style||'frontier',o.variant||0,artW,artH,!!o.ruined,!!o.openFront,!!o.damaged,!!o.vertical].join(':');
 const frame=provinceRects[type],sheet=frame&&material('province');
 let bitmap=sheet||pieces.get(key);
 if(!bitmap){bitmap=makeNativeScenery(type,{...o,artWidth:artW,artHeight:artH},PALETTES[o.style]||PALETTES.frontier);if(bitmap){
  const bytes=bitmap.width*bitmap.height*4;
  while(pieces.size&&(pieces.size>=MAX_ASSETS||cacheBytes+bytes>WORLD_ART_STANDARD.sceneryCacheBytes)){
   const oldest=pieces.keys().next().value,old=pieces.get(oldest);cacheBytes-=old.width*old.height*4;pieces.delete(oldest);
  }
  // Oversized authored pieces can draw without permanently occupying the cache.
  if(bytes<=WORLD_ART_STANDARD.sceneryCacheBytes){pieces.set(key,bitmap);cacheBytes+=bytes;}
 }}else if(!sheet){pieces.delete(key);pieces.set(key,bitmap);}
 if(bitmap&&type==='Court'){
  const road=material('road');
  if(road){
   surfaceRect(ctx,road,x-w/2,y-h,w,h,o.x-w/2,o.y-h);
   ctx.restore();return true;
  }
  let patterns=floorPatterns.get(ctx);if(!patterns){patterns=new WeakMap();floorPatterns.set(ctx,patterns);}
  let pattern=patterns.get(bitmap);if(!pattern){pattern=ctx.createPattern(bitmap,'repeat');patterns.set(bitmap,pattern);}
  ctx.translate(Math.round(x-w/2),y-h);ctx.fillStyle=pattern;ctx.fillRect(0,0,w,h);

 }else if(sheet){
  const height=Math.round(Math.min(h,w*frame[3]/frame[2]*1.22));
  if(player&&!o.fadeBehind&&player.y<o.y&&player.y>o.y-height&&Math.abs(player.x-o.x)<w*.46)ctx.globalAlpha*=.25;
  shade(ctx,x+w*.08,y-3,w*.6,Math.min(39,height*.18));
  ctx.drawImage(sheet,...frame,Math.round(x-w/2),y-height,w,height);
 }else if(bitmap)ctx.drawImage(bitmap,Math.round(x-w/2),y-h,w,h);
 if(bitmap&&type==='SailMill'){
  ctx.save();ctx.translate(x,y-h*.61);ctx.rotate(performance.now()*.00016);
  for(let vane=0;vane<4;vane++){
   ctx.rotate(Math.PI/2);ctx.fillStyle='#4e4534';ctx.fillRect(-2,-h*.37,4,h*.37);
   ctx.fillStyle='#c39954';ctx.fillRect(2,-h*.35,11,h*.25);
   ctx.fillStyle='#eee0a4';ctx.fillRect(3,-h*.35,3,h*.25);
   ctx.fillStyle='#88673d';for(let slat=0;slat<5;slat++)ctx.fillRect(2,-h*.34+slat*8,11,2);
  }
  ctx.fillStyle='#5b4936';ctx.fillRect(-4,-4,8,8);ctx.restore();
 }
 if(bitmap&&(type==='StormHarp'||type==='GlassBloom')){
  const time=performance.now()*.0007+o.x*.012,opacity=ctx.globalAlpha;
  for(let i=0;i<4;i++){
   const phase=(time*.38+i*.25)%1;
   ctx.fillStyle=i%2?'#f5dfae':'#d4c7ed';ctx.globalAlpha=opacity*(1-phase*.55);
   ctx.fillRect(Math.round(x+Math.sin(time+i*2)*w*.32),Math.round(y-h*(.25+phase*.73)),2,3);
  }
 }
 if(bitmap&&type==='MadderBed'&&(o.variant||0)%2===0){
  // Two white cabbage moths quarter the blooms, then settle between flights.
  const time=performance.now()*.001+o.y*.07;
  for(let i=0;i<2;i++){
   const beat=time+i*3,flight=Math.max(0,Math.sin(beat*.55)),px=Math.round(x+Math.cos(beat)*w*.24),py=Math.round(y-h*.48-flight*13+Math.sin(beat*3)*2);
   const wing=Math.sin(beat*15)>0?3:1;
   ctx.fillStyle='#756949';ctx.fillRect(px,py,2,3);
   ctx.fillStyle='#eee6ab';ctx.fillRect(px-wing,py-1,wing,2);ctx.fillRect(px+2,py-2,wing,2);
  }
 }
 ctx.restore();return !!bitmap;
}

export function continentalArtCacheStatus(){return {cachedPieces:pieces.size,maxPieces:MAX_ASSETS,pixelUnit:1,cacheBytes,maxBytes:WORLD_ART_STANDARD.sceneryCacheBytes};}
export function clearContinentalArtCache(){pieces.clear();cacheBytes=0;}
