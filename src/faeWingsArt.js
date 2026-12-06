import {activeFaeWings} from './faeTuning.js';

// One wing sampled around its root, where column zero meets row nine.
const wing=[
  '               12',
  '          1122231',
  '       112443331',
  '     12234333221',
  '    12343332221',
  '   12433233321',
  '  12342333221',
  ' 12343332211',
  '1234333211',
  '12332221',
  '123332221111',
  ' 12433223221',
  '  123422331',
  '   12333221',
  '    122321',
  '     1121'
];
const palette=['','#49225f','#8f54b9','#cc97ec','#f1d8f7'];
const rearPair={rootX:3,rootY:-16,span:1.85,height:1.62,lift:.21,opacity:1};
const frontPair={rootX:4,rootY:-17,span:1.55,height:1.42,lift:.08,opacity:1};
const sideFar={rootX:5,rootY:-15,span:1.18,height:1.24,lift:-.19,opacity:.6};
const sideNear={rootX:4,rootY:-17,span:1.68,height:1.52,lift:.34,opacity:1};

export function drawFaeWings(ctx,actor,{facing,bob,now}){
  const buff=activeFaeWings(actor,now);
  if(!buff)return;
  const age=now-buff.startedAt,remaining=buff.until-now;
  const opening=Math.min(1,Math.max(.13,age/.32));
  const flutter=.9+.1*Math.sin(age*19);
  const side=facing==='left'||facing==='right';
  ctx.save();
  ctx.globalAlpha*=Math.min(1,remaining/.72)*.87;
  if(side){
    const behind=facing==='right'?-1:1;
    drawWing(ctx,sideFar,behind,bob,opening,flutter);
    drawWing(ctx,sideNear,behind,bob,opening,flutter);
  }else{
    const pose=facing==='up'?rearPair:frontPair;
    drawWing(ctx,pose,-1,bob,opening,flutter);
    drawWing(ctx,pose,1,bob,opening,flutter);
  }
  ctx.restore();
}

function drawWing(ctx,pose,direction,bob,opening,flutter){
  const {rootX,rootY,span,height,lift,opacity}=pose;
  const reach=span*opening*flutter;
  ctx.save();
  ctx.globalAlpha*=opacity;
  for(let row=0;row<wing.length;row++){
    const columns=wing[row];
    for(let col=0;col<columns.length;col++){
      const shade=palette[columns[col]];
      if(!shade)continue;
      const distance=col*reach;
      const x=Math.round(rootX+distance),y=Math.round(rootY+bob+(row-9)*height-distance*lift);
      ctx.fillStyle=shade;
      ctx.fillRect(direction===1?x:-x-2,y,2,2);
    }
  }
  ctx.restore();
}
