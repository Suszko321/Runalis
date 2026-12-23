import {material,scenery,shade,surfaceRect,glow} from './highlandArt.js';
import {asset} from './spriteArt.js';

export const landmarkRects={
  crypt:[1,1,318,308],mine:[321,1,318,310],hollow:[641,1,318,309],
  fortress:[1,321,308,318],chapel:[321,321,272,318],mill:[641,321,318,289],
  vault:[1,641,318,297],spire:[321,641,262,318],sanctuary:[641,641,311,318],
  observatory:[1,961,318,306],barn:[321,961,318,272],cavern:[641,961,318,305],
  watchtower:[1,1281,317,318],lodge:[321,1281,318,254],tavern:[641,1281,310,318],
  pavilion:[1,1601,318,302],greenhouse:[321,1601,318,292],fishery:[641,1601,318,287]
};

// Four kits of fitted masonry, log, outcrop and overgrown wall pieces.
// Each row has a transverse course, a side course and an end post.
const courses=[
 [3,27,154,105],[220,3,40,154],[357,3,86,154],[484,28,153,104],
 [3,203,154,73],[222,163,36,154],[353,163,93,154],[483,186,154,108],
 [3,359,154,81],[205,323,69,154],[335,323,130,154],[490,323,140,154],
 [3,513,154,93],[214,483,52,154],[323,490,154,140],[483,512,153,96]
];
const fittings={
 crypt:[0,'votive','coffer'],mine:[8,'cargo','anvil'],hollow:[12,'fern','snag'],
 fortress:[0,'weapons','standard'],chapel:[0,'votive','saint'],mill:[4,'wheat','cargo'],
 vault:[0,'coffer','weapons'],spire:[0,'shelves','votive'],sanctuary:[12,'roses','saint'],
 observatory:[0,'desk','shelves'],barn:[4,'cargo','log'],cavern:[8,'slate','coffer'],
 watchtower:[0,'weapons','desk'],lodge:[4,'hearth','weapons'],tavern:[4,'hearth','seat'],
 pavilion:[4,'produce','cargo'],greenhouse:[12,'fern','roses'],fishery:[4,'mooring','cargo']
};

function floor(c,s,x,y,kit){
 const {half,back,front}=s.court;
 const surface=s.id==='severedCausewayShrine'?null:material(kit===4||kit===8?'road':'slabs');
 c.save();
 c.imageSmoothingEnabled=false;
 if(surface){
  c.globalAlpha=kit===4?.85:.63;
  surfaceRect(c,surface,x-half,y+back,half*2,front-back,s.x-half,s.y+back);
  // Short courses wear away at the southern threshold.
  for(let j=0;j<5;j++){
   const span=Math.round(half*(1-j*.16)),top=front+j*8;
   c.globalAlpha=.57-j*.11;
   surfaceRect(c,surface,x-span,y+top,span*2,8,s.x-span,s.y+top);
  }
 }
 c.globalAlpha=1;
 shade(c,x+6,y+back+14,half*1.24,35,.73);
 for(const part of s.wings){
  shade(c,x+part.cx-s.x+5,y+part.cy-s.y+4,part.rx+15,part.ry+6,.7);
 }
 c.restore();
}

// Roofs open at the entrance to a field building. Underground destinations
// instead keep their portal at the back of a walkable, open-air forecourt.
export function queueLandmarks(c,world,camera,layers,actors){
 const plan=world.continentRuntime?.landmarks;
 if(!plan)return;
 for(const s of plan.sites){
  const x=Math.round(s.x-camera.x),y=Math.round(s.y-camera.y),w=s.width;
  const rect=landmarkRects[s.type],h=Math.round(w*rect[3]/rect[2]);
  if(x+w<0||x-w>c.canvas.width||y+95<0||y-h-90>c.canvas.height)continue;
  const image=material('landmarks'),art=asset('highland-courts');
  if(!image)continue;
  const {half,back,front}=s.court,[kit,left,right]=fittings[s.type];
  const inside=!s.entrance&&actors.some(a=>a&&Math.abs(a.x-s.x)<half&&a.y>=s.y+back-10&&a.y<=s.y+front-10);
  layers.push({sortY:-Infinity,drawActor:()=>floor(c,s,x,y,kit)});
  // Every piece is sorted by its own footprint. Only fade pieces that
  // obscure a player beyond that footprint, including a co-op partner.
  function layer(dx,dy,width,height,paint){
   const px=x+Math.round(dx),py=y+Math.round(dy);
   layers.push({sortY:s.y+dy-5,drawActor:()=>{
    c.save();
    c.imageSmoothingEnabled=false;
    if(actors.some(a=>a&&a.y+18<s.y+dy&&a.y>s.y+dy-height-12&&Math.abs(a.x-s.x-dx)<width*.52+8))c.globalAlpha*=.23;
    paint(px,py);
    c.restore();
   }});
  }
  if(!inside){
   const sill=s.entrance?back+37:0;
   layer(0,sill,w,h,(px,py)=>{
    shade(c,px,py-9,w*.52,19,.88);
    c.drawImage(image,...rect,Math.round(px-w/2),py-h,w,h);
    if(s.entrance&&s.type!=='crypt')glow(c,px,py-h*.14,54,.14,false);
   });
  }
  if(!art?.ready)continue;
  function piece(index,dx,dy,width,height){
   layer(dx,dy,width,height,(px,py)=>{
    c.drawImage(art.image,...courses[index],Math.round(px-width/2),py-height,width,height);
   });
  }
  for(const p of s.wings){
   const dx=p.cx-s.x,dy=p.cy-s.y;
   if(p.edge==='rear'){
    if(inside)piece(kit,dx,dy+9,Math.round(p.rx*2)+2,52);
   }else if(p.edge==='side'){
    if(inside||dy+p.ry>(s.entrance?-40:0))piece(kit+1,dx,dy+p.ry+4,kit===8?31:23,59);
   }else{
    piece(kit,dx,dy+8,Math.round(p.rx*2)+3,29);
    const post=kit===12?36:kit===8?32:s.entrance?43:28;
    piece(kit+2,Math.sign(dx)*half,dy+11,post,Math.round(post*(kit===12?1:kit===8?1.35:1.8)));
   }
  }
  if(inside){
   for(const sign of [-1,1]){
    const name=sign<0?left:right;
    layer(sign*(half-33),back+30,43,49,(px,py)=>{
     shade(c,px,py,25,11);
     scenery(c,name,px,py,43,49);
    });
   }
  }
 }
}
