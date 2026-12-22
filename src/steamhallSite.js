import {TILE} from './data.js';
import {assignHouse,installHouse} from './houseLayout.js';
import {STEAMHALL,STEAMHALL_BOUNDS as B,STEAMHALL_HALL as H,STEAMHALL_GATE as G,
 BERTHS,STEAMHALL_DOCK,STEAMHALL_LANDING,STEAMHALL_PROSPECTS,STEAMHALL_MODE,STEAMHALL_SHIFT as SHIFT,STEAMHALL_ZONE_ARRIVAL} from './steamhallData.js';

export const steamPoint=(x,y)=>({x:(x+.5)*TILE,y:(y+.5)*TILE});
export const inSteamhall=(x,y)=>x>=B.left*TILE&&x<(B.right+1)*TILE&&y>=B.top*TILE&&y<(B.bottom+1)*TILE;

export const insideSteamhallHall=actor=>!!actor&&actor.x>=(H.x+1)*TILE&&actor.x<(H.x+H.w-1)*TILE&&
 actor.y>=(H.y+1)*TILE&&actor.y<(H.y+H.h-1)*TILE;

const riverStops=['reed','fen'];
export const inSteamhallLanding=(x,y)=>x>=307*TILE&&x<320*TILE&&y>=10*TILE&&y<21*TILE||
 riverStops.some(id=>{
  const [u,v]=BERTHS[id].point;
  return x>=(u-5)*TILE&&x<(u+6)*TILE&&Math.abs(y/TILE-v-.5)<5;
 });

export function composeSteamhall(world){composeEstate(world,false);}

export const estatePoint=(x,y)=>steamPoint(x+SHIFT.x,y+SHIFT.y);

export function createSteamhallWorld(){
 const width=83,height=61;
 const world={mode:STEAMHALL_MODE,name:'Steamhall',theme:'woodland',regionId:'hearthmereFrontier',actId:'act1',safeZone:true,
  width,height,tiles:Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>({
   biome:x<3||y<3||y>=height-3?'wall':x>=55?'water':'grass',
   passable:x>=3&&y>=3&&y<height-3&&x<55,variant:(x*31+y*17)%7
  }))),objects:[],enemies:[],drops:[],effects:[],combatEffects:[],spawn:steamPoint(...STEAMHALL_ZONE_ARRIVAL)};
 composeEstate(world,true);
 return world;
}

function composeEstate(world,local){
 const offset=local?SHIFT:{x:0,y:0},point=(x,y)=>steamPoint(x+offset.x,y+offset.y);
 const tile=(x,y,finish,passable,biome=passable?'ruin':'wall')=>{
  const t=world.tiles[y+offset.y]?.[x+offset.x];if(!t)return;
  Object.assign(t,{biome,passable,steamhallSurface:finish,authoredBlocker:true,echorynClearing:passable,bridge:false,roadId:null,forestWall:null});
 };
 const fill=(x,y,w,h,finish,passable=true,biome)=>{for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)tile(xx,yy,finish,passable,biome);};
 const props=(id,kind,name,x,y,extra={})=>world.objects.push({id:'steamhall-'+id,kind,name,...point(x,y),r:13,
  steamhallInterior:local&&insideSteamhallHall(point(x,y)),...extra});
 const art=(id,name,x,y,steamhallArt,extra={})=>props(id,'worldDressing',name,x,y,
  {steamhallArt,decorative:true,interactable:false,hideLabel:true,...extra});
 const station=(id,name,x,y,steamhallArt,extra={})=>props(id,'questInteractable',name,x,y,
  {steamhallAction:id,steamhallArt,steamhallStation:true,...extra});
 const person=(id,name,x,y,role,extra={})=>props(id,'npc',name,x,y,{npcId:'steamhall-'+id,
  steamhallNpc:role,steamhallStation:true,deferTalkObjective:true,...extra});

 if(!local){
  for(const id of riverStops){
   const {point:[x,y],chart,name}=BERTHS[id];
   fill(x-1,y-2,4,5,'deck');fill(x+3,y-1,3,3,'yard');
   art(id+'-ship','SteamHull',x+1,y,'ship',{landingShip:true,berth:id,drawRadius:420,sortY:(y-4)*TILE});
   person(chart,'SteamHull Route Chart',x,y,'return',{steamhallArt:'chart'});
   art(id+'-sign',name,x+2,y-2,'marker');
   props(id+'-discovery','poiMarker',name,x,y,{poiId:'steamhall-'+id,decorative:true,interactable:false,hideLabel:true,r:52});
   if(id==='reed')station('survey','Sounding Post',x+4,y,'sounding');
   else station('manifest','Lost Manifest',x+4,y,'stores');
  }
  fill(300,6,7,23,'water',false,'water');
  fill(307,10,8,11,'deck');fill(315,12,4,4,'stone');
  art('landing-ship','SteamHull',308,15,'ship',{drawRadius:420,sortY:11*TILE,landingShip:true});
  art('arrival-marker','Lantern Bank',315,14,'marker');
  props('landing-discovery','poiMarker','Lantern Bank',313,15,{poiId:'steamhallLanternBank',decorative:true,interactable:false,hideLabel:true,r:52});
  station('parcel','Lantern Bank Parcel',317,13,'stores',{depleted:true});
  person('return','Route Chart',...STEAMHALL_LANDING,'return',{steamhallArt:'chart'});
  person('dockhand','Edda Shore',315,17,'dockhand',{shirt:'#48556a'});
  // The northern boundary is the back of the estate. Keep the old approach
  // walkable for saves made before the gate moved up the lane.
  fill(269,0,25,G.y,'estateBackdrop',false);
  fill(269,G.y,25,1,'curtain',false);
  fill(G.x,G.y,G.w,1,'estateThreshold');
  for(let y=G.y+1;y<=97;y++){
   const x=Math.round(280-Math.max(0,y-35)*.25);
   const span=y<G.y+5?3:1;
   for(let dx=-span;dx<=span;dx++){
    const t=world.tiles[y]?.[x+dx];
    if(!t||t.roadId||t.bridge||t.connector||t.structureId)continue;
    if(y<=36||t.passable!==false&&!['water','cliff','wall'].includes(t.biome))tile(x+dx,y,'trail',true,'path');
   }
  }
  for(const [i,x] of [270,272.8,275.4,287.4,290,292.5].entries())
   art('estate-pine-'+i,'',x,G.y-1.65-(i%3)*.6,'oak',{variant:4+i%2});
  props('entrance','questInteractable','Steamhall Gate',281,G.y+.55,
   {steamhallAction:'enter',steamhallArt:'estateGate',drawRadius:390,sortY:(G.y+1)*TILE,poiId:STEAMHALL});
  person('toll','Sylvester',278.65,G.y+3,'toll',{steamhallArt:'cat',forceLabel:true});
  for(const side of [-1,1]){
   for(let i=0;i<2;i++)art('fence-'+side+'-'+i,'',281+side*(6.05+4.3*i),G.y+.28,'ironFence');
   art('gate-pine-'+side,'',281+side*8.3,G.y+2.8,'oak',{variant:side===1?4:5});
   art('gate-lamp-'+side,'',281+side*2.65,G.y+1.5,'roadLamp');
  }
  props('road-marker','signpost','Steamhall',278,G.y+7,{steamhallArt:'marker',talk:'STEAMHALL - Pilgrim Crossing to the south.'});
  art('approach','Steamhall',278.2,35,'marker');
  return;
 }
 const paint=(x,y,w,h,s='yard',walk=true,biome)=>fill(x-SHIFT.x,y-SHIFT.y,w,h,s,walk,biome);
 paint(3,3,52,55,'meadow',true,'grass');
 paint(3,3,52,1,'curtain',false);paint(3,3,1,55,'curtain',false);paint(3,52,52,1,'curtain',false);
 paint(35,51,5,1);paint(34,34,6,17);paint(35,32,5,3);paint(40,32,10,3);
 paint(21,13,2,30);paint(45,13,2,21);
 paint(15,41,21,3);paint(41,39,12,3);paint(11,13,39,2);
 paint(6,28,16,1,'foundation',false);paint(6,28,1,21,'foundation',false);paint(6,48,17,1,'foundation',false);
 paint(22,29,1,10,'foundation',false);paint(22,45,1,4,'foundation',false);
 paint(6,7,14,1,'foundation',false);paint(6,7,1,15,'foundation',false);
 paint(25,6,26,1,'foundation',false);paint(25,6,1,11,'foundation',false);
 paint(50,6,1,11,'foundation',false);
 paint(25,13,1,2);
 paint(50,19,5,7);paint(53,18,8,6,'deck');paint(56,24,5,2,'deck');
 paint(52,26,3,12,'water',false,'water');
 paint(50,27,3,10,'deck');paint(56,28,4,6,'hullDeck',true,'water');
 paint(53,31,3,1,'deck');paint(53,32,3,1,'gangwayUpgrade',true,'water');
 props('exit','questInteractable','Gate to Pilgrim Road',281,42,{steamhallAction:'exit',steamhallArt:'estateGate',drawRadius:310,sortY:51*TILE});
 for(const [i,[x,y]] of [[277,39],[285,39],[277,32],[285,32],[269,31],[263,31],[290,26],[293,17],[262,6],[279,6],[289,6]].entries())
  art('lamp-'+i,'',x,y,'roadLamp');
 for(const [i,[x,y]] of [[267,37],[270,40],[292,38],[264,26],[257,20],[292,9],[265,8],[274,9],[251,31],[258,39]].entries())
  art('copse-'+i,'',x,y,'oak',{variant:i%2});
 art('arrival-guide','Hall north / Harbour east',285,36.5,'marker',{wideSign:true});
 art('arrival-west-oak','',276,36,'oak',{variant:0});
 art('arrival-east-oak','',288,40,'oak',{variant:1});
 art('barn-sign','Old Barn Yard',262,32,'marker');
 art('expansion-sign','Workshop Grounds',256,8,'marker');
 art('upper-sign','Upper Foundations',280,3,'marker');
 art('plots-oak-west','',252,7,'oak',{variant:0});
 art('plots-oak-east','',292,1,'oak',{variant:1});
 art('plots-stones-west','Stacked foundation blocks',263,2,'rubble');
 art('plots-stones-east','Stacked foundation blocks',282,0,'rubble');
 art('plots-copper','Old service branch',271,4,'pipe',{pipeStyle:3});
 art('plots-stores','Surveyor stores',276,6.6,'stores');
 art('drydock-sign','Drydock',297,15,'marker');
 art('archives','Archives',257,3,'annex',{facility:'archives',drawRadius:250});
 art('shrine','Ceremony Room',285,2,'annex',{facility:'shrine',drawRadius:250});
 art('quarters','Expanded Quarters',273,2,'annex',{facility:'quarters',drawRadius:250});
 art('west-decor','',271,25,'decor',{slot:'west'});
 art('east-decor','',288,26,'decor',{slot:'east'});
 art('quay-decor','',294,25,'decor',{slot:'quay'});
 art('barn-remains','Barn foundation',255,27,'barn',{drawRadius:290});
 art('barn-stores','Abandoned feed bins',253,34,'stores');
 art('barn-bench','Old turnout',256,36,'bench');
 art('fitting-crane','Fitting-out crane',300,12,'crane');
 person('fitting','Ship Fitting-Out Station',296,14,'fitting',{steamhallArt:'desk'});
 fill(272,12,1,4,'serviceWall',false);
 fill(269,15,4,1,'serviceWall',false);
 tile(272,14,'serviceGate',true);
 props('road-marker','signpost','Steamhall',276,35,{steamhallArt:'marker',talk:'STEAMHALL · North wharf and shelter. Pilgrim Crossing to the south.'});
 const facade={id:'steamhall-hall',kind:'worldDressing',name:'Steamhall',...point(278,22.5),
  steamhallArt:'hall',decorative:true,interactable:false,hideLabel:true,drawRadius:700};
 const house=assignHouse(facade,H,'Steamhall',11);
 house.doorX=(H.x+house.door+1)*TILE;
 house.doorWidth=56;
 world.objects.push(facade);
 installHouse(world,facade);
 art('west-tower','West tower',264.5,23,'tower');
 art('east-tower','East tower',290,29,'tower');
 art('entrance-sign','Steamhall',281,23.7,'sign');
 art('flowerbed','Overgrown planters',267,25,'planter');
 art('garden','Physic garden',274,29,'planter');
 art('yard-bench','Yard bench',284,27,'bench');
 art('collapsed-workshop','Collapsed service wall',270.5,26.5,'rubble');
 art('connector','Wharf service awning',289.35,22.2,'awning',{sortY:31.65*TILE});
 art('fuel','Stacked fuel',284,23,'fuel');
 art('crane','Loading crane',292,18,'crane');
 art('ship','SteamHull',300,21.5,'ship',{drawRadius:470,sortY:26*TILE});
 art('mooring-north','Wharf bollard',296.02,21,'mooring');
 art('mooring-south','Wharf bollard',296.02,23.65,'mooring');
 art('wharf-stores','Dock stores',292,24,'stores');
 station('beacon','Harbour Beacon',292,19,'beacon');
 station('board','Board the SteamHull',...STEAMHALL_DOCK,'rope');
 person('chart','Route Chart',300,21,'chart',{steamhallArt:'chart'});
 person('sylvester','Sylvester',281,35.6,'sylvester',{steamhallArt:'cat',r:15,forceLabel:true});
 person('office','Port Office Chart',285.5,17,'office',{steamhallArt:'chart'});
 station('register','Old Dock Register',285,14,'desk');
 station('valve','Service Line Bleed Valve',276,13,'valve');
 station('service','Sealed Service Door',273,14,'service');
 art('service-lintel','Service vault masonry',272,12.5,'partition',{artWidth:29,artHeight:48});
 art('service-wall','Service vault masonry',270.5,15,'partition',{artWidth:126,artHeight:26});
 art('gangway','Ship gangway',298,22,'gangway',{sortY:29*TILE});
 art('lens-rack','Signal lens rack',270,13,'lensRack');
 station('lens','Copper Signal Lens',270,13,'lens',{depleted:true});
 station('salvage','Hearth Fittings',275,28,'stores');
 station('hearth','Restore Hearth and Bunks',277,18,'hearth');
 station('bench','Steamhall Workbench',274,18,'desk');
 station('chest','Personal Chest',271,19,'personalChest');
 art('infirmary','Infirmary',284,14,'infirmary');
 person('ledger','Order Ledger',283,18,'ledger',{steamhallArt:'ledger'});
 art('identity','Steamhall charter',285,24.1,'banner');
 art('bunks','Bunk alcove',271,16.4,'bunks');
 for(const [i,[id,p]] of Object.entries(STEAMHALL_PROSPECTS).entries())
  person(id.slice(10),p.name,i<3?276+i*3:260+(i-3)*4,i<3?28:36,'prospect',
   {shirt:['#574c43','#5b654c','#6d5768','#426174','#805042','#8c713d'][i],depleted:true});
}

export function steamhallGateBlocks(world,x,y){
 if(!world||world.mode!=='overworld'&&world.mode!==STEAMHALL_MODE)return false;
 const surface=world.tiles[Math.floor(y/TILE)]?.[Math.floor(x/TILE)]?.steamhallSurface;
 if(world.mode==='overworld')return surface==='estateThreshold'&&!world.steamhallView?.paid;
 return surface==='serviceWall'||surface==='serviceGate'&&!world.steamhallView?.service;
}
