import {encounterRng} from './encounterData.js';
import {TILE} from './data.js';

// A new expedition rolls once on the host. Every floor, including its
// return trip, can then be reconstructed from the stored seed alone.
export function freshDungeonSeed(site,cycle){
 return [site,cycle,Date.now().toString(36),Math.floor(Math.random()*0x100000000).toString(36)].join('-');
}
export function shuffleRooms(values,rng){
 for(let i=values.length-1;i>0;i--){
  const j=Math.floor(rng()*(i+1));
  [values[i],values[j]]=[values[j],values[i]];
 }
 return values;
}

// Use short branching routes, a winding spine, or hubs with cross-links.
// All styles grow a connected tree first, then add independent cycles.
// Keep the final approach out of the shortcut pool.
export function expeditionHalls(rooms,config,profile){
 const rng=encounterRng(config.seed+'-connections');
 const style=Math.floor((config.floor-1+Math.floor(encounterRng(config.baseSeed+'-style')()*3))%3);
 const halls=[],used=new Set(),degree=new Map(),last=rooms.at(-1);
 const key=(a,b)=>Math.min(a.index,b.index)+':'+Math.max(a.index,b.index);
 const length=(a,b)=>Math.abs(a.cx-b.cx)+Math.abs(a.cy-b.cy);
 function connect(a,b,extra=false){
  used.add(key(a,b));
  for(const room of [a,b])degree.set(room,(degree.get(room)||0)+1);
  const bendFirst=rng()<.5;
  // Avoid cutting the arena when an unrelated hall turns by its wall.
  const crosses=horizontal=>last.role==='boss'&&b!==last&&(
   Math.abs((horizontal?a:b).cy-last.cy)<last.h/2+3&&Math.max(a.cx,b.cx)>last.x-3||
   Math.abs((horizontal?b:a).cx-last.cx)<last.w/2+3&&Math.min(a.cy,b.cy)<last.y+last.h+3&&Math.max(a.cy,b.cy)>last.y-3);
  halls.push({id:'hall-'+(halls.length+1),ax:a.cx,ay:a.cy,bx:b.cx,by:b.cy,
   width:extra?3:style===2&&rng()<.45?6:rng()<.22?3:4,
   bendFirst:crosses(bendFirst)&&!crosses(!bendFirst)?!bendFirst:bendFirst});
 }
 for(let i=1;i<rooms.length;i++){
  const b=rooms[i];
  const choices=rooms.slice(0,i).map(a=>{
   const n=degree.get(a)||0;
   const weight=style===1?(a.index===i-1?.46:1+n*.24):style===2?(n>=2?.64:1):1;
   return {a,cost:length(a,b)*weight*(.75+rng()*.5)};
  });
  choices.sort((u,v)=>u.cost-v.cost);
  connect(choices[0].a,b);
 }
 const links=[];
 for(const a of rooms.slice(1,-1))for(const b of rooms.slice(a.index+1,-1)){
  if(used.has(key(a,b)))continue;
  const d=length(a,b);
  links.push({a,b,cost:Math.abs(d-(style===0?45:80))*(.45+rng())+rng()*24});
 }
 links.sort((a,b)=>a.cost-b.cost);
 for(const {a,b} of links.slice(0,profile.loopHalls+style))connect(a,b,true);
 return halls;
}

// Fit small rooms into untouched rock. Their passage mouths meet existing
// corridors, never a scripted arena or water. No occupied tile is removed.
// This is also used after a story installer replaces the generated map.
export function carveExpeditionWings(w){
 const state=w.dungeonState;
 if(!state?.expeditionVersion||w.safeZone||!w.tiles?.length)return w;
 const rng=encounterRng((w.floorSeed||w.seed)+'-wings-'+w.dungeonId);
 const rows=w.tiles,W=w.width,H=w.height;
 const sanctums=w.rooms.filter(r=>r.role==='boss'||r.id==='collector'||r.id==='sluice');
 if(w.rooms.length===1&&sanctums.length){
  // The ritual chamber must stay a single enclosed arena. Cut alternating
  // recessed bays outside its fighting rectangle for the raised shrines.
  const a=sanctums[0];
  for(const side of [-1,1])for(let i=0;i<3;i++){
   const start=a.y+2+i*8+Math.floor(rng()*3);
   const length=3+Math.floor(rng()*3),depth=1+Math.floor(rng()*2);
   for(let y=start;y<start+length;y++)for(let d=1;d<=depth;d++){
    const x=side<0?a.x-d:a.x+a.w-1+d;
    if(rows[y]?.[x]?.biome==='wall')rows[y][x]={biome:'stone',passable:true,shrineBay:true};
   }
  }
  return w;
 }
 if(rows.some(row=>row.some(t=>t?.expeditionWing)))return w;
 const blocked=(x,y)=>sanctums.some(a=>x>=a.x-1&&y>=a.y-1&&x<=a.x+a.w&&y<=a.y+a.h);
 const rock=(x,y)=>x>=2&&y>=2&&x<W-2&&y<H-2&&rows[y][x].biome==='wall'&&!blocked(x,y);
 const directions=[[1,0],[0,1],[-1,0],[0,-1]];
 const target=Math.min(8,Math.max(2,Math.floor(W*H/3100)+1));
 let count=0;
 for(let attempt=0;attempt<900&&count<target;attempt++){
  const x=5+Math.floor(rng()*(W-10)),y=5+Math.floor(rng()*(H-10));
  if(!rock(x,y))continue;
  const rx=attempt<450?3+Math.floor(rng()*3):2,ry=attempt<450?3+Math.floor(rng()*3):2;
  let fits=true;
  for(let j=-ry;j<=ry&&fits;j++)for(let i=-rx;i<=rx;i++)if(!rock(x+i,y+j)){fits=false;break;}
  if(!fits)continue;
  const paths=[];
  for(const [u,v] of directions){
   const path=[];
   for(let i=(u?rx:ry)+1;i<26;i++){
    const a=x+i*u,b=y+i*v,t=rows[b]?.[a];
    if(!t||blocked(a,b))break;
    if(t.biome!=='wall'){
     if(t.passable!==false&&t.biome!=='water'&&!t.expeditionWing)paths.push(path);
     break;
    }
    if(![-1,0,1].every(k=>rock(a+k*v,b+k*u)))break;
    for(let k=-1;k<=1;k++)path.push([a+k*v,b+k*u]);
   }
  }
  if(!paths.length||attempt<360&&paths.length<2)continue;
  const shape=Math.floor(rng()*3);
  const fill=(a,b)=>{rows[b][a]={biome:w.theme==='thorn'?'grass':'stone',variant:(a+b)%3,passable:true,expeditionWing:true};};
  for(let j=-ry;j<=ry;j++)for(let i=-rx;i<=rx;i++){
   if(shape===1&&Math.abs(j)>1&&Math.abs(i)>1)continue;
   if(shape===2&&Math.abs(j)+Math.abs(i)>Math.max(rx,ry)+1)continue;
   fill(x+i,y+j);
  }
  for(const path of shuffleRooms(paths,rng).slice(0,2))for(const point of path)fill(...point);
  const id='wing-'+w.floor+'-'+count;
  const rest=count===0&&W>=60;
  const kind=rest?'campfire':w.theme==='mine'?'ore':w.theme==='thorn'?'herb':'bone';
  const name=rest?'Sheltered Embers':kind==='ore'?'Lost Iron Seam':kind==='herb'?'Wild Emberleaf':'Buried Remains';
  if(!w.objects.some(o=>o.id===id))w.objects.push({id,kind,name,x:(x+.5)*TILE,y:(y+.5)*TILE,r:16,respawnTime:240,expeditionWing:true});
  count++;
 }
 return w;
}
