// Shared lighting for customized humans, enemy sheets and layered summons.
import {shade} from './highlandArt.js';

// The character customizer already creates a sheet for each combination of
// dyes and fitted clothes. Apply directional light once as its last step.
export function finishPixels(pixels,width,height){
 const {data,width:stride}=pixels;
 for(let i=0;i<data.length;i+=4){
  if(!data[i+3])continue;
  const x=(i/4)%width,y=Math.floor(i/4/stride)%height;
  const edge=(x&&!data[i-1])||(y&&!data[i-stride*4+3]);
  const rim=edge?17:0;
  const light=Math.min(1,Math.max(0,(x/width-.23)*.94+y/height*.62-.21));
  const luma=(data[i]*3+data[i+1]*6+data[i+2])*.1;
  const gain=1.08-light*.36;
  data[i]=(data[i]*.84+luma*.16)*gain+rim+4;
  data[i+1]=(data[i+1]*.84+luma*.16)*gain+rim*.66;
  data[i+2]=(data[i+2]*.86+luma*.14)*gain+rim*.38+light*8;
 }
}

const sheets=new WeakMap();
export function litSheet(source,w,h){
 if(sheets.has(source))return sheets.get(source);
 const canvas=document.createElement('canvas');
 canvas.width=source.width;canvas.height=source.height;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 c.drawImage(source,0,0);
 const pixels=c.getImageData(0,0,canvas.width,canvas.height);
 finishPixels(pixels,w,h);c.putImageData(pixels,0,0);
 sheets.set(source,canvas);
 return canvas;
}

export function figureShadow(ctx,x,y){
 if(ctx.runalisPoseAtlas)return;
 shade(ctx,x+9,y+2,28,8,.83);
 shade(ctx,x+21,y+7,20,5,.56);
}

const frames=new Map();
function frame(size){
 if(frames.has(size))return frames.get(size);
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=size;
 const c=canvas.getContext('2d');
 c.imageSmoothingEnabled=false;
 const foot=Math.round(size*.68);
 const wash=c.createLinearGradient(size*.5-27,foot-57,size*.5+18,foot-7);
 wash.addColorStop(0,'rgba(249,182,101,.16)');
 wash.addColorStop(.36,'rgba(137,85,57,.09)');
 wash.addColorStop(.7,'rgba(48,41,49,.23)');
 wash.addColorStop(1,'rgba(20,23,35,.36)');
 const result={c,foot,wash};
 frames.set(size,result);
 return result;
}

export function lightFigure(ctx,x,y,paint,size=192){
 if(typeof document==='undefined')return paint(ctx);
 const {c,foot,wash}=frame(size);
 const left=Math.round(x)-size/2,top=Math.round(y)-foot;
 c.clearRect(0,0,size,size);
 c.save();c.translate(-left,-top);
 let drawn;
 try{drawn=paint(c);}finally{c.restore();}
 if(drawn===false)return false;
 // A short cast shadow is made from the actual pose. All three passes
 // share a small reusable surface, with no pixel readback or CSS filters.
 if(!ctx.runalisPoseAtlas)shade(ctx,x+9,y+1,31,8,.8);
 c.save();
 c.globalCompositeOperation='source-atop';
 c.fillStyle=wash;c.fillRect(0,0,size,size);
 ctx.drawImage(c.canvas,left,top);
 if(ctx.runalisPoseAtlas){c.restore();return drawn;}
 c.globalCompositeOperation='source-in';
 c.fillStyle='#120f16';c.fillRect(0,0,size,size);
 ctx.save();
 ctx.translate(Math.round(x),Math.round(y));
 ctx.transform(.93,0,-.48,-.19,0,0);
 ctx.globalAlpha*=.45;
 ctx.drawImage(c.canvas,-size/2,-foot);
 ctx.restore();
 c.restore();
 return drawn;
}
