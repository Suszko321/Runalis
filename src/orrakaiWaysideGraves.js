import {TILE} from './data.js';
import {ACT1_LANDMARKS,makeObject,makeDecorObject} from './overworldUtils.js';

export const WAYSIDE_GRAVES = Object.freeze({
  id: 'orrakaiWaysideGraves',
  name: 'Orrakai Wayside Graves',
  tileX: ACT1_LANDMARKS.orrakaiWaysideGraves[0],
  tileY: ACT1_LANDMARKS.orrakaiWaysideGraves[1],
  description: 'A tended burial garden for Orrakai’s families and travellers who died far from home.'
});

export function isInsideWaysideGraves(x,y){
  const {tileX,tileY}=WAYSIDE_GRAVES;
  return x>=(tileX-9)*TILE&&x<(tileX+11)*TILE&&y>=(tileY-7)*TILE&&y<(tileY+5)*TILE;
}

// Coordinates are local to the discovery marker. Each wall span owns both its
// ground footprint and its visible stones, including the open south entrance.
const walls = [
  ['north',-9,-7,20,1], ['west',-9,-6,1,11],
  ['east-north',10,-6,1,5], ['east-south',10,1,1,4],
  ['south-west',-8,4,7,1], ['south-east',2,4,8,1]
];
export const WAYSIDE_BURIAL_PLOTS = [
  [-7,-5,'graveMarker',.88],[-4.4,-5,'memorialStone',.76],[-2.6,-4.7,'graveMarker',.72],
  [-6.8,-2.4,'memorialStone',.76],[-4.8,-2.3,'graveMarker',.94],[-2.8,-2.5,'freshGrave',.92],
  [-6.8,2,'graveMarker',.85],[-4.7,1.8,'freshGrave',.91],[-2.8,2.1,'graveMarker',.8],
  [3,-5,'graveMarker',.92],[5.2,-4.7,'memorialStone',.8],[7.7,-5.1,'graveMarker',.84],
  [3.1,-2.4,'freshGrave',.92],[5.4,-2,'graveMarker',.8],[7.8,-2.5,'memorialStone',.71],
  [3.2,2.1,'memorialStone',.74],[5.6,1.8,'freshGrave',.96],[8.2,2,'graveMarker',.83]
];

export function composeWaysideGraves(ctx, objects) {
  const {id,name,tileX,tileY} = WAYSIDE_GRAVES;
  const prop = (key,propType,x,y,extra={}) => makeDecorObject('worldDressing',`${id}-${key}`,name,tileX+x,tileY+y,{
    propType,interactable:false,hideLabel:true,...extra
  });
  const block = (x,y) => Object.assign(ctx.tiles[tileY+y][tileX+x],{authoredBlocker:true,passable:false});

  for (const [key,x,y,w,h] of walls) {
    for(let row=y;row<y+h;row++)for(let col=x;col<x+w;col++)block(col,row);
    if(h===1) {
      objects.push(prop(key,'continentWall',x+(w-1)/2,y+.26,{artWidth:w*TILE,artHeight:42,style:'frontier',drawRadius:380}));
    } else {
      // Short sections let the player's feet sort against the sides as they walk.
      for(let row=y;row<y+h;row+=2){
        const span=Math.min(2,y+h-row);
        objects.push(prop(`${key}-${row-y}`,'continentWall',x,row+span-.72,{
          artWidth:30,artHeight:span*TILE+10,style:'frontier',vertical:true,stoneCap:true
        }));
      }
    }
  }
  for(const [index,[x,y,type,scale]] of WAYSIDE_BURIAL_PLOTS.entries()){
    objects.push(prop(`plot-${index+1}`,type,x,y,{scale}));
    block(Math.round(x),Math.round(y));
  }
  block(0,-4);
  objects.push(
    prop('remembrance-stone','memorialStone',0,-4.1,{scale:1.85}),
    prop('west-offerings','candleCluster',-1.3,-3.7,{scale:.8}),
    prop('east-offerings','candleCluster',1.25,-3.7,{scale:.72}),
    prop('west-bench','bench',-7.2,.72,{scale:1.1}),
    prop('keeper-bench','bench',6.9,.2,{scale:1}),
    prop('keeper-supplies','woodPile',8.5,.35,{scale:.7}),
    prop('west-lantern','lantern',-2.1,4.75,{scale:.95,lanternFacing:1}),
    prop('east-lantern','lantern',2.1,4.75,{scale:.95,lanternFacing:-1}),
    prop('north-willow','continentWillow',5.8,-8.5,{artWidth:166,artHeight:152}),
    prop('east-willow','continentWillow',12.3,-2.5,{artWidth:156,artHeight:149}),
    prop('west-shrubs','herbPlanter',-7,3.6,{scale:1.05}),
    prop('east-shrubs','herbPlanter',7.4,3.8,{scale:1.08}),
    prop('north-shrub-west','shrub',-7.95,-6.3,{scale:.87}),
    prop('north-shrub-east','shrub',8.7,-6.25,{scale:.92}),
    prop('east-verge','shrub',11.9,4.2,{scale:1.15}),
    prop('east-verge-stones','smallBoulder',12.8,4.9,{scale:.85}),
    makeObject('signpost',`${id}-sign`,name,tileX+3,tileY+5.85,{
      r:16,talk:'Orrakai Wayside Graves. Leave the path clear for those who come to remember.'
    }),
    makeObject('poiMarker',`${id}-discovery`,name,tileX,tileY,{
      poiId:id,r:65,decorative:true,interactable:false,hideLabel:true
    }),
    makeObject('npc','merrenHoltGravekeeper','Merren Holt, Gravekeeper',tileX+5,tileY+.21,{
      npcId:'merrenHolt',dialogueId:'merrenHoltGraves',factionId:'orrakai',disposition:'friendly',
      role:'gravekeeper',stationary:true,r:15,bodyType:'male',hairStyle:'short',
      hair:'#a79a84',skin:'#ae8368',shirt:'#52614d',pants:'#4c4035',boots:'#332b25',dirX:-1,dirY:0
    })
  );
}
