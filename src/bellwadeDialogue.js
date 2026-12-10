import {bellwadeState} from './bellwadeQuestData.js';

const choice=(id,text)=>({id,text,bellwadeAction:id,close:true});
const leave=(text='Leave.')=>({id:'leave',text,close:true});
const branch=(id,text,next)=>({id,text,next});
const node=(id,speaker,text,choices,extra={})=>({id,speaker,text,
 runtimeChoices:choices.map(option=>({...option,label:option.text,nextNodeId:option.next})),
 appendNpcQuestOptions:false,...extra});
export const eligibleBellwadeMercy=actor=>['oathkeeper','thornbinder'].includes(actor?.classId)&&
 actor.hp>0&&!actor.dead&&actor.active!==false&&actor.joined!==false&&!actor.networkDisconnected&&!actor.controllerDisconnected;
export const hasBellwadeProof=s=>!!(s.notes&&s.collector&&s.dispatch&&s.tavin);
export const workshopMismatch=s=>!!(s.ledger&&s.tally);
export const cleanWaterPlan=s=>!!(s.wardPlan||s.cleanCasks&&s.treatment);

export function bellwadeDialogue(npc,actor,world){
 const s=bellwadeState(actor),role=npc.bellwadeNpc;
 if(!role)return null;
 const c=[],name=npc.name,id='bellwade-conversation-'+role;
 let line;
 const extra={};
 if(role==='bram'){
  line=s.culled ? 'The grille is up. Nella Pike and the three who stood with her are dead. I’ll be the one to tell their families.' :
   s.bridgeOpen ? 'The deck is clear. Mind the cart ruts on the east road.' :
   'I let people through on foot. A cart could push those wagons into the river, so carts wait. My watch stays by the winch. If someone draws steel down there, the first person they cut will have neighbours on both banks.';
  if(!s.heard)c.push(choice('bramAccount','I’ll hear what the people by the wagons have to say.'));
  if(!s.bridgeOpen&&!world?.bellwadeCull&&world?.bellwadeBeat?.type!=='force'){
   c.push(branch('askForce','What if the watch cleared the deck?',id+'-force'));
   extra.bellwadeNodes=[node(id+'-force',name,'I can take the watch down to the wagons. Shields out, blades sheathed. It will get the carts across. I can’t promise Nella anything about her water.',[
    choice('forcePassage','Back the watch. Clear the crossing by force.'),leave('Keep the grille down.')
   ])];
  }
  if(s.dumping&&!s.sellaReported)c.unshift(choice('reportSella','Report what Sella has been sending down her drain.'));
 }else if(role==='watch'){
  line=s.bridgeOpen?'Bram says keep the road clear. If you need him, he’s by the winch.':
   'Captain Tolliver has us holding here. You can walk to the wagons. Orders on moving them come from Bram, and only from Bram.';
 }else if(role==='nella'){
  line=s.bridgeHow==='force'&&!s.dischargeStopped ? 'Bram can walk his watch across. My neighbours still can’t drink.' :
   s.verified ? 'We watched the outlet ourselves. The river will take time to mend, but the new discharge has stopped.' :
   s.sellaReported&&!s.dischargeStopped ? 'The stone in Sella’s drain will stop the wash. I’m putting a clean jar out at the bell tonight, same as I did last night.' :
   'I ferry the families downstream. The night my boy took sick, I’d just filled this jar. The water looked clear until the bell rang. If we lift that chain, what reason will anyone have to come and look?';
  if(!s.tally)c.push(choice('nellaAccount','Let me see what you wrote down.'));
  if(s.tavin==='spared'&&!s.bridgeOpen&&!s.verified&&!s.cleanCasks)
   c.push(choice('verifyAndCasks','Send for clean spring water and check the outfall at the bell.'));
  if(s.dischargeStopped&&!s.verified)c.unshift(choice('verify','Ask the ferriers to verify the mill outfall at the next bell.'));
  if(!s.cleanCasks)c.push(choice('casks','Arrange clean spring water for the downstream families.'));
  if(!s.bridgeOpen&&!world?.bellwadeCull&&!world?.bellwadeBeat){
   c.push(branch('proposeCull','Give the delegation an ultimatum. Demand they cut the chain.',id+'-ultimatum'));
   extra.bellwadeNodes=[node(id+'-ultimatum',name,'The chain stays. There are children drinking from that river tonight. If you mean to kill me and the three who stood with me, say it to our faces.',[
    choice('confirmCull','Kill Nella Pike and the three delegates. This choice is permanent.'),leave('Stand down. Leave the delegation unharmed.')
   ])];
  }
 }else if(role==='maera'){
  line=s.report ? (s.tavin==='spared'?'Tavin is here to hear what was in that dispatch. Afterward, he and I have rounds to make.':'The household tally is at the chapel now. Let people read the names before they decide what to remember.') :
   s.tavin==='killed' ? 'The beds are still empty. Tavin worked hard for that, before all of this. We’ll keep the ward open.' :
   s.tavin==='spared' ? 'He’ll answer to the families. For now I’ve put him to work at the wash basin. Nobody here is being turned away.' :
   'Ivo came in unable to lift a cup. Yesterday he reset our spring pump. My fever draught helped, and Tavin carried it to homes I couldn’t reach. We’ve kept the cots made in case someone needs one.';
  if(s.culled&&!s.report)line+=' The families downstream have lost the people who spoke for them. We still owe them care.';
  if(!s.wardPlan&&!s.cleanCasks&&!s.culled&&!s.tavin)line+=' If you’re heading to the mill, you can arrange spring-water casks with Nella first.';
  if(!s.wardPlan)c.push(choice('wardPlan','Make a conventional care plan with Maera.'));
  if(s.lysaDefeated&&!s.report)c.unshift(choice('reportLysa','Give Maera the sealed dispatch and tell her what happened.'));
 }else if(role==='sella'){
  line=s.restitution ? 'The casks and cloth on my account are for the river families. I’ve hired someone to cart the wash away.' :
   s.sellaReported ? 'Bram put a stone in my drain. I know what I was washing into it. I didn’t make your river rise at the bell.' :
   'I rinse cloth with alum and ash. Of course the stones are stained. It’s on the stone by morning, not just when the bell rings. If you want my books, they’re here on the counter.';
  if(!s.ledger)c.push(choice('ledger','Ask for the workshop operating ledger.'));
  if(s.dumping&&!s.restitution)c.push(choice('restitution','Ask Sella to supply clean casks and pay for the waste cart.'));
 }else if(role==='ivo'){
  line='Tavin brought my medicine every day. By harvest I could stand at the bench again. Here’s the mill as I built it. Anything fresh-cut down by the sluice went in after my time.';
  if(!s.sketch)c.push(choice('sketch','Take Ivo’s sketch of the original sluice.'));
 }else if(role==='lysa'||role==='collectorLysa'){
  line=role==='collectorLysa'?'Tavin was supposed to be able to stop. None of this went the way he imagined.':
   s.tavin==='killed'?'He knew all the names by heart. I wish that had been enough.':
   s.tavin==='spared'?'Ask Maera how he’s doing. I don’t think I’d be welcome at the ward today.':
   'I saw Sella’s people washing stained barrels at the bank. And Tavin kept taking the lower path after his rounds. If you need him, start at the mill.';
  if(!s.lysaLead&&role==='lysa')c.push(choice('lysaLead','Which way did Tavin go?'));
  if(!s.lysaDefeated&&hasBellwadeProof(s)){
   c.unshift(branch('presentProof','Lay out the notes, branch channel and dispatch.',id+'-proof'));
   extra.bellwadeNodes=[node(id+'-proof',name,role==='lysa'?
    'You read his notebook. Then you know I gave him a choice. Come to the collector if you want the rest of it. There are things I won’t say in the street.':
    'The first night, I told him he could stop whenever he wanted. The second night, I brought him the names of everyone he’d saved. After that, I didn’t have to ask.',[
     role==='lysa'?choice('moveLysa','Follow her to the collector.'):choice('fightLysa','Stand your ground. Stop the pickup.'),leave()
    ])];
  }else if(role==='lysa'&&(s.notes||s.collector||s.dispatch)&&!s.lysaDefeated)c.push(choice('deny','Ask what she knew about the mill.'));
 }else if(role==='tavin'){
  line='Their sickness goes downriver. Ours does not.';
  if(eligibleBellwadeMercy(actor)){
   const oath=actor.classId==='oathkeeper';
   c.push(branch('hearTavin',oath?'Tell me what you swore. In your own voice.':'Hold still. Those roots are growing into you.',id+'-own-voice'));
   extra.bellwadeNodes=[node(id+'-own-voice',name,(oath?
    'Under the water’s voice you hear an oath spoken by a frightened man. Tavin grips the board with his own hand. ':
    'The roots dig into the sluice wall under your touch. For a moment his breath comes clean. ')+
    '“I said I’d take the hurt off them. Lysa told me the river could carry it. I read the ferriers’ complaints and I kept going. If I stop, who looks after everyone?”',[
     ...(cleanWaterPlan(s)?[branch('offerCare','Tell him how the ward and clean-water rounds will continue.',id+'-withdraw')]:[]),
     leave(cleanWaterPlan(s)?'Give Tavin a moment.':'Leave without attacking. Speak to Maera about caring for Bellwade.')
    ])];
   if(cleanWaterPlan(s))extra.bellwadeNodes.push(node(id+'-withdraw',name,'“I gave my word. I can take it back.” He names the last household, then pulls his hand away. “I withdraw it. Let them go.”',[
    choice('confirmMercy','Let Tavin end the rite.'),leave()
   ]));
  }
  c.push(choice('fightTavin','Draw your weapon. Stop the rite.'),leave('Back out without attacking.'));
  return node(id,name,line,c,extra);
 }else if(role==='outfall'){
  line=s.dischargeStopped?'The race is running clear. Older stains remain in the stones below the wheel.':
   'The wheel turns above deeper water. The workshop drain joins the river well upstream of this outlet.';
  if(!s.dischargeStopped)c.push(choice('waitEvening','Wait for the evening bell.'));
  if(s.culled&&s.dischargeStopped&&!s.verified)c.push(choice('verify','Inspect the outfall at the next bell to verify that the discharge has stopped.'));
  if(actor.classId==='waverider'&&!s.currentRead&&!s.dischargeStopped)c.push(choice('readCurrent','Read the currents as a Waverider.'));
 }else if(role==='dyer'||role==='ferrier'){
  line=role==='dyer'?'Maera left broth on my sill for a week. Tavin came back with the draught every night until I could lift the kettle myself. I won’t tell Nella she imagined what she saw. I wish she’d come up and see the beds too.':
   'I used to take the flour boats downriver. Nella taught me where to stay clear of the shoals. When my sister took fever, Tavin got her breathing again. Now I’m the one drawing water from the spring for both households.';
 }else if(role==='baker'||role==='grower'){
  line=s.report&&s.tavin==='killed'?(role==='baker'?'Maera put up the names. None of them will bring Nella’s neighbours back.':
   'Mine’s on the board. I won’t forget whose rounds brought me bread, or whose choice put others in those beds.'):
   s.tavin==='spared'?(role==='baker'?'I’m glad he’s alive. I still don’t know what I’d say if I were one of Nella’s people.':
   'The ward’s still open and we still have this harvest. Tomorrow is another day.'):
   s.tavin==='killed'?'The mill’s quiet now. I keep thinking about how many steps Tavin took to get to my door.':
   role==='baker'?'Try the oat bread. We finally had enough flour to bake a second batch.':'We filled every basket. I haven’t been able to say that for two seasons.';
 }else if(role==='tavinWard'){
  line=s.report?'She had vessels waiting for her. I didn’t know. I did know people downriver were getting sick, and that part is mine. '+
   (s.culled?'I’ll ask Maera where the families still need help.':'Give me Nella’s route when she’ll have me on it.'):
   'I can still make Maera’s draughts. I can still carry them. I don’t expect that to make us even.';
 }
 return line?node(id,name,line,[...c,leave()],extra):null;
}
