// Consume the authored animation as a changing silhouette and palette.
// There are no camera-facing quads or texture coordinates in this path.
import {drawAttachedEffects} from './perspectiveCombat.js';
import {drawActionStateVisuals,drawSummonSupportVisuals,drawEffect,drawProjectilePose,drawTechniqueFlights} from './combatVisualsRenderer.js';
import {drawSubclassFlights} from './subclassArt.js';
import {drawStormPetal} from './petalStormArt.js';
import {drawOathBlades} from './oathbladeArt.js';
import {solids,colorRuns} from './solidEffects.js';

const scratch=new WeakMap();
const shields=new Set(['shield','ward','bubbleWard','haloAegis','roseMantle','guard','aegis']);
const linear=new Set([
 'classMeleeReach','quickShot','markedArrow','fellhunterDaggers','fellhunterMarkedShot','fellhunterGrapple','beam','line','lash']);
export function skillArt(pass,floor,now,ground=floor,ceilingAt=()=>Infinity){
 let ctx=scratch.get(pass);
 if(!ctx){
  // Native painters cull against their logical coordinates before the
  // sampling transform. Leave room for a long-range effect's centre.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=640;
  ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;
  scratch.set(pass,ctx);
 }
 const solid=solids(pass);
 function sample(x,y,r,n,paint){
  ctx.clearRect(0,0,n,n);ctx.save();
  ctx.scale(n/(2*r),n/(2*r));
  paint(ctx,{x:x-r,y:y-r,perspective:true});
  ctx.restore();
 }
 function uprightColumn(x,y,paint,alpha){
  // The native shaft rises up to 150 pixels plus the mace at its tip.
  // Keep the seal in the horizontal sample and extrude the shaft vertically.
  const base=ground(x,y),n=88,foot=82,unit=2;
  ctx.clearRect(0,0,n,n);ctx.save();ctx.scale(1/unit,1/unit);
  ctx.globalAlpha=alpha;paint(ctx,n*unit/2,foot*unit);ctx.restore();
  const scale=Math.min(1,(ceilingAt(x,y)-base-5)/(foot*unit));
  colorRuns(ctx,n,3,(u,v,len,r,g,b,a)=>{
   const h=(foot-n/2-v)*unit;
   if(h>0)solid(x+u*unit,y,base+h*scale,len*unit,6,unit*scale,1,0,r,g,b,a*.61);
  });
 }
 const petals=new Map();
 function petal(x,y,h,a,size,shape,bright,fade){
  const key=shape+(bright?4:0);
  if(!petals.has(key)){
   ctx.clearRect(0,0,6,6);
   drawStormPetal(ctx,3,3,shape,bright,1);
   const cells=[];
   colorRuns(ctx,6,1,(...args)=>cells.push(args));
   petals.set(key,cells);
  }
  const cos=Math.cos(a),sin=Math.sin(a),z=ground(x,y)+h;
  // Fold the paired lobes across the midrib, then tumble around the stem.
  const pitch=Math.sin(a*1.23),flat=Math.sqrt(1-.82*pitch*pitch);
  for(const [u,v,,r,g,b] of petals.get(key)){
   const l=u*size,d=v*size*flat;
   solid(x+l*cos-d*sin,y+l*sin+d*cos,z+v*size*pitch+Math.abs(l)*.44,
    size,size,size*.72,cos,sin,r,g,b,.88*fade,Math.sign(l)*size*.18);
  }
 }
 function effect(fx){
  const t=Math.min(1,(fx.age||0)/(fx.ttl||.5));
  const {x,y}=fx.stormVisual?.owner||fx.mantleVisual?.owner||fx;
  const particles=[],storm=fx.geometry==='petalStorm'&&fx.stormVisual;
  const release=fx.kind==='abilityPresentation',impact=fx.phase==='impact'||fx.geometry==='impact'||fx.kind==='enemyContactImpact';
  const ward=shields.has(fx.kind)||shields.has(fx.geometry);
  const path=linear.has(fx.kind)||linear.has(fx.geometry);
  const low=fx.layer==='behind'||fx.layer==='ground'||fx.phase==='landing'||storm;
  const reach=Math.hypot((fx.endX??fx.targetX??x)-x,(fx.endY??fx.targetY??y)-y);
  const radius=storm?storm.radius+13:release?Math.min(105,Math.max(49,(fx.radius||32)*1.58)):
   Math.min(610,Math.max(53,(fx.radius||0)*1.24,(fx.range||0)+14,reach+16));
  // A release can extend past the damage radius. Leave room at BOTH ends
  // of a travelled stroke, without downsampling the original pixel art.
  const landing=fx.geometry==='leap'||fx.geometry==='dash'||fx.kind==='oathkeeperDivineLeap';
  const extent=Math.max(72,landing?Math.max(reach,fx.range||0)+64:0,fx.profile==='vault'?(fx.range||120)+12:0);
  const cells=radius>179?112:radius>79?72:48,unit=radius*2/cells;
  const n=cells+2*Math.max(0,Math.ceil((Math.min(610,extent)-radius)/unit)),r=n*unit/2;
  let column;
  sample(x,y,r,n,(c,cam)=>{
   if(storm)cam.stormPetal=(...args)=>particles.push(args);
   cam.oathColumn=(paint,alpha)=>{column={paint,alpha};};
   drawEffect(c,fx,cam);
  });
  const dx=fx.dirX??1,dy=fx.dirY??0,phase=t*Math.PI;
  colorRuns(ctx,n,ward?2:4,(i,j,len,R,G,B,alpha)=>{
   const u=i*unit,v=j*unit,rad=Math.hypot(u,v);
   const size=Math.min(7,unit),luma=(R+G+B)/3;
   const X=x+u,Y=y+v;
   let z,height,opacity=alpha*.61;
   if(ward){
    // Full ribs around the owner. The centre remains optically open.
    const turn=Math.atan2(v,u),distance=Math.min(41,Math.max(20,rad));
    const h=33+24*Math.sin(rad*.14+turn*2+phase);
    const rr=distance*Math.sqrt(1-((h-33)/34)**2);
    solid(x+rr*Math.cos(turn),y+rr*Math.sin(turn),ground(x,y)+h,
     size*1.3,len*unit,size*2.4,Math.cos(turn),Math.sin(turn),R,G,B,alpha*.27);
    return;
   }else if(path){
    const d=u*dx+v*dy;
    height=size*(1.22+luma);
    z=33+Math.sin(d*.05-phase*2)*5+Math.min(9,Math.abs(v*dx-u*dy)*.28);
   }else if(low){
    height=storm?2:2+alpha*9;
    z=height*.5+1.3;
   }else{
    // Pull individual occupied runs into the air. Releases converge at
    // the hands, contacts expand around the target in all three axes.
    const azimuth=Math.atan2(v,u);
    const spread=Math.min(27,rad*(impact?.74:.52));
    z=(impact?27:release?35:22)+Math.sin(azimuth*2+rad*.16+phase)*spread+
     (luma-.45)*9+Math.sin(phase)*7;
    height=size*(1.1+alpha*1.25);
   }
   solid(X,Y,(path?floor:ground)(X,Y)+Math.max(z,height*.5+.5),unit*len,size,height,1,0,R,G,B,opacity,
    low?0:Math.min(3,len*.46)*Math.cos(phase+v*.12));
  });
  if(column)uprightColumn(x,y,column.paint,column.alpha);
  for(const args of particles)petal(...args);
 }
 function missile(o,type,formation){
  let {x,y}=o,dir=Math.atan2(o.aim?.y??o.dirY??o.vy??0,o.aim?.x??o.dirX??o.vx??1);
  if(type==='enemy'&&Number.isFinite(o.targetX+o.targetY)){
   const dx=o.targetX-x,dy=o.targetY-y;
   const t=1-(1-Math.min(1,(o.age||0)/(o.ttl||.3)))**3;
   x+=dx*t;y+=dy*t;dir=Math.atan2(dy,dx);
  }
  const z=floor(x,y)+32+((o.barrageIndex||0)%3)*4;
  const r=48,n=48,cos=Math.cos(dir),sin=Math.sin(dir);
  sample(x,y,r,n,(c,cam)=>{
   c.translate(r,r);c.rotate(-dir);c.translate(-r,-r);
   if(type==='oathBlade'){
    drawOathBlades(c,{...formation,blades:[o]},cam,now);
   }else if(type==='technique'||type==='seed'){
    drawTechniqueFlights(c,{projectiles:type==='technique'?[o]:[],swarm:type==='seed'?[o]:[]},cam,now);
   }else if(type==='subclass'||type==='spirit'){
    drawSubclassFlights(c,{shots:type==='subclass'?[o]:[],urns:[],spirits:type==='spirit'?[o]:[]},cam);
   }else if(type==='enemy')drawEffect(c,o,cam);
   else drawProjectilePose(c,o,r,r);
  });
  // Use the actual outline at each station along the missile to form
  // rounded sections. Thin fletching, arrowheads and trails keep their widths.
  const radius=new Float32Array(n);
  const runs=[];
  colorRuns(ctx,n,3,(u,v,len,...rgba)=>{
   const index=Math.floor(u+n/2);
   radius[index]=Math.max(radius[index],Math.abs(v)+.5);
   runs.push([u,v,len,index,...rgba]);
  });
  for(const [u,v,len,index,R,G,B,alpha] of runs){
   const l=u*2,d=v*2,rad=radius[index];
   const h=2+Math.min(13,2.12*Math.sqrt(rad*rad-v*v));
   solid(x+l*cos-d*sin,y+l*sin+d*cos,z+d*.14,len*2,2.04,h,cos,sin,R,G,B,alpha*.81);
  }
 }
 function body(p,o,kind){
  const {x,y}=o,dir=Math.atan2(o.dirY||0,o.dirX??1),dx=Math.cos(dir),dy=Math.sin(dir);
  // The painter's origin is 18px above the feet. Move the feet down by
  // a quarter of the sample so raised blades and halo tips have headroom.
  const z=ground(x,y),n=o===p?84:72,unit=7/3,r=n*unit/2,shift=n/4;
  sample(x,y,r,n,(c,cam)=>{
   cam.y+=18-shift*unit;
   if(kind==='summon')drawSummonSupportVisuals(c,o,cam);
   else{
    if(o===p)drawActionStateVisuals(c,p,cam);
    drawAttachedEffects(c,p,cam,o===p?null:o);
   }
  });
  // Reconstruct around a standing actor. Paired sides of the body carry
  // the ward, while a blocking stance holds its shield ahead of the grip.
  const guard=o===p&&p.actionState?.blocking;
  // Fit the overhead portion in low crypts without moving hand effects.
  const head=70,room=ceilingAt(x,y)-z-head-4;
  const fit=Math.min(1,room/((n/2+shift)*unit-head));
  colorRuns(ctx,n,3,(i,j,len,R,G,B,a)=>{
   const across=i*unit,rise=Math.max(1,(shift-j)*unit);
   const h=rise>head?head+(rise-head)*fit:rise;
   const offset=guard?23:Math.sqrt(Math.max(8,28**2-across**2-(h-28)**2*.43));
   for(const d of guard?[offset]:[offset,-offset]){
    solid(x+dx*d-dy*across,y+dy*d+dx*across,z+h,len*unit,3,rise>head?unit*fit:unit,-dy,dx,R,G,B,a*(guard?.58:.31));
   }
  });
 }
 return {effect,missile,body};
}
