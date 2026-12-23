import {isBossEnemy} from './enemyControl.js';
import {sampleEnemyAttackPresentation} from './enemyAttackPresentation.js';
import {solids} from './solidEffects.js';

const tau=2*Math.PI;
export const stagedBoss=e=>isBossEnemy(e)||e.miniBoss||e.lastwatchCastellan||e.bellwadeBoss||e.act2Boss;

// Basic technique, metal/light colour and the number of points in the crest.
// These follow the fighter, including the two forms of Veyreign.
const orders=[
 [/feral|beast form/i,'talons',0xfb6647,6],
 [/veyreign|vampire|alistair|castleveyr/i,'hunt',0xdf4567,7],
 [/malakar|demonlord|demoncult/i,'cleave',0xff7735,9],
 [/sepulchral|lastwatch.*lich|crypts/i,'raising',0x7aeece,5],
 [/castellan|lastwatch/i,'shield',0xd9a672,4],
 [/ironmire|garran|foreman/i,'pick',0xf39140,8],
 [/mother|grove/i,'rake',0xb3df66,7],
 [/orchard|verran/i,'press',0xe49754,5],
 [/bastion|kaedros/i,'charge',0xffbe62,6],
 [/ossuary|bell.?keeper|tollman/i,'toll',0x83c8e2,8],
 [/unfinished|elyndra/i,'mirror',0xbcb4ff,6],
 [/behemoth|cistern/i,'roots',0xadd855,8],
 [/bellwade|collector|sluice/i,'channel',0x7edbca,9],
 [/elk|hart/i,'antler',0x74df98,6],
 [/bear|maw/i,'maul',0xd99572,5],
 [/executioner|red.?seal/i,'reversal',0xff5754,4],
 [/briar|thorn/i,'hollow',0x9ea84f,7],
 [/seraphel/i,'judgment',0xffcd67,12],
 [/zephyr/i,'prism',0x91ebff,10],
 [/warden/i,'shield',0xb58dea,8],
 [/span.?eater/i,'dive',0x91cdb7,5],
 [/cantor|witness/i,'names',0xe9d6ad,9]
];
const basics=['cleave','chain','leap','levy','spokes','press','reversal'];
export function regalia(e={},site=''){
 const name=[e.veyreignFeral?'feral':'',e.act2Boss,e.bossName,e.bossType,e.boss?.type,e.name,e.bossId,e.bossRewardId,e.kind].join(' ');
 let key=0;
 for(const c of name.trim()||site)key=(key*31+c.charCodeAt(0))>>>0;
 const [,basic,tint,points]=orders.find(([r])=>r.test(name))||orders.find(([r])=>r.test(site))||
  [null,basics[key%basics.length],[0xdeb475,0xd39cdd,0x62bfc7,0xed9865][key%4],5+key%6];
 return {basic,tint,points,hand:key%2?1:-1,weight:.85+key%23/65};
}

// Form, lateral pull, forward travel, lift and turn at the moment of contact.
// Moves that share a weapon use separate paths and timing.
const score={
 cleave:['edge',10,9,2,.23],charge:['lance',3,15,3,.31],signature:['wings',0,5,19,.12],
 brand:['crown',6,3,11,.09],rupture:['break',4,5,10,.25],decree:['halo',0,2,17,.06],
 rake:['claws',9,10,4,.21],seeds:['spiral',8,1,6,.08],hollow:['roots',6,3,4,.18],rain:['hail',3,1,14,.08],
 press:['lance',1,11,0,.18],reversal:['edge',-14,6,6,-.26],levy:['crown',-8,4,11,-.09],spokes:['wheel',5,0,7,.15],
 pick:['hammer',4,7,12,.32],chain:['chain',10,9,0,.14],collapse:['break',1,0,14,.31],
 flood:['wave',-5,6,3,.14],bell:['bell',7,1,5,.08],hunt:['claws',-7,14,7,.26],
 hearts:['spiral',-9,1,12,-.12],eclipse:['halo',-7,1,18,-.14],cross:['cross',10,4,5,.19],
 talons:['claws',14,9,8,.22],dive:['lance',6,16,24,.31],surge:['wings',-10,11,11,.24],
 'cold-edict':['hail',1,5,7,.16],raising:['spiral',2,0,16,-.07],
 root:['roots',3,4,9,.24],channel:['wheel',0,0,9,.04],vessel:['bell',-9,2,13,-.12],names:['wings',4,1,8,.12],
 shield:['wall',-5,8,0,.16],standards:['crown',1,3,5,.09],toll:['bell',3,1,10,.17],
 procession:['wall',6,8,7,-.09],mirror:['wheel',-10,3,8,-.14],prism:['cross',-8,8,9,-.18],
 roots:['roots',7,6,2,.17],spore:['spiral',5,1,4,.09],judgment:['wings',3,6,15,.14],
 antler:['roots',-8,12,4,.24],maul:['claws',9,9,3,.31],leap:['hammer',-2,11,16,.22],
 bossRift:['break',11,7,8,.21],bossRoots:['roots',2,11,6,.2],bossJudgment:['halo',3,2,20,.11],
 bossShockwave:['wave',0,6,8,.24],
 'Standard Break':['break',6,6,3,.19],'Returning Toll':['wave',-8,1,9,-.08],
 'Inverted Reflection':['cross',-12,4,7,-.23],'Root Aftershock':['roots',-5,0,5,-.11]
};

export function bossBeat(e,a){
 const gear=regalia(e);
 const key=Object.hasOwn(score,a.label)?a.label:(a.move||a.kind||'').replace(/^(malakar|grove|orchard|ironMire|royal|veyreign|lastwatch|bellwade)-/,'');
 const [form,draw,travel,rise,turn]=score[key]||score[gear.basic];
 const p=a.progress,late=Math.max(0,a.elapsed-a.windup),release=Math.max(0,1-late/Math.max(.08,a.duration-a.windup));
 const hit=Math.min(1,Math.max(0,(p-.79)/.21));
 const swing=(hit*hit*(3-2*hit)*1.65-.65*p)*release;
 const side=gear.hand,forward=a.dirX||0,arc=Math.sin(p*Math.PI);
 const leap=['hammer','break','lance','claws'].includes(form);
 return {...gear,form,p,release,hit,
  x:gear.weight*swing*(forward*travel+draw*side*.64),
  lift:rise*(leap?arc**2:p*release)+Math.abs(turn)*9*arc,
  turn:turn*swing*(Math.abs(forward)>.3?Math.sign(forward):side)*gear.weight,
  bend:leap?-.09*hit*release+.04*arc:.055*arc-.025*hit*release};
}

// Sample each trail in attack coordinates. Keep the ornaments close to the
// weapon or caster so only the existing gameplay tells indicate damage area.
export function visitBossTrail(e,a,b,visit){
 const {form,p,hit,hand,release,tint,points}=b;
 const count=points*2,reach=27+hit*28,drift=p*hand;
 const dx=a.dirX,dy=a.dirY;
 for(let i=0;i<count;i++){
  const t=i/(count-1),side=i%2?1:-1,u=t*tau+drift;
  let f=0,s=0,z=0,height=6,length=4;
  switch(form){
   case 'edge':{
    const theta=hand*(3*b.turn+2.4*t-1);
    f=reach*Math.cos(theta);s=reach*Math.sin(theta);z=20+36*t+18*(1-p);length=9;break;
   }
   case 'claws':
    f=reach*Math.sin(t*2.2+.6);s=(i%3-1)*10+hand*(t-.5)*38;z=14+48*(1-t);height=13;break;
   case 'hammer':
    f=reach*t;z=25+(1-hit)*62*t+23*Math.sin(t*3)-20*hit*t;length=7;height=3+t*9;break;
   case 'lance':
    f=(reach+12)*t-14;s=side*(20-17*t);z=34+12*t+b.lift;height=4;length=10;break;
   case 'chain':
    f=(reach+20)*t;s=hand*10*Math.sin(t*tau+p*4);z=48-23*t+8*Math.sin(t*tau);length=side>0?3:7;height=side>0?7:3;break;
   case 'bell':
    f=Math.cos(u)*28;s=Math.sin(u)*28;z=61+Math.abs(t-.5)*27-23*hit;height=8+12*Math.abs(t-.5);break;
   case 'roots':
    f=Math.cos(u)*reach;s=Math.sin(u)*reach;height=4+(13+11*Math.cos(u*3))*p;z=height/2;break;
   case 'break':
    f=reach*t;s=side*26*t;height=5+(1-t)*33*hit;z=height/2+(1-hit)*21*(1-t);break;
   case 'wave':
    f=Math.cos(u)*reach;s=Math.sin(u)*reach;z=9+10*Math.abs(Math.sin(u*3+p*5));length=8;break;
   case 'wall':
    f=reach*.74;s=(t-.5)*68;z=39+side*11;height=16;break;
   case 'crown':
    f=18*Math.cos(u);s=28*Math.sin(u);z=57+b.lift+side*6;height=side>0?18:6;break;
   case 'wings':
    f=-17-20*t;s=side*(15+45*t);z=42+Math.pow(t,2)*48+b.lift;height=17-9*t;break;
   case 'cross':
    f=reach*.72;s=side*(t-.5)*68;z=12+64*t;height=10;break;
   case 'spiral':
    f=34*Math.cos(u*2);s=34*Math.sin(u*2);z=12+t*62+8*p;break;
   case 'wheel':
    f=10+Math.cos(u)*20;s=42*Math.sin(u);z=46+Math.cos(u)*40;height=10;break;
   case 'halo':
    f=reach*Math.cos(u);s=reach*Math.sin(u);z=72+b.lift+10*Math.sin(2*u);length=7;break;
   case 'hail':
    s=36*Math.sin(u);f=27*Math.cos(u)+p*23;z=85-((t*3+p*.85)%1)*60;height=15;break;
  }
  visit(e.x+dx*f-dy*s,e.y+dy*f+dx*s,z,length,height,i%4?tint:0xffe6b0,(.25+.65*p)*release);
 }
}

export function drawBossVolumes(pass,e,ground,light){
 if(!stagedBoss(e)||e.dead||e.hp<=0||e.arenaDormant)return;
 const a=sampleEnemyAttackPresentation(e);
 if(!a)return;
 const b=bossBeat(e,a),box=solids(pass);
 visitBossTrail(e,a,b,(x,y,z,l,h,tint,alpha)=>{
  box(x,y,z+ground,l,3,h,a.dirX,a.dirY,(tint>>16)/255,((tint>>8)&255)/255,(tint&255)/255,alpha);
 });
 if(b.hit)light(e.x,e.y,ground+36,b.hit*b.release*.76);
}

export function paintBossMotion(ctx,e,camera,a,x,y,paint){
 const b=bossBeat(e,a);
 ctx.save();
 if(!camera.perspective)visitBossTrail(e,a,b,(wx,wy,z,l,h,tint,alpha)=>{
  ctx.fillStyle='#'+tint.toString(16).padStart(6,'0');ctx.globalAlpha=alpha;
  ctx.fillRect(Math.round(wx-camera.x),Math.round(wy-camera.y-z*.63),Math.ceil(l*.7),Math.ceil(h*.7));
 });
 ctx.restore();
 ctx.save();
 ctx.translate(x+Math.round(b.x),y+16-Math.round(b.lift));ctx.rotate(b.turn);
 ctx.scale(1-b.bend*.65,1+b.bend);ctx.translate(-x,-y-16);
 paint();ctx.restore();
}
