// Each trail ends in the open court, two cells south of the building.
// Coordinates are tile indices, including on the authored Echoryn map.
export const overlooks=[
 {id:'ember-belfry',name:'Ember Belfry',type:'chapel',crown:'bell',x:30,y:63,rise:112,
  trail:[[32,42],[29,47],[24,52],[23,60],[26,65],[30,65]],
  lore:'A bronze bell once called the road crews home before the lanterns went out.',
  cache:'Bellringer’s Lunch Tin',rewards:[['fieldRations',2],['ironScrap',1]],
  journal:'One stroke for a lost traveller. Two for wolves. Three to light the fire on the tor.',clue:'continent-wayfire-tor-marker'},
 {id:'wayfire-tor',name:'Wayfire Tor',type:'watchtower',crown:'beacon',x:68,y:37,rise:147,
  trail:[[49,52],[53,47],[55,42],[61,39],[68,39]],
  lore:'From the road, the copper fire basket looks like a second sunset over the grove.',
  cache:'Firekeeper’s Kindling Box',rewards:[['sturdyHardwood',2],['fieldRations',1]],
  journal:'A charred ledger records the last signal received from the orchard.',clue:'ashenOrchardCellarEntrance'},
 {id:'noon-dial',name:'The Noon Dial',type:'observatory',crown:'dial',x:172,y:78,rise:139,
  trail:[[185,91],[179,88],[173,86],[170,83],[172,80]],
  lore:'Gravefield surveyors measured the sinking road by the shadow of this brass meridian.',
  cache:'Surveyor’s Level Case',rewards:[['arcaneDust',1],['ironScrap',2]],
  journal:'The last survey stops at the crossing. Someone drew a bell beside the river.',clue:'bellwade-discovery'},
 {id:'rain-chancel',name:'Rain Chancel',type:'chapel',crown:'choir',x:313,y:80,rise:118,
  trail:[[302,93],[304,88],[309,86],[313,82]],
  lore:'Water once sang in the paired pipes above the empty chancel.',
  cache:'Chanter’s Reliquary',rewards:[['paleEssence',2],['gravecap',1]],
  journal:'In the margin of a hymn, a charcoal sketch of another chapel in ruins.',clue:'site-chapel-offerings'},
 {id:'glass-vigil',name:'The Glass Vigil',type:'spire',crown:'needle',x:487,y:84,rise:171,
  trail:[[479,94],[483,92],[487,92],[490,89],[487,86]],
  lore:'The wardens watched the windows of Veyreign from this long ridge.',
  cache:'Lenswright’s Drawer',rewards:[['arcaneDust',2],['sturdyHardwood',1]],
  journal:'A watch roster lists every window of the castle. Only the highest one is marked awake.',clue:'castleVeyrOverworldEntrance'},
 {id:'cinder-crown',name:'Cinder Crown',type:'fortress',crown:'crown',x:462,y:343,rise:154,
  trail:[[472,359],[468,354],[461,352],[459,348],[462,345]],
  lore:'The scorched merlons stand above the road to Last Dawn like a broken crown.',
  cache:'Ash-Sealed Footlocker',rewards:[['ironScrap',3],['paleEssence',2]],
  journal:'The garrison marched east without their packs. Each buckle bears the same red seal.',clue:'poi-red-seal-ritual'},
 {id:'pine-orrery',name:'Black Pine Orrery',type:'observatory',crown:'dial',x:706,y:80,rise:156,region:'blackPinePass',
  trail:[[696,91],[701,88],[703,83],[706,82]],
  lore:'A second meridian, high enough to see over the black pines.',
  cache:'Astronomer’s Field Kit',rewards:[['arcaneDust',2],['fieldRations',2]],
  journal:'The brass sight points along the old ridge trail toward a refuge.',clue:'continent-northern-ridge-marker'},
 {id:'vesper-lantern',name:'Vesper Lantern',type:'watchtower',crown:'beacon',x:1320,y:230,rise:126,region:'severedCausewayRoute',
  trail:[[1312,223],[1311,229],[1315,233],[1320,232]],
  lore:'The last light the walkers of the lower road could see from the ravine.',
  cache:'Lamplighter’s Strongbox',rewards:[['arcaneDust',2],['oathsteelShard',1]],
  journal:'A keeper left directions to the ward yard where the old road splits.',clue:'continent-causeway-wards-marker'}
];

export const overlookTrails=overlooks.map(s=>({
 id:s.id+'-trail',name:s.name+' Trail',roadClass:'trail',width:1.6,points:s.trail
}));
