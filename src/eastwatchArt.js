import {TILE} from './data.js';
import {scenery,glow} from './highlandArt.js';
import {drawOrrakaiWallArt} from './orrakaiRenderer.js';
import {EASTWATCH} from './eastwatchBorder.js';

export function queueEastwatchLayers(ctx,world,camera,layers){
  if(world.continentId!=='runalis')return;
  const {east,south,thickness,gateNorth,gateSouth}=EASTWATCH;
  const westX=east*TILE,southY=south*TILE,span=thickness*TILE,segment=4*TILE;
  const originX=camera.x,originY=camera.y;
  const right=originX+ctx.canvas.width,bottom=originY+ctx.canvas.height;
  const x=westX-originX,y=southY-originY;
  const queue=(sortY,drawActor)=>layers.push({sortY,drawActor});
  if(westX+span>originX-50&&westX<right+50){
    const north=gateNorth*TILE,sill=gateSouth*TILE;
    function curtain(start,end){
      const first=Math.max(start,start+Math.floor((originY-start)/segment)*segment);
      for(let step=first;step<Math.min(end,bottom+100);step+=segment){
        const size=Math.min(segment,end-step);
        const top=step-originY;
        queue(step+size,()=>drawCurtainSection(ctx,x,top,span,size,camera));
      }
    }
    curtain(0,north);
    curtain(sill,southY);
    if(sill>=originY-100&&north<=bottom+180){
      const gateTop=north-originY,gateBottom=sill-originY;
      queue(north,()=>drawGateTower(ctx,x-2,gateTop-48,span+4,48,camera));
      queue(sill+40,()=>drawGateTower(ctx,x-2,gateBottom,span+4,48,camera));
      queue(sill,()=>drawGateIronwork(ctx,x+1,gateTop,gateBottom,world.eastwatchOpen));
    }
  }
  if(southY+span>originY&&southY-84<bottom&&originX<westX+span){
    const first=Math.max(0,Math.floor((originX-60)/segment)*segment);
    for(let step=first;step<Math.min(westX+span,right+60);step+=segment){
      const left=step-originX;
      queue(southY+span,()=>{
        drawOrrakaiWallArt(ctx,left,y,segment,span-40,true,camera);
        drawOrrakaiWallArt(ctx,left,y+span-72,segment,72,false,camera);
      });
    }
  }
}

function drawCurtainSection(ctx,x,y,w,h,camera){
  drawOrrakaiWallArt(ctx,x+13,y,w-26,h,true,camera);
  ctx.fillStyle='#2c2a26';
  ctx.fillRect(x,y,13,h);
  ctx.fillRect(x+w-13,y,13,h);
  for(let step=0;step<h;step+=32){
    const depth=Math.min(22,h-step);
    for(const side of [0,w-18]){
      ctx.fillStyle='#49453e';ctx.fillRect(x+side,y+step,18,depth);
      ctx.fillStyle='#80796a';ctx.fillRect(x+side,y+step,16,Math.min(5,depth));
      ctx.fillStyle='#625d54';ctx.fillRect(x+side+1,y+step+3,3,Math.max(0,depth-5));
    }
  }
}

function drawGateTower(ctx,x,y,w,h,camera){
  drawOrrakaiWallArt(ctx,x,y-53,w,98,false,camera);
  drawCurtainSection(ctx,x,y-59,w,h,camera);
  ctx.fillStyle='#272725';
  for(let merlon=6;merlon<w-10;merlon+=25)ctx.fillRect(x+merlon,y-65,15,12);
  ctx.fillStyle='#756e61';
  for(let merlon=6;merlon<w-10;merlon+=25)ctx.fillRect(x+merlon,y-65,15,4);
  const pole=x+w*.58;
  if(scenery(ctx,'standard',pole,y+37,40,83)){
    glow(ctx,x+13,y+6,70,.35);
    return;
  }
  ctx.fillStyle='#231e1c';ctx.fillRect(pole-16,y-10,34,5);
  ctx.fillStyle='#512f35';ctx.fillRect(pole-13,y-5,28,39);
  ctx.fillStyle='#926751';ctx.fillRect(pole-12,y-5,2,35);
  ctx.fillStyle='#b69758';ctx.fillRect(pole,y+3,3,20);ctx.fillRect(pole-7,y+10,17,3);
}

function drawGateIronwork(ctx,x,top,bottom,open){
  const length=bottom-top;
  const box=(color,dx,dy,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x+dx,top+dy,w,h);};
  box('rgba(25,23,22,.2)',0,2,102,length-4);
  for(let y=10;y<length-5;y+=22){
    box('#857b69',3,y,102,4);
    box('#aea28b',4,y,100,1);
  }
  if(!open){
    box('#2a2522',6,0,30,length);
    box('#473b32',10,0,22,length);
    for(let y=5;y<length;y+=13){
      box('#222221',3,y,36,5);
      box('#665d4d',8,y,26,2);
      box('#a39778',11,y,3,2);
    }
    box('#252321',9,0,7,length);
    box('#50483c',11,0,2,length);
    box('#292522',32,0,7,length);
    box('#6d6251',36,0,2,length);
    box('#2c211b',12,length/2-9,24,18);
    box('#a08149',19,length/2-4,11,9);
    box('#2f2b25',23,length/2-2,3,5);
    return;
  }
  // Each iron-bound leaf folds against its gatehouse.
  for(const y of [1,length-13]){
    box('#282725',3,y,79,12);
    box('#5e4b3a',5,y+2,72,6);
    for(let x=9;x<75;x+=10)box('#a29679',x,y+3,3,3);
  }
}
