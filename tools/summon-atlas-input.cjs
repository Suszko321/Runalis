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

function evolutionRows(pixels,expectedRows=5){
  const rows=[];let start=-1;
  for(let y=0;y<=pixels.height;y++){
    let occupied=false;
    if(y<pixels.height)for(let x=0;x<pixels.width;x++)if(pixels.data[(y*pixels.width+x)*4+3]>=128){occupied=true;break;}
    if(occupied&&start<0)start=y;
    if(!occupied&&start>=0){if(y-start>20)rows.push([start,y]);start=-1;}
  }
  if(rows.length!==expectedRows)throw Error(`Evolution master must contain ${expectedRows} separate rows, found ${rows.length}`);
  return rows;
}

module.exports={paletteOf,evolutionRows};
