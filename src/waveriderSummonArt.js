import {asset} from './spriteArt.js';

const forms=['base','sunken','cryomancer'];
const kinds=['reef','fragment','nymph'];
export const WAVERIDER_SUMMON_ATLASES=Object.freeze(kinds.flatMap(kind=>forms.map(morph=>`waverider-${kind}-${morph}`)));

export function drawWaveriderSummon(ctx,s,presentation,x,y){
  if(s.kind!=='reefGolem'&&s.kind!=='seaNymph')return false;
  const kind=s.kind==='seaNymph'?'nymph':s.reefFragment?'fragment':'reef';
  const form=forms.includes(s.summonMorph)?s.summonMorph:'base';
  const art=asset(`waverider-${kind}-${form}`);
  if(!art?.ready)return true;
  const now=performance.now()/1000;
  const review=s.reviewAnimation;
  const until=s.attackAnimationUntil||0;
  const current=until-now;
  const recentHit=Number.isFinite(s.lastHitAt)&&now>=s.lastHitAt&&now-s.lastHitAt<.15;
  const frame=review==='hurt'||review==='stagger'||(!review&&recentHit)?5
    : review==='attack'||review==='cast'?((s.reviewAnimationTime||0)>.12?4:3)
    : !review&&current>0?(current>.13?3:4)
    : (review?['walk','run'].includes(review):s.moving)?1+Math.floor((s.reviewAnimationTime??s.walkTime??0)*1.6)%2
    : !review&&kind==='nymph'?[0,1,0,2][Math.floor(now*4)%4]:0;
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.translate(Math.round(x),Math.round(y+16));
  ctx.scale(s.dirX<0?-1:1,1);
  ctx.drawImage(art.image,frame*128,presentation.tier*144,128,144,-64,-132,128,144);
  ctx.restore();
  return true;
}

for(const name of WAVERIDER_SUMMON_ATLASES)asset(name);
