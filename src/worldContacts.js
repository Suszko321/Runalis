import {courtFittings} from './veyreignHall.js';

// Transient, local collision grid. Do not put actor references on save data.
// The regular tile solver still handles doors, stairs, gates and terrain.
const grids=new WeakMap();
const key=(x,y)=>Math.floor(x/96)+65536*Math.floor(y/96);
const live=a=>a&&!a.dead&&!a.remove&&!a.depleted&&a.alive!==false&&a.active!==false&&!(a.hp<=0);
const rad=a=>Math.max(6,Math.min(37,Number(a?.radius||a?.r||11)));
const fixtures={
 signpost:5,continentSign:5,marker:5,sign:5,noticeBoard:[30,5],board:[29,5],
 pine:9,oak:14,willow:13,continentWillow:13,deadRoot:10,roadLamp:5,lantern:5,
 bench:[26,9],anvil:[16,10],well:27,forge:[34,24],weaponRack:[27,11],
 desk:[29,15],contractTable:[29,15],mapTable:[29,15],alchemyTable:[26,12],
 personalChest:[18,11],bankChest:[17,10],crate:[12,8],crateStack:[23,14],
 barricade:[42,8],smallBoulder:14,ruinPillar:11,barrels:16,shrine:19,
 tower:26,continentTower:48,brokenBellTower:30,brazier:7,continentBrazier:6,
 stores:[21,12],bunks:[17,26],medicineCrates:[18,12],infirmaryCot:[17,25],
 dungeonChest:[17,9],worldCache:[16,10],quarantineTent:[51,34],campfire:11
};
const orchardFixtures={
 diseasedOrchardTree:9,warningBell:[18,6],prayerRibbons:4,washBasin:14,
 freshGrave:[9,11],fence:[64,3],burnPit:16,rootPulse:12,keeperHeart:11,
 familyTable:[31,18],ancientSluice:[24,13],act1OrchardPurificationRecord:[15,11],
 burnedLedger:[15,11],blackIrrigation:[29,14],rotIrrigation:[29,14]
};
export const wagonBearing=-.36;
export function wagonHeight(type){
 return ({supplyWagon:107,sickWagon:96,harvestCart:101,continentWagon:105,wagon:110})[type];
}
function register(g,a,shape,kind,angle=0){
 const item={a,kind,r:shape,c:Math.cos(angle),s:Math.sin(angle)};
 if(Array.isArray(shape)){[item.rx,item.ry]=shape;item.r=0;}
 if(kind!=='prop')g.actors.set(a,item);
 insert(g,item);
}
function insert(g,item){
 const k=key(item.a.x,item.a.y);
 let cell=g.cells.get(k);
 if(!cell)g.cells.set(k,cell=[]);
 cell.push(item);item.k=k;
}
export function prepareContacts(game,visible){
 const {world:w,player:p}=game;
 if(!w||!p)return;
 if(game.developerModeOptions||game.onlineSession?.role||w.mode==='pvpArena'||game.caravanCinema){
  grids.delete(w);return;
 }
 const g={cells:new Map(),actors:new Map(),owner:p,orbit:!!game.input?.shoulderView,view:game.orbit};
 // Carry only the local owner's idle timer across contact-grid rebuilds.
 const previous=grids.get(w);
 if(g.orbit&&previous?.owner===p)g.trail=previous.trail;
 grids.set(w,g);
 const nearby=o=>Math.abs(o.x-p.x)<1150&&Math.abs(o.y-p.y)<1150;
 const party=[p,...(p.coop?.players||[])];
 for(const a of party){
  if(!live(a))continue;
  register(g,a,12,'player');
  for(const s of a.summons||[])if(live(s)){
   register(g,s,rad(s),'summon');
  }
 }
 for(const e of w.enemies||[])if(live(e)&&(!e.arenaDormant||e.veyreignLord)&&nearby(e))register(g,e,rad(e),'enemy');
 if(g.orbit)for(const o of courtFittings(w))if(nearby(o))register(g,o,o.shape,'prop');
 for(const o of w.objects||[]){
  if(g.orbit&&w.dungeonState?.veyreign&&o?.decorative&&!o.veyreignAuthored)continue;
  if(g.orbit&&o?.veyreignAuthored&&o.decorative&&o.kind==='townProp')continue;
  if(!live(o)||!nearby(o)||(visible&&!visible(o,p))||o.presentationRetired||o.house||o.serviceMarkerOnly||w.continentRuntime?.landmarks?.replaced.has(o.id))continue;
  if(o.kind==='npc'){register(g,o,o.steamhallArt==='cat'?6:10,'npc');continue;}
  if(g.orbit&&w.continentRuntime?.landmarks?.modeled?.has(o.id)&&
     (o.propType==='weaponRack'||o.propType==='banner'))continue;
  const type=o.steamhallArt||o.propType||o.kind;
  const height=wagonHeight(type),shape=orchardFixtures[o.orchardArt]||fixtures[type];
  if(height)register(g,o,[height*.34,height*.44],'prop',wagonBearing);
  else if(shape)register(g,o,shape,'prop');
 }
}
const settleSeconds=1.5;
const trailYaw=(view,p)=>view?.yaw??Math.atan2(p.dirX||0,-(p.dirY??1));

// Sample actual travel once per simulation step, after player movement.
// Looking around can change facing without moving the owner's feet.
export function updateCompanionTrail(w,p,dt,engaged){
 const g=grids.get(w);
 if(!g?.orbit||g.owner!==p)return;
 if(engaged||g.view?.lock||!p.summons?.length){g.trail=null;return;}
 const trail=g.trail;
 if(!trail||Math.hypot(p.x-trail.x,p.y-trail.y)>.1){
  g.trail={x:p.x,y:p.y,idle:0};
  return;
 }
 if(!trail.held){
  trail.idle+=dt;
  if(trail.idle>=settleSeconds)trail.held={yaw:trailYaw(g.view,p),zoom:g.view?.zoom};
 }
}

export function companionSlot(w,p,s,engaged=false){
 const g=grids.get(w);
 if(!g?.orbit||g.owner!==p)return null;
 const i=s.companionIndex||0,row=Math.floor(i/2),side=i%2?1:-1;
 // Keep the same two files while idle. Only their bearing and distance
 // are held, so followers can still catch up and navigate around obstacles.
 if(!engaged&&!g.view?.lock){
  const view=g.trail?.held||g.view,yaw=trailYaw(view,p);
  const dx=Math.sin(yaw),dy=-Math.cos(yaw);
  const back=(view?.zoom||180)+12+row*78;
  const across=18+side*(55+rad(s));
  return {x:p.x-dx*back-dy*across,y:p.y-dy*back+dx*across,trail:{dx,dy,back,across}};
 }
 const lateral=side*(58+Math.min(30,rad(s))+(row%2)*16),ahead=8-row*35;
 const len=Math.hypot(p.dirX,p.dirY)||1;
 return {x:p.x+(p.dirX*ahead-p.dirY*lateral)/len,y:p.y+(p.dirY*ahead+p.dirX*lateral)/len};
}
function distance(item,x,y){
 const dx=x-item.a.x,dy=y-item.a.y;
 if(item.r)return Math.hypot(dx,dy)-item.r;
 const u=Math.abs(dx*item.c+dy*item.s)-item.rx,v=Math.abs(dy*item.c-dx*item.s)-item.ry;
 if(u<0&&v<0)return Math.max(u,v);
 return Math.hypot(Math.max(0,u),Math.max(0,v));
}
function obstacle(g,actor,x,y,r,strict=false){
 const k=key(x,y);
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
  const cell=g.cells.get(k+i+j*65536);if(!cell)continue;
  for(const b of cell){
   if(actor===b.a||!live(b.a)||Math.abs(x-b.a.x)>r+70||Math.abs(y-b.a.y)>r+70)continue;
   const d=distance(b,x,y);
   // Allow escape from a pre-existing overlap, never a deeper penetration.
   if(d<r&&(strict||d<=distance(b,actor.x,actor.y)+.00001))return b;
  }
 }
 return null;
}
// Test solid cover for projectile sweeps without making other actors or
// interaction points into navigation walls.
const lowCover=new Set(['bench','smallBoulder','crate','campfire','personalChest','bankChest','dungeonChest','worldCache']);
export function fixtureAt(w,x,y,airborne=false){
 const g=grids.get(w);if(!g)return false;
 const k=key(x,y);
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
  const cell=g.cells.get(k+i+j*65536);
  if(cell)for(const b of cell)if(b.kind==='prop'&&live(b.a)&&(!airborne||!lowCover.has(b.a.propType||b.a.kind))&&distance(b,x,y)<0)return true;
 }
 return false;
}
export function hitsCover(w,x,y,u,v){
 if(!grids.has(w))return false;
 const n=Math.max(1,Math.ceil(Math.hypot(u-x,v-y)/5));
 for(let i=1;i<=n;i++)if(fixtureAt(w,x+(u-x)*i/n,y+(v-y)*i/n))return true;
 return false;
}
export function notePosition(w,a){
 const g=grids.get(w),item=g?.actors.get(a);
 if(!item||key(a.x,a.y)===item.k)return;
 const old=g.cells.get(item.k);old.splice(old.indexOf(item),1);insert(g,item);
}
export function clearStep(w,a,x,y,passable){
 const g=grids.get(w),body=g?.actors.get(a);if(!body)return true;
 const b=obstacle(g,a,x,y,body.r);
 if(!b)return true;
 if(body.kind!=='player'||b.kind!=='summon')return false;
 // Friendly followers yield along the tangent, then forward in a corridor.
 const s=b.a,dx=s.x-x,dy=s.y-y,d=Math.hypot(dx,dy)||1;
 const shift=Math.min(9,body.r+b.r-d+.75);
 for(const k of [1,-1,0]){
  const u=s.x+(dx-dy*k)*shift/d,v=s.y+(dy+dx*k)*shift/d;
  if(passable(w,u,v,b.r)&&!obstacle(g,s,u,v,b.r,true)){
   s.x=u;s.y=v;notePosition(w,s);
   return !obstacle(g,a,x,y,body.r);
  }
 }
 return false;
}

// New summons, respawns and scripted relocation can start on a shared point.
// Resolve locally, giving the owner priority. Never search through a wall.
export function settleContacts(w,passable,line){
 const g=grids.get(w);if(!g)return;
 for(const s of g.owner.summons||[])if(live(s)&&!g.actors.has(s))register(g,s,rad(s),'summon');
 for(const [a,b] of g.actors){
  notePosition(w,a);
  if(!live(a)||b.kind==='npc'||b.kind==='player'||a.trainingDummy)continue;
  const hit=obstacle(g,a,a.x,a.y,b.r,true);if(!hit)continue;
  const heading=Math.atan2(a.y-hit.a.y,a.x-hit.a.x);
  const offset=Math.min(48,b.r-distance(hit,a.x,a.y)+.5);
  for(let j=0;j<18;j++){
   const angle=heading+(j%2?-1:1)*Math.ceil((j%9)/2)*.68;
   const r=offset+(j>=9?12:0),x=a.x+r*Math.cos(angle),y=a.y+r*Math.sin(angle);
   if(obstacle(g,a,x,y,b.r,true)||!passable(w,x,y,b.r)||!line(w,a.x,a.y,x,y))continue;
   a.x=x;a.y=y;notePosition(w,a);break;
  }
 }
}
