import {activeFaeWings} from './faeTuning.js';

// One half of the wing sprite, mirrored behind the actor. The internal ribs
// stay pale as the outer pixels fade so the pose reads on a dark or light map.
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

export function drawFaeWings(ctx,actor,now=performance.now()/1000){
  const buff=activeFaeWings(actor,now);
  if(!buff)return;
  const age=now-buff.startedAt,remaining=buff.until-now;
  const opening=Math.min(1,Math.max(.13,age/.32));
  const flutter=.9+.1*Math.sin(age*19);
  ctx.save();
  ctx.globalAlpha*=Math.min(1,remaining/.72)*.87;
  for(const [row,columns] of wing.entries()){
    for(let col=0;col<columns.length;col++){
      const shade=palette[columns[col]];
      if(!shade)continue;
      const reach=Math.round(6+col*2*opening*flutter);
      const y=-52+row*2+Math.round((1-opening)*11);
      ctx.fillStyle=shade;
      ctx.fillRect(reach,y,2,2);
      ctx.fillRect(-reach-2,y,2,2);
    }
  }
  ctx.restore();
}
