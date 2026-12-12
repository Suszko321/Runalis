import {riftAxis,riftRadius} from './easternTerrain.js';

const basalt=['#1d151b','#2c2025','#36262a','#493238','#60403b','#815044','#ba6741'];
const heat=['#35151b','#591b1a','#8c2015','#b92d0e','#ef480f','#ff7713','#ffb329','#ffe077'];
const scree=['#332a2a','#433333','#513c36','#624a3e','#805948'];
const granite=['#302f2a','#434439','#62604b','#83806a','#a59c7b'];

// Sample in world pixels so facets, fissures and flow cross chunk seams.
function rockFace(c,x,y,tx,ty,hash,ridge){
 for(let j=0;j<32;j+=3){
  const v=ty*32+j,axis=riftAxis(v/32)*32,radius=riftRadius(v/32)*32;
  for(let i=0;i<32;i+=3){
   const u=tx*32+i,depth=radius-Math.abs(u-axis);
   const noise=hash(Math.floor(u/3),Math.floor(v/3));
   const flow=u-axis+12*Math.sin(v*.032)+6*Math.sin(v*.093);
   const cut=Math.abs(flow)-radius*.44+12*Math.cos(v*.05+u*.07)+noise*7;
   const a=u+Math.floor(v/12)*3+4*Math.sin(v*.025+u*.01);
   const block=Math.floor(a/33),tier=Math.floor((v+hash(block,1)*80)/91);
   const facet=(a%33)/33,grain=hash(block,tier);
   if(!ridge&&cut<0){
    const seam=Math.sin(flow*.083+v*.011+Math.sin(v*.031)*2)+Math.cos(v*.04+flow*.015)+.5*Math.sin(flow*.17-v*.067);
    const glow=3.1+seam*1.55+noise*.85+Math.min(0,(-cut-45)*.075);
    c.fillStyle=heat[Math.max(0,Math.min(7,Math.floor(glow)))];
   }else{
    const lip=((v+hash(block,1)*80)%91)<6;
    let tone=Math.floor(grain*2+facet*2+noise*.65)+(lip?1:0);
    if(!ridge){
     if(depth<16)tone+=2;
     else if(depth<85)tone++;
     else if(cut>45)tone--;
     if(cut<45)tone+=facet>.74||lip?3:0;
    }
    const colors=ridge?granite:basalt;
    c.fillStyle=colors[Math.min(colors.length-1,Math.max(0,tone))];
   }
   c.fillRect(x+i,y+j,Math.min(3,32-i),Math.min(3,32-j));
  }
 }
}
export function drawEasternCell(c,t,x,y,tx,ty,world,hash,box){
 if(t.rift||t.ridge){rockFace(c,x,y,tx,ty,hash,t.ridge);return true;}
 if(t.scorch!=null){
  const distance=t.scorch;
  for(let j=0;j<32;j+=4)for(let i=0;i<32;i+=4){
   const u=tx*8+i/4,v=ty*8+j/4,n=hash(u,v);
   if(distance>14+n*8)continue;
   const vein=Math.sin(u*.25+v*.14)+Math.cos(v*.32-u*.09);
   box(c,distance<4&&Math.abs(vein)<.055?'#de5c27':scree[Math.floor(1.5+n*2+vein*.71)],x+i,y+j,4,4);
  }
  if(hash(tx,ty)<.22){
   const h=4+Math.floor(hash(ty,tx)*10);
   box(c,'#261f22',x+4,y+20,23,6);box(c,'#463331',x+7,y+21-h,16,h);
   box(c,'#866052',x+10,y+19-h,12,4);box(c,'#322528',x+19,y+23-h,6,h-1);
  }
  return true;
 }
 if(t.ford||t.causeway){
  if(t.ford){
   box(c,'#527878',x,y,32,32);
   for(let k=0;k<4;k++){
    const n=hash(tx*4+k,ty),left=x+1+k%2*15+Math.floor(3*n),top=y+3+Math.floor(k/2)*15;
    if(n<.15){box(c,'#87aaaa',left,top+5,10,2);continue;}
    box(c,'#334f50',left,top,13,11);box(c,n>.55?'#aca381':'#918669',left,top,12,8);box(c,'#d6c397',left+2,top-2,6+n*4,2);
   }
  }else{
   box(c,'#392f28',x,y,32,32);
   for(let k=0;k<32;k+=8){
    box(c,hash(tx,ty*4+k)>.5?'#96734c':'#826343',x,y+k,31,7);
    box(c,'#b79262',x+1,y+k,29,1);box(c,'#4a382a',x+4,y+k+3,2,2);
   }
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(!world.tiles[ty+dy]?.[tx+dx]?.causeway){
    const left=x+(dx>0?25:0),top=y+(dy>0?25:0);
    box(c,'#514234',left,top,dx?7:32,dy?7:32);
    box(c,'#c1a274',left,top,dx?2:32,dy?2:32);
    if((tx+ty)%2===0){box(c,'#392d26',left,top-9,8,17);box(c,'#e3bc7d',left,top-10,8,5);}
   }
  }
  return true;
 }
 if(t.bank<5){
  for(let i=0;i<10;i++){
   const left=x+hash(tx*10+i,ty)*25,top=y+hash(ty*10+i,tx)*27;
   box(c,i%2?'#666542':'#b6a473',left,top,6,3);
   if(i%3===0)box(c,'#d6bf88',left+1,top-2,4,2);
  }
 }
 return false;
}
