import {TILE} from './data.js';

export const BELLWADE_QUEST='whatTheRiverCarries';
export const BELLWADE_MILL='bellwadeOldMill';
export const DROWNED_BLOOM='bellwadeDrownedBloom';
export const DAWNS_TITHE='bellwadeDawnsTithe';
export const BELLWADE_LYSA_LOOK=Object.freeze({
 bodyType:'female',hair:'#754931',skin:'#e3ab91',shirt:'#ba8a63',pants:'#423f38'
});
export const bellwadePoint=(x,y)=>({x:(x+.5)*TILE,y:(y+.5)*TILE});
export const BELLWADE_GATE={x:246*TILE,y:98*TILE,w:6*TILE,h:5*TILE};
export const BELLWADE_DELEGATION=[
 ['bellwade-nella',243.1,100.5],['bellwade-delegation-0',244.4,99],
 ['bellwade-delegation-1',244.6,102],['bellwade-delegation-2',242.1,99.5]
];
export const insideBellwadeConfrontation=({x,y})=>x>=240*TILE&&x<=245.5*TILE&&y>=96*TILE&&y<=104*TILE;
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

const stage=(id,title,text,flag)=>({id,title,text,objectives:[{type:'storyFlag',flag:'bellwade.'+flag,required:1,label:title}]});
export const BELLWADE_QUEST_DATA={
 id:BELLWADE_QUEST,title:'What the River Carries',type:'side',actId:'act1',
 summary:'Find out why Pilgrim Crossing is closed and negotiate passage through Bellwade.',
 description:'Downstream families have blocked Pilgrim Crossing. Bram Tolliver and Nella Pike are on the Bellwade approach.',
 stages:[
  stage('crossingClosed','Find out why Pilgrim Crossing is closed','Speak with Bram or Nella at the toll approach. The ward and riverbank are open to visitors.','heard'),
  stage('traceDischarge','Trace the evening discharge','Follow the leads at the ward, apothecary service yard or lower riverbank.','millLead'),
  stage('oldMill','Investigate the old mill','Take the lane south from Bellwade’s market. The mill door is beside the waterwheel.','entered'),
  stage('endRite','Resolve the danger in the sluice','Follow the old service passage toward the tally of households.','dischargeStopped'),
  stage('reopen','Reopen Pilgrim Crossing','Return to the toll approach to settle the remaining conditions for reopening the crossing.','bridgeOpen')
 ]
};
