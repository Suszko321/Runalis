import {TILE} from './data.js';
import {isActorPositionPassable,findNearestActorPassablePoint} from './world.js';
import {LASTWATCH_CRYPTS_ID,LASTWATCH_CRYPTS_NAME,LASTWATCH_ENTRANCE_ID,lastwatchPoint} from './lastwatchLayout.js';

export const isLastwatchCrypts=world=>world?.mode==='dungeon'&&
 (world.dungeonId===LASTWATCH_CRYPTS_ID||world.dungeonState?.dungeonId===LASTWATCH_CRYPTS_ID||
  world.entranceId===LASTWATCH_ENTRANCE_ID);

const open=cell=>cell&&cell.passable!==false&&!['wall','water','cliff'].includes(cell.biome);
const inRoom=(room,o)=>o.x>=room.x*TILE&&o.y>=room.y*TILE&&
 o.x<(room.x+room.w)*TILE&&o.y<(room.y+room.h)*TILE;
const furniture=(world,id,art,x,y,extra={})=>world.objects.push({
 id:'lastwatch-crypt-'+id,kind:'worldDressing',lastwatchArt:art,...lastwatchPoint(x,y),
 decorative:true,interactable:false,hideLabel:true,...extra
});
const rename={
 'Root-Cradled Campfire':'Vestibule Hearth','Root-Knotted Key':'Garrison Iron Key',
 'Root-Knotted Door':'Iron Burial Door','Thorn-Cradled Cache':'Garrison Stores',
 'Thorn Heart Cache':'Old Burial Cache','Root-Glyph Sequence':'Regiment Seal Sequence',
 'Thorn Snare Circle':'Collapsed Burial Slab','Root-Wake Ambush':'Disturbed Burial Niche',
 'Rootbound Memory Stone':'Regiment Memorial','Root Descent Marker':'Burial Stair Marker',
 'Root Rune':'Inscribed Plaque','Rootbound Heart Sigil':'Command Seal'
};
const gardenResources=new Set(['herb','reed','thornsilkVine','rareTree','gravecap','moonpetal']);
const burialNames={
 'Thornroot Matron':'Burial Matron',
 'Thorn-Mad Hermit':'Vault Hermit',
 'Briar-Touched Knight':'Broken Garrison Knight',
};

// Maintain the old seeded floor plan, contract roster and object IDs. The
// brighter floor band traces a walkable route through that plan, including
// later visits generated from the same seed.
function markCryptRoute(world,start,end){
 if(!start||!end)return [];
 const width=world.width;
 const index=({x,y})=>Math.floor(y/TILE)*width+Math.floor(x/TILE);
 const origin=index(start),destination=index(end),queue=[origin],seen=new Map([[origin,-1]]);
 for(let i=0;i<queue.length&&!seen.has(destination);i++){
  const k=queue[i],x=k%width,y=Math.floor(k/width);
  for(const [dx,dy] of [[1,0],[0,1],[0,-1],[-1,0]]){
   const xx=x+dx,yy=y+dy,n=yy*width+xx;
   if(xx<1||xx>=width-1||seen.has(n)||!open(world.tiles[yy]?.[xx]))continue;
   seen.set(n,k);queue.push(n);
  }
 }
 if(!seen.has(destination))return [];
 const path=[];
 for(let k=destination;k!==-1;k=seen.get(k)){
  const x=k%width,y=Math.floor(k/width);path.push({x,y});
  world.tiles[y][x].lastwatchCrypt='aisle';
  for(const [dx,dy] of [[1,0],[0,1]]){
   const neighbor=world.tiles[y+dy]?.[x+dx];
   if(open(neighbor))neighbor.lastwatchCrypt='aisle';
  }
 }
 return path.reverse();
}

export function installLastwatchCrypts(world){
 if(!isLastwatchCrypts(world))return world;
 for(const e of world.enemies||[]){
  const label=burialNames[e.bossName]||burialNames[e.name];
  if(label)e.lastwatchDisplayName=label;
 }
 if(world.lastwatchCrypts)return world;
 const rooms=world.rooms||[];
 if(!rooms.length||!world.tiles?.length)return world;
 world.dungeonId=LASTWATCH_CRYPTS_ID;
 world.entranceId=LASTWATCH_ENTRANCE_ID;
 world.name=LASTWATCH_CRYPTS_NAME;
 world.theme='grave';
 if(world.dungeonState)world.dungeonState.name=LASTWATCH_CRYPTS_NAME;
 world.objects=world.objects.filter(o=>!o.id?.startsWith('lastwatch-crypt-')&&
  !/^room-(dress|edge|rear|ground)-/.test(o.id||''));
 for(const row of world.tiles)for(const tile of row){
  if(open(tile))Object.assign(tile,{biome:'ruin',passable:true,lastwatchCrypt:'paving'});
  else Object.assign(tile,{biome:'wall',passable:false,lastwatchCrypt:'masonry'});
 }

 const first=rooms[0],final=world.floor>=world.totalFloors;
 // The previous final encounter retains its original chamber. An existing
 // broad side room, separate from that arena, becomes the commanders' vault.
 const vault=final&&rooms.slice(1,-1).filter(r=>r.w>=19&&r.h>=17&&
  !world.enemies.some(e=>(e.isDungeonMainBoss||e.miniBoss)&&inRoom(r,e)))
  .sort((a,b)=>b.cx-a.cx)[0];
 const bossRoom=rooms.at(-1);
 const junction=world.floor===2?bossRoom:null;
 const vestibule=world.spawn||{x:first.cx*TILE,y:first.cy*TILE};
 if(vault){
  for(const o of [...world.enemies,...world.objects,...world.drops])if(inRoom(vault,o)){
   if(o.isDungeonMainBoss||o.kind==='dungeonStairs'||o.returnPortal)continue;
   // Translate the side-room contents into the existing legacy encounter wing.
   const x=Math.min(bossRoom.x+bossRoom.w-3,bossRoom.x+2+(o.x/TILE-vault.x)*.65);
   const y=Math.min(bossRoom.y+bossRoom.h-3,bossRoom.y+2+(o.y/TILE-vault.y)*.65);
   Object.assign(o,lastwatchPoint(x,y),{lastwatchRelocated:true});
   if(o.hp!=null){o.homeX=o.x;o.homeY=o.y;delete o.patrolPath;delete o.corridorPatrol;}
  }
 }
 if(junction){
  const burialWings=rooms.slice(1,-1).filter(r=>r.role!=='miniBoss')
   .sort((a,b)=>Math.hypot(a.cx-junction.cx,a.cy-junction.cy)-Math.hypot(b.cx-junction.cx,b.cy-junction.cy))
   .slice(0,3);
  for(const [i,enemy] of world.enemies.filter(e=>inRoom(junction,e)&&!e.isDungeonMainBoss&&!e.miniBoss).entries()){
   const wing=burialWings[i%burialWings.length];
   if(!wing)break;
   Object.assign(enemy,lastwatchPoint(wing.cx+(i%5)-2,wing.cy+Math.floor(i/5)-1));
   enemy.homeX=enemy.x;enemy.homeY=enemy.y;
   delete enemy.patrolPath;delete enemy.corridorPatrol;
  }
 }
 for(const o of world.objects){
  if(o.kind==='dungeonExit'&&!o.returnPortal){
   Object.assign(o,{name:'Stairs to Fort Lastwatch',unsealedExit:true,locked:false,lastwatchArt:'return'});
  }
  if(o.kind==='dungeonStairs'){
   o.name=o.direction==='up'?'Stairs to the Upper Galleries':world.floor===1?'Stairs to the Ossuary':'Stairs to the Officers’ Level';
   o.lastwatchArt='return';
   o.locked=false;
  }
  if(rename[o.name])o.name=rename[o.name];
  if(o.kind==='dungeonPuzzle'&&typeof o.hint==='string'&&/root/i.test(o.hint))o.hint='Read the regiment seals in order.';
  if(o.kind==='dungeonEvent'&&/root|thorn|briar/i.test(o.message||''))o.message='A seal breaks. Something moves in the burial gallery.';
  if(gardenResources.has(o.kind)){o.lastwatchArt='supply';o.name='Stored '+({rareTree:'Timber',thornsilkVine:'Cordage'}[o.kind]||'Provisions');}
 }
 const target=vault?lastwatchPoint(vault.cx,vault.cy):
  world.objects.find(o=>o.kind==='dungeonStairs'&&o.direction==='down');
 const path=markCryptRoute(world,vestibule,target);
 for(const [i,p] of path.entries())if(i>5&&i<path.length-4&&i%12===0){
  const side=[[-1,0],[0,-1],[1,0],[0,1]].find(([dx,dy])=>!open(world.tiles[p.y+dy]?.[p.x+dx]));
  if(side)furniture(world,'aisle-lamp-'+i,'cryptLantern',p.x+side[0]*.42,p.y+side[1]*.42);
 }

 const occupied=(x,y)=>world.objects.some(o=>!o.decorative&&Math.hypot(o.x-x*TILE,o.y-y*TILE)<TILE);
 world.authoredLocations=rooms.map((r,i)=>{
  r.historicalPurpose=i===0?'Garrison Vestibule':r===vault?'Commanders’ Vault':r===junction?'Ossuary Junction':
   r===bossRoom&&final?'Far Burial Wing':'Soldiers’ Burial Gallery';
  for(let x=r.x+2;x<r.x+r.w-2;x+=3){
   if(occupied(x,r.y+1)||open(world.tiles[r.y-1]?.[x]))continue;
   furniture(world,'niche-'+i+'-'+x,'niche',x,r.y+.55,{broken:(x+i)%7===0});
  }
  return {id:'room-'+i,name:r.historicalPurpose,x:r.cx*TILE,y:r.cy*TILE};
 });
 for(const dx of [-3,3]){
  furniture(world,'vestibule-lamp-'+dx,'cryptLantern',first.cx+dx,first.cy-3);
  furniture(world,'vestibule-plaque-'+dx,'banner',first.cx+dx,first.cy-4.5);
 }
 furniture(world,'ledger','plinth',first.cx+4,first.cy-2);
 if(junction){
  const center=lastwatchPoint(junction.cx,junction.cy-3);
  furniture(world,'ossuary-junction','ossuary',junction.cx,junction.cy-3,{name:'The Ossuary Lantern'});
  const tile=world.tiles[Math.floor(center.y/TILE)]?.[Math.floor(center.x/TILE)];
  if(tile)tile.lastwatchCrypt='seal';
 }
 if(vault){
  const center=lastwatchPoint(vault.cx,vault.y+4);
  furniture(world,'commander-tomb','tomb',vault.cx,vault.y+4,{name:'Commanders’ Vault'});
  for(let y=vault.y+3;y<=vault.y+4;y++)for(let x=Math.floor(vault.cx)-1;x<=Math.floor(vault.cx)+1;x++){
   Object.assign(world.tiles[y][x],{biome:'wall',passable:false,lastwatchCrypt:'tombBase'});
  }
  for(const side of [-1,1]){
   const x=Math.floor(vault.cx)+side*5,y=vault.y+7;
   Object.assign(world.tiles[y][x],{biome:'wall',passable:false,lastwatchCrypt:'pier'});
   furniture(world,'pier-'+side,'pillar',x,y);
   furniture(world,'vault-banner-'+side,'banner',vault.cx+side*3,vault.y+1);
   furniture(world,'vault-lamp-'+side,'cryptLantern',vault.cx+side*5,vault.cy+4);
   furniture(world,'sarcophagus-'+side,'tomb',vault.cx+side*(vault.w/2-2),vault.y+3,{small:true,broken:true});
  }
  world.lastwatchVault={roomId:vault.id,anchor:lastwatchPoint(vault.cx,vault.cy),tomb:center};
 }
 world.lastwatchCrypts=true;
 return world;
}

export function recoverLastwatchCryptPosition(world,actor){
 const radius=actor.radius||actor.r||12;
 if(isActorPositionPassable(world,actor.x,actor.y,radius))return;
 const landing=findNearestActorPassablePoint(world,actor.x,actor.y,radius,12);
 const safe=isActorPositionPassable(world,landing.x,landing.y,radius)?landing:world.spawn;
 if(safe)Object.assign(actor,safe,{currentPosition:{...safe},moveTarget:null});
}
