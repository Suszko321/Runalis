import {TILE} from './data.js';
import {ACT1_LANDMARKS,makeDecorObject,makeObject} from './overworldUtils.js';

export const VEYREIGN_ENTRANCE_ID='castleVeyrOverworldEntrance';
export const VEYREIGN_DESCENT=[0,-24];
export const VEYREIGN_HALL=[-6,-28,13,13];
export const VEYREIGN_STAIRS=[-3,-4,7,9];
export const VEYREIGN_MESA=[
  [-13,-41,28,4],[-21,-37,44,8],[-26,-29,54,10],
  [-24,-19,51,8],[-22,-11,46,7],[-18,-4,38,5]
];
export const VEYREIGN_CURTAINS=[
  [-17,-11,14,2],[4,-11,16,2],[-19,-19,2,8],[19,-21,2,10],
  [-18,-21,5,2],[15,-23,6,2],[-16,-33,10,2],[6,-33,11,2]
];
export const VEYREIGN_BUILDINGS=[
  {id:'north-tower',rect:[-4,-36,9,4],shaft:185,spire:175,type:'tower'},
  {id:'north-gallery',rect:[-4,-32,9,4],shaft:75,spire:61,type:'wing'},
  {id:'west-abbey',rect:[-14,-30,8,10],shaft:120,spire:104,type:'wing'},
  {id:'east-keep',rect:[7,-31,9,11],shaft:151,spire:90,type:'wing'},
  {id:'choir-belfry',rect:[-16,-29,3,5],shaft:150,spire:119,type:'tower'},
  {id:'blackglass-tower',rect:[15,-29,3,6],shaft:174,spire:137,type:'tower'},
  {id:'west-gatehouse',rect:[-6,-12,3,4],shaft:106,spire:94,type:'tower'},
  {id:'east-gatehouse',rect:[4,-12,3,4],shaft:113,spire:102,type:'tower'},
  {id:'lower-charnel',rect:[-12,-16,4,3],shaft:64,spire:46,type:'wing'},
  {id:'ward-chapel',rect:[12,-17,5,5],shaft:84,spire:80,type:'wing'}
];
export const VEYREIGN_HALL_WALLS=[
  [-6,-28,13,1],[-6,-27,1,11],[6,-27,1,11],[-6,-16,4,1],[3,-16,4,1]
];
export const VEYREIGN_GARDEN_STONES=[[-14,-17,2,1],[-14,-14,2,1],[9,-15,1,2],[11,-14,1,2]];
export const VEYREIGN_HALL_TOMBS=[[-4,-25,1,2],[4,-25,1,2],[-4,-20,1,2],[4,-20,1,2]];
export const VEYREIGN_BLOCKERS=[...VEYREIGN_CURTAINS,...VEYREIGN_BUILDINGS.map(piece=>piece.rect),
  ...VEYREIGN_HALL_WALLS,...VEYREIGN_GARDEN_STONES,...VEYREIGN_HALL_TOMBS];

const [anchorX,anchorY]=ACT1_LANDMARKS.castleVeyr;
export function veyreignPoint(x,y){
  return {x:(anchorX+x+.5)*TILE,y:(anchorY+y+.5)*TILE};
}
export function veyreignRect([x,y,w,h]){
  return {x:anchorX+x,y:anchorY+y,w,h};
}
export function inVeyreignRect(x,y,[left,top,w,h]){
  return x>=left&&x<left+w&&y>=top&&y<top+h;
}
export function veyreignLocal(x,y){
  return {x:x/TILE-anchorX,y:y/TILE-anchorY};
}
export function insideVeyreignSurface(x,y){
  const p=veyreignLocal(x,y);
  return veyreignSurfaceCell(Math.floor(p.x),Math.floor(p.y))!==null;
}

const mesa=(x,y)=>VEYREIGN_MESA.some(rect=>inVeyreignRect(x,y,rect));
export function veyreignSurfaceCell(x,y){
  if(inVeyreignRect(x,y,VEYREIGN_STAIRS))return 'stairs';
  if(y>=-4&&y<3&&(x===-4||x===4))return 'cliff';
  if(!mesa(x,y))return null;
  if(!mesa(x-2,y)||!mesa(x+2,y)||!mesa(x,y-2)||!mesa(x,y+2))return 'cliff';
  if(VEYREIGN_BLOCKERS.some(rect=>inVeyreignRect(x,y,rect)))return 'wall';
  return 'terrace';
}

export function restoreVeyreignGuardPosition(guard){
  const {x,y}=veyreignLocal(guard.x,guard.y),radius=(guard.radius||guard.r||12)/TILE;
  const offPost=Math.hypot(guard.x-guard.homeX,guard.y-guard.homeY)>guard.leashRadius;
  if(offPost||[[0,0],[-radius,0],[radius,0],[0,-radius],[0,radius]].some(([dx,dy])=>{
    const cell=veyreignSurfaceCell(Math.floor(x+dx),Math.floor(y+dy));
    return cell==='wall'||cell==='cliff';
  }))Object.assign(guard,{x:guard.homeX,y:guard.homeY});
}

export function composeVeyreignSurface(world){
  for(let y=-41;y<5;y++)for(let x=-26;x<28;x++){
    const type=veyreignSurfaceCell(x,y);
    if(!type)continue;
    const t=world.tiles[anchorY+y][anchorX+x];
    const solid=type==='wall'||type==='cliff';
    Object.assign(t,{veyreignSurface:type,authoredBlocker:solid,echorynClearing:true,
      biome:solid?type:'path',passable:!solid,elevation:type==='stairs'?1:2,bridge:false});
    delete t.forestWall;
  }
  const decorations=world.objects.filter(o=>o.decorative&&
    (o.id?.startsWith('auth-veyr-barracks-')||
      insideVeyreignSurface(o.x,o.y)&&!o.npcId&&!o.poiId&&!o.questId&&!o.majorPoiId));
  const retired=new Set(decorations);
  world.objects=world.objects.filter(o=>!retired.has(o));
  const apronSlots=[[-10,7],[-13,8],[-15,5],[-12,11],[12,6],[15,7],[11,10],[16,10]];
  for(const o of world.objects){
    if(!insideVeyreignSurface(o.x,o.y)||o.majorPoiId||o.decorative)continue;
    const {x,y}=veyreignLocal(o.x,o.y);
    if(inVeyreignRect(x,y,VEYREIGN_HALL)||veyreignSurfaceCell(Math.floor(x),Math.floor(y))!=='terrace'){
      // Keep persistent resources and service identities on the nearby estate apron.
      apronSlots.sort(([ax,ay],[bx,by])=>Math.hypot(ax-x,ay-y)-Math.hypot(bx-x,by-y));
      const [ax,ay]=apronSlots.shift()||[x<.5?-13:14,9];
      Object.assign(o,veyreignPoint(ax,ay));
    }
  }
  const castellan=world.objects.find(o=>o.id==='lordVeyrShade');
  if(castellan)Object.assign(castellan,veyreignPoint(-7,6));
  const stone=world.objects.find(o=>o.id==='nav-hearthmereFrontier-castleVeyr');
  if(stone)Object.assign(stone,veyreignPoint(4,24));
  world.objects.push(
    makeObject('signpost','veyreign-black-ascent-sign','Castle Veyreign',anchorX-4,anchorY+8,{
      talk:'Black Stair to the Oathbound Court. Past the gate, follow the red lamps to the castle doors. If the bells sound, leave the road clear for the dead.'
    }),
    makeDecorObject('poiMarker','veyreign-black-ascent','Castle Veyreign',anchorX,anchorY+4,{
      poiId:'gothicCastle',r:72,interactable:false,hideLabel:true
    })
  );
  for(const [id,type,x,y,scale] of [
    ['approach-yew-w','forestKit',-8,10,1],['approach-yew-e','forestKit',9,8,1],
    ['black-stair-wreck','burnedWagon',-6,12,1],
    ['castellan-effigy','memorialStone',-10,4,1.4],
    ['castellan-urn','sarcophagus',-11.5,6.5,1],
    ['outer-west-bell','warningBell',-11,-5,1.5],['outer-east-bell','warningBell',12,-5,1.5],
    ['grave-north','graveMarker',-15,-16,1.45],['grave-south','graveMarker',-15,-13,1.25],
    ['grave-west','graveMarker',-17,-12,1.15],['mourning-effigy','memorialStone',15,-20,1.65]
  ]){
    world.objects.push(makeDecorObject('worldDressing','veyreign-surface-'+id,id,anchorX+x,anchorY+y,{
      propType:type,scale,interactable:false,hideLabel:true,drawRadius:230,
      ...(type==='forestKit'&&{kitIndex:7,artWidth:165,artHeight:207})
    }));
  }
}
