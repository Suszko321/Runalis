// Mechanical export of the generated masters to the existing summon atlas.
// Sunken and Glacial each have a separately drawn row for every evolution.
const fs=require('node:fs');
const {createCanvas,loadImage}=require(process.env.RUNALIS_CANVAS_MODULE);
const source='assets/art/source/sea-nymph/sea-nymph-master.png';
const evolutionSources={sunken:'assets/art/source/sea-nymph/sunken-evolution-master.png',
  cryomancer:'assets/art/source/sea-nymph/glacial-evolution-master.png'};
const forms=process.argv.includes('--sunken')?['sunken']:process.argv.includes('--glacial')?['cryomancer']:['base','sunken','cryomancer'];
const heights=[64,75,86,97,108];

const {paletteOf,evolutionRows}=require('./summon-atlas-input.cjs');

(async()=>{
  for(const form of forms){
    const evolved=!!evolutionSources[form],rows=evolved?5:3;
    const image=await loadImage(evolutionSources[form]||source);
    const sourceCanvas=createCanvas(image.width,image.height),sc=sourceCanvas.getContext('2d');
    sc.drawImage(image,0,0);
    const pixels=evolved?sc.getImageData(0,0,image.width,image.height):null;
    const palette=evolved?paletteOf(pixels.data):null;
    // The generated master has uneven row gutters. Detect their transparent
    // boundaries rather than slicing through a crest or importing the next row.
    const stages=evolved?evolutionRows(pixels):null;
    const atlas=createCanvas(768,720),ctx=atlas.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    for(const [tier,height] of heights.entries()){
      const row=evolved?tier:0;
      const [top,bottom]=evolved?stages[row]:[Math.round(row*image.height/rows),Math.round((row+1)*image.height/rows)];
      const sourceRow=sc.getImageData(0,top,image.width,bottom-top);
      const stagePalette=palette||paletteOf(sourceRow.data),memo=new Map();
      // One registration and scale across all six poses in each evolution.
      let minX=Infinity,maxX=-1,minY=Infinity,maxY=-1;
      for(let y=0;y<sourceRow.height;y++)for(let x=0;x<image.width;x++){
        if(sourceRow.data[(y*image.width+x)*4+3]<128)continue;
        minX=Math.min(minX,x%(image.width/6));maxX=Math.max(maxX,x%(image.width/6));
        minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      }
      const scale=Math.min(height/(maxY-minY+1),108/(maxX-minX+1));
      const cellWidth=image.width/6;
      for(let frame=0;frame<6;frame++){
        const w=Math.round(cellWidth*scale),h=Math.round(sourceRow.height*scale);
        const native=createCanvas(w,h),nc=native.getContext('2d');nc.imageSmoothingEnabled=false;
        nc.drawImage(image,frame*cellWidth,top,cellWidth,sourceRow.height,0,0,w,h);
        const pixels=nc.getImageData(0,0,w,h),d=pixels.data;
        for(let i=0;i<d.length;i+=4){
          if(d[i+3]<128){d[i]=d[i+1]=d[i+2]=d[i+3]=0;continue;}
          const key=(d[i]<<16)|(d[i+1]<<8)|d[i+2];
          let colour=memo.get(key);
          if(!colour){let distance=Infinity;for(const rgb of stagePalette){const delta=rgb.reduce((sum,v,c)=>sum+(v-d[i+c])**2,0);if(delta<distance){distance=delta;colour=rgb;}}memo.set(key,colour);}
          d[i]=colour[0];d[i+1]=colour[1];d[i+2]=colour[2];d[i+3]=255;
        }
        nc.putImageData(pixels,0,0);
        ctx.drawImage(native,frame*128+Math.round(64-(minX+maxX+1)/2*scale),tier*144+132-Math.round((maxY+1)*scale));
      }
    }
    const output=`assets/art/sprites/waverider-nymph-${form}.png`;
    fs.writeFileSync(output,atlas.toBuffer('image/png'));
    console.log(`Packed ${output} (6 poses, 5 mastery stages, 32 colours)`);
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
