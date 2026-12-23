import {ELITE_MODIFIERS} from './encounterData.js';
import {getEliteStatePresentation} from './eliteEncounterSystem.js';

const legacy={swift:'Swift',blink:'Blink',charger:'Charging',armoured:'Armoured',summoner:'Rune-Mad',
 fleeing:'Relic-Bearer',burning:'Burning',frozen:'Frozen',vampiric:'Vampiric',poisoned:'Poisoned'};
const known=m=>Object.hasOwn(ELITE_MODIFIERS,m)||Object.hasOwn(legacy,m);
export function modifierKinds(e){
 if(!e||e.hp<=0||e.dead||e.remove||e.alive===false||e.friendly||e.disposition==='friendly'||e.arenaDormant||e.dormant)return [];
 const ids=Array.isArray(e.eliteModifiers)?e.eliteModifiers.filter(known):[];
 if(known(e.eliteModifier)&&!ids.includes(e.eliteModifier))ids.push(e.eliteModifier);
 return [...new Set(ids)].slice(0,3);
}
export const modifierNames=ids=>ids.map(m=>ELITE_MODIFIERS[m]?.name||legacy[m]).join(' · ');

// Nine-pixel glyphs. # is enamel, + is the bright edge. The one-pixel
// contour keeps each silhouette readable against snow, grass and sky.
const marks={
 waller:    ['#f6ae63','++..++..+/##..##..#/#########/........./+++.+++++/###.#####/........./+++++.+++/#####.###'],
 shocker:   ['#ffdf42','.....++../....+#.../...+##.../..+##..../.++####+./....##+../...##+.../...#+..../..+......'],
 freezer:   ['#67ebff','....+..../.+..#..+./..+.#.+../...###.../++##+##++/...###.../..+.#.+../.+..#..+./....+....'],
 molten:    ['#ff6429','....+..../....#+.../...###+../.+.###+../.#######./+###+###./+##++###./.##+++#../..####...'],
 vortex:    ['#c587ff','..+++++../.##...#+./##.....#+/#..++..##/#..#...##/##..####./.##....../..####+../....++...'],
 artillery: ['#ffae4b','....+..../..#####../.#+.#.+#./.#.....#./++#.+.#++/.#.....#./.#+.#.+#./..#####../....+....'],
 bulwark:   ['#ffe599','....+..../.+++#+++./.+######./.+##.###./.+##.###./..+#.##../..+###.../...+#..../....+....'],
 regenerator:['#62ed81','....+..../...+##.../...+##.../++.+##.++/##+.#.+##/###++####/.#######./...+#..../....#....'],
 swift:     ['#8dfcd5','........./.+...+.../.#+..#+../.##+.##+./..##+.##+/.##+.##+./.#+..#+../.+...+.../.........'],
 blink:     ['#b29aff','...+...../...#...+./..+#+..#./+#######+/..+#+..#./...#...+./...#...../...+...+./.........'],
 charger:   ['#ff8854','.......++/.....+###/....+####/......###/...++..##/..+#...#./.+#....../+#......./#........'],
 armoured:  ['#a4ccff','...+++.../..+###+../.+######./.+######./.#..#..#./.##.#.##./.##.#.##./.##...##./.#.....#.'],
 summoner:  ['#f7a6ff','....+..../.+..#..+./..+.#.+../...###.../..+###+../.+#.#.#+./..+.#.+../...###.../....+....'],
 fleeing:   ['#ffce63','..+++++../.+######./.+######./..+####../...+##.../....#..../...+#..../..+####../.........'],
 burning:   ['#ff9852','.....+.../..+..#+../..#+..#+./..##+..#./.+###+.../##++##+#./###+####./.######../..####...'],
 frozen:    ['#a2c5ff','....+..../...++#.../..+#+##../.+##+###./.+##+###./..+#+##../...++#.../....#..../....+....'],
 vampiric:  ['#ff4561','....+..../....#..../...+##.../...+##.../..+####../.+######./.+######./..#####../...###...'],
 poisoned:  ['#b6ef40','..+++++../.+######./+########/#..###..#/#..###..#/.###.###./..#####../..#.#.#../..#.#.#..']
};

const glyphs=new Map();
function icon(id){
 if(glyphs.has(id))return glyphs.get(id);
 const [color,pattern]=marks[id],tile=document.createElement('canvas');
 tile.width=tile.height=11;
 const ctx=tile.getContext('2d'),rows=pattern.split('/');
 for(const border of [true,false])rows.forEach((row,y)=>{
  for(let x=0;x<row.length;x++){
   if(row[x]==='.')continue;
   ctx.fillStyle=border?'#110f19':row[x]==='+'?'#fff6df':color;
   if(border)ctx.fillRect(x,y,3,3);
   else ctx.fillRect(x+1,y+1,1,1);
  }
 });
 glyphs.set(id,tile);
 return tile;
}

export function drawModifierIcons(ctx,ids,x,y,size){
 const step=size+2,left=Math.round(x-((ids.length-1)*step+size)/2);
 ctx.save();
 ctx.imageSmoothingEnabled=false;
 ids.forEach((id,i)=>ctx.drawImage(icon(id),left+i*step,Math.round(y-size/2),size,size));
 ctx.restore();
}

// Keep the combined glow transparent. Stacked colors lie side by side
// in the same order as their glyphs. A casting elite brightens briefly.
export function eliteAura(e,ids,time,paint){
 if(!ids.length)return;
 const state=getEliteStatePresentation(e);
 const scale=e.isBoss||e.worldBoss||e.bossType?1.55:e.lastwatchCastellan?1.24:1;
 const pulse=.42+.032*Math.sin(time*2.6+e.x*.01);
 for(const [i,id] of ids.entries()){
  const heal=id==='regenerator'&&(e.eliteHealing||state.healReleased);
  const guard=id==='bulwark'&&e.eliteGuardActive;
  const strength=heal?.13:guard?.09:0;
  const offset=(i-(ids.length-1)*.5)*scale*20;
  const width=(ids.length===1?42:34)*scale;
  paint(marks[id][0],offset,width,48*scale,(pulse+strength)/Math.sqrt(ids.length));
 }
}

export function drawClassicAura(ctx,e,camera,ids,time){
 eliteAura(e,ids,time,(color,offset,w,h,alpha)=>{
  ctx.save();ctx.translate(e.x-camera.x+offset,e.y-camera.y-h*.42);
  ctx.scale(w,h);
  const glow=ctx.createRadialGradient(0,0,0,0,0,1);
  glow.addColorStop(0,color);glow.addColorStop(.52,color+'96');glow.addColorStop(1,color+'00');
  ctx.globalAlpha*=alpha;ctx.fillStyle=glow;ctx.fillRect(-1,-1,2,2);
  ctx.restore();
 });
}

// One depth-tested, non-depth-writing effect per modifier, just behind
// the actor. A soft falloff in the shader leaves the sprite untouched.
const auraMaterial=Object.freeze({solidColors:true,eliteAura:true});
export function drawPerspectiveAura(pass,c,e,z,ids,time){
 const batch=pass.batch(auraMaterial);
 eliteAura(e,ids,time,(color,offset,w,h,alpha)=>{
  const ink=parseInt(color.slice(1),16);
  const rgb=(ink>>19)*1024+((ink>>11)&31)*32+((ink>>3)&31);
  const corner=(side,lift)=>[e.x+c.sin+(offset+side)*c.cos,e.y-c.cos+(offset+side)*c.sin,z+h*.65+lift];
  batch.face(corner(-w,h),corner(w,h),corner(w,-h),corner(-w,-h),-1,-1,1,1,rgb,alpha);
 });
}
