import {TILE} from './data.js';

export const HOUSE_DOOR_WIDTH=44;
// A two-cell opening on the south wall is Orrakai's existing room convention.
export function houseCell(b,x,y){
 const dx=x-b.x,dy=y-b.y;
 if(dx<0||dy<0||dx>=b.w||dy>=b.h)return null;
 if(b.facing==='west'){
  if(dx===0&&(dy===b.door||dy===b.door+1))return 'threshold';
  return dx===0||dx===b.w-1||dy===0||dy===b.h-1?'wall':'room';
 }
 if(dx===0||dx===b.w-1||dy===0)return 'wall';
 if(dy===b.h-1)return dx===b.door||dx===b.door+1?'threshold':'wall';
 return 'room';
}

export function insideHouse(b,actor){
 return !!actor&&houseCell(b,Math.floor(actor.x/TILE),Math.floor(actor.y/TILE))==='room';
}

const residentialScenes=new Map([
 ['continent-blackfen-landing-ferryman-house','Ferryman’s House'],
 ['continent-provincial-milehouse-milehouse','Provincial Milehouse'],
 ['continent-amberfields-grange','Amberfields Grange'],
 ['continent-zarynth-trade-ward-wayfarer-rooms','Wayfarer Rooms']
]);
const atlasHomes=new Map([
 ['land-cinder-terraces-24','Cinder Terrace Farmhouse'],
 ['land-saltwell-mill-1','Saltwell Mill Workers’ Cottage'],
 ['echoryn-scene-saltwellCamp-fishery-0','Saltwell Fishing Cottage']
]);
const bellwadeRooms=new Set(['dyers-cottage','ferrier-home','reed-house','weavers-home','ward','apothecary']);

export function identifySurfaceHouses(objects,structures){
 const layouts=new Map(structures.map(s=>[s.id,s]));
 for(const o of objects){
  const b=o.bellwadeBuilding;
  if(b&&bellwadeRooms.has(b.id))assignHouse(o,b.body,b.name,b.open?.[0]);
  else if(residentialScenes.has(o.id)){
   const layout=layouts.get(o.id);
   assignHouse(o,layout,residentialScenes.get(o.id),Math.floor(layout.w/2)-1);
  }else if(atlasHomes.has(o.id))assignAtlasHouse(o,atlasHomes.get(o.id));
 }
 return objects.filter(o=>o.house);
}

export function assignAtlasHouse(o,name){
 const w=Math.max(4,Math.round((o.artWidth||o.buildingHeight||140)/TILE));
 const h=w>=6?5:4;
 const x=Math.round(o.x/TILE-w/2), y=Math.floor(o.y/TILE)-h+1;
 return assignHouse(o,{x,y,w,h},name);
}

export function assignHouse(o,b,name,door=Math.floor((b.w-1)/2)){
 const dx=Math.max(door+.4,Math.min(door+1.6,b.w/2));
 const layout=/Ward|Apothecary/.test(name)?'clinic':/Dyer|Weaver|Grange/.test(name)?'workroom':'home';
 o.house={x:b.x,y:b.y,w:b.w,h:b.h,door,name,layout,doorX:(b.x+dx)*TILE,doorId:o.id+'-front-door'};
 // A clinic's two-tile opening must admit a 24px actor approaching on
 // either lane. Keep its jambs and the door's closed state authoritative.
 if(layout==='clinic'&&o.bellwadeBuilding?.open)o.house.doorWidth=60;
 o.fadeBehind=false;
 return o.house;
}

export function installHouse(world,o){
 const b=o.house;
 const front=(b.y+b.h)*TILE;
 for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++){
  const tile=world.tiles[y]?.[x],cell=houseCell(b,x,y);
  if(!tile)continue;
  const furniture=b.layout!=='clinic'&&b.w>=5&&b.h>=5&&y===b.y+1&&(x===b.x+1||x===b.x+b.w-2);
  const wall=cell==='wall',solid=wall||furniture;
  world.tiles[y][x]={...tile,biome:wall?'wall':'ruin',passable:!solid,
   authoredBlocker:solid,structureId:o.id,houseId:o.id,
   interiorId:cell==='room'?o.id:undefined,houseDoorId:cell==='threshold'?b.doorId:undefined,
   ...(tile.bellwadeAuthored?{bellwadeGround:wall?'foundation':'ward'}:{})};
 }
 if(!world.objects.some(o=>o.id===b.doorId))world.objects.push({
  id:b.doorId,kind:'houseDoor',name:b.name,x:b.doorX,y:front+6,r:5,
  front,sourceRegionId:o.sourceRegionId,hideLabel:true,
  ...(b.doorWidth?{doorWidth:b.doorWidth}:{}),
  opened:!!o.bellwadeBuilding?.open
 });
}

export function houseDoor(world,id){
 if(!id)return null;
 if(world.networkGuest)return world.objects?.find(o=>o.id===id);
 return world.continentRuntime?.findObject(id)||world.objects?.find(o=>o.id===id);
}

export function closedHouseDoorAt(world,tile,x,y){
 const id=tile?.houseDoorId;
 if(!id)return false;
 const front=(Math.floor(y/TILE)+1)*TILE;
 if(y<front-18||y>=front-8)return false;
 const door=houseDoor(world,id);
 return !door?.opened||Math.abs(x-door.x)>=(door.doorWidth||HOUSE_DOOR_WIDTH)/2;
}
