import {content} from './content.js';
import {advanceProgression,xpRequired} from '../src/progressionMath.js';

const {items,harbour:{purposes,berths,fittings,facilities,prospects,toll}}=content;
export const ports={home:'steamhall',landing:'lanternBank',reed:'reedCut',fen:'cinderQuay'};
export const portNames=Object.fromEntries(Object.entries(berths).map(([id,b])=>[id,b.name]));
const freight=[
  ['landing','sealed letters','emberleaf'],['reed','gauge lanterns','ironScrap'],['fen','empty timber sleds','echorynSoftwood']
];
const stock={fieldRations:[10,42],shrineTonic:[1,24],riverReed:[5,12],ironScrap:[3,18],arcaneDust:[1,28]};
const whole=n=>Number.isSafeInteger(n)&&n>=0;
const skill=(xp=0)=>({level:1,xp});
const validSkill=a=>a&&whole(a.level)&&a.level>=1&&Number.isFinite(a.xp)&&a.xp>=0&&a.xp<xpRequired(a.level);
const recorded=(s,id)=>s.journey?.events?.some(([key])=>key===id);
export const hasVoyage=s=>s.stage==='complete'&&recorded(s,'steamhall.voyage');
const permitted=id=>{
  const item=items[id];
  return item&&['weapon','chest','legs','helm','trinket'].includes(item.slot)&&!item.noTrade&&!item.questItem&&!item.soulbound;
};
export const spare=s=>[...new Set(s.career.bag)].filter(id=>permitted(id)&&!Object.values(s.career.gear).includes(id));
export const decor={
  rug:{plain:'Oat linen',wine:'Madder red',teal:'Deep teal',gold:'Marigold'},
  quay:{plain:'Clear',lamp:'Copper lantern',roses:'Rose urn',banner:'House colours',pennant:'River pennant'}
};
const workplaces=id=>id==='steamhall-ida'?['garden','infirmary']:[prospects[id].interest];
export const post=(h,id)=>h.assignments?.[id]??prospects[id].interest;
export function validServices(s){
  const {vault:v,estate:h}=s.career;
  if(v!==undefined&&(!v||!whole(v.gold)||!Array.isArray(v.gear)||v.gear.length>2000||!v.gear.every(permitted)))return false;
  if(h===undefined)return true;
  if(!h||!hasVoyage(s)||!whole(h.runs)||!validSkill(h.seamanship)||!validSkill(h.stewardship)||!whole(h.due))return false;
  const flags=['tollPaid','parcel','survey','manifest','delivered','hearth','charter','loaded','convoy',...Object.keys(fittings)];
  if(!flags.every(k=>h[k]===undefined||h[k]===true)||![0,2,3].includes(h.receipt)||h.loaded&&h.receipt)return false;
  if((h.keel&&!h.parcel)||(h.survey&&!h.keel)||(h.condenser&&!h.survey)||(h.manifest&&!h.condenser)||(h.delivered&&!h.manifest)||((h.loaded||h.receipt||h.runs)&&!h.delivered))return false;
  if(!Array.isArray(h.buildings)||new Set(h.buildings).size!==h.buildings.length||!h.buildings.every(k=>Object.hasOwn(facilities,k)))return false;
  if((h.charter&&!h.hearth)||(h.buildings.length&&!h.charter)||!Array.isArray(h.crew)||new Set(h.crew).size!==h.crew.length||
    !h.crew.every(k=>Object.hasOwn(prospects,k))||!whole(h.reports))return false;
  if(h.purpose!==undefined&&!purposes.includes(h.purpose))return false;
  if(h.crew.length&&!h.hearth||h.charter&&!h.crew.length&&h.purpose)return false;
  for(const field of ['assignments','loyalty','decor']){
    const value=h[field];
    if(value!==undefined&&(!value||typeof value!=='object'||Array.isArray(value)))return false;
  }
  for(const [id,job] of Object.entries(h.assignments||{})){
    if(!h.crew.includes(id)||!workplaces(id).includes(job))return false;
  }
  for(const [id,n] of Object.entries(h.loyalty||{}))if(!h.crew.includes(id)||!whole(n)||n>10)return false;
  if(h.steward&&(!h.crew.includes(h.steward)||!(h.loyalty?.[h.steward]>=2)))return false;
  if(h.convoy&&(!h.buildings.includes('barn')||!h.crew.includes('steamhall-kit')))return false;
  return Object.entries(h.decor||{}).every(([slot,key])=>Object.hasOwn(decor,slot)&&Object.hasOwn(decor[slot],key)&&(key!=='pennant'||h.delivered));
}
export function swap(a,b,left,right){
  if(a.career.uid===b.career.uid||left===right||!spare(a).includes(left)||!spare(b).includes(right))return false;
  a.career.bag[a.career.bag.indexOf(left)]=right;
  b.career.bag[b.career.bag.indexOf(right)]=left;
  return true;
}
// Build offers from a draft. Recreate the list when committing so stale actions
// cannot repeat a reward, cross a gate or overdraw a balance.
export function services(s,place,now=Date.now()){
  const c=s.career,g=(s.pack??={goods:{},timers:{},stones:[]}).goods;
  const offers=[];
  const offer=(id,label,apply,enabled=true,to=null)=>offers.push({id,label,apply,enabled,to});
  const grant=(id,n)=>g[id]=(g[id]||0)+n;
  const name=id=>items[id].name;
  const spend=(id,n)=>grant(id,-n);
  const balance=c.gold+' gold';
  if(place==='market'){
    for(const [id,[qty,price]] of Object.entries(stock)){
      offer('buy:'+id,'Buy '+qty+' × '+name(id)+' · '+price+' gold',()=>{
        c.gold-=price;
        if(id==='fieldRations')c.potions+=qty;
        else grant(id,qty);
      },c.gold>=price);
    }
    for(const [id,price] of Object.entries(content.sale)){
      if(g[id])offer('sell:'+id,'Sell '+name(id)+' ('+g[id]+') · +'+price+' gold',()=>{spend(id,1);c.gold+=price;});
    }
    return {offers,text:balance+' · '+c.potions+' field rations. Sell salvage and gathered materials here.'};
  }
  if(place==='bank'){
    const v=c.vault??={gold:0,gear:[]};
    for(const n of new Set([1,10,c.gold,v.gold])){
      if(n>0&&c.gold>=n)offer('deposit:'+n,'Deposit '+n+' gold',()=>{c.gold-=n;v.gold+=n;});
      if(n>0&&v.gold>=n)offer('withdraw:'+n,'Withdraw '+n+' gold',()=>{v.gold-=n;c.gold+=n;});
    }
    for(const id of spare(s))offer('store:'+id,'Store '+name(id),()=>v.gear.push(...c.bag.splice(c.bag.indexOf(id),1)),v.gear.length<2000);
    for(const id of new Set(v.gear))offer('take:'+id,'Retrieve '+name(id),()=>c.bag.push(...v.gear.splice(v.gear.indexOf(id),1)));
    return {offers,text:balance+' carried · '+v.gold+' gold and '+v.gear.length+' pieces in this character’s vault. Unequip gear to store it.'};
  }
  if(!hasVoyage(s)||!Object.hasOwn(ports,place))return {offers,text:'Repair the beacon and make the first voyage to Lantern Bank.'};
  const h=c.estate??={runs:0,receipt:0,reports:0,due:0,crew:[],buildings:[],seamanship:skill(90),stewardship:skill()};
  const train=n=>advanceProgression(h.seamanship,n);
  const duty=n=>advanceProgression(h.stewardship,n);
  const [to,cargo,supply]=freight[h.runs%freight.length];
  const destination=portNames[to];
  let tip='Ask Edda at Lantern Bank about the missing parcel.';
  if(h.parcel)tip=!h.keel?'Fit the shoal keel at Steamhall.':!h.survey?'Survey Reed Cut.':!h.condenser?'Fit a condenser at Steamhall.':!h.manifest?'Find the manifest at Cinder Quay.':!h.delivered?'Give Sylvester the manifest.':h.receipt?'Return to Steamhall to unload.':(h.loaded?'Deliver ':'Load ')+cargo+' for '+destination+'.';
  if(!h.tollPaid){
    offer('toll','Pay the harbour toll · '+toll+' gold',()=>{c.gold-=toll;h.tollPaid=true;},c.gold>=toll);
    return {offers,text:balance+' · One payment opens the SteamHull charts. Salvage along the west side of the quay can be sold at the market.'};
  }
  for(const key of Object.keys(ports)){
    if(key===place||key==='reed'&&!h.keel||key==='fen'&&!h.condenser)continue;
    offer('sail:'+key,'Sail to '+portNames[key],()=>{
      if(h.loaded&&key===to){delete h.loaded;h.receipt=h.seamanship.level>=4?3:2;}
      const site=content.atlas.sites[ports[key]];
      s.zone='road';s.position=[site.east+1.6,site.south+1.5,0];delete s.exit;
    },true,key);
  }
  if(place==='landing'&&!h.parcel)offer('parcel','Edda’s parcel · take shoal chart and two Emberleaf',()=>{h.parcel=true;grant('emberleaf',2);},recorded(s,'eddaShore'));
  if(place==='reed'&&h.keel&&!h.survey)offer('survey','Survey the low-water mark · +110 Seamanship',()=>{h.survey=true;train(110);});
  if(place==='fen'&&h.condenser&&!h.manifest)offer('manifest','Open the shipping chest · recover manifest',()=>h.manifest=true);
  if(place==='home'){
    if(h.manifest&&!h.delivered)offer('deliver','Give Sylvester the manifest · +220 Seamanship',()=>{h.delivered=true;train(220);});
    if(h.delivered&&!h.loaded&&!h.receipt)offer('load','Load '+cargo+' for '+destination,()=>h.loaded=true);
    if(h.receipt)offer('unload','Unload '+h.receipt+' × '+name(supply)+' · +75 Seamanship',()=>{grant(supply,h.receipt);h.runs++;h.receipt=0;train(75);});
    const price=f=>f.name+' · '+(g[f.item]||0)+' / '+f.cost+' '+name(f.item);
    for(const key of ['keel','condenser']){
      const f=fittings[key];
      if(!h[key])offer('fit:'+key,'Fit '+price(f),()=>{spend(f.item,f.cost);h[key]=true;train(105);},
        g[f.item]>=f.cost&&(key==='keel'?h.parcel:h.survey&&h.seamanship.level>=2));
    }
    if(!h.hearth)offer('hearth','Recover the hearth fittings and restore the hall',()=>h.hearth=true);
    else{
      const delay=()=>h.buildings.includes('barn')?150000:180000;
      const startShift=()=>{if(!h.due&&h.crew.some(id=>h.buildings.includes(post(h,id))))h.due=now+delay();};
      for(const [id,n] of Object.entries(prospects)){
        if(h.crew.includes(id))continue;
        const open=['workshop','infirmary'].includes(n.interest)||h.buildings.includes(n.interest);
        offer('hire:'+id,'Recruit '+n.name+' · '+facilities[n.interest].name,()=>{
          h.crew.push(id);startShift();
        },open);
      }
      if(!h.charter&&h.crew.length){
        if(!h.purpose)purposes.forEach((purpose,i)=>offer('purpose:'+i,'Purpose · '+purpose,()=>h.purpose=purpose));
        else offer('charter','Sign the Order charter · '+h.purpose,()=>h.charter=true);
      }
      if(h.charter){
        for(const [key,f] of Object.entries(facilities)){
          if(!h.buildings.includes(key))offer('build:'+key,'Build '+price(f),()=>{
            spend(f.item,f.cost);h.buildings.push(key);duty(95);startShift();
          },g[f.item]>=f.cost);
        }
        const workers=h.crew.filter(id=>h.buildings.includes(post(h,id)));
        for(const id of h.crew){
          const n=prospects[id];
          for(const job of workplaces(id)){
            if(post(h,id)===job||!h.buildings.includes(job))continue;
            offer('post:'+id+':'+job,'Assign '+n.name+' · '+facilities[job].name,()=>{
              (h.assignments??={})[id]=job;startShift();
            });
          }
          if(workers.includes(id)&&h.loyalty?.[id]>=2&&h.steward!==id)
            offer('steward:'+id,'Appoint '+n.name+' as steward · +1 supply on duty',()=>h.steward=id);
        }
        if(!h.convoy&&h.crew.includes('steamhall-kit')&&h.buildings.includes('barn'))
          offer('convoy','Open Kit’s timber run · +180 Stewardship',()=>{h.convoy=true;duty(180);});
        if(workers.length){
          const id=workers[h.reports%workers.length],worker=prospects[id],item=facilities[post(h,id)].supply;
          const qty=1+Number(h.stewardship.level>=3)+Number(h.steward===id)+Number(!!h.convoy&&item==='echorynSoftwood');
          offer('report',worker.name+' · '+qty+' × '+name(item)+(now<h.due?' in '+Math.ceil((h.due-now)/1000)+'s':' · collect'),()=>{
            grant(item,qty);h.reports++;h.due=now+delay();duty(40);
            const loyalty=h.loyalty??={};loyalty[id]=Math.min(10,(loyalty[id]||0)+1);
          },now>=h.due);
        }
      }
      for(const [slot,choices] of Object.entries(decor))for(const [id,label] of Object.entries(choices)){
        if(id===(h.decor?.[slot]||'plain')||id==='pennant'&&!h.delivered)continue;
        offer('decor:'+slot+':'+id,(slot==='rug'?'Hearth rug':'Wharf')+' · '+label,()=>{(h.decor??={})[slot]=id;});
      }
    }
  }
  return {offers,text:tip+'  Seamanship '+h.seamanship.level+' · Stewardship '+h.stewardship.level+' · Freight runs '+h.runs+' · '+h.crew.length+' residents.'};
}
export function transact(s,place,id,now=Date.now()){
  const draft=structuredClone(s);
  const action=services(draft,place,now).offers.find(a=>a.id===id&&a.enabled);
  if(!action)return null;
  action.apply();
  return validServices(draft)&&whole(draft.career.gold)?draft:null;
}

