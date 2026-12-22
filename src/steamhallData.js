export const STEAMHALL='steamhall';
export const HARBOUR='steamhallHarbour';
export const STEWARDSHIP='steamhallStewardship';
export const FOLLOWING='steamhallFollowing';
export const STEAMHALL_BOUNDS={left:264,right:306,top:8,bottom:34};
export const STEAMHALL_MODE='steamhall';
export const STEAMHALL_TOLL=1;
export const STEAMHALL_GANGWAY={item:'ironScrap',cost:3};
export const STEAMHALL_SHIFT={x:-244,y:9};
export const STEAMHALL_HALL={x:24,y:20,w:20,h:12};
export const STEAMHALL_GATE={x:279,y:8,w:4,h:2};
export const STEAMHALL_SURFACE_ARRIVAL=[281,STEAMHALL_GATE.y+3];
export const STEAMHALL_ZONE_ARRIVAL=[37,46];
export const STEAMHALL_DOCK=[294,22];
export const STEAMHALL_LANDING=[313,15];
export const SOUNDINGS='steamhallSoundings';
export const RESTORATION='steamhallRestoration';
export const BERTHS={
 home:{name:'Steamhall',chart:'chart',point:STEAMHALL_DOCK},
 landing:{name:'Lantern Bank',chart:'return',point:STEAMHALL_LANDING},
 reed:{name:'Reed Cut',chart:'reed-chart',point:[258,65],icon:'RC',description:'A sounding post north of Pilgrim Crossing.'},
 fen:{name:'Cinder Quay',chart:'fen-chart',point:[221,144],icon:'CQ',description:'An abandoned timber quay on the lower Lantern River.'}
};
export const FITTINGS={
 reinforced:{name:'Reinforced gangway',...STEAMHALL_GANGWAY,benefit:'Wider boarding span'},
 keel:{name:'Shoal keel',item:'echorynSoftwood',cost:3,benefit:'Reach Reed Cut'},
 condenser:{name:'Copper condenser',item:'ironScrap',cost:4,benefit:'Reach Cinder Quay'}
};
export const STEAMHALL_PROSPECTS={
 'steamhall-orrin':{name:'Orrin Vale',profession:'craftsman',interest:'workshop',line:'The old fellowship taught me to fit a boiler seam. Give me a dry bench and I can teach someone else.'},
 'steamhall-ida':{name:'Ida Fen',profession:'herbalist',interest:'infirmary',line:'I carried what medicine I could when we left the low farms. I’d stay where people could reach me on foot.'},
 'steamhall-kit':{name:'Kit Reed',profession:'runner',interest:'quarters',line:'I know the paths above Bellwade. I’d like a bed that’s still mine when I get back.'},
 'steamhall-rue':{name:'Rue Sedge',profession:'archivist',interest:'archives',line:'The water took our records. Give me dry shelves and I can piece the shipping rolls back together.'},
 'steamhall-vesper':{name:'Vesper Moss',profession:'cantor',interest:'shrine',line:'Every ship that failed to return had a name. I want a quiet room to read them aloud.'},
 'steamhall-bram':{name:'Bram Wick',profession:'stockman',interest:'barn',line:'Still got a good north wall. Roof it over and I can keep a timber cart dry.'}
};
export const PURPOSES=['Protection and refuge','Knowledge and discovery','Wealth and enterprise','Strength and military power','Faith and spiritual guidance','Personal independence'];
export const FACILITIES={
 workshop:{name:'Workshop',item:'ironScrap',cost:2,service:'Craft items at the bench. Orrin can salvage 1 Iron Scrap per report.',supply:'ironScrap'},
 garden:{name:'Physic Garden',item:'echorynSoftwood',cost:3,service:'Ida grows 1 Emberleaf per report.',supply:'emberleaf'},
 infirmary:{name:'Infirmary',item:'ironScrap',cost:4,service:'Ida or Mara prepares 1 Bloodmoss Fortifier per report.',supply:'bloodmossFortifier'},
 archives:{name:'Archives',item:'echorynSoftwood',cost:4,service:'Rue recovers Arcane Dust.',supply:'arcaneDust'},
 quarters:{name:'Expanded Quarters',item:'echorynSoftwood',cost:4,service:'Kit recovers Echoryn Softwood.',supply:'echorynSoftwood'},
 barn:{name:'Carriage Barn',item:'echorynSoftwood',cost:5,service:'Bram hauls timber. All reports arrive 30 seconds sooner.',supply:'echorynSoftwood'},
 shrine:{name:'Ceremony Room',item:'ironScrap',cost:4,service:'Vesper conducts private rites and recovers Arcane Dust.',supply:'arcaneDust'}
};
const stage=(id,title,scope=STEAMHALL)=>({id,title,text:title,objectives:[{type:'storyFlag',flag:scope+'.'+id,required:1,label:title}]});
const q=(id,title,description,stages)=>({id,title,description,summary:description,type:'side',actId:'act1',stages});
export const STEAMHALL_QUESTS={
 [SOUNDINGS]:q(SOUNDINGS,'The Last Soundings','Reopen the river line with Sylvester and Edda.',[
  stage('lead','Speak to Edda Shore at Lantern Bank'),stage('parcel','Open the parcel beside the inland marker'),
  stage('keel','Fit a shoal keel at the Steamhall drydock (3 Echoryn Softwood)'),
  stage('survey','Sail to Reed Cut and read the sounding post east of the chart'),
  stage('condenser','Fit a copper condenser at the drydock (4 Iron Scrap)'),
  stage('manifest','Recover the missing manifest east of Cinder Quay'),
  stage('delivered','Bring the manifest home to Sylvester')]),
 [RESTORATION]:q(RESTORATION,'A Light in Every Window','Give the road crew a permanent home.',[
  stage('quarters','Build Expanded Quarters in the Ledger'),stage('runner','Recruit Kit Reed and assign the quarters'),
  stage('barn','Restore the Carriage Barn in the Ledger'),stage('convoy','Report to Sylvester to open the timber run')]),
 [STEAMHALL]:q(STEAMHALL,'Steamhall','Follow the stone road north from Pilgrim Crossing to the iron gates and meet the custodian.',[
  stage('greeted','Enter Steamhall and meet Sylvester')]),
 [HARBOUR]:q(HARBOUR,'Bring the Harbour Back','Restore harbour service at Steamhall.',[
  stage('inspected','Inspect the dark beacon beside the ship'),stage('pressure','Vent the seized service line in the workshop'),stage('service','Open the lower service door'),stage('component','Recover the signal lens in the service room'),
  stage('repaired','Fit the signal lens at the beacon'),stage('voyage','Board the ship and sail to Lantern Bank')]),
 [STEWARDSHIP]:q(STEWARDSHIP,'A Place to Begin','Make a home at Steamhall and decide whom to bring into it.',[
  stage('salvage','Recover the hearth fittings outside the hall, west of its entrance'),stage('home','Restore the hearth and bunks'),
  stage('founder','Speak to Orrin Vale in the hall yard, or invite a willing Bellwade affiliate'),stage('founded','Confirm the founding with Sylvester')]),
 [FOLLOWING]:q(FOLLOWING,'A Name Worth Following','Give Your Order a purpose people can see in its daily work.',[
  stage('staffed','Assign a member to a working facility in the Order Ledger'),stage('doctrine','Ratify the Order’s first doctrine')])
};
