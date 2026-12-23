// Small shared material library. Coordinates are tight, bottom-centred cutouts.
// Delay each request until a scene needs it, including the first-frame loader.
import {loadArtImage} from './worldArtLoading.js';

export const sceneryRects = {produce:[1,1,254,239],
  forge:[257,1,254,232],
  cart:[513,1,253,254],
  tower:[1,257,183,254],
  arch:[257,257,254,237],
  cargo:[513,257,254,192],
  pine:[1,513,158,254],
  oak:[257,513,254,251],
  snag:[513,513,231,254],
  slate:[1,769,254,241],
  fern:[257,769,254,225],
  log:[513,769,254,219],
  pier:[1,1025,127,254],
  effigy:[257,1025,196,254],
  fire:[513,1025,118,254],
  rubble:[1,1281,243,254],
  mine:[257,1281,254,250],
  ivy:[513,1281,254,251],
  chapel:[1,1537,226,254],
  ruins:[257,1537,245,254],
  keep:[513,1537,202,254],
  fountain:[1,1793,231,254],
  tent:[257,1793,254,231],
  thorn:[513,1793,239,254],
  shrine:[1,2049,219,254],
  trade:[257,2049,254,209],
  vault:[513,2049,252,254],
  well:[1,2305,218,254],
  saint:[257,2305,196,254],
  gallows:[513,2305,244,254],
  wheat:[1,2561,254,184],
  fence:[257,2561,254,139],
  crop:[513,2561,254,166],
  lamp:[1,2817,147,254],
  standard:[257,2817,115,254],
  camp:[513,2817,254,227],
  inn:[1,3073,382,381],
  smith:[385,3073,382,375],
  cottage:[1,3457,382,312],
  manor:[385,3457,382,350],
  hearth:[769,1,245,254],
  anvil:[769,257,254,203],
  weapons:[769,513,254,251],
  shelves:[769,769,238,254],
  cot:[769,1025,155,254],
  desk:[769,1281,254,235]};
export const estateRects = {
  gatehouse:[1,1,500,510], lodge:[513,1,510,453],
  gateCottage:[1,513,462,510], ironFence:[513,513,510,341],
  waypost:[1,1025,164,254], postings:[257,1025,195,254], votive:[513,1025,171,254],
  coffer:[1,1281,254,229], seat:[257,1281,254,218], ruinTower:[513,1281,207,254],
  oakDoors:[1,1537,136,254], roses:[257,1537,240,254],
  fieldstone:[1,1793,254,142], canopy:[257,1793,246,254],
  crane:[1,2049,239,254], beacon:[257,2049,108,254],
  mooring:[1,2305,254,223], boiler:[257,2305,246,254]
};
export const provinceRects={
 StarInstrument:[1,1,191,254],Spire:[257,1,146,254],BellFrame:[513,1,223,254],
 Aqueduct:[1,257,254,197],CausewayPier:[257,257,254,232],InscribedWall:[513,257,254,202],
 Waterwheel:[1,513,254,250],FerryHull:[257,513,254,234],Sluice:[513,513,254,234],
 Scales:[1,769,252,254],TimberStack:[257,769,254,146],FishRack:[513,769,254,250],
 DyeLine:[1,1025,254,239],MadderBed:[257,1025,254,248],ReedBed:[513,1025,251,254],
 WardStakes:[1,1281,254,247],StormHarp:[257,1281,200,254],GlassBloom:[513,1281,247,254]
};
const images = new Map();
export function material(name) {
  if (typeof Image==='undefined') return null;
  if (!images.has(name)) {
    const file=name+(name==='gates-stairs'||name==='scenery'||name==='estate'||name==='landmarks'||name==='province'?'.png':'.webp');
    images.set(name,loadArtImage(new URL('../assets/environment/highlands/'+file,import.meta.url).href));
  }
  const entry=images.get(name);
  return entry.ready?entry.image:null;
}

export function materialKey(...names) {
  return names.map(name=>material(name)?1:0).join('');
}

export function scenery(c,name,x,foot,w,h) {
  const sheet=material(estateRects[name]?'estate':'scenery');
  if (!sheet) return false;
  const rect=estateRects[name]||sceneryRects[name];
  c.drawImage(sheet,...rect,Math.round(x-w/2),Math.round(foot-h),Math.round(w),Math.round(h));
  return true;
}

// Draw rectangular regions on the live canvas as aligned image crops.
// Setting a bitmap pattern on the main canvas can stall all later draws.
export function surfaceRect(c,image,x,y,w,h,worldX=x,worldY=y){
  const u=Math.round(worldX),v=Math.round(worldY);
  for(let dy=0;dy<h;){
    const sy=((v+dy)%image.height+image.height)%image.height;
    const ch=Math.min(h-dy,image.height-sy);
    for(let dx=0;dx<w;){
      const sx=((u+dx)%image.width+image.width)%image.width;
      const cw=Math.min(w-dx,image.width-sx);
      c.drawImage(image,sx,sy,cw,ch,Math.round(x)+dx,Math.round(y)+dy,cw,ch);
      dx+=cw;
    }
    dy+=ch;
  }
}

// A world-space pattern keeps the same phase across chunk and camera boundaries.
export function surfacePattern(c,name,ox=0,oy=0) {
  const image=material(name);
  if (!image) return null;
  const pattern=c.createPattern(image,'repeat');
  if (ox||oy) pattern.setTransform(new DOMMatrix().translate(-Math.round(ox),-Math.round(oy)));
  return pattern;
}

const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
// Reuse the rasterized falloff. This avoids evaluating radial gradients
// per fixture and keeps subpixel dithering fixed to the object on a pan.
let lightDisc,shadowDisc;
function falloff(light) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const c=canvas.getContext('2d');
  const g=c.createRadialGradient(128,128,light?0:6,128,128,128);
  if(light){
    g.addColorStop(0,'#ffac48');
    g.addColorStop(.19,'rgba(251,117,33,.65)');
    g.addColorStop(.54,'rgba(216,85,19,.25)');
    g.addColorStop(1,'rgba(167,54,9,0)');
  }else{
    g.addColorStop(0,'#090910');
    g.addColorStop(.48,'rgba(9,9,16,.68)');
    g.addColorStop(1,'rgba(10,10,18,0)');
  }
  c.fillStyle=g;
  c.fillRect(0,0,256,256);
  return canvas;
}
export function glow(c,x,y,r,intensity=.55,alive=true) {
  if(typeof document==='undefined')return;
  lightDisc??=falloff(true);
  r*=.72;
  const step=alive&&!motion?.matches?Math.floor(performance.now()/95):0;
  const pulse=step?1+.047*Math.sin(step*1.8)+.03*Math.sin(step*.77):1;
  c.save();
  c.globalCompositeOperation='lighter';
  c.globalAlpha*=Math.min(1,intensity*pulse*.38);
  c.drawImage(lightDisc,Math.round(x-r),Math.round(y-r),Math.round(r*2),Math.round(r*2));
  c.restore();
}

export function shade(c,x,y,w,h,strength=.72) {
  if(typeof document==='undefined')return;
  shadowDisc??=falloff(false);
  c.save();
  c.globalAlpha*=strength;
  c.drawImage(shadowDisc,Math.round(x-w),Math.round(y-h),Math.round(w*2),Math.round(h*2));
  c.restore();
}

export function brazier(c,x,y,h=84) {
  if (!material('scenery')) return false;
  shade(c,x+4,y,h*.48,h*.16);
  scenery(c,'fire',x,y,h*.46,h);
  const flame=y-h*.77;
  glow(c,x,flame,h*1.33,.78);
  if (!motion?.matches) {
    const step=Math.floor(performance.now()/85);
    c.save();
    for (let i=0;i<5;i++) {
      const age=(step+i*7)%19;
      c.fillStyle=age<7?'#fff1a0':'#ff9031';
      c.globalAlpha=(1-age/19)*.95;
      c.fillRect(Math.round(x+Math.sin(i*8+age*.38)*(4+age*.43)),Math.round(flame-age*h*.031),2,3);
    }
    c.restore();
  }
  return true;
}

export function gate(c,x,y,w,h) {
  if (!scenery(c,'arch',x,y,w,h)) return false;
  for (const side of [-1,1]) glow(c,x+side*w*.36,y-h*.36,Math.min(95,w*.30),.75);
  return true;
}

// Static dressing only. Keep quest interactables and their changing states on
// their own rendering paths.
const furniture={
  bench:['seat',69,46],bankChest:['coffer',54,48],forge:['hearth',106,104],anvil:['anvil',56,45],weaponRack:['weapons',86,82],
  alchemyTable:['shelves',86,88],infirmaryCot:['cot',56,88],
  contractTable:['desk',72,63],mapTable:['desk',83,72]
};
const dressing={
  lantern:['lamp',44,80],banner:['standard',49,110],campfire:['camp',48,46],
  crateStack:['cargo',64,48],supplyWagon:['cart',134,119],well:['well',77,78],
  quarantineTent:['tent',119,99],smallBoulder:['slate',52,39],
  ruinWall:['rubble',77,68],statue:['saint',70,105],fallenLog:['log',92,48],
  pine:['pine',78,132],willow:['oak',108,110]
};
export function drawDressing(c,o,x,y,actor) {
  const type=o.propType;
  if(o.interactable||o.kind!=='worldDressing'&&o.kind!=='townProp')return false;
  if(type==='banner'&&o.color!=='#793e3b')return false;
  if(type==='brazier')return brazier(c,x,y,64);
  const entry=dressing[type]||(o.kind==='townProp'&&furniture[type]);
  if(!entry||!material('scenery'))return false;
  const [name,width,height]=entry,scale=o.scale||1,w=width*scale,h=height*scale;
  shade(c,x+w*.13,y,w*.72,h*.21);
  c.save();
  if(actor&&actor.y<o.y+14&&actor.y>o.y-h-6&&Math.abs(actor.x-o.x)<w*.55)c.globalAlpha*=.15;
  const flip=type==='lantern'&&o.lanternFacing===-1;
  if(flip){c.translate(Math.round(x)*2,0);c.scale(-1,1);}
  scenery(c,name,x,y+5,w,h);
  if(type==='forge')glow(c,x,y-h*.3,108,.68);
  if(type==='alchemyTable'||name==='desk')glow(c,x-w*.29,y-h*.55,64,.32);
  if(type==='lantern')glow(c,x+w*.32,y-h*.61,94,.67);
  if(type==='campfire')glow(c,x,y-16,69,.34);
  c.restore();
  return true;
}

// Distant, slowly moving backdrop visible only outside the playable plateau.
export function gorge(c,cam) {
  const view=material('gorge');
  if (!view) return;
  const w=Math.max(view.width,c.canvas.width+280),h=Math.max(view.height,c.canvas.height+190);
  const x=Math.round(-Math.min(w-c.canvas.width,Math.max(0,cam.x*.17)));
  const y=Math.round(-Math.min(h-c.canvas.height,Math.max(0,cam.y*.16)));
  c.drawImage(view,x,y,w,h);
}
