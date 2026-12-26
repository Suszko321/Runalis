import {orvaneResidents} from './saintOrvane.js';
import {configureEncounterEnemy,geographicEncounterProfile} from './encounterData.js';
import {TILE} from './data.js';
import {createOverworldMap} from './overworldMap.js';
import {normalizeWorld} from './world.js';
import {createLegacyRegionWorld,createLegacyTravelRouteWorld} from './regionWorlds.js';
import {createContinentalScenes} from './continentScenes.js';
import {createOrrakaiExterior,configureOrrakaiApproach} from './orrakaiExterior.js';
import {packAuthoredTiles,createContinentalTiles} from './continentTiles.js';
import {createContinentalRuntime} from './continentStreaming.js';
import {enemyXPForLevel} from './enemyProgression.js';
import {routeDistance} from './echorynGeography.js';
import {overlooks,overlookTrails} from './overlookData.js';
import {spaceNavStoneNetwork} from './navStoneNetwork.js';
import {composeGameplayDiscoveries} from './gameplayDiscoveries.js';
import {identifySurfaceHouses,houseCell,installHouse} from './houseLayout.js';
import {createEastwatchResidents,EASTWATCH_LANDMARK,EASTWATCH_ROADS} from './eastwatchBorder.js';
import {CONTINENT_VERSION,CONTINENT_WIDTH,CONTINENT_HEIGHT,CONTINENT_REGIONS,CONTINENT_ROADS,CONTINENT_RIVERS,CONTINENT_LAKES,CONTINENT_ESCARPMENTS,CONTINENT_SPAWNS,migrateContinentalPosition,continentEcologyAt} from './continentDefinition.js';
// Windows through the forest connect specific bends in the roads to a
// roofline or a saddle. Remove both trunk and collider before bucketing.
const views=[
 [[12,11],[25,43],[30,60]],[[21,21],[46,31],[68,36]],
 [[34,42],[60,37]],[[54,56],[71,69],[106,88]],
 [[130,92],[170,79]],[[190,93],[228,100],[251,102]],
 [[261,100],[313,80]],[[448,84],[488,85],[558,86]],
 [[473,93],[510,96],[560,90]],[[501,103],[553,101]],
 [[525,114],[566,108]],[[438,350],[461,342]],
 [[457,354],[499,359],[550,387]],[[502,363],[560,391]],
 [[531,374],[560,382]],[[520,199],[511,177]]
].map(points=>({points}));
function keepWoodland(t){
 const x=t.x/TILE,y=t.y/TILE;
 if(views.some(line=>routeDistance(x,y,line)<4.2))return false;
 // Break up close rows along through roads. Keep the deep woods intact.
 if((Math.imul(Math.floor(t.x),31)^Math.floor(t.y))%3===0)return true;
 return !CONTINENT_ROADS.some(r=>r.points[0][0]<640&&routeDistance(x,y,r)<r.width/2+4);
}
let blueprint=null;
const copy=value=>JSON.parse(JSON.stringify(value));
const critical=o=>o.npcId||o.questId||o.poiId||o.majorPoiId||o.kind?.endsWith('Entrance')||['capitalGate','navStone','campfire','shrine','worldSecret','worldCache','worldRelic','poiInvestigation'].includes(o.kind);
function buildBlueprint(){
 const echoryn=normalizeWorld(createOverworldMap());
 const objects=echoryn.objects.map(o=>({...o,sourceRegionId:'hearthmereFrontier',sourceWorldMode:'overworld'})),enemies=echoryn.enemies.map(e=>({...e,sourceRegionId:'hearthmereFrontier'})),locations=echoryn.authoredLocations.map(o=>({...o,sourceRegionId:'hearthmereFrontier'}));
 for(const regionId of ['aureateMarches','ascensionWastes','pilgrimRoad','severedCauseway']){
  const route=['pilgrimRoad','severedCauseway'].includes(regionId),old=route?createLegacyTravelRouteWorld(regionId):createLegacyRegionWorld(regionId),sourceRegionId=route?regionId+'Route':regionId;
  const move=o=>({...o,...migrateContinentalPosition(regionId,o.x,o.y),sourceRegionId,sourceWorldMode:route?'travelRoute':'overworld',...(route?{sourceRouteId:regionId}:{}),forceLabel:false});
  objects.push(...old.objects.filter(o=>!orvaneResidents.includes(o.id)).map(move));enemies.push(...old.enemies.map(move));locations.push(...(old.authoredLocations||[]).map(move));
 }
 const scene=createContinentalScenes(),orrakai=createOrrakaiExterior();
 for(const o of orrakai.objects){if(o.w&&!o.artWidth)o.artWidth=o.w;if(o.h&&!o.artHeight)o.artHeight=o.h;if(o.theme)o.style=o.theme;}
 objects.push(...scene.objects,...orrakai.objects,...createEastwatchResidents());locations.push(...scene.locations,EASTWATCH_LANDMARK);
 const approachTree=objects.find(o=>o.id==='wild-briarheart-tree-631-398');
 if(approachTree)approachTree.y=394.5*TILE;
 // Old compact maps reused dressing IDs. Keep unique quest identities intact,
 // and retain the old regional identity as an alias for saved harvests.
 const used=new Set();
 for(const o of [...objects,...enemies]){
  const original=o.id;if(used.has(original)){o.sourceEntityId=original;o.id=`${o.sourceRegionId}:${original}`;let n=2;while(used.has(o.id))o.id=`${o.sourceRegionId}:${original}:${n++}`;}
  used.add(o.id);
 }
 const locationIds=new Set();for(const l of locations){if(locationIds.has(l.id)){l.sourceEntityId=l.id;l.id=`${l.sourceRegionId}:${l.id}`;}locationIds.add(l.id);}
 for(const e of enemies)if(['aureateMarches','ascensionWastes','pilgrimRoadRoute','severedCausewayRoute'].includes(e.sourceRegionId)){
  // Retain the established combat stats while fixing the old compact maps'
  // default level-one labels and rewards to their authored geographic range.
  const ranges={aureateMarches:[18,42,956],ascensionWastes:[42,65,1656],pilgrimRoadRoute:[12,22,615],severedCausewayRoute:[30,46,1300]},range=ranges[e.sourceRegionId];
  e.combatLevel=e.level=range[0]+Math.round(Math.min(1,Math.max(0,(e.x/TILE-range[2])/304))*(range[1]-range[0]));
  e.baseCombatXp=e.xp=Math.max(e.xp||0,enemyXPForLevel(e.combatLevel,e.elite?1.4:1));
 }
 enemies.push(...scene.enemies);
 // A retained quest POI had no discovery marker in the old implementation.
 if(!objects.some(o=>o.poiId==='lanternMarsh'))objects.push({id:'lanternMarsh-discovery',kind:'poiMarker',poiId:'lanternMarsh',name:'Lantern Marsh',x:245*TILE,y:325*TILE,sourceRegionId:'hearthmereFrontier',decorative:true,interactable:false,hideLabel:true});
 // Required witnesses remain available after a player resolves the Chapel early.
 for(const o of objects)if(['chapelHermit','sisterElyra'].includes(o.id)||['chapelHermit','sisterElyra'].includes(o.npcId)){delete o.requiresPoiUnresolved;if(o.poiStateCondition)delete o.poiStateCondition.requiresPoiUnresolved;}
 configureOrrakaiApproach(objects,locations);
 spaceNavStoneNetwork(objects);
 const navStones=objects.filter(o=>o.kind==='navStone');
 const clearings=[...scene.clearings,...orrakai.clearings,...objects.filter(critical).map(o=>({x:o.x/TILE,y:o.y/TILE,r:o.kind?.endsWith('Entrance')?3:2}))];
 const allStructures=[...scene.structures,...orrakai.structures];
 const houses=identifySurfaceHouses(objects,allStructures);
 const houseIds=new Set(houses.map(o=>o.id));
 const structures=allStructures.filter(s=>!houseIds.has(s.id));
 const packed=packAuthoredTiles(echoryn.tiles);
 const echorynRoadIds=['orrakai-south-approach',...EASTWATCH_ROADS,...overlookTrails.filter(r=>r.points[0][0]<640).map(r=>r.id)];
 const newRoads=CONTINENT_ROADS.filter(r=>echorynRoadIds.includes(r.id));
 const trees=echoryn.echorynTrees.filter(t=>keepWoodland(t)&&!newRoads.some(r=>routeDistance(t.x/TILE,t.y/TILE,r)<r.width/2+2)&&!navStones.some(s=>Math.hypot(t.x-s.x,t.y-s.y)<(['nav-hearthmereFrontier-ashenOrchard','nav-hearthmereFrontier-demonCultLair','nav-hearthmereFrontier-castleVeyr'].includes(s.id)?6:3)*TILE)&&
  !overlooks.some(o=>Math.hypot(t.x/TILE-o.x,t.y/TILE-o.y)<8)&&
  !houses.some(o=>houseCell(o.house,Math.floor(t.x/TILE),Math.floor(t.y/TILE))||
   Math.abs(t.x-o.house.doorX)<TILE&&Math.abs(t.y-(o.house.y+o.house.h)*TILE)<TILE));
 const treeBuckets=new Map();for(const t of trees)for(let by=Math.floor((t.y-20)/512);by<=Math.floor((t.y+20)/512);by++)for(let bx=Math.floor((t.x-20)/512);bx<=Math.floor((t.x+20)/512);bx++){const key=`${bx},${by}`,bucket=treeBuckets.get(key)||[];bucket.push(t);treeBuckets.set(key,bucket);}
 return {objects,enemies,locations,navStones,clearings,structures,packed,echorynRoadIds,encounterAreas:scene.encounterAreas,echoryn:{terrainFeatures:echoryn.terrainFeatures,trees,treeBuckets,revision:echoryn.echorynRevision},landscapes:echoryn.landscapes||[]};
}
export function createContinentalWorld(options={}){
 blueprint ||= buildBlueprint();
 const objects=copy(blueprint.objects),enemies=copy(blueprint.enemies),locations=copy(blueprint.locations),spawnTile=CONTINENT_SPAWNS[options.spawnRegionId]||CONTINENT_SPAWNS.hearthmereFrontier;
 const terrain=createContinentalTiles(blueprint.packed,blueprint);
 // Preserve player-sized landing space around retained interactions. This is a
 // local bay, never a whole erased river, cliff or building.
 for(const o of objects.filter(critical))for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  const x=Math.floor(o.x/TILE)+dx,y=Math.floor(o.y/TILE)+dy,t=terrain.get(x,y);if(t?.passable===false&&!t.authoredBlocker&&!t.bellwadeAuthored)terrain.set(x,y,{...t,biome:t.biome==='water'?'path':'grass',passable:true,bridge:t.biome==='water',interactionLanding:o.id});
 }
 // The purification site is on a canal bank. Extend the stone landing to
 // the shore, matching the footprint drawn under the sanctuary.
 const landing=objects.find(o=>o.id==='aureatePurificationSite');
 if(landing)for(let dy=-2;dy<=2;dy++)for(let dx=-4;dx<4;dx++){
  const x=Math.floor(landing.x/TILE)+dx,y=Math.floor(landing.y/TILE)+dy,t=terrain.get(x,y);
  if(!t.authoredBlocker&&(t.bridge||t.biome==='water'))terrain.set(x,y,{...t,biome:'path',passable:true,bridge:false,interactionLanding:landing.id});
 }
 // Some legacy gathering spots were authored in the middle of solid rivers or
 // ore outcrops. Preserve their saved identities and yields, but put unreachable
 // targets within interaction range of a real bank or walking surface.
 const footOpen=(x,y)=>[[0,0],[-12,0],[12,0],[0,-12],[0,12]].every(([dx,dy])=>{
  const px=x+dx,py=y+dy,t=terrain.get(Math.floor(px/TILE),Math.floor(py/TILE));
  return t&&t.passable!==false&&!['water','wall','cliff'].includes(t.biome)&&!(blueprint.echoryn.treeBuckets.get(`${Math.floor(px/512)},${Math.floor(py/512)}`)||[]).some(tree=>Math.hypot(px-tree.x,py-tree.y)<9*tree.size);
 });
 for(const o of objects.filter(o=>['ore','reed','bone','fish','log','tree','deadwood','forage','herb','ashFruit','lanternMoss'].includes(o.kind)&&o.interactable!==false)){
  const reach=50+(o.r||o.radius||0);let accessible=false,bank=null,distance=Infinity;
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const x=o.x+dx*16,y=o.y+dy*16;if(Math.hypot(x-o.x,y-o.y)<reach&&footOpen(x,y))accessible=true;}
  if(accessible)continue;
  for(let dy=-8;dy<=8;dy++)for(let dx=-8;dx<=8;dx++){const x=(Math.floor(o.x/TILE)+dx+.5)*TILE,y=(Math.floor(o.y/TILE)+dy+.5)*TILE,d=Math.hypot(x-o.x,y-o.y);if(d<distance&&footOpen(x,y)){bank={x,y};distance=d;}}
  if(bank){const old={x:o.x,y:o.y},d=Math.max(1,distance);o.x=bank.x+(old.x-bank.x)/d*16;o.y=bank.y+(old.y-bank.y)/d*16;}
 }
 const regionId=options.spawnRegionId&&['aureateMarches','ascensionWastes'].includes(options.spawnRegionId)?options.spawnRegionId:'hearthmereFrontier';
 const world={continentId:'runalis',geographyVersion:CONTINENT_VERSION,mode:'overworld',name:'Runalis',regionId,theme:'runalis',width:CONTINENT_WIDTH,height:CONTINENT_HEIGHT,tileSize:TILE,tiles:terrain.tiles,objects:[],enemies:[],drops:[],effects:[],combatEffects:[],safeZone:false,
  spawn:{x:(spawnTile[0]+.5)*TILE,y:(spawnTile[1]+.5)*TILE},continentRegions:CONTINENT_REGIONS,continentStructures:blueprint.structures,continentClearings:blueprint.clearings,encounterAreas:blueprint.encounterAreas,authoredLocations:locations,navStones:objects.filter(o=>o.kind==='navStone'),landscapes:copy(blueprint.landscapes),
  continentLocations:objects.filter(critical),echorynRevision:blueprint.echoryn.revision,echorynTrees:blueprint.echoryn.trees,echorynTreeBuckets:blueprint.echoryn.treeBuckets,
  continentEcologyAt:(x,y)=>continentEcologyAt(x/TILE,y/TILE),
  terrainFeatures:{version:4,continentRevision:CONTINENT_VERSION,worldPixelWidth:CONTINENT_WIDTH*TILE,worldPixelHeight:CONTINENT_HEIGHT*TILE,roads:CONTINENT_ROADS.map(r=>({...r,width:r.width*TILE,points:r.points.map(p=>p.map(v=>v*TILE))})),rivers:CONTINENT_RIVERS.map(r=>({...r,width:r.width*TILE,points:r.points.map(p=>p.map(v=>v*TILE))})),lakes:CONTINENT_LAKES.map(l=>({...l,x:l.x*TILE,y:l.y*TILE,rx:l.rx*TILE,ry:l.ry*TILE})),escarpments:CONTINENT_ESCARPMENTS,biomeBlobs:[],forestMasses:[],cliffs:[],ruinFields:[],detailFields:[]},
  mapMeta:{version:10,title:'Runalis',description:'Eastwatch stands between Echoryn and the eastern provinces.',regions:CONTINENT_REGIONS},editorSkipPublishedOverride:!!options.skipPublishedOverride};
 composeGameplayDiscoveries({...world,objects,enemies});
 for(const e of enemies)configureEncounterEnemy(e,geographicEncounterProfile(e.x/TILE,e.y/TILE),e.id);
 world.echorynPresentation={...world,terrainFeatures:{...blueprint.echoryn.terrainFeatures,roads:[...(blueprint.echoryn.terrainFeatures.roads||[]),...world.terrainFeatures.roads.filter(r=>blueprint.echorynRoadIds.includes(r.id))]}};
 const houseWorld={tiles:world.tiles,objects};
 for(const o of objects.filter(o=>o.house))installHouse(houseWorld,o);
 world.continentRuntime=createContinentalRuntime(world,{objects,enemies,terrain});
 world.continentRuntime.activate([{x:world.spawn.x,y:world.spawn.y}],options.player);
 return world;
}
