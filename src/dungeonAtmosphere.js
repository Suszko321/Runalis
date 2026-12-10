import {isTilePassable} from './world.js';

// Hue, airborne material, light geometry. Named sites take priority over their
// shared generation theme (several very different crypts use the grave theme).
const sites = [
  [/farmstead/i, 17, 'ash', 'shaft'],
  [/purification/i, 68, 'spark', 'window'],
  [/confession/i, 293, 'wisp', 'window'],
  [/choirReliquary/i, 224, 'feather', 'pool'],
  [/lightstorm/i, 272, 'spark', 'fissure'],
  [/namelessVault/i, 194, 'star', 'pool'],
  [/worldroot/i, 126, 'spore', 'fissure'],
  [/orchard/i, 28, 'ash', 'pool'],
  [/thornrootHollow|lastwatch crypts/i, 199, 'ash', 'shaft'],
  [/hollowRoot|grove|thorn/i, 104, 'spore', 'pool'],
  [/iron|mine/i, 32, 'spark', 'shaft'],
  [/veyr|castle/i, 340, 'cinder', 'window'],
  [/demon|lastDawn|cult/i, 9, 'ember', 'fissure'],
  [/shatteredChoir/i, 202, 'feather', 'window'],
  [/ascensionSpire/i, 267, 'star', 'shaft'],
  [/lastStandBastion/i, 42, 'ash', 'window'],
  [/forgottenOssuary/i, 167, 'wisp', 'pool'],
  [/unfinishedHour/i, 48, 'sand', 'shaft'],
  [/zarynth/i, 194, 'drop', 'window'],
  [/well|aqueduct/i, 205, 'drop', 'pool'],
  [/chapel|holy/i, 51, 'star', 'window'],
  [/ruin/i, 214, 'sand', 'shaft'],
  [/grave|crypt/i, 155, 'wisp', 'fissure']
];
const cache=new WeakMap();
function setting(world){
  const key=[world.dungeonId,world.name,world.theme,world.seed,world.floor].join('|');
  const old=cache.get(world);
  if(old?.key===key)return old;
  let seed=2166136261;
  for(const ch of key)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
  const match=[world.dungeonId,world.name,world.theme].reduce((found,id)=>found||sites.find(([pattern])=>pattern.test(id||'')),null) || sites[seed%sites.length];
  const [,base,material,shape]=match;
  const result={key,seed,hue:base+seed%15-7,material,shape};
  cache.set(world,result);return result;
}
const wrap=(n,m)=>((n%m)+m)%m;

export function drawDungeonAtmosphere(ctx,world,camera,viewport){
  const {seed,hue,material,shape}=setting(world);
  const w=viewport?.width||ctx.canvas.width,h=viewport?.height||ctx.canvas.height;
  const tile=world.tileSize||32, span=tile*7;
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const t=still?0:performance.now()*.001;
  ctx.save();
  // Sample a fixed world grid. Pools never slide with the camera or appear in rock.
  for(let row=Math.floor(camera.y/span)-1;row<=Math.ceil((camera.y+h)/span);row++){
    for(let col=Math.floor(camera.x/span)-1;col<=Math.ceil((camera.x+w)/span);col++){
      const hash=(Math.imul(col,73856093)^Math.imul(row,19349663)^seed)>>>0;
      const wx=(col+.2+(hash%60)/100)*span,wy=(row+.2+((hash>>>8)%60)/100)*span;
      if(!isTilePassable(world,Math.floor(wx/tile),Math.floor(wy/tile)))continue;
      const x=wx-camera.x,y=wy-camera.y;
      ctx.save();ctx.translate(x,y);
      const radius=66+hash%34;
      if(shape==='shaft'||shape==='window'){ctx.rotate(.35);ctx.scale(.54,1.6);}
      if(shape==='fissure'){ctx.rotate(-.42);ctx.scale(1.45,.32);}
      const light=ctx.createRadialGradient(0,0,2,0,0,radius);
      light.addColorStop(0,`hsla(${hue},85%,66%,.31)`);light.addColorStop(1,`hsla(${hue},75%,54%,0)`);
      ctx.fillStyle=light;ctx.fillRect(-radius,-radius,radius*2,radius*2);
      if(shape==='window'){
        ctx.fillStyle=`hsla(${hue},85%,78%,.09)`;
        for(let k=-1;k<=1;k++)ctx.fillRect(k*12-5,-34,9,65);
      }
      ctx.restore();
      // Short cycles fade at both ends, so looping particles never snap across a room.
      for(let i=0;i<5;i++){
        const phase=wrap(t*(material==='spark'||material==='drop'?.55:.13)+hash%71*.017+i*.218,1);
        const drift=Math.sin(phase*6.28+i)*9;
        let px=x+((hash>>>(i*3))%62)-31,py=y-35;
        let dx=2,dy=2;
        switch(material){
          case 'drop': py+=phase*65;dy=7;break;
          case 'sand': px+=phase*8;py+=phase*46;dy=3;break;
          case 'spark': px+=phase*(i-2)*13;py-=52*phase*(1-phase)*4;dy=4;break;
          case 'feather': px+=drift*2;py+=phase*42;dx=5;break;
          case 'ash': px+=phase*36;py+=phase*25+drift*.4;dx=3;break;
          case 'wisp': px+=drift*1.5;py-=phase*33;dy=5;break;
          case 'star': px+=drift*.25;py-=phase*12;dx=4;break;
          case 'spore': px+=drift;py+=Math.cos(phase*6.28+i)*12;break;
          default: px+=drift*(material==='cinder'?2:.6);py-=phase*49;dy=3;
        }
        ctx.fillStyle=`hsla(${hue},77%,80%,${Math.sin(phase*Math.PI)*.68})`;
        ctx.fillRect(Math.round(px),Math.round(py),dx,dy);
      }
    }
  }
  ctx.restore();
}
