import {TILE} from './data.js';
import {ECHORYN_RIVERS,ECHORYN_ROADS,routeDistance} from './echorynGeography.js';
import {installBellwadeQuestSurface} from './bellwadeQuest.js';
import {BELLWADE_LYSA_LOOK} from './bellwadeQuestData.js';

export const BELLWADE={id:'bellwade',name:'Bellwade',x:219,y:85,w:48,h:39};
export const PILGRIM_CROSSING={x:241,y:98,w:19,h:5};
export const insideBellwade=(x,y)=>x>=BELLWADE.x*TILE&&x<(BELLWADE.x+BELLWADE.w)*TILE&&
  y>=BELLWADE.y*TILE&&y<(BELLWADE.y+BELLWADE.h)*TILE;
const rect=(x,y,w,h)=>({x,y,w,h});
const contains=(r,x,y)=>x>=r.x&&y>=r.y&&x<r.x+r.w&&y<r.y+r.h;
const point=(x,y)=>({x:(x+.5)*TILE,y:(y+.5)*TILE});
const river=ECHORYN_RIVERS.find(r=>r.id==='lantern-river');
const roads=ECHORYN_ROADS.filter(r=>['pilgrim-road','grave-road','hunter-road'].includes(r.id));

// The Lantern flows south-west. The headrace takes water below the bridge,
// runs past the wheel and returns to the Lantern farther downstream.
export const BELLWADE_RACE={width:1.75,points:[[246,104.2],[240.8,106.2],[237.7,108.4],[236.2,111.4],[235.5,113.8],[232.6,116.7],[231.2,119.8],[234.6,122.8],[237,123.5]]};
export const BELLWADE_DRAIN={width:.75,points:[[241,93],[243,93],[245,94],[248,94.6]]};
export const BELLWADE_BUILDINGS=[
 {id:'reed-house',name:'Reed House',body:rect(220,93,4,4),roof:'reed'},
 {id:'weavers-home',name:'Weaver’s House',body:rect(221,104,5,3),roof:'clay'},
 {id:'chapel',name:'Pilgrim Chapel',body:rect(231,86,5,5),roof:'slate'},
 {id:'ward',name:'Maera Fen’s Ward',body:rect(224,87,6,5),roof:'moss',open:[2,3]},
 {id:'apothecary',name:'Sella Marr’s Apothecary',body:rect(237,94,5,4),roof:'clay',open:[2,3]},
 {id:'mill',name:'Bellwade Old Mill',body:rect(231,108,5,5),roof:'mill'},
 {id:'toll',name:'Pilgrim Crossing Toll Shelter',body:rect(242,94,3,3),roof:'moss'}
];
const lanes=[
 {width:3,points:[[222,99],[225,99],[225,97],[225,93],[227,93]]},
 {width:3,points:[[230,100],[233,96],[233,91]]},
 {width:2.5,points:[[233,93],[239,90],[242,90],[243,92],[243,98]]},
 {width:2.8,points:[[240,101],[241,98]]},
 {width:2.8,points:[[231,102],[230,106],[229,110],[229,116],[231,118]]},
 {width:2.8,points:[[225,108],[226,106],[228,104],[231,103]]},
 {width:2.5,points:[[229,110],[226,111],[223,114]]},
 {width:2.0,points:[[237,92],[241,92],[245,92],[245,95]]}
];
const terraces=[rect(222,95,3,1),rect(229,95,3,1),rect(235,95,2,1)];
const market=rect(226,99,14,5);
const workyard=rect(238,92,5,2);

export const BELLWADE_RETIRED=new Set([
 'pilgrim-bridge-wall-1','pilgrim-bridge-wall-2','pilgrim-bridge-pillar-1','site-bridge-masons',
 'auth-bridge-masons-0','auth-bridge-masons-1','auth-bridge-masons-2','auth-bridge-masons-3','auth-bridge-masons-4'
]);
const kept={
 'pilgrim-bridge-sign':[245,97.45], 'pilgrim-crossroads-sign':[264,96],
 'pilgrimCryptEntrance':[223,114], pilgrimBridgeCampfire:[229,106],
 'pilgrim-bridge-traveling-merchant':[227,103], sableCartographer:[225,100], bridgeLampKeeper:[236,97],
 'auth-bridge-masons-resource':[222,112], 'nav-hearthmereFrontier-pilgrimBridge':[228,97],
 'act1BridgeWreckedWagon':[270,110],act1BridgeScatteredMedicine:[271,111],act1BridgeBarricade:[273,109],
 act1BridgeBurnedRecords:[270,113],act1BridgeRedSealEvidence:[272,111],covenantConvoySurvivor:[269,111],
 'poi-pilgrim-ambush':[271,110],pilgrimBridgeWarden:[270,97],lastDawnBridgeSaboteur:[272,108]
};

function replaceTerrain(world){
 for(let y=BELLWADE.y;y<BELLWADE.y+BELLWADE.h;y++)for(let x=BELLWADE.x;x<BELLWADE.x+BELLWADE.w;x++){
  const tile=world.tiles[y][x],px=x+.5,py=y+.5;
  const deck=contains(PILGRIM_CROSSING,x,y);
  const wet=routeDistance(px,py,river)<river.width/2;
  const race=routeDistance(px,py,BELLWADE_RACE)<BELLWADE_RACE.width/2;
  const road=roads.find(r=>routeDistance(px,py,r)<r.width/2+.8);
  const lane=lanes.some(r=>routeDistance(px,py,r)<r.width/2);
  const building=BELLWADE_BUILDINGS.find(b=>contains(b.body,x,y));
  let ground='meadow',biome='grass',passable=true;
  if(deck){ground='deck';biome='path';}
  else if(wet||race){ground=race?'race':'river';biome='water';passable=false;}
  else if(contains(market,x,y)){ground='square';biome='path';}
  else if(road||lane){ground=road?'street':'lane';biome='path';}
  else if(contains(workyard,x,y)){ground='yard';biome='path';}
  if(building&&!wet&&!race){
   const b=building.body,interior=building.open&&x>b.x&&x<b.x+b.w-1&&y>b.y&&
     (y<b.y+b.h-1||building.open.includes(x-b.x));
   passable=!!interior;ground=interior?'ward':'foundation';biome=passable?'path':'wall';
  }
  if(!wet&&!deck&&terraces.some(r=>contains(r,x,y))){ground='terrace';biome='wall';passable=false;}
  const elevation=x<244&&y<95?1:y>108&&x<242?-1:0;
  world.tiles[y][x]={region:tile.region,variant:tile.variant,moisture:tile.moisture,
   bellwadeAuthored:true,bellwadeGround:ground,biome,passable,elevation,
   ...(deck?{bridge:true,roadId:'pilgrim-road'}:road&&passable?{roadId:road.id}:{}),
   ...(!passable&&biome==='wall'?{authoredBlocker:true,structureId:building?'bellwade-'+building.id:'bellwade-terrace'}:{})};
 }
 // A narrow reed berm separates the moving millrace from the main channel.
 // It sits below walking height and rejoins the Lantern at both ends.
 for(let y=106;y<=119;y++){
  const row=world.tiles[y];
  for(let x=245;x>228;x--){
   if(row[x].bellwadeGround!=='race')continue;
   if(row[x+1].bellwadeGround==='river')row[x+1].bellwadeGround='berm';
   break;
  }
 }
}

export function composeBellwade(world){
 replaceTerrain(world);
 const objects=[];
 for(const o of world.objects){
  if(BELLWADE_RETIRED.has(o.id)||o.id?.startsWith('auth-bridge-masons-')&&o.id!=='auth-bridge-masons-resource'||
     o.id?.startsWith('nav-hearthmereFrontier-pilgrimBridge-cairn-')||
     o.id?.startsWith('echoryn-discovery-poi-pilgrim-ambush-'))continue;
  if(kept[o.id])Object.assign(o,point(...kept[o.id]),{homeX:undefined,homeY:undefined,bellwadeRemapped:true});
  else if(insideBellwade(o.x,o.y)&&!o.npcId&&!o.questId&&!o.poiStateCondition&&
          !['navStone','dungeonEntrance','sideZoneEntrance','ore','herb','fish','bone','gravecap'].includes(o.kind))continue;
  else if(insideBellwade(o.x,o.y)&&['ore','herb','fish','bone','gravecap'].includes(o.kind))
    Object.assign(o,point(216,Math.max(88,Math.min(115,Math.floor(o.y/TILE)))),{bellwadeRemapped:true});
  objects.push(o);
 }
 world.objects=objects;
 if(!objects.some(o=>o.id==='auth-bridge-masons-resource'))
  objects.push({id:'auth-bridge-masons-resource',kind:'ore',name:'Bridge Masons’ Supplies',itemId:'ironOre',
   ...point(...kept['auth-bridge-masons-resource']),r:12,respawnTime:420,bellwadeRemapped:true});
 for(const e of world.enemies){
  const landing=kept[e.id]|| (insideBellwade(e.x,e.y)?[268+(Math.floor(e.x/TILE)%6),yForEnemy(e)]:null);
  if(landing)Object.assign(e,point(...landing),{homeX:undefined,homeY:undefined,bellwadeRemapped:true});
 }
 const add=(id,bellwadeArt,x,y,extra={})=>objects.push({id:'bellwade-'+id,kind:'worldDressing',bellwadeArt,
  ...point(x,y),interactable:false,decorative:true,hideLabel:true,drawRadius:245,...extra});
 for(const b of BELLWADE_BUILDINGS) {
  const body=b.body,x=body.x+(body.w-1)/2,y=body.y+body.h-1;
  add(b.id,'building',x,y,{bellwadeBuilding:b});
 }
 for(const [id,art,x,y,extra] of [
  ['name','sign',222,97,{name:'Bellwade'}],['market-baker','stall',229,98,{trade:'bread'}],
  ['market-harvest','stall',232,98,{trade:'produce'}],['market-fish','stall',236,103,{trade:'fish'}],
  ['spring','spring',241,88,{name:'Bellwade Freshwater Spring'}],
  ['mill-wheel','wheel',235.8,111.4],['mill-hoist','hoist',231.1,114.9],
  ['mill-outfall','headwall',232.5,121.8],['shop-drain','drain',245,93.6],
  ['ford','ford',245.1,95.3],['ford-sign','post',245.15,94.5],['toll-left','fitting',242,97.2],['toll-right','fitting',242,102.45],
  ['harvest-crates','produce',228.5,103.5],['bread-rack','bread',227.8,97.7],
  ['glass','glass',239,97.2],['yard-tables','workbench',239,92.3],['yard-wash','trough',241.2,92.7],
  ['ward-herbs','garden',222.7,91.6],['ward-bench','bench',224.9,93.2],['ward-linens','linen',222,105.5],
  ['ward-cot-west','cot',225.1,89.4],['ward-cot-east','cot',227.8,89.1],['ward-basin','trough',228.15,90.6],
  ['ward-worktable','workbench',226.1,88.9],['tavin-stool','bench',228.15,88.5],['ward-shelf','glass',225.4,88.3],
  ['shop-counter','workbench',239.1,95.1],['shop-shelves','glass',240.05,95.3],['chapel-bench','bench',234.2,91.8],
  ['home-laundry','linen',220,106.5],['home-planters','garden',220.5,97.1],['weaver-yard','garden',222.6,107.6],
  ['common-seat','bench',228,104.1],['notice','post',226.2,103.5],
  ['spring-buckets','trough',242,89],['mill-service','post',229.2,111.3],
  ['ward-lattice','flowers',222.6,91.1],['chapel-flowers','flowers',235.4,92.35],
  ['weaver-flowers','flowers',224.8,106.7],['market-flowers','flowers',235.2,98],
  ['bank-reeds','reeds',244.6,95.85],['ford-reeds','reeds',246,94.85],
  ['wheel-reeds','reeds',236.2,114.6],['outfall-reeds','reeds',231.3,120.8]
 ])add(id,art,x,y,extra);
 add('bridge-north','parapet',250,97.45,{drawRadius:340});
 add('bridge-south','parapet',250,102.55,{drawRadius:340});
 for(const [id,art,x,y] of [['cart','harvestCart',225,103],['mill-wood','woodPile',230,112],['yard-barrels','barrels',237,92],
   ['market-light-west','lantern',226,99],['market-light-east','lantern',238,102],['spring-light','lantern',240,89],
   ['toll-light','lantern',243,97]])add(id,null,x,y,{propType:art,scale:1.08});
 const residents=[
  ['maera','Maera Fen',226,90,'female','#bab2a1','#b8795b','#6d8271'],
  ['lysa','Lysa Venn',228.6,93.5,BELLWADE_LYSA_LOOK.bodyType,BELLWADE_LYSA_LOOK.hair,
   BELLWADE_LYSA_LOOK.skin,BELLWADE_LYSA_LOOK.shirt],
  ['sella','Sella Marr',239,98.2,'female','#432e28','#cc9970','#526d74'],
  ['ivo','Ivo Bell',230,109.1,'male','#9a7350','#c19069','#806949'],
  ['bram','Bram Tolliver',243,97.4,'male','#70635c','#b18261','#756f55'],
  ['baker','Bellwade Baker',229,98.7,'male','#352b26','#8f614a','#a67050'],
  ['grower','Bellwade Grower',232,98.7,'female','#a36746','#e2b090','#657952']
 ];
 for(const [id,name,x,y,bodyType,hair,skin,shirt]of residents)objects.push({id:'bellwade-resident-'+id,kind:'npc',name,...point(x,y),
  r:10,disposition:'friendly',stationary:true,interactable:false,bodyType,hair,skin,shirt,pants:'#423f38',hideLabel:true});
 objects.push({id:'bellwade-discovery',kind:'poiMarker',poiId:'bellwade',name:'Bellwade',...point(225,101),r:126,
  decorative:true,interactable:false,hideLabel:true});
 objects.push({id:'pilgrim-crossing-discovery',kind:'poiMarker',poiId:'pilgrimBridge',name:'Pilgrim Crossing',...point(250,100),
  r:102,decorative:true,interactable:false,hideLabel:true});
 for(const object of objects){
  if(object.id==='pilgrim-bridge-sign')Object.assign(object,{bellwadeArt:'sign',name:'Pilgrim Crossing',talk:'Pilgrim Crossing · East Road',scale:1});
  if(object.id==='nav-hearthmereFrontier-pilgrimBridge')Object.assign(object,{name:'Bellwade Nav Stone',forceLabel:true});
  if(object.id==='pilgrim-bridge-traveling-merchant')object.name='Bellwade Market Merchant';
  if(object.id==='pilgrimBridgeCampfire')object.name='Bellwade Road Hearth';
 }
 installBellwadeQuestSurface(objects);
 if(world.authoredLocations)world.authoredLocations=world.authoredLocations.filter(o=>o.id!=='bridge-masons');
}
function yForEnemy(e){return Math.floor(e.y/TILE)<100?92+(Math.floor(e.y/TILE)%4):107+(Math.floor(e.y/TILE)%5);}
