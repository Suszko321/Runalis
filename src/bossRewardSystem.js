import {ITEMS} from './data.js';
import {canonicalBossRewardId,bossRewardProfile,rewardDungeonId} from './bossRewardData.js';
import {encounterRng} from './encounterData.js';
import {GEAR_RARITIES,canonicalGearRarity,gearGradeAllowed,isGear} from './gearRarity.js';
import {enemyXPForLevel} from './enemyProgression.js';
import {endgameLootPool} from './endgameEquipmentData.js';
import {GUILD_HUNTS} from './guildHuntData.js';
import {findNearestActorPassablePoint,hasLineOfSight,isActorPositionPassable} from './world.js';
import {addItem} from './player.js';
import {gearAcquisitionReason} from './gearItemization.js';
import {addLootText} from './floatingText.js';
import {playSfx} from './audioSystem.js';
import {announceLegendaryPickup} from './legendarySystem.js';

const changedActors=new WeakMap();
const validRecordId=id=>typeof id==='string'&&id.length<=140&&/^[a-z0-9:_-]+$/i.test(id)&&
  !['__proto__','prototype','constructor'].includes(id);

export function ensureBossRewardCharacterId(actor) {
  if(typeof actor.bossRewardCharacterId!=='string'||actor.bossRewardCharacterId.length>140)delete actor.bossRewardCharacterId;
  return actor.bossRewardCharacterId ||= String(actor.profileId||actor.id||globalThis.crypto?.randomUUID?.()||`reward-${Date.now()}-${Math.random()}`);
}

export function normalizeBossRewardRecords(value) {
  return Object.fromEntries(Object.entries(value && typeof value==='object'?value:{}).slice(0,512).flatMap(([id,record])=>{
    if(!validRecordId(id)||!record||!['pending','claimed'].includes(record.state))return [];
    const item=ITEMS[record.itemId];
    if(!isGear(item))return record.state==='claimed'?[[id,{state:'claimed'}]]:[];
    const rarity=canonicalGearRarity(record.gearRarity||item.rarity);
    if(!gearGradeAllowed(item,rarity))return [];
    return [[id,{state:record.state,itemId:item.id,gearRarity:rarity,itemLevel:Math.max(1,Math.min(100,Math.floor(Number(record.itemLevel)||1))),name:String(record.name||'Boss').slice(0,100)}]];
  }));
}

export function rollBossFirstClear(enemy,world,actor,id,rng=Math.random) {
  const {levels,rarities,pool,signature}=bossRewardProfile(enemy,world,id);
  const [low,upper]=levels;
  const level=Math.max(1,Math.min(upper,Number(actor.combatLevel??actor.skillState?.combat?.level)||1));
  const progress=Math.min(1,Math.max(0,(level-low)/Math.max(1,upper-low)));
  const roll=rng();
  const endgame=roll>=.995?endgameLootPool('primordial',level,enemy):[];
  if(!endgame.length&&roll>=.96)endgame.push(...endgameLootPool('mythic',level,enemy));
  const name=enemy.lastwatchDisplayName||enemy.bossName||enemy.name||'Boss';
  if(endgame.length){
    const item=endgame[Math.min(endgame.length-1,Math.floor(rng()*endgame.length))];
    return {state:'pending',itemId:item.id,gearRarity:item.rarity,itemLevel:level,name};
  }
  const highChance=.14+.24*progress;
  const rarity=roll>=1-highChance?rarities.at(-1):
    rarities.length===3&&roll>=.46-.14*progress?rarities[1]:rarities[0];
  const themed=pool.map(key=>ITEMS[key]).filter(item=>isGear(item)&&!item.endgameExclusive&&!item.questItem&&gearGradeAllowed(item,rarity));
  const native=themed.filter(item=>canonicalGearRarity(item.rarity)===rarity);
  const authored=themed.filter(item=>signature?.includes(item.id)&&
    (canonicalGearRarity(item.rarity)!=='legendary'||rarity==='legendary'));
  const authoredAtGrade=authored.filter(item=>canonicalGearRarity(item.rarity)===rarity);
  // Preserve the capstones' themed weapon pool at both qualities. The only
  // numerical item modifiers are the existing fixed rarity and forge rules.
  const options=id==='alistairVeyreign'||id==='malakar' ? (authoredAtGrade.length?authoredAtGrade:authored) :
    authored.length&&rng()<.55?authored:native.length?native:themed;
  const item=options[Math.min(options.length-1,Math.floor(rng()*options.length))];
  return {state:'pending',itemId:item.id,gearRarity:rarity,itemLevel:level,name};
}

function hasLegacyClear(actor,enemy,world,id) {
  const raw=[id,enemy.bossId].filter(Boolean);
  if(!enemy.miniBoss&&enemy.id)raw.push(enemy.id);
  if(raw.some(key=>actor.completedBossFirstKills?.[key]||actor.bossKills?.[key]>0))return true;
  for(const key of Object.keys(actor.completedBossFirstKills||{})) {
    if(actor.completedBossFirstKills[key]&&canonicalBossRewardId({isBoss:true,id:key},null)===id)return true;
  }
  if(id==='malakar'&&(actor.story?.flags?.malakarDefeated||actor.guildHunting?.passage))return true;
  if(id==='alistairVeyreign'&&(actor.veyreignCompleted||actor.worldMemory?.veyreignCompleted))return true;
  if(raw.some(key=>actor.worldMemory?.continent?.entities?.[key]?.deathHandled||
    Object.values(actor.poiEncounters||{}).some(encounter=>encounter?.defeated?.[key])))return true;
  if(GUILD_HUNTS.some(hunt=>hunt.unique&&raw.includes(hunt.enemyId)&&actor.guildHunting?.kills?.[hunt.id]>0))return true;
  const area=rewardDungeonId(world),old=actor.completedDungeons?.[area];
  if(old?.bossId&&canonicalBossRewardId({isBoss:true,id:old.bossId},world)===id)return true;
  const guards=actor.worldMemory?.dungeonRuns?.[area]?.defeatedMiniBosses;
  return !!(id.endsWith(':guardian')&&guards&&Object.values(guards).some(Boolean));
}

function markChanged(world,actor) {
  if(!changedActors.has(world))changedActors.set(world,new Set());
  changedActors.get(world).add(actor);
}

export function recordBossFirstClear(world,enemy,actors,log) {
  const id=canonicalBossRewardId(enemy,world);
  if(!validRecordId(id))return null;
  const first=new Set(), recipients=[];
  for(const actor of actors) {
    if(!actor||actor.active===false||actor.livingAdventurer)continue;
    const records=actor.bossFirstClearRewards ||= {};
    if(Object.hasOwn(records,id))continue;
    if(hasLegacyClear(actor,enemy,world,id)){
      records[id]={state:'claimed'};
      markChanged(world,actor);
      continue;
    }
    const ownerId=ensureBossRewardCharacterId(actor);
    records[id]=rollBossFirstClear(enemy,world,actor,id,encounterRng(`first-clear:${ownerId}:${id}`));
    recipients.push(actor);
    first.add(actor);
    markChanged(world,actor);
  }
  if(recipients.length){
    const origin=recipients.find(p=>!p.networkDisconnected&&p.hp>0)||actors.find(p=>p?.hp>0)||recipients[0];
    const chestId=`first-clear:${id}`;
    world.objects ||= [];
    const desired=findNearestActorPassablePoint(world,enemy.x+28,enemy.y+22,12,8);
    const point=isActorPositionPassable(world,desired.x,desired.y,12)&&hasLineOfSight(world,origin.x,origin.y,desired.x,desired.y)
      ? desired : findNearestActorPassablePoint(world,origin.x,origin.y,12,8);
    const chest={id:chestId,kind:'dungeonChest',chestType:'firstClear',firstClearBossId:id,
      name:'First-Clear Spoils',...point,r:17,guaranteedEquipment:true,forceLabel:true,labelPriority:9,
      claimed:false,depleted:false,interactable:true};
    const existing=world.objects.find(object=>object.id===chestId);
    if(existing)Object.assign(existing,chest);
    else world.objects.push(chest);
    log?.('First-clear spoils are ready. Unclaimed spoils can be recovered at a Nav Stone.');
  }
  return {id,first,profile:bossRewardProfile(enemy,world,id)};
}

export function repeatBossXp(reward,xp) {
  return Math.min(xp*.35,enemyXPForLevel(reward.profile.levels[1],1.5));
}

export const hasPendingBossReward=(actor,id)=>Object.hasOwn(actor?.bossFirstClearRewards||{},id)&&actor.bossFirstClearRewards[id]?.state==='pending';

export function bossSpoilsAtNavStone(actor,world) {
  return Object.keys(actor.bossFirstClearRewards||{}).find(id=>hasPendingBossReward(actor,id)&&
    !world.objects?.some(o=>o.firstClearBossId===id&&o.interactable!==false&&!o.claimed&&Math.hypot(o.x-actor.x,o.y-actor.y)<240));
}

export function claimBossFirstClear(game,id) {
  const actor=game.player, record=actor.bossFirstClearRewards?.[id];
  if(!hasPendingBossReward(actor,id))return false;
  const metadata={...record,rarityRollVersion:1,upgradeTier:1};
  const reason=gearAcquisitionReason(actor,record.itemId,1,metadata);
  if(reason){game.log?.(`${reason} Your first-clear spoils are still available.`);return false;}
  const inventory=actor.inventory, sequence=actor.gearInstanceSequence;
  actor.inventory=[...inventory];
  if(!addItem(actor,record.itemId,1,metadata)){actor.inventory=inventory;return false;}
  actor.bossFirstClearRewards[id]={...record,state:'claimed'};
  if(actor.networkRemote){
    game.onlineSession?.publishBossReward(actor,true);
  }else if(game.save?.(false)===false){
    actor.inventory=inventory;actor.gearInstanceSequence=sequence;
    actor.bossFirstClearRewards[id]=record;
    game.log?.('The claim could not be saved. Free browser storage and try the chest again.');
    return false;
  }
  const party=(game.hostGame||game).player;
  if(![party,...(party.coop?.players||[])].some(member=>member.active!==false&&hasPendingBossReward(member,id))){
    const chest=game.world.objects?.find(object=>object.firstClearBossId===id);
    if(chest){chest.claimed=true;chest.interactable=false;}
  }
  const name=ITEMS[record.itemId].name;
  const grade=GEAR_RARITIES[record.gearRarity];
  if(grade.rank>=3)announceLegendaryPickup(actor,name,record.gearRarity);
  else addLootText(actor,name,{color:grade.color,important:true});
  playSfx('chest',{volume:.95,throttle:.08});
  game.log?.(`First-clear spoils: ${name}.`);
  return true;
}

export function flushBossRewardSaves(game) {
  const actors=changedActors.get(game.world);
  if(!actors)return;
  changedActors.delete(game.world);
  let saveHost=false;
  for(const actor of actors){
    if(actor.networkRemote){
      game.onlineSession?.publishBossReward(actor);
      saveHost=true;
    }else if(actor===game.player)saveHost=true;
    else if(game.getActorGameView(actor).save(false)===false)
      game.log?.('First-clear spoils are still held in this session. Save again when storage is available.');
  }
  if(saveHost&&game.save(false)===false)
    game.log?.('First-clear spoils are still held in this session. Save again when storage is available.');
}
