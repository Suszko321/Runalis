import {bellwadeState} from './bellwadeQuestData.js';
import {LASTWATCH_ANCHORS,lastwatchPoint as point} from './lastwatchLayout.js';

export const LASTWATCH_QUEST='theDeadBelow';
export const LASTWATCH_LICH='lastwatchSepulchralLich';
export const LASTWATCH_CREW=[
 ['renn','Renn Vale',LASTWATCH_ANCHORS.lookout],
 ['alda','Captain Alda Rusk',point(81,157)],
 ['mira','Mira Dorn',LASTWATCH_ANCHORS.aid],
 ['brann','Brann Holt',point(80,170)],
 ['iven','Iven Marr',point(87,155)]
];
export const LASTWATCH_LANES={
 supplies:[[85.5,156.5],[84.6,158],[85.8,159]],
 stairs:[[78,170],[79.4,168],[81.2,170]]
};
export const lastwatchState=actor=>(actor?.questOwner||actor)?.story?.flags?.lastwatch||{};
export const lastwatchPactEligible=(actor,campaignOwner=actor?.questOwner||actor)=>
 actor?.classId==='gravecaller'||bellwadeState(campaignOwner).culled===true;

const stage=(id,title,text,flag)=>({id,title,text,objectives:[{type:'storyFlag',flag:'lastwatch.'+flag,required:1,label:title}]});
export const LASTWATCH_QUEST_DATA={
 id:LASTWATCH_QUEST,title:'The Dead Below',type:'side',actId:'act1',
 summary:'End the siege of Fort Lastwatch and reopen South Fen Road.',
 description:'An Adventurers’ Guild crew is trapped inside Fort Lastwatch. Something beneath its parade yard keeps raising the garrison.',
 stages:[
  stage('lookout','Speak to the lookout at Fort Lastwatch','Find Renn Vale outside the north gatehouse.','admitted'),
  stage('courtyard','Help the Adventurers’ Guild retake the courtyard','Relieve the supply cart and the south stairs. Defeat the Fallen Castellan.','courtyardCleared'),
  stage('briefing','Speak to Captain Alda Rusk','Meet Alda at the burial stair once the yard is quiet.','briefed'),
  stage('descent','Descend into the Lastwatch Crypts','Follow the burial galleries and ossuary to the commanders’ vault. Stop what is raising the dead.','lichDefeated'),
  stage('return','Report to Captain Alda Rusk','Return to the parade yard and tell Alda the crypt is quiet.','southOpen')
 ]
};
