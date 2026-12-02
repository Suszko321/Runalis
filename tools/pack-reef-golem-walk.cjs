// Append two generated passing-step poses. Original six cells remain intact.
const fs=require('node:fs');
const {createCanvas,loadImage}=require(process.env.RUNALIS_CANVAS_MODULE);
const {evolutionRows}=require('./summon-atlas-input.cjs');
const forms=['base','sunken','cryomancer'];

function bounds(pixels,startX,width,top,bottom){
  let left=Infinity,right=-1,minY=Infinity,maxY=-1;
  for(let y=top;y<bottom;y++)for(let x=startX;x<startX+width;x++){
    if(pixels.data[(y*pixels.width+x)*4+3]<128)continue;
    left=Math.min(left,x-startX);right=Math.max(right,x-startX);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
  }
  if(right<left)throw Error('Empty walking source or reference cell');
  return {left,right,top:minY,bottom:maxY,width:right-left+1,height:maxY-minY+1};
}

async function packReefWalkingFrames(){
  for(const form of forms){
    const image=await loadImage(`assets/art/source/reef-golem/${form}-walking-master.png`);
    const source=createCanvas(image.width,image.height),sc=source.getContext('2d');sc.drawImage(image,0,0);
    const pixels=sc.getImageData(0,0,image.width,image.height),rows=evolutionRows(pixels,6),cellWidth=image.width/2;
    for(const kind of ['reef','fragment']){
      const output=`assets/art/sprites/waverider-${kind}-${form}.png`,oldImage=await loadImage(output);
      if(![768,1024].includes(oldImage.width)||oldImage.height!==720)throw Error(`Unexpected atlas dimensions: ${output}`);
      const old=createCanvas(oldImage.width,720),oc=old.getContext('2d');oc.drawImage(oldImage,0,0);
      const original=oc.getImageData(0,0,old.width,720),colours=new Map();
      for(let y=0;y<720;y++)for(let x=0;x<768;x++){
        const at=(y*old.width+x)*4;if(!original.data[at+3])continue;
        const rgb=Array.from(original.data.slice(at,at+3));colours.set(rgb.join(','),rgb);
      }
      const palette=[...colours.values()],memo=new Map();
      const atlas=createCanvas(1024,720),ctx=atlas.getContext('2d');ctx.imageSmoothingEnabled=false;
      ctx.drawImage(oldImage,0,0,768,720,0,0,768,720);
      for(let tier=0;tier<5;tier++){
        const [top,bottom]=rows[kind==='fragment'?5:tier];
        const parts=[0,1].map(col=>bounds(pixels,col*cellWidth,cellWidth,top,bottom));
        const reference=bounds(original,0,128,tier*144,(tier+1)*144);
        // Generated columns can have unequal empty margins. Share the body
        // scale, but register each figure separately rather than treating those
        // margins as extra width and shrinking an entire passing pose.
        const scale=Math.min(reference.height/Math.max(...parts.map(p=>p.height)),112/Math.max(...parts.map(p=>p.width)));
        const w=Math.round(cellWidth*scale),h=Math.round((bottom-top)*scale);
        for(let col=0;col<2;col++){
          const part=parts[col];
          const dx=Math.round((reference.left+reference.right+1)/2-(part.left+part.right+1)/2*scale);
          const dy=reference.bottom+1-Math.round((part.bottom-top+1)*scale);
          const sprite=createCanvas(w,h),c=sprite.getContext('2d');c.imageSmoothingEnabled=false;
          c.drawImage(image,col*cellWidth,top,cellWidth,bottom-top,0,0,w,h);
          const native=c.getImageData(0,0,w,h),d=native.data;
          for(let i=0;i<d.length;i+=4){
            if(d[i+3]<128){d[i]=d[i+1]=d[i+2]=d[i+3]=0;continue;}
            const key=(d[i]<<16)|(d[i+1]<<8)|d[i+2];let colour=memo.get(key);
            if(!colour){let best=Infinity;for(const rgb of palette){const dist=rgb.reduce((n,v,k)=>n+(v-d[i+k])**2,0);if(dist<best){best=dist;colour=rgb;}}memo.set(key,colour);}
            d[i]=colour[0];d[i+1]=colour[1];d[i+2]=colour[2];d[i+3]=255;
          }
          c.putImageData(native,0,0);ctx.drawImage(sprite,(6+col)*128+dx,dy);
        }
      }
      fs.writeFileSync(output,atlas.toBuffer('image/png'));
      console.log(`Extended ${output}: eight columns, passing steps at 6 and 7, original six columns retained`);
    }
  }
}
module.exports={packReefWalkingFrames};
if(require.main===module)packReefWalkingFrames().catch(error=>{console.error(error);process.exitCode=1;});
