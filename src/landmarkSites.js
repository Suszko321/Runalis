// Physical site plans are derived from the same anchors used by discovery and
// travel. Keep them outside serialized objects and the streamed entity lists.
import {TILE} from './data.js';
import {routeDistance} from './echorynGeography.js';
import {CONTINENT_ROADS} from './continentDefinition.js';
import {overlooks} from './overlookData.js';

const doors={
 oldHollowDungeonEntrance:'crypt',thornrootDungeonEntrance:'crypt',
 ironMireDungeonEntrance:'mine',ashenOrchardCellarEntrance:'barn',
 mirrorGroveUnderrootEntrance:'hollow',pilgrimCryptEntrance:'crypt',
 watcherRidgeVaultEntrance:'vault','hearthmere-hollow-grove':'hollow',
 'hearthmere-abandoned-mine':'mine',orchardSluiceShortcut:'vault',
 aureatePurificationSite:'sanctuary',shatteredChoirEntrance:'chapel',
 wastesLightstormScar:'cavern',ascensionSpireEntrance:'spire',
 'continent-lastStandBastion-entrance':'fortress',
 'continent-forgottenOssuary-entrance':'crypt',
 'continent-unfinishedHour-entrance':'observatory',
 'continent-zarynth-trade-ward-concordant-entry':'fortress'
};

// These anchors belong to an existing compound, bridge or staffed landing.
// Keep their bespoke walls, moving gates, roofs, quest states and interiors.
const grounds=new Set([
 'castleVeyrOverworldEntrance','emberVeilLairEntrance','bellwade-mill-entrance',
 'lastDawnKeepApproach','veyreign-black-ascent','orrakaiWaysideGraves-discovery',
 'bellwade-discovery','bellwade-west-discovery','pilgrim-crossing-discovery',
 'lastwatch-discovery','steamhall-landing-discovery','steamhall-reed-discovery',
 'steamhall-fen-discovery','lanternMarsh-discovery','site-orchard-infirmary',
 'site-veyr-barracks','site-seal-vigil','poi-red-seal-ritual',
 'continent-saint-orvane-marker','continent-blueglass-aqueduct-marker',
 'continent-blackfen-sluice-marker','continent-sunmeal-mill-marker',
 'continent-copper-tide-marker','continent-rushlight-ferry-marker',
 'continent-worldroot-scar-marker','continent-parallax-shelf-marker',
 'continent-gilded-granary-marker','continent-amberfields-marker',
 'continent-broadwater-bridge-marker','continent-clean-hands-marker',
 'continent-lastStandBastion-marker','continent-forgottenOssuary-marker',
 'continent-unfinishedHour-marker'
]);

const fieldSites={
 'poi-hollow-elk-grove':'hollow','poi-briar-den':'hollow',
 'poi-abandoned-caravan':'pavilion','poi-pilgrim-ambush':'chapel',
 'poi-bandit-road-camp':'pavilion','poi-grave-mound':'crypt',
 'poi-mire-watchpost':'watchtower','poi-old-hollow-den':'cavern',
 'site-outpost-workyard':'lodge','site-lantern-rest':'sanctuary',
 'site-hollow-cut':'lodge','site-orchard-garden':'greenhouse',
 'site-west-caravan':'barn','site-oath-rest':'chapel',
 'site-chapel-offerings':'sanctuary','site-thornwood-cut':'lodge',
 'site-river-rest':'fishery','site-mirror-shrine':'sanctuary',
 'site-salt-garden':'greenhouse','site-mine-yard':'lodge',
 'site-marsh-refuge':'fishery','site-iron-wreck':'barn',
 'site-hunter-hearth':'lodge','site-hollow-burials':'crypt',
 'site-marsh-road-shrine':'chapel','site-north-ruin':'sanctuary',
 'site-east-refuge':'tavern','site-river-graves':'crypt',
 'site-hollow-workshop':'lodge','site-ridge-vigil':'watchtower',
 'site-fallen-cart':'barn','landmark-cinder-terraces':'barn',
 'landmark-bellwater':'fishery','landmark-hanging-quarry':'mine',
 'landmark-reed-procession':'fishery','landmark-split-caravan':'pavilion',
 'landmark-rootbound-chapel':'chapel','landmark-saltwell-mill':'mill',
 'landmark-oathbreakers-court':'fortress',
 'site-gate-rest':'tavern','site-convoy':'pavilion','site-wayyard':'barn',
 'site-witness-yard':'sanctuary','site-far-vigil':'watchtower',
 'pine-switchback':'lodge','pass-lantern':'watchtower','saddle-watch':'watchtower',
 'northern-ridge':'observatory','causeway-wards':'fortress','choir-bridge':'chapel',
 'last-lantern-overlook':'watchtower','nameless-market':'pavilion',
 'blackfen-landing':'fishery','provincial-milehouse':'tavern','kingsway-watch':'watchtower',
 'eastwind-market':'pavilion','capital-mile':'tavern','saffron-steps':'greenhouse',
 'blueglass-overlook':'observatory','bastion-signal-ridge':'watchtower',
 'ossuary-bell-bank':'chapel','estuary-spillway':'mill','zarynth-trade-ward':'tavern',
 'thirteen-bells':'chapel','white-sounding':'observatory','madder-yard':'greenhouse',
 'flax-landing':'fishery','pigeon-post':'watchtower','listening-yard':'observatory',
 'wick-house':'lodge','still-air-array':'spire'
};

const shrines={
 hungryShrine:'sanctuary',brokenNetworkShrine:'vault',pilgrimRoadShrine:'chapel',
 severedCausewayShrine:'sanctuary','continent-zarynth-trade-ward-shrine':'chapel'
};
const sizes={spire:272,fortress:298,observatory:269,hollow:253,chapel:230};
const narrow={orchardSluiceShortcut:119,thornrootDungeonEntrance:162,ashenOrchardCellarEntrance:187};
const markerType=id=>fieldSites[id.split(':').pop().replace(/^continent-|\-marker$/g,'')];
const key=(x,y)=>Math.floor(y/TILE)*65536+Math.floor(x/TILE);
// Surveyed offsets in tiles from each discovery point. Default two tiles north.
// Field sites stay off waterways, neighboring roofs and the centre of roads.
const offsets={
 'poi-hollow-elk-grove':[1,-2],'poi-briar-den':[7,3],'poi-abandoned-caravan':[-1,-6],
 'poi-pilgrim-ambush':[-3,-2],'poi-bandit-road-camp':[-1,-5],'poi-grave-mound':[-3,0],
 'poi-mire-watchpost':[2,-5],'poi-old-hollow-den':[3,-1],'site-outpost-workyard':[-3,-1],
 'site-lantern-rest':[3,-2],'site-hollow-cut':[0,-5],'site-oath-rest':[3,-1],
 'site-chapel-offerings':[-7,0],'site-thornwood-cut':[-2,-3],'site-river-rest':[1,-3],
 'site-mirror-shrine':[-13,0],'site-salt-garden':[3,0],'site-mine-yard':[-1,-4],
 'site-marsh-refuge':[5,0],'site-iron-wreck':[8,-2],'site-hunter-hearth':[5,0],
 'site-hollow-burials':[-4,-2],'site-north-ruin':[-4,-2],'site-east-refuge':[1,-2],
 'site-river-graves':[4,-4],'site-hollow-workshop':[4,5],'site-ridge-vigil':[-2,-2],
 'site-fallen-cart':[-2,-3],'landmark-bellwater':[3,0],'landmark-hanging-quarry':[-1,-2],
 'landmark-reed-procession':[3,0],'landmark-rootbound-chapel':[0,-7],'landmark-saltwell-mill':[-3,0],
 'landmark-oathbreakers-court':[6,0],'site-gate-rest':[-8,-2],'site-convoy':[1,-5],
 'site-witness-yard':[-3,-5],'ascensionWastes:site-wayyard':[1,-2],'pilgrimRoadRoute:site-wayyard':[0,-4],
 'continent-pine-switchback-marker':[0,-6],'continent-pass-lantern-marker':[-3,-1],'continent-northern-ridge-marker':[-3,-1],
 'continent-choir-bridge-marker':[-2,-3],'continent-nameless-market-marker':[-3,-2],'continent-blackfen-landing-marker':[-8,-2],
 'continent-eastwind-market-marker':[0,-7],'continent-saffron-steps-marker':[5,-6],'continent-blueglass-overlook-marker':[-7,-2],
 'continent-bastion-signal-ridge-marker':[6,-3],'continent-ossuary-bell-bank-marker':[-7,-2],'continent-estuary-spillway-marker':[-8,-2],
 'continent-thirteen-bells-marker':[2,-3],'continent-white-sounding-marker':[6,-4],'continent-madder-yard-marker':[0,-6],
 'continent-flax-landing-marker':[0,-6],'continent-pigeon-post-marker':[1,-6],'continent-listening-yard-marker':[0,-6],
 'continent-wick-house-marker':[0,-6],'continent-still-air-array-marker':[4,-2],'ridge-quarry':[3,0]
};

// Special locations already have authored walls or props. Place the large
// pieces at those exact anchors rather than adding a second travel object.
const compoundTypes={
 'bellwade-mill-entrance':'mill','orrakaiWaysideGraves-discovery':'memorial',
 'bellwade-discovery':'bell','bellwade-west-discovery':'arch',
 'pilgrim-crossing-discovery':'arch','lastwatch-discovery':'watch',
 'steamhall-landing-discovery':'landing','steamhall-reed-discovery':'landing',
 'steamhall-fen-discovery':'landing','lanternMarsh-discovery':'landing',
 'site-orchard-infirmary':'shelter','site-veyr-barracks':'camp',
 'site-seal-vigil':'watch','poi-red-seal-ritual':'memorial',
 'continent-saint-orvane-marker':'arch','continent-clean-hands-marker':'shelter',
 'continent-amberfields-marker':'barn','continent-blackfen-sluice-marker':'sluice',
 'continent-parallax-shelf-marker':'orrery','continent-copper-tide-marker':'landing',
 'continent-sunmeal-mill-marker':'mill','continent-rushlight-ferry-marker':'landing',
 'eastwatch-gate':'border'
};
const continentalPieces={
 continentAqueduct:'aqueduct',continentSpire:'obelisk',continentCausewayPier:'pier',
 continentSailMill:'windmill',continentSluice:'sluice',continentRuin:'ruin',
 continentBellFrame:'bell',continentStarInstrument:'orrery',continentWaterwheel:'wheel',
 continentTower:'watch',continentBell:'bell',continentMarket:'shelter'
};

export function planLandmarks(world,objects,enemies){
 const modeled=new Set(),compounds=[],sites=[],covered=new Set(),replaced=new Set(),walls=new Map(),stumps=new Set();
 // Keep both arrival points and quest actors accessible even at paired sites.
 const protectedPoints=[world.spawn,...objects.filter(o=>!o.decorative||o.interactable||o.house),
  ...objects.map(o=>o.surfaceReturn).filter(Boolean),...enemies].filter(Boolean);
 const doorways=objects.filter(o=>doors[o.id]);
 const yards=objects.filter(o=>o.kind==='poiMarker'||shrines[o.id]);
 const other=(world.authoredLocations||[]).filter(o=>o.id==='ridge-quarry');
 const extras=[...other,{id:'frontierRoad',x:138.5*TILE,y:48.5*TILE}];
 const structures=new Map((world.continentStructures||[]).map(o=>[o.id,o]));
 for(const o of [...objects,...(world.authoredLocations||[]).filter(l=>l.id==='eastwatch-gate')]){
  if(grounds.has(o.id))covered.add(o.id);
  // These old dressing pieces sit in the middle of the Last Dawn road.
  // Keep the signed stone and both quest interactions at their anchors.
  if(o.decorative&&!o.interactable&&['echoryn-discovery-poi-red-seal-ritual-4','echoryn-discovery-poi-red-seal-ritual-6'].includes(o.id))modeled.add(o.id);
  const structure=structures.get(o.id);
  let type=compoundTypes[o.id]||continentalPieces[o.propType];
  if(structure?.gaps)type=o.propType==='continentAbbey'?'chapel':o.propType==='continentGranary'?'barn':'house';
  if(!type)continue;
  const width=structure?structure.w*TILE:o.artWidth||160;
  const depth=structure?structure.h*TILE:64;
  compounds.push({id:o.id,type,x:o.x,y:o.y,width,depth,structure});
  if(o.decorative&&!o.interactable&&!o.blocksMovement&&o.kind==='worldDressing')modeled.add(o.id);
  if(o.id==='bellwade-mill-entrance')modeled.add(o.id);
  if(o.id==='eastwatch-gate')covered.add(o.id);
 }
 for(const o of [...doorways,...yards,...extras]){
  if(covered.has(o.id))continue;
  const entrance=!!doors[o.id],shrine=!!shrines[o.id];
  const overlook=overlooks.find(s=>o.locationId==='continent-'+s.id);
  const type=overlook?.type||doors[o.id]||shrines[o.id]||markerType(o.id)||({frontierRoad:'watchtower','ridge-quarry':'mine'})[o.id];
  if(!type)continue;
  const width=overlook?232:entrance?(narrow[o.id]||sizes[type]||240):shrine?166:type==='pavilion'?154:179;
  const nearby=objects.filter(a=>Math.abs(a.x-o.x)<425&&Math.abs(a.y-o.y)<425);
  const [dx,dy]=offsets[o.id]||[0,-2];
  const x=entrance||shrine?o.x:o.x+dx*TILE;
  // Place the burial stair partway into the court, at the foot of the arch.
  const burial=o.lastwatchArt==='burial';
  const y=entrance?o.y+5:shrine?o.y-28:o.y+dy*TILE;
  const site={id:o.id,type,x,y,width,entrance,shrine,wings:[]};
  if(overlook)site.crown=overlook.crown;
  if(burial)site.burialStair=o;
  sites.push(site);
  covered.add(o.id);
  if(entrance)replaced.add(o.id);
  // Leave cut stumps at the original trunk colliders along the approach.
  // The tree data belongs to a shared world blueprint, so never edit it.
  for(let bx=Math.floor((x-120)/512);bx<=Math.floor((x+120)/512);bx++)
   for(let by=Math.floor((y-20)/512);by<=Math.floor((y+175)/512);by++)
    for(const tree of world.echorynTreeBuckets?.get(`${bx},${by}`)||[]){
     if(Math.abs(tree.x-x)<width*.31&&tree.y>y-15&&tree.y<y+124*tree.size)stumps.add(tree);
    }
  // Retire only redundant, non-interactive scenery at the new foundation.
  for(const a of nearby){
   if(!a.decorative||a.poiStateCondition||a.interactable||a.blocksMovement||a.house||a.kind!=='worldDressing')continue;
   // Keep the mill workers' cottage ID and the chapel's resource IDs
   // stable. Only the continental view replaces this legacy dressing.
   if(o.id==='landmark-saltwell-mill'&&a.id.startsWith('land-saltwell-mill-')&&a.propType==='ancientSluice')replaced.add(a.id);
   if(o.id==='landmark-rootbound-chapel'&&a.propType==='pine'&&Math.abs(a.x-x)<width*.4&&a.y<y&&a.y>y-width)replaced.add(a.id);
   if(Math.abs(a.x-x)>width*.48||a.y>y+32||a.y<y-width*.6)continue;
   if(/^(avarranOathStone|blockedAlcove|ancientSluice|column|ruinWall|forestKit|townBuilding|brokenBellTower|continentGate|continentBellFrame|continentStarInstrument|continentSignalStandard|continentGranary)$/.test(a.propType))replaced.add(a.id);
  }
  // Build in short courses. A road, return point or quest interaction
  // punches a passage through that section without losing the whole wall.
  const half=Math.round(width*.405),back=burial?-52:-76,front=burial?68:entrance?44:14;
  site.court={half,back,front};
  site.depth=Math.max(34,width*.23);
  for(const side of [-1,1]){
   for(let top=back;top<front;top+=30)wall(side*half,top+15,11,15,'side');
   // Flank the open southern threshold with two low returns.
   if(half>=62)wall(side*(half+37)/2,front,(half-37)/2,9,'front');
  }
  const bays=Math.ceil(half/16),span=2*half/bays;
  for(let i=0;i<bays;i++)wall(-half+span*(i+.5),back,span/2,10,'rear');

  // The court's north wall is only the threshold of the model. Keep
  // the camera and walkers out of its closed rear volume too. Apply the
  // same route, water, quest actor and spawn exclusions to each bay.
  if(!['pavilion','sanctuary','fishery'].includes(type)){
   const depth=['mine','cavern','hollow'].includes(type)?24:site.depth;
   const rows=Math.ceil(depth/24),step=depth/rows;
   const radius=half*.93,section=radius*2/bays;
   for(let j=0;j<rows;j++)for(let i=0;i<bays;i++){
    wall(-radius+section*(i+.5),back-step*(j+.5),section/2,step/2,'foundation');
   }
  }

  function wall(dx,dy,rx,ry,edge){
   const cx=x+dx,cy=y+dy;
   const tile=world.tiles[Math.floor(cy/TILE)]?.[Math.floor(cx/TILE)];
   // The Severed Causeway shrine sits on the timber landing itself.
   // Keep the through road open and seat its parapet on the outer deck.
   const landing=o.id==='severedCausewayShrine'&&tile?.bridge;
   if(!tile||tile.passable===false||!landing&&(tile.bridge||['cliff','water','wall'].includes(tile.biome)))return;
   const clearance=(Math.hypot(rx,ry)+18)/TILE;
   if(CONTINENT_ROADS.some(r=>routeDistance(cx/TILE-.5,cy/TILE-.5,r)<clearance))return;
   if(protectedPoints.some(a=>Math.abs(a.x-cx)<rx+31&&Math.abs(a.y-cy)<ry+31))return;
   const wing={cx,cy,rx,ry,edge};
   if(edge!=='foundation')site.wings.push(wing);
   for(let i=Math.floor((cx-rx)/TILE);i<=Math.floor((cx+rx)/TILE);i++)
    for(let j=Math.floor((cy-ry)/TILE);j<=Math.floor((cy+ry)/TILE);j++){
     const k=key(i*TILE,j*TILE);
     if(!walls.has(k))walls.set(k,[]);
     walls.get(k).push(wing);
    }
  }
 }
 const houses=objects.filter(o=>o.house).map(o=>o.house);
 return {sites,compounds,houses,modeled,covered,replaced,stumps,blocksAt:(x,y)=>walls.get(key(x,y))?.some(w=>Math.abs(x-w.cx)<w.rx&&Math.abs(y-w.cy)<w.ry)??false};
}
