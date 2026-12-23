// Assemble a fall from the actor's own ink, including equipment, dyes and
// mastery. Capture the body once per defeat, with no names or status effects.
// Only the transient world fall list holds these small canvases.
const unit=x=>Math.max(0,Math.min(x,1));
const key=(steps,t)=>steps[Math.min(steps.length-1,Math.floor(t*steps.length))];
export function fallStyle(a){
 const id=[a.kind,a.archetype,a.evolutionStage,a.summonMorph,a.bossType,a.faeSpiritRole].join(' ');
 if(a.visualDeath?.family==='human'||a.bodyModel==='human'&&!a.lastwatchLane&&!a.lastwatchCastellan)return 'topple';
 if(a.faeSpiritRole==='golem')return 'crumble';
 if(a.faeSpiritRole||/specter|wraith|nymph|spectral|acolyte|horror|fae/i.test(id))return 'spirit';
 if(/wolf|beast|bear|elk|hound|siege/i.test(id)&&!/thornbeast/i.test(id))return 'beast';
 if(a.lastwatchLantern||a.act2Heart||/reef|golem|exploder|thorn|briar|gravebound|skeleton|shieldKnight/i.test(id)||a.visualDeath?.family==='skeleton')return 'crumble';
 return 'topple';
}
function bodyCell(paint){
 const work=document.createElement('canvas');work.width=work.height=320;
 const c=work.getContext('2d',{willReadFrequently:true});
 c.imageSmoothingEnabled=false;c.runalisPoseAtlas=true;
 paint(c,160,240);
 const {data}=c.getImageData(0,0,320,320);
 let left=320,right=-1,top=320,base=-1;
 for(let i=3;i<data.length;i+=4){
  if(data[i]<138)continue;
  const pixel=i>>2,x=pixel%320,y=Math.floor(pixel/320);
  left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);base=Math.max(base,y);
 }
 if(base<0)return null;
 const image=document.createElement('canvas');
 const w=image.width=right-left+1,h=image.height=base-top+1;
 const ink=image.getContext('2d');
 ink.drawImage(work,left,top,w,h,0,0,w,h);
 // The boots, cloak and weapon reach different heights in each pose.
 // Follow the ink contour so a leaning figure always rests on the floor.
 const contour=[];
 for(let x=0;x<w;x++)for(let y=h-1;y>=0;y--){
  if(data[((y+top)*320+left+x)*4+3]>150){
   contour.push([x-w/2,y+1-h]);break;
  }
 }
 const pieces=[];
 const stride=Math.max(3,Math.ceil(Math.max(w,h)/13));
 for(let y=0;y<h;y+=stride)for(let x=0;x<w;x+=stride){
  const width=Math.min(stride,w-x),height=Math.min(stride,h-y);
  let opaque=false;
  for(let j=0;j<height&&!opaque;j++)for(let i=0;i<width;i++){
   if(data[((top+y+j)*320+left+x+i)*4+3]>90){opaque=true;break;}
  }
  if(opaque)pieces.push({x,y,width,height,seed:((x*71+y*37+x*y*3)%101)/101});
 }
 return {image,w,h,left:left-160,base:base-240,pieces,contour};
}

function scatter(c,body,t,drift){
 const {image,h,w,pieces}=body;
 for(const {x,y,width,height,seed} of pieces){
  const fraction=y/h;
  const delay=drift?(1-fraction)*.37:fraction*.16;
  const p=unit((t-delay-seed*.12)/.51);
  const dx=(x/w-.5)*.5+seed-.5;
  const lift=drift?-p*(h*.35+seed*12):Math.min((h-y-height)*(1-.21*seed),(h-y-height)*1.5*p*p)-Math.sin(p*Math.PI)*seed*7;
  const sway=drift?Math.sin(p*Math.PI*2+seed*6)*p*6:0;
  c.save();
  c.globalAlpha*=drift?1-p*p:1;
  c.drawImage(image,x,y,width,height,Math.round(x+p*dx*22+sway),Math.round(y-h+lift),width,height);
  c.restore();
 }
}

function topple(c,body,t,side){
 const {image,h,w,contour}=body;
 // A bracing step, a backward loss of balance, then a much smaller bounce.
 // Lean away from the weapon so the cloak lands first. Keep the silhouette
 // unbroken even when the sword or a long coat crosses the knees.
 const lean=key([.04,.13,.16,.09,-.05,-.24,-.48,-.86,-1.25,-1.55,-1.39,-1.49,-1.54,-1.55],t)*side;
 const dx=key([0,-1,-3,-4,-4,-2,0,3,7,10,9,9,9,9],t)*side;
 const sin=Math.sin(lean),cos=Math.cos(lean);
 let floor=-Infinity;
 for(const [x,y] of contour)floor=Math.max(floor,x*sin+y*cos);
 const pivot=-sin*h*.29;
 c.translate(Math.round(w/2+pivot+dx),-Math.round(floor));
 c.rotate(lean);
 c.drawImage(image,-Math.round(w/2),-h);
}

function buckle(c,body,t,side){
 const {image,w,h}=body;
 const fall=key([0,.02,.1,.26,.5,.81,1,.94,1,1,1,1],t);
 const slope=key([0,-.08,-.03,.05,.12,.16,.08,.03,0,0,0,0],t)*side;
 // Forelegs give way first, then the hindquarters settle under the spine.
 const joint=Math.round(h*.72),legs=h-joint;
 c.translate(Math.round(w/2),-legs+Math.round(legs*fall*.92));
 c.save();c.rotate(-side*fall*1.25);
 c.drawImage(image,0,joint,w,legs,-Math.round(w/2),-1,w,legs);
 c.restore();c.rotate(slope);
 c.drawImage(image,0,0,w,joint,-Math.round(w/2),-joint,w,joint);
}

export function drawFall(ctx,record,view,x,y,paint,now=performance.now()/1000){
 const t=unit((now-record.started)/record.duration);
 if(t>=1)return;
 const style=fallStyle(view),side=view.dirX<0?-1:1;
 if(!record.cell||record.side!==side){
  record.cell=bodyCell(paint);
  record.side=side;
 }
 const body=record.cell;
 if(!body)return;
 const {left,w,h,base}=body;
 const ground=Math.round(y+base);
 ctx.save();ctx.imageSmoothingEnabled=false;
 ctx.translate(Math.round(x),ground);
 ctx.globalAlpha*=unit((1-t)/.27);
 if(!ctx.runalisPoseAtlas){
  ctx.fillStyle='rgba(14,11,19,.44)';ctx.beginPath();ctx.ellipse(0,0,Math.max(8,w*.4),4,0,0,Math.PI*2);ctx.fill();
 }
 ctx.beginPath();ctx.rect(-w-h,-h-w-54,(w+h)*2,h+w+58);ctx.clip();
 ctx.translate(left,style==='topple'?Math.round(unit((t-.36)*3)*Math.min(4,h*.05)):0);
 if(style==='spirit'||style==='crumble')scatter(ctx,body,t,style==='spirit');
 else if(style==='beast')buckle(ctx,body,t,side);
 else topple(ctx,body,t,side);
 ctx.restore();
}
