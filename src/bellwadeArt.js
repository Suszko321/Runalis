import {scenery,surfacePattern,materialKey,shade,glow} from './highlandArt.js';
import {TILE} from './data.js';
import {BELLWADE,BELLWADE_DRAIN,PILGRIM_CROSSING,insideBellwade} from './bellwadeLayout.js';
import {isBellwadeMill,BELLWADE_ROOM} from './bellwadeQuestData.js';
import {drawBloomActor,drawBloomEnding,drawLysaActor,drawVesselSeal} from './bellwadeBossSprites.js';
import {bellwadeReducedMotion,drawBellwadeHazards} from './bellwadeBossEffects.js';

let reducedMotion;
const box=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h));};
function poly(c,color,points){
 c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fill();
}
function hash(x,y){
 let n=Math.imul(x+71,374761393)^Math.imul(y+13,668265263);
 return ((n^(n>>>13))>>>0)/4294967296;
}
function stone(c,x,y,w,h,face='#837b66',seam='#55554a',light='#a89e80'){
 box(c,seam,x,y,w,h);
 for(let row=0;row<h;row+=7)for(let i=-(row%2)*6;i<w;i+=14){
  const left=Math.max(i,0),len=Math.min(w-left,i+13-left);
  if(len<=0)continue;
  const tall=Math.min(6,h-row);
  box(c,face,x+left,y+row,len,tall);
  box(c,light,x+left,y+row,len,1);
  if(hash(row,i)>.7)box(c,seam,x+left+2,y+row+3,Math.min(len-2,4),1);
 }
}
const floors={
 street:['#8d8061','#94866a','#897b5e'],
 lane:['#7f785d','#817b60','#7b7559'],square:['#958a70','#9c9076','#91846c'],
 yard:['#85765b','#8a795f','#817359'],ward:['#916e50','#9c7654','#86664a'],
 foundation:['#756a56','#79705b'],terrace:['#625c4d','#6e6756'],deck:['#918875','#99917d','#8f8673'],
 river:['#34585a','#365e5e','#375b5c'],race:['#53736c','#506e67','#52766e'],
 berm:['#6c7457','#656d52','#697052']
};
// Bake a continuous reed bank over the stepped shoreline. Keep the wet
// stones on the blocked side of the channel. The headrace stays visible
// between the mill wheel and the low strip of reeds in the main river.
function riverBanks(c,world){
 const ground=(x,y)=>world.tiles[y]?.[x]?.bellwadeGround;
 for(let j=0;j<BELLWADE.h;j++)for(let i=0;i<BELLWADE.w;i++){
  const tx=BELLWADE.x+i,ty=BELLWADE.y+j;
  const g=ground(tx,ty),x=i*TILE,y=j*TILE;
  if(g==='berm'){
   for(let k=0;k<4;k++){
    const px=x+13+Math.round(hash(tx*3+k,ty)*9-k*3);
    const py=y+8+k*8;
    shade(c,px,py,29,12,.64);
    scenery(c,k%3?'fern':'slate',px,py+7,41,26);
   }
   continue;
  }
  if(g!=='race'&&g!=='river')continue;
  for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){
   const edge=ground(tx+dx,ty+dy);
   if(!edge||['river','berm','race','deck'].includes(edge))continue;
   for(let step=0;step<3;step++){
    const n=hash(tx*3+step+dx,ty*7+dy);
    const px=x+(dx?16+dx*(15+n*4):5+step*11);
    const py=y+(dy?16+dy*(15+n*5):4+step*11);
    const size=15+Math.round(n*21);
    shade(c,px+3,py+4,24,12,.58);
    scenery(c,n>.61?'fern':'slate',px,py+9,size,size*.62);
    box(c,'rgba(151,188,169,.44)',px-dx*11-4,py-dy*11+4,4+n*5,1);
   }
  }
 }
}
const surfaces=new WeakMap();
function bake(world){
 const layer=document.createElement('canvas');
 layer.width=BELLWADE.w*TILE;layer.height=BELLWADE.h*TILE;
 const c=layer.getContext('2d');
 const river=surfacePattern(c,'river',BELLWADE.x*TILE,BELLWADE.y*TILE);
 const stonework=surfacePattern(c,'slabs',BELLWADE.x*TILE,BELLWADE.y*TILE);
 const paving=surfacePattern(c,'road',BELLWADE.x*TILE,BELLWADE.y*TILE);
 for(let dy=0;dy<BELLWADE.h;dy++)for(let dx=0;dx<BELLWADE.w;dx++){
  const tx=BELLWADE.x+dx,ty=BELLWADE.y+dy;
  const g=world.tiles[ty]?.[tx]?.bellwadeGround,p=floors[g];if(!p)continue;
  const x=dx*TILE,y=dy*TILE,seed=hash(tx,ty);
  box(c,p[Math.floor(seed*p.length)],x,y,32,32);
  if(g==='deck'||g==='square'){
   for(let row=0;row<4;row++)for(let col=0;col<4;col++){
    const bx=x+col*8,by=y+row*8,num=hash(tx*4+col,ty*4+row);
    box(c,g==='square'?'#756651':'#6c6456',bx,by+7,8,1);
    box(c,p[Math.floor(num*p.length)],bx+1,by+1,7,6);
    box(c,num>.5?'#aaa083':'#9c9178',bx+2,by+1,5,1);
   }
  }else if(g==='terrace')stone(c,x,y+7,32,23);
  else if(g==='ward')for(let row=0;row<4;row++){
   box(c,'#624b3b',x,y+row*8+7,32,1);box(c,'#a4805d',x,y+row*8,32,1);
   box(c,'#6d523b',x+((tx*2+row*3)%8)*4,y+row*8,1,7);
  }else if(g==='river'||g==='race'){
   for(let i=0;i<4;i++){
    const h=hash(tx+i*5,ty+i*19),nx=x+Math.floor(h*20),ny=y+i*7;
    box(c,i%2?'#668984':'#527775',nx,ny,4+Math.floor(h*8),1);
    box(c,'#294c50',nx+2,ny+3,6,1);
   }
   for(const [sx,sy]of [[0,-1],[0,1],[-1,0],[1,0]]) {
    const edge=world.tiles[ty+sy]?.[tx+sx]?.biome;
    if(edge==='water')continue;
    for(let j=0;j<32;j+=4){
     const d=3+Math.floor(hash(tx*4+j,ty)*4);
     box(c,g==='race'?'#7e8572':'#607966',sy?x+j:x+(sx<0?0:32-d),sx?y+j:y+(sy<0?0:32-d),sy?4:d,sx?4:d);
    }
   }
  }else if(g==='berm'){
   for(let i=0;i<8;i++){
    const px=hash(tx+i*3,ty),py=hash(tx,ty+i);
    box(c,i%2?'#8b8b65':'#535e44',x+px*28,y+py*26,2+i%4,3+i%2);
   }
   box(c,'#658578',x,y,3,TILE);box(c,'#4a6c63',x+TILE-3,y,3,TILE);
  }else for(let i=0;i<9;i++){
   const px=hash(tx*6+i,ty),py=hash(tx,ty*6+i);
   box(c,px<.45?'#aa9874':'#73664f',x+px*30,y+py*30,i%4+1,1);
  }
  if(river&&(g==='river'||g==='race')){
   c.fillStyle=river;c.globalAlpha=.68;c.fillRect(x,y,32,32);c.globalAlpha=1;
  }
  if(g==='deck'&&stonework){
   c.fillStyle=stonework;c.globalAlpha=.59;c.fillRect(x,y,32,32);c.globalAlpha=1;
  }
  if(paving&&['street','lane','square','yard','foundation'].includes(g)){
   c.globalAlpha=g==='square' ? .9 : .73;c.fillStyle=paving;c.fillRect(x,y,TILE,TILE);c.globalAlpha=1;
  }
  if(['street','lane','square','yard'].includes(g))for(const [sx,sy]of [[0,-1],[0,1],[-1,0],[1,0]]){
   if(world.tiles[ty+sy]?.[tx+sx]?.bellwadeGround!=='meadow')continue;
   c.save();c.globalCompositeOperation='destination-out';
   for(let j=0;j<TILE;j+=2){
    const n=hash(tx*TILE+j+sx,ty+sy),d=1+Math.floor(n*8);
    box(c,'#000',sy?x+j:x+(sx<0?0:TILE-d),sy?y+(sy<0?0:TILE-d):y+j,sy?2:d,sx?2:d);
   }
   c.restore();
  }
 }
 riverBanks(c,world);
 const south=PILGRIM_CROSSING.y+PILGRIM_CROSSING.h;
 const faceY=(south-BELLWADE.y)*TILE;
 for(let x=PILGRIM_CROSSING.x;x<PILGRIM_CROSSING.x+PILGRIM_CROSSING.w;x++){
  if(world.tiles[south]?.[x]?.biome!=='water')continue;
  const px=(x-BELLWADE.x)*TILE;
  stone(c,px,faceY-2,TILE,20,'#756f5d','#474c44','#a39a82');
  if(x%3===0){
   box(c,'#3e5f5b',px-5,faceY+18,41,25);
   stone(c,px,faceY+11,TILE-4,29,'#666b60','#454e48','#8b8b74');
   box(c,'#78938a',px-4,faceY+39,38,2);
  }
 }
 // Recess the arched spans below the deck. Their feet stay over river
 // cells, leaving the sluice and the walkable approaches unobstructed.
 const span=PILGRIM_CROSSING;
 const start=(span.x-BELLWADE.x)*TILE,end=start+span.w*TILE;
 for(let x=start+80;x<end-60;x+=128){
  const tx=BELLWADE.x+Math.floor(x/TILE);
  if(world.tiles[south]?.[tx]?.biome!=='water'||world.tiles[south+2]?.[tx]?.biome!=='water')continue;
  shade(c,x,faceY+55,93,30,.77);
  scenery(c,'ivy',x,faceY+85,145,92);
 }
 for(const dy of [faceY-span.h*TILE,faceY-9]){
  stone(c,start,dy,end-start,12,'#766a58','#372f29','#b59671');
  for(let x=start+12;x<end;x+=96)stone(c,x,dy-8,16,24);
 }
 // Dither the outer lip into the regional ground texture.
 c.save();c.globalCompositeOperation='destination-out';
 for(const [vertical,near]of [[false,true],[false,false],[true,true],[true,false]]){
  const length=vertical?layer.height:layer.width,depth=vertical?layer.width:layer.height;
  for(let i=0;i<length;i+=2){
   const d=Math.floor(15*hash(i,Number(near)+4*Number(vertical))),offset=near?0:depth-d;
   box(c,'#000',vertical?offset:i,vertical?i:offset,vertical?d:2,vertical?2:d);
  }
 }
 c.restore();
 const drain=BELLWADE_DRAIN.points.map(([x,y])=>[(x-BELLWADE.x)*TILE,(y-BELLWADE.y)*TILE]);
 c.lineJoin='bevel';
 for(const [color,width]of [['#716c58',10],['#484b42',5],['#72918a',2]]){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();drain.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
 }
 return layer;
}
export function drawBellwadeGround(c,world,camera,bounds){
 if(world.mode!=='overworld'||bounds.endX<BELLWADE.x||bounds.startX>=BELLWADE.x+BELLWADE.w||
    bounds.endY<BELLWADE.y||bounds.startY>=BELLWADE.y+BELLWADE.h)return;
 if(!world.tiles[BELLWADE.y]?.[BELLWADE.x]?.bellwadeAuthored)return;
 let layer=surfaces.get(world);const art=materialKey('road','river','slabs','scenery');
 if(!layer||layer.art!==art){layer=bake(world);layer.art=art;surfaces.set(world,layer);}
 c.drawImage(layer,Math.round(BELLWADE.x*TILE-camera.x),Math.round(BELLWADE.y*TILE-camera.y));
 if(world.bellwadeDrainClosed){
  c.save();c.beginPath();c.strokeStyle='#655d4d';c.lineWidth=3;
  BELLWADE_DRAIN.points.forEach(([x,y],i)=>i?c.lineTo(x*TILE-camera.x,y*TILE-camera.y):c.moveTo(x*TILE-camera.x,y*TILE-camera.y));
  c.stroke();c.restore();
 }
}

const roofs={
 reed:['#65533b','#9c7c4e','#6d583a','#c2a364'],clay:['#472e28','#895648','#6b4238','#b0785d'],
 slate:['#333a39','#627373','#485456','#8f9b92'],moss:['#424632','#73805a','#5c6649','#92966c'],
 mill:['#352d29','#665047','#513d37','#8e6d57']
};
function shingles(c,left,right,ridge,eave,palette,shape,reed=false){
 const [dark,sun,shade,edge]=palette;
 poly(c,dark,shape);
 c.save();c.beginPath();shape.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
 box(c,sun,left,ridge,right-left,eave-ridge);
 const step=reed?6:9;
 for(let y=ridge;y<eave;y+=step){
  box(c,dark,left,y+step-2,right-left,2);
  for(let x=left-10;x<right;x+=reed?6:13){
   const offset=(Math.round(y/step)%2)*5;
   const tileX=x+offset,dim=tileX>(right+left)/2+7;
   box(c,hash(x,y)>.44?shade:sun,tileX,y,reed?4:10,step-2);
   if(dim)box(c,'rgba(23,21,24,.24)',tileX,y,reed?5:12,step-2);
   box(c,dim?shade:edge,tileX+1,y,reed?2:7,1);
   if(hash(y,x)>.88)box(c,dark,tileX+2,y+3,reed?1:3,1);
  }
 }
 c.restore();
 c.strokeStyle=dark;c.lineWidth=3;c.beginPath();shape.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.stroke();
 box(c,edge,left+5,eave-5,right-left-10,2);
}
function litWindow(c,x,y,shutter){
 box(c,'#34322b',x-10,y-13,20,24);box(c,'#bfa46d',x-6,y-10,12,17);
 box(c,'#e5b977',x-5,y-8,9,8);box(c,'#624835',x-1,y-10,2,17);box(c,'#735546',x-6,y,12,2);
 box(c,shutter,x-15,y-11,5,19);box(c,shutter,x+10,y-11,5,19);
 box(c,'#d1b68c',x-11,y+9,22,2);
}
function insideRoom(a,b){
 return a&&a.x/TILE>b.x+1&&a.x/TILE<b.x+b.w-1&&a.y/TILE>b.y+1&&a.y/TILE<b.y+b.h-.08;
}
function building(c,o,actor){
 const b=o.bellwadeBuilding,r=b.body,w=r.w*TILE-4,left=-w/2,right=w/2,front=14,back=front-(r.h-1)*TILE;
 const stoneHouse=b.id==='chapel'||b.id==='mill';
 const tall=b.id==='mill'?104:b.id==='chapel'?78:58;
 const opening=b.open?Math.abs(b.open[1]-b.open[0])*TILE+32:27;
 const door=b.open?(b.open[0]+.5)*TILE+(opening-32)/2-r.w*TILE/2:0;
 if(b.open&&insideRoom(actor,r)){
  stone(c,left,back-5,w,11);
  stone(c,left,back,8,front-back);
  stone(c,right-8,back,8,front-back);
  box(c,'#5a4938',door-opening/2,front-8,opening,5);
  return;
 }
 const covering=actor&&Math.abs(actor.x-o.x)<w/2&&actor.y<o.y+4&&actor.y>o.y+(back-tall-16);
 if(covering)c.globalAlpha*=.31;
 const house={clay:'inn',reed:'cottage',moss:'manor',mill:'smith',slate:'chapel'}[b.roof];
 if(house&&b.id!=='toll'&&!b.open){
  shade(c,0,front,w*.73,29,.79);
  if(scenery(c,house,0,front+4,w+12,front-back+tall+9)){
   glow(c,-w*.24,front-32,72,.42);
   if(b.id==='mill'){
    box(c,'#181718',-11,front-37,22,36);
    box(c,'#ad9367',-11,front-3,22,3);
   }
   return;
  }
 }
 const facadeY=front-tall;
 box(c,'rgba(22,22,17,.32)',left-5,front-3,w+12,13);
 stone(c,left,front-26,w,26);
 if(b.id==='toll'){
  box(c,'#443c2e',left+8,facadeY,6,tall-10);box(c,'#705a3d',right-15,facadeY,6,tall-10);
  box(c,'#897858',left+8,front-27,w-16,9);
 }else{
  box(c,stoneHouse?'#a29a7e':'#c4ab7b',left,facadeY,w,tall-24);
  box(c,'#98805d',right-13,facadeY,13,tall-24);
  if(stoneHouse)stone(c,left,facadeY,w,b.id==='chapel'?tall-23:25,'#96907b','#686652','#aaa18a');
  for(let x=left+1;x<right;x+=31){
   box(c,'#4a382a',x,facadeY,5,tall-23);box(c,'#836547',x+1,facadeY,2,tall-23);
   if(!stoneHouse)poly(c,'#6b5037',[[x+5,facadeY+5],[x+9,facadeY+5],[x+29,front-24],[x+24,front-24]]);
  }
  box(c,'#342b24',door-14,front-40,28,40);
  box(c,b.id==='mill'?'#171d1b':'#72513c',door-11,front-37,22,35);
  if(b.id!=='mill'){
   for(let i=-9;i<11;i+=5)box(c,'#483729',door+i,front-35,1,31);
   box(c,'#c4a873',door+6,front-18,3,3);
  }else box(c,'#ad9367',door-10,front-3,20,3);
  for(const dx of [-w*.3,w*.29])if(Math.abs(dx-door)>22)litWindow(c,dx,front-36,b.roof==='clay'?'#668078':'#667451');
  if(b.id==='chapel'||b.id==='ward')stone(c,door-22,front-3,44,13);
 }
 const top=back-tall-(b.id==='mill'?29:19),eave=facadeY+4;
 shingles(c,left-6,right+6,top,eave,roofs[b.roof],[[left-6,eave],[left+13,top],[right-22,top],[right+7,eave]],b.roof==='reed');
 if(b.id==='chapel'){
  const bx=-34,by=top+17;
  stone(c,bx-22,by-29,44,60,'#9c9481','#575a53','#b4af98');
  box(c,'#252e2b',bx-13,by-21,26,23);box(c,'#6c6048',bx-13,by-22,26,4);
  poly(c,'#b88943',[[bx-3,by-17],[bx+4,by-17],[bx+7,by-13],[bx+8,by-6],[bx+11,by-3],[bx-11,by-3],[bx-8,by-7],[bx-7,by-13]]);
  box(c,'#e2b466',bx-4,by-14,3,8);box(c,'#e1b875',bx-10,by-4,20,2);box(c,'#432d24',bx-2,by-2,4,3);
  poly(c,'#343d3a',[[bx-29,by-29],[bx,by-55],[bx+28,by-29]]);
  poly(c,'#778580',[[bx-24,by-32],[bx,by-51],[bx+7,by-32]]);
  box(c,'#b6a37a',bx-1,by-62,2,10);
 }else if(b.id!=='toll'){
  const dx=w*.31,by=top+21;
  stone(c,dx-6,by-18,13,23,'#8b7865','#4d4138','#ad977a');box(c,'#494039',dx-8,by-20,17,4);
 }
 if(['ward','apothecary','mill','toll'].includes(b.id)){
  const label={ward:'WARD',mill:'OLD MILL',apothecary:'APOTHECARY',toll:'GATEHOUSE'}[b.id];
  box(c,'#3f3124',door-28,front-55,56,13);
  box(c,b.id==='ward'?'#596646':b.id==='mill'?'#655944':'#3b6461',door-26,front-54,52,10);
  c.font='bold 7px Georgia,serif';c.textAlign='center';c.textBaseline='middle';
  c.fillStyle='#edcf97';c.fillText(label,door,front-48,48);
 }
 if(b.id==='ward')for(let i=0;i<5;i++){
  const x=left+12+i*8;box(c,'#726449',x,front-44,1,8);box(c,'#87975c',x-2,front-37,5,6);
 }
}
function props(c,o,world){
 const shadow=(w=44)=>box(c,'rgba(17,23,18,.28)',-w/2,5,w,6);
 const plank=(x,y,w)=>{box(c,'#4b372a',x,y+4,w,5);box(c,'#a07a50',x,y,w,5);box(c,'#c6a074',x,y,w,1);};
 const bottles=(x,y)=>['#8da7a0','#bdbb85','#78918b','#d3b279'].forEach((color,i)=>{
  const px=x+i*8, h=7+(i%3)*3;box(c,'#4b5147',px,y-h,6,h);box(c,color,px+1,y-h+2,4,h-3);box(c,'#9b8b6e',px+2,y-h-2,2,3);
 });
 const produce=(type,x,y)=>{
  const cols=type==='bread'?['#c99150','#e1b877','#aa6a3e']:type==='fish'?['#9aad9b','#b7beb4','#75928c']:['#ad6750','#d5ad60','#8c9b53'];
  for(let i=0;i<7;i++){
   const dx=x+i*7,dy=y+(i%2)*3;
   box(c,'#4e4031',dx,dy,7,5);
   box(c,cols[i%3],dx+1,dy,5,4);
   if(type==='fish')box(c,cols[i%3],dx+6,dy+1,2,2);
  }
 };
 switch(o.bellwadeArt){
  case 'building':break;
  case 'sign':{
   const width=o.name==='Bellwade'?110:124;
   shadow(width);box(c,'#51402c',-width/2+8,-29,6,41);box(c,'#51402c',width/2-14,-29,6,41);
   box(c,'#47372a',-width/2,-32,width,24);box(c,'#c5aa76',-width/2+2,-30,width-4,20);
   box(c,'#655640',-width/2+3,-29,width-6,2);
   c.font='bold 12px Georgia,serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#2f3025';c.fillText(o.name,0,-19);break;
  }
  case 'stall':{
   if(scenery(c,o.trade==='produce'?'produce':'trade',0,9,91,81)){
    if(o.trade!=='produce')produce(o.trade,-24,-14);
    glow(c,26,-38,55,.36);break;
   }
   shadow(70);const colors={bread:['#826031','#d0a75f'],produce:['#893f38','#c68658'],fish:['#456b64','#92a590']}[o.trade];
   for(const x of [-31,26])box(c,'#513d29',x,-41,4,49);
   plank(-30,-10,60);produce(o.trade,-24,-17);
   poly(c,colors[0],[[-30,-44],[23,-44],[35,-27],[-38,-27]]);
   for(let x=-27;x<25;x+=13)poly(c,colors[1],[[x,-43],[x+5,-43],[x+9,-28],[x-3,-28]]);
   box(c,'#382f26',-37,-27,72,4);for(let i=0;i<9;i++)box(c,colors[i%2],-36+i*8,-26,8,5);
   break;
  }
  case 'spring':
   shadow(65);stone(c,-28,-21,56,26);box(c,'#456c67',-21,-18,42,12);box(c,'#96b6a8',-18,-13,34,1);
   for(const x of [-24,20])box(c,'#624c36',x,-57,5,40);
   poly(c,'#495c52',[[-35,-53],[-18,-69],[20,-69],[34,-53]]);
   box(c,'#8e9a76',-32,-55,64,3);break;
  case 'wheel':{
   const radius=34;
   box(c,'#58685a',-45,1,85,7);
   reducedMotion??=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
   const step=reducedMotion?.matches?0:Math.floor(performance.now()/125)%8;
   c.save();c.rotate(step*Math.PI/48);
   for(let i=0;i<12;i++){
    box(c,'#584638',-2,0,5,radius);
    box(c,'#9b8363',1,5,1,radius-6);
    box(c,'#81664e',-8,radius-5,16,7);
    c.rotate(Math.PI/6);
   }
   c.restore();
   c.strokeStyle='#413631';c.lineWidth=7;c.beginPath();c.arc(0,0,radius-5,0,Math.PI*2);c.stroke();
   c.strokeStyle='#917858';c.lineWidth=2;c.beginPath();c.arc(0,0,radius-6,0,Math.PI*2);c.stroke();
   box(c,'#a09b7d',-5,-5,10,10);for(let i=0;i<6;i++)box(c,'#aac0ae',-22+i*8,29+i%2*5,4,2);break;
  }
  case 'hoist':
   shadow();box(c,'#4a382a',-11,-48,6,54);box(c,'#997553',-9,-48,2,43);plank(-13,-51,36);
   poly(c,'#805e42',[[-10,-24],[-6,-22],[12,-50],[7,-50]]);box(c,'#b9a37b',19,-45,2,31);box(c,'#55514a',17,-15,6,5);break;
  case 'parapet':{
   const width=PILGRIM_CROSSING.w*TILE;
   stone(c,-width/2,-7,width,13,'#9d957b','#585749','#b6aa8c');
   for(let x=-width/2;x<width/2;x+=56){stone(c,x,-13,13,19);box(c,'#c2b598',x-2,-14,17,3);}
   break;
  }
  case 'fitting':
   stone(c,-9,-20,18,26);box(c,'#4c4840',-2,-25,5,23);box(c,'#9e947a',1,-22,2,8);break;
  case 'watchStandard':
   box(c,'#50402d',-3,-78,6,81);box(c,'#b39968',-22,-77,44,4);
   poly(c,'#233e43',[[-19,-73],[19,-73],[19,-34],[0,-26],[-19,-34]]);
   box(c,'#597980',-17,-72,2,37);box(c,'#b79b5a',15,-72,2,37);
   poly(c,'#d8b76d',[[-4,-61],[4,-61],[7,-50],[11,-46],[-11,-46],[-7,-50]]);
   box(c,'#d8b76d',-2,-44,4,3);break;
  case 'winch':
   shadow(60);stone(c,-26,-17,51,23);
   for(const x of [-20,16])box(c,'#5c4935',x,-37,5,30);
   box(c,'#664f38',-20,-34,41,14);
   for(let x=-14;x<14;x+=4)box(c,'#ad9365',x,-33,2,13);
   box(c,'#343b37',20,-35,4,22);box(c,'#b89b60',21,-39,13,5);break;
  case 'ford':
   for(const [x,y,s] of [[-30,-8,17],[-18,-4,15],[-5,2,13],[10,4,11],[22,6,8],[32,8,5],[41,9,4]]){
    box(c,'#5d695d',x,y,s,6);box(c,'#a49e82',x+1,y,s-2,2);
   }break;
  case 'headwall':case 'drain':
   stone(c,-14,-9,28,14);box(c,'#344842',-6,-7,12,10);
   if(o.bellwadeCapped)stone(c,-7,-8,15,12,'#9c9b81','#55574b','#c0b497');
   else box(c,'#91aca0',-6,2,12,2);
   break;
  case 'post':
   shadow(18);box(c,'#624a34',-2,-24,4,31);plank(-10,-21,20);box(c,'#c8b687',-7,-19,13,4);break;
  case 'bread': case 'produce':
   shadow(56);plank(-26,1,54);produce(o.bellwadeArt,-24,-6);break;
  case 'garden':
   shadow(52);box(c,'#644e38',-25,-7,50,14);box(c,'#9d8257',-25,-8,50,2);
   for(let i=0;i<10;i++){const x=-22+i*5,y=-6+i%3*3;box(c,'#67854d',x,y,4,7);box(c,i%3?'#a1a569':'#dc9b72',x+1,y-1,3,3);}
   break;
  case 'flowers':case 'reeds':{
   const reeds=o.bellwadeArt==='reeds';
   shadow(38);
   for(let i=0;i<9;i++){
    const x=i*4-17,y=3+Math.round(hash(i,6)*5),h=(reeds?10:5)+Math.round(hash(i,8)*9);
    box(c,i%2?'#6c774a':'#465c42',x,y-h,2,h);
    box(c,'#879266',x+(i%2?1:-2),y-h+4,3,2);
    box(c,reeds?'#a89268':i%2?'#caa779':'#bd857c',x-1,y-h-2,reeds?2:4,3);
   }break;
  }
  case 'linen':
   shadow(56);for(const x of [-24,23])box(c,'#644c36',x,-31,3,40);box(c,'#b29e77',-24,-27,49,1);
   ['#d1bea0','#a8b19b','#c39d83'].forEach((col,i)=>{box(c,col,-19+i*14,-26,11,14+i%2*3);box(c,'#e3ccaa',-18+i*14,-25,9,1);});break;
  case 'bench':
   shadow(30);box(c,'#594431',-13,-4,3,11);box(c,'#594431',11,-4,3,11);plank(-15,-7,31);break;
  case 'glass':
   shadow(34);plank(-17,0,33);bottles(-15,0);break;
  case 'workbench':
   shadow(40);plank(-19,-8,38);box(c,'#523e2d',-17,-3,4,11);box(c,'#523e2d',13,-3,4,11);box(c,'#dad0a4',-13,-10,11,2);box(c,'#a1a98c',5,-12,7,3);break;
  case 'trough':
   shadow(40);stone(c,-17,-8,34,12);box(c,'#537872',-13,-7,26,6);box(c,'#9bbaaa',-11,-5,18,1);break;
  case 'cot':
   shadow(25);plank(-10,-12,22);box(c,'#6d5140',-11,-11,23,25);box(c,'#a98869',-9,-11,19,20);
   box(c,'#d7c6a4',-8,-9,17,7);box(c,'#9d9c77',-8,-2,17,13);box(c,'#bbb08a',-7,1,15,2);break;
  case 'entranceMat':
   stone(c,-15,-15,30,13,'#91816c','#564e40','#bdaa83');break;
  case 'papers':
   shadow(34);plank(-15,1,30);box(c,'#bda87c',-12,-9,24,12);box(c,'#e1ca96',-9,-8,20,7);
   for(let i=0;i<3;i++)box(c,'#866b53',-7,-7+i*3,12+i,1);
   box(c,'#844634',7,-3,4,4);break;
  case 'medicine':
   shadow(30);box(c,'#5d4939',-12,-9,25,14);box(c,'#9e794d',-10,-14,23,12);
   box(c,'#dacca4',-7,-15,8,5);bottles(1,1);break;
  case 'hatch':
   shadow(40);stone(c,-24,-13,48,23);box(c,o.activated?'#243735':'#604d39',-17,-13,33,17);
   if(!o.activated){for(let i=-15;i<15;i+=6)box(c,'#a08a65',i,-13,1,15);box(c,'#272b29',-3,-4,6,4);}
   break;
  case 'collector':case 'vessel':{
   const active=!o.activated;
   shadow(40);stone(c,-17,-6,34,16);box(c,'#293934',-12,-24,25,24);box(c,'#536e62',-10,-22,21,19);
   if(active){
    const charge=o.bellwadeArt==='vessel'?vesselCharge(world,o):0;
    if(charge){
     c.save();c.globalAlpha*=.08+.14*charge;
     box(c,'#f6b981',-16,-25,33,25);c.restore();
    }
    if(o.bellwadeArt!=='vessel'||!drawVesselSeal(c,0,-10,charge)){
     box(c,'#d7a367',-7,-17,15,13);box(c,'#f1d58e',-5,-16,3,10);
    }
   }else{
    box(c,'#172422',-7,-17,15,13);box(c,'#354a43',-5,-15,10,8);
    box(c,'#8b7960',-8,-6,17,3);box(c,'#554636',1,-13,3,8);
   }
   for(const x of [-14,11])box(c,'#745743',x,-9,4,16);
   if(o.bellwadeArt==='collector'){plank(-24,8,48);box(c,'#866649',-4,-30,8,8);}
   break;
  }
  case 'grates':
   stone(c,-85,-9,170,21,'#726b53','#393e37','#ab9f79');
   for(let x=-78;x<80;x+=7){box(c,'#2c3532',x,-5,4,13);box(c,'#c0ae86',x+4,-4,1,9);}
   break;
  case 'millGears':
   shadow(89);plank(-44,2,89);plank(-43,-49,86);
   for(const [x,y,r]of [[-19,-25,22],[17,-19,17]]){
    c.save();c.translate(x,y);
    for(let i=0;i<12;i++){c.rotate(Math.PI/6);box(c,'#8c7350',-2,0,5,r+3);}
    c.beginPath();c.arc(0,0,r-4,0,Math.PI*2);c.lineWidth=5;c.strokeStyle='#694e33';c.stroke();
    box(c,'#b49a6e',-4,-4,8,8);c.restore();
   } break;
  case 'grille':
   stone(c,-15,-53,17,56);stone(c,-18,-55,24,9,'#a69a7d');
   c.save();c.translate(-6,-40);c.rotate(o.activated?-.97:-.2);
   box(c,'#3d4742',0,-4,43,8);box(c,'#a1a491',0,-4,43,2);
   for(let i=6;i<42;i+=8)box(c,'#46524a',i,3,3,9);
   c.restore();box(c,'#b49756',-10,-44,8,8);
   break;
  case 'roadWagon':
   shadow(58);for(const x of [-24,16]){box(c,'#343130',x,-13,10,29);box(c,'#927452',x+2,-11,5,23);}
   box(c,'#5f4433',-21,-33,42,41);box(c,'#987653',-17,-29,34,29);
   for(let i=0;i<6;i++)box(c,'#594632',-17+i*6,-26,2,25);
   plank(-22,-9,44);plank(-23,-30,46);box(c,'#bc9c6a',-12,-23,22,12);break;
  case 'bridgeChain':
   for(let y=-PILGRIM_CROSSING.h*TILE/2+6;y<PILGRIM_CROSSING.h*TILE/2;y+=7){box(c,'#2b3030',-2+y%3,y-10,9,5);box(c,'#999889',-1+y%3,y-9,6,1);}
   break;
  case 'waterCasks':
   shadow(49);for(const x of [-21,-4,12]){
    box(c,'#715236',x,-17,15,23);box(c,'#aa875a',x+2,-17,11,13);
    box(c,'#454846',x,-14,15,2);box(c,'#454846',x,1,15,2);box(c,'#93a998',x+3,-18,9,3);
   }break;
  case 'bloom':if(!drawBloomActor(c,o,0,0))drawBloom(c,0,0,0);break;
 }
}
export function drawBellwadeObject(c,o,camera,actor,world){
 if(!o.bellwadeArt||(!isBellwadeMill(world)&&!insideBellwade(o.x,o.y)))return false;
 const x=o.x-camera.x+(o.bellwadeSlide||0),y=o.y-camera.y;
 c.save();c.translate(Math.round(x),Math.round(y));
 if(o.bellwadeBuilding)building(c,o,actor);
 else props(c,o,world);
 c.restore();return true;
}

function drawBloom(c,x,y,motion){
 c.save();c.translate(x,y);
 box(c,'#303a35',-39,-3,78,10);
 const roots=[
  [[-12,-40],[-27,-45],[-35,-35],[-49,-33],[-55,-20],[-65,-17]],
  [[-19,-29],[-33,-22],[-44,-10],[-53,-12],[-60,-6]],
  [[14,-43],[27,-49],[40,-40],[46,-43],[54,-34]],
  [[17,-29],[31,-28],[43,-17],[54,-19],[68,-10]],
  [[0,-20],[-4,-10],[6,-3],[0,4],[-13,9]],
  [[-22,-48],[-23,-57],[-29,-65],[-28,-71]]
 ];
 function tendril(points,color,width,offset){
  c.beginPath();c.lineJoin='bevel';c.lineCap='square';
  points.forEach(([px,py],i)=>i?c.lineTo(px,py+offset+(motion*i>>2)):c.moveTo(px,py+offset));
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
 }
 for(const root of roots){tendril(root,'#171f1d',7,0);tendril(root,'#465547',4,-1);tendril(root,'#647260',1,-2);}
 poly(c,'#232b28',[[-25,-4],[-36,-13],[-30,-26],[-32,-45],[-21,-60],[-7,-64],[1,-82],[12,-82],[21,-71],[20,-56],[34,-45],[42,-12],[34,-3],[17,-6],[10,-29],[-3,-20],[-8,1]]);
 for(const [dx,wave]of [[-36,1],[-27,0],[33,-1],[39,1]]){
  const bend=wave*motion;
  poly(c,'#303a32',[[dx,-39],[dx+8,-32],[dx+5,-19],[dx+9+bend,-6],[dx-11+bend,2],[dx-4,-18]]);
  box(c,'#5d674f',dx-1,-25,3,10);
 }
 poly(c,'#4f5948',[[-17,-52],[-1,-62],[13,-54],[22,-38],[14,-22],[5,-31],[-7,-26],[-23,-38]]);
 poly(c,'#6e6c54',[[-14,-50],[-4,-55],[7,-51],[11,-45],[1,-46],[-7,-39],[-13,-40]]);
 for(const root of [[[-23,-42],[-15,-36],[-18,-27],[-25,-17]],[[15,-53],[19,-41],[13,-35],[16,-27]],[[4,-58],[1,-49],[6,-43],[1,-33],[-10,-31]]]){
  tendril(root,'#2f3931',4,0);tendril(root,'#7f8566',1,-1);
 }
 for(const [dx,dy] of [[-23,-31],[-29,-26],[-19,-16],[-10,-35],[-12,-53],[17,-50],[23,-37],[24,-30],[31,-21],[32,-17],[34,-13],[-34,-10],[-7,-21],[-6,-39]]){
  box(c,'#4d6658',dx,dy,2,2);box(c,'#89947a',dx,dy,2,1);
 }
 for(const [dx,dy]of [[-5,-50],[6,-46],[12,-39],[-9,-33]])box(c,'#7f9170',dx,dy,5,2);
 poly(c,'#9c9b86',[[1,-78],[10,-78],[16,-72],[13,-63],[7,-60],[2,-65],[-2,-72]]);
 box(c,'#263331',1,-73,15,4);box(c,'#d9d5ae',8,-73,4,2);
 box(c,'#c1b594',4,-77,7,2);box(c,'#626859',5,-68,8,1);
 for(let i=0;i<3;i++)box(c,'#d2c7a8',9+i,-63+i*3,8-i,1);
 poly(c,'#858373',[[15,-55],[21,-54],[28,-47],[39,-54],[42,-53],[35,-45],[29,-42],[22,-43]]);
 box(c,'#c1b394',36,-55,9,4);box(c,'#b1aa91',43,-56,3,6);
 c.restore();
}

export function drawBellwadeBoss(c,e,camera,fallback,world){
 if(!e.bellwadeBoss){fallback();return;}
 if(e.dead||e.remove||e.hp<=0)return;
 const x=e.x-camera.x,y=e.y-camera.y;
 if(e.bellwadeBoss==='sluice'){
  const tallyX=e.bellwadeAttack?.key==='names'?world?.objects.find(o=>o.bellwadeAction==='tally')?.x:undefined;
  if(!drawBloomActor(c,e,x,y,tallyX))drawBloom(c,x,y,0);
 }
 else drawLysaActor(c,e,camera);
 if(e.fallPose)return;
 const hp=Math.max(0,e.hp/e.maxHp);
 const offset=e.bellwadeBoss==='sluice'?89:64;
 box(c,'#201e1a',x-25,y-offset,50,5);box(c,'#af6057',x-24,y-offset+1,48*hp,3);
}

function vesselCharge(world,vessel){
 const attack=world?.enemies?.find(e=>e.bellwadeBoss==='collector'&&e.hp>0&&!e.dead)?.bellwadeAttack;
 if(attack?.key!=='vessel'||attack.station!==vessel.bellwadeStation||attack.released)return 0;
 return bellwadeReducedMotion()?.38:Math.min(1,.37+attack.elapsed/attack.tell*.63);
}

export function drawBellwadeTells(c,w,camera){
 if(!isBellwadeMill(w))return;
 drawBellwadeHazards(c,w,camera);
 for(const e of w.enemies||[]){
  const a=e.bellwadeAttack;if(!a||e.dead)continue;
  if(a.key==='vessel'&&(a.vesselInterrupted||!a.released)){
   const vessel=w.objects.find(o=>o.bellwadeStation===a.station);
   if(vessel?.activated){
    drawVesselInterrupt(c,vessel,camera,a);
    continue;
   }
  }
 }
 for(const fx of w.effects||[]){
  if(fx.kind==='bellwadeVesselDrain')drawSealTransition(c,fx,camera,false,fx.age/fx.duration);
  else if(fx.kind==='bellwadeImpact'&&fx.move==='vessel'){
   const source=fx.shapes.find(s=>s.type==='circle');
   if(source)drawSealTransition(c,source,camera,true,fx.age/(fx.duration||.34));
  }
 }
}

function drawSealTransition(c,source,camera,fired,t){
 if(t>=1)return;
 const x=Math.round(source.x-camera.x),y=Math.round(source.y-camera.y);
 const motion=bellwadeReducedMotion()?.35:t;
 c.save();c.globalAlpha*=1-t;
 if(fired){
  // Outward chips identify a release. Draining instead draws light into the cradle.
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,r=9+motion*28;
   box(c,i%2?'#e99c5c':'#f5dbad',x+Math.cos(a)*r,y-10+Math.sin(a)*r*.52,3,2);
  }
 }else{
  const width=9*(1-motion)+2;
  for(const side of [-1,1]){
   box(c,'#f5d395',x+side*width-1,y-20+motion*13,2,8*(1-motion)+1);
  }
  box(c,'#cf9e68',x-3,y-11+motion*9,6,2);
 }
 c.restore();
}

function drawVesselInterrupt(c,vessel,camera,attack){
 const x=Math.round(vessel.x-camera.x),y=Math.round(vessel.y-camera.y)-30;
 const fade=1-Math.max(0,attack.elapsed-attack.tell)/.55;
 if(fade<=0)return;
 c.save();c.globalAlpha*=fade;
 // A small broken conduit marks the disabled source after its danger area clears.
 box(c,'#172422',x-16,y-9,32,13);
 box(c,'#b4bdab',x-13,y-4,9,2);box(c,'#b4bdab',x+5,y-4,9,2);
 poly(c,'#ddc393',[[x-4,y+2],[x+2,y-8],[x+5,y-8],[x-1,y+2]]);
 c.restore();
}

export function drawBellwadeMillGround(c,w,camera){
 if(!isBellwadeMill(w))return;
 const r=BELLWADE_ROOM.sluice;
 for(const col of [r.x+r.w/3,r.x+2*r.w/3]){
  const x=col*TILE-camera.x,y=(r.y+.2)*TILE-camera.y;
  box(c,'#3a4035',x-12,y,24,(r.h-.4)*TILE);
  for(let i=0;i<(r.h-.4)*TILE;i+=12){box(c,'#9c9174',x-10,y+i,20,3);box(c,'#656551',x-8,y+i+5,16,2);}
 }
}

export function drawBellwadeEndings(c,w,cam,actor){
 if(!isBellwadeMill(w))return;
 // The hatch and vessel visibility already follow the host's Bellwade state.
 // An opened hatch with hidden vessel interactions is the cleared collector.
 if(w.objects.find(o=>o.bellwadeAction==='hatch')?.activated){
  for(const o of w.objects){
   if(o.bellwadeArt==='vessel'&&o.depleted)drawBellwadeObject(c,{...o,activated:true},cam,actor,w);
  }
 }
 for(const fx of w.effects||[]){
  if(fx.kind!=='bellwadeEnding'||fx.age>=fx.duration)continue;
  if(fx.outcome!=='blackout'){
   drawBloomEnding(c,fx,cam);
   continue;
  }
  const t=fx.age/fx.duration;
  c.save();c.globalAlpha*=Math.max(0,.53-t*.6);
  for(const o of w.objects){
   if(o.bellwadeArt!=='vessel'||o.activated)continue;
   const x=o.x-cam.x,y=o.y-cam.y;
   // The surviving lamps diminish into the dark stone cradle.
   drawVesselSeal(c,x,y-10,0);
  }
  c.restore();
 }
}
