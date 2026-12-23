import {TILE} from './data.js';

// The main road runs along the terrace. A second, planted lane descends
// between the rows. Keep random trunks and road furniture off both verges.
export const orchardGround=(x,y)=>x>=85&&x<=123&&y>=76&&y<=116;

// Retained actors and harvest nodes come from several older region layers.
// Move the real instances before reserving terrain or indexing streamed cells.
const positions={
 'auth-orchard-infirmary-hearth':[88,86],
 'auth-orchard-garden-resource':[113,81],
 wanderingHerbalist:[109,82],hollowPilgrim:[87,96],ashenOrchardCampfire:[111,96],
 'gravecap-5':[88,99],'bonePile-5':[116,79],'bonePile-6':[127,99],
 'exp-ash-fruit-orchard-0':[103,80],'exp-ash-fruit-orchard-1':[94,104],
 'exp-ash-fruit-orchard-2':[101,110],'exp-ash-fruit-orchard-3':[119,84],
 'exp-ash-fruit-orchard-4':[128,103],
 // The Keeper holds the open lower yard. Patrols start between the rows
 // and across the millrace, away from the clinic and the cellar landing.
 'ashWolf-ash-wolf-92-116-7':[87,117],ashenOrchardKeeper:[105,113],orchardRotBoar:[96,113],orchardLastDawnSaboteur:[130,107],
 'hollowling-orchard-hollowling-115-71-0':[96,107],
 'hollowling-orchard-hollowling-123-78-1':[107,118],
 'hollowling-orchard-hollowling-129-73-2':[126,109],
 'gravebound-gravebound-119-68-5':[134,77]
};
function locate(o,[x,y]){
 o.x=(x+.5)*TILE;
 o.y=(y+.5)*TILE;
}

export function composeOrchard(world){
 // Only the two farm crossings get plank decks. Keep the millrace and
 // bridge simulation intact, including the eastern trade road.
 for(let y=89;y<=106;y++)for(let x=118;x<=127;x++){
  const t=world.tiles[y]?.[x];
  if(t?.bridge)t.orchardDeck=true;
 }
 // Replace only the anonymous scattering of graves and dead trees.
 world.objects=world.objects.filter(o=>!(o.decorative&&/^(graveMarker|deadRoot)-\d/.test(o.id)&&
  orchardGround(o.x/TILE,o.y/TILE)));
 for(const o of [...world.objects,...world.enemies]){
  if(Object.hasOwn(positions,o.id))locate(o,positions[o.id]);
  if(o.id==='wanderingHerbalist')o.wanderRadiusTiles=.85;
 }
 function dress(id,propType,x,y,extra){
  const o={id:'echoryn-orchard-'+id,kind:'worldDressing',propType,interactable:false,
   decorative:true,hideLabel:true,...extra};
  locate(o,[x,y]);
  world.objects.push(o);
 }
 for(const [row,y] of [104,110,116].entries()){
  for(const [col,x] of [92,99,111].entries()){
   if(col===2&&row===2)continue; // Follow the curve of the millrace.
   dress(`row-${row}-${col}`,'diseasedOrchardTree',x,y,{scale:.86+((row*3+col*2)%5)*.065});
  }
 }
 dress('row-0-3','diseasedOrchardTree',116,106,{scale:.96});
 // Low split rails stop short of the western footpath and leave a broad
 // central opening. Paired lamps mark the turn from the through road.
 for(const x of [99,111])dress('rail-'+x,'fence',x,101,{length:4});
 for(const x of [102,108])dress('lamp-'+x,'lantern',x,101);
 for(const o of world.objects){
  if(o.poiId==='ashenOrchard'&&o.kind==='poiInvestigation')o.orchardArt=o.id;
  else if(o.id?.startsWith('echoryn-orchard-')||(o.id?.startsWith('orchard')&&o.kind==='townProp'))o.orchardArt=o.propType;
 }
}
