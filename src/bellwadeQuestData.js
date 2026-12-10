import {TILE} from './data.js';

export const BELLWADE_QUEST='whatTheRiverCarries';
export const BELLWADE_MILL='bellwadeOldMill';
export const DROWNED_BLOOM='bellwadeDrownedBloom';
export const DAWNS_TITHE='bellwadeDawnsTithe';
export const BELLWADE_LYSA_LOOK=Object.freeze({
 bodyType:'female',hair:'#754931',skin:'#e3ab91',shirt:'#ba8a63',pants:'#423f38'
});
export const bellwadePoint=(x,y)=>({x:(x+.5)*TILE,y:(y+.5)*TILE});
export const BELLWADE={id:'bellwade',name:'Bellwade',x:210,y:82,w:57,h:42};
export const PILGRIM_CROSSING={x:239,y:97,w:25,h:7};
export const BELLWADE_WATCH_POINT=[241.2,97.65];
export const BELLWADE_NELLA_POINT=[249.9,100];
export const BELLWADE_BLOCKADE_X=251;
export const BELLWADE_GATE={x:BELLWADE_BLOCKADE_X*TILE,y:PILGRIM_CROSSING.y*TILE,w:TILE,h:PILGRIM_CROSSING.h*TILE};
export const BELLWADE_DELEGATION=[
 ['bellwade-nella',249.5,100],['bellwade-delegation-0',249.85,98.25],
 ['bellwade-delegation-1',249.95,102.1],['bellwade-delegation-2',248.2,101]
];
export const insideBellwadeConfrontation=({x,y},margin=0)=>x>=245*TILE+margin&&x<=BELLWADE_GATE.x-margin&&
 y>=BELLWADE_GATE.y+margin&&y<=BELLWADE_GATE.y+BELLWADE_GATE.h-margin;
export function bellwadeGateBlocks(world,x,y){
 const b=world?.bellwadeGate;
 return !!b&&x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h;
}
export const BELLWADE_ROOM={
 sluice:{id:'sluice',x:19,y:3,w:22,h:13,cx:30,cy:9},
 collector:{id:'collector',x:4,y:7,w:13,h:15,cx:10,cy:14}
};
export const BELLWADE_TALLY=bellwadePoint(30,5);
export const BELLWADE_STATIONS=[bellwadePoint(6,10),bellwadePoint(14,10),bellwadePoint(10,18)];
export const bellwadeState=actor=>(actor?.questOwner||actor)?.story?.flags?.bellwade||{};
export const isBellwadeMill=world=>world?.mode==='dungeon'&&world.dungeonId===BELLWADE_MILL;
export const hasBellwadeMillKey=s=>!!(s.millKey||s.entered||s.tavin);
export const hasBellwadeProof=s=>!!(s.notes&&s.collector&&s.dispatch&&s.tavin);
export function bellwadeMillDeduction(s){
 if(s.witnessed)return 'pulse';
 if(s.currentRead)return 'current';
 if(s.tally&&s.ledger)return 'records';
 return null;
}

const stage=(id,title,text,flag)=>({id,title,text,objectives:[{type:'storyFlag',flag:'bellwade.'+flag,required:1,label:title}]});
export const BELLWADE_QUEST_DATA={
 id:BELLWADE_QUEST,title:'What the River Carries',type:'side',actId:'act1',
 summary:'Find out why Pilgrim Crossing is closed and negotiate passage through Bellwade.',
 description:'Downstream families have chained wagons across Pilgrim Crossing. Bram holds the gatehouse and Nella speaks for the families at the wagons.',
 stages:[
  stage('crossingClosed','Find out why Pilgrim Crossing is closed','Speak with Bram at the gatehouse or cross the open deck to Nella at the wagons.','heard'),
  stage('traceDischarge','Trace the evening discharge','Compare Nella’s tally with Sella’s ledger or watch the mill outfall at the evening bell. Ivo Bell has the mill key.','millLead'),
  stage('oldMill','Investigate the old mill','Take the lane south from Bellwade’s market. The mill door is beside the waterwheel.','entered'),
  stage('endRite','Resolve the danger in the sluice','Follow the old service passage toward the tally of households.','dischargeStopped'),
  stage('reopen','Reopen Pilgrim Crossing','Return to the downstream delegation at the wagons to settle the remaining conditions for the crossing.','bridgeOpen')
 ]
};
