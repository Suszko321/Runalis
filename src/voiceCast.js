// Kokoro v1.0. Each role has a lead, a supporting timbre, lead share,
// speaking speed and (for spirits) a short second reflection.
const cast = new Map();
function role(names,lead,shade,mix,speed,echo=0) {
  const voice={lead,shade,mix,speed,echo};
  for(const name of names.split('|'))cast.set(name,voice);
}

// Orrakai and the Covenant
role('Mara Vell|mara|maraVell','bf_emma','bf_isabella',.62,.96);
role('Warden Mael|wardenMael','bm_george','bm_daniel',.74,.97);
role('Cardinal Callworth|lightwardenCaelen','bm_daniel','bm_fable',.77,.92);
role('Sister Neria|covenantHealingRite','af_sarah','bf_emma',.73,1.01);
role('Marked Villager','am_echo','am_liam',.62,.91);
role('Aren the Smith','am_onyx','am_michael',.65,.96);
role('Oren Fenwick','bm_lewis','bm_george',.68,.99);
role('Bram|bram','am_fenrir','am_michael',.64,1.03);
role('Sister Elian|elian','bf_lily','bf_emma',.72,.96);
role('Kaelen Dusk|dusk','am_onyx','bm_george',.57,.88);
role('Tideglass Mentor','af_river','af_aoede',.44,.94);
role('Sick Villager','af_nicole','af_heart',.59,.87);
role('Well Stores Attendant','am_michael','am_puck',.81,1.07);
role('Covenant Water Steward','bf_alice','bf_emma',.76,1.04);
role('Orrakai Town Guard|South Road Guard','bm_lewis','am_onyx',.52,1.03);
role('South Gate Guard','am_echo','am_fenrir',.76,1.02);
role('North Gate Guard','am_onyx','am_eric',.52,1.01);
role('Market Watch Guard','am_liam','am_eric',.64,1.04);
role('Infirmary Watch Guard','af_kore','af_sarah',.66,1.01);
role('Hall Watch Guard','bm_daniel','am_onyx',.64,1);
role('Displaced Farmer','af_sarah','af_river',.54,.92);
role('Covenant Attendant','bf_emma','af_sarah',.55,1.06);
role('Relief Worker','am_liam','am_puck',.67,1.07);
role('Frontier Quartermaster','bm_daniel','am_michael',.58,1.05);
role('Bank Clerk','af_aoede','af_kore',.78,1.04);
role('Covenant Physician','bm_fable','bm_george',.67,.96);
role('Relief Sister Anet','af_nova','bf_emma',.54,1.01);
role('Covenant Peacekeeper','am_michael','am_onyx',.7,.98);
role('Masked Child','af_sky','af_bella',.84,1.11);
role('Grave Tender Osric','am_santa','bm_george',.64,.92);
role('Covenant Teacher','bm_daniel','bm_lewis',.71,.98);
role('Covenant Field Historian','bm_george','bm_fable',.57,.91);
role('Covenant Envoy','bf_lily','af_kore',.51,.99);
role('Nessa Reed, Tailor','af_bella','bf_isabella',.62,1.05);
role('Ilyra, Pact Scribe','bf_isabella','af_sarah',.7,.94);
role('Corin Reed, Craftsman','am_eric','am_fenrir',.56,.98);
role('Guild Factor','am_michael','am_eric',.69,1.04);
role('Merren Holt|Merren Holt, Gravekeeper','bm_george','am_santa',.69,.87);

// Roads, relief camps and the dead
role('Scout Hessa|act1ReliefScout','af_kore','af_heart',.7,1.06);
role('Hunter Scout','am_liam','am_echo',.75,1.05);
role('Road Scout','af_alloy','af_nova',.61,1.09);
role('Chapel Hermit','am_santa','bm_fable',.67,.89);
role('Mine Drifter','am_fenrir','am_santa',.63,.93);
role('Surveyor Mara Venn','af_alloy','af_sarah',.58,1.03);
role('Sister Elyra','bf_isabella','bf_lily',.69,.95);
role('Castellan Edrik’s Echo','bm_george','am_onyx',.81,.89,.16);
role('Alistair Veyreign|Alistair Veyreign, Vampire Lord','bm_daniel','bm_george',.67,.86,.08);
role('Thornbound Seer','af_nicole','bf_lily',.48,.89,.1);
role('Last Dawn Defector','am_echo','am_eric',.63,1.09);
role('Last Dawn Seal-Keeper','bm_george','am_fenrir',.54,.94);
role('Roadless Captain','am_onyx','am_fenrir',.58,1.03);
role('Old Tarin','am_santa','am_michael',.72,.9);
role('Lumen Sable','af_aoede','af_sky',.71,.95);
role('Sable Cartographer','bm_fable','bm_lewis',.53,1.04);
role('Mire Widow','bf_emma','af_nicole',.76,.87);
role('Fenrick Salt','am_eric','am_santa',.47,.96);
role('Blighted Pilgrim','am_echo','am_santa',.5,.87,.06);
role('Watcher Ivo','bm_lewis','bm_fable',.68,1.02);
role('Road Cook Mira','af_heart','af_sarah',.67,1);
role('Ashpack Courier','am_puck','am_liam',.57,1.13);
role('Nervous Pilgrim','af_nova','af_sky',.69,1.1);
role('Wandering Herbalist','bf_emma','af_heart',.65,.95);
role('Lost Cart Guard','am_fenrir','am_puck',.58,1.09);
role('Bridge Lamp Keeper','bm_george','bm_lewis',.68,.95);
role('Mire Packhand','am_eric','am_onyx',.61,.97);
role('Hunter Reach Runner','af_sky','af_alloy',.53,1.12);
role('Red Road Defector','af_kore','af_nicole',.68,1.05);
role('Covenant Road Physician','af_sarah','af_kore',.69,1.03);
role('Covenant Relief Scout','am_liam','am_michael',.74,1.08);
role('Wounded Covenant Courier','am_echo','am_onyx',.68,.89);
role('Physician Ilyen Vale','bf_alice','af_sarah',.64,1.04);
role('Covenant Healer','af_heart','af_kore',.7,.99);
role('Covenant Warding Priest','bm_fable','bm_daniel',.71,.9);
role('Relief Engineer','am_michael','am_echo',.68,1.02);
role('Sister Tamsin','af_heart','af_nicole',.73,.9);
role('Orrakai Volunteer','af_bella','af_nova',.63,1.12);
role('Covenant Relief Warden','am_onyx','am_michael',.77,1);
role('Orchard Parent','af_sarah','bf_isabella',.62,.91);
role('Covenant Body Warden','bm_george','bm_daniel',.61,.91);
role('Covenant Survivor-Archivist','bf_lily','af_aoede',.7,1.03);
role('Covenant Grave Healer','af_nicole','af_sarah',.45,.95);
role('Purification Lantern Engineer','am_eric','am_michael',.6,1.04);
role('Tomas Venn','am_liam','am_fenrir',.68,.95);
role('Ash-Captain Rusk','am_onyx','am_adam',.75,.94);
role('Chapel Witness|Chapel Caretaker','bm_lewis','am_santa',.66,.92);
role('Independent Archivist','bf_alice','bf_isabella',.7,.98);
role('Order Lookout','am_michael','am_liam',.62,1.06);
role('Road Evacuation Warden','af_kore','af_alloy',.59,1.03);
role('Checkpoint Priest','bm_daniel','am_santa',.66,.96);
role('Last Lantern Echo','af_nicole','bf_isabella',.64,.88,.2);
role('Edda, the Last Rootkeeper','bf_emma','af_nicole',.66,.86,.13);
role('Malakar|malakar','am_onyx','bm_george',.68,.84,.18);
role('Lost Miner','am_echo','am_michael',.74,1.04);
role('Road Pilgrim','bf_isabella','af_nicole',.64,.98);
role('Scarred Hunter','am_fenrir','am_onyx',.67,.96);

// Bellwade, Lastwatch and Steamhall
role('Maera Fen','bf_emma','bf_lily',.72,.95);
role('Lysa Venn','af_aoede','af_nicole',.66,.96);
role('Sella Marr','af_kore','bf_alice',.55,1.06);
role('Ivo Bell','bm_lewis','bm_daniel',.74,.98);
role('Bram Tolliver','am_michael','am_santa',.76,.94);
role('Bellwade Baker','am_eric','am_puck',.55,1.01);
role('Bellwade Grower','af_sarah','af_heart',.65,1.01);
role('Tess Rill','af_nova','af_alloy',.59,1.03);
role('Oren Beck','bm_george','am_michael',.66,.98);
role('Nella Pike','bf_lily','bf_alice',.62,1.02);
role('Tavin Reed','am_liam','am_echo',.65,.92);
role('The Drowned Bloom','am_liam','am_echo',.65,.86,.19);
role('Downstream Resident','am_fenrir','am_eric',.58,.99);
role('Bellwade Watch','bm_daniel','bm_lewis',.6,1.07);
role('Renn Vale','am_fenrir','am_echo',.63,1.07);
role('Captain Alda Rusk','af_kore','bf_lily',.69,.98);
role('Mira Dorn','af_alloy','af_heart',.62,1.09);
role('Brann Holt','am_michael','am_onyx',.6,.94);
role('Iven Marr','bm_lewis','am_eric',.56,1.03);
role('Skeleton Sentry|Undead Gatekeeper|Buried Garrison Patrol','am_onyx','am_echo',.66,.87,.21);
role('The Sepulchral Lich','bm_george','am_santa',.57,.83,.24);
role('Edda Shore','af_sarah','af_bella',.71,1.04);
role('Sylvester','bm_fable','bm_lewis',.78,1.08);
role('Orrin Vale','am_fenrir','am_santa',.57,.98);
role('Ida Fen','bf_emma','af_aoede',.62,.99);
role('Kit Reed','am_puck','am_echo',.71,1.12);
role('Rue Sedge','bf_alice','bf_lily',.64,.96);
role('Vesper Moss','af_nicole','af_aoede',.45,.91);
role('Bram Wick','am_santa','am_eric',.58,.95);

// Trade routes, Saint Orvane and the capital
role('Trade Ward Steward','bm_fable','am_michael',.67,1.03);
role('Caravan Porter','am_eric','am_echo',.64,1.07);
role('Wayfarer Innkeeper','af_heart','bf_emma',.61,.97);
role('Trade Ward Watch','bm_daniel','am_fenrir',.62,1.02);
role('Fenna, Miller','af_bella','af_heart',.66,1.03);
role('Oll, Bread Runner','am_puck','am_liam',.73,1.14);
role('Roux, Rope Splicer','am_onyx','am_eric',.6,.95);
role('Edra, Fog Listener','bf_isabella','af_nicole',.61,.89);
role('Tama, Ferrymaster','af_kore','af_aoede',.62,.99);
role('Wick Boy Lem','am_puck','af_sky',.76,1.13);
role('Mave, Depth Reader','bf_lily','af_river',.68,.92);
role('Corin, Slate Cutter','am_michael','am_santa',.67,1);
role('Aud, Weigh Clerk','bf_alice','af_alloy',.54,1.06);
role('Wen, Barge Caller','am_eric','am_fenrir',.65,1.07);
role('Iven, Vat Tender','bm_lewis','am_echo',.62,1.05);
role('Rilla, Flax Dresser','af_nova','af_sarah',.61,.95);
role('Hessa, Dispatch Rider','af_alloy','af_kore',.68,1.08);
role('Sen, Wire Mender','am_liam','am_michael',.64,.97);
role('Nell, Wick Maker','af_heart','af_sky',.72,1.02);
role('Orra, Sounder','bf_emma','af_river',.61,.92);
role('Sergeant Rell · Eastwatch Gate','bm_george','am_michael',.69,.99);
role('Eastwatch Sentry','am_fenrir','am_puck',.68,1.06);
role('Procession Marshal','bm_daniel','am_onyx',.58,.98);
role('Canal Engineer','am_eric','am_adam',.69,1.01);
role('Keeper of Names','bf_isabella','bf_lily',.57,.9);
role('Vestment Weaver','af_heart','af_alloy',.61,.98);
role('Basilica Chorister','af_aoede','af_nova',.58,.94);
role('Barge Pilot','am_onyx','am_santa',.69,.95);
role('Bell Ringer','am_fenrir','bm_lewis',.57,1.02);
role('Pilgrim Host','bf_emma','af_sarah',.64,.93);
role('Silk Dyer','af_sarah','af_aoede',.67,1.09);
role('Guild Porter','am_liam','am_fenrir',.59,1.05);
role('Canal Boatwright','af_kore','bf_alice',.6,1.02);
role('Basilica Mason','bm_george','am_echo',.64,.99);
role('Guild Factor · Saint Orvane','bf_lily','af_kore',.65,1.07);
role('Examiner Sera','bf_alice','bf_lily',.73,.98);
role('Kaedros, the Last Banner','am_onyx','bm_daniel',.67,.89,.13);
role('Captain Iria','af_kore','af_sarah',.77,1.06);
role('Marshal Denn','am_fenrir','bm_george',.61,.94);
role('Morisyl, Keeper of the Last Names','bf_lily','af_nicole',.66,.86,.18);
role('Elyndra, the Unwritten','af_aoede','bf_isabella',.61,.9,.17);
role('Quartermaster Vara','af_alloy','bf_alice',.7,1.05);
role('Nin, Last Ossuary Scribe','am_liam','bm_fable',.58,.94);
role('An Astronomer Who Never Was','bm_fable','am_echo',.65,.92,.1);
role('Zephyr Light|zephyrLight','bm_lewis','bm_daniel',.65,.91);
role('Seraphel|seraphel','bf_isabella','af_aoede',.55,.89,.15);
role('Emperor Cassian','bm_george','bm_daniel',.54,.88);
role('Engineer Tavia','af_nova','af_kore',.57,1.09);
role('Refugee Cartwright','am_michael','am_echo',.59,.97);
role('Concordant Watch','bm_lewis','am_onyx',.59,1);
role('Transport Patient|Recovering Transport Patient','am_echo','am_eric',.62,.91);
role('Patient’s Sister','af_heart','af_nicole',.62,.95);
role('Refuge Steward','af_sarah','af_kore',.68,1.07);
role('Thousand Banners Porter','am_eric','am_santa',.64,1);
role('Market Weaver','bf_emma','af_nova',.69,1.07);
role('Grain Porter','am_puck','am_michael',.55,1.1);
role('Ration Clerk','bf_alice','af_sarah',.66,1.08);
role('Ward Healer','af_aoede','af_heart',.66,1.04);
role('Imperial Gardener','am_santa','bm_lewis',.57,.95);
role('Council Clerk','bm_daniel','am_liam',.59,1.07);
role('Captain Renn','am_fenrir','am_michael',.72,1.06);
role('Sister Neve','af_heart','bf_lily',.64,1.06);

role('Old Guard Verran','am_fenrir','bm_daniel',.62,1.11);
role('Elderly Patient','am_santa','am_echo',.72,.9);
role('First Cantor','bm_daniel','bm_george',.72,1.13);
role('Seal-Keeper','bm_george','am_fenrir',.54,1.08);
role('Ash Marshal','am_onyx','am_eric',.63,1.18);
role('Last Cantor','bf_lily','af_aoede',.66,1.09);
role('Damas, Bellfounder','bm_george','am_fenrir',.65,.95);
role('Fenn, Canal Craftsman','bm_lewis','am_michael',.67,1.02);

// Procedural adventurers retain their register for both greetings and free chat.
export const travellers=['Bram','Oren Beck','Tavin Reed','Renn Vale','Sister Elian','Tess Rill','Ida Fen','Scout Hessa'];
export function travellerVoice(npc){
  const slot=parseInt(voiceKey(npc.id||npc.name).slice(0,6),16)%4;
  return travellers[slot+(npc.bodyType==='female'?4:0)];
}

export function voiceKey(value){
  let a=2166136261,b=5381;
  for(let i=0;i<value.length;i++){
    const n=value.charCodeAt(i);
    a=Math.imul(a^n,16777619);
    b=Math.imul(b,33)^n;
  }
  return [a,b].map(n=>(n>>>0).toString(16).padStart(8,'0')).join('');
}

const mael='Warden Mael',cardinal='Cardinal Callworth';
// Individual captions occasionally contain more than one actor.
function sceneVoices(text){
  if(text.startsWith('Ash Marshal:'))return ['Ash Marshal','First Cantor'];
  if(text.startsWith('Mael lays out the recorded'))return [mael,cardinal,mael,cardinal];
  if(text.startsWith('“It wasn’t wise'))return [mael,cardinal,cardinal];
  if(text.startsWith('“And send your patrol'))return [mael,cardinal];
  if(text.startsWith('“Both.” Mara'))return ['Mara Vell'];
  if(text.startsWith('“You saw a sick man'))return [mael,mael];
  if(text.startsWith('“Already done. I don’t know'))return [mael];
  if(text.includes('Tavin grips the board')||text.includes('I gave my word. I can take it back.'))return ['Tavin Reed','Tavin Reed'];
  return [];
}

// Use the same spoken transcript when rendering and during play. Skip UI,
// inspection text, unspoken stage directions, and the player's own answers.
export function voiceLine(id,name,body,traveller){
  if(!body||['player','narration','system'].includes(id)||/has nothing else to say\.$/.test(body))return;
  if(/^(SteamHull ·|The surface light reaches the water|The skull is silent|Neria (?:makes|checks)|The lanterns brighten|His hands stop|Mael records|Malakar’s warning remains|A player on the host device)/.test(body))return;
  if(/(?:Route Chart|Grille Release|Order Ledger|Port Office Chart|Fitting-Out Station|Millrace Outfall|Edda’s Rest)$/.test(name))return;
  const actor=traveller||name;
  const profile=cast.get(actor)||cast.get(id);
  const speakers=sceneVoices(body);
  const quotes=Array.from(body.matchAll(/“([^”]+)”/g),m=>m[1]);
  const lines=quotes.length?quotes:[body.replace(/^.{1,55}:\s*"(.+)"$/,'$1').replace(/ A mother struggles to lift her daughter\.$/,'')];
  const parts=lines.map((line,i)=>({
    voice:cast.get(speakers[i])||profile,
    text:line.replace(/[‘’]/g,"'").replace(/\s+/g,' ').trim()
  })).filter(p=>/[\p{L}\p{N}]/u.test(p.text));
  if(!parts.length)return;
  return {key:voiceKey(JSON.stringify(parts)),parts};
}
