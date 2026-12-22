import {material,scenery,shade,surfaceRect,glow} from './highlandArt.js';

export const landmarkRects={
  crypt:[1,1,318,308],mine:[321,1,318,310],hollow:[641,1,318,309],
  fortress:[1,321,308,318],chapel:[321,321,272,318],mill:[641,321,318,289],
  vault:[1,641,318,297],spire:[321,641,262,318],sanctuary:[641,641,311,318],
  observatory:[1,961,318,306],barn:[321,961,318,272],cavern:[641,961,318,305],
  watchtower:[1,1281,317,318],lodge:[321,1281,318,254],tavern:[641,1281,310,318],
  pavilion:[1,1601,318,302],greenhouse:[321,1601,318,292],fishery:[641,1601,318,287]
};

// Small dressing sets flank a common straight approach. Keep the ground in
// the terrain pass and sort the building and its foreground props separately.
const surroundings={
 crypt:['ivy','pier'],mine:['cargo','slate'],hollow:['fern','snag'],
 fortress:['standard','standard'],chapel:['pier','pier'],mill:['wheat','cargo'],
 vault:['pier','pier'],spire:['slate','slate'],sanctuary:['roses','ivy'],
 observatory:['pier','ivy'],barn:['cargo','log'],cavern:['slate','slate'],
 watchtower:['ivy','standard'],lodge:['log','fern'],tavern:['cargo','roses'],
 pavilion:['cargo','standard'],greenhouse:['fern','roses'],fishery:['mooring','cargo']
};
const nature=new Set(['hollow','mine','cavern','lodge','barn','fishery','pavilion']);

function apron(c,s,x,y){
 const natural=nature.has(s.type),image=material(natural?'road':'slabs');
 const w=s.width;
 c.save();
 if(image&&s.id==='aureatePurificationSite'){
  surfaceRect(c,image,x-128,y-69,256,160,s.x-128,s.y-69);
  for(const sign of [-1,1])scenery(c,'pier',x+sign*116,y+88,29,58);
 }
 if(image){
  // Dress only the threshold, breaking the edge into short worn courses.
  const rows=s.entrance?8:5;
  for(let j=0;j<rows;j++){
   const span=j<3?w*(.45-j*.03):Math.min(w*.26,53)+(j%3)*3;
   const left=Math.round(-span),top=j*10-23;
   c.globalAlpha=(natural?.61:.82)*(1-(j/rows)**2);
   surfaceRect(c,image,x+left,y+top,-left*2,10,s.x+left,s.y+top);
  }
 }
 c.globalAlpha=1;
 shade(c,x+w*.09,y-10,w*.66,w*.22,.7);
 shade(c,x,y-5,w*.56,16,.79);
 c.restore();
}

export function queueLandmarks(c,world,camera,layers,actors){
 const plan=world.continentRuntime?.landmarks;
 if(!plan)return;
 for(const s of plan.sites){
  const x=Math.round(s.x-camera.x),y=Math.round(s.y-camera.y),w=s.width;
  const rect=landmarkRects[s.type],h=Math.round(w*rect[3]/rect[2]);
  if(x+w<0||x-w>c.canvas.width||y+95<0||y-h>c.canvas.height)continue;
  const image=material('landmarks');
  if(!image)continue;
  layers.push({sortY:-Infinity,drawActor:()=>apron(c,s,x,y)});
  layers.push({sortY:s.y-6,drawActor:()=>{
   c.save();
   c.imageSmoothingEnabled=false;
   if(actors.some(a=>a&&a.y+24<s.y&&a.y>s.y-h-9&&Math.abs(a.x-s.x)<w*.48))c.globalAlpha*=.26;
   c.drawImage(image,...rect,Math.round(x-w/2),y-h,w,h);
   if(s.entrance&&s.type!=='crypt')glow(c,x,y-h*.14,54,.19,false);
   c.restore();
  }});
  const decor=surroundings[s.type];
  for(const wing of s.wings){
   const right=wing.cx>s.x,name=decor[right?1:0];
   const px=x+Math.round((right?1:-1)*w*.48),py=y+(right?13:7);
   const tall=name==='standard'||name==='pier'||name==='snag';
   const height=Math.round(w*(tall?.42:.22)),width=Math.round(height*(tall?.51:1.12));
   layers.push({sortY:s.y+py-y,drawActor:()=>{
    c.save();
    if(actors.some(a=>a&&Math.abs(a.x-camera.x-px)<width*.55&&a.y<=s.y+8&&a.y>s.y-height))c.globalAlpha*=.24;
    shade(c,px+5,py,width*.76,15);
    scenery(c,name,px,py,width,height);
    c.restore();
   }});
  }
 }
}
