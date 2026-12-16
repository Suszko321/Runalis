import {writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fresh} from '../3d/story.js';
import {actor,cleanInput} from '../3d/party.js';
import {enroll,xp,equip} from '../3d/career.js';
const heroes=[['thornbinder','fae'],['oathkeeper',null],['waverider',null],['lightbringer',null]].map(([classId,subclassId])=>{
  const hero=enroll({...fresh(),classId,subclassId},true);
  xp(hero,5000,'fixture');
  return actor(hero);
});
const weapons=['noviceBlade','oathkeepersMace','rootStaff','hunterBow','graveScythe'].map(id=>{
  const hero=enroll(fresh());
  hero.career.bag.push(id);
  if(!equip(hero,id))throw Error(id);
  return actor(hero);
});
mkdirSync('tmp',{recursive:true});
writeFileSync('tmp/duel.json',JSON.stringify([...heroes,cleanInput(),weapons]));
const result=execFileSync(process.env.GODOT||'godot',['--headless','--path','3d/game','--script','../../tools/verify-3d-combat.gd'],{timeout:20000,encoding:'utf8'});
if(!result.includes('PASS'))throw Error(result);
console.log(result);
