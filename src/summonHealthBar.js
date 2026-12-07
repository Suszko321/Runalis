import {asset} from './spriteArt.js';
import {getSummonEvolutionStage,getSummonAssetHpOffset} from './codeAssets.js';
import {summonEvolutionPresentation} from './summonEvolution.js';
import {PETAL_SUMMON_ART} from './petalknightSummonArt.js';
import {batBeastEvolution} from './batBeastEvolution.js';

// Body extents relative to the summon origin, excluding transparent atlas
// padding. Use a stable envelope across poses so attacks do not bounce the bar.
const groundBodies={
  skeletonServant:[48,35],skeletalKnight:[56,36],lich:[50,32],lichLord:[59,45],
  thornling:[33,25],thornbeast:[43,34],elderThornbeast:[47,45],thornTitan:[54,49],
  lesserHorror:[26,25],starlessHorror:[40,33],manyEyedHorror:[57,36],oldHorror:[51,47],
  wolf:[31,34],miniDemon:[32,34],spectralHand:[24,16]
};
const faeBodies={
  golem:{scale:1.45,heights:[56,58,60,62,66],widths:[28,30,32,30,32]},
  fairy:{scale:1.12,heights:[58,60,62,64,66],widths:[21,24,25,26,29]},
  hunter:{scale:1.23,heights:[42,44,46,48,50],widths:[28,28,31,32,32]}
};
const waveBodies={
  reef:{heights:[39,49,60,71,82],widths:[31,37,42,50,50]},
  fragment:{heights:[22,30,38,46,54],widths:[26,31,37,42,47]},
  nymph:{heights:[48,59,70,81,92],widths:[32,43,50,50,48]}
};
const graveBodies={
  'bound-specter':[[28,38,0,59,71],[29,31,0,45,50]],
  'bound-knight':[[32,42,0,63,76],[34,41,0,50,57]],
  lich:[[27,37,0,57,70],[22,25,0,32,38]],
  'lich-specter':[[38,63,0,72,86],[31,37,0,52,55]],
  'lich-knight':[[67,76,0,105,110],[35,43,0,58,60]]
};
const elderBodies={
  'fae-thornling':[[21,24,0,46,60],[25,32,0,42,47]],
  'fae-elder':[[24,26,0,55,74],[34,40,0,58,68]],
  'rose-siegebeast':[[28,44,0,76,92],[37,53,0,68,75]]
};
const petalHeights={thornling:33,thornbeast:51,elderThornbeast:63,thornTitan:75};

function summonBody(s,owner){
  const {tier,scale,art,graveArt}=summonEvolutionPresentation(s,owner);
  const ground=(top,halfWidth)=>({top:Math.max(1,(top+16)*scale-16),halfWidth:halfWidth*scale,bottom:16});
  const atlas=(name,top,halfWidth,bottom=16)=>asset(name)?.ready ? {top,halfWidth,bottom} : null;
  const fae=Object.hasOwn(faeBodies,s.faeSpiritRole)?faeBodies[s.faeSpiritRole]:null;
  if(fae){
    const growth=fae.scale*scale;
    return atlas(`fae-spirit-${s.faeSpiritRole}`,fae.heights[tier]*growth-7,fae.widths[tier]*growth,8);
  }
  if(s.kind==='vampireBat'){
    const growth=batBeastEvolution(s.vampireMastery??owner?.abilityMastery?.callBatBeast?.level).scale;
    return {top:83*growth,halfWidth:47*growth,bottom:5*growth};
  }
  if(s.kind==='reefGolem'||s.kind==='seaNymph'){
    const kind=s.kind==='seaNymph'?'nymph':s.reefFragment?'fragment':'reef';
    const form=['sunken','cryomancer'].includes(s.summonMorph)?s.summonMorph:'base';
    const body=waveBodies[kind];
    const frostGap=kind==='reef'&&form==='cryomancer'?5:0;
    return atlas(`waverider-${kind}-${form}`,body.heights[tier]-frostGap,body.widths[tier]);
  }
  if(graveBodies[graveArt]){
    const [heights,widths]=graveBodies[graveArt];
    return atlas(`grave-evolution-${graveArt}`,heights[tier]+2,widths[tier]);
  }
  if(elderBodies[art]){
    const [heights,widths]=elderBodies[art];
    return atlas(`summon-evolution-${art}`,heights[tier],widths[tier]);
  }
  const stage=s.evolutionStage||getSummonEvolutionStage(s.kind,owner);
  if(s.kind==='thornbeast'&&s.summonMorph==='petalknight'){
    const profile=PETAL_SUMMON_ART[stage]||PETAL_SUMMON_ART.thornling;
    return asset(profile.sheet)?.ready ? ground(petalHeights[stage]||33,profile.width*.46) : null;
  }
  if(s.kind==='lich'&&s.summonMorph==='acolyte')return ground(49,32);
  if(s.kind==='lich'&&s.summonMorph==='deathknight')return ground(54,39);
  if(s.kind==='greaterLich'&&s.summonMorph==='acolyte')return ground(60,36);
  if(s.kind==='greaterLich'&&s.summonMorph==='deathknight')return ground(99,49);
  if(s.kind==='wolf'&&s.direWolf)return ground(43,43);
  return ground(...(Object.hasOwn(groundBodies,stage)?groundBodies[stage]:[getSummonAssetHpOffset(s.kind,owner),22]));
}

export function drawWoundedSummonBar(ctx,summon,owner,x,y,viewport,now){
  const {hp,maxHp}=summon;
  if(!Number.isFinite(hp)||!Number.isFinite(maxHp)||hp<=0||hp>=maxHp||
    summon.alive===false||summon.dead||summon.dismissed||summon.remove||summon.depleted||
    summon.hidden||summon.invisible||summon.active===false||summon.expiresAt&&summon.expiresAt<=now)return;
  const body=summonBody(summon,owner);
  if(!body||x+body.halfWidth<=0||x-body.halfWidth>=viewport.width||
    y+body.bottom<=0||y-body.top>=viewport.height)return;

  const width=28,height=5;
  const barY=Math.round(y-body.top-4-height);
  if(barY+height<=0||barY>=viewport.height)return;
  const barX=Math.round(Math.max(0,Math.min(viewport.width-width,x-width/2)));
  const trackWidth=width-2;
  const fill=Math.max(1,Math.min(trackWidth-1,Math.round(trackWidth*hp/maxHp)));
  ctx.save();
  ctx.fillStyle='#190f13';ctx.fillRect(barX,barY,width,height);
  ctx.fillStyle='#56383e';ctx.fillRect(barX+1,barY+1,trackWidth,3);
  ctx.fillStyle='#f0a495';ctx.fillRect(barX+1,barY+1,fill,3);
  ctx.restore();
}
