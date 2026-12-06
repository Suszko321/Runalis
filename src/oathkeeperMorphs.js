// Authored jobs for the two Oathkeeper morph families. Canonical skill IDs
// remain the save, mastery, cooldown and contribution keys.
const skill=(name,mode,ratio,cost,cd,range,radius,desc,extra={})=>({name,mode,ratio,cost,cd,range,radius,desc,...extra});
export const MAX_SIN=10;
export const SIN_SPEND_DAMAGE_PCT=12;
export const sinDamageMultiplier=sin=>1+.05*(sin||0);
export const sinReachMultiplier=sin=>1+.035*(sin||0);
export const sinSpendDamageMultiplier=sin=>1+sin*SIN_SPEND_DAMAGE_PCT/100;
export const SIN_SPEND_TEXT=`Spends all Sin on cast for +${SIN_SPEND_DAMAGE_PCT}% damage per stack spent.`;
export const SINFUL_BLAST_CHARGE=Object.freeze({
 canCharge:true,maxChargeTime:1.2,chargeLevels:[0,.42,.85],chargeCostMultiplier:[1,1.25,1.5],
 damageMultiplierByCharge:[1,1.22,1.5],radiusMultiplierByCharge:[1,1.14,1.3],centeredSinBlast:true
});
export const SINFUL_HEAVENBREAKER_COST=32;
export const RECLAIM_FORSAKEN=Object.freeze({duration:6,healingPerSecond:.02,reduction:.10});
export const OATHKEEPER_MORPHS=Object.freeze({
 holyknight:{
  oathkeeperOathStrike:skill("Vanguard's Blow",'melee',1.22,7,1.45,82,76,'Sweep your mace through up to three foes. Close hits and clean blocks build Resolve, at most once every 0.75 seconds. At three Resolve, Hammer of Conviction and Heavenfall spend it for stronger finishers.',{maxHits:3,builder:true}),
  oathkeeperBastionBash:skill('Shieldbreaker','melee',1.05,12,6.2,92,78,'Bash a broad line of foes, briefly staggering lesser enemies and weakening their outgoing damage. A close hit builds Resolve.',{builder:true,root:.45}),
  oathkeeperDivineLeap:skill("Crusader's Arrival",'dash',.8,15,9,180,90,'Leap along passable ground and slam the landing area. Gain 15% damage reduction for two seconds; landing among foes builds Resolve.',{builder:true,ward:.15,wardDuration:2}),
  oathkeeperJudgmentSmite:skill('Hammer of Conviction','melee',1.65,19,8,96,64,'Bring down a single heavy mace strike. Three Resolve are consumed for 25% more damage and a brief stagger. Your focused single-target finisher.',{maxHits:1,finisher:true}),
  oathkeeperConsecratedGround:skill("Brawler's Ring",'field',.18,22,14,0,115,'Consecrate the ground beneath you for six seconds. Foes take holy pulses; while you stand inside, gain 15% damage reduction and recover two Stamina per pulse.',{duration:6,tick:.8,ward:.15}),
  oathkeeperBulwarkOfLight:skill('Iron Halo','ward',.55,16,13,0,95,'Brace for four seconds with 28% damage reduction. Clean blocks build Resolve and return a short holy shockwave against nearby attackers, at most once per second.',{duration:4,ward:.28}),
  oathkeeperLastRite:skill('Second Wind','heal',0,28,22,0,0,'Recover 12% of maximum health plus 4% for each Resolve spent, up to 24%. Consumes your Resolve. A self-heal that rewards staying in the brawl.',{damage:0}),
  oathkeeperHeavenbreakerJudgment:skill('Heavenfall','burst',1.8,30,28,100,130,'After a half-second warning, crush an area with a radiant hammer. Three Resolve add a second shockwave for 35% damage. Walls block the impact.',{delay:.5,finisher:true,maxHits:12}),
  oathkeeperVowchain:skill('Chain of Challenge','chain',.55,10,7,240,60,'Hook one visible foe and drag lesser enemies closer. Against a boss or heavy enemy, advance toward the anchor instead. Movement respects terrain; a close contact builds Resolve.',{maxHits:1,builder:true}),
  oathkeeperLitanyOfIron:skill('Unbroken Advance','auraChannel',.18,3,0,90,90,'Hold a moving close-range holy aura. Gain 20% damage reduction while channeling and damage surrounding enemies every half-second. Costs 8 Spirit per second; release or dodge to stop.',{duration:8,tick:.5,ward:.2,upkeep:8}),
  oathkeeperDebtOfBlood:skill('Stand and Deliver','retaliation',.65,14,12,0,110,'Stand firm for four seconds with 18% damage reduction. Store suffered damage, capped at 75% of this skill’s power, then return it in one close shockwave. Successful retaliation builds Resolve.',{duration:4,ward:.18}),
  oathkeeperMandate:skill("Duelist's Edict",'mark',.6,9,9,240,65,'Challenge one visible foe for six seconds. Your third melee weapon contact delivers a holy judgment, briefly staggers lesser foes and restores 6% maximum health. One challenge at a time.',{maxHits:1,root:.6})
 },
 sinner:{
  oathkeeperOathStrike:skill('Gravecleaver','burst',1.02,16,1.6,112,112,`Erupt in a blast of black blades centered on you. Close hits steal 12% of damage dealt, sharing a cap of 3% maximum health per second with other rites. Hold to increase damage, reach and Spirit cost. ${SIN_SPEND_TEXT}`,{maxHits:8,drain:true,spendSin:true}),
  oathkeeperBastionBash:skill('Graveward Reprisal','burst',1.06,13,7,0,105,'Rip grave-swords through the ground around you, binding lesser foes and stealing life from close hits. Gain 20% damage reduction for three seconds.',{drain:true,root:.5,ward:.2,wardDuration:3}),
  oathkeeperDivineLeap:skill('Wraithstep','dash',1.34,14,9,180,102,'Detonate a crimson blast where you stand, then rush along passable ground and erupt in a stronger blast where you land. A foe caught in both takes the stronger hit. Briefly bind lesser foes and gain 15% damage reduction for two seconds.',{drain:true,root:.4,ward:.15,wardDuration:2}),
  oathkeeperJudgmentSmite:skill('Impaling Sentence','burst',1.25,17,9,120,120,'Sacrifice 2% current health to impale the area around you after a short warning. The blast binds lesser foes and taunts eligible enemies it reaches. Hold to increase damage, radius and Spirit cost. At five Sin or more, returning swords strike up to two other foes without spending Sin.',{healthCost:.02,delay:.35,sinEcho:true,root:.65,tauntOnImpact:true}),
  oathkeeperConsecratedGround:skill('Grave of Blades','field',.23,22,14,220,130,'Plant a six-second grave of rising swords. Enemies take necrotic pulses. While inside, gain 18% damage reduction and recover 0.8% maximum health per damaging pulse.',{duration:6,tick:.8,ward:.18}),
  oathkeeperBulwarkOfLight:skill('Sepulchral Guard','ward',.7,18,14,0,240,'Conjure a tomb of swords for four seconds, reducing incoming damage by 30%. Taking a hit or cleanly blocking sends a retaliatory sword to the attacker. One reply per second, capped at five.',{duration:4,ward:.3}),
  oathkeeperLastRite:skill('Reclaim the Forsaken','heal',0,28,24,0,0,`Recover 18% maximum health immediately, plus 1% per Sin without spending it. A crimson aura lasts ${RECLAIM_FORSAKEN.duration} seconds, restoring ${RECLAIM_FORSAKEN.healingPerSecond*100}% maximum health per second and reducing damage taken by ${RECLAIM_FORSAKEN.reduction*100}%.`,{damage:0,duration:RECLAIM_FORSAKEN.duration}),
  oathkeeperHeavenbreakerJudgment:skill('Requiem of the Unburied','burst',1.86,32,28,155,155,`Sacrifice 2% current health. After a 0.65-second warning, erupt in a ring of greatswords centered on you and bind lesser foes. Hold to increase damage, reach and Spirit cost. ${SIN_SPEND_TEXT} Spending at least five Sin also calls returning swords to strike up to two other enemies.`,{healthCost:.02,delay:.65,sinEcho:true,spendSin:true,root:.7,maxHits:12}),
  oathkeeperVowchain:skill('Funeral Lance','pierce',.94,11,7,330,20,'Drive a jagged grave-sword through up to four aligned foes, slowing them briefly.',{maxHits:4,slow:1.2}),
  oathkeeperLitanyOfIron:skill('Procession of Blades','auraChannel',.21,3,0,125,125,'Hold a moving ring of spectral swords. Cut nearby enemies every half-second and gain 15% damage reduction while held. Costs 9 Spirit per second. Release or dodge to stop.',{duration:8,tick:.5,ward:.15,upkeep:9}),
  oathkeeperDebtOfBlood:skill('Borrowed Blades','empower',.65,16,12,0,112,'Sacrifice 2% current health to borrow three sword echoes for six seconds. Each of your next three melee weapon hits cleaves up to three nearby enemies other than the struck target.',{healthCost:.02,duration:6}),
  oathkeeperMandate:skill('Mortal Covenant','mark',.89,10,10,240,105,'Bind one visible foe for six seconds. Your third melee weapon hit summons a death-sword, splashes nearby enemies and restores 6% maximum health. One covenant at a time.',{maxHits:1})
 }
});
export function applyOathkeeperTuning(a){
 const c=OATHKEEPER_MORPHS[a.subclassId]?.[a.id];if(!c)return a;
 const channel=c.mode==='auraChannel';
 Object.assign(a,{oathMorph:true,name:c.name,desc:c.desc,subclassMode:c.mode,subclassSecondary:'',
  element:a.subclassId==='sinner'?'necrotic':'holy',costType:'spirit',
  damage:c.damage??Math.max(8,a.damage||0),damageMultiplier:c.ratio,cost:c.cost,cd:c.cd,rechargeTime:c.cd,
  range:c.range,subclassRadius:c.radius,maxHits:c.maxHits||8,duration:c.duration||3,subclassHealthCost:c.healthCost||0,
  channelProfile:channel?{mode:'hold',duration:c.duration,tickInterval:c.tick,movementMode:'slowed',movementMultiplier:.65,costPerSecond:c.upkeep,turnRate:3}:undefined,
  mobilityProfile:c.mode==='dash'?{distance:c.range}:undefined,canCharge:false,maxChargeTime:0,
  animationFamily:channel?'channel':c.mode==='dash'?'mobility':c.mode==='melee'?'melee':['ward','retaliation'].includes(c.mode)?'guard':c.mode==='heal'?'ritual':'cast',
  role:channel?'channel':c.mode==='dash'?'mobility':['ward','heal','empower','retaliation'].includes(c.mode)?'support':'damage',
  noUseCharges:channel,noChargeUpgrade:channel,isChargeUpgradeEligible:!channel,maxCharges:1},
  c.spendSin||c.tauntOnImpact?SINFUL_BLAST_CHARGE:null,c.tauntOnImpact?{tauntOnImpact:true}:null);
 return a;
}
