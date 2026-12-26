import {assaultCalls,healingBeats,healingSpeakers,ritualTimes,ritualLines,malakarIntro,malakarReplies,malakarHandoff,malakarLastWords} from '../src/encounterDialogue.js';
import {NPCS,DIALOGUES} from '../src/worldContent.js';
import {createWorld} from '../src/world.js';
import {createCapitalHubWorld} from '../src/hubSystem.js';
import {STORY_DIALOGUE_TRIGGERS} from '../src/dialogueData.js';
import {CAMPAIGN_DIALOGUES} from '../src/act1CampaignData.js';
import {ACT2_DIALOGUES} from '../src/act2DialogueData.js';
import {dialogueBodyText} from '../src/dialogueRuntime.js';
import {voiceLine,travellers} from '../src/voiceCast.js';
import {bellwadeDialogue} from '../src/bellwadeDialogue.js';
import {lastwatchDialogue} from '../src/lastwatchDialogue.js';
import {steamhallDialogue,steamhallSharedChoices} from '../src/steamhallSystem.js';
import {STEAMHALL_PROSPECTS,FACILITIES} from '../src/steamhallData.js';
import {veyreignConversation} from '../src/veyreignRules.js';
import {IRON_MIRE_DIALOGUES} from '../src/ironMireData.js';
import {CAMPAIGN_ID,ACT1_ROUTES} from '../src/act1CampaignData.js';
import {FIELD_CONVERSATIONS} from '../src/campaignFieldConversations.js';
import {getCampaignConversation} from '../src/campaignConversations.js';
import {guildDialoguePage} from '../src/adventurersGuildContracts.js';
import {createSaintOrvane} from '../src/saintOrvane.js';
import {ZARYNTH_CAPITAL,SERAPH_DOMAINS} from '../src/act2CampaignData.js';
import {buildAct2Instance} from '../src/act2World.js';
import {SERAPH_RESOLUTION_LINES} from '../src/seraphTrialData.js';
import {readFileSync} from 'node:fs';

const script=new Map(),uncast=new Set();
function record(name,text,id,window){
  if(!text||text.includes('{player'))return;
  // Panel captions retain the first speaker prefix and outer quotation
  // marks. Stripping them would merge actors and read stage directions.
  const take=voiceLine(id,name,text.includes('“')?text:dialogueBodyText(text,name));
  if(!take)return;
  if(take.parts.some(p=>!p.voice)){uncast.add(name||id);return;}
  const {parts,key}=take;
  if(script.has(key)&&JSON.stringify(script.get(key).parts)!==JSON.stringify(parts))throw Error('Duplicate audio key '+key);
  script.set(key,{name:name||id,key,parts,window});
}
function collect(n,npc={}){
  if(!n)return;
  const name=n.speakerName||n.speaker||npc.name,id=n.speakerId||npc.npcId;
  record(name,n.text,id);
  for(const o of n.runtimeChoices||n.choices||n.options||[]){
    record(o.responseSpeakerName||name,o.response,o.responseSpeakerId||id);
    if(o.act2Action?.startsWith('accord:'))record(name,SERAPH_RESOLUTION_LINES[o.act2Action.split(':')[2]]);
  }
  for(const branch of n.contextNodes||n.bellwadeNodes||[])collect(branch,npc);
}
for(const library of [STORY_DIALOGUE_TRIGGERS,DIALOGUES,CAMPAIGN_DIALOGUES,ACT2_DIALOGUES,IRON_MIRE_DIALOGUES]){
  for(const n of Object.values(library))collect(n);
}

const actors=[...createWorld().continentRuntime.allObjects,...createCapitalHubWorld().objects,...createSaintOrvane().objects];
for(const dungeonId of [ZARYNTH_CAPITAL,...Object.keys(SERAPH_DOMAINS)]){
  for(const floor of dungeonId===ZARYNTH_CAPITAL?[1,2]:[1]){
    actors.push(...buildAct2Instance({dungeonId,seed:1,tier:1,depth:1},{totalFloors:2},floor).objects);
  }
}
for(const npc of actors.filter(o=>o.kind==='npc')){
  record(npc.name,npc.talk,npc.npcId);
  record(npc.name,npc.openGateTalk,npc.npcId);
  if(npc.guildContractVendor)record(npc.name,guildDialoguePage({},npc.guildChapter).text);
}
for(const name of travellers){
  for(const line of ['I’ll keep pace.','I’m available when you need me.','What’s on your mind?'])record(name,line);
}
const source=file=>readFileSync(new URL('../src/'+file+'.js',import.meta.url),'utf8');
for(const [,name,line] of source('overworldEncounterSystem').matchAll(/talk: '([^:]+): "([^"]+)"/g))record(name,line);
const late=source('act2CampaignRuntime');
for(const [,who,line] of late.matchAll(/(cartwright|patient)\.talk='([^']+)'/g))
  record(who==='patient'?'Recovering Transport Patient':'Refugee Cartwright',line);
for(const block of late.matchAll(/(refuge\.talk=|return \{ok:true,text:\{)([^}]+)/g)){
  for(const [,line] of block[2].matchAll(/(?:evacuate|seal|divert):'([^']+)'/g))record(block[1].startsWith('refuge')?'Refuge Steward':'Engineer Tavia',line);
}
for(const n of Object.values(ACT2_DIALOGUES))for(const o of n.options||[]){
  if(o.act2Action?.startsWith('accord:')){
    const id=o.act2Action.split(':')[2];
    record(n.speaker,late.match(new RegExp('\\b'+id+":'([^']+)'"))?.[1]);
  }
}

const people={...NPCS,act1ReliefScout:{name:'Scout Hessa'},lightwardenCaelen:{name:'Cardinal Callworth'}};
for(const scenes of Object.values(FIELD_CONVERSATIONS))for(const [id,s] of Object.entries(scenes)){
  const name=people[id].name;
  for(const t of [s.text,s.again,s.reported,s.commit[1],ACT1_ROUTES[s.route]?.route,...s.topics.map(t=>t[2])])record(name,t,id);
}
const campaignCast=['wardenMael','maraVell','lightwardenCaelen','act1ReliefScout','repentantCultist','covenantHealingRite','act1MarkedVillager','orchardTamsin','orchardReliefEngineer','orrakaiRefugeeParent'];
for(const mercy of ['speakWithMara','speakWithCaelen','witnessHealingRite','returnOldWellEvidence','confrontEvidence','returnToMara',null]){
  for(const stage of mercy?[null]:['aLanternInTheMud','theWoundSpreads','theCovenantBlessing','theRedSeal','ashesOfOrrakai']){
    for(const done of [false,true])for(const npcId of campaignCast){
      const npc={npcId,name:({act1MarkedVillager:'Marked Villager',covenantHealingRite:'Sister Neria',orchardTamsin:'Sister Tamsin'})[npcId]||people[npcId]?.name||actors.find(o=>o.npcId===npcId)?.name};
      const p={quests:{active:{mercy_in_orrakai:{currentStageId:mercy},[CAMPAIGN_ID]:{currentStageId:stage}},completed:{[CAMPAIGN_ID]:done}},
        completedDungeons:{ashenOrchard:done},story:{flags:{orrakai_extra_supply_refugees:done,story:{malakarDefeated:done},
          mercy:{reportedToMael:done,riteStarted:true,riteFinished:done,markedHeard:done,evidenceReported:done,evidenceConfronted:done,homeConclusion:done}}}};
      for(const mode of ['capital','maraHouse'])collect(getCampaignConversation(npc,p,{mode}),npc);
    }
  }
}

const bridge=actors.filter(n=>n.bellwadeNpc&&n.bellwadeNpc!=='outfall').concat([
  {name:'The Drowned Bloom',bellwadeNpc:'tavin'},{name:'Lysa Venn',bellwadeNpc:'collectorLysa'}]);
for(const tavin of [null,'spared','killed'])for(const state of [{},{bridgeOpen:true},{culled:true},{ledger:true},{tally:true},{ledger:true,tally:true},{witnessed:true},{currentRead:true},
  {wardPlan:true},{cleanCasks:true,treatment:true},{dumping:true},{restitution:true},{sellaReported:true},{bridgeHow:'force'},
  {report:true},{report:true,culled:true},{verified:true},{dischargeStopped:true},{dischargeStopped:true,culled:true},
  {notes:true},{notes:true,collector:true,dispatch:true},{notes:true,collector:true,dispatch:true,lysaDefeated:true}]){
  for(const npc of bridge)collect(bellwadeDialogue(npc,{classId:'oathkeeper',hp:10,story:{flags:{bellwade:{tavin,...state}}}},{}),npc);
}
const fort=actors.filter(n=>n.lastwatchNpc&&n.lastwatchNpc!=='release').concat({name:'The Sepulchral Lich',lastwatchNpc:'lich'});
for(const lastwatch of [{},{admitted:true},{pact:true},{courtyardCleared:true},{lichDefeated:true},{ending:'guild',southOpen:true},{ending:'lich'}]){
  for(const npc of fort)collect(lastwatchDialogue(npc,{classId:'gravecaller',story:{flags:{lastwatch}}},{}),npc);
}
for(const npcId of ['lordVeyrShade','veyreignAlistair',...[1,2,3,4,5].map(i=>'veyreignChapter'+i)]){
  for(const defeated of [false,true]){
    const p={veyreignIdentity:'actor',veyreignCompleted:defeated};
    collect(veyreignConversation({npcId},p,{dungeonId:'castleVeyr',dungeonState:{veyreign:{firstVisit:true,defeated,eligible:['actor']}}}));
  }
}

const hall=[...actors.filter(n=>['dockhand','toll'].includes(n.steamhallNpc)),{name:'Sylvester',steamhallNpc:'sylvester'},
  ...Object.entries(STEAMHALL_PROSPECTS).map(([id,p])=>({id,npcId:id,name:p.name,kind:'npc',steamhallNpc:'prospect'}))];
const milestones='inspected pressure service component repaired voyage parcel keel survey condenser manifest delivered greeted home runner barn founder recognition staffed'.split(' ');
for(let i=-1;i<=milestones.length;i++){
  const steamhall=Object.fromEntries(milestones.slice(0,Math.max(i,0)).map(k=>[k,true]));
  const p={story:{flags:{steamhall:{...steamhall,nellaLead:i>1},bellwade:{bridgeOpen:i>=0}}},yourOrder:{steamhall:{facilities:{},members:{}}}};
  for(const npc of hall)collect(steamhallDialogue(npc,p,{}),npc);
  if(i>=0){
    const order=p.yourOrder.steamhall;
    order.purpose='relief';
    collect(steamhallDialogue(hall.find(n=>n.steamhallNpc==='sylvester'),p,{}));
    order.founded=true;
    for(const upgraded of [false,true]){
      if(upgraded)order.facilities=Object.fromEntries(Object.keys(FACILITIES).map(k=>[k,true]));
      collect(steamhallDialogue(hall.find(n=>n.steamhallNpc==='sylvester'),p,{}));
      for(const npc of [...hall,...actors.filter(n=>['bellwade-nella','wardenMael','lightwardenCaelen','maraVell','maraSmith','sisterElian','kaelenDusk','bram','orrakaiWaterDistribution','orrakaiWellStoresAttendant','covenantPhysician'].includes(n.npcId))]){
        collect({choices:steamhallSharedChoices(npc,p)},npc);
      }
    }
  }
}
// The watch shares one report node, but the speaker at each post is distinct.
for(const guard of actors.filter(n=>n.dialogueId==='orrakaiLowerGateGuardAid')){
  collect({...STORY_DIALOGUE_TRIGGERS.orrakaiLowerGateGuardAid,speaker:guard.name},guard);
}
for(const npc of actors.filter(n=>n.workshopService)){
  const key=npc.workshopService==='blacksmith'?'smith':'craft';
  record(npc.name,source('dialogueSystem').match(new RegExp(key+"-about'.*?response:'([^']+)'"))?.[1]);
}
for(const n of Object.values(ACT2_DIALOGUES)){
  if(n.options?.some(o=>o.act2Action?.startsWith('challenge:')))record(n.speaker,late.match(/text:'(Then meet my manifestation[^']+)'/)[1]);
}
record('Scout Hessa',source('act1CampaignRuntime').match(/talk:'(I followed the missing wagons[^']+)'/)[1]);
for(const [,name,line] of source('gameInteraction').matchAll(/spokenLog\(game,\{name:'[^']+'\},'([^:']+): "([^"]+)"/g))record(name,line);
for(const [name,line] of Object.values(assaultCalls))record(name,line);
healingBeats.forEach(([,line],i)=>{if(healingSpeakers[i])record(healingSpeakers[i],line);});
ritualLines.forEach((line,i)=>{
  if(line.includes('“'))record(line.split(':')[0],line,null,ritualTimes[i+1]-ritualTimes[i]);
});
for(const line of [malakarIntro,malakarLastWords,...Object.values(malakarReplies).map(malakarHandoff)])record('Malakar',line);
if(uncast.size)throw Error('Uncast: '+[...uncast].join(', '));
export const takes=[...script.values()].sort((a,b)=>a.key.localeCompare(b.key));
