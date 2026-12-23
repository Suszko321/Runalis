// Preserve the game's authored animation frames, including subclass palettes,
// and give their pixels world positions. These surfaces never face the camera.
// A pulse expands over a curved front, a projectile wraps around its path.
import {drawStormPetal} from './petalStormArt.js';
import {drawEffect,drawProjectilePose,drawTechniqueFlights} from './combatVisualsRenderer.js';
import {drawSubclassFlights} from './subclassArt.js';

const atlases=new WeakMap(),size=1024,cell=128,columns=size/cell;
export function skillArt(pass,floor,now){
 let pages=atlases.get(pass);
 if(!pages)atlases.set(pass,pages=[]);
 let slot=0;
 function texture(x,y,r,paint){
  const index=slot++,page=Math.floor(index/(columns*columns));
  let ctx=pages[page];
  if(!ctx){
   const image=document.createElement('canvas');image.width=image.height=size;
   pages[page]=ctx=image.getContext('2d');ctx.imageSmoothingEnabled=false;
  }
  const batch=pass.batch(ctx.canvas);batch.effects=true;batch.livePoses=true;
  const left=index%columns*cell,top=Math.floor(index/columns)%columns*cell;
  ctx.clearRect(left,top,cell,cell);
  ctx.save();ctx.translate(left+cell/2,top+cell/2);
  ctx.beginPath();ctx.rect(1-cell/2,1-cell/2,cell-2,cell-2);ctx.clip();
  ctx.scale(cell/(2*r),cell/(2*r));ctx.translate(-r,-r);
  paint(ctx,{x:x-r,y:y-r,perspective:true});
  ctx.restore();
  return (a,b,c,d,u,v,U,V,opacity=1)=>{
   batch.face(a,b,c,d,(left+u*cell)/size,(top+v*cell)/size,
    (left+U*cell)/size,(top+V*cell)/size,1.43,opacity);
  };
 }
 // Bend the native animation around its source. The outer edge stays on
 // the targeted radius and the peak travels with the expanding wave.
 function pulse(x,y,r,height,amplitude,t,paint){
  const face=texture(x,y,r,paint);
  const count=r>90?14:10;
  let prev;
  for(let j=0;j<=count;j++){
   const row=[],v=j/count;
   for(let i=0;i<=count;i++){
    const u=i/count,dx=2*u-1,dy=2*v-1;
    const d=Math.hypot(dx,dy);
    const crest=Math.max(0,1-Math.abs(d-.52*t)*1.42);
    const X=x+dx*r,Y=y+dy*r;
    const h=height+amplitude*crest+dy*Math.min(height*.67,19);
    row.push([X,Y,floor(X,Y)+h]);
    if(i&&j)face(prev[i-1],prev[i],row[i],row[i-1],(i-1)/count,(j-1)/count,u,v,.78);
   }
   prev=row;
  }
 }
 const petals=new Map();
 // Each petal follows the two counter-rotating layers of the original
 // animation. Fold the two halves along their midrib as they tumble.
 function petal(x,y,z,a,size,shape,bright,fade){
  const key=shape+(bright?4:0);
  if(!petals.has(key))petals.set(key,texture(0,0,8,ctx=>drawStormPetal(ctx,8,8,shape,bright,2)));
  const draw=petals.get(key);
  z+=floor(x,y);
  const cos=Math.cos(a),sin=Math.sin(a);
  const vertex=(side,l)=>{
   const u=side*size*3,v=l*size*3;
   const h=Math.abs(u)*.44+v*.43;
   return [x+u*cos-v*sin,y+u*sin+v*cos,z+h];
  };
  for(const s of [-1,0]){
   draw(vertex(s,-1),vertex(s+1,-1),vertex(s+1,1),vertex(s,1),
    (s+1)/2,0,(s+2)/2,1,fade);
  }
 }
 function effect(fx){
  const t=Math.min(1,(fx.age||0)/(fx.ttl||.4));
  const {x,y}=fx.stormVisual?.owner||fx.mantleVisual?.owner||fx;
  if(fx.geometry==='petalStorm'&&fx.stormVisual){
   const particles=[];
   const r=fx.stormVisual.radius+12;
   pulse(x,y,r,1.6,0,t,(ctx,cam)=>drawEffect(ctx,fx,{...cam,stormPetal:(...args)=>particles.push(args)}));
   // The source layer must finish painting before we reuse its atlas.
   for(const args of particles)petal(...args);
   return;
  }
  const release=fx.kind==='abilityPresentation';
  const impact=fx.phase==='impact'||fx.geometry==='impact'||fx.kind==='enemyContactImpact';
  const r=release?Math.min(110,Math.max(56,(fx.radius||32)*1.6)):
    Math.min(510,Math.max(65,(fx.radius||0)*1.28,(fx.range||0)+12,
    Math.hypot((fx.endX??x)-x,(fx.endY??y)-y)+16));
  const low=fx.layer==='behind'||fx.layer==='ground'||fx.phase==='landing';
  const h=low?2:impact?17:release?20:10;
  pulse(x,y,r,h,low?13:impact?22:32,t,(ctx,cam)=>drawEffect(ctx,fx,cam));
 }
 function missile(o,type){
  let {x,y}=o,dir=Math.atan2(o.aim?.y??o.dirY??o.vy??0,o.aim?.x??o.dirX??o.vx??1);
  if(type==='enemy'&&Number.isFinite(o.targetX+o.targetY)){
   // Enemy events store the launch point. Centre the texture cell on
   // the moving head, using drawEnemyProjectileEffect's easing curve.
   const dx=o.targetX-x,dy=o.targetY-y;
   const t=1-(1-Math.min(1,(o.age||0)/(o.ttl||.3)))**3;
   x+=dx*t;y+=dy*t;dir=Math.atan2(dy,dx);
  }
  const z=floor(x,y)+32+((o.barrageIndex||0)%3)*4;
  const r=48,cos=Math.cos(dir),sin=Math.sin(dir);
  const face=texture(x,y,r,(ctx,cam)=>{
   // Unrotate the painted flight path before mapping it along the 3D axis.
   ctx.translate(r,r);ctx.rotate(-dir);ctx.translate(-r,-r);
   if(type==='technique'||type==='seed'){
    drawTechniqueFlights(ctx,{projectiles:type==='technique'?[o]:[],swarm:type==='seed'?[o]:[]},cam,now);
   }else if(type==='subclass'||type==='spirit'){
    drawSubclassFlights(ctx,{shots:type==='subclass'?[o]:[],urns:[],spirits:type==='spirit'?[o]:[]},cam);
   }else if(type==='enemy')drawEffect(ctx,o,cam);
   else drawProjectilePose(ctx,o,r,r);
  });
  const curve=(u,v,side)=>{
   const d=r*(u*2-1),across=r*(v*2-1);
   const h=side*Math.max(.2,1-Math.abs(across)/18)*(1+5*Math.max(0,1-Math.abs(d)/26));
   return [x+d*cos-across*sin,y+d*sin+across*cos,z+h+across*.48];
  };
  for(const side of [-1,1])for(let i=0;i<8;i++)for(let j=0;j<8;j++){
   const u=i/8,v=j/8,U=u+.125,V=v+.125;
   face(curve(u,v,side),curve(U,v,side),curve(U,V,side),curve(u,V,side),u,v,U,V,.83);
  }
 }
 function finish(){
  const used=Math.ceil(slot/(columns*columns));
  while(pages.length>Math.max(1,used))pass.release(pages.pop().canvas);
 }
 return {effect,missile,finish};
}
