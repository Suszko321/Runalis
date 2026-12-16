// A single world transform for terrain, named places, roads, saves and the map.
// The opening stays at its authored metre scale, with longer eastern journeys compressed.
import { CONTINENT_ROADS, CONTINENT_RIVERS } from '../src/continentDefinition.js';

export const project=([x,y])=>[Math.min(x-32,618)*1.45+Math.max(0,x-650)*.56,
  34+Math.min(y-42,68)+Math.max(0,y-110)*.74];
const sites={};
function site(id,name,theme,length,x,y,yaw=-90) {
  const [east,south]=project([x,y]);
  sites[id]={id,name,theme,length,east,south,yaw};
}
site('caravanWreck','Caravan Wreck','wreck',36,70,53);
site('ashenOrchard','Ashen Orchard','orchard',46,101,94);
site('bellwade','Bellwade','mill',50,231,100);
site('pilgrimCrossing','Pilgrim Crossing','bridge',32,262,100);
site('steamhall','Steamhall','harbour',58,282,25,0);
site('reedCut','Reed Cut','fen',20,258,65);
site('cinderQuay','Cinder Quay','fen',20,221,144);
site('lanternBank','Lantern Bank','fen',24,313,15);
site('lastwatch','Fort Lastwatch','fort',52,105,322,180);
site('ironMire','Iron Mire Road','fen',44,245,325);
site('brokenChapel','Broken Chapel','ruin',62,445,80);
site('watcherRidge','Hunter Camp','camp',50,369,190,180);
site('lastDawnKeep','Last Dawn Keep','fort',35,560,380,180);
site('eastwatch','Eastwatch','fort',24,648,399);
site('blackPinePass','Black Pine Pass','pine',42,715,209);
site('blackfenLanding','Blackfen Landing','fen',42,741,551);
site('saintOrvane','Saint Orvane','city',34,995.5,196,0);
site('lastStandBastion','Bastion of the Last Stand','fort',63,1478,484);
site('unfinishedHour','The Unfinished Hour','glass',63,2325,548);
site('choirRavine','Choir Ravine','ravine',38,2510,531);
site('tradeWard','Zarynth · Trade Ward','city',32,2728,440,0);
site('zarynth','Zarynth · Inner Ward','garden',48,2730,373,0);
site('records','Zarynth · Records Office','city',32,2650,369);
site('ossuaryGate','Ossuary of Forgotten Names','ruin',26,1822,645);
site('southGate','Lastwatch · South Gate','fort',23,105,383,180);
site('oldRoad','Old Blighted Road','pine',26,385,340,0);
site('ridgePass','Watcher Ridge','camp',30,495,360);
site('castleVeyr','Castle Veyr','fort',31,565,115,180);
site('sunmeal','Sunmeal Mill','mill',30,1045,313);
site('rushlight','Rushlight Ferry','fen',26,1792,723);
site('thirteenBells','Thirteen Bells','ruin',28,1375,145);
site('whiteSounding','White Sounding','camp',22,1784,331);
site('copperTide','Copper Tide','harbour',39,2479,507,0);
const roads=CONTINENT_ROADS.filter(r=>!['old-well-road','orrakai-south-approach','frontier-approach','expedition-road','wayside-graves-walk'].includes(r.id))
  .map(({id,name,points})=>({id,name,points:points.map(project)}));
roads.find(r=>r.id==='hollow-road').points.splice(0,4,[0,34],[15,35],[30,40]);
function trail(name,...points){roads.push({name,points:points.map(project)});}
trail('Caravan track',[49,52],[70,53],[88,73]);
trail('North pipe',[265,100],[282,59],[282,25],[313,15]);
trail('Hunter Camp approach',[380,151],[369,190],[398,214]);
trail('Western ward',[2728,440],[2730,373],[2650,369]);
trail('Ridge descent',[369,190],[430,300],[495,360]);
const rivers=CONTINENT_RIVERS.filter(r=>Array.isArray(r.points)).map(({name,points,width})=>({name,points:points.map(project),width:Math.min(9,width||4)}));
export const atlas={sites,roads,rivers};

