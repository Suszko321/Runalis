// Mechanical export of the generated 6-pose / 3-form master, matching the
// existing summon atlas contract. No simulation or renderer changes.
const fs=require('node:fs');
const {createCanvas,loadImage}=require(process.env.RUNALIS_CANVAS_MODULE);
const source='assets/art/source/sea-nymph/sea-nymph-master.png';
const forms=['base','sunken','cryomancer'];
const heights=[64,75,86,97,108];

// Weighted median-cut preserves the source's ramps while limiting each form to
// 32 colours. Output alpha is binary and all resampling is nearest-neighbour.
function paletteOf(data){
  const counts=new Map();
  for(let i=0;i<data.length;i+=4)if(data[i+3]>=128){
    const rgb=[data[i],data[i+1],data[i+2]].map(v=>Math.min(255,Math.round(v/8)*8));
    const key=rgb.join(',');const old=counts.get(key);
    if(old)old.n++;else counts.set(key,{rgb,n:1});
  }
  const boxes=[[...counts.values()]];
  const range=box=>[0,1,2].map(c=>Math.max(...box.map(p=>p.rgb[c]))-Math.min(...box.map(p=>p.rgb[c])));
  while(boxes.length<32){
    let index=-1,score=-1;
    for(let i=0;i<boxes.length;i++)if(boxes[i].length>1){
      const value=Math.max(...range(boxes[i]))*Math.sqrt(boxes[i].reduce((n,p)=>n+p.n,0));
      if(value>score){score=value;index=i;}
    }
    if(index<0)break;
    const box=boxes.splice(index,1)[0],r=range(box),channel=r.indexOf(Math.max(...r));
    box.sort((a,b)=>a.rgb[channel]-b.rgb[channel]);
    const total=box.reduce((n,p)=>n+p.n,0);let sum=0,cut=0;
    while(cut<box.length-1&&sum<total/2)sum+=box[cut++].n;
    boxes.push(box.slice(0,cut),box.slice(cut));
  }
  return boxes.map(box=>{const total=box.reduce((n,p)=>n+p.n,0);return [0,1,2].map(c=>Math.round(box.reduce((n,p)=>n+p.rgb[c]*p.n,0)/total));});
}

(async()=>{
  const image=await loadImage(source);
  const sourceCanvas=createCanvas(image.width,image.height),sc=sourceCanvas.getContext('2d');
  sc.drawImage(image,0,0);
  for(const [row,form] of forms.entries()){
    const top=Math.round(row*image.height/3),bottom=Math.round((row+1)*image.height/3);
    const sourceRow=sc.getImageData(0,top,image.width,bottom-top);
    const palette=paletteOf(sourceRow.data),memo=new Map();
    // Keep one scale and registration for the whole animation, never fit each
    // pose independently (which would make the face and tail jitter).
    let minX=Infinity,maxX=-1,minY=Infinity,maxY=-1;
    for(let y=0;y<sourceRow.height;y++)for(let x=0;x<image.width;x++){
      if(sourceRow.data[(y*image.width+x)*4+3]<128)continue;
      minX=Math.min(minX,x%(image.width/6));maxX=Math.max(maxX,x%(image.width/6));
      minY=Math.min(minY,y);maxY=Math.max(maxY,y);
    }
    const atlas=createCanvas(768,720),ctx=atlas.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    for(const [tier,height] of heights.entries()){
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
          if(!colour){let distance=Infinity;for(const rgb of palette){const delta=rgb.reduce((sum,v,c)=>sum+(v-d[i+c])**2,0);if(delta<distance){distance=delta;colour=rgb;}}memo.set(key,colour);}
          d[i]=colour[0];d[i+1]=colour[1];d[i+2]=colour[2];d[i+3]=255;
        }
        nc.putImageData(pixels,0,0);
        ctx.drawImage(native,frame*128+Math.round(64-(minX+maxX+1)/2*scale),tier*144+132-Math.round((maxY+1)*scale));
      }
    }
    const output=`assets/art/sprites/waverider-nymph-${form}.png`;
    fs.writeFileSync(output,atlas.toBuffer('image/png'));
    console.log(`Packed ${output} (6 poses, 5 mastery stages, ${palette.length} colours)`);
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
