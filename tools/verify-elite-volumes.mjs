import assert from 'node:assert/strict';
import {ELITE_MODIFIERS} from '../src/encounterData.js';
import {drawPerspectiveAura,modifierKinds,modifierNames} from '../src/eliteAspects.js';
import {eliteBrush} from '../src/eliteBrush.js';
import {drawEliteHazards} from '../src/eliteHazardVolumes.js';
import {getWallerSegments} from '../src/eliteEncounterSystem.js';

const p={x:480,y:480,r:14,hp:100};
const e={id:'watch',x:500,y:400,hp:64,maxHp:120,dirX:0,dirY:1};
const w={mode:'dungeon',width:32,height:32,tiles:Array.from({length:32},()=>Array.from({length:32},()=>({biome:'stone',passable:true}))),
 enemies:[e],networkGuest:true,networkPresentation:{eliteEncounters:{actors:[],hazards:[]}}};
const kinds=[...Object.keys(ELITE_MODIFIERS),'swift','blink','fleeing','frozen','charger','burning','armoured','poisoned','summoner','vampiric'];
const draw=(enemy,t=1)=>{
 const faces=[];
 const pass={batch:source=>{assert(source.eliteAura&&source.solidColors);return {face:(...args)=>faces.push(args)};}};
 const before=JSON.stringify(enemy);
 drawPerspectiveAura(pass,{sin:.6,cos:.8},enemy,11,modifierKinds(enemy),t);
 assert.equal(JSON.stringify(enemy),before);
 for(const face of faces){
  assert(face.flat().every(Number.isFinite));
  assert(face[9]>0&&face[9]<.6,'transparent aura');
  assert.deepEqual(face.slice(4,8),[-1,-1,1,1],'full soft falloff');
 }
 return faces;
};
const colors=new Set();
for(const kind of kinds){
 const unit={...e,eliteModifier:kind};
 const faces=draw(unit);
 assert.equal(faces.length,1,kind+' single glow');
 colors.add(faces[0][8]);
 assert.notEqual(draw(unit,1.5)[0][9],faces[0][9],'gentle glow pulse');
}
assert.equal(colors.size,kinds.length);
const trio={...e,eliteModifier:'freezer',eliteModifiers:['freezer','waller','artillery']};
assert.equal(modifierNames(modifierKinds(trio)),'Freezer · Waller · Artillery');
assert.equal(draw(trio).length,3);
assert(draw(trio).every(f=>f[9]<.3));
for(const flag of [{dead:true},{hp:0},{remove:true},{arenaDormant:true},{alive:false},{friendly:true},{dormant:true},{disposition:'friendly'}])assert.deepEqual(draw({...trio,...flag}),[]);
assert.deepEqual(draw(e),[]);
const raised={...e,eliteModifier:'bulwark',eliteGuardActive:true,eliteGuardX:1,eliteGuardY:0};
assert(draw(raised)[0][9]>draw({...raised,eliteGuardActive:false})[0][9]);
const facets=[];
eliteBrush({batch:source=>{assert(source.eliteFacets);return {face:(...args)=>facets.push(args)};}})([0,0,0],[4,5,3],2,1,0xffffff);
assert.equal(facets.length,6,'active attacks still have closed geometry');
const h={kind:'waller',owner:e,x:480,y:480,age:1.6,warning:1,duration:4,radius:110,tier:3,opening:'south'};
h.segments=getWallerSegments(h).slice(1);
const paths=[];
w.networkPresentation.eliteEncounters.hazards=[h];
const scene={visible:()=>true};
drawEliteHazards({world:w,player:p},{indoor:true},(a,b)=>paths.push(a,b),scene);
assert(paths.length>100);
assert(paths.every(([x,y])=>y<575||Math.abs(x-480)>=29),'blocked escape gap');
assert(!paths.some(([x,y])=>x<385&&Math.abs(y-480)<80),'missing segment was restored by artwork');
assert(scene.eliteThreat.text.includes('gap'));
console.log('PASS',kinds.length,'distinct translucent glows, stacks, lifecycle, guard and wall openings');
