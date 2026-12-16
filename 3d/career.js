import {content} from './content.js';
import {advanceProgression,levelRefinement,xpRequired,XP_CURVES} from '../src/progressionMath.js';
const {classes,items,ranks,contracts}=content;
const starter={thornbinder:'rootStaff',oathkeeper:'oathkeepersMace',gravecaller:'graveScythe',
  fellhunter:'hunterBow',lightbringer:'noviceBlade',waverider:'tideglassRapier'};
export const positions=['weapon','trinket','chest','helm','legs'];
export const bindings=['Q','R','3','4','5'];
const family=s=>s.subclassId||s.classId;
export const learned=(s,id)=>id===classes[s.classId].root.id?s.career?.root:!!s.career?.nodes?.includes(id);
export const mastery=(s,id)=>s.career.mastery?.[id]||{level:1,xp:0};
export const morphOptions=(s,id)=>content.morphRules[family(s)][id]||[];
export function catalogue(s){
  return content.forms[family(s)].filter(a=>!a.node||learned(s,a.node)).map(a=>{
    const form=s.career?.morphs?.[a.id];
    return form?content.forms[form==='base'?s.classId:form][a.index]:a;
  });
}
export function morph(s,id,form){
  const option=morphOptions(s,id).find(o=>o.id===form);
  if(!option||option.level>mastery(s,id).level||!catalogue(s).some(a=>a.id===id&&a.level<=s.level))return false;
  (s.career.morphs??={})[id]=form;
  return true;
}
export function available(s,node){
  const list=classes[s.classId].branches;
  if(!node||!list.includes(node)||learned(s,node.id)||points(s)<node.cost)return false;
  if(node.choiceGroup&&list.some(n=>n.choiceGroup===node.choiceGroup&&learned(s,n.id)))return false;
  return node.requires[node.requirementMode==='any'?'some':'every'](id=>learned(s,id));
}
export function purchase(s,node){
  if(!available(s,node))return false;
  (s.career.nodes??=[]).push(node.id);
  return true;
}
export function practice(s,amount,evidence={}){
  const equipped=s.career.bar.filter(Boolean);
  const eligible=catalogue(s).filter(a=>a.level<=s.level&&evidence[a.id]>0&&(!a.summon||equipped.includes(a.id)));
  const total=eligible.reduce((sum,a)=>sum+evidence[a.id],0);
  const awards=new Map(equipped.map(id=>[id,amount*content.share]));
  for(const a of eligible)awards.set(a.id,(awards.get(a.id)||0)+amount*.18*evidence[a.id]/total);
  for(const [id,gain] of awards){
    const entry=((s.career.mastery??={})[id]??={level:1,xp:0});
    advanceProgression(entry,gain,XP_CURVES.mastery);
  }
}
export const masteryNeed=level=>xpRequired(level,XP_CURVES.mastery);
function validTraining(s){
  const {nodes=[],morphs={},mastery:progress={}}=s.career;
  if(!Array.isArray(nodes)||![morphs,progress].every(a=>a&&typeof a==="object"&&!Array.isArray(a)))return false;
  const copy={...s,career:{...s.career,nodes:[],morphs:{}}};
  for(const id of nodes)if(!purchase(copy,classes[s.classId].branches.find(n=>n.id===id)))return false;
  for(const [id,a] of Object.entries(progress)){
    if(!a||!Number.isSafeInteger(a.level)||a.level<1||!Number.isFinite(a.xp)||a.xp<0||a.xp>=masteryNeed(a.level)||!catalogue(copy).some(b=>b.id===id&&b.level<=s.level))return false;
  }
  return Object.entries(morphs).every(([id,choice])=>morph(copy,id,choice));
}
export const nextXP=s=>xpRequired(s.level,XP_CURVES.combat);
export const points=s=>s.level-1-Number(s.career.root)-classes[s.classId].branches.reduce((sum,n)=>sum+(learned(s,n.id)?n.cost:0),0)-Object.values(s.career.ranks).reduce((n,r)=>n+r-1,0);
export const rank=s=>contracts.filter(h=>s.career.guild[h.id]?.paid).length>=3?'E':'F';
export const current=s=>contracts.find(h=>h.id===s.career?.active);
export function enroll(s,newGame=false) {
  if(s.career) return s;
  if(newGame) s.level=1;
  const weapon=s.equipment==='oathsteelMace'?s.equipment:starter[s.classId];
  const gear={weapon};
  if(s.classId==='oathkeeper'||s.equipment==='ironwoodShield') gear.trinket=s.equipment==='ironwoodShield'?s.equipment:'crackedVowShield';
  s.career={uid:crypto.randomUUID(),xp:0,gold:0,renown:0,gear,bag:[...Object.values(gear),'noviceBlade','apprenticeRobe'],
    potions:2,bar:Array(5).fill(null),ranks:{},root:false,guild:{},active:null,claims:[],chests:{},kills:0};
  s.career.bag=[...new Set(s.career.bag)];
  unlock(s,0);
  return s;
}
function unlock(s,previous) {
  const bar=s.career.bar;
  for(const a of catalogue(s)) {
    if(a.level<=previous||a.level>s.level||bar.includes(a.id))continue;
    const i=bar[a.slot]==null?a.slot:bar.indexOf(null);
    if(i>=0)bar[i]=a.id;
  }
}
export function valid(s) {
  const c=s.career;
  if(c===undefined)return s.level===3;
  const int=n=>Number.isSafeInteger(n)&&n>=0;
  const known=id=>catalogue(s).some(a=>a.id===id&&a.level<=s.level);
  return c&&c.ranks&&validTraining(s)&&typeof c.uid==='string'&&c.uid.length===36&&[c.gold,c.renown,c.potions,c.kills].every(int)&&Number.isFinite(c.xp)&&c.xp>=0&&
    c.xp<nextXP(s)&&Array.isArray(c.claims)&&c.claims.every(x=>typeof x==='string')&&
    Array.isArray(c.bar)&&c.bar.length===5&&c.bar.every(id=>id===null||known(id))&&new Set(c.bar.filter(Boolean)).size===c.bar.filter(Boolean).length&&
    typeof c.root==='boolean'&&c.ranks&&Object.entries(c.ranks).every(([id,n])=>known(id)&&int(n)&&n>=1&&n<=ranks.max)&&points(s)>=0&&
    Array.isArray(c.bag)&&c.bag.every(id=>positions.includes(items[id]?.slot))&&c.gear&&
    Object.entries(c.gear).every(([k,id])=>c.bag.includes(id)&&items[id].slot===k)&&
    c.chests&&Object.values(c.chests).every(id=>positions.includes(items[id]?.slot))&&
    c.guild&&Object.entries(c.guild).every(([key,g])=>contracts.some(h=>h.id===key&&int(g.count)&&g.count<=h.count&&(!g.paid||g.count===h.count)))&&
    (!c.active||!!current(s)&&!!c.guild[c.active]);
}
export function xp(s,n,key) {
  const c=s.career;
  if(key&&c.claims.includes(key))return false;
  if(key)c.claims.push(key);
  const entry={level:s.level,xp:c.xp};
  const change=advanceProgression(entry,n,XP_CURVES.combat);
  s.level=entry.level;c.xp=entry.xp;unlock(s,change.oldLevel);
  return change.leveledUp;
}
export function assign(s,index,id) {
  if(!Number.isInteger(index)||index<0||index>=5||id!==null&&!catalogue(s).some(a=>a.id===id&&a.level<=s.level))return false;
  const bar=s.career.bar,old=id?bar.indexOf(id):-1;
  if(old>=0)bar[old]=bar[index];
  bar[index]=id;return true;
}
export function train(s,id) {
  const c=s.career;
  if(points(s)<1)return false;
  if(id===classes[s.classId].root.id&&!c.root){c.root=true;return true;}
  if(!catalogue(s).some(a=>a.id===id&&a.level<=s.level)||(c.ranks[id]||1)>=ranks.max)return false;
  c.ranks[id]=(c.ranks[id]||1)+1;return true;
}
export function refinement(id,level){
  const cap=content.limits[id];
  const blend=(multiplier,span=45)=>1+(multiplier-1)*levelRefinement(level,span);
  return {damage:blend(cap.damage),range:blend(cap.range),efficiency:blend(cap.efficiency),
    channelEfficiency:blend(cap.channelEfficiency,25),extraBounce:Number(level>=20),extraSwarm:Number(level>=30)};
}
export function hotbar(s) {
  const c=s.career,all=catalogue(s);
  const choice=classes[s.classId].branches.find(n=>n.expertise&&learned(s,n.id))?.expertise.family;
  return c.bar.map(id=>{
    if(!id)return null;
    const a=all.find(o=>o.id===id),r=(c.ranks[id]||1)-1;
    const expertise=choice?content.expertise[choice==='base'?'base':choice===a.form?'aligned':'outside']:1;
    const bonus=refinement(id,mastery(s,id).level);
    const scale=(1+r*ranks.bonus)*expertise*bonus.damage;
    const cost=Math.ceil(a.cost*(a.channel?bonus.channelEfficiency:bonus.efficiency));
    let upkeep=bonus.channelEfficiency;
    if(a.channel&&(id==='soulSiphon'||id==='hydromancerWaterTorrent')){
      const traits=derive(s).traits;
      upkeep*=1-Math.min(40,(traits['abilityRechargePct_'+id]||0)+15*(traits['abilityCharge_'+id]||0))/100;
    }
    return {...a,cost,bonus,drain:a.drain*upkeep,index:a.index,cd:a.summon?a.cd:a.cd*(1-r*ranks.recovery),damage:Math.round(a.damage*scale),scale};
  });
}
export function equip(s,id,remove=false) {
  const c=s.career,item=items[id];
  if(!item||!c.bag.includes(id)||!positions.includes(item.slot)||s.level<(item.minCombatLevel||1))return false;
  if(remove){if(c.gear[item.slot]!==id)return false;delete c.gear[item.slot];}
  else c.gear[item.slot]=id;
  return true;
}
export function derive(s) {
  const c=s.career,gear=c.gear,weapon=items[gear.weapon],t=content.paths[s.subclassId]?.traits||{};
  const root={};
  for(const n of [classes[s.classId].root,...classes[s.classId].branches])if(learned(s,n.id)){
    for(const [key,v] of Object.entries(n.bonuses||{}))root[key]=(root[key]||0)+v;
  }
  const sum=k=>Object.values(gear).reduce((v,id)=>v+(items[id][k]||0),0);
  const style=weapon?.weaponType||'unarmed';
  const [reach,delay]=({staff:[8,.58],bow:[11,.63],mace:[2.8,.46],sword:[3,.36],scythe:[3.6,.57]})[style]||[1.8,.38];
  const plate=gear.chest==='rivetedIronCuirass';
  return {style,reach,delay,gear,traits:root,damage:Math.round((10+(weapon?.baseDamage||0)+sum('power')+(root.power||0)+Math.floor(s.level/2))*(t.damage||1)),
    maxHp:100+(root.maxHpPct||0),stamina:100+sum('stamina')+(root.maxStamina||0),speed:1+((t.moveSpeedPct||0)+(root.moveSpeedPct||0))/100-(plate?.06:0),
    armour:(t.armour||0)+sum('armour')+(root.armour||0)+(s.pack?.goods.roughLegwraps?1:0),
    maxSpirit:40+(t.maxSpirit||0)+sum('spirit')+(root.maxSpirit||0)+(s.pack?.goods.thornCharm?1:0),
    bonus:1+(((root.abilityDamagePct||0)+(root.lightbringerDamagePct||0)+(root.waterDamagePct||0)+(root.natureDamagePct||0))/100),
    thorns:t.thornsPct||0,blockCost:(gear.trinket?9:15)-((t.blockCostReductionPct||0)+(root.blockCostReductionPct||0))/10,
    iron:gear.trinket==='ironwoodShield',steel:gear.weapon==='oathsteelMace'};
}
const early=['hunterBow','reinforcedLeatherCap','reinforcedLeatherLeggings','rivetedIronCuirass','apprenticeRobe','rootStaff','noviceBlade'];
const deep=['briarStaff','blackIronSword','ashwoodBow','rivetedIronGreaves','ironwoodShield'];
function draw(pool,c,rng) {
  const unseen=pool.filter(id=>!c.bag.includes(id)),eligible=unseen.length?unseen:pool;
  return eligible[Math.floor(rng()*eligible.length)];
}
export function award(s,id,{boss=false,dungeon=false,hunt=null,ordinary=false,evidence={}}={},rng=Math.random){
  const c=s.career,key='kill:'+id;
  if(!ordinary&&!hunt&&c.claims.includes(key))return '';
  const g=hunt&&c.guild[hunt.id];
  if(hunt&&(!g||g.count>=hunt.count))return '';
  if(g)g.count++;
  const amount=boss?220:hunt?100:dungeon?86:68;
  practice(s,amount,evidence);
  const up=xp(s,amount,ordinary||hunt?null:key);
  const rewards=['+'+amount+' XP'];
  if(up)rewards.push('Level '+s.level,...catalogue(s).filter(a=>a.level===s.level).map(a=>a.name));
  if(boss&&!Object.hasOwn(c.chests,id)){
    c.chests[id]=draw(dungeon?deep:early,c,rng);rewards.push('First-clear chest');
  }
  if(++c.kills===1 || g?.count===1 || rng()<.29){
    const drop=draw(dungeon?deep:early,c,rng);
    c.bag.push(drop);rewards.push(items[drop].name);
  }
  return rewards.join(' · ');
}
export function openChest(s,id){
  const c=s.career;
  if(!Object.hasOwn(c.chests,id))return false;
  c.bag.push(c.chests[id]);delete c.chests[id];return true;
}
export function accept(s,h) {
  const c=s.career;
  if(!contracts.includes(h)||c.guild[h.id]?.paid)return false;
  c.guild[h.id]??={count:h.key==='orchard-rot'?Math.min(h.count,c.claims.filter(k=>k.startsWith('kill:orchard-cellar-')).length):0};
  c.active=h.id;return true;
}
export function claim(s,h){
  const c=s.career,g=c.guild[h.id];
  if(!g||g.count!==h.count||g.paid)return false;
  g.paid=true;c.gold+=h.gold;c.renown+=h.xp;
  if(c.active===h.id)c.active=null;
  return true;
}
