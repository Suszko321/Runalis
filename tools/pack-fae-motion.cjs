// Export dedicated generated walk/flap drawings. Original idle/attack atlases
// remain untouched. Shared row scale and registration, hard alpha, old palette.
const fs=require('node:fs');
const {createCanvas,loadImage}=require(process.env.RUNALIS_CANVAS_MODULE);
const {paletteOf,evolutionRows}=require('./summon-atlas-input.cjs');
function canvasImage(image){const c=createCanvas(image.width,image.height),ctx=c.getContext('2d');ctx.drawImage(image,0,0);return {c,ctx,pixels:ctx.getImageData(0,0,c.width,c.height)};}
function bounds(data,width,height,x0=0,y0=0,w=width,h=height){
  let left=Infinity,right=-1,top=Infinity,bottom=-1;
  for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++)if(data[(y*width+x)*4+3]>=128){left=Math.min(left,x-x0);right=Math.max(right,x-x0);top=Math.min(top,y-y0);bottom=Math.max(bottom,y-y0);}
  return {left,right,top,bottom,width:right-left+1,height:bottom-top+1};
}
function register(cell,reference,b,role){
  const h=b.height,cx=(b.left+b.right)/2;
  const region=role==='hunter'?[cx+h*.05,b.top+h*.15,h*.4,h*.35]:[cx-h*.15,b.top+h*.2,h*.35,h*.35];
  const a=reference.getContext('2d').getImageData(0,0,128,112).data;
  const d=cell.getContext('2d').getImageData(0,0,128,112).data;
  let best=Infinity,offset=[0,0];
  for(let dy=-5;dy<=5;dy++)for(let dx=-7;dx<=7;dx++){
    let error=0;
    for(let y=Math.round(region[1]);y<region[1]+region[3];y++)for(let x=Math.round(region[0]);x<region[0]+region[2];x++){
      const i=(y*128+x)*4,j=((y-dy)*128+x-dx)*4;
      if(!a[i+3]&&!d[j+3])continue;
      error+=a[i+3]&&d[j+3]?[0,1,2].reduce((n,k)=>n+(a[i+k]-d[j+k])**2,0):60000;
    }
    error+=20*(dx*dx+dy*dy);
    if(error<best){best=error;offset=[dx,dy];}
  }
  const result=createCanvas(128,112);result.getContext('2d').drawImage(cell,...offset);return result;
}
function lockBody(cell,reference,b,role){
  const ctx=cell.getContext('2d'),pixels=ctx.getImageData(0,0,128,112),d=pixels.data;
  const a=reference.getContext('2d').getImageData(0,0,128,112).data;
  const h=b.height,cx=(b.left+b.right)/2;
  const locked=new Uint8Array(128*112);
  for(let y=0;y<112;y++)for(let x=0;x<128;x++){
    const q=(y-b.top)/h,n=(x-cx)/h;
    // Lock the approved grounded torso/head/arms; only the leg area changes.
    // The Fairy locks her crown, face, torso, hands and trailing skirt while
    // retaining the independently drawn wing silhouettes outside this mask.
    const body=role==='golem'?(q<.64||Math.abs(n)>.16+Math.max(0,q-.64)*.36):
      role==='hunter'?q<.64:
      q<.32?Math.abs(n)<.24:q<.5?n>-.12&&n<.24:q<.72?Math.abs(n)<.23:n>-.24&&n<.14;
    if(body){locked[y*128+x]=1;const i=(y*128+x)*4;for(let k=0;k<4;k++)d[i+k]=a[i+k];}
  }
  if(role==='fairy')for(let y=0;y<112;y++)for(let x=0;x<128;x++){
    // The master includes a detached sliver from a neighbouring open wing.
    // Keep only the current cell's plausible wing envelope around its hinge.
    if(Math.abs(x-cx)>h*.64)d[(y*128+x)*4+3]=0;
  }
  ctx.putImageData(pixels,0,0);
  // A neighbouring cell's isolated one-pixel flecks are not part of a sprite.
  const seen=new Uint8Array(128*112);
  for(let start=0;start<seen.length;start++)if(!seen[start]&&d[start*4+3]){
    const pending=[start],component=[];seen[start]=1;
    while(pending.length){const i=pending.pop();component.push(i);for(const j of [i%128?i-1:-1,i%128<127?i+1:-1,i-128,i+128])if(j>=0&&j<seen.length&&!seen[j]&&d[j*4+3]){seen[j]=1;pending.push(j);}}
    if(component.length<12)for(const i of component)if(!locked[i])d[i*4+3]=0;
  }
  ctx.putImageData(pixels,0,0);
}
(async()=>{
  for(const role of ['golem','hunter','fairy']){
    const kind=role==='fairy'?'flap':'walk',columns=role==='fairy'?6:8;
    const master=await loadImage(`assets/art/source/fae-spirits/${role}-${kind}-master.png`);
    const original=await loadImage(`assets/art/sprites/fae-spirit-${role}.png`);
    const {pixels:source}=canvasImage(master),{pixels:old}=canvasImage(original);
    const rows=evolutionRows(source,5),palette=paletteOf(old.data),memo=new Map();
    const atlas=createCanvas(columns*128,560),ctx=atlas.getContext('2d');ctx.imageSmoothingEnabled=false;
    for(const [tier,[top,bottom]] of rows.entries()){
      const cellWidth=master.width/columns;
      const b=bounds(source.data,source.width,source.height,0,top,Math.floor(cellWidth),bottom-top);
      const target=bounds(old.data,old.width,old.height,0,tier*112,128,112);
      const scale=target.height/b.height;
      let reference;
      for(let frame=0;frame<columns;frame++){
        const cell=createCanvas(128,112),c=cell.getContext('2d');c.imageSmoothingEnabled=false;
        c.drawImage(master,frame*cellWidth,top,cellWidth,bottom-top,
          Math.round((target.left+target.right)/2-(b.left+b.right)/2*scale),
          Math.round(target.top-b.top*scale),Math.round(cellWidth*scale),Math.round((bottom-top)*scale));
        const pixels=c.getImageData(0,0,128,112),d=pixels.data;
        for(let i=0;i<d.length;i+=4){
          if(d[i+3]<128){d[i]=d[i+1]=d[i+2]=d[i+3]=0;continue;}
          const key=(d[i]<<16)|(d[i+1]<<8)|d[i+2];let color=memo.get(key);
          if(!color){let distance=Infinity;for(const rgb of palette){const delta=rgb.reduce((n,v,k)=>n+(v-d[i+k])**2,0);if(delta<distance){distance=delta;color=rgb;}}memo.set(key,color);}
          [d[i],d[i+1],d[i+2],d[i+3]]=[...color,255];
        }
        c.putImageData(pixels,0,0);
        if(!reference){
          reference=createCanvas(128,112);
          reference.getContext('2d').drawImage(role==='fairy'?cell:original,0,role==='fairy'?0:tier*112,128,112,0,0,128,112);
        }
        const aligned=register(cell,reference,target,role);
        lockBody(aligned,reference,target,role);
        if(role==='golem'&&frame>=4){
          // The generated opposite contact was too similar to the lead leg.
          // Reflect only the drawn lower-leg region of the first half-cycle,
          // keeping the exact same torso, arms and hip attachments throughout.
          const legs=ctx.getImageData((frame-4)*128,tier*112,128,112).data;
          const c=aligned.getContext('2d'),p=c.getImageData(0,0,128,112),cx=(target.left+target.right)/2;
          for(let y=0;y<112;y++)for(let x=0;x<128;x++){
            const q=(y-target.top)/target.height,n=(x-cx)/target.height;
            if(q<.64||Math.abs(n)>.16+Math.max(0,q-.64)*.36)continue;
            const i=(y*128+x)*4,j=(y*128+Math.round(cx*2-x))*4;
            for(let k=0;k<4;k++)p.data[i+k]=legs[j+k];
          }
          c.putImageData(p,0,0);
        }
        ctx.drawImage(aligned,frame*128,tier*112);
      }
    }
    const file=`assets/art/sprites/fae-spirit-${role}-${kind}.png`;
    fs.writeFileSync(file,atlas.toBuffer('image/png'));console.log(file);
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
