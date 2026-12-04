import fs from 'node:fs';
import { ABILITIES } from '../src/data.js';
import { getAbilityIconArt } from '../src/combatTechniqueIcons.js';
import { SKILL_TREE_NODES } from '../src/skillTreeSystem.js';
import { getPassiveIconArt } from '../src/skillTreeIconArt.js';
import {skillIconSvg} from '../src/skillIconStyle.js';
import {getNodeEngraving} from '../src/skillTreeNodeEngravings.js';
fs.mkdirSync('assets/combat-icons',{recursive:true});
const unique=new Map();
const check=(svg,id)=>{if(unique.has(svg))throw new Error(`Duplicate icon: ${id} and ${unique.get(svg)}`);unique.set(svg,id);};
const classes=new Set(process.argv.slice(2).filter(a=>a.startsWith('--class=')).map(a=>a.slice(8)));
const trees=new Set(process.argv.slice(2).filter(a=>a.startsWith('--tree=')).map(a=>a.slice(7)));
const vampireOnly=process.argv.includes('--vampire');
const restricted=classes.size||trees.size||vampireOnly;let active=0;
for(const a of ABILITIES) {
  const art=getAbilityIconArt(a);
  if(!art?.path||!art.detailPath)throw new Error(`Missing icon layer: ${a.id}`);
  const svg=skillIconSvg(art);check(svg,a.id);
  if(restricted&&!classes.has(a.classId)&&!(vampireOnly&&a.vampire))continue;
  fs.writeFileSync(`assets/combat-icons/${a.id}.svg`,svg);
  active++;
}
fs.mkdirSync('assets/skill-tree-icons',{recursive:true});
let passives=0;
for(const node of Object.values(SKILL_TREE_NODES).filter(n=>!n.unlocksAbility)) {
  if(!node.expertise&&!getNodeEngraving(node))throw new Error(`Missing engraving: ${node.id}`);
  const svg=skillIconSvg(getPassiveIconArt(node));check(svg,node.id);
  if(restricted&&!trees.has(node.tree)&&!(vampireOnly&&node.tree==='vampire'))continue;
  fs.writeFileSync(`assets/skill-tree-icons/${node.id}.svg`,svg);passives++;
}
console.log(`Built ${active} distinct active silhouettes and ${passives} individual passive/weapon-tree emblems.`);
