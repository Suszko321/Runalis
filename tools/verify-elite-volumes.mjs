import assert from 'node:assert/strict';
import {ELITE_MODIFIERS} from '../src/encounterData.js';
import {drawEliteBody,modifierKinds,modifierNames} from '../src/eliteAspects.js';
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
 const pen=eliteBrush({batch:source=>{assert(source.eliteFacets);return {face:(...args)=>faces.push(args)};}});
 const before=JSON.stringify(enemy);
 drawEliteBody(pen,enemy,modifierKinds(enemy),w,()=>11,t);
 assert.equal(JSON.stringify(enemy),before);
 assert(faces.every(face=>face.flat().every(Number.isFinite)));
 return faces;
};
const forms=new Set();
for(const kind of kinds){
 const unit={...e,eliteModifier:kind};
 const faces=draw(unit),points=faces.flatMap(face=>face.slice(0,4));
 assert(points.length>80,kind);
 for(const axis of [0,1,2]){
  const values=points.map(p=>p[axis]);
  assert(Math.max(...values)-Math.min(...values)>5,kind+' has no depth');
 }
 assert.notDeepEqual(draw(unit,1.5),faces,'static '+kind);
 forms.add(JSON.stringify(faces));
}
assert.equal(forms.size,kinds.length);
const trio={...e,eliteModifier:'freezer',eliteModifiers:['freezer','waller','artillery']};
assert.equal(modifierNames(modifierKinds(trio)),'Freezer · Waller · Artillery');
assert(draw(trio).length>draw({...e,eliteModifier:'freezer'}).length);
for(const flag of [{dead:true},{hp:0},{remove:true},{arenaDormant:true},{alive:false}])assert.deepEqual(draw({...trio,...flag}),[]);
assert.deepEqual(draw(e),[]);
const raised={...e,eliteModifier:'bulwark',eliteGuardActive:true,eliteGuardX:1,eliteGuardY:0};
const ward=draw(raised).flatMap(face=>face.slice(0,4));
assert(ward.every(point=>point[0]>e.x),'shield must face the committed guard direction');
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
console.log('PASS',kinds.length,'distinct moving elite effects, per-axis depth, stacks, lifecycle, guard and wall openings');
