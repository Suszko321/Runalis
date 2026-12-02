import {GUILD_FINAL,GUILD_HUNTS,GUILD_HUNT_BY_ID,GUILD_RANKS} from './guildHuntData.js';
import {startQuest,completeQuest,updateQuestStageCompletion} from './dialogueSystem.js';
import {insideActOne} from './eastwatchBorder.js';
import {getStoryFlag} from './storyProgress.js';
import {domainFlag} from './act2CampaignData.js';

const ranks=Object.keys(GUILD_RANKS);
const huntId=key=>`guild-hunt-${key}`;
const legacy={elk:'hollowElkPaid',warden:'veyrWardenPaid',mother:null,custodian:null,foreman:null,malakar:'redSealPaid'};
const priorClaim=(p,h)=>Object.hasOwn(legacy,h.key)&&!!(p.guildBounties?.contracts?.[h.key]?.paid||legacy[h.key]&&p.guildBounties?.[legacy[h.key]]);
const claimed=(p,h)=>!!p.quests?.completed?.[h.id]||priorClaim(p,h);
const byRank=(p,rank,exclude=[])=>GUILD_HUNTS.filter(h=>h.rank===rank&&!exclude.includes(h.key)&&claimed(p,h)).length;
const done=(p,key)=>claimed(p,GUILD_HUNT_BY_ID[huntId(key)]);
const optionalSilver=['elk','old-warden','ancient-roots','foreman','ridge-vault'];
const easternBosses=['ochre-hart','tollman'];
const finalMilestones=p=>done(p,'alistair')&&byRank(p,'B',['alistair','malakar'])>=2;

export function guildRank(player){
  if(byRank(player,'F')<3)return 'F';
  if(byRank(player,'E')<3)return 'E';
  if(byRank(player,'D')<3||!done(player,'mother'))return 'D';
  if(byRank(player,'C')<3||!optionalSilver.some(key=>done(player,key)))return 'C';
  if(!done(player,'malakar')||!finalMilestones(player))return 'B';
  if(byRank(player,'A')<4||!easternBosses.some(key=>done(player,key)))return 'A';
  return 'S';
}

export function guildPromotion(player,rank=guildRank(player)){
  const count=(letter,n)=>`${Math.min(n,byRank(player,letter))}/${n} Rank ${letter} contracts claimed`;
  switch(rank){
    case 'F': return `Apprentice · ${count('F',3)}.`;
    case 'E': return `Bronze · ${count('E',3)}.`;
    case 'D': return `Silver · ${count('D',3)}. Claim Roots That Keep Their Dead (${done(player,'mother')?'claimed':'outstanding'}).`;
    case 'C': return `Gold · ${count('C',3)}. Include an optional boss bounty. Choose the Blighted Elk, Solgate Grave Warden, Briar Titan, Iron Foreman, or Ridge Vault keeper.`;
    case 'B': return `Platinum · Claim Blood of Veyreign and two other Rank B contracts (${Math.min(2,byRank(player,'B',['alistair','malakar']))}/2), then claim The Primordial Threat.`;
    case 'A': return `Legendary · ${count('A',4)}. Include the Ochre Hart or the Chain Tollman.`;
    default: return 'Legendary is the highest commissioned rank.';
  }
}

export function guildBossProof(player,hunt){
  const recorded=Number(player.guildHunting?.kills?.[hunt.id])||0;
  if(hunt.tower)return Math.max(recorded,Math.floor((Number(player.infiniteDungeons?.hearthmereFrontier?.highestFloor)||0)/10));
  if(!hunt.unique)return recorded;
  const named=Math.max(0,...(hunt.proof||[]).map(id=>Math.max(Number(player.bossKills?.[id])||0,player.completedBossFirstKills?.[id]?1:0)));
  const run=player.worldMemory?.dungeonRuns?.[hunt.dungeon];
  const final=hunt.role==='final'&&(player.completedDungeons?.[hunt.dungeon]||run?.finalBossDefeated||
    hunt.key==='alistair'&&(player.veyreignCompleted||player.worldMemory?.veyreignCompleted)||
    hunt.key==='malakar'&&player.story?.flags?.malakarDefeated===true);
  const mini=hunt.role==='mini'&&Object.keys(run?.defeatedMiniBosses||{}).length>0;
  const surface=hunt.enemyId&&(player.worldMemory?.continent?.entities?.[hunt.enemyId]?.deathHandled||
    player.campaignKills?.[hunt.enemyId]||Object.values(player.poiEncounters||{}).some(encounter=>encounter?.defeated?.[hunt.enemyId]));
  return Math.max(recorded,named,final||mini||surface||priorClaim(player,hunt)||
    hunt.storyProof&&getStoryFlag(player,hunt.storyProof)?1:0);
}

export function guildHuntStatus(player,hunt){
  if(claimed(player,hunt))return 'claimed';
  if(hunt.recordOnly)return hunt.act===2&&getStoryFlag(player,domainFlag(hunt.dungeon,'relic'))&&!guildBossProof(player,hunt)?'accord':'record';
  const active=player.quests?.active?.[hunt.id];
  if(active)return active.readyToTurnIn||hunt.unique&&guildBossProof(player,hunt)>0?'ready':'active';
  if(ranks.indexOf(guildRank(player))<ranks.indexOf(hunt.rank))return 'locked';
  if(hunt.id===GUILD_FINAL&&!finalMilestones(player))return 'locked';
  return 'available';
}

export function canUseOrvaneGuild(player){return done(player,'malakar')&&ranks.indexOf(guildRank(player))>=ranks.indexOf('A');}
export function hasGuildPrimordialContract(player){return !!player?.quests?.active?.[GUILD_FINAL]&&guildRank(player)==='B'&&finalMilestones(player);}
export function grantGuildPassage(player){
  const state=player.guildHunting ||= {};
  if(state.passage)return false;
  state.passage=true;
  return true;
}

export function joinGuild(player){
  const state=player.guildHunting ||= {};
  state.joined=true;
  player.quests ||= {};
  player.quests.active ||= {};
  player.quests.completed ||= {};
  for(const hunt of GUILD_HUNTS){
    if(hunt.recordOnly||!Object.hasOwn(legacy,hunt.key))continue;
    if(priorClaim(player,hunt)){
      delete player.quests.active[hunt.id];
      player.quests.completed[hunt.id] ||= {id:hunt.id,title:hunt.title,description:hunt.description};
      continue;
    }
    if(!player.guildBounties?.contracts?.[hunt.key])continue;
    if(hunt.id===GUILD_FINAL&&(guildRank(player)!=='B'||!finalMilestones(player)))continue;
    if(!player.quests?.active?.[hunt.id])startQuest(player,hunt.id);
    refreshGuildObjective(player,hunt);
  }
}

function refreshGuildObjective(player,hunt){
  const active=player.quests?.active?.[hunt.id],objective=active?.objectives?.[0];
  if(!objective)return;
  if(hunt.unique&&guildBossProof(player,hunt))objective.current=hunt.count;
  if(hunt.lifetime)objective.current=Math.min(hunt.count,guildBossProof(player,hunt));
  if(objective.current>=objective.required&&!active.readyToTurnIn)updateQuestStageCompletion(player,hunt.id);
}

export function handleGuildContract(player,action,log,chapter=1){
  const actionId=action.replace(/^guild-contract-/,'');
  const hunt=GUILD_HUNT_BY_ID[actionId]||GUILD_HUNT_BY_ID[huntId(actionId)];
  if(!hunt||hunt.recordOnly||!player.guildHunting?.joined||chapter===2&&!canUseOrvaneGuild(player)||hunt.act>chapter)return false;
  const status=guildHuntStatus(player,hunt);
  if(hunt.id===GUILD_FINAL&&(guildRank(player)!=='B'||!finalMilestones(player)))return false;
  if(status==='available'){
    if(!startQuest(player,hunt.id))return false;
    refreshGuildObjective(player,hunt);
    if(hunt.id===GUILD_FINAL&&guildBossProof(player,hunt))grantGuildPassage(player);
    log?.(`Guild contract accepted · ${hunt.title}`);
    return true;
  }
  if(status!=='ready')return false;
  refreshGuildObjective(player,hunt);
  const formerRank=guildRank(player);
  if(!completeQuest(player,hunt.id))return false;
  player.gold=(Number(player.gold)||0)+hunt.gold;
  if(legacy[hunt.key]){
    player.guildBounties ||= {};
    player.guildBounties[legacy[hunt.key]]=true;
  }
  const rank=guildRank(player);
  player.guildHunting.rank=rank;
  log?.(`Guild contract paid · ${hunt.title} · ${hunt.gold} gold`);
  if(rank!==formerRank)log?.(`Guild promotion · Rank ${rank}, ${GUILD_RANKS[rank]} Adventurer`);
  return true;
}

function inHunt(hunt,enemy,world){
  if(hunt.tower)return world.mode==='tower'&&world.infiniteDungeonRegionId==='hearthmereFrontier'&&enemy.isBoss;
  if(world.mode==='tower')return false;
  const site=world?.dungeonId||world?.poiId;
  if(hunt.dungeon&&hunt.dungeon!==site&&!(hunt.key==='malakar'&&/^(emberveil|dawnspireRoot)$/i.test(site)))return false;
  if(hunt.enemyId)return enemy.id===hunt.enemyId||!!enemy.bossId&&hunt.proof.includes(enemy.bossId);
  if(hunt.role==='final')return !!enemy.isBoss&&!!enemy.isDungeonMainBoss&&!enemy.miniBoss;
  if(hunt.role==='mini')return !!enemy.miniBoss&&enemy.kind===hunt.kind;
  if(enemy.isBoss||enemy.miniBoss||enemy.worldBoss||enemy.questEncounter)return false;
  if(!hunt.anyKind&&enemy.kind!==hunt.kind||hunt.region&&enemy.encounterRegion!==hunt.region||
    hunt.elite&&!enemy.isElite&&!enemy.elite||hunt.targetName&&enemy.name!==hunt.targetName||
    hunt.modifierRequired&&!enemy.eliteModifier&&!enemy.eliteModifiers?.length)return false;
  if(hunt.dungeon)return true;
  return world?.continentId==='runalis'?(insideActOne(enemy.x,enemy.y)===(hunt.act===1)):(hunt.act===1&&world?.actId!=='act2'&&world?.actId!=='act3');
}

export function recordGuildHuntKill(player,enemy,world){
  if(!player||player.livingAdventurer||!['overworld','dungeon','sideZone','travelRoute','tower'].includes(world?.mode)||
    enemy.friendly||enemy.trainingDummy||enemy.rewardSuppressed||enemy.summonedBy||enemy.summonedByBoss)return;
  const matched=GUILD_HUNTS.filter(hunt=>inHunt(hunt,enemy,world));
  if(!matched.length)return;
  const state=player.guildHunting ||= {},kills=state.kills ||= {};
  for(const hunt of matched){
    kills[hunt.id]=Math.min(999999,(Number(kills[hunt.id])||0)+1);
    const active=player.quests?.active?.[hunt.id],objective=active?.objectives?.[0];
    if(!objective||active.readyToTurnIn)continue;
    objective.current=Math.min(objective.required,(Number(objective.current)||0)+1);
    refreshGuildObjective(player,hunt);
    if(hunt.id===GUILD_FINAL&&hasGuildPrimordialContract(player))grantGuildPassage(player);
  }
}

const labels={available:'Available Contracts',active:'Active Contracts',ready:'Claim Completed Contracts',locked:'Locked Contracts',records:'Monster Hunting Records',rank:'Adventurer Rank'};
const statuses={available:'Available',active:'Accepted',ready:'Objective Completed',locked:'Locked',claimed:'Claimed',record:'Archive Record',accord:'Resolved by Accord'};
const option=(page,text,disabled=false)=>({id:`guild-view-${page}`,action:`guild-view-${page}`,text,disabled});
const leave={id:'leave',text:'Leave',close:true};
const home=option('home','Back to Guild Services');
const requirements=h=>h.id===GUILD_FINAL?'Rank B, Blood of Veyreign, and two other Rank B claims.':`Requires Rank ${h.rank}.`;
const portraitTraits={
  mother:{dungeonCharacter:'mother'},custodian:{dungeonCharacter:'custodian'},foreman:{ironMireForeman:true},
  'court-bats':{batBeast:true},'ochre-hart':{bossRenderType:'hollowElk'},tollman:{bossRenderType:'redSealExecutioner'},
  kaedros:{act2Boss:'lastStandBastion',seraphSprite:'lastStandBastion'},
  morisyl:{act2Boss:'forgottenOssuary',seraphSprite:'forgottenOssuary'},
  elyndra:{act2Boss:'unfinishedHour',seraphSprite:'unfinishedHour'},
  behemoth:{act2Boss:'rootCrownedBehemoth'}
};

export function guildDialoguePage(player,chapter=1,page='home'){
  const rank=guildRank(player);
  if(chapter===2&&!canUseOrvaneGuild(player))return {text:'Establish yourself with the Adventurers Guild in Orrakai. Claim The Primordial Threat and reach Rank A to use the Saint Orvane register.',choices:[leave]};
  const roster=GUILD_HUNTS.filter(h=>h.act<=chapter&&(!h.retired||guildBossProof(player,h)>0));
  const rankName=`Rank ${rank} · ${GUILD_RANKS[rank]} Adventurer`;
  if(!player.guildHunting?.joined)return {text:'The Guild commissions hunters throughout Runalis. Register at Rank F to take contracts, report victories and use the hunting register.',choices:[option('join','Join the Adventurers Guild'),{id:'guild-hire',text:'Hire a new adventurer · 500 gold',action:'guildHireAdventurer'},{id:'guild-services',text:'Milestones and travel permits',action:'guildServices'},leave]};
  if(page==='home')return {text:`${rankName}. Take several contracts at once and bring proof back to the Guild to claim rewards.`,choices:[...Object.entries(labels).map(([id,label])=>option(id,label)),{id:'guild-shop',text:'Browse the Guild Shop',action:'guildShop'},{id:'guild-hire',text:'Hire a new adventurer · 500 gold',action:'guildHireAdventurer'},...(chapter===1?[{id:'guild-services',text:'Milestones and travel permits',action:'guildServices'}]:[]),leave]};
  if(page==='rank')return {text:`${rankName}. Next promotion: ${guildPromotion(player,rank)}`,choices:[home,leave]};
  const [category,listPage='0',id,detail]=page.split(':');
  if(!Object.hasOwn(labels,category))return guildDialoguePage(player,chapter);
  if(id){
    const h=roster.find(hunt=>hunt.id===id);if(!h)return guildDialoguePage(player,chapter,category);
    const state=guildHuntStatus(player,h),active=player.quests?.active?.[h.id];
    const progress=state==='claimed'||state==='ready'?h.count:active?.objectives?.[0]?.current||0;
    const kills=guildBossProof(player,h);
    const itemText=h.items.length?', plus '+h.items.map(([item,count])=>count+' '+item.replace(/[A-Z]/g,v=>' '+v.toLowerCase())).join(', '):'';
    const text=detail==='hint'?`${h.location}. ${h.hint}`:detail==='brief'?h.description:
      h.recordOnly?`${statuses[state]} · ${h.target}. ${kills} recorded victories. ${h.location}.`:
      `Rank ${h.rank} · ${statuses[state]}. ${h.target} ${progress}/${h.count}. Reward: ${h.gold} gold, ${h.xp} Renown XP${itemText}. ${state==='locked'?requirements(h):`Lifetime proof: ${kills} ${h.unique?'victories':'kills'}.`}`;
    const shelf=`${category}:${listPage}:${id}`;
    const action=`guild-contract-${h.id}`;
    return {text,title:h.title,target:kills||category!=='records'?{kind:h.kind,name:h.target,bossId:h.proof?.[0],isBoss:!!h.unique,...portraitTraits[h.key]}:null,choices:[...(detail?[option(shelf,'Back to contract')]:[
      ...(state==='ready'||state==='available'?[{id:action,action,text:state==='ready'?'Claim reward':'Accept contract'}]:[]),option(`${shelf}:brief`,'Contract brief'),option(`${shelf}:hint`,'Location and hunting hint')]),option(`${category}:${listPage}`,'Back to list'),home,leave]};
  }
  const entries=category==='records'?roster:roster.filter(h=>guildHuntStatus(player,h)===category);
  const totalPages=Math.max(1,Math.ceil(entries.length/7)),index=Math.max(0,Math.min(totalPages-1,Number(listPage)||0));
  const coverage=act=>{const cards=roster.filter(h=>h.act===act);return Math.round(100*cards.filter(h=>guildBossProof(player,h)>0).length/Math.max(cards.length,1));};
  return {text:category==='records'?`Monster Hunting Records · Act I ${coverage(1)}%${chapter===2?` · Act II ${coverage(2)}%`:''}. Discovery counts a defeated target. Claiming a contract is recorded separately.`:`${labels[category]} · ${entries.length?`${index+1}/${totalPages}`:'No entries in this register.'}`,choices:[
    ...entries.slice(index*7,index*7+7).map(h=>option(`${category}:${index}:${h.id}`,category==='records'?`${h.target} · ${h.location} · ${guildBossProof(player,h)} · ${statuses[guildHuntStatus(player,h)]}`:`${h.rank} · ${h.title} · ${h.gold} gold`)),
    ...(index?[option(`${category}:${index-1}`,'Previous page')]:[]),...(index+1<totalPages?[option(`${category}:${index+1}`,'Next page')]:[]),home,leave]};
}
