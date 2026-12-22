import {inView,isProjected,raiseCourse,facePlane} from './worldView.js';
import {TILE} from './data.js';
import {material,surfaceRect,surfacePattern,scenery,brazier,shade,glow} from './highlandArt.js';

// A north wall rises into the solid tiles above it. Check each column's
// headroom independently so a thin partition never covers another corridor.
function course(tiles,x,y) {
  if(tiles[y]?.[x]?.biome!=='wall')return 0;
  let n=1;
  while(n<4&&tiles[y-n]?.[x]?.biome==='wall')n++;
  return n;
}

const styles={
  crypt:['effigy','pier','rubble','#729d98'],
  mine:['mine','slate','pier','#b47b46'],
  wild:['thorn','log','fern','#789045'],
  chapel:['saint','pier','effigy','#d8b771'],
  abyss:['gallows','pier','rubble','#af4644'],
  void:['ruins','pier','slate','#958aca']
};
function styleFor(w){
  const id=[w.dungeonId,w.theme,w.name].join(' ');
  if(/thornrootHollow|lastwatch/i.test(id))return 'crypt';
  if(/orchard|thorn|grove|garden|root/i.test(id))return 'wild';
  if(/iron|mine|mill|well|aqueduct/i.test(id))return 'mine';
  if(/demon|cult|veyr|lastdawn|infernal/i.test(id))return 'abyss';
  if(/holy|chapel|choir|aureate/i.test(id))return 'chapel';
  if(/cosmic|spire|ascension|vault/i.test(id))return 'void';
  return 'crypt';
}

function drawFace(c,style,arcade,i,j,depth,raised) {
  const left=i*TILE,y=j*TILE,h=depth*TILE;
  const natural=style==='mine'||style==='wild';
  c.save();
  if(raised&&!natural)raiseCourse(c,y);
  if(!natural){
    const sx=(i*TILE)%arcade.width;
    const first=Math.min(TILE,arcade.width-sx);
    c.drawImage(arcade,sx,arcade.height-h,first,h,left,y-h,first,h);
    if(first<TILE)c.drawImage(arcade,0,arcade.height-h,TILE-first,h,left+first,y-h,TILE-first,h);
    c.fillStyle='#17171f';c.fillRect(left,y-h,TILE,6);
    c.fillStyle='#908274';c.fillRect(left,y-h+5,TILE-1,2);
  }else{
    // Reveal the crag beneath the shadow for unworked rock faces.
    const face=c.createLinearGradient(0,y-h,0,y);
    face.addColorStop(0,'rgba(15,14,19,0)');
    face.addColorStop(.6,style==='mine'?'rgba(148,91,47,.32)':'rgba(73,93,45,.30)');
    face.addColorStop(1,'rgba(5,5,12,.66)');
    c.fillStyle=face;c.fillRect(left,y-h,TILE,h);
    if(i%2===1)scenery(c,style==='mine'?'slate':'fern',left+16,y+2,63,Math.min(h,32+(i*j%23)));
  }
  c.fillStyle='rgba(6,7,13,.65)';c.fillRect(left,y-4,TILE,6);
  c.restore();
  const shadow=c.createLinearGradient(0,y,0,y+TILE);
  shadow.addColorStop(0,'rgba(5,6,10,.81)');shadow.addColorStop(1,'rgba(9,10,16,0)');
  c.fillStyle=shadow;c.fillRect(left,y,TILE,TILE);
}

function drawFixture(c,style,tiles,i,j,depth){
  const left=i*TILE,y=j*TILE,h=depth*TILE;
  if(course(tiles,i-1,j-1)>=3&&course(tiles,i+1,j-1)>=3){
    const choice=(Math.floor(i/3)+j*7)%6,x=left+16;
    if(choice%3===0){
      brazier(c,x,y,79);
      glow(c,x,y+5,148,.52);
    }else{
      const name=styles[style][choice%3===1?0:choice===2?1:2];
      const high=['pier','effigy','saint','thorn','gallows'].includes(name);
      const height=high?h-7:70,width=name==='pier'?47:high?81:76;
      shade(c,x,y,width*.68,13,.86);
      scenery(c,name,x,y,width,height);
      if(name==='mine'||name==='saint'||name==='effigy')glow(c,x,y-21,81,.39);
    }
  }
}

// Keep the static courses in bounded world-space chunks. A door that
// changes a tile invalidates only the chunks sampling that tile. Animated
// flames, actor shadows and combat effects are never cached.
const chunksByWorld=new WeakMap(),chunkSize=16,span=TILE*chunkSize;
function chunkAt(cache,tiles,style,bx,by,arcade,raised){
  const key=by+','+bx;
  const x0=Math.max(0,bx*chunkSize-2),y0=Math.max(0,by*chunkSize-5);
  const x1=Math.min(tiles[0].length,(bx+1)*chunkSize+2);
  const y1=Math.min(tiles.length,(by+1)*chunkSize+6);
  let stamp=style+raised;
  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
    const biome=tiles[j][i]?.biome;
    stamp+=biome==='wall'?'#':biome==='water'?'~':biome?'.':' ';
  }
  let chunk=cache.get(key);
  cache.delete(key);
  if(!chunk||chunk.stamp!==stamp){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=span;
    const c=canvas.getContext('2d');
    c.imageSmoothingEnabled=false;
    c.translate(-bx*span,-by*span);
    paintStone(c,tiles,x0,y0,x1,y1,style,arcade,raised);
    chunk={canvas,stamp};
  }
  cache.set(key,chunk);
  if(cache.size>20)cache.delete(cache.keys().next().value);
  return chunk.canvas;
}

export function drawDungeonRelief(c,w,cam,viewport){
  if(!['dungeon','sideZone'].includes(w.mode)||!w.tiles?.length)return;
  const style=styleFor(w),tiles=w.tiles;
  const floor=material(style==='wild'?'heath':style==='mine'?'road':'slabs');
  const crag=material('crag'),arcade=material('arcade');
  if(!floor||!crag||!arcade||!material('scenery')||typeof document==='undefined')return;
  const raised=isProjected(c);
  const width=viewport?.width||c.canvas.width,height=viewport?.height||c.canvas.height;
  // A camera can see beyond the generated grid at outermost rooms.
  c.save();
  c.translate(-Math.ceil(cam.x),-Math.ceil(cam.y));
  const edge=(x,y,w,h)=>{
    surfaceRect(c,crag,x,y,w,h);
    c.fillStyle='rgba(5,6,14,.66)';c.fillRect(x,y,w,h);
  };
  const right=tiles[0].length*TILE,bottom=tiles.length*TILE;
  const x=Math.ceil(cam.x),y=Math.ceil(cam.y);
  if(x<0)edge(x,y,-x,height);
  const start=Math.max(0,x),spanWidth=Math.min(x+width,right)-start;
  if(y<0)edge(start,y,spanWidth,-y);
  if(x+width>right)edge(right,y,x+width-right,height);
  if(y+height>bottom)edge(start,bottom,spanWidth,y+height-bottom);
  let cache=chunksByWorld.get(w);
  if(!cache)chunksByWorld.set(w,cache=new Map());
  for(let by=Math.max(0,Math.floor(y/span));by*span<Math.min(bottom,y+height);by++){
    for(let bx=Math.max(0,Math.floor(x/span));bx*span<Math.min(right,x+width);bx++){
      if(!inView(c,bx*span-x,by*span-y,span,span))continue;
      c.drawImage(chunkAt(cache,tiles,style,bx,by,arcade,raised),bx*span,by*span);
    }
  }
  // Include the light radius of fixtures just outside the viewport.
  const x0=Math.max(0,Math.floor(x/TILE)-5),y0=Math.max(0,Math.floor(y/TILE)-5);
  const x1=Math.min(tiles[0].length,Math.ceil((x+width)/TILE)+5);
  const y1=Math.min(tiles.length,Math.ceil((y+height)/TILE)+6);
  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
    if(i%3!==1||!tiles[j][i]||tiles[j][i].biome==='wall')continue;
    const depth=course(tiles,i,j-1);
    if(depth>=3){
      c.save();facePlane(c,j*TILE);
      drawFixture(c,style,tiles,i,j,depth);
      c.restore();
    }
  }
  c.restore();
}

function paintStone(c,tiles,x0,y0,x1,y1,style,arcade,raised){
  const floor=surfacePattern(c,style==='wild'?'heath':style==='mine'?'road':'slabs');
  const crag=surfacePattern(c,'crag');
  const walls=new Path2D(),ground=new Path2D(),ledges=new Path2D();
  const sides=new Path2D(),feet=new Path2D(),faces=[];
  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
    const tile=tiles[j][i];
    if(!tile)continue;
    const x=i*TILE,y=j*TILE;
    if(tile.biome==='wall'){
      walls.rect(x,y,TILE,TILE);
      continue;
    }
    if(tile.biome!=='water')ground.rect(x,y,TILE,TILE);
    const depth=course(tiles,i,j-1);
    if(depth)faces.push([i,j,depth]);
    if(tiles[j][i-1]?.biome==='wall'){
      ledges.rect(x-10,y,7,TILE);
      sides.rect(x-3,y,5,TILE);feet.rect(x+2,y,10,TILE);
    }
    if(tiles[j][i+1]?.biome==='wall'){
      ledges.rect(x+TILE+2,y,8,TILE);
      sides.rect(x+TILE-2,y,4,TILE);
    }
    if(tiles[j+1]?.[i]?.biome==='wall'){
      ledges.rect(x,y+TILE,TILE,8);
      sides.rect(x,y+TILE+8,TILE,5);
      feet.rect(x,y+TILE-5,TILE,5);
    }
  }
  c.fillStyle=crag;c.fill(walls);
  c.fillStyle='rgba(5,6,14,.66)';c.fill(walls);
  // Retain the authored carpets, tracks, workstations and room markings.
  c.globalAlpha=style==='mine' ? .32 : .47;c.fillStyle=floor;c.fill(ground);
  c.globalAlpha=.095;c.fillStyle=styles[style][3];c.fill(ground);
  c.globalAlpha=1;
  c.fillStyle='#5c554c';c.fill(ledges);
  c.fillStyle='#17151b';c.fill(sides);
  c.fillStyle='rgba(5,6,11,.35)';c.fill(feet);
  for(const [i,j,d] of faces)drawFace(c,style,arcade,i,j,d,raised);
}
