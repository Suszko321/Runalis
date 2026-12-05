// Mechanical export of generated pixel-art masters; no procedural anatomy.
// Six poses and five separately illustrated mastery stages per role.
const fs=require('node:fs');
const {createCanvas,loadImage}=require(process.env.RUNALIS_CANVAS_MODULE);
const {paletteOf,evolutionRows}=require('./summon-atlas-input.cjs');
const heights={golem:[56,58,60,62,66],fairy:[58,60,62,64,66],hunter:[42,44,46,48,50]};

(async()=>{
  for(const role of Object.keys(heights)){
    const image=await loadImage(`assets/art/source/fae-spirits/${role}-master.png`);
    const source=createCanvas(image.width,image.height),sc=source.getContext('2d');sc.drawImage(image,0,0);
    const pixels=sc.getImageData(0,0,image.width,image.height);
    const rows=evolutionRows(pixels,5),palette=paletteOf(pixels.data),cellWidth=image.width/6;
    const atlas=createCanvas(768,560),ctx=atlas.getContext('2d');ctx.imageSmoothingEnabled=false;
    for(const [tier,[top,bottom]] of rows.entries()){
      let left=Infinity,right=-1;
      for(let y=top;y<bottom;y++)for(let x=0;x<image.width;x++){
        if(pixels.data[(y*image.width+x)*4+3]<128)continue;
        left=Math.min(left,x%cellWidth);right=Math.max(right,x%cellWidth);
      }
      // One scale, root and horizontal registration for every pose in a row.
      const scale=Math.min(heights[role][tier]/(bottom-top),116/(right-left+1));
      const w=Math.round(cellWidth*scale),h=Math.round((bottom-top)*scale),memo=new Map();
      for(let pose=0;pose<6;pose++){
        const sprite=createCanvas(w,h),c=sprite.getContext('2d');c.imageSmoothingEnabled=false;
        c.drawImage(image,pose*cellWidth,top,cellWidth,bottom-top,0,0,w,h);
        const native=c.getImageData(0,0,w,h),d=native.data;
        for(let i=0;i<d.length;i+=4){
          if(d[i+3]<128){d[i]=d[i+1]=d[i+2]=d[i+3]=0;continue;}
          const key=(d[i]<<16)|(d[i+1]<<8)|d[i+2];let colour=memo.get(key);
          if(!colour){let distance=Infinity;for(const rgb of palette){const delta=rgb.reduce((n,v,k)=>n+(v-d[i+k])**2,0);if(delta<distance){distance=delta;colour=rgb;}}memo.set(key,colour);}
          [d[i],d[i+1],d[i+2],d[i+3]]=[...colour,255];
        }
        c.putImageData(native,0,0);
        ctx.drawImage(sprite,pose*128+Math.round(64-(left+right+1)/2*scale),tier*112+104-h);
      }
    }
    const output=`assets/art/sprites/fae-spirit-${role}.png`;
    fs.writeFileSync(output,atlas.toBuffer('image/png'));
    console.log(`Packed ${output}: 6 poses x 5 mastery stages; binary alpha, 32 colours`);
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
