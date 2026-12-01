// Draw in the original pose coordinates at native atlas density. Half-unit
// details become single pixels at the largest stages. Rows are 1 / 5 / 10 / 20 / 50.
const fs = require('node:fs');
const {createCanvas} = require(process.env.RUNALIS_CANVAS_MODULE || '../tmp/bat-evolution/node_modules/@napi-rs/canvas');

const palettes = {
  base: ['#1a2730','#263d43','#3b5760','#637e80','#9ca69a','#c5b898','#e5d3af','#e8eacf','#cf846c','#9b5e54','#476b44','#73905a','#53babe','#8ee4dc','#c2f6e8'],
  sunken: ['#0c1023','#131c36','#192c50','#243e62','#385379','#4c688e','#7182ac','#adb8db','#7265a5','#483d74','#1c5261','#2a7b82','#4273c1','#63bde0','#b2f5f1'],
  cryomancer: ['#1b2d46','#2b4562','#416b86','#5b91aa','#84b7c7','#b1dbdf','#d1f0ec','#edfefa','#6eb5bd','#428d9d','#306b91','#538fbc','#76def0','#a4f1f5','#e6ffff']
};
const surfaceNymphPalette=['#142634','#1b374b','#275469','#325d74','#517f95','#c6ab73','#d6c69a','#dfeddd','#c293ae','#75466b','#2c767f','#3286a5','#4cb7cb','#88dce3','#d3f7f3'];

function pen(ctx, palette) {
  const polygon = (points,color) => {
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(const point of points.slice(1))ctx.lineTo(...point);
    ctx.closePath();ctx.fillStyle=palette[color];ctx.fill();
  };
  const line = (points,color,width=1) => {
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(const point of points.slice(1))ctx.lineTo(...point);
    ctx.strokeStyle=palette[color];ctx.lineWidth=width;ctx.lineJoin='miter';ctx.stroke();
  };
  const dot = (x,y,color,w=1,h=1) => {ctx.fillStyle=palette[color];ctx.fillRect(x,y,w,h);};
  const curve=(start,control1,control2,end,color,width=.65)=>{
    ctx.beginPath();ctx.moveTo(...start);ctx.bezierCurveTo(...control1,...control2,...end);
    ctx.strokeStyle=palette[color];ctx.lineWidth=width;ctx.stroke();
  };
  const stone = (x,y,w,h,color) => {
    polygon([[x,y+h*.22],[x+w*.3,y],[x+w*.84,y+h*.07],[x+w,y+h*.25],[x+w*.94,y+h*.78],[x+w*.65,y+h],[x+w*.12,y+h*.93]],0);
    polygon([[x+1,y+h*.25],[x+w*.32,y+1],[x+w*.8,y+h*.14],[x+w-1,y+h*.3],[x+w*.86,y+h*.75],[x+w*.55,y+h-1],[x+2,y+h*.81]],color);
    polygon([[x+1,y+h*.25],[x+w*.32,y+1],[x+w*.8,y+h*.14],[x+w*.69,y+h*.35],[x+w*.21,y+h*.39]],Math.min(7,color+2));
    polygon([[x+2,y+h*.77],[x+w*.21,y+h*.39],[x+w*.32,y+h*.64],[x+w*.82,y+h*.71],[x+w*.54,y+h-1]],Math.max(1,color-2));
    const brow=[[x+w*.13,y+h*.26],[x+w*.32,y+h*.11],[x+w*.53,y+h*.12]];
    line(brow,Math.min(7,color+3),.65);
    polygon([[x+w*.56,y+h*.4],[x+w*.79,y+h*.29],[x+w*.88,y+h*.45],[x+w*.65,y+h*.66],[x+w*.46,y+h*.57]],Math.min(7,color+1));
    line([[x+w*.31,y+h*.4],[x+w*.47,y+h*.53],[x+w*.44,y+h*.67],[x+w*.63,y+h*.74]],Math.max(1,color-1),.65);
    line([[x+w*.47,y+h*.57],[x+w*.57,y+h*.54],[x+w*.63,y+h*.58]],Math.min(7,color+2),.55);
    dot(x+w*.22,y+h*.58,Math.min(7,color+1),.8,.55);
    dot(x+w*.71,y+h*.34,Math.min(7,color+2),1.25,.55);
    dot(x+w*.79,y+h*.63,Math.max(1,color-1),1,.75);
  };
  const barnacle = (x,y,h=6) => {
    polygon([[x-3,y+h],[x-2,y+1],[x-1,y-1],[x+3,y-2],[x+5,y],[x+4,y+2],[x+4,y+h+1]],1);
    polygon([[x-2,y+h-1],[x-1,y],[x+3,y-1],[x+4,y+1],[x+3,y+h]],6);
    polygon([[x-1,y+2],[x,y],[x+3,y],[x+3,y+2],[x+1,y+3]],1);
    line([[x,y+3],[x-1,y+h]],4);dot(x+2,y-1,7,2);dot(x+2,y+h-1,5,2);
    line([[x-1.5,y+1],[x-.5,y-.5],[x+2.75,y-.75],[x+3.7,y+.4]],7,.55);
    dot(x+.15,y+1.1,3,1.2,.55);
    line([[x+2.7,y+2.7],[x+2.15,y+h*.75],[x+2.6,y+h-1]],4,.55);
    line([[x+1.8,y+3.1],[x+.85,y+h-1]],7,.55);
  };
  const crystal = (x,y,dx,dy,width=4) => {
    const px=-dy/Math.hypot(dx,dy)*width,py=dx/Math.hypot(dx,dy)*width;
    const tip=[x+dx,y+dy], left=[x+dx*.38+px,y+dy*.38+py],right=[x+dx*.36-px,y+dy*.36-py];
    polygon([[x,y],left,tip,right],1);
    polygon([[x,y],left,tip,[x+dx*.54,y+dy*.54]],5);
    polygon([[x,y],[x+dx*.54,y+dy*.54],tip,right],11);
    line([left,tip,[x+dx*.54,y+dy*.54]],7);
    line([[x+dx*.21,y+dy*.21],[x+dx*.53+px*.37,y+dy*.53+py*.37],[x+dx*.74,y+dy*.74]],6,.55);
    line([[x+dx*.27,y+dy*.27],[x+dx*.4-px*.45,y+dy*.4-py*.45],[x+dx*.68-px*.2,y+dy*.68-py*.2]],4,.6);
    dot(x+dx*.78,y+dy*.78,14,.7,.7);
  };
  const shell = (x,y,s) => {
    polygon([[x,y+s*.76],[x-s*.31,y+s*.44],[x-s*.45,y+s*.08],[x-s*.24,y-s*.21],[x+s*.11,y-s*.32],[x+s*.45,y-s*.18],[x+s*.52,y+s*.2],[x+s*.29,y+s*.57]],0);
    polygon([[x,y+s*.62],[x-s*.32,y+s*.09],[x-s*.15,y-s*.14],[x+s*.12,y-s*.24],[x+s*.39,y-s*.11],[x+s*.42,y+s*.19],[x+s*.21,y+s*.47]],5);
    for(const [dx,dy] of [[-.27,.06],[-.1,-.1],[.12,-.18],[.33,-.06],[.36,.13]]){
      line([[x,y+s*.61],[x+s*dx,y+s*dy]],dx===.12?7:6,.62);
    }
    dot(x-.45,y+s*.41,4,1.15,.8);
  };
  return {polygon,line,dot,curve,stone,barnacle,crystal,shell};
}

function reef(ctx,mode,tier,pose,small) {
  const {polygon,line,dot,stone,barnacle,crystal,shell}=pen(ctx,palettes[mode]);
  const stride=pose===1?3:pose===2?-3:0;
  const lunge=pose===4?5:pose===3?-2:0;
  const shift=pose===5?-3:lunge;
  const grow=tier*.55;
  const shoulder=-32-grow;
  const arm=(x,y,front)=>{
    const swing=front?(pose===3?-6:pose===4?24:stride): -stride;
    const dy=front&&pose===3?-7:front&&pose===4?-2:0;
    stone(x,y,10+grow,12,3);stone(x+swing,y+9+dy,12+grow,13,mode==='base'?5:4);
    stone(x+swing-1,y+17+dy,13,9,2);stone(x+swing+4,y+18+dy,6,7,3);
    dot(x+swing+5.8,y+20.4+dy,5,.8,.7);dot(x+swing+7.4,y+20.9+dy,5,.8,.7);
    line([[x+swing+4,y+22+dy],[x+swing+7,y+23.3+dy],[x+swing+10.5,y+22.5+dy]],1,.75);
    if(mode==='base'){
      barnacle(x+swing+7,y+9+dy,5);
      if(!small)barnacle(x+swing+2,y+9+dy,4);
      if(front)shell(x+swing+4,y+15+dy,4.5+tier*.36);
    }
    if(mode==='sunken'){
      line([[x+swing+4,y+12+dy],[x+swing+8,y+15+dy],[x+swing+6,y+20+dy]],12);
      dot(x+swing+5,y+20+dy,14,2);
      line([[x+swing+4,y+13+dy],[x+swing+1.5,y+15+dy],[x+swing+2.5,y+17+dy]],11,.75);
      dot(x+swing+1.5,y+15.4+dy,13,.65,.75);dot(x+swing+8.5,y+17.5+dy,13,.7,.65);
    }
    if(mode==='cryomancer')crystal(x+swing+9,y+13+dy,front?7:-6,-9-tier,3);
  };
  if(!small||tier>=2){
    for(let i=0;i<=tier+1;i++){
      const x=-14+i*4+shift,y=shoulder+3;
      if(mode==='base'){
        const dx=i%2?-4:3,dy=7+i%3+tier;
        line([[x,y],[x+dx,y-dy],[x+dx+2,y-dy-3]],9,3);
        line([[x+dx,y-dy],[x+dx-3,y-dy-1]],8,2);dot(x+dx+2,y-dy-3,6);
        line([[x+.3,y-2],[x+dx+.2,y-dy],[x+dx+1.8,y-dy-2.4]],8,.6);
        if(tier>=2)dot(x+dx-1,y-dy+1.4,5,.75,.75);
      }else if(mode==='sunken'){
        const sx=x-i%2*4,sy=y-6-i%3-tier*2;
        polygon([[x-4,y],[sx-2,sy+2],[sx+2,sy],[sx+4,sy+3],[x+3,y+2]],2);
        line([[x-2,y],[sx,sy+3],[sx+2,sy+1]],12);dot(sx+2,sy,14,2);
      }else crystal(x,y,i%2?4:-4,-8-i%3-tier*2,4);
    }
  }
  if(tier>=3){
    stone(-19+shift,shoulder-4,17,13,mode==='base'?5:mode==='sunken'?2:4);
    if(mode==='base'){
      barnacle(-17+shift,shoulder-7,7);barnacle(-12+shift,shoulder-11,9);
      if(tier===4){line([[-12+shift,shoulder-8],[-16+shift,shoulder-15],[-19+shift,shoulder-16]],9,2);dot(-19+shift,shoulder-16,8,2);}
    }else if(mode==='sunken'){
      line([[-17+shift,shoulder],[-21+shift,shoulder-10],[-18+shift,shoulder-15]],12,2);
      dot(-18+shift,shoulder-15,14,2);
      if(tier===4)line([[-18+shift,shoulder-3],[-23+shift,shoulder-11],[-22+shift,shoulder-17]],11,2);
    }else{
      crystal(-15+shift,shoulder-2,-7,-14,4);
      if(tier===4)crystal(-9+shift,shoulder-4,-4,-17,3);
    }
  }
  arm(8+shift,shoulder+3,false);
  stone(-11-stride,-16,12+grow,15,3);stone(1+stride,-15,12+grow,14,2);
  stone(-15-stride,-7,15+grow,7,5);stone(1+stride,-6,15+grow,6,4);
  if(mode==='base'&&tier>=1){barnacle(-10-stride,-7,4);dot(10+stride,-5,8,3,2);}
  if(mode==='base')shell(8+stride,-5.3,4.5+tier*.33);
  if(mode==='cryomancer'&&tier>=2)crystal(10+stride,-5,7,-5,3);
  if(mode==='sunken'&&tier>=2)line([[-10-stride,-5],[-5-stride,-5],[-4-stride,-2]],12);
  stone(-13+shift,shoulder,26+grow*2,21,3);
  stone(-12+shift,shoulder+12,24+grow,11,mode==='base'?5:4);
  stone(-16+shift,shoulder-3,15+grow,11,mode==='base'?5:4);
  if(mode==='base'){
    barnacle(-13+shift,shoulder-5,7);barnacle(-7+shift,shoulder-6,6);
    if(tier>=1)barnacle(-17+shift,shoulder-2,5);
    for(let i=0;i<3+tier;i++){
      const x=shift-13+i*3,y=shoulder+7;
      line([[x,y],[x-2,y+5],[x-1,y+8+i%3],[x-4,y+13+i%4]],10,2);dot(x-2,y+5,11);
      line([[x-.2,y+1],[x-1.7,y+5],[x-1.1,y+7+i%3]],11,.58);
      line([[x-1.6,y+6],[x-3.6,y+8],[x-3.5,y+10]],10,.65);
    }
    shell(shift+9,shoulder+10,4.8+tier*.6);
    const star=[shift-5,shoulder+15];
    for(const [dx,dy] of [[-2,-1.8],[1,-2.2],[2.5,-.1],[1.3,2],[-1.7,1.9]])line([star,[star[0]+dx,star[1]+dy]],9,1.25);
    for(const [dx,dy] of [[-1.2,-1.3],[.8,-1.7],[1.8,-.1],[.95,1.45],[-1.3,1.45]])line([star,[star[0]+dx,star[1]+dy]],8,.65);
    dot(star[0]-.35,star[1]-.35,6,.7,.7);
    if(tier>=2){line([[shift+5,shoulder+14],[shift+12,shoulder+12],[shift+11,shoulder+17]],8,2);barnacle(9+shift,shoulder+9,5);}
  }else if(mode==='sunken'){
    for(let i=0;i<3+tier;i++){
      const x=shift-12+i*3,y=shoulder+6;
      line([[x,y],[x+i%2*3,y+7],[x-4,y+13+i%3*2]],1,2);
      dot(x-4,y+13+i%3*2,13,1,2);dot(x+1,y+4,12,2);
      dot(x-3.7,y+12+i%3*2,14,.65,.65);dot(x-1.3,y+9,11,.65,.8);
    }
    if(tier>=2)for(const [dx,dy] of [[-9,2],[-7,1],[-6,3],[-4,1],[-3,2]]){
      dot(shift+dx,shoulder+dy,11,1,.85);dot(shift+dx+.2,shoulder+dy+.05,13,.6,.55);
    }
  }else{
    crystal(-10+shift,shoulder+3,-11,-8-tier,5);crystal(4+shift,shoulder+10,11,-9-tier,5);
    if(tier>1)crystal(11+shift,shoulder+13,9,-16,4);
  }
  // Carved mask, recessed eyes, and light leaking through the breastplate.
  stone(-3+shift,shoulder-10,16,13,mode==='base'?4:mode==='sunken'?2:5);
  line([[shift+.2,shoulder-6.2],[shift+4,shoulder-7.3],[shift+6.5,shoulder-6.7],[shift+9.7,shoulder-7.1]],mode==='sunken'?6:7,.65);
  polygon([[shift,shoulder-4],[shift+10,shoulder-5],[shift+11,shoulder],[shift+7,shoulder+2],[shift+1,shoulder]],0);
  dot(shift+2,shoulder-4,13,3,2);dot(shift+8,shoulder-4,14,2,2);
  dot(shift+3.2,shoulder-3.8,14,.9,.65);
  line([[shift+6.6,shoulder-2.7],[shift+7.8,shoulder-.45],[shift+6.2,shoulder+.1]],mode==='sunken'?6:5,.65);
  polygon([[shift+1,shoulder+5],[shift+7,shoulder+3],[shift+8,shoulder+7],[shift+4,shoulder+13]],1);
  line([[shift+3,shoulder+6],[shift+6,shoulder+5],[shift+6,shoulder+8],[shift+4,shoulder+10]],13,2);
  if(mode==='sunken'){
    line([[shift+1,shoulder-9],[shift-2,shoulder-15],[shift-5,shoulder-16]],12,2);
    dot(shift-5,shoulder-16,14,2);
  }
  if(mode==='cryomancer')crystal(shift+5,shoulder-8,0,-8-tier,3);
  arm(-20+shift,shoulder+1,true);
  if(pose===4){
    line([[shift+12,-12],[shift+19,-10],[shift+21,-5]],12,2);
    dot(shift+20,-8,14);dot(shift+23,-4,13,2);
  }
}

function nymph(ctx,mode,tier,pose) {
  const {polygon,line,dot,curve,crystal}=pen(ctx,mode==='base'?surfaceNymphPalette:palettes[mode]);
  const drift=pose===1?2:pose===2?-2:pose===5?-3:0;
  const lift=pose===3?1:pose===4?3:0;
  const swash=pose===1?3:pose===2?-3:0;
  const head=-40-tier*.4-lift;
  // A broken ring and foam are part of the body silhouette, anchored to its wake.
  line([[-14,0],[-19,-2],[-16,-5],[-7,-6],[4,-5],[12,-3],[16,-5]],3,2);
  line([[-16,-2],[-10,0],[0,0],[6,-2],[12,-2]],12);dot(15,-8,13,2);
  line([[-15,-3],[-12,-2.35],[-8,-2.55]],13,.55);
  line([[3,-1.1],[5.3,-1.7],[7.2,-1.5]],14,.55);
  if(tier>=2){
    const halo=tier>=4?16:13;
    line([[-halo,head+13],[-halo-3,head+7],[-halo,head+1],[-5,head-5],[8,head-6],[halo,head+2],[halo+2,head+10]],mode==='base'?5:mode==='sunken'?12:7,2);
    dot(-halo-3,head+6,14,2);dot(halo+2,head+10,14,2);
    const metal=mode==='base'?6:mode==='sunken'?13:14;
    line([[-halo+1,head+1.3],[-4.6,head-4.3],[5.4,head-5.1]],metal,.65);
    line([[9,head-4],[halo-.4,head+1.8],[halo+1.2,head+6]],metal,.65);
    for(const [x,y] of [[-halo+3,head-.8],[7,head-5.3],[halo+1.8,head+6]]){
      dot(x-.5,y-.5,0,1.5,1.5);dot(x-.15,y-.25,14,.85,.8);
    }
  }
  for(let ribbon=0;ribbon<2+Math.floor(tier/2);ribbon++){
    const wiggle=swash+ribbon*2,y=head+2+ribbon*3;
    if(mode==='sunken'){
      const tip=-23-ribbon*2;
      line([[4+drift,y],[-7,y-4],[-14,y-2],[tip+wiggle,y+8],[tip+3,y+15]],0,4);
      line([[1,y],[-10,y-2],[-15,y+2],[tip+wiggle,y+8],[tip+3,y+15]],2,2);
      dot(tip+3,y+15,14,1,2);dot(-15,y+3,13);
      line([[-8,y-2],[-14,y+.6],[tip+wiggle,y+7.6]],11,.66);
      dot(-15.5,y+2.7,14,.62,.62);dot(tip+2.6,y+13.2,13,.65,.7);
    }else{
      polygon([[3,y],[-5,y-5],[-14,y-4],[-21+wiggle,y+3],[-21+wiggle,y+10],[-16+wiggle,y+5],[-8,y+5],[-2,y+7]],mode==='cryomancer'?4:2);
      line([[1,y-1],[-6,y-4],[-13,y-3],[-20+wiggle,y+3]],mode==='cryomancer'?7:13,1.5);
      line([[-2,y+.2],[-9,y-1.7],[-14,y-.5],[-19+wiggle,y+3.9]],mode==='cryomancer'?5:12,.6);
      line([[-8,y+2.4],[-14,y+2.3],[-18+wiggle,y+6.5]],mode==='cryomancer'?7:13,.55);
    }
  }
  if(mode==='cryomancer')for(let i=0;i<=tier;i++)crystal(-12+i*5,head+1,i%2?5:-5,-8-i%3*2,2.5);
  // Undertow, main current, and the crest that peels away at the base.
  polygon([[drift-6,head+19],[drift+7,head+18],[8,-20],[3,-13],[-5+swash,-8],[-3+swash,-4],[6,-3],[16,-9],[13,-3],[6,0],[-8,0],[-15+swash,-5],[-13,-11],[-8,-17]],0);
  polygon([[drift-5,head+19],[drift+6,head+19],[7,-21],[1,-13],[-8+swash,-8],[-5+swash,-3],[5,-2],[13,-7],[11,-3],[4,-1],[-7,-1],[-13+swash,-5],[-11,-11],[-6,-17]],mode==='sunken'?3:11);
  polygon([[drift+5,head+19],[6,-21],[2,-15],[-3,-11],[-8+swash,-7],[-6+swash,-3],[4,-2],[0,-4],[0,-8],[7,-13],[10,-20]],mode==='cryomancer'?5:12);
  line([[drift+2,head+21],[4,-22],[-2,-16],[-9+swash,-9],[-8+swash,-6]],13,1.5);
  line([[-7,-3],[-2,-1],[6,-1],[10,-3],[14,-7]],mode==='sunken'?12:14);
  // The curved underpainting and short broken highlights follow the current.
  line([[drift-2,head+21],[-2,-16],[-7+swash,-11],[-11+swash,-6],[-7,-1.7]],mode==='sunken'?12:4,1.2);
  line([[drift+1,head+22],[2,-18],[-3,-14],[-7+swash,-10]],mode==='sunken'?13:14,.63);
  curve([drift+2.4,head+21], [4.1,-16.5], [-12+swash,-11],[-8.8+swash,-6],mode==='sunken'?11:13,.58);
  line([[-6+swash,-7.3],[-4+swash,-5.4],[1.8,-4.5],[4.2,-3.8]],mode==='cryomancer'?6:13,.67);
  line([[1.4,-1.8],[5.9,-2.3],[8.7,-3.7]],mode==='sunken'?13:14,.63);
  for(const [x,y] of [[-8+swash,-8],[-6+swash,-5],[-3,-2.7],[7,-2.8]])dot(x,y,mode==='sunken'?12:14,.65,.65);
  if(tier>=1){
    line([[-5,-20],[-14-tier,-14],[-18-tier,-8],[-15-tier,-4],[-12-tier,-4]],mode==='sunken'?11:12,2);
    line([[3,-16],[11+tier,-20],[17+tier,-18],[18+tier,-14],[14+tier,-12]],13,2);
    dot(17+tier,-11,14,2);dot(-17-tier,-10,13,1,2);
    line([[6,-16.8],[11+tier,-19.8],[15+tier,-18.4]],mode==='sunken'?12:14,.61);
    dot(-14-tier,-12,14,.65,.7);dot(14+tier,-13.1,14,.8,.65);
  }
  if(tier>=3){
    if(mode==='cryomancer'){
      crystal(-12,-6,-9,-10,3);crystal(11,-6,10,-13,3);
      crystal(13,-2,10,-4,2);dot(-20,-5,7,2,2);
    }else{
      const tint=mode==='sunken'?12:13;
      line([[-13,-13],[-19,-17],[-23,-15],[-25,-10],[-22,-8]],tint,2);
      line([[12,-13],[20,-12],[25,-16],[25,-21],[22,-24]],tint,2);
      dot(25,-21,14);dot(-24,-9,14);
    }
    const current=mode==='sunken'?12:mode==='cryomancer'?7:13;
    curve([-15,-14],[-20,-15],[-24,-13.5],[-23,-10],current,.6);
    curve([14,-13.5],[18,-11.5],[23,-14],[23.8,-16.5],current,.6);
    for(const [x,y] of [[-16,-7.9],[-20,-12.2],[13,-14.4],[21,-13.4]])dot(x,y,14,.68,.65);
  }
  // Head, shoulder line, tapered waist, and individually posed hands.
  polygon([[drift-5,head-3],[drift+1,head-6],[drift+6,head-4],[drift+9,head],[drift+7,head+6],[drift+3,head+8],[drift+6,head+10],[drift+9,head+15],[drift+5,head+22],[drift-5,head+22],[drift-4,head+16],[drift-7,head+11],[drift-1,head+7],[drift-3,head+5]],0);
  polygon([[drift+1,head-5],[drift+5,head-4],[drift+7,head],[drift+6,head+5],[drift+2,head+7],[drift-1,head+4],[drift-1,head]],12);
  polygon([[drift+4,head-3],[drift+7,head],[drift+5,head+5],[drift+2,head+6],[drift+3,head+2]],13);
  line([[drift-5,head+0],[drift-3,head-4],[drift+1,head-6],[drift+6,head-5]],mode==='sunken'?12:14);
  dot(drift+4,head+1,0,2);dot(drift+5,head+1,14);
  line([[drift+3.9,head-.3],[drift+5.3,head-.7],[drift+6.3,head+.15]],mode==='sunken'?13:14,.55);
  dot(drift+6.05,head+2.5,14,.63,.7);dot(drift+4.3,head+4.35,4,1.25,.65);
  dot(drift-1.1,head+4.4,mode==='base'?6:14,.8,1.3);
  polygon([[drift+2,head+7],[drift+4,head+10],[drift+7,head+12],[drift+5,head+17],[drift+4,head+21],[drift-4,head+20],[drift-2,head+16],[drift-5,head+11]],mode==='sunken'?4:11);
  line([[drift-4,head+11],[drift,head+12],[drift+2,head+16],[drift+2,head+20]],13);
  line([[drift+3,head+9],[drift+2,head+12],[drift+5,head+12]],14);
  line([[drift-3.5,head+13],[drift-1.2,head+14.2],[drift+.8,head+17.3],[drift+4.3,head+16.3]],mode==='base'?6:mode==='sunken'?12:6,.65);
  dot(drift+1.2,head+14.2,14,.85,.85);
  const hand=[18+drift+(pose===4?6:0),head+(pose>=3&&pose<=4?5:17)];
  for(const [points,accent] of [[[[drift-5,head+12],[drift-8,head+19],[drift-13+swash,head+24]],11],[[[drift+6,head+11],[drift+12,head+15],hand],12]]){
    line(points,0,4);line(points,accent,2);dot(points[2][0],points[2][1]-1,14,2);
    line([points[0],[points[1][0]-.35,points[1][1]+.25],[points[2][0]-.5,points[2][1]+.25]],13,.65);
  }
  if(pose===3||pose===4){
    const [x,y]=hand;
    polygon([[x-3,y-5],[x+1,y-8],[x+5,y-5],[x+4,y-1],[x,y]],mode==='sunken'?2:12);
    line([[x-2,y-5],[x+1,y-7],[x+4,y-5]],14);dot(x+1,y-4,14,2);dot(x+5,y-7,13,.8,.8);
    line([[x-.5,y-5.7],[x+1.1,y-6.4],[x+2.8,y-5],[x+2.3,y-2.7]],13,.62);
  }
}

function hardPixels(ctx,palette,kind) {
  const {width,height}=ctx.canvas;
  const image=ctx.getImageData(0,0,width,height),p=image.data;
  const colors=palette.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)));
  const material=new Int8Array(width*height).fill(-1);
  for(let i=0;i<p.length;i+=4){
    if(p[i+3]<125){p.fill(0,i,i+4);continue;}
    let nearest=0,best=Infinity;
    for(const [index,rgb] of colors.entries()){
      const d=(p[i]-rgb[0])**2+(p[i+1]-rgb[1])**2+(p[i+2]-rgb[2])**2;
      if(d<best){best=d;nearest=index;}
    }
    material[i/4]=nearest;
    p.set([...colors[nearest],255],i);
  }
  // Keep outlines and fine filigree clean. Restrict clustered half-tones to
  // the interior of large, flat faces so their facets still read at game zoom.
  for(let at=0;at<material.length;at++){
    const index=material[at];
    if(index<2||index===14||material[at-1]!==index||material[at+1]!==index||material[at-width]!==index||material[at+width]!==index)continue;
    const x=at%width,y=Math.floor(at/width);
    const cluster=(Math.imul(x>>1,1664525)^Math.imul(y>>1,1013904223))>>>0;
    const speckle=(Math.imul(x,45359)^Math.imul(y,28109))>>>0;
    const accent=kind==='nymph'?((x+y*2)%9===0?10:(cluster%7===0?-5:0)):(cluster%9===0?12:(speckle%11===0?-9:0));
    if(!accent)continue;
    for(let channel=0;channel<3;channel++)p[at*4+channel]+=accent+(channel===2?2:0);
  }
  ctx.putImageData(image,0,0);
}

for(const family of ['reef','fragment','nymph'])for(const mode of Object.keys(palettes)){
  const atlas=createCanvas(128*6,144*5),out=atlas.getContext('2d');out.imageSmoothingEnabled=false;
  for(let tier=0;tier<5;tier++)for(let pose=0;pose<6;pose++){
    const cell=createCanvas(128,144),ctx=cell.getContext('2d');
    const scale=(family==='fragment'?.47:family==='nymph'?.61:.67)+tier*(family==='fragment'?.052:.11);
    ctx.save();ctx.translate(64,132);ctx.scale(2*(family==='reef'?scale*.93:scale),2*scale);
    if(family==='nymph')nymph(ctx,mode,tier,pose);else reef(ctx,mode,tier,pose,family==='fragment');
    ctx.restore();hardPixels(ctx,family==='nymph'&&mode==='base'?surfaceNymphPalette:palettes[mode],family);
    out.drawImage(cell,pose*128,tier*144,128,144);
  }
  fs.writeFileSync(`assets/art/sprites/waverider-${family}-${mode}.png`,atlas.toBuffer('image/png'));
}
