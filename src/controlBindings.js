// Browser preferences apply to gameplay. UI navigation always uses the
// physical buttons, so remapping an action cannot lock anyone out of Settings.
export const controls=[
 ['forward','Move forward','w'],['backward','Move back','s'],
 ['left','Move left','a'],['right','Move right','d'],
 ['sprint','Sprint','shift',10],['dash','Dodge','alt',1],
 ['interact','Interact / revive','e',0],['attack','Attack / hold for heavy',' ',5],
 ['guard','Hold guard','g',11],
 ['ability0','Skill 1','q',7],['ability1','Skill 2','r',3],
 ['ability2','Skill 3','x',2],['ability3','Skill 4','4',4],['ability4','Skill 5','f',6],
 ['lookUp','Look up','arrowup'],['lookDown','Look down','arrowdown'],
 ['lookLeft','Look left','arrowleft'],['lookRight','Look right','arrowright'],
 ['lock','Lock target','l'],['mouseLook','Capture mouse','f4'],
 ['topdown','Toggle topdown','f6'],['first','Toggle first person','f7'],
 ['customize','Appearance','c']
];
const defaults={
 keyboard:Object.fromEntries(controls.map(([id,,key])=>[id,key])),
 controller:Object.fromEntries(controls.filter(row=>row.length===4).map(([id,,,button])=>[id,button]))
};
export const defaultController=Object.freeze(defaults.controller);
export const buttonNames=['A','B','X','Y','LB','RB','LT','RT','Select','Start','L3','R3','D-pad Up','D-pad Down','D-pad Left','D-pad Right'];
const names={' ':'Space',alt:'Alt',shift:'Shift',control:'Ctrl',arrowup:'↑',arrowdown:'↓',arrowleft:'←',arrowright:'→'};
export const controlName=(device,value)=>device==='controller'?buttonNames[value]:names[value]||value.toUpperCase();
export const skillKeys=Array.from({length:5},(_,i)=>'ability'+i);
export const DEFAULT_ABILITY_KEYS=Object.freeze(skillKeys.map(id=>defaults.keyboard[id]));
export const ABILITY_GAMEPAD_LABELS=Object.freeze(skillKeys.map(id=>buttonNames[defaults.controller[id]]));

const storageKey='runalis.gameplayControls.v1';
let saved={};
try{
 const data=JSON.parse(globalThis.localStorage?.getItem(storageKey)||'{}');
 if(data&&typeof data==='object'&&!Array.isArray(data))saved=data;
}catch{/* Private browsing can deny storage. Keep session controls available. */}

export function validControl(device,value,id){
 if(!Object.hasOwn(defaults[device],id))return false;
 if(device==='controller')return Number.isInteger(value)&&value>=0&&value<=15&&![8,9,12].includes(value);
 if(typeof value!=='string')return false;
 if(/^[1-5]$/.test(value))return skillKeys[Number(value)-1]===id;
 return Object.hasOwn(names,value)||/^[a-z06-9]$/.test(value)||value.length===1&&",./;'[]\\=-`".includes(value)||/^f([1-9]|1[012])$/.test(value);
}
function assign(map,id,value){
 const other=Object.keys(map).find(name=>name!==id&&map[name]===value);
 if(other)map[other]=map[id];
 map[id]=value;
 return other;
}

let cache=new WeakMap();
const noProfile={};
function resolve(bindings){
 const keyboard={...defaults.keyboard},controller={...defaults.controller};
 // Older profiles may already have character-specific skills and guard keys.
 for(const [i,id] of skillKeys.entries()){
  const key=bindings.abilityKeys?.[i];
  if(typeof key==='string'&&validControl('keyboard',key.toLowerCase(),id))assign(keyboard,id,key.toLowerCase());
 }
 const guard=[bindings.guardKey,'g','v','z','j'].find(key=>validControl('keyboard',key,'guard')&&!skillKeys.some(id=>keyboard[id]===key));
 if(guard)assign(keyboard,'guard',guard);
 if([11,12,13,14,15].includes(bindings.guardButton))controller.guard=bindings.guardButton;
 for(const [device,map] of Object.entries({keyboard,controller})){
  for(const id of Object.keys(map)){
   const value=saved[device]?.[id];
   if(validControl(device,value,id))assign(map,id,value);
  }
 }
 return {keyboard,controller};
}
export function bindingsFor(player){
 const source=player?.inputBindings;
 const key=source&&typeof source==='object'?source:noProfile;
 if(!cache.has(key))cache.set(key,resolve(key));
 return cache.get(key);
}

function store(device,map){
 saved[device]=map;
 cache=new WeakMap();
 try{
  globalThis.localStorage.setItem(storageKey,JSON.stringify(saved));
  return true;
 }catch{return false;}
}

export function bindControl(player,device,id,value){
 if(!validControl(device,value,id))return null;
 const map={...bindingsFor(player)[device]};
 const previous=map[id];
 const swapped=assign(map,id,value);
 // The numeric skill shortcuts and the perspective chord are reserved.
 if(swapped&&!validControl(device,previous,swapped))return null;
 // Only keep explicit overrides. An untouched guard or skill can still
 // have its own character-specific binding in a different save.
 const changes={...saved[device],[id]:value};
 if(swapped)changes[swapped]=previous;
 return {swapped,persisted:store(device,changes)};
}
export function resetControls(device){
 return store(device,{});
}
export const abilityButtonLabel=(player,slot)=>buttonNames[bindingsFor(player).controller[skillKeys[slot]]];
export function bindingLabel(player,action){
 const {keyboard,controller}=bindingsFor(player);
 return controlName('keyboard',keyboard[action])+' / '+buttonNames[controller[action]];
}
