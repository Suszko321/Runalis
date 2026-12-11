export const STEAMHALL='steamhall';
export const HARBOUR='steamhallHarbour';
export const STEWARDSHIP='steamhallStewardship';
export const FOLLOWING='steamhallFollowing';
export const STEAMHALL_BOUNDS={left:264,right:306,top:8,bottom:34};
export const STEAMHALL_HALL={x:268,y:11,w:20,h:12};
export const STEAMHALL_GATE={x:279,y:33,w:4,h:2};
export const STEAMHALL_DOCK=[294,22];
export const STEAMHALL_LANDING=[313,15];
export const STEAMHALL_PROSPECTS={
 'steamhall-orrin':{name:'Orrin Vale',profession:'craftsman',interest:'workshop',line:'The old fellowship taught me to fit a boiler seam. Give me a dry bench and I can teach someone else.'},
 'steamhall-ida':{name:'Ida Fen',profession:'herbalist',interest:'infirmary',line:'I carried what medicine I could when we left the low farms. I’d stay where people could reach me on foot.'},
 'steamhall-kit':{name:'Kit Reed',profession:'runner',interest:'quarters',line:'I know the paths above Bellwade. I’d like a bed that’s still mine when I get back.'}
};
export const PURPOSES=['Protection and refuge','Knowledge and discovery','Wealth and enterprise','Strength and military power','Faith and spiritual guidance','Personal independence'];
export const FACILITIES={
 workshop:{name:'Workshop',item:'ironScrap',cost:2,service:'Crafting bench'},
 garden:{name:'Physic Garden',item:'echorynSoftwood',cost:3,service:'Herb production'},
 infirmary:{name:'Infirmary',item:'ironScrap',cost:4,service:'Medicinal supplies'},
 archives:{name:'Archives',item:'echorynSoftwood',cost:4,service:'Research and route records'},
 quarters:{name:'Expanded Quarters',item:'echorynSoftwood',cost:4,service:'Capacity for more resident work'},
 shrine:{name:'Ceremony Room',item:'ironScrap',cost:4,service:'Public observances or private rites'}
};
const stage=(id,title,scope=STEAMHALL)=>({id,title,text:title,objectives:[{type:'storyFlag',flag:scope+'.'+id,required:1,label:title}]});
const q=(id,title,description,stages)=>({id,title,description,summary:description,type:'side',actId:'act1',stages});
export const STEAMHALL_QUESTS={
 [STEAMHALL]:q(STEAMHALL,'Steamhall','Follow the old copper pipe north of Pilgrim Crossing and meet the custodian.',[
  stage('greeted','Enter the main hall and meet Sylvester')]),
 [HARBOUR]:q(HARBOUR,'Bring the Harbour Back','Restore harbour service at Steamhall.',[
  stage('inspected','Inspect the dark beacon beside the ship'),stage('pressure','Vent the seized service line in the workshop'),stage('service','Open the lower service door'),stage('component','Recover the signal lens in the service room'),
  stage('repaired','Fit the signal lens at the beacon'),stage('voyage','Board the ship and sail to Lantern Bank')]),
 [STEWARDSHIP]:q(STEWARDSHIP,'A Place to Begin','Make a home at Steamhall and decide whom to bring into it.',[
  stage('salvage','Recover the hearth fittings in the service yard'),stage('home','Restore the hearth and bunks'),
  stage('founder','Invite a willing resident or Bellwade affiliate'),stage('founded','Confirm the founding with Sylvester')]),
 [FOLLOWING]:q(FOLLOWING,'A Name Worth Following','Give Your Order a purpose people can see in its daily work.',[
  stage('staffed','Assign a member to a working facility in the Order Ledger'),stage('doctrine','Ratify the Order’s first doctrine')])
};
