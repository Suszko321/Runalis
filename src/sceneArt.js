// Set dressing and cinematic effects only: world objects/tiles are never edited.
import {drawPropSprite} from './spriteArt.js';
import {drawTownDetailArt,drawEnvironmentProp} from './environmentArt.js';
import {drawSkillReleaseArt} from './combatArt.js';
import {caravanRallies} from './caravanAssault.js';

export function drawSceneArtBack(ctx,world,camera) {
  if(world.mode==='saintOrvane'){
    ctx.save();
    const left=Math.max(0,Math.floor(camera.x/32)),top=Math.max(0,Math.floor(camera.y/32));
    const right=Math.min(world.width,Math.ceil((camera.x+ctx.canvas.width)/32)),bottom=Math.min(world.height,Math.ceil((camera.y+ctx.canvas.height)/32));
    for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
      const tile=world.tiles[y][x],px=Math.round(x*32-camera.x),py=Math.round(y*32-camera.y);
      if(tile.biome!=='stone'||!tile.passable)continue;
      ctx.fillStyle=['#746e60','#80796a','#827c6e','#766f61'][(x*7+y*3)%4];ctx.fillRect(px,py,32,32);
      ctx.fillStyle='#625e54';ctx.fillRect(px,py+30,32,2);ctx.fillRect(px+(y%2)*16,py,1,30);
      if(x===58||x===64){ctx.fillStyle='#c4aa73';ctx.fillRect(px+15,py,3,32);}
      if(x===61&&y%4===0){
        ctx.fillStyle='#cbb786';ctx.beginPath();ctx.moveTo(px+16,py+4);ctx.lineTo(px+24,py+16);ctx.lineTo(px+16,py+28);ctx.lineTo(px+8,py+16);ctx.fill();
      }
    }
    ctx.restore();
  }
  if(world.mode==='maraHouse') {
    const x=Math.round(5*32-camera.x),y=Math.round(6*32-camera.y);
    if(!drawTownDetailArt(ctx,15,x+64,y+96,145,112)){
    ctx.save();ctx.fillStyle='#272f27';ctx.fillRect(x-2,y-2,132,100);
    ctx.fillStyle='#5c4534';ctx.fillRect(x,y,128,96);
    ctx.strokeStyle='#b19158';ctx.lineWidth=2;ctx.strokeRect(x+6,y+6,116,84);
    ctx.strokeStyle='#8e7149';ctx.strokeRect(x+10,y+10,108,76);
    for(let i=16;i<116;i+=12){ctx.fillStyle='#a08453';ctx.fillRect(x+i,y+16,4,4);ctx.fillRect(x+i,y+76,4,4);}
    for(let i=0;i<128;i+=5){ctx.fillStyle='#aa956f';ctx.fillRect(x+i,y-4,2,4);ctx.fillRect(x+i,y+96,2,4);}
    ctx.translate(x+64,y+48);ctx.rotate(Math.PI/4);ctx.strokeStyle='#aa8655';ctx.strokeRect(-17,-17,34,34);ctx.strokeRect(-10,-10,20,20);ctx.restore();
    }
  }
  if(world.mode!=='act1Opening')return;
  drawWreckage(ctx,world,camera);
  // Plant only in the existing impassable border; roadside silhouettes do not
  // imply new collision on walkable grass or roads.
  const first=Math.max(1,Math.floor(camera.x/128)-1),last=Math.min(14,Math.ceil((camera.x+ctx.canvas.width)/128)+1);
  for(let i=first;i<=last;i++) {
    const x=i*128-camera.x;
    drawPropSprite(ctx,i%3?9:8,x,65-camera.y,.95+(i%3)*.12);
    drawPropSprite(ctx,i%3?8:9,x+48,world.height*32-38-camera.y,1.05);
  }
  // Low-profile scattered grass and roadside stones stay decorative.
  for(let i=0;i<70;i++) {
    const wx=80+i*26,wy=(i%2?11:18)*32+(i%5)*7;
    const x=Math.round(wx-camera.x),y=Math.round(wy-camera.y);
    if(x<0||x>ctx.canvas.width||y<0||y>ctx.canvas.height)continue;
    if(drawEnvironmentProp(ctx,'tallGrassPatch',x,y,{scale:.35}))continue;
    ctx.fillStyle=i%3?'#667042':'#7b7354';
    ctx.fillRect(x,y,2,4);ctx.fillRect(x-3,y+2,2,3);ctx.fillRect(x+3,y+1,2,4);
  }
}

function drawWreckage(ctx,world,camera) {
  const at=(tx,ty)=>[(tx+.5)*32-camera.x,(ty+.5)*32-camera.y];
  ctx.save();
  // The two wheel ruts weave past each wreck, with splintered boards where
  // carts were driven off the road. All marks lie flat on traversable ground.
  for(const offset of [-9,9]) {
    ctx.strokeStyle='rgba(31,24,21,.33)';ctx.lineWidth=3;
    ctx.beginPath();
    for(let i=0;i<=58;i++){
      const x=i*32-camera.x,y=(15.15+Math.sin(i*.17)*.9)*32+offset-camera.y;
      if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.stroke();
  }
  for(const wagon of world.objects.filter(o=>o.propType==='supplyWagon')){
    const x=wagon.x-camera.x,y=wagon.y-camera.y;
    if(x < -180 || x > ctx.canvas.width+180)continue;
    ctx.fillStyle='rgba(31,23,24,.42)';ctx.beginPath();ctx.ellipse(x+12,y+5,62,18,-.12,0,Math.PI*2);ctx.fill();
    for(let i=0;i<5;i++){
      ctx.save();ctx.translate(x-56+i*22,y+19+i%3*5);ctx.rotate(Math.sin(i*5+wagon.x)*.7);
      ctx.fillStyle=i%2?'#554337':'#766049';ctx.fillRect(-9,-2,15+i*2,3);ctx.restore();
    }
  }
  ctx.restore();
  ctx.save();
  // A sheared axle and its iron hoop mark the baggage rendezvous.
  const [bx,by]=at(27,12);
  ctx.translate(bx,by);ctx.rotate(-.28);
  ctx.fillStyle='#302a27';ctx.fillRect(-25,4,54,6);
  ctx.fillStyle='#91704d';ctx.fillRect(-26,2,42,4);
  ctx.translate(-19,11);ctx.scale(1,.7);
  ctx.strokeStyle='#3c3530';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,13,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle='#ac8860';ctx.lineWidth=2;
  for(let i=0;i<3;i++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.moveTo(-11,0);ctx.lineTo(11,0);ctx.stroke();}
  ctx.restore();
  // The Order's standards flank the relic. Their split red pennants lean into the wind.
  for(const [tx,ty] of [[35,12],[39,16]]){
    const [x,y]=at(tx,ty),wind=Math.sin(world.opening.elapsed*2+tx)*2;
    ctx.save();ctx.translate(x,y);ctx.fillStyle='#51443d';ctx.fillRect(-1,-52,3,52);
    ctx.fillStyle='#8b3736';ctx.beginPath();ctx.moveTo(1,-49);ctx.lineTo(24,-46+wind);
    ctx.lineTo(17,-39+wind);ctx.lineTo(24,-34+wind);ctx.lineTo(1,-37);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#e0ae73';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(4,-41);
    ctx.lineTo(9,-46);ctx.lineTo(14,-40);ctx.stroke();ctx.restore();
  }
}

export function drawSceneArtFront(ctx,world,player,camera) {
  if(world.mode!=='act1Opening')return;
  const time=Number(world.opening?.elapsed||0);
  const intensity=.85;
  ctx.save();
  for(const object of world.objects||[]) {
    if(object.propType!=='supplyWagon')continue;
    const x=object.x-camera.x,y=object.y-camera.y;
    if(x<-120||x>ctx.canvas.width+120)continue;
    const glow=ctx.createRadialGradient(x,y-7,4,x,y-7,100);
    glow.addColorStop(0,'rgba(255,126,41,.28)');glow.addColorStop(1,'rgba(240,90,31,0)');
    ctx.fillStyle=glow;ctx.fillRect(x-100,y-107,200,200);
    // Long rolling plumes carry the eye downwind beyond the sprite-sized flames.
    for(let i=0;i<8;i++){
      const age=(time*.17+i/8)%1, radius=8+age*28;
      const sx=x+12-age*56+Math.sin(i+time*.6)*6,sy=y-30-age*130;
      const smoke=ctx.createRadialGradient(sx,sy,1,sx,sy,radius);
      smoke.addColorStop(0,'rgba(44,34,40,'+((1-age)*.48)+')');smoke.addColorStop(1,'rgba(57,41,46,0)');
      ctx.fillStyle=smoke;ctx.fillRect(sx-radius,sy-radius,radius*2,radius*2);
    }
    ctx.save();ctx.filter='grayscale(1) brightness(.45)';
    const rasterSmoke=drawSkillReleaseArt(ctx,'smoke',x+18,y-55,64,(time*.35)%1,.36*intensity);ctx.restore();
    if(rasterSmoke){
      for(let i=0;i<3;i++)drawSkillReleaseArt(ctx,'fire',x-18+i*18,y-18,30,(time*.8+i*.22)%1,.9);
      continue;
    }
    for(let i=0;i<12;i++) {
      const age=(time*.55+i*.137)%1;
      ctx.globalAlpha=(1-age)*.16*intensity;ctx.fillStyle='#252321';
      const size=Math.round(7+age*24);
      ctx.fillRect(Math.round(x+Math.sin(i*3+time*.6)*12+age*24),Math.round(y-26-age*100),size,size);
    }
    for(let i=0;i<7;i++) {
      const phase=(time*1.5+i*.17)%1;
      ctx.globalAlpha=(1-phase)*.85;ctx.fillStyle=i%2?'#efa13b':'#f3d38c';
      ctx.fillRect(Math.round(x-24+i*8+Math.sin(time*3+i)*3),Math.round(y-12-phase*28),3,Math.round(7+phase*9));
    }
  }
  ctx.restore();
  drawCaravanSky(ctx,world,player,camera);
}

function drawCaravanSky(ctx,world,player,camera) {
  const {stage,elapsed,stageTime} = world.opening;
  const w=ctx.canvas.width,h=ctx.canvas.height;
  const rally=caravanRallies[stage];
  const breach=stage==='breach', toll=stage==='lastToll';
  const echo=world.enemies.find(e=>e.caravanEcho);
  const relic=world.objects.find(o=>o.id==='artifactWagon');
  ctx.save();
  if (stage==='rescued') {
    const fade=Math.min(1,stageTime/1.45);
    ctx.fillStyle='rgba(27,18,30,'+(fade*.94)+')';ctx.fillRect(0,0,w,h);
    ctx.restore();return;
  }
  const dusk=ctx.createLinearGradient(0,0,w,h);
  dusk.addColorStop(0,'rgba(34,29,48,.31)');dusk.addColorStop(.5,'rgba(65,39,41,.04)');
  dusk.addColorStop(1,'rgba(120,49,30,.22)');ctx.fillStyle=dusk;ctx.fillRect(0,0,w,h);
  // Wind carries sparks west along the whole route, even between the fires.
  ctx.fillStyle='#ffb660';
  for(let i=0;i<32;i++){
    const x=((i*139-elapsed*(21+i%12)-camera.x*.27)%w+w)%w;
    const y=((i*73-elapsed*(11+i%6)-camera.y*.18)%h+h)%h;
    ctx.globalAlpha=.22+(i%5)*.08;ctx.fillRect(Math.floor(x),Math.floor(y),i%3+2,1);
  }
  ctx.globalAlpha=1;
  const pilgrim=world.objects.find(o=>o.id==='pilgrimMother');
  if (pilgrim && ['crossing','shieldLine','reliquary'].includes(stage) && !player.story?.flags?.opening?.caravanPilgrimsSafe) {
    const x=Math.round(pilgrim.x-camera.x),y=Math.round(pilgrim.y-camera.y-70);
    ctx.fillStyle='#264944';ctx.fillRect(x-8,y-8,16,16);
    ctx.fillStyle='#a4e6c3';ctx.fillRect(x-2,y-5,4,10);ctx.fillRect(x-5,y-2,10,4);
  }
  if (rally) {
    const color=stage==='crossing'?'#9de2f2':'#f6cb75';
    const x=rally.x-camera.x,y=rally.y-camera.y;
    if(stage==='crossing'){
      const lamp=ctx.createRadialGradient(x,y-61,1,x,y-61,35);
      lamp.addColorStop(0,'rgba(148,228,255,.8)');lamp.addColorStop(1,'rgba(113,211,252,0)');
      ctx.fillStyle=lamp;ctx.fillRect(x-35,y-96,70,70);
    }
    ctx.strokeStyle=color;ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(x,y,25+Math.sin(elapsed*2)*3,9,0,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle=color;
    ctx.beginPath();ctx.moveTo(x-5,y-33);ctx.lineTo(x,y-26);ctx.lineTo(x+5,y-33);ctx.fill();
  }
  if (relic && (stage==='sealGuard'||breach||echo)) {
    const x=(echo?.x??relic.x)-camera.x,y=(echo?.y??relic.y)-camera.y;
    const rise=breach?Math.min(1,stageTime/3.4):echo?1:.18;
    const spread=toll?Math.min(1,stageTime/3.5):0;
    const shade=ctx.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'rgba(25,15,47,'+(.16+rise*.32)+')');shade.addColorStop(1,'rgba(58,31,44,.06)');
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
    ctx.save();ctx.translate(x,y);
    const beam=ctx.createLinearGradient(0,-320,0,0);
    beam.addColorStop(0,'rgba(255,225,167,0)');beam.addColorStop(1,'rgba(255,214,135,'+(.15+rise*.27)+')');
    ctx.fillStyle=beam;
    ctx.beginPath();ctx.moveTo(-12,3);ctx.lineTo(-85,-320);ctx.lineTo(85,-320);ctx.lineTo(12,3);ctx.fill();
    // Fractured aureole above the wagon, then above the manifested figure.
    ctx.translate(0,-52-rise*96);
    for(let ring=0;ring<2;ring++){
      const radius=13+rise*(20+ring*12)+spread*35;
      ctx.strokeStyle=ring?'#b69d82':'#ffe0a0';ctx.lineWidth=ring?2:4;
      for(let k=0;k<8;k++){
        const a=k*Math.PI/4+elapsed*.12*(ring?-1:1);
        ctx.beginPath();ctx.arc(0,0,radius,a,a+.57);ctx.stroke();
      }
    }
    // Feather-shaped shards unfold in mirrored fans during the last toll.
    ctx.fillStyle='rgba(255,228,176,'+(.22+spread*.47)+')';
    for(const side of [-1,1])for(let feather=0;feather<6;feather++){
      const reach=(26+rise*32+spread*110)*(1-feather*.078);
      const y0=feather*5;
      ctx.beginPath();ctx.moveTo(side*14,16+y0);ctx.lineTo(side*reach,-27+y0*2);
      ctx.lineTo(side*(reach-12),y0*2);ctx.closePath();ctx.fill();
    }
    ctx.restore();
    if(toll){
      const veil=ctx.createRadialGradient(player.x-camera.x,player.y-camera.y,2,player.x-camera.x,player.y-camera.y,Math.max(w,h));
      veil.addColorStop(0,'rgba(255,241,208,'+(spread*spread*.84)+')');veil.addColorStop(1,'rgba(248,193,111,'+(spread*.68)+')');
      ctx.fillStyle=veil;ctx.fillRect(0,0,w,h);
    }
  }
  ctx.restore();
}
