import {millracePlanks} from './orchardModels.js';
import {hallsOfState,buildCourts} from './arenaArchitecture.js';
import {courtTile,renderCourt} from './veyreignInterior.js';
import {crossed} from './worldMesh.js';
import {sceneProp,isTreeProp} from './sceneryModels.js';
import {TILE} from './data.js';
import {floorHeight,waterTile} from './surfaceElevation.js';
import {fortressCell,renderFortresses} from './overworldForts.js';
import {renderCompound} from './compoundModels.js';
import {material,sceneryRects,estateRects} from './highlandArt.js';
import {landmarkBuilding} from './landmarkModels.js';
import {houseDoor} from './houseLayout.js';
import {horizonPatch,horizonStep,nearRadius,drawHorizon} from './continentalHorizon.js';

// The cached patch contains only terrain references and material choices.
// Sampling is bounded even on the streamed 4,680-column continent.
const far=1840;
function surface(t,inside){
 if(t.bridge||['hullDeck','deck','gangwayUpgrade'].includes(t.steamhallSurface))return 'oak-frame';
 if(t.biome==='water'||t.biome==='deepWater')return 'river';
 if(t.connector||t.interiorId||t.houseId||inside||t.biome==='ruin')return 'slabs';
 if(t.biome==='path'||t.biome==='road'||t.roadId||t.biome==='town')return 'road';
 return /cliff|mountain|ash|waste|volcan|rock|cave/.test(t.biome)?'crag':'heath';
}
function patch(w,p,c,previous){
 const continent=w.continentRuntime?.terrain?.sample,center=v=>continent?Math.round(v/TILE/horizonStep)*horizonStep:Math.floor(v/TILE);
 const x=center(p.x),y=center(p.y),cells=[],roads=new Uint8Array(128*128);
 const outside=w.mode==='overworld',span=outside?nearRadius:32;
 const revision=w.continentRuntime?.terrain?.revision;
 const reuse=continent&&previous?.w===w&&previous.revision===revision;
 const grid=continent?new Array(128*128):null;
 const footprints=new Set((w.continentStructures||[]).filter(s=>s.gaps).map(s=>s.id));
 const counters=new Set();
 if(w.mode==='capital')for(const o of w.objects||[]){
  if(o.kind!=='marketStall')continue;
  for(let i=-1;i<=1;i++)counters.add((Math.floor(o.y/TILE)-1)*w.width+Math.floor(o.x/TILE)+i);
 }
 for(let j=Math.max(0,y-span);j<Math.min(y+span,w.height);j++){
  const row=w.tiles[j];
  for(let i=Math.max(0,x-span);i<Math.min(x+span,w.width);i++){
   const index=(j-y+64)*128+i-x+64;
   if(reuse&&Math.abs(i-previous.x+.5)<64&&Math.abs(j-previous.y+.5)<64){
    const old=previous.grid[(j-previous.y+64)*128+i-previous.x+64];
    if(old){
     grid[index]=old;cells.push(old);roads[index]=old.ground==='road'?255:0;
     continue;
    }
   }
   const t=row?.[i];if(!t)continue;
   const a=i*TILE,b=j*TILE;
   // Beyond each town threshold the path continues visually to the
   // highlands. The original exit object still controls travel.
   if(w.mode==='capital'&&(j>44||j<6)&&i>=35&&i<=37){
    const h=floorHeight(w,a,b);
    cells.push({a,b,z:h,z1:h,t,ground:'road',wall:0});continue;
   }
   const z=floorHeight(w,a,b),z1=floorHeight(w,a,b+TILE);
   const z2=outside?floorHeight(w,a+TILE,b):z,z3=outside?floorHeight(w,a+TILE,b+TILE):z1;
   const rock=t.biome==='mountain'||t.biome==='cliff';
   const stronghold=outside&&(fortressCell(i,j)||t.structureId&&footprints.has(t.structureId));

   const terrace=w.mode==='capital'&&w.terraces?.some(r=>j>=r.y&&j<r.y+r.h);
   const counter=counters.has(j*w.width+i);
   const blocked=!t.lastwatchGateClosed&&!(outside&&(rock||stronghold))&&!counter&&t.steamhallSurface!=='estateBackdrop'&&!t.furniture&&(t.biome==='wall'||t.biome==='blocked'||rock||
    (c.indoor&&t.passable===false&&!['water','deepWater'].includes(t.biome)&&!t.houseId)||
    (t.passable===false&&t.authoredBlocker&&!t.houseId&&t.biome!=='water'&&!t.bridge));
   const exterior=w.mode==='capital'&&(j<=5||j>=43||i<5||i>66);
   const high=w.dungeonState?.veyreign?215:t.steamhallSurface==='foundation'?19:t.steamhallSurface==='curtain'?111:rock?42+Math.abs((i*7+j*3)%5)*13:c.indoor?134:exterior?147:terrace?23:t.biome==='wall'?98:26;
   const ground=stronghold&&!rock?'slabs':w.dungeonState?.veyreign?([2,3].includes(w.floor)?'slate':'marble'):counter?'road':w.mode==='capital'&&blocked&&!exterior&&!terrace?'slabs':surface(t,c.indoor);
   roads[index]=ground==='road'?255:0;
   const cell={a,b,z,z1,z2,z3,t,ground,wall:blocked?high:0,rock,exterior,terrace};
   cells.push(cell);
   if(grid)grid[index]=cell;
  }
 }
 const horizon=continent?horizonPatch(w,x,y):null;
 const pines=continent?w.continentRuntime.horizonWoods(x,y,reuse?previous.pines:null):null;
 // A tree can occur in up to four collision buckets. Keep one copy per
 // trunk in the view and use a light canopy mesh beyond the foreground.
 const woodland=w.echorynTrees?.filter(t=>Math.abs(t.x-x*TILE)<4700&&Math.abs(t.y-y*TILE)<4700);
 return {w,x,y,cells,grid,roads,horizon,woodland,pines,revision,
  expires:revision!=null?Infinity:performance.now()+(outside?5500:850)};
}
export function sceneGeometry(renderer,c,game){
 const {world:w,player:p}=game,pass=renderer.pass;
 let m=renderer.patch;
 const margin=w.continentRuntime?6:4;
 if(!m||m.w!==w||w.continentRuntime?.terrain?.revision!==m.revision||performance.now()>m.expires||Math.abs(p.x/TILE-m.x)>margin||Math.abs(p.y/TILE-m.y)>margin)m=renderer.patch=patch(w,p,c,m);
 const halls=hallsOfState(w);
 const textures={},court=!!w.dungeonState?.veyreign;
 function ceilingAt(x,y){
  if(!c.indoor)return Infinity;
  if(court)return 214;
  return halls.some(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h)?254:133;
 }
 function texture(key){
  if(!(key in textures))textures[key]=pass.batch(['marble','slate','damask'].includes(key)?courtTile(key):material(key),true);
  return textures[key];
 }
 const kit=material('facades'),stone=c.indoor?'crypt-stone':'keep-stone';
 const row=pass.batch(kit),town=w.mode==='capital';
 const verge=material('verge'),leaves=pass.batch(verge);
 const natural=!town&&!c.indoor&&texture('heath')&&texture('road');
 if(natural)pass.paths(m,texture('heath'));
 const bulbs=[],labels=[];
 function light(x,y,z,intensity=1){
  bulbs.push({x,y,z,intensity,d:(x-p.x)**2+(y-p.y)**2});
 }
 function visible(x,y,r=48,limit=w.mode==='overworld'?far:1120){
  const dx=x-c.x,dy=y-c.y,d=dx*c.sin-dy*c.cos;
  // At a steep pitch the near corners of the screen include floor
  // behind the eye's horizontal position. Use the farthest possible
  // projected depth of the whole cell, including the indoor ceiling.
  const depth=d*c.cp+Math.max((c.z+190)*c.sp,(c.z-720)*c.sp)+r;
  return depth>3&&d<limit+r&&Math.abs(dx*c.cos+dy*c.sin)<depth*game.canvas.width/(2*c.f)+r;
 }
 const landscape=m.horizon?(x,y,r)=>visible(x,y,r,c.reach):visible;
 if(m.horizon)drawHorizon(m.horizon,landscape,texture);
 function floor(key,x,y,z,l,b,lum=1,end=z,cover=1){
  const tile=key==='damask'?l:key==='marble'||key==='slate'?72:key==='heath'?202:key==='road'?178:key==='slabs'?152:134;
  if(key==='damask'){texture(key)?.face([x,y,z],[x+l,y,z],[x+l,y+b,end],[x,y+b,end],0,0,1,b/l,lum);return;}
  texture(key)?.face([x,y,z],[x+l,y,z],[x+l,y+b,end],[x,y+b,end],x/tile,y/tile,(x+l)/tile,(y+b)/tile,lum,cover);
 }
 function face(key,x,y,a,b,z,h,lum=1,cover=-1){
  const u=(x===a?y:x)/86,du=(x===a?b-y:a-x)/86;
  texture(key)?.face([x,y,z+h],[a,b,z+h],[a,b,z],[x,y,z],u,-(z+h)/86,u+du,-z/86,lum,cover);
 }
 function block(key,x,y,z,l,d,h,lum=1,cap=true,solid=false){
  const cover=solid?1:-1;
  if(c.x<x)face(key,x,y,x,y+d,z,h,lum*.76,cover);
  if(c.x>x+l)face(key,x+l,y,x+l,y+d,z,h,lum*.88,cover);
  if(c.y<y)face(key,x,y,x+l,y,z,h,lum*.84,cover);
  if(c.y>y+d)face(key,x,y+d,x+l,y+d,z,h,lum,cover);
  if(cap&&z+h<c.z)floor(key,x,y,z+h,l,d,lum*1.08,z+h,cover);
 }
 function panel(index,x,y,z,width,height,axis=0,lum=1){
  const uv=facadeRects[index];
  if(!row||!uv)return;
  const [u,v,s,t]=uv;
  const a=axis?0:width/2,b=axis?width/2:0;
  row.face([x-a,y-b,z+height],[x+a,y+b,z+height],[x+a,y+b,z],[x-a,y-b,z],
   u/kit.width,v/kit.height,(u+s)/kit.width,(v+t)/kit.height,lum,-2);
 }
 function cutout(image,rect,x,y,z,width,height,lum=1,opacity=1){
  if(!image||!rect)return;
  const [u,v,s,t]=rect,dx=c.cos*width/2,dy=c.sin*width/2;
  pass.batch(image).face([x-dx,y-dy,z+height],[x+dx,y+dy,z+height],[x+dx,y+dy,z],[x-dx,y-dy,z],
   u/image.width,v/image.height,(u+s)/image.width,(v+t)/image.height,lum,opacity);
 }
 // Fade a whole tree over the last few steps past its trunk, including
 // its branches and roots. Measure from the actual eye-to-hero line so
 // orbiting and backing up don't leave a canopy in front of the lens.
 function treeCover(x,y,width){
  const ahead=(x-p.x)*c.sin-(y-p.y)*c.cos;
  const depth=(p.x-c.x)*c.sin-(p.y-c.y)*c.cos;
  const t=Math.min(1,Math.max(0,-ahead/Math.max(1,depth)));
  const side=Math.abs((x-p.x+(p.x-c.x)*t)*c.cos+(y-p.y+(p.y-c.y)*t)*c.sin);
  // The upper boughs are wider at eye height than at the player's feet.
  const margin=width*(.32+.18*t)+6+10*t;
  const fade=Math.max((ahead+14)/46,(side-margin)/42);
  const k=Math.min(1,Math.max(0,fade));
  return 2+k*k*(3-2*k);
 }
 function prop(name,x,y,z,width,height,lum=1){
  const dx=x-p.x,dy=y-p.y;
  if(c.speaker&&((x-c.speaker.x)*c.sin-(y-c.speaker.y)*c.cos)< -8&&Math.abs((x-c.speaker.x)*c.cos+(y-c.speaker.y)*c.sin)<width*.56+28)return;
  const fadeTree=!c.firstPerson&&isTreeProp(name);
  if(!fadeTree&&dx*c.sin-dy*c.cos< -9&&Math.abs(dx*c.cos+dy*c.sin)<width*.51+38)return;
  const cover=fadeTree?treeCover(x,y,width):undefined;
  if(sceneProp(pass,name,x,y,z,width,height,lum,dx*dx+dy*dy<390*390,cover)!==false)return;
  const estate=estateRects[name];
  crossed(pass,material(estate?'estate':'scenery'),estate||sceneryRects[name],x,y,z,width,height,0,lum);
 }
 // Only scatter ground cover outside paths, furnished yards and foundations.
 const plan=w.continentRuntime?.landmarks;
 const courts=(plan?.sites||[]).filter(s=>landscape(s.x,s.y,s.width));
 for(const {a,b,z,z1,z2,z3,t,ground,wall,rock,exterior,terrace} of m.cells){
  if(!landscape(a+16,b+16,32))continue;
  // Exposed road verges get sparse ground cover. Seed it in world space.
  if(!wall&&Math.abs(a-p.x)+Math.abs(b-p.y)<960&&ground==='heath'&&!town&&!t.structureId&&!t.steamhallSurface&&
     !courts.some(s=>Math.abs(a+16-s.x)<s.court.half+18&&b+32>s.y+s.court.back-s.depth&&b<s.y+s.court.front+6)){
   let seed=(Math.imul(a/32,73856093)^Math.imul(b/32,19349663))>>>0;
   seed=Math.imul(seed^(seed>>>13),1274126177)>>>0;
   const index=seed%12,ox=(seed>>>7)%28,oy=(seed>>>12)%27;
   if(verge&&seed%5<2){
    const size=13+(seed>>>19)%15;
    const rect=[index%4*76+3,Math.floor(index/4)*76+2,70,70];
    crossed(pass,verge,rect,a+ox,b+oy,floorHeight(w,a+ox,b+oy)-1,size,size*(index===0 ? .61 : .85),seed%10,.96);
   }
  }
  if(t.connector&&town){
   for(let k=0;k<4;k++){
    const up=z+(z1-z)*k/4;
    floor('slabs',a,b+k*8,up,32,8,1.22);
    face(stone,a,b+k*8+8,a+32,b+k*8+8,up-3.1,3.1,.65,1);
   }
  }else{
   if(t.escarpment==='orchard-terrace'&&rock){
    // A single course of fieldstone holds up the planted bank. Match its
    // ends to the passable cuts in the actual terrace, including the ramp.
    const top=Math.max(z,z1,z2,z3)+13,base=Math.min(z,z1,z2,z3)-12;
    block('keep-stone',a,b,base,TILE,TILE,top-base,.81);
    block('slabs',a,b,top,TILE,TILE,3,1.06);
   }
   if(w.mode==='overworld'){
    // Split along the same diagonal as floorHeight. Vary the rock lighting
    // with the actual slope, and continue the texture down the bank.
    const slope=Math.max(z,z1,z2,z3)-Math.min(z,z1,z2,z3);
    const wet=ground==='river',deck=t.bridge||t.ford;
    const rockFace=!deck&&!wet&&(slope>=22||rock||t.rift);
    const land=natural&&!rockFace&&(ground==='heath'||ground==='road');
    const key=rockFace?'crag':land?'road':ground;
    const size=key==='oak-frame'?90:rockFace?118:172;
    const riftFloor=t.rift&&Math.max(z,z1,z2,z3)<-90;
    const light=riftFloor?.31:land?-1:wet?.93:rockFace?Math.min(1.08,.92+(z-z1+z2-z3)*.002):1;
    const A=[a,b,z],B=[a+32,b,z2],C=[a+32,b+32,z3],D=[a,b+32,z1];
    const uSpan=32+Math.max(Math.abs(z-z2),Math.abs(z1-z3))*.76;
    const vSpan=32+Math.max(Math.abs(z-z1),Math.abs(z2-z3))*.76;
    if(t.orchardDeck)millracePlanks(pass,a,b,z);
    else texture(key)?.face(A,B,C,D,a/size,b/size,(a+uSpan)/size,(b+vSpan)/size,light);
    if(deck){
     const i=a/32,j=b/32;
     for(const [di,dj,F,G] of [[0,-1,A,B],[1,0,B,C],[0,1,D,C],[-1,0,A,D]]){
      if(!waterTile(w.tiles[j+dj]?.[i+di]))continue;
      face('oak-frame',F[0],F[1],G[0],G[1],z-13,13,.8,1);
      if((i+j)%2===0)block('oak-frame',(F[0]+G[0])/2-4,(F[1]+G[1])/2-4,z-30,8,8,31,.83,true,true);
     }
    }
   }else if(natural&&(ground==='heath'||ground==='road'))floor('road',a,b,z,32,32,-1,z1);
   else floor(ground,a,b,z,32,32,ground==='river' ? .95 : 1,z1);
  }
  if(wall){
   // Orrakai's camera already stops at solid tiles. Keep the shop and
   // curtain walls alongside the shoulder continuous when looking west.
   if(t.steamhallSurface==='curtain'&&!c.indoor&&(a+16-p.x)*c.sin-(b+16-p.y)*c.cos< -20)continue;
   const base=Math.min(z,z1,z2,z3)-.6;
   if(w.mode==='act1Opening'){
    if((a+b)%64===0)prop('pine',a+15,b+15,z,116,214);
    continue;
   }
   const raised=c.indoor&&!court&&halls.some(r=>a>=r.x&&a<r.x+r.w&&b>=r.y&&b<r.y+r.h);
   block(rock?'crag':stone,a,b,base,32,32,(raised?255:wall)+Math.max(z,z1,z2,z3)-base,terrace ? .83 : 1,true,true);
   if(leaves&&(exterior||terrace)&&((a/32+b/32)%3===0)&&c.y>b+32){
    const n=Math.abs(a/32-b/32)%3,top=base+wall+1;
    const low=top-(terrace?22:45);
    leaves.face([a-7,b+34,top],[a+39,b+34,top],[a+39,b+34,low],[a-7,b+34,low],
     (n*76+3)/304,.757,(n*76+73)/304,.987,.84,-2);
   }
   if(exterior||terrace){
    const top=Math.max(z,z1)+wall-1;
    block(stone,a-1,b-1,top,34,34,4,1.22);
    if((a+b)%64===0)block(stone,a+2,b+2,top+4,28,28,exterior?17:7,.96);
   }
   if(c.indoor&&!court&&((a/32*3+b/32)%9===0)&&Math.abs(a-p.x)+Math.abs(b-p.y)<600){
    const dir=c.y>b+32?1:-1,py=b+16+dir*17;
    if(w.tiles[Math.floor(py/32)]?.[a/32]?.biome!=='wall'){
     panel(6,a+16,py,42,18,37,0,1.6);light(a+16,py+dir*12,71,1.5);
    }
   }
  }else if(c.indoor){
   floor('crypt-stone',a,b,ceilingAt(a,b),32,32,.55);
  }
 }
 if(w.mode==='overworld'){
  const env={pass,block,floor,texture,panel,prop,visible:landscape,light,stone,player:p,world:w,reach:c.reach};
  renderFortresses(env);
  for(const s of plan?.compounds||[])if(landscape(s.x,s.y,270))renderCompound(s,env);
 }
 buildCourts(halls,pass,{visible,light,face,court,indoor:c.indoor});
 if(court)renderCourt(w,pass,{visible,light,floor,player:p});
 // The interaction tiles still own travel. Extend the two sightlines
 // from each map edge at its own terrace elevation. A bend and conifers
 // close the far end, including when looking back through the gate.
 if(town)for(const side of [-1,1]){
  const x=36.5*TILE,y=side>0?w.height*TILE:0,z=floorHeight(w,x,y);
  if(!visible(x,y,119))continue;
  const bend=t=>x+side*156*(1-Math.cos(t*.24));
  const elevation=t=>z+Math.min(55,t*t*.32);
  for(let j=0;j<15;j++){
   const a=y+side*j*64,b=a+side*64,u=bend(j),v=bend(j+1);
   const l=elevation(j),h=elevation(j+1);
   floor('heath',x-850,a,l-.5,1700,b-a,.87,h-.5);
   texture('road')?.face([u-48,a,l],[u+48,a,l],[v+48,b,h],[v-48,b,h],0,j*.5,.7,(j+1)*.5,.94);
   for(const bank of [-1,1]){
    const shift=73+((j*13+bank*7)%29);
    if(j===1||j===4){
     prop('lamp',u+bank*shift,a,l,35,81);
     light(u+bank*shift,a,l+51,.72);
    }
    for(let i=0;i<2;i++){
     const dx=shift+i*109+(j%3)*24,dy=(j*41+13*i)%62;
     const px=u+bank*dx,py=a+side*dy;
     if(!visible(px,py,96))continue;
     const tall=153+(j*37+i*83)%99;
     prop((j+i)%5?'pine':'oak',px,py,l+(h-l)*dy/64,119+i*50,tall,.84);
    }
   }
  }
 }
 // Continue the lane beyond the north edge behind Steamhall's gateway.
 // This scenery stays outside navigation and the existing travel trigger.
 if(w.mode==='overworld'&&p.y<740&&Math.abs(p.x-281*32)<850){
  const x=281.5*32;
  floor('heath',x-672,-640,0,1344,640);
  floor('road',x-48,-365,.5,96,365);
  for(const side of [-1,1])for(let j=0;j<7;j++){
   prop('pine',x+side*(120+(j%3)*55),-40-j*72,0,148,238);
  }
  block('keep-stone',x-157,-455,0,314,117,125,.82);
  block('keep-stone',x-173,-464,125,346,139,9,1.18);
  panel(8,x,-337,0,72,78);
  for(const side of [-1,1]){
   panel(1,x+side*94,-337,43,44,54,0,1.28);
   prop('tower',x+side*178,-346,0,121,192);
  }
 }
 // Wall and doorway coordinates come from the existing walkable interiors.
 const houses=[...(w.buildings||[]),...(plan?.houses||(w.objects||[]).filter(o=>o.house).map(o=>o.house))];
 for(const house of houses){
  const {x,y,w:cols,h:rows}=house,L=x*TILE,R=(x+cols)*TILE,B=y*TILE,F=(y+rows)*TILE;
  const west=house.facing==='west',sideDoor=B+(house.door+1)*TILE;
  const mid=(L+R)/2,door=L+(house.door+1)*TILE;
  if(!landscape(mid,(B+F)/2,Math.max(R-L,F-B)))continue;
  const z=floorHeight(w,L,B),eave=z+139,top=eave+Math.min(117,(R-L)*.32);
  const hall=house.id==='shrine'||house.id==='guild'||house.name==='Steamhall',wall=hall?stone:'oak-frame';
  // Distant houses are outside the live tile patch. Give the roof its
  // load-bearing walls until individual collision tiles take over.
  if(m.horizon&&(L<(m.x-64)*TILE||R>(m.x+64)*TILE||B<(m.y-64)*TILE||F>(m.y+64)*TILE)){
   block(wall,L,B,z-48,R-L,F-B,187,.97,true,true);
  }
  const occupied=p.x>L&&p.x<R&&p.y>B&&p.y<F;
  // A timber sill and tied uprights wrap the same footprint as the wall
  // cells. Never take space out of the walkable door or the stair landing.
  for(const edge of [L-3,R-5]){
   for(const end of [B-3,F-5])block(wall,edge,end,z,8,8,139,.84);
   if(west&&edge===L-3){
    block(stone,edge,B,z,8,sideDoor-B-32,9,.91);
    block(stone,edge,sideDoor+32,z,8,F-sideDoor-32,9,.91);
   }else block(stone,edge,B,z,8,F-B,9,.91);
  }
  for(const [left,right] of west?[[L,R]]:[[L,door-32],[door+32,R]]){
   if(right<=left)continue;
   block(stone,left,F-1,z,right-left,4,9,.92);
   block(wall,left,F-1,z+78,right-left,4,7,.75);
  }
  if(hall){
   for(const x of [L+14,R-33]){
    block(stone,x,F-8,z,19,18,143,.91);
    block(stone,x-3,F-11,z+140,25,24,7,1.15);
    panel(4,x+10,F+11,z+54,23,65);
   }
  }
  if(west){
   block(stone,L,sideDoor-32,z+76,32,64,22);
   panel(10,L-2,sideDoor,z,85,86,1);
   for(const sign of [-1,1]){
    const y=sideDoor+sign*38;
    block(wall,L-6,y-4,z,10,8,90,1.08);
    panel(7,L-8,y,z+41,17,29,1,1.35);
    light(L-14,y,z+54,.84);
   }
   labels.push({x:L-7,y:sideDoor,h:z+92,text:house.name});
  }else{
  const doorOpen=!house.doorId||houseDoor(w,house.doorId)?.opened;
  block(stone,door-32,F-32,z+70,64,32,28);
  panel(doorOpen?(hall?9:10):8,door,F+1,z,85,86);
  if(!doorOpen)panel(8,door,F-33,z,85,86);
  for(const sign of [-1,1]){
   panel(7,door+sign*53,F+2,z+40,32,37,0,1.36);
   light(door+sign*53,F+12,z+58,.83);
  }
  if(house.name)labels.push({x:door,y:F+4,h:z+91,text:house.name});
  }
  block(wall,L,B,z+97,R-L,F-B,42,1,true,town);
  block(stone,L-4,B-4,z+92,R-L+8,F-B+8,7,1.14);
  block(stone,L-6,B-6,eave-4,R-L+12,F-B+12,5,.73);
  for(let k=L+37;k<R-25;k+=72){
   if(leaves&&!hall&&Math.abs(k-door)>100&&k===L+37){
    leaves.face([L,F+2,z+93],[L+48,F+2,z+93],[L+48,F+2,z+36],[L,F+2,z+36],.01,.758,.24,.99,.93,-2);
   }
   if(west||Math.abs(k-door)>72)panel(hall?1:0,k,F+1,z+24,42,54,0,1.27);
   panel(hall?1:2,k,F+2,z+104,28,26,0,1.29);
   panel(0,k,B-1,z+22,30,55,0,1.24);
  }
  for(let k=B+39;k<F-22;k+=72){
   for(const side of [L-1,R+1]){
    panel(hall?1:0,side,k,z+28,36,49,1,1.21);
    if(k===B+39)panel(hall?4:5,side,k+35,z+37,29,79,1);
   }
  }
  if(house.id==='smith')panel(15,door+86,F+4,z+50,44,51);
  // Pitch both roof planes toward a common ridge. Interior ceilings
  // stop at their own footprint, leaving the street open to the sky.
  const roof=texture('roof-tiles');
  for(const side of [L-10,R+10]){
   roof?.face([mid,B-12,top],[mid,F+12,top],[side,F+12,eave],[side,B-12,eave],0,0,(F-B+24)/88,(R-L)/150,side<L ? .82 : 1,-1);
  }
  for(const edge of [F+6,B-6]){
   texture(wall)?.face([mid,edge,top],[mid,edge,top],[R+6,edge,eave],[L-6,edge,eave],1,0,2,1,.9,-1);
   panel(hall?13:12,mid,edge+(edge>F?1:-1),eave-2,R-L+15,top-eave+3);
  }
  block('crypt-stone',R-69,B+47,eave,32,39,top-eave+12);
  if(occupied){
   floor('oak-frame',L,B,z+96,R-L,F-B,.47);
   // Door-facing light, recessed windows and overhead joists give each
   // room a usable reference for its entrance and depth.
   for(let k=B+58;k<F-28;k+=94)block('oak-frame',L+31,k,z+86,R-L-62,7,10,.59);
   for(let k=L+57;k<R-47;k+=86){
    panel(hall?1:0,k,B+33,z+29,31,47,0,1.29);
    light(k,B+47,z+51,.55);
   }
   if(house.layout&&house.layout!=='clinic'&&cols>=5&&rows>=5){
    prop(house.layout==='workroom'?'desk':'cot',L+48,B+48,z,38,46);
    prop(house.layout==='workroom'?'cargo':'shelves',R-48,B+48,z,39,41);
   }
   if(west)light(L+51,sideDoor,z+58,.67);else light(door,F-56,z+58,.67);
  }
 }
 if(town){
  // Terrace piers carry the gate standards and light the two edges of each stair.
  for(const terrace of w.terraces)for(const [lo,hi] of terrace.stairs){
   const y=(terrace.y+terrace.h)*32,z=floorHeight(w,lo*32,y);
   for(const x of [lo*32-17,hi*32+49]){
    if(!visible(x,y,60))continue;
    block(stone,x-18,y-38,z,36,38,101);
    block(stone,x-21,y-40,z+99,42,42,8,1.18);
    panel(4,x,y+2,z+23,44,74);
    prop('fire',x,y-14,z+103,27,48,1.52);light(x,y+4,z+105,1.4);
   }
  }
 }
 for(const s of courts){
  const {half,front,back}=s.court,z=floorHeight(w,s.x,s.y);
  const inside=Math.abs(p.x-s.x)<half&&p.y<s.y+front&&p.y>s.y+back;
  if(s.id!=='severedCausewayShrine')floor('slabs',s.x-half,s.y+back,z+.4,2*half,front-back);
  const timber=/barn|lodge|pavilion|tavern|mill|fishery/.test(s.type);
  for(const part of s.wings){
   const h=part.edge==='front'?26:part.edge==='rear'?5:50;
   block(timber?'oak-frame':stone,part.cx-part.rx,part.cy-part.ry,z,part.rx*2,part.ry*2,h);
  }
  if(s.crown){
   // Extend the paving to the trailhead and leave the centre clear.
   floor('slabs',s.x-half,s.y+front,z+.38,2*half,85-front,.91);
   for(const side of [-1,1])floor('keep-stone',s.x+side*(half-10)-4,s.y+front,z+.65,8,85-front,1.19);
  }
  landmarkBuilding(pass,s,{panel,texture,block,stone,z,light});
  if(s.burialStair){
   const stair=s.burialStair,arch=s.y+back;
   // Shallow, darkening courses lead into the existing arch, with a clear centre lane.
   for(let i=0;i<7;i++){
    block(stone,s.x-26,arch+9+i*8,z+.5,52,8,1+i*.55,.49+i*.09);
   }
   for(const side of [-1,1]){
    block(stone,s.x+side*31-5,arch+9,z,10,56,10);
    block(stone,s.x+side*31-6,arch+8,z+10,12,58,3,1.16);
   }
   if(stair.lastwatchSecured)for(const h of [15,35])block('oak-frame',s.x-29,arch+8,z+h,58,5,7);
   labels.push({x:stair.x,y:stair.y,h:z+76,stairs:true,text:'▼  '+stair.name+(stair.lastwatchSecured?' · Sealed':'')});
  }
  if(!s.entrance&&!s.crown&&inside){
   prop(timber?'desk':'votive',s.x-half*.55,s.y-53,z,40,47);
   prop(timber?'cargo':'coffer',s.x+half*.55,s.y-54,z,45,37);
  }
  for(const dx of [-half,half]){
   block(stone,s.x+dx-10,s.y+front-10,z,20,20,23,.86);
   block(stone,s.x+dx-12,s.y+front-12,z+21,24,24,5,1.16);
   prop('fire',s.x+dx,s.y+front,z+25,19,40,1.4);
   light(s.x+dx,s.y+front,z+55,.84);
  }
 }
 const canopy=material('scenery');
 const woodland=m.woodland??new Set(Array.from(w.echorynTreeBuckets?.values()||[]).flat());
 for(const t of woodland){
  const range=(t.x-p.x)**2+(t.y-p.y)**2;
  if(range>4400**2||!landscape(t.x,t.y,116))continue;
  const name=t.kind==='pine'?'pine':t.kind==='dead'?'snag':'oak';
  const width=(name==='pine'?117:159)*t.size,height=202*t.size;
  if(plan?.stumps.has(t)){
   if(range<900**2)prop('log',t.x,t.y,floorHeight(w,t.x,t.y),25,19);
   continue;
  }
  if(range>930**2){
   const z=floorHeight(w,t.x,t.y,false,w.continentRuntime?.terrain?.sample);
   const size=Math.min(1,(4400-Math.sqrt(range))/1000);
   crossed(pass,canopy,sceneryRects[name],t.x,t.y,z-7,width*size,height*size+7,t.x*.17,.92,1);
  }else prop(name,t.x,t.y,floorHeight(w,t.x,t.y),width,height,.94);
 }
 // Beyond Echoryn use the very same tree seeds and widths as the
 // streamed groves. Nearby trunks are drawn by the live object pass.
 const pineRange=1200;
 if(m.pines)for(const trees of m.pines.values())for(const t of trees){
  const range=(t.x-p.x)**2+(t.y-p.y)**2;
  if(range<=pineRange**2||range>3250**2||!landscape(t.x,t.y,95))continue;
  const z=floorHeight(w,t.x,t.y,false,w.continentRuntime.terrain.sample);
  const size=Math.min(1,(3250-Math.sqrt(range))/640);
  crossed(pass,canopy,sceneryRects.pine,t.x,t.y,z-6,t.artWidth*size,t.artHeight*size+6,t.x*.17,.92,1);
 }
 function stall(o){
  // The interactive point sits on the customer side of a three-cell
  // collision strip. Align the frontage, counter, posts and canopy to it.
  const x=o.x,y=o.y-32,z=floorHeight(w,x,y);
  const image=material('scenery'),awning=texture('roof-tiles');
  block('oak-frame',x-46,y-16,z,92,31,23,.77);
  for(const dx of [-44,38])for(const dy of [-16,10])block('oak-frame',x+dx,y+dy,z,6,6,75,.85);
  const peak=z+88;
  for(const edge of [-30,30])awning?.face([x-55,y,peak],[x+55,y,peak],[x+55,y+edge,z+71],[x-55,y+edge,z+71],0,0,1.5,.47,edge>0?1:.73,-1);
  if(image){
   const [u,v,b,h]=sceneryRects[o.id==='orrakaiFoodStall'?'produce':'trade'];
   pass.batch(image).face([x-51,y+17,z+83],[x+51,y+17,z+83],[x+51,y+17,z],[x-51,y+17,z],
    u/image.width,v/image.height,(u+b)/image.width,(v+h)/image.height,1.08,-1);
  }
  light(x-27,y+26,z+48,.63);
 }
 return {visible,pineRange:m.pines?pineRange:Infinity,cutout,prop,light,labels,bulbs,panel,block,stall,ceilingAt};
}

const facadeRects=Array.from({length:16},(_,i)=>[2+i%4*80,2+Math.floor(i/4)*80,76,76]);
