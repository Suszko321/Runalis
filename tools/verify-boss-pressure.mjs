import assert from 'node:assert/strict';
import {createPlayer,chooseClass} from '../src/player.js';
import {updateEnemies,useAbility} from '../src/combat.js';
import {getBossBasicAttack,updateBossPressure,updateBossBasicAttack,cancelBossBasicAttack} from '../src/bossPressure.js';
import {clearBossDisablingConditions} from '../src/enemyControl.js';
import {enemyTelegraphGeometry,telegraphContainsPoint} from '../src/enemyTelegraphGeometry.js';
import {SERAPH_DOMAINS} from '../src/act2CampaignData.js';
import {unlockActiveAbility} from '../src/abilityLoadoutSystem.js';
import {requestHeavyAttack,updateWeaponCombat} from '../src/combatMoves.js';

let now=100;Object.defineProperty(globalThis,'performance',{value:{now:()=>now*1000},configurable:true});
const tiles=()=>Array.from({length:100},()=>Array.from({length:100},()=>({passable:true,biome:'grass'})));
function fixture(extra={}){
 const p=Object.assign(createPlayer('Boss pressure'),{id:'player',x:1450,y:1200,spirit:1000,maxSpirit:1000,stamina:1000,maxStamina:1000});
 const e={id:'boss',name:'Test boss',kind:'shieldKnight',isBoss:true,x:1200,y:1200,r:20,radius:20,hp:100000,maxHp:100000,damage:20,speed:100,aggro:3,attackCooldown:0,boss:{phase:1,specialTimer:99,introShown:true},...extra};
 const w={mode:'overworld',width:100,height:100,tiles:tiles(),objects:[],enemies:[e],effects:[],drops:[],bossArena:{phase:'active'}};
 if(e.malakarSolo)w.dungeonState={malakar:{mode:'active',phase:1,grace:0,recovery:3,transition:0}};
 return {p,e,w};
}
function tick(g,seconds){for(let t=0;t<seconds-1e-8;t+=1/60){now+=1/60;updateEnemies(1/60,g.p,g.w,()=>{},now);}}
const families=[
 ['Alder Verran',{orchardCustodian:true,orchardRecovery:3}],['Grove Mother',{groveMother:true,groveRecovery:3}],
 ['Iron Mire Foreman',{ironMireForeman:true,ironMireRecovery:3}],['Veyreign human',{veyreignLord:true,veyreignRecovery:3}],
 ['Veyreign royal beast',{veyreignLord:true,veyreignFeral:true,veyreignRecovery:3}],['Malakar',{malakarSolo:true}],
 ...['genericBoss','veyrWarden','demonLord','hollowElk','redSealExecutioner','graveMawBear','briarTitan','seraphel',...Object.keys(SERAPH_DOMAINS)].map(bossType=>[bossType,{bossType}])
];
for(const [name,extra] of families){
 const g=fixture(extra);g.e.slowTimer=99;g.e.rootUntil=now+100;g.e.staggerTimer=99;g.e.subclassFrozenUntil=now+100;
 tick(g,.5);assert(g.e.x>1220,name+' must pursue while free of attacks');
 assert.equal(g.e.slowTimer,0);assert.equal(g.e.rootUntil,0);assert.equal(g.e.subclassFrozenUntil,0);
 const near=fixture(extra);near.p.x=near.e.x+50;
 tick(near,.1);assert(getBossBasicAttack(near.e),name+' must begin a basic strike between major moves');
 const hp=near.p.hp,origin={x:near.e.x,y:near.e.y};tick(near,.3);assert.equal(near.p.hp,hp,name+' hit before its tell');
 assert.equal(near.e.x,origin.x);assert.equal(near.e.y,origin.y);
 tick(near,.35);assert(near.p.hp<hp,name+' basic strike must release damage');
 console.log('PASS '+name+' pursuit, control immunity, stationary readable windup and released basic strike');
}
{
 const g=fixture();g.p.x=g.e.x+50;updateBossPressure(g.e,g.w,g.p,.01,now);
 const a=getBossBasicAttack(g.e),geometry=enemyTelegraphGeometry(g.e,g.e.telegraph);
 assert.equal(geometry,a.tell.geometry);assert(telegraphContainsPoint(geometry,g.p.x,g.p.y));
 g.p.x=g.e.x-100;const hp=g.p.hp;updateBossBasicAttack(g.e,g.w,g.p,.6,now+.6);
 assert.equal(g.p.hp,hp,'Moving behind the locked cone evades the strike');
 updateBossBasicAttack(g.e,g.w,g.p,.4,now+1);assert(!getBossBasicAttack(g.e));
 g.p.x=g.e.x+50;updateBossPressure(g.e,g.w,g.p,.01,now+2);
 g.w.bossArena.phase='dormant';updateBossBasicAttack(g.e,g.w,g.p,.6,now+2.6);
 assert(!getBossBasicAttack(g.e));assert.equal(g.p.hp,hp,'Inactive arena cancels an unfinished basic strike');
}
{
 const g=fixture();for(let y=0;y<100;y++)g.w.tiles[y][40]={biome:'wall',passable:false};
 const hp=g.p.hp;tick(g,2);assert(g.e.x<40*32-g.e.radius,'Pursuit must respect collision');assert.equal(g.p.hp,hp,'No attacks through a wall');
 const x=g.e.x;updateBossPressure(g.e,g.w,g.p,0,now);assert.equal(g.e.x,x,'Pause cannot move a boss');
}
{
 const g=fixture();g.p.x=1600;const p2=Object.assign(createPlayer('P2'),{id:'p2',x:1250,y:1200,hp:1000,maxHp:1000,active:true,joined:true});g.p.coop={players:[p2]};
 tick(g,.1);assert(getBossBasicAttack(g.e),'Nearest living player in another slot is eligible');
 const hp=p2.hp;tick(g,.6);assert(p2.hp<hp,'Basic strike hits the nearby co-op player');
}
{
 const g=fixture();chooseClass(g.p,'oathkeeper');g.p.x=1150;g.p.dirX=1;g.p.dirY=0;g.p.spirit=g.p.stamina=1000;
 unlockActiveAbility(g.p,'oathkeeperBastionBash',{autoAssignEmpty:false});
 const x=g.e.x,y=g.e.y,hp=g.e.hp;
 assert(useAbility('oathkeeperBastionBash',g.p,g.w,()=>{},now,{combatAimX:1,combatAimY:0,hasAim:true}));
 assert(g.e.hp<hp,'Displacement immunity must retain ability damage');assert.equal(g.e.x,x);assert.equal(g.e.y,y);
 assert.equal(g.e.staggerTimer||0,0);assert.equal(g.e.slowTimer||0,0);
 const beforeHeavy=g.e.hp;
 // Weapon actions wait for the preceding bash animation to finish.
 now+=g.p.visualAction.duration+.01;
 g.p.stamina=1000;assert(requestHeavyAttack(g.p,g.w,{combatAimX:1,combatAimY:0,hasAim:true},()=>{},now));
 for(let i=0;i<80;i++)updateWeaponCombat(g.p,g.w,{},1/60,now+i/60,()=>{});
 assert.equal(g.e.x,x,'Heavy weapon hits cannot displace a boss');assert.equal(g.e.y,y);
 assert(g.e.hp<beforeHeavy,'Heavy weapon immunity test must land actual damage');
}
{
 const e={hp:10,slowTimer:5,rootUntil:100,staggerTimer:2};clearBossDisablingConditions(e);assert.equal(e.slowTimer,5,'Normal enemies retain crowd control');
 for(const flag of ['worldBoss','bossId','bossType']){const b={...e,[flag]:true};clearBossDisablingConditions(b);assert.equal(b.slowTimer,0,flag);}
}
console.log('PASS locked cone dodges, arena cancellation, terrain/LOS, pause, co-op targets, real bash/heavy damage without pushback and normal-enemy controls');
