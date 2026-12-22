import {TILE} from './data.js';
import {scenery,shade,surfacePattern} from './highlandArt.js';

// Bake into the existing ground chunks. Sample the same neighbours outside every
// chunk so windrows and the bottom of rock faces don't stop at a cache seam.
function random(x,y) {
  const n=Math.imul(x+913,374761393)^Math.imul(y-13,668265263);
  return (Math.imul(n^(n>>>13),1274126177)>>>0)/4294967296;
}

function ground(t) {
  return t&&!t.bridge&&!t.connector&&!t.causeway&&!t.echorynInterior&&!t.structureId&&
    (!t.bellwadeGround||t.bellwadeGround==='meadow')&&t.biome!=='water'&&t.biome!=='wall'&&t.biome!=='cliff';
}

export function dressTerrain(c,world,ox,oy,size) {
  const heath=surfacePattern(c,'heath',ox,oy),rock=surfacePattern(c,'crag',ox,oy);
  const river=surfacePattern(c,'river',ox,oy);
  if (!heath||!rock) return;
  c.save();
  const left=ox/TILE,top=oy/TILE,right=left+size/TILE,bottom=top+size/TILE;
  for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
    const t=world.tiles[j]?.[i];
    if(!t)continue;
    const x=i*TILE-ox,y=j*TILE-oy;
    if(t.biome==='water'&&river&&!t.bridge&&(!t.bellwadeGround||t.bellwadeGround==='meadow')){
      c.globalAlpha=.62;c.fillStyle=river;
      c.fillRect(x,y,TILE,TILE);
      if(ground(world.tiles[j-1]?.[i])){
        c.fillStyle='#151c20';c.fillRect(x,y,TILE,4);
      }
    }else if(ground(t)){
      const waste=t.ecology==='ascension'||t.biome==='dead';
      const swale=Math.sin(i*.35+Math.cos(j*.37))+Math.cos(j*.42+i*.12);
      c.globalAlpha=waste ? .41 : .55+swale*.055;
      c.fillStyle=waste?rock:heath;
      c.fillRect(x,y,TILE,TILE);
    }else if((t.biome==='cliff'||t.biome==='wall')&&!t.structureId&&!t.connector){
      c.globalAlpha=.85;c.fillStyle=rock;c.fillRect(x,y,TILE,TILE);
      if(ground(world.tiles[j-1]?.[i])){
        c.fillStyle='#97835a';c.fillRect(x,y,TILE,2);
      }
    }
  }
  c.globalAlpha=1;
  for(let j=top-1;j<=bottom+2;j++)for(let i=left-1;i<=right;i++){
    const row=world.tiles[j],t=row?.[i];
    if(!ground(t)||t.roadId||t.biome==='path'||t.terraceStyle)continue;
    const n=random(i,j);
    const verge=row[i-1]?.roadId||row[i+1]?.roadId||world.tiles[j-1]?.[i]?.roadId||world.tiles[j+1]?.[i]?.roadId;
    const cluster=Math.cos(i*.41+j*.18)+Math.sin(j*.58);
    if((t.ecology==='ascension'||t.biome==='dead')&&random(j+3,i)>.35)continue;
    if(n>(verge ? .29 : .095+cluster*.052))continue;
    const x=i*TILE-ox+7+random(i*7,j)*19,y=j*TILE-oy+10+random(i,j*7)*20;
    const width=16+Math.floor(random(j,i)*34);
    const barren=t.ecology==='ascension'||t.biome==='dead';
    shade(c,x+4,y,width*.8,width*.24,.52);
    scenery(c,barren||random(i+11,j)<.22?'slate':'fern',x,y,width,width*(barren ? .52 : .64));
  }
  c.restore();
}
