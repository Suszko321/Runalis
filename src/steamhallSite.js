import {TILE} from './data.js';
import {assignHouse} from './houseLayout.js';
import {STEAMHALL,STEAMHALL_BOUNDS as B,STEAMHALL_HALL as H,STEAMHALL_GATE as G,
 STEAMHALL_DOCK,STEAMHALL_LANDING,STEAMHALL_PROSPECTS} from './steamhallData.js';

export const steamPoint=(x,y)=>({x:(x+.5)*TILE,y:(y+.5)*TILE});
export const inSteamhall=(x,y)=>x>=B.left*TILE&&x<(B.right+1)*TILE&&y>=B.top*TILE&&y<(B.bottom+1)*TILE;

export const insideSteamhallHall=actor=>!!actor&&actor.x>=(H.x+1)*TILE&&actor.x<(H.x+H.w-1)*TILE&&
 actor.y>=(H.y+1)*TILE&&actor.y<(H.y+H.h-1)*TILE;

export const inSteamhallLanding=(x,y)=>x>=307*TILE&&x<320*TILE&&y>=10*TILE&&y<21*TILE;

export function composeSteamhall(world){
 const tile=(x,y,finish,passable,biome=passable?'ruin':'wall')=>{
  const t=world.tiles[y]?.[x];if(!t)return;
  Object.assign(t,{biome,passable,steamhallSurface:finish,authoredBlocker:true,echorynClearing:passable,bridge:false,roadId:null,forestWall:null});
 };
 const fill=(x,y,w,h,finish,passable=true,biome)=>{for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)tile(xx,yy,finish,passable,biome);};
 const props=(id,kind,name,x,y,extra={})=>world.objects.push({id:'steamhall-'+id,kind,name,...steamPoint(x,y),r:13,
  steamhallInterior:x>=H.x+1&&x<H.x+H.w-1&&y>=H.y+1&&y<H.y+H.h-1,...extra});
 const art=(id,name,x,y,steamhallArt,extra={})=>props(id,'worldDressing',name,x,y,
  {steamhallArt,decorative:true,interactable:false,hideLabel:true,...extra});
 const station=(id,name,x,y,steamhallArt,extra={})=>props(id,'questInteractable',name,x,y,
  {steamhallAction:id,steamhallArt,...extra});
 const person=(id,name,x,y,role,extra={})=>props(id,'npc',name,x,y,{npcId:'steamhall-'+id,
  steamhallNpc:role,deferTalkObjective:true,...extra});

 // Short continuous inlet from the north coast, with wood on solid deck cells only.
 fill(252,2,55,5,'water',false,'water');fill(295,2,12,30,'water',false,'water');
 fill(307,10,8,11,'deck');fill(315,12,4,4,'stone');
 fill(291,18,5,9,'deck');fill(296,20,4,4,'deck');
 fill(296,17,6,3,'hull',false,'water');fill(296,24,6,3,'hull',false,'water');
 fill(265,9,28,24,'meadow',true,'grass');
 fill(268,23,24,6,'yard');fill(285,20,8,6,'stone');
 fill(279,24,4,11,'stone');
 fill(264,8,31,1,'curtain',false);fill(264,8,1,26,'curtain',false);
 fill(264,33,31,2,'curtain',false);fill(292,8,3,10,'curtain',false);
 fill(292,27,3,7,'curtain',false);
 // The only land threshold is guarded by the campaign's actual crossing clearance.
 fill(G.x,G.y,G.w,G.h,'gate');
 fill(293,18,2,2,'curtain',false);fill(293,25,2,2,'curtain',false);
 fill(269,26,3,2,'foundation',false);fill(273,29,2,2,'foundation',false);
 for(let y=35;y<=97;y++){
  const x=Math.round(280-(y-35)*.25);
  for(const dx of [-1,0,1]){
   const t=world.tiles[y]?.[x+dx];
   if(t?.passable!==false&&!['water','cliff','wall'].includes(t?.biome))tile(x+dx,y,'trail',true,'path');
  }
 }
 for(let y=39;y<92;y+=6)art('pipe-'+y,'Copper utility pipe',281-(y-35)*.25,y,'pipe');
 fill(272,12,1,4,'serviceWall',false);
 fill(269,15,4,1,'serviceWall',false);
 tile(272,14,'serviceGate',true);
 props('road-marker','signpost','Steamhall',276,35,{steamhallArt:'marker',talk:'STEAMHALL · North wharf and shelter. Pilgrim Crossing to the south.'});
 const facade={id:'steamhall-hall',kind:'worldDressing',name:'Steamhall',...steamPoint(278,22.5),
  steamhallArt:'hall',decorative:true,interactable:false,hideLabel:true,drawRadius:700};
 assignHouse(facade,H,'Steamhall',11);
 world.objects.push(facade);
 props('discovery','poiMarker','Steamhall',281,26,{poiId:STEAMHALL,decorative:true,interactable:false,hideLabel:true,r:60});
 art('west-tower','West tower',264.5,23,'tower');
 art('east-tower','East tower',290,29,'tower');
 art('entrance-sign','Steamhall',281,23.7,'sign');
 art('flowerbed','Overgrown planters',267,25,'planter');
 art('garden','Physic garden',274,29,'planter');
 art('yard-bench','Yard bench',284,27,'bench');
 art('collapsed-workshop','Collapsed service wall',270.5,26.5,'rubble');
 art('roof-vent','Copper turbine',284,12,'vent',{steamhallInterior:false,sortY:23*TILE});
 art('fuel','Stacked fuel',284,23,'fuel');
 art('crane','Loading crane',292,18,'crane');
 art('ship','Steamhall steamship',298,21.5,'ship',{drawRadius:470,sortY:17*TILE});
 art('landing-ship','Steamhall steamship',308,15,'ship',{drawRadius:420,sortY:11*TILE,landingShip:true});
 art('rope','Mooring lines',295,22.5,'rope');
 art('wharf-stores','Dock stores',292,24,'stores');
 art('arrival-marker','Lantern Bank',315,14,'marker');
 props('landing-discovery','poiMarker','Lantern Bank',313,15,{poiId:'steamhallLanternBank',decorative:true,interactable:false,hideLabel:true,r:52});
 station('parcel','Lantern Bank Parcel',317,13,'stores',{depleted:true});
 station('beacon','Harbour Beacon',292,19,'beacon');
 station('board','Board the Steamhall Steamship',...STEAMHALL_DOCK,'rope');
 person('chart','Route Chart',298,21,'chart',{steamhallArt:'chart'});
 person('return','Route Chart',...STEAMHALL_LANDING,'return',{steamhallArt:'chart'});
 person('dockhand','Edda Shore',315,17,'dockhand',{shirt:'#48556a'});
 person('sylvester','Sylvester',280,19,'sylvester',{steamhallArt:'cat',r:15,forceLabel:true});
 person('office','Port Office Chart',285.5,17,'office',{steamhallArt:'chart'});
 station('register','Old Dock Register',285,14,'desk');
 station('valve','Service Line Bleed Valve',276,13,'valve');
 station('service','Sealed Service Door',273,14,'service');
 art('service-lintel','Service vault masonry',272,12.5,'partition',{artWidth:29,artHeight:48});
 art('service-wall','Service vault masonry',270.5,15,'partition',{artWidth:126,artHeight:26});
 art('gangway','Ship gangway',296.2,22.8,'gangway');
 station('lens','Copper Signal Lens',270,13,'lens',{depleted:true});
 station('salvage','Hearth Fittings',275,28,'stores');
 station('hearth','Restore Hearth and Bunks',277,18,'hearth');
 station('bench','Steamhall Workbench',274,18,'desk');
 station('chest','Personal Chest',271,19,'stores');
 person('ledger','Order Ledger',283,18,'ledger',{steamhallArt:'desk'});
 art('identity','Steamhall charter',285,24.1,'banner');
 art('bunks','Bunk alcove',271,16.4,'bunks');
 for(const [i,[id,p]] of Object.entries(STEAMHALL_PROSPECTS).entries())
  person(id.slice(10),p.name,276+i*3,28,'prospect',{shirt:['#574c43','#5b654c','#6d5768'][i],depleted:true});
}

export function steamhallGateBlocks(world,x,y){
 if(world?.mode!=='overworld')return false;
 const surface=world.tiles[Math.floor(y/TILE)]?.[Math.floor(x/TILE)]?.steamhallSurface;
 return surface==='serviceWall'||surface==='gate'&&!world.steamhallView?.access||surface==='serviceGate'&&!world.steamhallView?.service;
}
