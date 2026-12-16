import {content} from './content.js';
import {available,learned,purchase,mastery,masteryNeed,morphOptions,morph,catalogue,nextXP,points,assign,train,equip,derive,openChest,accept,claim,rank,current,positions,bindings} from './career.js';
const {items,classes,contracts}=content;
const title=s=>s.name||classes[s.classId].name;
export function ledger({show,close,persist,drink,members,track,canChange}) {
  function book(s) {
    const c=s.career,stats=derive(s);
    show(title(s)+'   ◆   '+(content.paths[s.subclassId]||classes[s.classId]).name,'Level '+s.level+'   ·   '+Math.floor(c.xp)+' / '+Math.ceil(nextXP(s))+' XP',
      stats.damage+' damage  ·  '+stats.armour+' armour  ·  '+stats.maxSpirit+' spirit  ·  '+c.gold+' gold  ·  '+c.renown+' Guild renown',
      [['Equipment & supplies',()=>bag(s)],['Core skills & hotbar   ·   '+points(s)+' points',()=>tree(s)],
      ['Contracts   ·   Rank '+rank(s),()=>journal(s)],['Resume',close]]);
  }
  function bag(s) {
    const c=s.career;
    const options=[['Back',()=>book(s)]];
    for(const [id,drop] of Object.entries(c.chests)) options.push(['Open first-clear chest   ·   '+items[drop].name,()=>{
      if(openChest(s,id))persist(s);bag(s);
    }]);
    if(c.potions) options.push(['Use field ration  ·  '+c.potions+' left',()=>{if(drink(s)){c.potions--;persist(s);close();}}]);
    for(const id of new Set(c.bag)){
      const a=items[id],on=c.gear[a.slot]===id;
      options.push([(on?'◆ ':'')+a.name+'   ·   '+a.slot,()=>compare(s,id)]);
    }
    show(title(s)+'   ◆   Inventory','Equipment & supplies',positions.map(k=>k+' · '+(items[c.gear[k]]?.name||'Empty')).join('    /    '),options);
  }
  function compare(s,id) {
    const a=items[id],c=s.career,old=c.gear[a.slot],remove=old===id;
    const draft=structuredClone(s);
    const can=equip(draft,id,remove);
    const before=derive(s),after=derive(draft);
    const changes=['damage','armour','reach','delay','speed','stamina','maxSpirit'].filter(k=>before[k]!==after[k])
      .map(k=>k+' '+before[k]+' → '+after[k]);
    show(title(s)+'   ◆   '+a.slot+'   ·   Level '+(a.minCombatLevel||1),a.name,
      a.desc+'   '+(remove?'On removal':old?'Replacing '+items[old].name:'On equip')+'   ·   '+changes.join('   /   '),
      [['Back',()=>bag(s)],...(can?[[(remove?'Unequip ':'Equip ')+a.name,()=>{if(equip(s,id,remove))persist(s);bag(s);}]]:[])]);
  }
  function showBranches(s){
    const {root,branches}=classes[s.classId];
    const rows=[['Back',()=>tree(s)]];
    for(const n of branches){
      const owned=learned(s,n.id),can=available(s,n);
      const conflicts=branches.filter(b=>n.choiceGroup&&b.choiceGroup===n.choiceGroup&&b!==n);
      const exclusive=conflicts.length?'   Exclusive with '+conflicts.map(b=>b.name).join(', ')+'.':'';
      const need=n.requires.map(id=>[root,...branches].find(x=>x.id===id).name).join(n.requirementMode==='any'?' or ':' + ');
      rows.push([(owned?'◆ Learned':can?'Learn':'Locked')+'   ·   '+n.name+'   ·   '+n.cost+' pt',()=>{
        const actions=[['Back',()=>showBranches(s)]];
        if(can)actions.push(['Spend '+n.cost+' pt on '+n.name,()=>{if(purchase(s,n))persist(s);showBranches(s);}]);
        show(title(s)+'   ◆   '+points(s)+' points',n.name,n.desc+'   Requires '+need+'.'+exclusive,actions);
      }]);
    }
    show(title(s)+'   ◆   '+points(s)+' points','Advanced training','Begin with '+root.name+'. Assign new techniques from Skills & hotbar.',rows);
  }
  function tree(s) {
    const c=s.career,root=classes[s.classId].root;
    const rows=[['Back',()=>book(s)]];
    if(!c.root&&points(s))rows.push(['Learn '+root.name+'   ·   1 point',()=>{train(s,root.id);persist(s);tree(s);}]);
    rows.push(['Advanced training',()=>showBranches(s)]);
    for(const a of catalogue(s)){
      const slot=c.bar.indexOf(a.id),known=s.level>=a.level;
      rows.push([(known?(slot>=0?bindings[slot]:'Unbound'):'Level '+a.level)+'   ·   '+a.name+'   ·   '+(known?'Rank '+(c.ranks[a.id]||1):'Free Core'),()=>{
        const options=[['Back',()=>tree(s)]];
        if(known){
          if(points(s)>0&&(c.ranks[a.id]||1)<content.ranks.max)options.push(['Upgrade rank   ·   1 point',()=>{train(s,a.id);persist(s);tree(s);}]);
          for(const o of morphOptions(s,a.id)){
            const reason=o.id===a.form?'◆ Active':mastery(s,a.id).level<o.level?'Mastery '+o.level:canChange(s,a)?'Choose':'Finish casting, recover or dismiss';
            options.push([reason+'   ·   '+o.name,()=>{
              if(reason==='Choose'&&canChange(s,a)&&morph(s,a.id,o.id))persist(s);
              tree(s);
            }]);
          }
          c.bar.forEach((id,i)=>options.push([(id===a.id?'Clear ':'Assign to ')+bindings[i]+'   ·   '+(catalogue(s).find(k=>k.id===id)?.name||'Empty'),()=>{
            assign(s,i,id===a.id?null:a.id);persist(s);tree(s);
          }]));
        }
        const m=mastery(s,a.id);
        show(title(s)+'   ◆   '+(known?'Mastery '+m.level+'   ·   '+Math.floor(m.xp)+' / '+Math.ceil(masteryNeed(m.level))+' XP':'Free Core at '+a.level),a.name,
          a.role+'   ·   '+a.cost+' '+a.resource+(a.drain?' + '+a.drain+'/s':'')+'   ·   '+a.cd+'s base cooldown. '+a.desc,options);
      }]);
    }
    show(title(s)+'   ◆   '+points(s)+' points','Skills & hotbar',(c.root?'◆ ':'')+root.name+'   ·   '+root.desc+'   Rank upgrades add 5% potency per step.',rows);
  }
  function journal(s){
    show(title(s)+'   ◆   Rank '+rank(s),'Guild ledger','Return to the board beside the South Gate for payment. Only participating registered hunters earn proof.',
      [['Back',()=>book(s)],...contracts.filter(h=>s.career.guild[h.id]).map(h=>[h.title+'   ·   '+status(s,h),()=>{
        if(accept(s,h)){persist(s);track(true);close();}
      }])]);
  }
  function status(s,h) {
    const g=s.career.guild[h.id];
    return g?.paid?'Claimed':!g?'Available':g.count>=h.count?'Ready':g.count+' / '+h.count;
  }
  function board() {
    const party=members();
    show('Orrakai   ◆   Adventurers’ Guild','Guild Factor',
      'Register each hunter here. Three paid commissions earn Rank E. Only hunters who take part receive kill credit. '+party.map(s=>title(s)+' · '+rank(s)).join('    /    '),
      [['Return to street',close],...contracts.map(h=>[h.title+'   ·   '+status(party[0],h),()=>contract(h)])]);
  }
  function contract(h) {
    const party=members();
    const options=[['Back to contracts',board]];
    for(const s of party){
      const g=s.career.guild[h.id];
      if(g?.paid)continue;
      const ready=g?.count===h.count;
      options.push([(ready?'Claim for ':g?'Track for ':'Accept for ')+title(s),()=>{
        if(ready?claim(s,h):accept(s,h))persist(s);
        track(!ready||party.some(a=>current(a)));
        contract(h);
      }]);
    }
    options.push(['Leave board',close]);
    show('Rank F   ◆   '+h.gold+' gold   ·   '+h.xp+' renown',h.title,h.description+' '+h.hint+' '+
      (h.key==='roadlings'?'Look for a torn carter’s bill at the boundary stone. Callworth must clear you through the gate. ':'')+
      party.map(s=>title(s)+' · '+status(s,h)).join('    /    '),options);
  }
  return {book,board,bag};
}
