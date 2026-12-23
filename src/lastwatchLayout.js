import {TILE} from './data.js';

export const LASTWATCH_ID = 'fortLastwatch';
export const LASTWATCH_CRYPTS_ID = 'thornrootHollow';
export const LASTWATCH_ENTRANCE_ID = 'thornrootDungeonEntrance';
export const LASTWATCH_CRYPTS_NAME = 'Lastwatch Crypts';
export const LASTWATCH_STAIR = [87,164.25];
export const lastwatchPoint = (x,y) => ({x:(x+.5)*TILE,y:(y+.5)*TILE});
export const LASTWATCH_RETURN = lastwatchPoint(85,166);
export const LASTWATCH_ANCHORS = {
 briefing:lastwatchPoint(83,164), staging:lastwatchPoint(88,156),
 aid:lastwatchPoint(89,157), lookout:lastwatchPoint(76,142),
 parade:lastwatchPoint(79,161), southWinch:lastwatchPoint(83,173)
};
export const LASTWATCH_GATES = {
 north:{x:71,y:145,w:5,h:3},
 south:{x:77,y:175,w:4,h:3}
};
export const insideLastwatch = (x,y) => x>=67*TILE&&x<94*TILE&&y>=139*TILE&&y<179*TILE;
export const lastwatchConstruction = (x,y) => insideLastwatch(x,y) ||
 (x>=0&&x<39*TILE&&y>=145*TILE&&y<148*TILE) ||
 (x>=94*TILE&&x<99*TILE&&y>=145*TILE&&y<148*TILE) ||
 (x>=62*TILE&&x<67*TILE&&y>=175*TILE&&y<178*TILE);

const props = (world,id,art,x,y,extra={}) => world.objects.push({
 id:'lastwatch-'+id,kind:'worldDressing',lastwatchArt:art,...lastwatchPoint(x,y),
 decorative:true,interactable:false,hideLabel:true,...extra
});

export function composeLastwatch(world){
 const tile=(x,y,finish,open)=>{
  const cell=world.tiles[y]?.[x];
  if(!cell)return;
  Object.assign(cell,{biome:open?'ruin':'wall',passable:open,lastwatchSurface:finish,
   authoredBlocker:true,echorynClearing:open,bridge:false,forestWall:null,roadId:null});
 };
 const area=(x0,y0,x1,y1,finish,open=true)=>{
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)tile(x,y,finish,open);
 };
 const entrance=world.objects.find(o=>o.id===LASTWATCH_ENTRANCE_ID);
 world.objects=world.objects.filter(o=>!o.id?.startsWith('thornroot-')&&!o.id?.startsWith('lastwatch-')&&
  (!insideLastwatch(o.x,o.y)||!o.decorative||o.kind==='poiMarker'));
 if(entrance)Object.assign(entrance,lastwatchPoint(...LASTWATCH_STAIR),{
  name:LASTWATCH_CRYPTS_NAME,dungeonName:LASTWATCH_CRYPTS_NAME,
  surfaceReturn:{...LASTWATCH_RETURN},lastwatchArt:'burial',aimOffsetY:-43,r:40,depthY:166*TILE,
  hideLabel:false,forceLabel:true,echorynEntrance:null
 });

 // The old scatter point sits on the far side of a sealed retaining wall.
 // Keep the herb's persistent ID and move it onto the accessible south verge.
 const herb=world.objects.find(o=>o.id==='thornwoodHerb-3');
 if(herb)Object.assign(herb,lastwatchPoint(86,180));

 // Tie the upper shelf to the western boundary. The gorge already closes
 // columns 39–67 and the eastern escarpment closes the far end of the pass.
 area(0,145,38,147,'retaining',false);
 area(68,145,70,147,'curtain',false);
 area(76,145,81,147,'curtain',false);
 area(82,145,87,147,'breach',false);
 area(95,145,97,147,'breach',false);

 // Keep the old road's diagonal approach and its connection across the yard.
 area(69,142,76,144,'approach');
 area(71,148,77,153,'approach');
 area(73,151,90,172,'yard');
 area(70,155,74,173,'lane');
 area(75,153,83,172,'parade');
 area(76,170,81,174,'approach');
 area(77,178,80,179,'approach');
 area(71,149,71,154,'curtain',false);
 area(69,154,69,174,'curtain',false);
 area(91,148,91,174,'curtain',false);
 area(90,148,90,152,'curtain',false);
 area(62,175,76,177,'retaining',false);
 area(81,175,92,177,'curtain',false);
 for(const [gate,{x,y,w,h}] of Object.entries(LASTWATCH_GATES)){
  area(x,y,x+w-1,y+h-1,'threshold');
  setLastwatchGateOpen(world,gate,false);
  props(world,gate+'-gatehouse','gate',x+(w-1)/2,y+h-1,{gate,span:w*TILE,drawRadius:430});
 }
 // Every solid facade below has a matching stone footprint. The floors west
 // and east of the barracks stay linked at the north and south ends.
 area(72,157,74,165,'foundation',false);
 props(world,'barracks','barracks',73,165,{drawRadius:380,artWidth:3*TILE,artHeight:9*TILE});
 area(88,169,90,171,'foundation',false);
 props(world,'stores','stores',89,171,{artWidth:3*TILE,artHeight:3*TILE});
 area(84,172,85,173,'foundation',false);
 props(world,'cistern','cistern',84.5,173,{});
 // The crypt landmark owns the side walls and the sealed rear volume.
 // A second solid footprint here puts a wall across the walkable stair.
 area(86,164,88,167,'landing');
 props(world,'watch-tower','tower',89,151,{});
 area(88,150,89,151,'foundation',false);
 area(89,152,89,153,'foundation',false);
 props(world,'collapsed-wall-stair','rampart',89,153);
 props(world,'guild-shelter','shelter',88,154,{lastwatchGuildDressing:true});
 for(const [id,type,x,y] of [
  ['bedroll-west','bedroll',85.6,154.7],['bedroll-east','bedroll',86.6,154.7],
  ['guild-stores','crate',89.6,155.5],['guild-lantern','lantern',87,156.4],
  ['winch','winch',82,173.5],['regiment','banner',80,155],
  ['plaque','plinth',84.8,167.8],['cistern-bucket','barrels',86,173],
  ['barracks-lamp','lantern',74.8,164.4],['upper-bell','banner',76,146.6]
 ]){
  if(['winch','banner','plinth'].includes(type))props(world,id,type,x,y);
  else props(world,id,null,x,y,{propType:type,scale:.92,lastwatchGuildDressing:id.startsWith('guild-')||id.startsWith('bedroll-')});
 }
 props(world,'north-winch-drum','winch',76.8,142.1);
 props(world,'breached-barricade','barricade',88.45,159);
 props(world,'fallen-watch','fallen-kit',75.65,168.6);
 props(world,'rampart-fragments','fallen-kit',89.55,153.1);
 world.objects.push({id:'lastwatch-road-marker',kind:'signpost',name:'Fort Lastwatch',
  ...lastwatchPoint(75,140),lastwatchArt:'sign',hideLabel:false,forceLabel:true,r:16,
  talk:'Fort Lastwatch. South Fen Road through the parade yard. Garrison burials below the east stair.'});
 world.objects.push({id:'lastwatch-discovery',kind:'poiMarker',name:'Fort Lastwatch',poiId:LASTWATCH_ID,
  ...LASTWATCH_ANCHORS.parade,r:235,decorative:true,interactable:false,hideLabel:true});
 // The logging halt and the seer have their own identities and content. Move
 // their footprints out of the military compound rather than renaming them.
 for(const o of world.authoredLocations||[])if(o.id==='thornwood-cut')Object.assign(o,lastwatchPoint(85,183));
 for(const o of world.objects){
  if(o.id==='thornwoodCampfire')Object.assign(o,lastwatchPoint(89,155.8),{name:'Lastwatch Staging Hearth'});
  if(o.id==='thornboundSeer')Object.assign(o,lastwatchPoint(69,141));
  if(!insideLastwatch(o.x,o.y)||!['herb','gravecap','emberleaf','reed'].includes(o.kind))continue;
  o.lastwatchRemapped=true;
  const tx=Math.floor(o.x/TILE),ty=Math.floor(o.y/TILE);
  Object.assign(o,lastwatchPoint(83+(tx+ty)%6,181+ty%4));
 }
 for(const e of world.enemies)if(lastwatchConstruction(e.x,e.y)){
  e.lastwatchRemapped=true;
  const tx=Math.floor(e.x/TILE),ty=Math.floor(e.y/TILE);
  Object.assign(e,lastwatchPoint(83+(tx+ty)%7,184+ty%5));
  e.homeX=e.x;e.homeY=e.y;
 }
 return world;
}

// The authored grilles start closed. Move either threshold independently.
export function setLastwatchGateOpen(world,gate,open){
 const rect=LASTWATCH_GATES[gate];
 if(!rect||world.mode!=='overworld'||world.tiles[rect.y]?.[rect.x]?.lastwatchSurface!=='threshold')return false;
 for(let y=rect.y;y<rect.y+rect.h;y++)for(let x=rect.x;x<rect.x+rect.w;x++){
  world.tiles[y][x]={...world.tiles[y][x],passable:!!open,lastwatchGateClosed:!open};
 }
 return true;
}
