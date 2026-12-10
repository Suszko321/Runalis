import {TILE} from './data.js';
import {assignHouse,installHouse} from './houseLayout.js';

const point=(x,y)=>({x:(x+.5)*TILE,y:(y+.5)*TILE});
export const orvaneExteriorArrival=point(995,195);
export const orvaneResidents=['aureateElian','aureateDusk','saintOrvaneMarket','confessionShrine'];

export function createSaintOrvane(){
  const width=122,height=98,objects=[];
  const tiles=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>{
    const wall=x<3||y<3||x>=width-3||y>=height-3;
    const road=Math.abs(x-61)<5 || [18,42,67,87].some(v=>Math.abs(y-v)<3) || [20,40,82,102].some(v=>Math.abs(x-v)<3);
    const canal=!road && (x===51||x===52||x===70||x===71);
    return {biome:wall?'wall':canal?'water':road?'stone':'grass',passable:!wall&&!canal};
  }));
  function art(id,type,x,y,w,h,extra={}){
    objects.push({id:'orvane-'+id,kind:'worldDressing',propType:'continent'+type,...point(x,y),style:'aureate',artWidth:w,artHeight:h,drawRadius:h+100,decorative:true,interactable:false,hideLabel:true,fadeBehind:true,...extra});
  }
  function npc(id,name,x,y,extra={}){
    objects.push({id,npcId:id,kind:'npc',name,...point(x,y),r:15,stationary:true,disposition:'friendly',shirt:'#967a51',forceLabel:true,...extra});
  }
  function house(id,type,x,y,w,h){
    art(id,type,x,y,w*TILE,(h+2)*TILE);
    if(type==='House'){
      const building=objects.at(-1);
      assignHouse(building,{x:x-Math.floor(w/2),y:y-h+1,w,h},'Saint Orvane House');
      installHouse({tiles,objects},building);
      return;
    }
    for(let j=y-h+1;j<=y;j++)for(let i=x-Math.floor(w/2);i<x-Math.floor(w/2)+w;i++)tiles[j][i]={biome:'stone',passable:false};
  }
  house('basilica','Abbey',61,14,17,9);
  art('gate','Gate',61,94,310,210);
  for(const x of [55,67])art('gate-watch-'+x,'Tower',x,93,132,210);
  for(const y of [24,49,72,85])for(const x of [56,66])art('procession-'+x+'-'+y,'SignalStandard',x,y,65,115);
  for(const [y,title] of [[87,'South Gate Exchange'],[67,'Court of Trades'],[42,'Hall of Testimony'],[18,'Basilica of the First Bell']]){
    art('plaza-'+y,'Court',61,y,17*TILE,7*TILE,{sortY:-1});
    objects.push({id:'orvane-sign-'+y,kind:'poiMarker',name:title,...point(58,y),forceLabel:true,decorative:true});
  }
  for(const [row,y] of [15,38,63,83].entries())for(const [col,x] of [11,29,44,78,92,110].entries()){
    const types=['House','Granary','Market','House','Abbey','Market'];
    house('ward-'+row+'-'+col,types[(col+row)%types.length],x,y,7+col%2,4+row%2);
    art('streetlight-'+row+'-'+col,'Brazier',x+4,y+2,39,53);
  }
  for(const x of [34,88])art('cistern-'+x,'Fountain',x,52,168,143);
  for(const [id,type,x,y,w,h] of [
    ['west-aqueduct','Aqueduct',37,54,340,163],['east-aqueduct','Aqueduct',87,54,340,163],
    ['record-hall','InscribedWall',56,40,156,92],['testimony-bell','BellFrame',66,40,132,153],
    ['cloth-exchange','Market',69,65,174,119],['dispensary','Market',66,80,152,111],
    ['bell-foundry','Tower',53,64,138,176],['pilgrim-stalls','Market',55,83,170,103],
    ['east-belfry','Tower',72,14,138,230],['west-belfry','Tower',50,14,138,230]
  ])art(id,type,x,y,w,h);
  for(const [name,x,y,talk] of [
    ['Procession Marshal',60,88,'Welcome to Saint Orvane. The exchange is ahead. Follow the banners north for the forges, testimony hall and basilica, in that order.'],
    ['Canal Engineer',37,55,'Both canals run from the basilica cistern. The four east-west avenues cross them on stone bridges.'],
    ['Keeper of Names',57,43,'The examiner hears testimony here. Even the bellfounders have to put their names in my book.'],
    ['Vestment Weaver',68,70,'The gold in our mantles is hammered thinner than thread before it reaches my loom.'],
    ['Basilica Chorister',59,17,'Our bells have nine voices. Canon Iven keeps the canticles at the foot of the basilica.'],
    ['Barge Pilot',83,54,'When the cistern bells sound, the whole east ward opens its sluices.']
  ])npc('orvane-'+name.replaceAll(' ','-'),name,x,y,{talk,ambientWander:true,wanderRadius:30,stationary:false});
  art('forge','Brazier',53,66,96,103);
  art('scales','Scales',65,85,86,85);
  npc('orvane-smith','Damas, Bellfounder',54,68,{workshopService:'blacksmith',orvaneWorkshop:true});
  npc('orvane-tailor','Ysolde, Vestment Tailor',68,68,{tailorService:true});
  npc('orvane-artisan','Fenn, Canal Craftsman',74,68,{workshopService:'craftsman',orvaneWorkshop:true});
  npc('orvane-alchemist','Alchemist Melis',64,82,{orvaneStock:'orvaneApothecary'});
  npc('saintOrvaneMarket','Aureate Quartermaster',58,85,{orvaneStock:'orvaneExchange'});
  art('guild-register','Market',68,85,116,104);
  npc('orvane-guild-factor','Guild Factor · Saint Orvane',67,88,{guildContractVendor:true,guildChapter:2,shirt:'#4d657a'});
  npc('orvane-scribe','Canon Iven, Canticle Scribe',65,21,{orvaneStock:'orvaneCanticles'});
  npc('continent-saint-orvane-act2-examiner','Examiner Sera',60,42,{npcId:'act2-examiner',dialogueId:'act2Examiner',shirt:'#796174'});
  npc('aureateElian','Sister Elian',58,20,{npcId:'sisterElian',companionId:'elian',dialogueId:'elianFaithCracks',factionId:'chapel'});
  npc('aureateDusk','Kaelen Dusk',64,43,{npcId:'kaelenDusk',companionId:'dusk',dialogueId:'duskUnboundWarning',factionId:'gravecallers'});
  const trades=[
    ['Bell Ringer','The first peal opens the South Gate.'],['Pilgrim Host','The testimony hall keeps its doors open until the last petition is heard.'],
    ['Silk Dyer','The weavers draw their dye water upstream of the brassworks.'],['Guild Porter','The quartermaster buys by the crate and sells by the piece.'],
    ['Canal Boatwright','A hull for the west cut must fit beneath all four bridges.'],['Basilica Mason','Those pale seams in the stone are older than either belfry.']
  ];
  for(const [row,y] of [20,43,68,86].entries())for(const [col,x] of [12,30,44,79,93,109].entries()){
    const [name,talk]=trades[(row+col)%trades.length];
    npc('orvane-resident-'+row+'-'+col,name,x,y,{talk,forceLabel:false,ambientWander:true,stationary:false,wanderRadius:42,shirt:['#5f7374','#955e58','#80724d','#88778b'][(row+col)%4]});
  }
  objects.push({kind:'capitalExit',id:'orvaneSouthExit',name:'South Gate · Pilgrim Road',...point(61,93),r:20,forceLabel:true,orvaneGate:'out'});
  objects.push({kind:'shrine',id:'confessionShrine',name:'Confession Shrine',...point(62,18),r:16,forceLabel:true,structureVariant:'holy'});
  return {mode:'saintOrvane',name:'Saint Orvane',regionId:'aureateMarches',actId:'act2',safeZone:true,width,height,tileSize:TILE,tiles,objects,enemies:[],drops:[],effects:[],combatEffects:[],spawn:point(61,90)};
}
