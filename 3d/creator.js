import { content } from './content.js';
import { palettes,skins,hair,eyes,styles,actor } from './party.js';

export function creator(s,preview,done,creating=false) {
  const dialog=document.getElementById('creator');
  const form=dialog.querySelector('form');
  const draft={...s,name:s.name||'',appearance:{style:1,frame:0,skin:0,hair:0,dye:0,coat:s.appearance?.dye||0,lining:4,eyes:0,...s.appearance}};
  const a=draft.appearance;
  const fields=document.getElementById('creationFields');
  fields.replaceChildren();
  function field(label,control) {
    const row=document.createElement('label');
    row.append(label,control);fields.append(row);
    return row;
  }
  const name=document.createElement('input');
  name.type='text';name.maxLength=24;name.placeholder='Adventurer name';name.value=draft.name;
  name.oninput=()=>draft.name=name.value.trim();
  field('Name',name);
  function select(key,label,options,value,change) {
    const el=document.createElement('select');el.name=key;
    for (const [id,text] of options) el.add(new Option(text,id));
    el.value=value;
    el.onchange=()=>{change(el.value);preview(actor(draft));};
    field(label,el);
    return el;
  }
  if (creating) {
    const path=document.createElement('select');
    path.name='path';
    const description=document.createElement('p');
    const pact=select('pact','Water pact',[['reefGolem','Reef Golem'],['seaNymph','Sea Nymph']],s.pact||'reefGolem',id=>draft.pact=id);
    const grove=select('grove','Grove',[['thornlings','Three Thornlings'],['elder','Elder Thornbeast']],s.grove||'thornlings',id=>draft.grove=id);
    function paths() {
      const c=content.classes[draft.classId];
      path.replaceChildren(new Option('None · Base class',''),...c.paths.map(id=>new Option(content.paths[id].name,id)));
      path.value=draft.subclassId||'';
      description.textContent=content.forms[draft.subclassId||draft.classId].filter(o=>!o.node).map(o=>'Lv '+o.level+' · '+o.name).join('   ◆   ');
      pact.parentElement.hidden=draft.classId!=='waverider';
      grove.parentElement.hidden=draft.classId!=='thornbinder'||draft.subclassId==='fae';
    }
    path.onchange=()=>{draft.subclassId=path.value||null;paths();preview(actor(draft));};
    select('classId','Class',Object.entries(content.classes).map(([id,c])=>[id,c.name]),s.classId,id=>{
      draft.classId=id;draft.subclassId=null;paths();
    });
    field('Path',path);fields.append(pact.parentElement,grove.parentElement,description);paths();
  }
  for (const [key,label,values] of [['style','Hair & headwear',styles],['frame','Build',['Regular','Slender','Broad']]]) {
    select(key,label,values.map((text,id)=>[id,text]),a[key],v=>a[key]=Number(v));
  }
  for (const [key,label,colors] of [['skin','Complexion',skins],['hair','Hair colour',hair],['eyes','Eyes',eyes],['coat','Travel coat',palettes],['lining','Trim',palettes],['dye','Mantle',palettes]]) {
    const group=document.createElement('div');group.className='swatches';
    for (const [i,color] of colors.entries()) {
      const b=document.createElement('button');
      b.type='button';b.style.backgroundColor='#'+color;b.setAttribute('aria-label',label+' '+(i+1));
      b.setAttribute('aria-pressed',a[key]===i);
      b.onclick=()=>{
        a[key]=i;
        for (const other of group.children) other.setAttribute('aria-pressed',other===b);
        preview(actor(draft));
      };
      group.append(b);
    }
    field(label,group);
  }
  const finish=save=>{dialog.close();preview(null);done(save?draft:null);};
  form.onsubmit=e=>{e.preventDefault();finish(true);};
  dialog.querySelector('[type=button].cancel').onclick=()=>finish(false);
  dialog.oncancel=e=>{e.preventDefault();finish(false);};
  dialog.querySelector('h2').textContent=creating?'Create Character':'Edit appearance';
  dialog.showModal();dialog.scrollTop=0;preview(actor(draft));
}
