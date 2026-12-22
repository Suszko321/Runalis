// One item-to-sprite lookup for inventory, equipped slots and ground drops.
// Registered outfits and armory pieces retain their dedicated art.
import {BOSS_ARMORY_ART} from './bossArmoryArtData.js';
import {fittedWearable} from './playerWearableArt.js';
import {weaponArtIndex} from './equipmentArt.js';
import {asset} from './spriteArt.js';
import {factionWeaponCell} from './factionEquipmentArt.js';

const extra=i=>['icons-extra',i,4,4],core=i=>['icons-core',i,4,4],
 supply=i=>['icons-materials',i,4,4],relic=i=>['highland-relics',i,4,4];
const special={
 orvaneSalve:10,orvaneVigilScroll:6,orvanePealScroll:5,ashrose:15,
 lastDawnArchiveKey:8,banditToken:14,buriedNameTablet:14,hollowGem:12,redSealFragment:12,
 wayfarerSweepScroll:5,wayfarerRayScroll:6,wayfarerAidScroll:7,
 summonWolfScroll:5,summonDemonScroll:7,guardScroll:6
};
export function itemSprite(item,profile={}){
 const id=item?.id||profile.itemId;
 if(!id)return null;
 const fit=fittedWearable(id);
 if(fit)return [fit.sheet+'-icons',fit.row,fit.iconColumns,1];
 const boss=BOSS_ARMORY_ART[id];
 if(boss)return [boss.iconSheet||boss.sheet,0,1,1];
 if(id==='tideglassRapier')return ['tideglass-rapier',0,1,1];
 if(item.slot==='weapon'||profile.slot==='weapon'){
  const faction=factionWeaponCell(profile);
  if(faction!=null)return ['highland-armory',faction,4,4];
  const index=weaponArtIndex(id,profile);
  if(index!=null)return [index>=16?'arcane-special':'weapons-equipped',index%16,4,4];
 }
 if(Object.hasOwn(special,id))return relic(special[id]);
 if(item.type==='currency')return core(11);
 if(item.type==='scroll')return core(15);
 if(item.type==='fish')return extra(9);
 if(/pickaxe/i.test(id))return supply(0);
 if(/rod$|tackle|hook/i.test(id))return supply(1);
 if(/sickle|scythe/i.test(id))return supply(2);
 if(/hatchet|axe$/i.test(id))return supply(3);
 if(/knife/i.test(id))return core(1);
 if(/stew|soup|broth|feast/i.test(id))return supply(4);
 if(/ashfruit/i.test(id))return supply(5);
 if(/feather/i.test(id))return supply(6);
 if(/scrap|plate|steel|silver/i.test(id))return supply(7);
 if(/dust|ash$|residue/i.test(id))return supply(8);
 if(/root|seed/i.test(id))return supply(9);
 if(/resin/i.test(id))return supply(10);
 if(/sap|ichor|draught|distillate|oil/i.test(id))return supply(11);
 if(/fang|sinew/i.test(id))return supply(12);
 if(/eye/i.test(id))return supply(13);
 if(/purse/i.test(id))return supply(14);
 if(/hide/i.test(id))return supply(15);
 if(/bark|timber|wood|log|branch/i.test(id))return extra(12);
 if(/fiber|cloth/i.test(id))return extra(13);
 if(/bone/i.test(id))return extra(14);
 if(/shard|crystal|quartz|glass|gem|ward|splinter/i.test(id))return extra(15);
 if(/ore|stone/i.test(id))return core(13);
 if(/key/i.test(id))return core(14);
 if(/tonic|potion|extract/i.test(id))return core(10);
 if(/elixir|fortifier|essence/i.test(id))return extra(5);
 if(/cap$/i.test(id))return extra(11);
 if(/skewer|roast|ration/i.test(id))return extra(10);
 if(/fish/i.test(id))return extra(9);
 if(item.type==='food')return extra(8);
 if(item.type==='reagent'||/mint|herb|leaf|flower|petal|sage|moss|poppy|fern|reed|vine/i.test(id))return core(12);
 if(/map|chart|plan|formula/i.test(id))return core(15);
 if(item.type==='quest')return relic(9);
 if(/core|fragment|sigil|relic/i.test(id))return relic(12);
 return null;
}

export function itemSpriteMarkup([name,index,cols,rows]){
 const dx=cols>1?index%cols*100/(cols-1):0,dy=rows>1?Math.floor(index/cols)*100/(rows-1):0;
 return `<span class="runalis-art-icon inventory-art-icon" aria-hidden="true" style="background-image:url('assets/art/sprites/${name}.png');background-size:${cols===1?'contain':cols*100+'% '+rows*100+'%'};background-position:${cols===1?'center':dx+'% '+dy+'%'};background-repeat:no-repeat"></span>`;
}

export function drawItemSprite(c,icon,x,y,size){
 if(!icon)return false;
 const [sheet,index,cols,rows]=icon,art=asset(sheet);
 if(!art?.ready)return false;
 const image=art.image,sw=image.width/cols,sh=image.height/rows;
 const scale=size/Math.max(sw,sh),w=Math.round(sw*scale),h=Math.round(sh*scale);
 c.save();c.imageSmoothingEnabled=false;
 c.drawImage(image,index%cols*sw,Math.floor(index/cols)*sh,sw,sh,Math.round(x-w/2),Math.round(y-h/2),w,h);
 c.restore();
 return true;
}
