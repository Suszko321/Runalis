// Decals and warnings share the terrain depth test. Their transparent
// margins must never enter the actor atlas or write to the depth buffer.
import {terrainEffects} from './solidEffects.js';
import {floorHeight} from './orbitCamera.js';
import {drawEncounterGround,drawEncounterTells} from './render.js';
import {getCombatTechniqueState} from './combatExpansion.js';
import {getSubclassCombatState} from './subclassCombat.js';
import {drawSubclassEntities} from './subclassArt.js';
import {drawTechniqueEntities,drawWorldEffects} from './combatVisualsRenderer.js';
import {GROUND_EFFECT_ROWS} from './persistentGroundArt.js';

// The world clock increments age and counts ttl down. The painters and
// trajectory functions use a duration. Keep this conversion view-local.
export function timedEffect(fx){
 return fx.age>0&&Number.isFinite(fx.ttl)?{...fx,ttl:fx.age+fx.ttl}:fx;
}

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
 const radius=416,resolution=256,cam={x:p.x-radius,y:p.y-radius,perspective:true};
 const ground=Object.create(w);
 for(const key of ['effects','combatEffects'])ground[key]=(w[key]||[]).filter(onGround).map(timedEffect);
 if(!r.ground){
  // Painters cull in world pixels before scaling. Read back only the
  // small occupied corner of this logical viewport.
  const surface=document.createElement('canvas');surface.width=surface.height=radius*2;
  r.ground=surface.getContext('2d',{willReadFrequently:true});r.ground.imageSmoothingEnabled=false;
 }
 if(!ground.effects.length&&!ground.combatEffects.length&&!(w.enemies||[]).some(e=>
   e.telegraph||e.boss||e.isBoss||e.veyreignAttack||e.batAttack)&&!w.dungeonState)return;
 const ctx=r.ground;
 ctx.clearRect(0,0,resolution,resolution);ctx.save();ctx.scale(resolution/(2*radius),resolution/(2*radius));
 drawWorldEffects(ctx,ground,cam,'behind');drawEncounterGround(ctx,w,cam,p);
 drawWorldEffects(ctx,ground,cam,'front');drawEncounterTells(ctx,w,cam);
 ctx.restore();
 terrainEffects(r.pass,w,ctx,p,radius,floorHeight,resolution);
}

// Isolate each actor's marks and afflictions before building their volumes.
export function drawAttachedEffects(ctx,p,cam,enemy=null){
 const technique=getCombatTechniqueState(p),sub=getSubclassCombatState(p);
 if(technique){
  const marks=enemy?(technique.marks||[]).filter(m=>m.enemy===enemy):[];
  let statuses=enemy?{}:technique.statuses||{};
  // Launched blades travel in world space, outside the actor's silhouette.
  const formation=statuses.oathBlades;
  if(formation)statuses={...statuses,oathBlades:{...formation,
   blades:formation.blades.filter(b=>b.phase==='orbit'||b.phase==='windup')}};
  if(!enemy||marks.length)drawTechniqueEntities(ctx,p,cam,performance.now()/1000,{
   statuses,marks
  });
 }
 if(!enemy){
  if(sub||p.buffs?.defense?.cryo)drawSubclassEntities(ctx,p,cam,sub&&{...sub,afflictions:[]});
 }else{
  const bundle=sub?.afflictions?.get(enemy);
  if(bundle)drawSubclassEntities(ctx,p,{...cam,enemyTarget:true},{afflictions:[[enemy,bundle]]});
 }
}
