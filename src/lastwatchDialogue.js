import {lastwatchPactEligible,lastwatchState} from './lastwatchQuestData.js';

const leave={id:'leave',text:'Leave.',close:true};
const action=(id,text,response)=>({id,text,lastwatchAction:id,...(response?{response,closeAfterResponse:true}:{close:true})});
const node=(id,speaker,text,choices,nodes)=>({id,speaker,text,runtimeChoices:choices.map(o=>({...o,label:o.text})),appendNpcQuestOptions:false,contextNodes:nodes});

export function lastwatchDialogue(npc,actor,world){
 const role=npc.lastwatchNpc;
 if(!role)return null;
 const s=lastwatchState(actor),id='lastwatch-dialogue-'+role,name=npc.name;
 const options=[];
 let line,nodes;
 if(role==='renn'){
  line=s.ending==='guild'?'South Fen Road is open. Mind the broken pavers past the lower arch.':
   s.admitted?'The north winch still works. Get everyone on this side before you ask me to raise it.':
    'We cleared that yard an hour ago. Then the dead got up behind us.';
  if(!s.southOpen&&!s.betrayalBegun)options.push(action('admit',s.admitted?'Raise the north grille again.':'Open the gate. I’m going in.',
   s.admitted?'Bring everyone through. I’ll keep the grille up until you’re clear.':'Get inside. I’ll drop it behind you.'));
 }else if(role==='release'){
  line='The inside lever will raise the north grille. The crew can regroup outside.';
  options.push(action('retreat','Raise the grille for the whole party.'));
 }else if(role==='alda'){
  if(s.pact&&!s.betrayalBegun){
   line='You came up without killing it. Renn said the stair had gone quiet. What did you promise down there?';
   options.push(action('betray','I promised it the fort. Draw your steel.','Then you’ll have to take it from every one of us.'));
  }else if(s.lichDefeated&&!s.southOpen){
   line='Nothing’s come up since you went down.';
   options.push(action('report','Nothing else will.','Good. Raise the south gate. Let’s give people their road back.'));
  }else if(s.courtyardCleared&&!s.briefed){
   line='That’s the second time we’ve cleared this yard. Same bodies. Same stairs. We’re done fighting it up here.';
   options.push(action('brief','Hold the yard. I’ll take the crypt.','I’ll keep a crew by the stair. If you need to come back up, we’ll be here.'));
  }else line=s.southOpen?'We’re laying the wounded in the shade. The road is yours.':
   'I’ll hold this yard. The stairs are yours to take.';
 }else if(role==='lich'){
  line=s.ending==='lich'?'The road is yours. The fort belongs to my garrison.':
   s.pact?'The bargain stands. Return through your stair. My garrison will wait.':
   'They call this place theirs because they cleared the yard. My soldiers were buried here before their Guild had a name.';
  if(!s.pact&&!s.lichDefeated){
   options.push(action('fightLich','End the rite.'));
   if(lastwatchPactEligible(actor)){
    options.push({id:'terms',text:'Keep the fort. I want the road.',nextNodeId:id+'-terms'});
    nodes=[node(id+'-terms',name,'Kill the Guild crew posted at Lastwatch. Leave none to claim the fort. Then my garrison will open the south gate for you.',[
     action('pact','Accept the lich’s pact and turn on the Guild. This choice is permanent.',
      'The Guild is above you. When the last of them falls, my watch will raise the gate.'),
     {id:'decline',text:'I decline the pact.',nextNodeId:id},leave
    ])];
   }
  }
 }else if(role==='mira'){
  line='The supplies can wait. Get the wounded back on their feet first.';
 }else if(role==='undead'){
  line='The south road is open. Lastwatch stands under the command of its buried garrison.';
 }else line='The wounded are being seen to. We’ll hold Lastwatch.';
 return node(id,name,line,[...options,leave],nodes);
}
