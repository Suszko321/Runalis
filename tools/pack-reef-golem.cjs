// Mechanical exports of three generated six-row masters. Five rows are
// separately drawn parent evolutions; the sixth is the matching split fragment.
const fs=require('node:fs');
const {createCanvas,loadImage}=require(process.env.RUNALIS_CANVAS_MODULE);
const {paletteOf,evolutionRows}=require('./summon-atlas-input.cjs');
const forms=['base','sunken','cryomancer'];

(async()=>{
  for(const form of forms){
    const image=await loadImage(`assets/art/source/reef-golem/${form}-master.png`);
    const source=createCanvas(image.width,image.height),sc=source.getContext('2d');sc.drawImage(image,0,0);
    const pixels=sc.getImageData(0,0,image.width,image.height),rows=evolutionRows(pixels,6);
    const palette=paletteOf(pixels.data),cellWidth=image.width/6;
    const bounds=rows.map(([top,bottom])=>{
      let left=Infinity,right=-1;
      for(let y=top;y<bottom;y++)for(let x=0;x<image.width;x++){
        if(pixels.data[(y*image.width+x)*4+3]<128)continue;
        left=Math.min(left,x%cellWidth);right=Math.max(right,x%cellWidth);
      }
      return {top,bottom,left,right,height:bottom-top,width:right-left+1};
    });
    for(const kind of ['reef','fragment']){
      const stages=kind==='reef'?bounds.slice(0,5):Array(5).fill(bounds[5]);
      const heights=kind==='reef'?[56,67,78,89,100]:[38,46,54,62,70];
      // A common fit factor preserves monotonic growth even when an evolution
      // develops broader fins. All poses in a stage retain one registration.
      const maxAspect=Math.max(...stages.map(b=>b.width/b.height));
      const fit=Math.min(1,112/(heights[4]*maxAspect));
      const atlas=createCanvas(768,720),ctx=atlas.getContext('2d');ctx.imageSmoothingEnabled=false;
      for(const [tier,b] of stages.entries()){
        const scale=heights[tier]*fit/b.height;
        const w=Math.round(cellWidth*scale),h=Math.round(b.height*scale);
        const memo=new Map();
        for(let frame=0;frame<6;frame++){
          const sprite=createCanvas(w,h),c=sprite.getContext('2d');c.imageSmoothingEnabled=false;
          c.drawImage(image,frame*cellWidth,b.top,cellWidth,b.height,0,0,w,h);
          const native=c.getImageData(0,0,w,h),d=native.data;
          for(let i=0;i<d.length;i+=4){
            if(d[i+3]<128){d[i]=d[i+1]=d[i+2]=d[i+3]=0;continue;}
            const key=(d[i]<<16)|(d[i+1]<<8)|d[i+2];let colour=memo.get(key);
            if(!colour){let closest=Infinity;for(const rgb of palette){const distance=rgb.reduce((sum,v,c)=>sum+(v-d[i+c])**2,0);if(distance<closest){closest=distance;colour=rgb;}}memo.set(key,colour);}
            d[i]=colour[0];d[i+1]=colour[1];d[i+2]=colour[2];d[i+3]=255;
          }
          c.putImageData(native,0,0);
          ctx.drawImage(sprite,frame*128+Math.round(64-(b.left+b.right+1)/2*scale),tier*144+132-h);
        }
      }
      const output=`assets/art/sprites/waverider-${kind}-${form}.png`;
      fs.writeFileSync(output,atlas.toBuffer('image/png'));
      console.log(`Packed ${output}: 30 frames, 32 colours, native heights ${heights.map(h=>Math.round(h*fit)).join('/')}`);
    }
  }
  await require('./pack-reef-golem-walk.cjs').packReefWalkingFrames();
})().catch(error=>{console.error(error);process.exitCode=1;});
