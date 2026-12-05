import {drawFaeButterfly} from './subclassArt.js';
import {drawGardenFlower} from './gardenGraveArt.js';
import {SUBCLASSES} from './subclassData.js';
import {ironrootShape,IRONROOT_GUARD_WINDOW} from './thornbinderFormProfiles.js';

const bark=['#223225','#59633c','#9eb66b','#d8d0a0'];
const rose=['#301822','#506641','#c74259','#ef9296'];
const fae=SUBCLASSES.fae.colors;
const faeWings=[fae[0],'#e7baf5',fae[2]];
const mendWings=['#97e2d8','#fff0b9',fae[2]];
const pixel=(ctx,x,y,color,size=2)=>{
  ctx.fillStyle=color;
  ctx.fillRect(Math.round(x/2)*2,Math.round(y/2)*2,size,size);
};

function strand(ctx,x,y,endX,endY,color,size=2) {
  const steps=Math.max(1,Math.ceil(Math.hypot(endX-x,endY-y)/2));
  for(let i=0;i<=steps;i++)pixel(ctx,x+(endX-x)*i/steps,y+(endY-y)*i/steps,color,size);
}

function briar(ctx,x,y,endX,endY,palette,size=4) {
  const dx=endX-x,dy=endY-y,length=Math.hypot(dx,dy)||1;
  const nx=-dy/length,ny=dx/length,bend=Math.min(length/5,6);
  const midX=x+dx*.54+nx*bend,midY=y+dy*.54+ny*bend;
  strand(ctx,x,y,midX,midY,palette[0],size+2);
  strand(ctx,midX,midY,endX,endY,palette[0],size);
  strand(ctx,x,y-1,midX,midY-1,palette[1],2);
  strand(ctx,midX,midY-1,endX,endY-1,palette[2],2);
  for(let i=1;i<=3;i++){
    const u=i/4,side=i%2?1:-1,px=x+dx*u+nx*bend*.6,py=y+dy*u+ny*bend*.6;
    strand(ctx,px,py,px+nx*side*7-dx*.07,py+ny*side*7-dy*.07,palette[2]);
  }
}

export function drawThornShield(ctx,x,y,aim,lit=false) {
  const nx=-aim.y,ny=aim.x;
  const outline=[[-14,-14],[0,-19],[14,-14],[12,-1],[0,9],[-12,-1],[-14,-14]];
  const across=nx<-.15?nx:Math.max(.55,nx);
  const points=outline.map(([side,height])=>[x+across*side+aim.x*height*.25,y+ny*side*.26+height]);
  for(let i=1;i<points.length;i++)briar(ctx,...points[i-1],...points[i],rose,3);
  for(let i=-1;i<=1;i++){
    const cx=x+across*i*7,cy=y-8+ny*i*3;
    briar(ctx,cx,cy+13,cx+aim.x*3,cy-6,rose,3);
    drawGardenFlower(ctx,cx,cy,'petalknight',i===0?2:1);
  }
  if(lit)pixel(ctx,x-2,y-10,'#ffd3aa',4);
}

export function drawThornArmament(ctx,hand,aim,family,action,now) {
  const {x,y}=hand;
  if(family==='fae'){
    for(let i=0;i<2;i++) drawFaeButterfly(ctx,x+aim.x*(9+i*8)-aim.y*i*8,y+aim.y*7-i*8,
      aim,Math.max(0,now+i*.13),fae,1);
    return;
  }
  const palette=family==='petalknight'?rose:bark;
  const step=action?.thornStep;
  const progress=step?Math.min(1,Math.max(0,(now-action.startedAt)/action.duration)):0;
  const angle=step===3 ? -1.7+progress*2.3 : -.65+(step===2?-1:1)*Math.sin(progress*Math.PI)*1.15;
  const dx=Math.cos(angle)*(aim.x<-.2?-1:1),dy=Math.sin(angle);
  briar(ctx,x,y,x+dx*38,y+dy*38,palette,5);
  briar(ctx,x+dx*10,y+dy*10,x+dx*32-dy*8,y+dy*32+dx*8,palette,3);
  strand(ctx,x-dx*7,y-dy*7,x+dx*8,y+dy*8,palette[3],3);
  if(family==='petalknight')drawGardenFlower(ctx,x+dx*12,y+dy*12,'petalknight',1);
}

function edge(ctx,x,y,aim,shape,color,size=2) {
  const {range}=shape;
  const turn=Math.atan2(aim.y,aim.x);
  if(shape.width){
    const sx=-aim.y*shape.width,sy=aim.x*shape.width;
    for(let d=8;d<=range;d+=11){
      pixel(ctx,x+aim.x*d+sx,y+aim.y*d+sy,color,size);
      pixel(ctx,x+aim.x*d-sx,y+aim.y*d-sy,color,size);
    }
    return;
  }
  for(let d=10;d<=range;d+=8)for(const side of [-1,1]){
    if(d>edgeReach(shape,side))continue;
    const a=turn+side*shape.angle;
    pixel(ctx,x+Math.cos(a)*d,y+Math.sin(a)*d,color,size);
  }
  for(let a=-shape.angle;a<=shape.angle+.001;a+=7/range){
    const reach=edgeReach(shape,a/shape.angle);
    pixel(ctx,x+Math.cos(turn+a)*reach,y+Math.sin(turn+a)*reach,color,size);
  }
}

function edgeReach(shape,offset){
  const samples=shape.edgeRanges;
  if(!samples?.length)return shape.range;
  const at=Math.max(0,Math.min(1,(offset+1)/2))*(samples.length-1);
  const low=Math.floor(at),high=Math.min(samples.length-1,low+1);
  return samples[low]+(samples[high]-samples[low])*(at-low);
}

export function drawIronrootCharge(ctx,charge,x,y,aim) {
  const family=charge.subclassId||'base',ready=charge.level>=2;
  const range=charge.range*(charge.radiusMultiplierByCharge?.[charge.level]||1);
  const shape=ironrootShape(family,range,charge.level,charge.empowered);
  ctx.save();
  ctx.globalAlpha*=ready?.8:.35+charge.progress*.2;
  edge(ctx,x,y,aim,shape,family==='fae'?(ready?'#edcdff':fae[0]):ready?'#ffe7a4':family==='petalknight'?rose[3]:bark[2],ready?3:2);
  if(family==='petalknight')drawThornShield(ctx,x+aim.x*17,y-19+aim.y*7,aim,charge.elapsed<IRONROOT_GUARD_WINDOW);
  if(ready)for(let i=-2;i<=2;i++)pixel(ctx,x+i*6,y+8-Math.abs(i)*2,'#ffe7a4',3);
  ctx.restore();
}

export function drawThornbinderFormEffect(ctx,fx,camera) {
  const x=fx.x-camera.x,y=fx.y-camera.y,age=fx.age||0,t=Math.min(1,age/fx.ttl);
  const norm=Math.hypot(fx.dirX||0,fx.dirY||0)||1;
  const aim={x:(fx.dirX||0)/norm,y:(fx.dirY||0)/norm};
  const turn=Math.atan2(aim.y,aim.x),palette=fx.family==='petalknight'?rose:bark;
  ctx.save();
  ctx.globalAlpha*=fx.phase==='mend'?.96:1-t*.85;
  if(fx.phase==='slam'||fx.phase==='swing'){
    ctx.save();
    ctx.globalAlpha*=.64;
    edge(ctx,x,y,aim,fx,fx.empowered?'#ffd8a2':palette[2],fx.level>=2?3:2);
    ctx.restore();
    const rise=Math.min(1,age/.16);
    if(fx.phase==='slam'){
      for(let i=0;i<7;i++){
        const offset=((i-3)/3)*.93;
        const a=turn+fx.angle*offset,d=edgeReach(fx,offset)*(.72+(i%3)*.13)*rise;
        const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;
        briar(ctx,x+Math.cos(a)*10,y+Math.sin(a)*10,px,py-7*rise,palette,fx.level>=2?5:3);
        for(let j=0;j<3;j++){
          const stoneX=px+j*4-4,stoneY=py-7-rise*(1+j*4)+t*9;
          pixel(ctx,stoneX,stoneY,'#454635',4);
          pixel(ctx,stoneX-1,stoneY-1,j===1?palette[3]:'#777869',2);
        }
        if(fx.family==='petalknight')drawGardenFlower(ctx,px,py-9,'petalknight',i%3===1?2:1);
      }
      if(fx.family==='petalknight')drawThornShield(ctx,x+aim.x*(21+rise*27),y-19+aim.y*(16+rise*22),aim,fx.empowered);
    } else {
      const reversed=fx.step===2?-1:1;
      for(let i=0;i<8;i++){
        if(fx.step!==3&&i/7>.25+rise*.75)break;
        const offset=(i/3.5-1)*reversed,a=turn+fx.angle*offset;
        const radius=edgeReach(fx,offset)*(.67+.29*rise);
        const px=x+Math.cos(a)*radius,py=y+Math.sin(a)*radius;
        briar(ctx,x+Math.cos(a)*(radius-19),y+Math.sin(a)*(radius-19),px,py,palette,2);
        if(fx.family==='petalknight'&&i%2===0)drawGardenFlower(ctx,px,py-6,'petalknight',1);
      }
      if(fx.step===3){
        const reach=edgeReach(fx,0),groundX=x+aim.x*reach*.76,groundY=y+aim.y*reach*.76;
        briar(ctx,groundX-aim.x*24,groundY-aim.y*24,groundX,groundY-rise*24,palette,5);
        for(let i=-3;i<=3;i++)pixel(ctx,groundX+i*4,groundY-8-Math.abs(i)*4-t*12,palette[3],3);
      }
    }
  } else if(fx.phase==='laneTell'){
    edge(ctx,x,y,aim,fx,'#c48ef4',2);
    for(let i=1;i<=5;i++){
      const d=fx.range*i/6;
      const px=x+aim.x*d,py=y+aim.y*d;
      pixel(ctx,px,py,'#f2d7ff',i%2?2:3);
      pixel(ctx,px-aim.x*5-aim.y*4,py-aim.y*5+aim.x*4,'#9e63bb',2);
      pixel(ctx,px-aim.x*5+aim.y*4,py-aim.y*5-aim.x*4,'#9e63bb',2);
    }
  } else if(fx.phase==='spear'||fx.phase==='volley'){
    const travel=Math.min(1,age/fx.travel),tip=fx.range*travel;
    ctx.save();
    ctx.globalAlpha*=.44;
    edge(ctx,x,y,aim,fx,fae[0]);
    ctx.restore();
    for(let i=0;i<(fx.step===3?5:4);i++){
      const d=Math.max(0,tip-i*12),s=(i%2?1:-1)*(3+i*2),px=x+aim.x*d-aim.y*s,py=y+aim.y*d+aim.x*s-9;
      if(fx.phase==='spear'&&i<3){
        briar(ctx,px-aim.x*33,py-aim.y*33,px+aim.x*9,py+aim.y*9,['#251235','#5a347c','#aa72d1','#efd9ff'],3);
        pixel(ctx,px+aim.x*9,py+aim.y*9,'#d8c6ef',3);
      }
      drawFaeButterfly(ctx,px-aim.x*(fx.phase==='spear'?14:0),py-aim.y*(fx.phase==='spear'?14:0),aim,age+i*.13,faeWings,i===0&&fx.step===3?3:i===0?2:1);
    }
  } else if(fx.phase==='mend'){
    const ex=fx.endX-camera.x,ey=fx.endY-camera.y;
    const point=u=>[x+(ex-x)*u,y+(ey-y)*u-Math.sin(u*Math.PI)*45];
    const u=Math.min(1,age/fx.travel),previous=point(Math.max(0,u-.025)),[px,py]=point(u);
    for(let i=1;i<=6;i++){
      const [bx,by]=point(Math.max(0,u-i*.035));
      pixel(ctx,bx,by,i%2?(fx.spiritMend?'#f3acd4':'#a5f1ef'):'#e7d79b',i<3?3:2);
    }
    drawFaeButterfly(ctx,px,py,{x:px-previous[0],y:py-previous[1]},age,fx.spiritMend?['#e99ac9','#fff0b8']:mendWings,2);
  } else if(fx.phase==='reflect'||fx.phase==='guard'){
    drawThornShield(ctx,x+aim.x*17,y-19+aim.y*7,aim,true);
    if(fx.phase==='reflect'){
      const dx=fx.endX-fx.x,dy=fx.endY-fx.y;
      const u=Math.min(1,t*2),ex=x+dx*u,ey=y-10+dy*u;
      briar(ctx,x+aim.x*13,y-13,ex,ey,rose,4);
      drawGardenFlower(ctx,ex,ey,'petalknight',2);
      for(let i=0;i<5;i++)pixel(ctx,x+dx*u*i/5+(i%2)*6,y+dy*u*i/5-11-i*t*5,rose[3],3);
    }
  } else if(fx.phase==='mendArrival'){
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,r=8+t*15;
      pixel(ctx,x+Math.cos(a)*r,y+Math.sin(a)*r*.6-t*6,fx.spiritMend?(i%2?'#f3acd4':'#ffe2a4'):'#a5f1ef',3);
    }
  } else if(fx.family==='fae'){
    if(fx.phase==='impact')for(let i=-2;i<=2;i++){
      const advance=5+t*(18+Math.abs(i)*3),side=i*(2+6*t);
      pixel(ctx,x+aim.x*advance-aim.y*side,y-12+aim.y*advance+aim.x*side,i%2?'#843eb4':'#efd9ff',2);
    }
    drawFaeButterfly(ctx,x-6,y-15-t*8,aim,age,faeWings,2);
    drawFaeButterfly(ctx,x+10,y-10-t*15,aim,age+.12,faeWings,1);
  } else {
    const raised=fx.phase==='stagger'?-24:-11;
    for(let i=-2;i<=2;i++){
      briar(ctx,x,y,x+i*(5+t*6),y+raised-(2-Math.abs(i))*t*5,palette,2);
      pixel(ctx,x+i*(6+t*7),y+raised-2-t*6,fx.phase==='stagger'?'#f7e3a7':palette[3],3);
    }
    if(fx.family==='petalknight')drawGardenFlower(ctx,x,y+raised,'petalknight',2);
  }
  ctx.restore();
}
