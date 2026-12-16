// World coordinates are metres east and forward from each sector's trailhead.
// Only stable event IDs and selected replies go into the journal.
import { content } from './content.js';
const {notes, fields, ashes, dialogue, estate} = content.campaign;
const road = (id,name,theme,length) => ({id,name,theme,length});
const town = road('town','Orrakai','town',0);
const choice = (id,label,response) => ({id,label,response});
const record = [choice('record','Continue')];
const milestones = {
  act2MaelCommission:'act2AshesAfterDawn', act2Examiner:'act2ThreeWitnesses', concordantGate:'act2ConcordantGate',
  act2Zephyr:'act2LivingSaint', act2Seraphel:'act2HandBeneath', act2Cassian:'act2EmperorsBurden',
  act2Sluice:'act2BloomBeneath', rootCrownedBehemoth:'act2RootCrowned', act2MaelReports:'act2MissingReports'
};
const fork = (...pairs) => pairs.map(([id,label])=>choice(id,label));
const node = (id,...ids) => {
  const {speaker,text,options} = dialogue[id];
  return [speaker,text,ids.map(key=>{
    const o = options.find(o=>o.id===key);
    return choice(key,o.label,o.response);
  })];
};

function* itinerary(classId) {
  let area, title, stage;
  function act(n) {
    ({title,id:stage} = ashes.stages[n]);
  }
  function task(id,x,d,name,text,options=record,role='note') {
    const quest = content.campaign.act2[milestones[id]];
    return {area,title:quest?.title||title,stage:quest?.id||stage,id,x,d,name,text,options,role};
  }
  function talk(id,x,d,name,text,options,role='villager') {
    return task(id,x,d,name,text,options,role);
  }
  function source(id,x,d,...keys) {
    return talk(id,x,d,...node(id,...keys));
  }
  function field(id,x,d,name,role) {
    const {text,commit,topics} = fields[stage][id];
    return {...talk(stage+'.'+id,x,d,name,text,[choice('commit',...commit)],role),topics,actor:area===town?id:null};
  }
  function note(id,x,d) {return task(id,x,d,notes[id].name,notes[id].text);}
  function fight(id,x,d,name,role='fighter',hp=78,damage=15) {
    return {...task(id,x,d,name,'',[],role),foe:{id,name,hp,damage,attackRate:hp>=140?1.45:1.1}};
  }
  act(0);
  area = road('caravanWreck','Caravan Wreck','wreck',36);
  yield note('act1CargoManifest',-3,9);
  yield note('act1RelicCradle',4,17);
  act(1);
  yield field('act1ReliefScout',-2,28,'Scout Hessa','guard');
  act(2);
  area = road('ashenOrchard','Ashen Orchard','orchard',46);
  yield note('familyTable',-5,9);
  yield note('blackIrrigation',-6,21);
  yield note('rootPulse',5,31);
  yield note('act1OrchardPurificationRecord',2,39);
  act(3);
  area = road('orchardCellar','Farmhouse Cellar','pipes',46);
  yield source('orchardTamsin',1,6,'plan');
  for (const [i,side,x,d] of [[0,'West',-5,16],[1,'East',5,33]]) {
    for(let k=0;k<3;k++) yield fight('orchard-cellar-'+i+'-'+k,x+(1-k)*2,d+k*1.5,
      k===2?'Rootbound Pump Tender':'Silt-Soaked Dead',k===2?'beast':'fighter',k===2?92:48);
    yield task('orchardReturn'+i,x,d+4,side+' return','The wheel shudders. Black water drains from the return.',fork(['close','Close the '+side.toLowerCase()+' return']));
  }
  area = road('foundersCistern','Founders’ Cistern','roots',28);
  yield fight('orchardCustodian',0,17,'Alder Verran, the Grafted Custodian','beast',185,24);
  yield note('keeperHeart',3,22);
  area = town;
  act(4);
  yield field('lightwardenCaelen',0,0,'Cardinal Callworth','priest');
  act(5);
  yield field('maraVell',0,0,'Mara Vell');
  act(6);
  const route = yield {...task('echoryn',0,0,'East fork','Two routes reach the eastern bank. Bellwade guards the northern bridge. The southern road runs through the last fort in the fen.',
    fork(['bellwade','Take the east road to Bellwade'],['lastwatch','Follow South Fen Road to Fort Lastwatch'])),actor:'trailhead'};
  if (route==='bellwade') {
    area = road('bellwade','Bellwade','mill',50);
    const bridge = yield talk('bram',0,7,dialogue.bram.speaker,dialogue.bram.text,
      [choice('investigate','Investigate the discharge',dialogue.bram.options.find(o=>o.id==='bramAccount').response),
        choice('forcePassage','Back the watch and disperse the barricade. Leave the discharge unresolved.')],'guard');
    if (bridge==='investigate') {
      yield source('nella',-4,15,'nellaAccount');
      yield source('sella',4,23,'ledger');
      yield source('ivo',-3,32,'millKey');
      let spare=false;
      if (dialogue[classId+'Tavin']) {
        const care=yield talk('maera',4,33,dialogue.maera.speaker,dialogue.maera.text,
          [choice('pass','Proceed to the mill'),...node('maera','wardPlan')[2]]);
        if (care==='wardPlan' && (yield source(classId+'Tavin',2,39,'hearTavin','fightTavin'))==='hearTavin') {
          yield source(classId+'Voice',2,39,'offerCare');
          yield source('withdraw',2,39,'confirmMercy');
          spare=true;
        }
      }
      if (!spare) yield fight('tavin',2,39,'Tavin · Old Mill','fighter',148,19);
      const follow=yield task('verified',-2,44,'Mill outflow','The pulse has stopped. The watch lifts the bridge barricade.',
        [...record,choice('trace','Ask Ivo about the cuts in the west wall.')]);
      if (follow==='trace') {
        yield source('sketch',-3,32,'sketch');
        yield task('ritual-notes',4,40,'Waxed Notebook','Tavin’s ritual notes record one outlet and his own consent. “Lysa taught me the words.” There is no second channel in his drawing.');
        yield task('collector-hatch',-4,47,'Service Hatch','The old iron ring releases. A newer channel hums behind the hatch.');
        const mill=area;
        area=road('bellwadeCollector','Mill · Service Hatch','pipes',32);
        yield task('collector-coils',-3,8,'Branch Channel','The added branch siphons power upstream of the waste outlet. Two vessel mounts are empty. It was never part of the mill’s flow.');
        yield task('order-dispatch',3,14,'Dry Compartment','Last Dawn dispatch: “Lysa Venn, your pickups match the host’s log. Keep the diversion concealed from Reed. Final pickup at the collector.”');
        yield source('collectorLysa',0,20,'presentProof');
        yield source('lysaProof',0,20,'fightLysa');
        yield fight('lysaVenn',0,23,'Lysa Venn','priest',178,20);
        area=mill;
        yield source('reportLysa'+(spare?'spared':'killed'),4,33,'reportLysa');
      }
    }
    area = road('pilgrimCrossing','Pilgrim Crossing','bridge',32);
    yield task('pilgrimCrossing',0,16,'Pilgrim Crossing','The chapel road climbs northeast. A copper pipe leaves the crossing to the north.');
  } else {
    area = road('lastwatch','South Fen Road · Fort Lastwatch','fort',52);
    yield {...source('renn',0,8,'admit'),id:'rennVale',role:'guard'};
    yield task('aidCart',-4,16,'Aid cart','The cart is free of the mud. The wounded can reach the gate.');
    yield fight('lastwatchStairs',4,24,'Fallen sentry');
    yield fight('lastwatch-fallen-castellan',0,33,'Fallen Castellan','beast',156,20);
    const briefing=source('alda',-4,43,'brief');
    if (content.classes[classId].canPact) briefing.options.push(choice('listen','Hear the lich before striking.'));
    const listen=(yield {...briefing,id:'aldaRusk',role:'warden'})==='listen';
    area = road('lastwatchCrypts','Lastwatch Crypts','crypt',30);
    const pact=listen && (yield source('lich',0,18,'fightLich','terms'))==='terms'
      && (yield source('lichTerms',0,18,'decline','pact'))==='pact';
    if (!pact) yield fight('lastwatchSepulchralLich',0,19,'Sepulchral Lich','beast',180,22);
    area = road('southGate','Fort Lastwatch · South Gate','fort',23);
    if (pact) {
      yield {...source('betray',2,6,'betray'),role:'warden'};
      for (const [i,{id,name}] of content.campaign.crew.entries())
        yield fight('lastwatch-crew-'+id,i%2?3:-3,8+i*3,name,'fighter',id==='alda'?156:85,18);
    } else yield {...source('report',2,11,'report'),id:'aldaReport',role:'warden'};
    area = road('ironMire','Iron Mire Road','fen',44);
    yield fight('mireHound',2,11,'Blighted fen hound','hound');
    yield task('oldBlightedRoad',-4,23,'Old Blighted Road','Hunter Camp lies north of the mire.');
    yield talk('eastBank',2,36,'Hunter Camp','Keep to this bank for the Broken Chapel. The road west crosses to Bellwade.');
  }
  area = road('brokenChapel','Broken Chapel','ruin',62);
  yield field('chapelHermit',-3,8,'Chapel Hermit');
  yield field('sisterElyra',4,15,'Sister Elyra','priest');
  yield note('fallenCovenantDefenders',-5,23);
  yield note('lastDawnWeaponMarks',5,31);
  yield note('selectiveArchiveBurn',-3,39);
  for(const [i,required] of ['drain','align','light'].entries()) {
    yield {...task('act1Regulator.'+required,0,50,'Chapel regulator',
      ['Water floods the housing. The lens hangs crooked above an unlit wick.','The housing is dry. The lens still hangs crooked.','The dry wick sits directly below the lens.'][i],
      fork(['light','Light the wick'],['drain','Drain the housing'],['align','Align the lens'])),required};
  }
  act(7);
  area = road('watcherRidge','Hunter Camp · Watcher Ridge','camp',50);
  yield task('hunterCamp',-4,9,'Hunter Camp','Boot prints lead south over Watcher Ridge to Last Dawn Keep.');
  yield fight('ridgeScout',1,20,'Last Dawn outrider');
  yield note('act1RitualOrders',-3,31);
  yield field('repentantCultist',3,42,'Repentant Cultist');
  area = town;
  yield field('wardenMael',0,0,'Warden Mael','warden');
  act(8);
  area = road('lastDawnKeep','Last Dawn Keep · Barracks','fort',35);
  yield fight('barracksWatch',-3,12,'Last Dawn sentinel');
  yield fight('barracksWarden',4,25,'Barracks warden','fighter',114,17);
  area = road('prisonworks','Prisonworks','crypt',35);
  yield fight('prisonGuard',2,12,'Gaoler','beast',128,20);
  yield task('vaultSeal',-4,25,'Vault seal','The red seal fits the recess. A root stirs beneath the lock.');
  act(9);
  area = road('hearthmereVault','Hearthmere Vault','roots',38);
  yield fight('malakar',0,18,'Malakar','beast',249,28);
  yield source('act1Malakar',-3,23,'warning');
  yield task('malakarRelic',2,31,'Malakar’s relic','Carry the relic and the warning back to Orrakai.');
  act(10);
  area = town;
  yield field('wardenMael',0,0,'Warden Mael','warden');
  yield {...field('maraVell',0,0,'Mara Vell'),rewards:ashes.rewards};
  title = 'The Pilgrim Road';
  stage = 'act2MaelCommission';
  yield {...source('act2MaelCommission',0,0,'commission'),actor:'wardenMael'};
  area = road('crossing','Pilgrim Crossing','bridge',28);
  const visit = yield task('copperPipe',1,11,'Copper pipeline','The old pipe follows the river north to Steamhall. Eastwatch lies ahead.',
    fork(['steamhall','Follow the pipe to Steamhall'],['eastwatch','Continue to Eastwatch']));
  if (visit==='steamhall') {
    title = estate.steamhallHarbour.title;
    stage = 'steamhall';
    area = road('steamhall','Steamhall','harbour',58);
    yield talk('greeted',-4,7,'Sylvester','The signal has gone dark. Inspect the beacon by the ship, then vent the service line.');
    for(const [i,[x,d,text]] of [
      [5,16,'A cracked lens lies below the dark lantern. The workshop pressure gauge is pinned.'],
      [-5,25,'Steam escapes through the copper pipe. The service door releases.'],
      [-4,33,'The lower door swings inward. A spare lens rests on the service bench.'],
      [3,42,'The signal lens is intact. Take it back to the beacon.'],
      [5,16,'Light spills across the water. The ship is ready to sail.'],
      [5,49,'Cast off for Lantern Bank.']
    ].entries()) {
      const s = estate.steamhallHarbour.stages[i];
      yield task('steamhall.'+s.id,x,d,s.title,text);
    }
    area = road('lanternBank','Lantern Bank','fen',24);
    yield talk('eddaShore',-3,12,'Edda Shore','I could see your beacon all the way from the bank. The river line is open again.');
  }
  stage = 'eastwatch';
  title = 'The road to Saint Orvane';
  area = road('eastwatch','Eastwatch','fort',24);
  const pass = yield task('eastwatch',0,11,'Eastwatch','Both roads meet at the south gate of Saint Orvane.',
    fork(['blackPinePass','Go north through Black Pine Pass'],['blackfenLanding','Take the southern road to Blackfen Landing']));
  const pine = pass==='blackPinePass';
  area = road(pass,pine?'Black Pine Pass':'Blackfen Landing',pine?'pine':'fen',42);
  yield fight(pass+'.watch',-2,13,pine?'Black pine wolf':'Marsh hound','hound',96);
  yield fight(pass+'.crossing',4,30,pine?'Pass marauder':'Landing marauder','fighter',116);
  area = road('saintOrvane','Saint Orvane · South Gate','city',34);
  yield source('act2Examiner',-3,12,'witnesses');
  yield task('imperialHighway',3,26,'Imperial Highway','The highway runs southeast. Beyond the domains the Severed Causeway crosses Choir Ravine west of Zarynth.');
  yield* domains();
  yield* zarynth();

  function* domains() {
    const remaining = Object.values(content.campaign.domains);
    for (let i=0;i<3;i++) {
      title='Three witnesses';
      const id = yield task('domainRoad'+i,0,area.length-4,'Domain roads',
        'The Ward requires three relics. Choose a custodian to visit.',
        remaining.map(d=>choice(d.id,d.name)));
      const [domain] = remaining.splice(remaining.findIndex(d=>d.id===id),1);
      const [theme,ask,finish] = {
        lastStandBastion:['fort','reliefRoad','freightConvoy'],
        forgottenOssuary:['crypt','oldRite','keeperOfRites'],
        unfinishedHour:['glass','star','anchorReality']
      }[id];
      stage=domain.quest;
      title=domain.relic;
      area=road(id,domain.name,theme,63);
      const keeper='act2-'+id+'-keeper';
      const path=yield source(keeper,1,8,ask,'duel');
      if (path==='duel') {
        yield fight(keeper+'.duel',0,23,domain.guardian,'beast',255,26);
      } else {
        if (id==='forgottenOssuary') yield source('act2Nin',-4,12,'rite');
        if (id==='unfinishedHour') yield source('act2Astronomer',-4,12,'constellation');
        for (const [k,[key,label,message]] of content.campaign.trials[id].stages.entries()) {
          yield task(id+'.'+key,k===1?-5:5,18+k*8,label,message);
        }
        if (id==='lastStandBastion') yield {...source('act2Vara',-4,41,'pledge'),cost:8};
        if (id==='forgottenOssuary') yield task('unmarkedAlcove',-4,41,'Unmarked alcove','The forgotten names surface beneath the last inscription.');
        if (id==='unfinishedHour') yield task('stillStar',-4,41,'The still star','Your own road remains visible in the glass.');
        yield {...source(keeper,-1,48,finish),id:keeper+'.oath'};
      }
      yield {...task(id+'.relic',2,55,domain.relic,'The Ward will recognise this witness.',fork(['take','Take the relic'])),relic:id};
    }
  }

  function* zarynth() {
    stage = 'concordantGate';
    title = 'The Concordant Gate';
    area = road('choirRavine','Choir Ravine · Severed Causeway','ravine',38);
    yield task('severedCauseway',0,22,'Severed Causeway','Beyond the eastern cliffs stands Zarynth.');
    area = road('tradeWard','Zarynth · Trade Ward','city',32);
    yield task('concordantGate',0,24,'Concordant Gate','The three witnesses answer the Ward. The northern gate opens.',fork(['present','Present all three relics']));
    area = road('zarynth','Zarynth · Inner Ward','garden',48);
    yield source('act2Zephyr',-4,10,'miracle');
    yield source('act2Seraphel',4,23,'audience');
    yield source('act2Cassian',-3,38,'commission');
    title = 'Beneath Zarynth';
    stage = 'underworks';
    area = road('aqueduct','Aqueduct · Underworks','pipes',56);
    const plan = yield source('act2Sluice',2,7,'evacuate','seal','divert');
    if (plan==='divert') {
      yield task('westValve',-5,13,'West valve','The bypass fills.');
      yield task('eastValve',5,20,'East valve','The lower galleries drain. The last families cross.');
    }
    for (let i=0;i<3;i++) yield fight('rootHeart'+i,i===1?4:-4,27+i*10,'Root heart '+(i+1),'heart',95,13);
    area = road('rootChamber','Underworks · Root Chamber','roots',34);
    yield fight('rootCrownedBehemoth',0,19,'Root-Crowned Behemoth','beast',330,28);
    area = road('records','Zarynth · Records Office','city',32);
    title = 'Aftermath';
    stage = 'act2MaelReports';
    yield source('act2Aftermath',3,9,'intervention');
    yield source('act2MaelReports',-3,20,'reports');
    yield {...task('end',0,28,'Records Office','Your three witnesses and Mael’s reports are recorded. This is the end of the current 3D expedition.'),end:true};
  }
}

// Replaying the small, deterministic itinerary also validates skips, duplicates,
// removed decisions and impossible combinations before touching the save.
export function mission(s) {
  if (s.stage!=='complete') return null;
  s.journey ??= {area:town.id,events:[],relics:[]};
  const j=s.journey, script=itinerary(s.classId);
  const invalid=()=>{throw new Error('Unrecognised expedition checkpoint. Your save was left untouched.');};
  if (!Array.isArray(j.events) || !Array.isArray(j.relics)) invalid();
  let next=script.next().value;
  let previous=town;
  const relics=[];
  for (const [id,key] of j.events) {
    if (!next || next.end || next.id!==id || !allowed(next,key)) invalid();
    previous=next.area;
    if (next.relic) relics.push(next.relic);
    next=script.next(key).value;
  }
  if (JSON.stringify(j.relics)!==JSON.stringify(relics)) invalid();
  if (next.area.id===j.area) return next;
  if (previous.id!==j.area) invalid();
  return {id:'passage',area:previous,title:next.title,stage:next.stage,role:'gate',
    name:next.area.name,d:previous.length,x:0,destination:next.area.id,actor:previous===town?'trailhead':null};
}
function allowed(step,key) {
  if (step.foe) return key==='defeat';
  return step.options.some(o=>o.id===key) && (!step.required || key===step.required);
}
export function resolve(s,id,key) {
  const m=mission(s);
  if (!m || m.id!==id || m.end) return false;
  if (m.destination) {
    if (key!=='travel') return false;
    s.journey.area=m.destination;
    s.zone='road';
    return true;
  }
  if (!allowed(m,key)) return false;
  if (m.cost) {
    if (s.rewards.fieldRations<m.cost) return false;
    s.rewards.fieldRations-=m.cost;
  }
  const completed=[];
  if (m.relic) {
    s.journey.relics.push(m.relic);
    completed.push(content.campaign.domains[m.relic].quest);
    if (s.journey.relics.length===3) completed.push('act2ThreeSeraphs');
  }
  if (milestones[m.id] && !(m.id==='act2Sluice' && key==='divert')) completed.push(milestones[m.id]);
  if (m.id==='eastValve') completed.push('act2BloomBeneath');
  for (const questId of completed) {
    const quest=content.campaign.act2[questId];
    const flags=quest.stages.flatMap(stage=>stage.objectives.map(o=>o.flag));
    s.flags=[...new Set([...s.flags,...flags])];
    s.rewards.renown=(s.rewards.renown||0)+quest.rewards.xp.renown;
  }
  if (m.rewards) {
    const {items,xp,storyFlags}=m.rewards;
    for (const [id,n] of [...items,...Object.entries(xp)]) s.rewards[id]=(s.rewards[id]||0)+n;
    s.flags=[...new Set([...s.flags,...storyFlags])];
  }
  s.journey.events.push([id,key]);
  return true;
}

export function eat(s) {
  // Keep the pledge available until the player commits to a Bastion outcome.
  const reserve=s.rewards.pilgrimRoadPermit && !s.journey.events.some(([id])=>
    id==='act2Vara' || id==='lastStandBastion.relic') ? 8 : 0;
  if (!(s.rewards.fieldRations>reserve)) return false;
  s.rewards.fieldRations--;
  return true;
}

// A change of objective on the surface never changes the character's position.
// Journal IDs stay compatible with the earlier build's journey checkpoints.
export const outdoors=id=>id==='town'||id==='crossing'||Object.hasOwn(content.atlas.sites,id);
const entrances={bellwadeCollector:'bellwade',orchardCellar:'ashenOrchard',foundersCistern:'ashenOrchard',
  lastwatchCrypts:'lastwatch',prisonworks:'lastDawnKeep',hearthmereVault:'lastDawnKeep',
  forgottenOssuary:'ossuaryGate',aqueduct:'zarynth',rootChamber:'zarynth'};
export function worldMission(s) {
  let m=mission(s);
  if (!m) return null;
  if (m.destination && outdoors(m.area.id) && outdoors(m.destination)) {
    const zone=s.zone;
    resolve(s,m.id,'travel');
    s.zone=zone;
    m=mission(s);
  }
  if (m.destination && outdoors(m.area.id)) {
    const area=content.atlas.sites[entrances[m.destination]];
    return {...m,area,x:0,d:area.length,name:'Enter '+m.name,actor:null};
  }
  if (m.destination && outdoors(m.destination)) {
    const exit=entrances[m.area.id];
    return {...m,exit,name:'Exit to '+content.atlas.sites[exit].name};
  }
  if (m.area.id==='crossing') return {...m,area:content.atlas.sites.pilgrimCrossing};
  if (m.id==='act1RitualOrders'||m.id==='theRedSeal.repentantCultist')
    return {...m,area:content.atlas.sites.ridgePass,d:m.id==='act1RitualOrders'?12:23};
  if (m.id==='oldBlightedRoad') return {...m,area:content.atlas.sites.oldRoad,d:14};
  if (m.id==='eastBank') return {...m,area:content.atlas.sites.watcherRidge,d:6};
  return m;
}


