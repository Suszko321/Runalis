// Decals and warnings share the terrain depth test. Their transparent
// margins must never enter the actor atlas or write to the depth buffer.
import {floorHeight} from './orbitCamera.js';
import {drawEncounterGround,drawEncounterTells} from './render.js';
import {getCombatTechniqueState} from './combatExpansion.js';
import {getSubclassCombatState} from './subclassCombat.js';
import {drawSubclassEntities} from './subclassArt.js';
import {drawTechniqueEntities,drawWorldEffects} from './combatVisualsRenderer.js';
import {GROUND_EFFECT_ROWS} from './persistentGroundArt.js';

export function onGround(fx){
 if(!fx)return false;
 if(fx.kind==='combatTechnique'&&fx.profile==='maelstrom')return false;
 return GROUND_EFFECT_ROWS[fx.kind]!==undefined||fx.layer==='ground'||fx.layer==='warning'||
  fx.kind==='lastwatchWarning'||fx.kind==='lastwatchDemonstration'||fx.bellwadeHazard||
  fx.kind==='bossTelegraph'||fx.kind==='enemyTelegraph'||
  (fx.layer==='behind'&&!fx.abilityId&&!fx.geometry&&!fx.profile&&fx.kind!=='thornbinderForm');
}

export function paintCombat(game,r){
 const {world:w,player:p}=game;
 const radius=416,cam={x:p.x-radius,y:p.y-radius,perspective:true};
 const ground=Object.create(w);
 for(const key of ['effects','combatEffects'])ground[key]=(w[key]||[]).filter(onGround);
 if(!r.ground){
  const surface=document.createElement('canvas');surface.width=surface.height=512;
  r.ground=surface.getContext('2d');r.ground.imageSmoothingEnabled=false;
 }
 const ctx=r.ground;
 ctx.clearRect(0,0,512,512);ctx.save();ctx.scale(256/radius,256/radius);
 drawWorldEffects(ctx,ground,cam,'behind');drawEncounterGround(ctx,w,cam,p);
 drawWorldEffects(ctx,ground,cam,'front');drawEncounterTells(ctx,w,cam);
 ctx.restore();
 const batch=r.pass.batch(ctx.canvas);
 batch.effects=true;
 const {x,y}=p,step=32,span=2*radius;
 for(let j=-radius;j<radius;j+=step){
  const a=floorHeight(w,x,y+j)+1.4,b=floorHeight(w,x,y+j+step)+1.4;
  batch.face([x-radius,y+j,a],[x+radius,y+j,a],[x+radius,y+j+step,b],[x-radius,y+j+step,b],
   0,(j+radius)/span,1,(j+radius+step)/span,1.46,.89);
 }
}

// Status pips, marks and afflictions belong to their specific actor, never
// to the terrain. Restrict each draw to the actor's clipped atlas cell.
export function drawAttachedEffects(ctx,p,cam,enemy=null){
 const technique=getCombatTechniqueState(p),sub=getSubclassCombatState(p);
 if(technique){
  const marks=enemy?(technique.marks||[]).filter(m=>m.enemy===enemy):[];
  if(!enemy||marks.length)drawTechniqueEntities(ctx,p,cam,performance.now()/1000,{
   statuses:enemy?{}:technique.statuses||{},marks
  });
 }
 if(!enemy){
  if(sub||p.buffs?.defense?.cryo)drawSubclassEntities(ctx,p,cam,sub&&{...sub,afflictions:[]});
 }else{
  const bundle=sub?.afflictions?.get(enemy);
  if(bundle)drawSubclassEntities(ctx,p,{...cam,enemyTarget:true},{afflictions:[[enemy,bundle]]});
 }
}
