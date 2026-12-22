// A second texture carries flight and weapon effects. Keep danger zones,
// traps and targeting circles on the terrain. Sample each band at its
// actual walk height so steps don't swallow effects.
import {floorHeight} from './orbitCamera.js';
import {drawEncounterGround,drawEncounterTells} from './render.js';
import {drawWorldEffects,drawCombatProjectiles,drawAttackVisual,drawActionStateVisuals,drawChannelBeams} from './combatVisualsRenderer.js';

const airborne=new Set(['enemyProjectile','waveriderSummonBolt','projectileDissipate',
 'slash','heavySlash','weaponWindup','chargedRelease','hitSpark','enemyContactImpact',
 'necroticCast','necroticTrail','necroticImpact','necroticFade','vineWhip','thornbinderThornLash',
 'bloodLance','quickShot','markedArrow','fellhunterDaggers','fellhunterMarkedShot','classMeleeReach']);
function flying(fx){
 if(!fx||fx.layer==='ground')return false;
 if(fx.kind==='combatTechnique')return ['chain','tether','pressure','ray','ricochet','beam','host','angle','spear','urn','seed'].includes(fx.profile);
 return airborne.has(fx.kind);
}
function plane(batch,w,p,radius,lift,atlasSize){
 const {x,y}=p,step=32,span=2*radius;
 for(let j=-radius;j<radius;j+=step){
  const a=floorHeight(w,x,y+j)+lift,b=floorHeight(w,x,y+j+step)+lift;
  const v=(j+radius)/span,t=(j+radius+step)/span;
  const uv=510/atlasSize;
  batch.face([x-radius,y+j,a],[x+radius,y+j,a],[x+radius,y+j+step,b],[x-radius,y+j+step,b],
   0,v*uv,uv,t*uv,1.46,.89);
 }
}
export function paintCombat(game,r,stamp){
 const {world:w,player:p}=game,{pen,sheet,pass}=r;
 const radius=416,cam={x:p.x-radius,y:p.y-radius,perspective:true};
 const sky=[],ground=Object.create(w);
 for(const key of ['effects','combatEffects']){
  ground[key]=[];
  for(const fx of w[key]||[])(flying(fx)?sky:ground[key]).push(fx);
 }
 function begin(ctx){
  ctx.save();ctx.beginPath();ctx.rect(0,0,510,510);ctx.clip();ctx.scale(255/radius,255/radius);
 }
 begin(pen);
 drawWorldEffects(pen,ground,cam,'behind');drawEncounterGround(pen,w,cam,p);
 drawWorldEffects(pen,ground,cam,'front');drawEncounterTells(pen,w,cam);
 drawActionStateVisuals(pen,p,{...cam,groundOnly:true});
 pen.restore();
 plane(pass.batch(sheet),w,p,radius,1.4,sheet.width);

 if(!r.flight){
  const surface=document.createElement('canvas');surface.width=surface.height=512;
  r.flight=surface.getContext('2d');r.flight.imageSmoothingEnabled=false;
 }
 const air=r.flight;
 air.clearRect(0,0,512,512);
 begin(air);
 drawAttackVisual(air,p,cam);
 drawChannelBeams(air,p,cam);
 drawCombatProjectiles(air,p,cam,performance.now()/1000,stamp);
 drawWorldEffects(air,{effects:sky},cam,'front');
 drawWorldEffects(air,{effects:sky},cam,'behind');
 air.restore();
 plane(pass.batch(air.canvas),w,p,radius,30,air.canvas.width);
}
