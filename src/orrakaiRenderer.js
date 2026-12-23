import {scenery,material,materialKey,surfacePattern,shade,brazier,gate,gorge,glow} from './highlandArt.js';
import {TILE} from './data.js';
import {ORRAKAI_SOUTH_WALL_ROW,partitionGap} from './orrakaiLayout.js';
import {insideHouse,houseDoor} from './houseLayout.js';
import {drawHouseLeaf} from './houseArt.js';
import {drawTownDetailArt} from './environmentArt.js';
import {drawPropSprite,terrainPattern,asset} from './spriteArt.js';
import {loadArtImage,watchArtLoad} from './worldArtLoading.js';

const cache=new WeakMap(),fades=new WeakMap();
const shinglePatterns=new WeakMap();
let shingleTile;
let rects=[],civicRects=[];
let atlas=null,ready=false;
let civic=null,civicReady=false;
const southWallTop=ORRAKAI_SOUTH_WALL_ROW*TILE-11;
const southWallFoot=ORRAKAI_SOUTH_WALL_ROW*TILE+40;
async function loadKit(file,names,loaded){
 if(typeof Image==='undefined')return;
 try{
  const url=new URL('../assets/environment/orrakai/'+file,import.meta.url),response=await fetch(url);
  if(!response.ok)throw new Error('Missing Orrakai manifest: '+file);
  const manifest=await response.json(),art=loadArtImage(new URL(manifest.image,url).href);
  await art.settled;
  if(art.decoded)loaded(art.image,names.map(name=>manifest.sprites[name]));
  else console.warn('Orrakai art unavailable:',manifest.image);
 }catch(error){console.warn(error);}
}
const watchArchitecture=watchArtLoad(loadKit('manifest.json',['guildRoof','smithRoof','shrineRoof','timberRoof','retainingWall','timberWall','gate','stairs'],(image,regions)=>{atlas=image;rects=regions;ready=true;}));
const watchCivic=watchArtLoad(loadKit('civic-manifest.json',['burgundyMarket','ochreMarket','cliff','cliffVariant','openDoor','window','walkway','well'],(image,regions)=>{civic=image;civicRects=regions;civicReady=true;}));
export function orrakaiArtReady(){watchArchitecture();watchCivic();return ready&&civicReady;}
export function orrakaiArtKey(){watchArchitecture();watchCivic();return `${ready}:${civicReady}`;}
export function orrakaiArchitectureReady(){watchArchitecture();return ready;}
function sprite(c,i,x,y,w,h){if(!ready){watchArchitecture();return false;}c.drawImage(atlas,...rects[i],Math.round(x),Math.round(y),Math.round(w),Math.round(h));return true;}
function civicSprite(c,i,x,y,w,h){if(!civicReady){watchCivic();return false;}c.drawImage(civic,...civicRects[i],Math.round(x),Math.round(y),Math.round(w),Math.round(h));return true;}
export function drawOrrakaiCliffFace(c,x,y,w,h,variant=0){return civicSprite(c,2+variant,x,y,w,h);}
export function orrakaiShinglePattern(c){
 if(!orrakaiArchitectureReady())return null;
 if(!shingleTile){
  shingleTile=document.createElement('canvas');shingleTile.width=82;shingleTile.height=86;
  const tile=shingleTile.getContext('2d');
  const [x,y]=rects[3];
  tile.imageSmoothingEnabled=false;tile.filter='brightness(1.05) saturate(.25)';
  tile.drawImage(atlas,x+54,y+108,116,122,0,0,82,86);
  tile.filter='none';tile.globalCompositeOperation='source-atop';
  tile.fillStyle='rgba(64,50,81,.33)';tile.fillRect(0,0,82,86);
 }
 if(!shinglePatterns.has(c))shinglePatterns.set(c,c.createPattern(shingleTile,'repeat'));
 return shinglePatterns.get(c);
}
function box(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function noise(x,y){let n=Math.imul(x+31,374761393)^Math.imul(y+19,668265263);n=Math.imul(n^(n>>>13),1274126177);return (n>>>0)/4294967295;}
function masonry(c,x,y,w,h,timber=false,camera={x:0,y:0}){
 box(c,'#27251f',x,y,w,h);
 for(let j=0;j<h;j+=14)for(let i=-((j/14)%2)*14;i<w;i+=28){const left=Math.max(0,i),width=Math.min(i+26,w)-left;if(width<=0)continue;const n=noise(Math.round(x+camera.x+i),Math.round(y+camera.y+j));box(c,['#575247','#615b4e','#6e6554','#494940'][Math.floor(n*4)],x+left,y+j,width,12);box(c,'#827866',x+left,y+j,width,2);}
 box(c,'#9b8c70',x,y,w,4);box(c,'#302920',x,y+h-4,w,4);
 if(timber){for(let i=0;i<w;i+=64){box(c,'#211d18',x+i,y,9,h);box(c,'#68503a',x+i+2,y+2,3,h-4);}box(c,'#3b2b20',x,y+h-12,w,8);}
}
function wall(c,x,y,w,h=62,timber=false,camera={x:0,y:0}){
 if(!ready){watchArchitecture();masonry(c,x,y,w,h,timber,camera);return;}
 const count=Math.ceil(w/(timber?126:150)),width=w/count;
 for(let i=0;i<count;i++)sprite(c,timber?5:4,x+i*width,y,width+1,h);
}
function cobbles(c,x,y,w,h){
 const texture=surfacePattern(c,'road')||terrainPattern(c,2);if(texture){c.fillStyle=texture;c.fillRect(x,y,w,h);box(c,'rgba(96,67,34,.2)',x,y,w,h);return;}
 box(c,'#494537',x,y,w,h);
 for(let row=0;row<h;row+=13)for(let col=-12;col<w;col+=25){const px=col+(row/13%2)*12,n=noise(px+x,row+y);c.fillStyle=['#716652','#756b57','#655e4d','#807159','#5d594b'][Math.floor(n*5)];c.beginPath();c.roundRect(x+px+1,y+row+1,22,10,3);c.fill();if(n>.7)box(c,'#948164',x+px+4,y+row+2,12,1);}
}
// Shared material kit for the same surviving architecture in the frontier.
export function drawOrrakaiWallArt(c,x,y,w,h=72,vertical=false,camera={x:0,y:0}){
 if(!vertical)return wall(c,x,y,w,h,false,camera);
 if(!ready||w<18)return masonry(c,x,y,w,h,false,camera);
 // Continue the same masonry course around north/south curtain walls.
 const [sx,sy,sw,sh]=rects[4],rows=Math.ceil(h/108);
 c.save();c.translate(x+w,y);c.rotate(Math.PI/2);
 for(let row=0;row<rows;row++){
  const begin=Math.floor(row*h/rows),end=Math.floor((row+1)*h/rows);
  c.drawImage(atlas,sx+12,sy,sw-24,sh,begin,0,end-begin,w);
 }
 c.restore();
 box(c,'rgba(12,11,16,.35)',x+w-6,y,6,h);
 box(c,'rgba(231,198,148,.39)',x,y,2,h);
}
export function drawOrrakaiWallCap(c,x,y,w,h,camera){
 masonry(c,x+3,y+5,w-3,h-5,false,camera);
 if(!ready)return;
 // Turn the capstone course along the wall while leaving its small face upright.
 const [sx,sy,sw]=rects[4];
 c.save();c.translate(x+w-6,y);c.rotate(Math.PI/2);
 c.drawImage(atlas,sx+49,sy+24,sw-96,30,0,0,h-2,w-7);
 c.restore();
}
export function drawOrrakaiStairArt(c,x,y,w,h){return sprite(c,7,x,y,w,h);}
export function drawOrrakaiStairRun(c,x,y,w,h){
 if(!ready){watchArchitecture();return false;}
 drawTownStairs(c,x,y,w,h,false);
 return true;
}
function drawTownStairs(c,x,y,w,h,overhang=true){
 if(!ready){for(let dy=0;dy<h;dy+=8)box(c,dy%16?'#5a5142':'#9b8e72',x,y+dy,w,8);return;}
 const [sx,sy,sw,sh]=rects[7];
 // The first tread meets the landing. The atlas rails taper toward that tread,
 // so map their inner edges to the sides of the connector on every row.
 const firstTread=35,lastTread=376,railScale=overhang ? .42 : .28;
 for(let dy=overhang?-Math.floor(firstTread*h/(lastTread-firstTread)):0;dy<h;dy++){
  const progress=Math.max(0,dy/h);
  const row=Math.min(sh-1,Math.round(firstTread+dy*(lastTread-firstTread)/h));
  const left=Math.round(81-25*progress),right=Math.round(262+24*progress);
  const leftRail=Math.round(left*railScale),rightRail=Math.round((sw-right)*railScale);
  c.drawImage(atlas,sx,sy+row,left,1,x-leftRail,y+dy,leftRail,1);
  c.drawImage(atlas,sx+left,sy+row,right-left,1,x,y+dy,w,1);
  c.drawImage(atlas,sx+right,sy+row,sw-right,1,x+w,y+dy,rightRail,1);
 }
}
function groundCanvas(world){
 const surface=document.createElement('canvas');surface.width=world.width*TILE;surface.height=world.height*TILE;
 const c=surface.getContext('2d');c.imageSmoothingEnabled=false;
 if(!civicReady)box(c,'#171f20',0,0,surface.width,surface.height);
 // Bounded authored cliff faces frame the playable plateau.
 for(let y=0;y<surface.height;y+=155)for(const x of [0,60,2150,2220])civicSprite(c,2+(y%2),x,y,155,210);
 for(let x=0;x<surface.width;x+=140)for(const y of [0,1420])civicSprite(c,2+(x%3?1:0),x,y,170,220);
 c.save();c.beginPath();c.rect(5*TILE,6*TILE,62*TILE,39*TILE);c.clip();cobbles(c,5*TILE,6*TILE,62*TILE,39*TILE);c.restore();
 // Green edge gardens and earthen cart aprons are broad authored surfaces.
 for(const [x,y,w,h] of [[5,6,5,12],[5,21,2,10],[5,35,10,9],[59,35,8,9],[47,6,19,11]]){
  c.fillStyle=surfacePattern(c,'heath')||terrainPattern(c,0)||'#434c34';c.fillRect(x*TILE,y*TILE,w*TILE,h*TILE);
  box(c,'rgba(21,24,14,.22)',x*TILE,y*TILE,w*TILE,h*TILE);
 }
 // Worn cart routes and irregular garden verges break up the broad paving.
 for(const [cx,cy,rx,ry,index] of [[36,39,4,4,1],[43,40,3,3,1],[11,38,5,4,1],[54,11,6,4,1],[63,25,2,5,0],[31,25,1.2,3,1]]){
  c.save();c.beginPath();for(let i=0;i<18;i++){const a=i*Math.PI/9,r=.87+noise(i,cx)*.13;const x=(cx+Math.cos(a)*rx*r)*TILE,y=(cy+Math.sin(a)*ry*r)*TILE;i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.clip();c.globalAlpha=index ? .38 : .65;c.fillStyle=(!index&&surfacePattern(c,'heath'))||terrainPattern(c,index)||'#61543c';c.fill();c.restore();
 }
 // A continuous paved walk gives the south doorways a landing inside the wall.
 const southWalk=(ORRAKAI_SOUTH_WALL_ROW-1)*TILE;
 c.save();c.beginPath();c.rect(5*TILE,southWalk,62*TILE,TILE);c.clip();cobbles(c,5*TILE,southWalk,62*TILE,TILE);c.restore();
 // Staggered stair landings and the maintained paving describe the route through the square.
 for(const t of world.terraces){
  for(let x=5;x<67;){
   const connector=t.stairs.find(([a,b])=>x>=a&&x<=b);
   if(connector){x=connector[1]+1;
   }else{let end=x+1;while(end<67&&!t.stairs.some(([a,b])=>end>=a&&end<=b))end++;wall(c,x*TILE,t.y*TILE,(end-x)*TILE,t.h*TILE);box(c,'#b29a73',x*TILE,t.y*TILE-4,(end-x)*TILE,5);box(c,'rgba(15,17,17,.35)',x*TILE,(t.y+t.h)*TILE,(end-x)*TILE,14);x=end;}
  }
  for(const [a,b] of t.stairs)drawTownStairs(c,a*TILE,t.y*TILE,(b-a+1)*TILE,t.h*TILE);
 }
 // Town perimeter is a genuine inaccessible edge, rather than scattered ruined props.
 wall(c,4*TILE,5*TILE-45,29*TILE,76);wall(c,40*TILE,5*TILE-45,28*TILE,76);
 for(const x of [4,67]){const spans=x===67?[[6,21],[30,14]]:[[6,38]];for(const [y,h] of spans){masonry(c,x*TILE,y*TILE,32,h*TILE);box(c,'#94856b',x*TILE,y*TILE,8,h*TILE);}}
 // The south approach stays visibly traversable beyond the arch.
 c.save();c.beginPath();c.rect(35*TILE,ORRAKAI_SOUTH_WALL_ROW*TILE,3*TILE,3*TILE);c.clip();cobbles(c,35*TILE,ORRAKAI_SOUTH_WALL_ROW*TILE,3*TILE,3*TILE);c.restore();
 for(const [x,y] of [[5,18],[10,18],[46,32],[51,32],[56,32],[61,32]])civicSprite(c,2+(x%2),x*TILE,y*TILE-7,5*TILE,3*TILE+18);
 civicSprite(c,6,5*TILE,6*TILE-20,5*TILE,3*TILE+20);
 // Pine silhouettes are rooted only in inaccessible margins, never across streets.
 for(const [x,y,s] of [[2,10,1.7],[2,24,1.9],[1,36,1.8],[70,16,1.5],[70,30,1.8],[69,44,1.5]]){
  if(!scenery(c,'pine',x*TILE,y*TILE,100*s,167*s))drawPropSprite(c,9,x*TILE,y*TILE,s);
 }
 for(const [x,y] of [[5,16],[6,17],[9,17],[5,28],[6,30],[6,43],[13,43],[61,9],[65,14],[66,17],[66,26],[64,29],[66,42]]){
  shade(c,x*TILE,y*TILE,43,13);
  scenery(c,'fern',x*TILE,y*TILE,45,38);
 }
 for(const b of world.buildings){
  const x=b.x*TILE,y=b.y*TILE,w=b.w*TILE,h=b.h*TILE;
  shade(c,x+w*.56,y+h+6,w*.86,67,.86);
  shade(c,x+w,y+h*.6,77,h*.8,.66);
  box(c,'rgba(12,12,10,.3)',x+14,y+16,w+16,h+10);
  box(c,'#352b22',x,y,w,h);
  c.fillStyle=terrainPattern(c,b.id==='shrine'?4:3)||'#67503b';c.fillRect(x,y,w,h);
  box(c,'rgba(32,23,17,.22)',x,y,w,h);
  if(b.id==='shrine'||b.id==='guild'){
    const rx=x+(b.door-.5)*TILE,ry=y+30,rh=h-42;box(c,b.id==='shrine'?'#a39578':'#663b35',rx,ry,3*TILE,rh);
    for(const dx of [4,88])box(c,'#bc995e',rx+dx,ry+2,3,rh-4);
    for(let j=12;j<rh-10;j+=28){for(const dx of [10,82]){box(c,'#aa8452',rx+dx,ry+j,4,6);}const cy=ry+j;c.strokeStyle=b.id==='shrine'?'#c2b38b':'#885445';c.lineWidth=2;c.beginPath();c.moveTo(rx+48,cy-7);c.lineTo(rx+58,cy);c.lineTo(rx+48,cy+7);c.lineTo(rx+38,cy);c.closePath();c.stroke();}
  }
  if(b.id==='alchemist'){
    c.save();
    c.strokeStyle='#554838';c.lineJoin='round';c.lineCap='butt';c.lineWidth=27;
    c.beginPath();c.moveTo(x+9.5*TILE,y+4.5*TILE);c.lineTo(x+TILE,y+4.5*TILE);c.lineTo(x-12,y+4*TILE);c.stroke();
    c.strokeStyle='#9c8159';c.lineWidth=23;c.stroke();
    c.strokeStyle='#796343';c.lineWidth=17;c.stroke();
    c.restore();
  }
  // The roof disappears indoors. Keep the room's corners in shadow and
  // let a short band of warmer light fall across the floor from the door.
  const light=c.createRadialGradient(x+w*.5,y+h*.58,0,x+w*.5,y+h*.58,Math.hypot(w,h)*.52);
  light.addColorStop(0,'rgba(249,169,77,.08)');
  light.addColorStop(.72,'rgba(17,10,9,.23)');
  light.addColorStop(1,'rgba(5,5,11,.8)');
  c.fillStyle=light;c.fillRect(x,y,w,h);
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  if(b.facing==='west')glow(c,x+10,y+(b.door+1)*TILE,130,.4,false);
  else glow(c,(b.x+b.door+1)*TILE,y+h-10,130,.4,false);
  c.restore();
  const dx=(b.x+b.door)*TILE,dy=(b.y+b.h-1)*TILE;
  if(b.facing==='west'){
   box(c,'#b3a080',x,y+b.door*TILE,32,64);box(c,'#e0c08c',x+4,y+b.door*TILE+2,3,60);continue;
  }
  box(c,'#b3a080',dx,dy,64,32);box(c,'#e0c08c',dx+2,dy+25,60,3);
 }
 return surface;
}
function cliffSkirt(c,world,cam){
 const lip=world.height*TILE;
 if(cam.y+c.canvas.height<lip-132)return;
 // The southern road continues over a stone viaduct into the valley.
 const dx=36.5*TILE-cam.x,dy=lip-cam.y;
 if(dx>-96&&dx<c.canvas.width+96){
  // Keep the exit paved across the lip. The cliff face drops away below it.
  c.save();
  c.translate(Math.round(dx),Math.round(dy));
  const road=material('road');
  if(road){
   const length=Math.max(228,c.canvas.height-dy);
   for(let i=0;i<length;i+=76)c.drawImage(road,214,102,96,76,-48,38+i,96,76);
   for(let i=0;i<length;i+=76)for(const side of [-1,1])wall(c,side*48-7,38+i,14,76);
   // A fixed crop avoids making the main framebuffer a pattern target.
   c.drawImage(road,214,102,96,70,-48,-32,96,70);
   for(const side of [-1,1])wall(c,side*48-7,-32,14,71);
   const haze=c.createLinearGradient(0,30,0,265);
   haze.addColorStop(0,'#49536c00');haze.addColorStop(1,'#728098b0');box(c,haze,-55,38,110,length+76);
  }
  c.restore();
 }
 const start=Math.max(0,Math.floor(cam.x/83)-1);
 const end=Math.min(Math.ceil(world.width*TILE/83),Math.ceil((cam.x+c.canvas.width)/83)+1);
 for(let i=start;i<=end;i++){
  const x=i*83-cam.x,n=noise(i,91);
  if(i===14)continue;
  const base=lip-cam.y;
  // Extend the crags beyond the surface cache so its straight bottom never
  // cuts off the rock silhouettes. The exit remains clear in the middle.
  c.save();
  c.beginPath();c.rect(i<14?dx-1500:dx+54,base-130,1446,319);c.clip();
  civicSprite(c,2+i%2,x-71,base-96+n*14,166,151+n*71);
  c.restore();
  if(n>.69)scenery(c,'pine',x,base+28,89,157);
 }
}
export function drawOrrakaiGround(c,world,camera){
 if(!world.orrakaiRevision)return false;
 if(camera.y<200||camera.y+c.canvas.height>1390||camera.x<200||camera.x+c.canvas.width>2100)gorge(c,camera);
 const loaded=[materialKey('road','heath','scenery'),orrakaiArtKey(),asset('terrain-core')?.ready,asset('props-core')?.ready].join(':');
 let record=cache.get(world);if(!record||record.ready!==loaded){record={ready:loaded,surface:groundCanvas(world)};cache.set(world,record);}
 // One immutable 13.5 MiB surface per live capital, released with the world.
 const sx=Math.max(0,Math.floor(camera.x)),sy=Math.max(0,Math.floor(camera.y));
 const w=Math.min(c.canvas.width+2,record.surface.width-sx),h=Math.min(c.canvas.height+2,record.surface.height-sy);
 if(w>0&&h>0)c.drawImage(record.surface,sx,sy,w,h,sx-camera.x,sy-camera.y,w,h);
 cliffSkirt(c,world,camera);
 return true;
}
function frontSegments(b){const x=b.x*TILE,y=(b.y+b.h)*TILE,w=b.w*TILE;if(b.facing==='west')return [[x,y,w]];return [[x,y,b.door*TILE],[(b.x+b.door+2)*TILE,y,w-(b.door+2)*TILE]];}
function visible(c,b,cam){return (b.x+b.w)*TILE>cam.x-100&&b.x*TILE<cam.x+c.canvas.width+100&&(b.y+b.h)*TILE>cam.y-100&&b.y*TILE<cam.y+c.canvas.height+150;}
function side(c,x,y,h,camera){c.fillStyle=terrainPattern(c,5,camera)||'#484339';c.fillRect(x,y-55,18,h+55);box(c,'rgba(21,18,14,.26)',x,y-55,18,h+55);box(c,'#81735b',x,y-55,4,h+55);for(let j=0;j<h+55;j+=20)box(c,'#9e8d6e',x,y-55+j,10,2);}
// Preserve the opening and opaque stone piers. Feather a small window in
// the roof directly over each party member, including split-screen players.
let archSurface;
function drawGateLayer(c,foot,cam,party){
 const width=288,height=208,left=32*TILE,top=foot-height;
 const x=left-cam.x,y=top-cam.y;
 const covered=party.filter(a=>Math.abs(a.x-left-width/2)<width/2+16&&a.y+18<foot&&a.y>top-24);
 function draw(target,dx,dy){
  if(!gate(target,dx+width/2,dy+height,width,height))sprite(target,6,dx,dy,width,height);
 }
 if(!covered.length){draw(c,x,y);return;}
 if(!archSurface){
  archSurface=document.createElement('canvas');
  archSurface.width=width+160;archSurface.height=height+160;
 }
 const g=archSurface.getContext('2d');
 g.clearRect(0,0,archSurface.width,archSurface.height);
 g.imageSmoothingEnabled=false;
 draw(g,80,80);
 g.save();
 g.globalCompositeOperation='destination-out';
 for(const a of covered){
  const u=80+Math.round(a.x-left),v=80+Math.round(a.y-top)-13;
  const mask=g.createRadialGradient(u,v,43,u,v,80);
  mask.addColorStop(0,'#000');mask.addColorStop(1,'transparent');
  g.fillStyle=mask;g.fillRect(u-80,v-80,160,160);
 }
 g.restore();
 c.drawImage(archSurface,Math.round(x-80),Math.round(y-80));
}
export function queueOrrakaiPerimeterLayers(c,world,cam,layers,party=[]){
 if(!world.orrakaiRevision)return;
 const x=Math.round(cam.x),y=Math.round(cam.y);
 if(southWallFoot>=y&&southWallTop<y+c.canvas.height){
  layers.push({sortY:southWallFoot,drawActor:()=>{
   wall(c,4*TILE-x,southWallTop-y,29*TILE,southWallFoot-southWallTop);
   wall(c,40*TILE-x,southWallTop-y,28*TILE,southWallFoot-southWallTop);
  }});
 }
 // The sprite's open arch reveals the actors behind it. Near-side actors, NPCs
 // and party members are drawn over the same masonry by the normal foot sort.
 for(const foot of [6*TILE,southWallFoot]){
  if(foot<y||foot-223>y+c.canvas.height||41*TILE<x||32*TILE>x+c.canvas.width)continue;
  layers.push({sortY:foot,drawActor:()=>{
   c.save();drawGateLayer(c,foot,cam,party);c.restore();
  }});
 }
 // Set the fire bowls on the solid cheeks at each stair landing.
 for(const t of world.terraces)for(const [a,b] of t.stairs){
  const foot=(t.y+t.h)*TILE;
  for(const px of [a*TILE-58,(b+1)*TILE+58]){
   if(px<x-120||px>x+c.canvas.width+120||foot<y-100||foot>y+c.canvas.height+170)continue;
   layers.push({anchor:{x:px,y:foot},sortY:foot,drawActor:()=>brazier(c,px-x,foot-y,83)});
  }
 }
 const pineFoot=47*TILE;
 if(pineFoot>=y&&pineFoot-225<y+c.canvas.height){
  for(const [tileX,scale] of [[5,1.7],[18,1.4],[57,1.8]]){
   const px=tileX*TILE-x;
   if(px<-115||px>c.canvas.width+115)continue;
   layers.push({anchor:{x:px+x,y:pineFoot},sortY:pineFoot,drawActor:()=>scenery(c,'pine',px,pineFoot-y,83*scale,125*scale)||drawPropSprite(c,9,px,pineFoot-y,scale)});
  }
 }
}
export function drawOrrakaiWalls(c,world,cam,player){
 if(!world.orrakaiRevision)return;
 // Snap the texture origin and its wall geometry together, including smooth
 // fractional camera movement. Offscreen ground canvases keep their zero origin.
 cam={x:Math.round(cam.x),y:Math.round(cam.y)};
 for(const b of world.buildings){if(!visible(c,b,cam))continue;const x=b.x*TILE-cam.x,y=b.y*TILE-cam.y,w=b.w*TILE,h=b.h*TILE;
  wall(c,x,y-48,w,74,b.id!=='shrine',cam);
  if(b.facing==='west'){
   side(c,x,y,b.door*TILE,cam);
   side(c,x,y+(b.door+2)*TILE+55,TILE-55,cam);
  }else side(c,x,y,h-14,cam);
  side(c,x+w-18,y,h-14,cam);
  if(b.id==='shrine')for(const dx of [56,144,280,384])civicSprite(c,5,x+dx,y-40,22,61);
  c.save();
  const face=insideHouse(b,player)?16:62;
  for(const [sx,sy,sw] of frontSegments(b))wall(c,sx-cam.x,sy-cam.y-face,sw,face+6,true,cam);
  const dx=(b.x+b.door)*TILE-cam.x,dy=(b.y+b.h)*TILE-cam.y;
  if(b.facing==='west'){
   const gap=y+(b.door+1)*TILE;
   for(const sy of [gap-37,gap+32])scenery(c,'oakDoors',x+6,sy,15,46);
   c.save();c.font='bold 11px Georgia';c.textAlign='right';c.fillStyle='#f6ddac';c.fillText(b.name,x-10,gap-4);c.restore();
  }else{
  civicSprite(c,4,dx-10,dy-64,84,72);
  if(b.doorId)drawHouseLeaf(c,b.doorX-cam.x,dy-1,!!houseDoor(world,b.doorId)?.opened,53);
  else if(!insideHouse(b,player)){
   // Shops have open thresholds. Leave the centre free of closed leaves.
   box(c,'#20191a',dx+12,dy-48,40,45);
   scenery(c,'oakDoors',dx+14,dy-3,9,46);
   scenery(c,'oakDoors',dx+50,dy-3,9,46);
   box(c,'#a17e53',dx+17,dy-5,30,3);
  }
  c.save();c.font='11px Georgia';c.textAlign='center';c.fillStyle='#d9c294';c.fillText(b.workshopName||b.name,dx+TILE,dy+19);
  if(b.workshopName){c.font='9px Georgia';c.fillStyle='#b4aa91';c.fillText(b.name,dx+TILE,dy+31);}
  c.restore();
  }
  c.restore();
  // Partition endpoints use the same rows as collision.
  const px=(b.x+b.partition)*TILE-cam.x;
  const [gapStart,gapEnd]=partitionGap(b);
  side(c,px,y+TILE,(gapStart-1)*TILE,cam);
  if(gapEnd<b.h-1)side(c,px,y+gapEnd*TILE,(b.h-1-gapEnd)*TILE-14,cam);
 }
}
function overlap(actor,x,y,w,h){return actor&&actor.x+15>x&&actor.x-15<x+w&&actor.y>y&&actor.y-54<y+h;}
function outline(c,p,cam){const x=Math.round(p.x-cam.x),y=Math.round(p.y-cam.y);c.save();c.strokeStyle='rgba(255,224,161,.8)';c.lineWidth=2;c.beginPath();c.moveTo(x-6,y-43);c.lineTo(x+6,y-43);c.lineTo(x+9,y-31);c.lineTo(x+14,y-14);c.lineTo(x+7,y-12);c.lineTo(x+5,y+2);c.lineTo(x-5,y+2);c.lineTo(x-7,y-12);c.lineTo(x-14,y-14);c.lineTo(x-9,y-31);c.closePath();c.stroke();c.restore();}
export function drawOrrakaiOverhead(c,world,player,cam,actors=[]){
 if(!world.orrakaiRevision)return;
 const depthActors=[...actors,...world.objects.filter(o=>o.kind==='npc')];
 let views=fades.get(world);if(!views){views=new WeakMap();fades.set(world,views);}let state=views.get(player);if(!state){state={values:{}};views.set(player,state);}
 let obstructed=false;
 for(const b of world.buildings){if(!visible(c,b,cam))continue;
  const x=b.x*TILE,y=b.y*TILE,w=b.w*TILE,h=b.h*TILE;
  const roofOverlap=overlap(player,x-8,y-58,w+16,h+6);
  const alpha=insideHouse(b,player)?0:1;state.values[b.id]=alpha;
  // Each front wall sorts at its own feet; do not redraw it over actors standing in front.
  for(const [sx,sy,sw] of frontSegments(b))if(depthActors.some(a=>a.y<sy&&overlap(a,sx,sy-62,sw,68))){
    c.save();c.globalAlpha=Math.min(.16+.84*alpha,overlap(player,sx,sy-62,sw,68)&&player.y<sy ? .13 : 1);wall(c,sx-cam.x,sy-cam.y-62,sw,68,true);c.restore();
  }
  if(alpha>.008){c.save();c.globalAlpha=alpha;
    if(!sprite(c,b.roof,x-12-cam.x,y-66-cam.y,w+24,h+8)){box(c,'#583f37',x-12-cam.x,y-66-cam.y,w+24,h+8);}
    c.restore();if(roofOverlap&&alpha>.2)obstructed=true;
  }
  // Warm threshold lamps and restrained pools of light identify open doorways.
  if(b.facing==='west'){
   const gap=y+(b.door+1)*TILE-cam.y;
   for(const sy of [gap-33,gap+34]){
    glow(c,x-cam.x-5,sy,79,.45);
    scenery(c,'lamp',x-cam.x-6,sy+8,18,33);
   }
   continue;
  }
  const dx=(b.x+b.door+1)*TILE-cam.x,dy=(b.y+b.h)*TILE-cam.y;
  c.save();
  glow(c,dx,dy-12,67,.19);
  glow(c,dx-37,dy-26,107,.5);
  box(c,'#2b251c',dx-41,dy-35,9,16);box(c,'#ffd18b',dx-39,dy-33,5,10);c.restore();
 }
 for(const o of world.objects){

  if(o.propType==='forge'||o.propType==='candleCluster'||o.propType==='purificationBrazier'){
    const x=o.x-cam.x,y=o.y-cam.y-15;if(x<-100||x>c.canvas.width+100||y<-100||y>c.canvas.height+100)continue;
    const radius=o.propType==='forge'?100:42,g=c.createRadialGradient(x,y,2,x,y,radius);g.addColorStop(0,o.propType==='forge'?'rgba(255,113,36,.25)':'rgba(255,211,117,.17)');g.addColorStop(1,'rgba(255,158,64,0)');c.fillStyle=g;c.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
 }
 if(obstructed)outline(c,player,cam);
 if(world.orrakaiDebug){
   c.save();c.strokeStyle='#71d9d0';c.lineWidth=1;for(const b of world.buildings)c.strokeRect(b.x*TILE-cam.x,b.y*TILE-cam.y,b.w*TILE,b.h*TILE);
   for(let y=Math.max(0,Math.floor(cam.y/TILE));y<Math.min(world.height,(cam.y+c.canvas.height)/TILE);y++)for(let x=Math.max(0,Math.floor(cam.x/TILE));x<Math.min(world.width,(cam.x+c.canvas.width)/TILE);x++)if(world.tiles[y][x].passable===false){c.fillStyle='rgba(242,56,64,.25)';c.fillRect(x*TILE-cam.x,y*TILE-cam.y,TILE,TILE);}c.restore();
 }
}
export function getOrrakaiCutawayState(world,player){return {...fades.get(world)?.get(player)?.values};}

// Existing objects remain interaction targets; their presentation becomes a workstation.
export function drawOrrakaiFixture(c,o,cam,player){
 if(!o.orrakaiFixture)return false;const x=o.x-cam.x,y=o.y-cam.y;
 // The arch already marks the exit. Keep its interaction, and leave the
 // passage clear of the old square sign and a second label.
 if(o.id==='orrakaiSouthGate'||o.id==='orrakaiFrontierRoadGate')return true;
 switch(o.kind){
 case 'blacksmithService':drawTownDetailArt(c,7,x,y,34,34);break;
 case 'alchemistService':drawTownDetailArt(c,8,x,y,52,45);break;
 case 'guildClerk':drawTownDetailArt(c,9,x,y,58,44);break;
 case 'classTrainerService':drawTownDetailArt(c,5,x,y,38,59);break;
 case 'shrine':scenery(c,'votive',x,y+7,62,90);break;
 case 'bankService':scenery(c,'coffer',x,y+7,57,49);break;
 case 'marketStall':{
  c.save();
  if(player&&player.y+18<o.y&&overlap(player,o.x-76,o.y-125,152,132))c.globalAlpha*=.26;
  const name=o.id==='orrakaiFoodStall'?'produce':o.id==='orrakaiPactStall'?'trade':'forge';
  const drawn=scenery(c,name,x,y+9,135,119)||civicSprite(c,o.id==='orrakaiFoodStall'?1:0,x-70,y-115,140,124);
  if(drawn)glow(c,x+(name==='forge'?28:54),y-69,80,.39);
  c.restore();
  if(drawn)break;
  box(c,'#38281e',x-43,y-65,5,71);box(c,'#38281e',x+38,y-65,5,71);box(c,'#6b3433',x-48,y-72,96,29);for(let i=0;i<6;i++)box(c,i%2?'#ad7750':'#804742',x-48+i*16,y-72,16,5);box(c,'#33251d',x-43,y-22,86,29);box(c,'#916640',x-45,y-26,90,9);for(let i=0;i<7;i++)box(c,['#d0a565','#668451','#a96549'][i%3],x-33+i*10,y-31,7,7);break;
 }
 default:scenery(c,'waypost',x+24,y,41,62);break;
 }
 if(player&&Math.hypot(player.x-o.x,player.y-o.y)<150){const labelY=y-(o.kind==='marketStall'?128:62);c.save();c.font='bold 11px Georgia';c.textAlign='center';c.fillStyle='#181713';c.fillRect(x-66,labelY-13,132,18);c.fillStyle='#eddbb4';c.fillText(o.name,x,labelY);c.restore();}
 return true;
}
