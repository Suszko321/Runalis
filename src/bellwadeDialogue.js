import {bellwadeState,bellwadeMillDeduction,hasBellwadeMillKey,hasBellwadeProof} from './bellwadeQuestData.js';

const choice=(id,text)=>({id,text,bellwadeAction:id,close:true});
const reply=(id,text,response)=>({id,text,bellwadeAction:id,response,closeAfterResponse:true});
const leave=(text='Leave.')=>({id:'leave',text,close:true});
const branch=(id,text,next)=>({id,text,next});
const node=(id,speaker,text,choices,extra={})=>({id,speaker,text,
 runtimeChoices:choices.map(option=>({...option,label:option.text,nextNodeId:option.next})),
 appendNpcQuestOptions:false,...extra});
export const eligibleBellwadeMercy=actor=>['oathkeeper','thornbinder'].includes(actor?.classId)&&
 actor.hp>0&&!actor.dead&&actor.active!==false&&actor.joined!==false&&!actor.networkDisconnected&&!actor.controllerDisconnected;
export const cleanWaterPlan=s=>!!(s.wardPlan||s.cleanCasks&&s.treatment);

export function bellwadeDialogue(npc,actor,world){
 const s=bellwadeState(actor),role=npc.bellwadeNpc;
 if(!role)return null;
 const c=[],name=npc.name,id='bellwade-conversation-'+role;
 let line;
 const extra={};
 const addNode=(...args)=>(extra.bellwadeNodes??=[]).push(node(...args));
 if(role==='bram'){
  line=s.culled ? 'The grille is up. Nella Pike and the three who stood with her are dead. I’ll be the one to tell their families.' :
   s.bridgeOpen ? 'The deck is clear. Mind the cart ruts on the east road.' :
   'I let people through on foot. A cart could push those wagons into the river, so carts wait. My watch stays by the winch. If someone draws steel down there, the first person they cut will have neighbours on both banks.';
  if(!s.heard)c.push(reply('bramAccount','I’ll hear what the people by the wagons have to say.',
   'Ask Nella for the dates she wrote down. If you need a look inside the mill, Ivo Bell keeps the key.'));
  if(!s.bridgeOpen&&!world?.bellwadeCull&&world?.bellwadeBeat?.type!=='force'){
   c.push(branch('askForce','What if the watch cleared the deck?',id+'-force'));
   addNode(id+'-force',name,'I can take the watch down to the wagons. Shields out, blades sheathed. It will get the carts across. I can’t promise Nella anything about her water.',[
    choice('forcePassage','Back the watch. Clear the crossing by force.'),leave('Keep the grille down.')
   ]);
  }
  if(!s.sellaReported){
   c.unshift(branch('accuseSella','Sella is sending her wash into the river.',id+'-accuse'));
   addNode(id+'-accuse',name,'Are you saying she dumps her wash, or that she caused the surge? I can stop a foul rinse. I need to know where it’s coming from.',[
    s.dumping?reply('reportSella','Show Bram what ties the wash to Sella.', 'I’ll have the drain capped. Then go below the mill at the evening bell. If the river still surges with her drain shut, we know where to look next.'):
     reply('askSellaEvidence','I don’t have proof yet.', 'Check the wash barrels behind her shop. Look for the same stain on the service drain. Come back with something I can point to.'),
    leave()
   ]);
  }
 }else if(role==='watch'){
  line=s.bridgeOpen?'Bram says keep the road clear. If you need him, he’s by the winch.':
   'Captain Tolliver has us holding here. You can walk to the wagons. Orders on moving them come from Bram, and only from Bram.';
 }else if(role==='nella'){
  line=s.bridgeHow==='force'&&!s.dischargeStopped ? 'Bram can walk his watch across. My neighbours still can’t drink.' :
   s.verified ? 'We watched the outlet ourselves. The river will take time to mend, but the new discharge has stopped.' :
   s.sellaReported&&!s.dischargeStopped ? 'The stone in Sella’s drain will stop the wash. I’m putting a clean jar out at the bell tonight, same as I did last night.' :
   'I ferry the families downstream. The night my boy took sick, I’d just filled this jar. The water looked clear until the bell rang. If we lift that chain, what reason will anyone have to come and look?';
  if(!s.tally)c.push(reply('nellaAccount','Let me see what you wrote down.',
   'Here. The tenth and the twelfth, both at the evening bell. My boy took sick on the twelfth.'+
   (s.ledger?' You said Sella’s shop was shut that whole day. Her wash can’t explain that surge. Show Ivo both records.':' See what Sella’s ledger says about the twelfth.')));
  if(s.tavin==='spared'&&!s.bridgeOpen&&!s.verified&&!s.cleanCasks)
   c.push(reply('verifyAndCasks','Send for clean spring water and check the outfall at the bell.',
    'I’ll send a cart up to the spring. The ferriers and I will check the outfall at the bell. If it runs clear, we’ll move the wagons.'));
  if(s.dischargeStopped&&!s.verified)c.unshift(reply('verify','Ask the ferriers to verify the mill outfall at the next bell.',
   'We’ll take a clean jar to the outlet and watch through the evening bell.'));
  if(!s.cleanCasks)c.push(reply('casks','Arrange clean spring water for the downstream families.',
   'I’ll send a cart for casks from the uphill spring. That gives our families clean water while the river settles.'));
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
  if(!s.wardPlan)c.push(reply('wardPlan','Make a conventional care plan with Maera.',
   'I’ll keep the ward open and put the rounds on a rota. Tell Tavin who’s taking each round so he knows there’s someone coming behind him.'));
  if(s.lysaDefeated&&!s.report)c.unshift(reply('reportLysa','Give Maera the sealed dispatch and tell her what happened.',
   s.tavin==='spared'?'I’ll read the dispatch with Tavin. The families deserve to hear what both of them did, and who will be there to help tomorrow.':
   'I’ll put the tally and the dispatch in the chapel. People should be able to read whose sickness went downriver and who took something from it.'));
 }else if(role==='sella'){
  line=s.restitution ? 'The casks and cloth on my account are for the river families. I’ve hired someone to cart the wash away.' :
   s.sellaReported ? 'Bram put a stone in my drain. I know what I was washing into it. I didn’t make your river rise at the bell.' :
   'I rinse cloth with alum and ash. Of course the stones are stained. It’s on the stone by morning, not just when the bell rings. If you want my books, they’re here on the counter.';
  if(!s.ledger)c.push(reply('ledger','Ask for the workshop operating ledger.',
   'Yes, I poured the wash into the ditch. Here’s the page for the twelfth. Shut all day for repairs. No rinse.'+
   (s.tally?' If Nella marked a surge that night, take both records to Ivo. He knows how the millrace runs.':' Ask Nella whether she marked that day.')));
  if(s.dumping&&!s.restitution)c.push(reply('restitution','Ask Sella to supply clean casks and pay for the waste cart.',
   'I’ll pay for a waste cart, clean casks and linens. Tell the families they’re on my account.'));
 }else if(role==='ivo'){
  const deduction=bellwadeMillDeduction(s);
  line=hasBellwadeMillKey(s)?'The mill door is by the waterwheel. Look for new cuts in the sluice braces. There was one outlet when I built it.':
   'Tavin brought my medicine every day. By harvest I could stand at the bench again. I keep the mill key. Before I open that door, tell me what you found.';
  if(!hasBellwadeMillKey(s)){
   const evidence={pulse:'Tell Ivo you saw the surge come out of the millrace.',current:'Describe the mill pulse you read in the current.',records:'Show Ivo that Nella’s tally and Sella’s closed day match.'}[deduction];
   const acknowledgement={pulse:'You saw it come out of the race. That puts the surge upstream of the junction.',current:'You felt it under the wash from the shop. Then the surge came down the race.',records:'A surge on a day with no rinse. Those dates rule out the shop as its source.'}[deduction];
   c.push(deduction?reply('millKey',evidence,acknowledgement+' I built one outlet. Someone’s cut through the old sluice braces since then. Take my key and use the door by the waterwheel.'):
    reply('askMillKey','Ask what would convince him to open the mill.',
     'Compare Nella’s dates with Sella’s ledger. Or stand at the mill outfall at the evening bell and tell me which channel the surge came from. Either will do.'));
  }
  if(!s.sketch)c.push(reply('sketch','Take Ivo’s sketch of the original sluice.',
   'One sluice and one outlet. The braces on the west wall are mine. If you see cuts there that aren’t on the sketch, follow them.'));
 }else if(role==='lysa'||role==='collectorLysa'){
  line=role==='collectorLysa'?'Tavin was supposed to be able to stop. None of this went the way he imagined.':
   s.tavin==='killed'?'He knew all the names by heart. I wish that had been enough.':
   s.tavin==='spared'?'Ask Maera how he’s doing. I don’t think I’d be welcome at the ward today.':
   'I saw Sella’s people washing stained barrels at the bank. And Tavin kept taking the lower path after his rounds. If you need him, start at the mill.';
  if(!s.lysaLead&&role==='lysa'&&!s.tavin)c.push(reply('lysaLead','Which way did Tavin go?',
   'Down the river lane after his rounds. The door is by the waterwheel. Ivo keeps the key, and you’ll have to give him a reason to use it. Start with the evening bell.'));
  if(!s.lysaDefeated&&hasBellwadeProof(s)){
   c.unshift(branch('presentProof','Lay out the notes, branch channel and dispatch.',id+'-proof'));
   extra.bellwadeNodes=[node(id+'-proof',name,role==='lysa'?
    'You read his notebook. Then you know I gave him a choice. Come to the collector if you want the rest of it. There are things I won’t say in the street.':
    'The first night, I told him he could stop whenever he wanted. The second night, I brought him the names of everyone he’d saved. After that, I didn’t have to ask.',[
     role==='lysa'?reply('moveLysa','Follow her to the collector.','Through the service hatch and down the second channel. I’ll be waiting where the vessels are kept.'):choice('fightLysa','Stand your ground. Stop the pickup.'),leave()
    ])];
  }else if(role==='lysa'&&(s.notes||s.collector||s.dispatch)&&!s.lysaDefeated)c.push(reply('deny','Ask what she knew about the mill.',
   'I taught Tavin the rite. If you found something else down there, bring me the records and we’ll talk about it.'));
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
  if(!s.dischargeStopped)c.push(reply('waitEvening','Wait for the evening bell.','From this bank you can see the mouth of the race and the shop drain upstream.'));
  if(s.culled&&s.dischargeStopped&&!s.verified)c.push(reply('verify','Inspect the outfall at the next bell to verify that the discharge has stopped.',
   'You set a clear jar below the wheel and wait for the bell.'));
  if(actor.classId==='waverider'&&!s.currentRead&&!s.dischargeStopped)c.push(reply('readCurrent','Read the currents as a Waverider.',
   'The shop wash runs shallow. A deeper pulse comes down the millrace, with a third tug upstream of the outlet. Take that reading to Ivo.'));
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
