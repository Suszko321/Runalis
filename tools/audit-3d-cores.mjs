import {writeFileSync} from 'node:fs';
import {content} from '../3d/content.js';
import {resolveSubclassAbility} from '../src/subclassVariants.js';

// A row reflects the behavior implemented by player.gd. Shared ID and title alone
// do not imply matching gameplay. Keep these notes alongside each implementation.
const notes={
  oathkeeper:['frontal sweep, three targets, Conviction','charged leap and landing stagger','three orbiting swords strike in sequence','charged self heal','shockwave without fortification'],
  fae:['held, steerable butterflies and third-pulse bind. No independent homing','dash without trailing seeker','taunting tank, healer with ward, ranged hunter. No individual summon mastery','timed wings with speed and damage','moving heal field with slow and damage instead of full Faerie Fire'],
  petalknight:['charged rose and refreshing wound','dash contacts and Roseguard','rose pack with retaliation','three swings and guarded reflect','moving damage field, reduction and shared drain reserve'],
  holyknight:['Resolve builds on sweep, partial block rules','landing reduction','four swords with weakening splash','Resolve-based heal','missing delayed second impact'],
  sinner:['Sin consumption and capped drain','landing reduction without departure blast','four swords with sacrifice and splinters','Sin-based healing and reduction','missing greatsword ritual'],
  thornbinder:['charged ranged cast','dash and burst','three summons','timed three-hit armament','channeled area pulses'],
  fellhunter:['ranged strike without base Exposed','hook pursuit','slowing ground field','party missing-health heal','delayed explosion'],
  gravecaller:['life-stealing summon','charged drain','protected dash and vulnerability','seeking wisps or weakening field','area drain with shared healing limit'],
  waverider:['charged ranged cast without Soaked','dash without wake','party and summon heal','party and summon flat absorption','construct splits on death'],
  lightbringer:['beam or melee with partial Lumen generation','dash without branding','missing-health heal','projectile or melee with partial Lumen generation']
};
let text='# Core combat comparison\n\nGenerated with `node tools/audit-3d-cores.mjs` from the current 2D resolver. This is a source audit. Browser coverage is recorded separately in the engineering register.\n\n';
text+='Each row gives the 2D targeting and effects description, base damage field, cost, cooldown, maximum hold, charge count and channel drain. Dash means absent in resolved data. 3D reads the same opening cost and cooldown. It uses the resolved Spirit or stamina cost, a minimum 0.32 second skill cooldown, per-skill recovery and a 3D weapon contribution to damage. The 3D skills menu supports purchases, mastery switching and a per-skill recharge queue. Damage scaling, conditional bonuses, status stacking and charge exceptions remain partial. Ranks 1–5 use +0/5/10/15/20% potency and 0/3/6/9/12% cooldown reduction except summons. Effects with fixed timing, healing or damage can still miss rank scaling.\n\n';
text+='Adapted marks an implemented action with differences. Missing marks an absent signature action or morph, even when a base action can fire. No row certifies full parity.\n\n';
for(const [classId,c] of Object.entries(content.classes)){
  for(const path of [null,...c.paths]){
    const id=path||classId;
    const hero={classId,knownAbilities:c.core.map(a=>a.id),startingSubclass:path,subclassId:path};
    text+='## '+c.name+' · '+(path?content.paths[path].name:'None')+'\n\n';
    text+='| Core | 2D behavior | Damage / cost / cd / hold / charges / drain | 3D status |\n|---|---|---|---|\n';
    for(const [i,skill] of c.core.entries()){
      const a=resolveSubclassAbility(hero,skill.id);
      const note=(notes[id]||notes[classId])[i];
      const variant=path&&!notes[id];
      const status=variant?'Partial morph. Shared action':note.startsWith('missing')?'Missing':'Adapted';
      const values=[a.damage,a.cost,a.cd,a.canCharge?a.maxChargeTime:null,a.maxCharges,a.channelProfile?.costPerSecond].map(v=>v??'–');
      text+='| '+a.name+' · `'+skill.id+'` | '+(a.desc||'See source').replaceAll('|','/').replaceAll('\n',' ')+' | '+values.join(' / ')+' | '+status+' · '+note+' |\n';
    }
    text+='\n';
  }
}
writeFileSync('3d/CORE_AUDIT.md',text.trimEnd()+'\n');
