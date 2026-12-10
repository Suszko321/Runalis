import {bellwadePoint as point,BELLWADE_ROOM,BELLWADE_STATIONS,BELLWADE_TALLY,BELLWADE_LYSA_LOOK,isBellwadeMill} from './bellwadeQuestData.js';

const rooms=[
 {id:'receiving',x:22,y:28,w:16,h:10,cx:30,cy:33,role:'entry'},
 {id:'office',x:38,y:30,w:8,h:7,cx:42,cy:33},
 {id:'passage',x:19,y:18,w:21,h:8,cx:29,cy:22},
 BELLWADE_ROOM.sluice,BELLWADE_ROOM.collector
];
const passageways=[[28,15,5,5],[28,24,5,6],[36,32,4,3],[16,17,5,3]];
const object=(id,name,x,y,data={})=>({id:'bellwade-'+id,kind:'townProp',name,...point(x,y),r:10,...data});
const clue=(id,name,x,y,action,art)=>object(id,name,x,y,{kind:'signpost',bellwadeAction:action,bellwadeArt:art,interactable:true});
const prop=(id,name,x,y,art,data={})=>object(id,name,x,y,{bellwadeArt:art,decorative:true,interactable:false,hideLabel:true,...data});
const figure=(id,name,x,y,role,art)=>object(id,name,x,y,{kind:'npc',npcId:'bellwade-'+role,bellwadeNpc:role,
 bellwadeArt:art,stationary:true,disposition:'friendly',interactable:true,r:15});

export function installBellwadeDungeon(world){
 if(!isBellwadeMill(world))return world;
 const state=world.dungeonState;
 const stored=world.objects?.some(o=>o.id==='bellwade-mill-surface')?world:state.floorStates?.[1];
 Object.assign(world,{width:48,height:40,rooms,halls:[],floor:1,totalFloors:1,spawn:point(30,35),
  bossRoomCenter:null,theme:'mine',name:'Bellwade Old Mill'});
 state.totalFloors=1;state.currentFloor=1;
 world.bellwadeRetryPoint=state.bellwadeRetry==='collector'?point(20,18):
  state.bellwadeRetry==='sluice'?point(30,17):null;
 world.tiles=Array.from({length:40},()=>Array.from({length:48},()=>({biome:'wall',passable:false})));
 const floor=(x,y,biome='stone',passable=true)=>{world.tiles[y][x]={biome,passable,variant:(x*7+y*3)%4};};
 for(const {x,y,w,h}of [...rooms,...passageways.map(([x,y,w,h])=>({x,y,w,h}))])
  for(let ty=y;ty<y+h;ty++)for(let tx=x;tx<x+w;tx++)floor(tx,ty);
 for(const [x,y,w,h]of [[21,19,5,3],[34,22,5,3],[21,4,4,2],[35,4,4,2],[5,8,3,2]])
  for(let ty=y;ty<y+h;ty++)for(let tx=x;tx<x+w;tx++)floor(tx,ty,'water',false);
 world.enemies=[];
 world.bossArena=null;world.arenaBarriers=[];
 world.drops=stored?.drops||[];
 const authored=[
  object('mill-surface','Return to Bellwade',30,36,{kind:'dungeonExit',unsealedExit:true,r:20,forceLabel:true,locked:false}),
  prop('mill-gears','Mill gearing',24,30,'millGears'),prop('mill-beam','Main axle',35,29,'hoist'),
  prop('mill-sacks','Flour sacks',24,36,'produce'),prop('office-desk','Mill office',44,31,'workbench'),
  clue('medicine','Remedy Satchel',41,33,'medicine','medicine'),clue('ritual-notes','Waxed Notebook',43,35,'notes','papers'),
  clue('fresh-sluice','Fresh Sluice Work',22,24,'sluice','drain'),
  clue('collector-hatch','Service Hatch',19,18,'hatch','hatch'),
  clue('collector-coils','Branch Channel',9,19,'collector','collector'),
  clue('order-dispatch','Dry Compartment',13,14,'dispatch','papers'),
  figure('tavin-sluice','The Drowned Bloom',30,7,'tavin','bloom'),
  {...figure('lysa-collector','Lysa Venn',10,12,'collectorLysa'),...BELLWADE_LYSA_LOOK},
  clue('tally','Household Tally',29,5,'tally','papers'),
  clue('passage-waterboard','Sluice Work Notice',32,24,'safety','papers'),
  prop('flood-teaching','Raised grates',30,21,'grates'),
  prop('sluice-grates','Raised grates',30,12,'grates',{bellwadeGrateHeight:8}),
  ...BELLWADE_STATIONS.map((p,i)=>({...clue('vessel-'+i,'Collector Vessel',0,0,'station','vessel'),...p,bellwadeStation:i}))
 ];
 const retained=(stored?.objects||[]).filter(o=>o.firstClearBossId);
 world.objects=[...authored,...retained];
 world.exit=point(30,36);world.bellwadeTally=BELLWADE_TALLY;
 return world;
}
