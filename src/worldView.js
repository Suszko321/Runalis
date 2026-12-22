// Orthographic view of the playfield. World coordinates, collision, and the
// minimap stay on the original tile grid. All values below are canvas pixels.
const a=.965,b=.175,c=-.385,d=.815,det=a*d-b*c;
const buffers=new WeakMap(),active=new WeakMap();

export function projectPoint(point,camera,width,height){
 const x=point.x-camera.x-width/2,y=point.y-camera.y-height/2;
 return {x:width/2+a*x+c*y,y:height/2+b*x+d*y};
}

export function worldPoint(x,y,camera,width,height){
 const dx=x-width/2,dy=y-height/2;
 return {x:camera.x+width/2+(d*dx-c*dy)/det,y:camera.y+height/2+(a*dy-b*dx)/det};
}

// At a map corner the projected position can fall outside a clamped camera.
// Permit just enough overscan to keep the party inside the panel.
export function frameFocus(camera,actor,w,h){
 const point=projectPoint(actor,camera,w,h);
 const mx=Math.min(74,w*.2),my=Math.min(92,h*.25);
 const dx=point.x-Math.max(mx,Math.min(w-mx,point.x));
 const dy=point.y-Math.max(my,Math.min(h-my,point.y));
 camera.x+=(d*dx-c*dy)/det;
 camera.y+=(a*dy-b*dx)/det;
 return camera;
}

export function viewPadding(w,h){
 // The inverse image of all four corners bounds the tile and object queries.
 return {x:Math.max(0,Math.ceil(((d*w-c*h)/det-w)/2)+2),
         y:Math.max(0,Math.ceil(((b*w+a*h)/det-h)/2)+2)};
}

// One reusable surface per output canvas, including split-screen panels.
// Only the visible rectangle is rasterized. The extra dimensions give all
// renderers the same world-space culling bounds without changing game state.
export function paintWorld(target,world,player,camera,options,draw){
 const {x=0,y=0,width:w,height:h}=options.viewport||target.canvas;
 const pad=viewPadding(w,h),width=w+2*pad.x,height=h+2*pad.y;
 let ctx=buffers.get(target);
 if(!ctx){
  const surface=document.createElement('canvas');
  surface.id=target.canvas.id;
  ctx=surface.getContext('2d');
  buffers.set(target,ctx);
 }
 if(ctx.canvas.width!==width)ctx.canvas.width=width;
 if(ctx.canvas.height!==height)ctx.canvas.height=height;
 ctx.save();
 ctx.clearRect(0,0,w,h);
 ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
 ctx.translate(w/2,h/2);
 ctx.transform(a,b,c,d,0,0);
 ctx.translate(-width/2,-height/2);
 active.set(ctx,{w,h,matrix:ctx.getTransform()});
 try{
  draw(ctx,world,player,{...camera,x:camera.x-pad.x,y:camera.y-pad.y},
   options.viewport?{...options,viewport:{x:0,y:0,width,height}}:options);
 }finally{
  active.delete(ctx);
  ctx.restore();
 }
 target.save();
 target.imageSmoothingEnabled=false;
 target.fillStyle='#131519';target.fillRect(x,y,w,h);
 target.drawImage(ctx.canvas,0,0,w,h,x,y,w,h);
 target.restore();
}

// Test the projected bounds of a north-west anchored world rectangle.
// Exclude the corners outside the rotated view from the tile cache.
export function inView(ctx,x,y,w,h){
 const view=active.get(ctx);
 if(!view)return true;
 const m=view.matrix;
 const left=m.a*x+m.c*y+m.e,top=m.b*x+m.d*y+m.f;
 return left+m.c*h<view.w&&left+m.a*w>0&&top<view.h&&top+m.b*w+m.d*h>0;
}

export function isProjected(ctx){return active.has(ctx);}

// Express a foot position on the upright plane of an arch. The aperture
// moves with the actor, including the sideways offset from the sloping lane.
export function gatePoint(ctx,actor,base){
 if(!active.has(ctx))return actor;
 const delta=actor.y+18-base;
 return {x:actor.x+c*delta/a,y:base+delta*det/a-18};
}

// Inverse projection of the vertical axis, for walls baked into ground chunks.
export function raiseCourse(ctx,base){
 ctx.transform(1,0,-c/det,a/det,c*base/det,base*(1-a/det));
}

// A wall keeps its lower edge on the street, but its posts rise vertically.
export function facePlane(ctx,base){
 if(!active.has(ctx))return;
 const m=ctx.getTransform();
 ctx.setTransform(m.a,m.b,0,1,m.e+m.c*base,m.f+(m.d-1)*base);
}

// Stand figures on the ground plane at the sprite's foot. Quantize only
// after projection to avoid a one-pixel shimmer as the camera moves.
export function upright(ctx,x,y,paint){
 if(!active.has(ctx))return paint();
 const m=ctx.getTransform();
 const dx=Math.round(m.a*x+m.c*y+m.e)-Math.round(x);
 const dy=Math.round(m.b*x+m.d*y+m.f)-Math.round(y);
 ctx.save();
 ctx.setTransform(1,0,0,1,dx,dy);
 try{return paint();}finally{ctx.restore();}
}
