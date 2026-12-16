# Core combat comparison

Generated with `node tools/audit-3d-cores.mjs` from the current 2D resolver. This is a source audit. Browser coverage is recorded separately in the engineering register.

Each row gives the 2D targeting and effects description, base damage field, cost, cooldown, maximum hold, charge count and channel drain. Dash means absent in resolved data. 3D reads the same opening cost and cooldown. It uses the resolved Spirit or stamina cost, a minimum 0.32 second skill cooldown, per-skill recovery and a 3D weapon contribution to damage. The 3D skills menu supports purchases, mastery switching and a per-skill recharge queue. Damage scaling, conditional bonuses, status stacking and charge exceptions remain partial. Ranks 1–5 use +0/5/10/15/20% potency and 0/3/6/9/12% cooldown reduction except summons. Effects with fixed timing, healing or damage can still miss rank scaling.

Adapted marks an implemented action with differences. Missing marks an absent signature action or morph, even when a base action can fire. No row certifies full parity.

## Oathkeeper · None

| Core | 2D behavior | Damage / cost / cd / hold / charges / drain | 3D status |
|---|---|---|---|
| Oath Strike · `oathkeeperOathStrike` | Strike quickly in a broad frontal sweep. Landing hits builds Conviction for your next oath technique. | 11 / 6 / 1.5 / – / – / – | Adapted · frontal sweep, three targets, Conviction |
| Divine Leap · `oathkeeperDivineLeap` | Leap forward and crash down with divine force, damaging and staggering enemies near the landing point. | 18 / 14 / 9.5 / 0.9 / – / – | Adapted · charged leap and landing stagger |
| Hallowed Blades · `oathkeeperHallowedBlades` | Conjure three floating oath-swords for eight seconds. They wind up, strike nearby visible enemies one at a time, then return. Walls block their attacks; casting again replaces the formation. | 14 / 24 / 18 / – / – / – | Adapted · three orbiting swords strike in sequence |
| Last Rite · `oathkeeperLastRite` | Spend a large amount of Spirit to restore yourself with holy light. Powerful, expensive, and not spammable. | 0 / 32 / 24 / 1 / – / – | Adapted · charged self heal |
| Heavenbreaker Judgment · `oathkeeperHeavenbreakerJudgment` | Plant weapon and shield into the ground, releasing a massive divine shockwave and briefly fortifying yourself. | 30 / 30 / 28 / 0.9 / – / – | Adapted · shockwave without fortification |

## Oathkeeper · Holyknight

| Core | 2D behavior | Damage / cost / cd / hold / charges / drain | 3D status |
|---|---|---|---|
| Vanguard's Blow · `oathkeeperOathStrike` | Sweep through up to three foes with a quick consecrated strike. Close hits and clean blocks build Resolve, at most once every 0.75 seconds. The sweep needs no Resolve. | 11 / 6 / 1.45 / – / 1 / – | Adapted · Resolve builds on sweep, partial block rules |
| Crusader's Arrival · `oathkeeperDivineLeap` | Leap along passable ground and slam the landing area. Gain 15% damage reduction for two seconds; landing among foes builds Resolve. | 18 / 15 / 9 / – / 1 / – | Adapted · landing reduction |
| Swords of the Radiant Host · `oathkeeperHallowedBlades` | Conjure four radiant broadswords for eight seconds. Each committed strike weakens its victim and releases a small holy shockwave that can catch two nearby foes. Walls block attacks; the formation cannot stack. | 14 / 27 / 19 / – / 1 / – | Adapted · four swords with weakening splash |
| Second Wind · `oathkeeperLastRite` | Recover 12% of maximum health plus 4% for each Resolve spent, up to 24%. Consumes your Resolve. A self-heal that rewards staying in the brawl. | 0 / 28 / 22 / – / 1 / – | Adapted · Resolve-based heal |
| Heavenfall · `oathkeeperHeavenbreakerJudgment` | After a half-second warning, crush an area with a radiant hammer. Three Resolve add a second shockwave for 35% damage. Walls block the impact. | 30 / 30 / 28 / – / 1 / – | Missing · missing delayed second impact |

## Oathkeeper · Sinful

| Core | 2D behavior | Damage / cost / cd / hold / charges / drain | 3D status |
|---|---|---|---|
| Gravecleaver · `oathkeeperOathStrike` | Sweep a graveblade through up to four foes, even with no Sin. Close hits steal 12% of damage dealt within your shared healing cap. Spends all Sin on cast for +12% damage per stack spent. | 11 / 8 / 1.65 / – / 1 / – | Adapted · Sin consumption and capped drain |
| Wraithstep · `oathkeeperDivineLeap` | Detonate a crimson blast where you stand, then rush along passable ground and erupt in a stronger blast where you land. A foe caught in both takes the stronger hit. Briefly bind lesser foes and gain 15% damage reduction for two seconds. | 18 / 14 / 9 / – / 1 / – | Adapted · landing reduction without departure blast |
| Swords of the Forsaken Vow · `oathkeeperHallowedBlades` | Sacrifice 2% of current health to conjure four black grave-swords that rotate overhead for 20 seconds. They strike in quick succession and scatter crimson splinters into up to two nearby foes. Walls block sword strikes. Only one formation can be active. | 14 / 25 / 24 / – / 1 / – | Adapted · four swords with sacrifice and splinters |
| Reclaim the Forsaken · `oathkeeperLastRite` | Recover 18% maximum health immediately, plus 1% per Sin without spending it. A crimson aura lasts 6 seconds, restoring 2% maximum health per second and reducing damage taken by 10%. | 0 / 28 / 24 / – / 1 / – | Adapted · Sin-based healing and reduction |
| Requiem of the Unburied · `oathkeeperHeavenbreakerJudgment` | Sacrifice 2% current health. After a 0.65-second warning, erupt in a ring of greatswords centered on you and bind lesser foes. Hold to increase damage, reach and Spirit cost. Spends all Sin on cast for +12% damage per stack spent. Spending at least five Sin also calls returning swords to strike up to two other enemies. | 30 / 32 / 28 / 1.2 / 1 / – | Missing · missing greatsword ritual |

## Fellhunter · None

| Core | 2D behavior | Damage / cost / cd / hold / charges / drain | 3D status |
|---|---|---|---|
| Throwing Daggers · `fellhunterThrowingDaggers` | Throw steel daggers in the aimed direction. Reliable ranged pressure that hits harder against Exposed targets. | 9 / 7 / 1.25 / – / 2 / – | Adapted · ranged strike without base Exposed |
| Grappling Hook · `fellhunterGrapplingHook` | Fire a hookline in the aimed direction and pull yourself forward. The pull stops at walls and solid terrain. | 0 / 10 / 6.5 / – / – / – | Adapted · hook pursuit |
| Caltrops · `fellhunterCaltrops` | Scatter metal spikes across the ground, slowing enemies that cross them and briefly exposing them. | 5 / 12 / 8 / – / – / – | Adapted · slowing ground field |
| Field Dressing · `fellhunterFieldDressing` | Bind wounds for yourself and nearby allies, restoring 32% of missing health. | 0 / 16 / 12 / – / – / – | Adapted · party missing-health heal |
| Bomb Toss · `fellhunterBombToss` | Throw a handmade bomb with a short fuse. It bursts with smoke, sparks, and physical fire, exposing enemies caught in the blast. | 18 / 15 / 8.8 / – / – / – | Adapted · delayed explosion |

## Fellhunter · Bloodhound

| Core | 2D behavior | Damage / cost / cd / hold / charges / drain | 3D status |
|---|---|---|---|
| Venom Fangs · `fellhunterThrowingDaggers` | Throw venom-coated fangs through three foes. Adds one 14-second Poison stack; poison ticks once per second and caps at six independent layers. Bleed: up to 8 layers for 10s. Poison: up to 6 layers for 14s. Each type gains layers at most every 0.4s per foe; new hits never refresh older layers. | 9 / 7 / 1.4 / 1 / 1 / – | Partial morph. Shared action · ranged strike without base Exposed |
| Blood Trail Pursuit · `fellhunterGrapplingHook` | Rush toward your quarry, or along your aim without one. Crossed foes gain Bleed. Stop in striking distance of a close quarry. Bleed: up to 8 layers for 10s. Poison: up to 6 layers for 14s. Each type gains layers at most every 0.4s per foe; new hits never refresh older layers. | 0 / 10 / 6 / – / 1 / – | Partial morph. Shared action · hook pursuit |
| Adder's Trail · `fellhunterCaltrops` | Lay a six-second trail of venomous spikes. Pulses slow enemies, apply Bleed and Poison, and prepare each foe for your Septic Shrapnel for seven seconds. Bleed: up to 8 layers for 10s. Poison: up to 6 layers for 14s. Each type gains layers at most every 0.4s per foe; new hits never refresh older layers. | 5 / 12 / 9 / – / 1 / – | Partial morph. Shared action · slowing ground field |
| Trail Tonic · `fellhunterFieldDressing` | Mend nearby allies and pulse against enemies. Bloodhound · Bleed / Poison. Grant brief haste to nearby allies.  | 0 / 16 / 12 / – / 1 / – | Partial morph. Shared action · party missing-health heal |
| Septic Shrapnel · `fellhunterBombToss` | Burst a septic shrapnel flask, adding one Bleed and Poison layer to each foe. Consume your setup from Adder’s Trail or Red Quarry to deal 32% more impact damage. Existing wounds keep ticking. Bleed: up to 8 layers for 10s. Poison: up to 6 layers for 14s. Each type gains layers at most every 0.4s per foe; new hits never refresh older layers. | 18 / 16 / 9 / 1 / 1 / – | Partial morph. Shared action · delayed explosion |

## Fellhunter · Hellstalker

| Core | 2D behavior | Damage / cost / cd / hold / charges / drain | 3D status |
|---|---|---|---|
| Cinder Lance · `fellhunterThrowingDaggers` | Hurl a black-cored cinder lance through three aligned enemies. A fast ignition tool for a ranged demonic caster. Infernal Brand: 1.8s, ticking hard every 0.3s. Up to three Embers. Infernal casts: +10% damage taken for 5s. Hits grant brief Cinder Pace. | 9 / 8 / 1.4 / 1 / 1 / – | Partial morph. Shared action · ranged strike without base Exposed |
| Rift Rush · `fellhunterGrapplingHook` | Rush through passable ground on a demonic rift. Scorch crossed enemies and leave a short ash fissure at your departure. Infernal Brand: 1.8s, ticking hard every 0.3s. Up to three Embers. Infernal casts: +10% damage taken for 5s. Hits grant brief Cinder Pace. | 0 / 12 / 6 / – / 1 / – | Partial morph. Shared action · hook pursuit |
| Ashen Seal · `fellhunterCaltrops` | Inscribe a demonic seal for five seconds. Its pulses slow, ignite and prepare caught foes for your Brimstone Rupture for 2.2 seconds. Infernal Brand: 1.8s, ticking hard every 0.3s. Up to three Embers. Infernal casts: +10% damage taken for 5s. Hits grant brief Cinder Pace. | 5 / 14 / 9 / – / 1 / – | Partial morph. Shared action · slowing ground field |
| Cauterize · `fellhunterFieldDressing` | Mend nearby allies and pulse against enemies. Hellstalker · Infernal Brand. Inflict a capped damage-over-time burn.  | 0 / 19 / 12 / – / 1 / – | Partial morph. Shared action · party missing-health heal |
| Brimstone Rupture · `fellhunterBombToss` | After a brief warning, rupture the earth with brimstone. Foes prepared by your Ashen Seal or Brand of Damnation take 24% more impact damage. A prepared target or three Embers trigger Flashover once per cast. Infernal Brand: 1.8s, ticking hard every 0.3s. Up to three Embers. Infernal casts: +10% damage taken for 5s. Hits grant brief Cinder Pace. | 18 / 18 / 9 / 1 / 1 / – | Partial morph. Shared action · delayed explosion |

## Thornbinder · None

| Core | 2D behavior | Damage / cost / cd / hold / charges / drain | 3D status |
|---|---|---|---|
| Thorn Lash · `thornbinderThornLash` | Lash forward with a thorny vine, damaging several enemies, slowing them, and opening Verdant Wounds. | 7 / 7 / 0.65 / 1 / – / – | Adapted · charged ranged cast |
| Briarstride · `thornbinderBriarstride` | An erupting root line carries you forward. Short thorn growths remain at both ends. | 5 / 14 / 7 / – / – / – | Adapted · dash and burst |
| Summon Thornlings · `thornbinderSummonThornlings` | Summon three fragile rose-headed thornlings that harass, distract, and spread small slows and Verdant Wounds. | 0 / 24 / 15 / – / – / – | Adapted · three summons |
| Wildshape · `thornbinderRosebiteBurst` | Grow a living briar armament for seven seconds. Your next three basic attacks become a sweep, a backswing, and an overhead smash. Move freely between attacks. | 13 / 17 / 12 / – / – / – | Adapted · timed three-hit armament |
| Thornstorm · `thornbinderThornstorm` | Hold a rooted stance to erupt thorn volleys along your aim and slow nearby enemies. | 7 / 6 / 0 / – / – / 21 | Adapted · channeled area pulses |

## Thornbinder · Fae

| Core | 2D behavior | Damage / cost / cd / hold / charges / drain | 3D status |
|---|---|---|---|
| Thorn Lash · `thornbinderThornLash` | Hold to fire three violet butterflies per pulse, one after another. They launch straight, left, and right, then curve toward visible foes near their paths. They converge when there is only one target. Walk while firing. Three pulses that hit the same lesser foe briefly bind it. 2 Spirit to start, then 11 Spirit per second before bonuses. Release or dodge to stop. Moving between casts after a hit helps recover Spirit. | 6 / 2 / 0 / – / 1 / 11 | Adapted · held, steerable butterflies and third-pulse bind. No independent homing |
| Briarstride · `thornbinderBriarstride` | Dash through a lane of butterflies, weakening targets. One butterfly then follows your aim from the far end. 7 Spirit. | 5 / 7 / 7 / – / 2 / – | Adapted · dash without trailing seeker |
| Summon Fae Spirits · `thornbinderSummonThornlings` | Call the Fae Tree Golem, Forest Fairy and Hunter Spirit for 12 Spirit. The golem taunts lesser enemies. The fairy heals and wards wounded allies, including companions. The hunter shoots from range and closes in when the golem holds its target. Mastery improves all three. Cast again to dismiss the surviving spirits. | 0 / 12 / 11 / – / 1 / – | Adapted · taunting tank, healer with ward, ranged hunter. No individual summon mastery |
| Wildshape · `thornbinderRosebiteBurst` | Unfurl violet wings and gain +20% movement speed and +25% personal direct damage for 17 seconds. Costs 8 Spirit before bonuses. Recovery lasts 7 seconds after the wings fade. | 0 / 8 / 7 / – / – / – | Adapted · timed wings with speed and damage |
| Thornstorm · `thornbinderThornstorm` | Surround yourself with Fae flowers for 7 seconds. The field moves with you and heals you, nearby allied players, and living summons on your team. It applies Faerie Fire to visible enemies inside. 13 Spirit. | 7 / 13 / 12 / – / 1 / – | Adapted · moving heal field with slow and damage instead of full Faerie Fire |

## Thornbinder · Petalknight

| Core | 2D behavior | Damage / cost / cd / hold / charges / drain | 3D status |
|---|---|---|---|
| Thorn Lash · `thornbinderThornLash` | Erupt a giant crimson rose ahead of your aim, bursting into barbed roots and petals that strike every enemy in its circle. Hold to charge for up to 80% more burst damage and 35% more reach and radius. Enemies hit suffer a light thorn wound for 2.6 seconds; wounds refresh rather than stack. Close hits still grow Roseguard. | 7 / 9 / 2.2 / 1.2 / 1 / – | Adapted · charged rose and refreshing wound |
| Briarstride · `thornbinderBriarstride` | Rush through a trail of red petals and barbed roots, striking along your route and briefly raising Roseguard. | 5 / 13 / 7 / – / 1 / – | Adapted · dash contacts and Roseguard |
| Summon Thornlings · `thornbinderSummonThornlings` | Call three Rose Sentinels. Crimson petal armour and hooked thorns form its living body. Melee attacks grow Roseguard; nearby attacks against the creature trigger capped thorn retaliation. The shield-and-cleaver pack fights in melee. Use again to dismiss this group. | 0 / 24 / 15 / – / 1 / – | Adapted · rose pack with retaliation |
| Wildshape · `thornbinderRosebiteBurst` | Grow a rose-thorn blade and shield for the next three basic attacks. Hold Block or hold this skill again during Wildshape to guard and reflect a capped share of damage blocked. | 13 / 17 / 12 / – / – / – | Adapted · three swings and guarded reflect |
| Thornstorm · `thornbinderThornstorm` | Press once to surround yourself with a moving storm of red rose petals and hooked thorns for seven seconds. It damages every visible enemy inside, reduces incoming attack damage by 20%, and returns 5% of all your actual damage as health. Injured summons inside share 20% of that healing; you receive the rest. Healing shares a limit of 2% of your maximum health per second with 2% in reserve. | 7 / 26 / 18 / – / 1 / – | Adapted · moving damage field, reduction and shared drain reserve |

## Waverider · None

| Core | 2D behavior | Damage / cost / cd / hold / charges / drain | 3D status |
|---|---|---|---|
| Water Torrent · `hydromancerWaterTorrent` | Drive a charged torrent through a narrow cone. Repeated water hits apply Soaked and make enemies vulnerable to Waverider pressure. | 13 / 10 / 1.8 / 1 / – / – | Adapted · charged ranged cast without Soaked |
| Riptide Step · `hydromancerRiptideStep` | Ride a short current forward, leaving a slowing wake and bursting around your arrival. | 9 / 13 / 6 / – / – / – | Adapted · dash without wake |
| Mending Current · `hydromancerMendingCurrent` | Send a restorative current through yourself, nearby allied players and their summons, healing more strongly when fully charged. | 0 / 18 / 7 / 1 / – / – | Adapted · party and summon heal |
| Bubble Ward · `hydromancerBubbleWard` | Wrap yourself, nearby allied players and their summons in a pressure ward that absorbs flat damage from each hit. Absorption scales with charge and Level; duration gains +1 second every 10 levels. | 0 / 17 / 8 / 1 / – / – | Adapted · party and summon flat absorption |
| Summon Reef Golem · `waveriderSummonReefGolem` | Call a durable frontline construct with heavy melee attacks. When destroyed, it breaks into two weaker Reef Golems that cannot split again. Use again to dismiss the group. This pact excludes the other Waverider summon. Evolves at Mastery 1, 5, 10, 20, and 50. | 0 / 25 / 22 / – / – / – | Adapted · construct splits on death |

## Waverider · Sunken

| Core | 2D behavior | Damage / cost / cd / hold / charges / drain | 3D status |
|---|---|---|---|
| Abyssal Torrent · `hydromancerWaterTorrent` | Drive dark-blue water through a cone ahead. Sustained hits build shared Depth and leave a pressure burn. Hold to charge a wider, harder strike. Sunken starts with 28% less damage. Damaging Sunken skills build Depth over 20 seconds, shared between targets. Five seconds without a qualifying hit resets Depth; each pressure burn lasts up to three seconds after its last source hit. | 13 / 10 / 1.8 / 1 / – / – | Partial morph. Shared action · charged ranged cast without Soaked |
| Undercurrent Slip · `hydromancerRiptideStep` | Slip along passable ground in a trail of midnight water and release a water strike on arrival. Damaging contacts renew pressure; walls stop your movement. Sunken starts with 28% less damage. Damaging Sunken skills build Depth over 20 seconds, shared between targets. Five seconds without a qualifying hit resets Depth; each pressure burn lasts up to three seconds after its last source hit. | 9 / 13 / 6 / – / – / – | Partial morph. Shared action · dash without wake |
| Stillwater Mend · `hydromancerMendingCurrent` | Draw restorative deep water around yourself and nearby allies. Keeps Mending Current’s healing; healing does not generate Depth. | 0 / 18 / 7 / 1 / – / – | Partial morph. Shared action · party and summon heal |
| Pressure Shell · `hydromancerBubbleWard` | Enclose yourself in deep-water pressure, retaining Bubble Ward’s protection. A short defensive pause does not immediately lose built Depth. | 0 / 17 / 8 / 1 / – / – | Partial morph. Shared action · party and summon flat absorption |
| Summon Sunken Reef Golem · `waveriderSummonReefGolem` | Call a durable frontline construct with heavy melee attacks. When destroyed, it breaks into two weaker Reef Golems that cannot split again. Use again to dismiss the group. This pact excludes the other Waverider summon. Evolves at Mastery 1, 5, 10, 20, and 50. Offensive hits apply or refresh a non-stacking abyssal pressure burn. | 0 / 25 / 22 / – / – / – | Partial morph. Shared action · construct splits on death |

## Waverider · Cryomancer

| Core | 2D behavior | Damage / cost / cd / hold / charges / drain | 3D status |
|---|---|---|---|
| Frost Beam · `hydromancerWaterTorrent` | Hold to channel a frost beam that slows enemies and builds Chill. It locks onto the nearest visible enemy and switches targets if it loses that lock. Steer it with directional input, or let go of the direction to resume auto-aim. | 13 / 4 / 1.35 / – / 1 / 7 | Partial morph. Shared action · charged ranged cast without Soaked |
| Glacial Glide · `hydromancerRiptideStep` | Glide forward over passable ground and leave a short frost patch at your departure. Crossed enemies and foes standing in the patch build Chill; solid walls stop the glide. | 9 / 13 / 6 / – / 1 / – | Partial morph. Shared action · dash without wake |
| Restorative Rime · `hydromancerMendingCurrent` | Send restorative frost through yourself, nearby allied players and their summons. Restore health, clear movement slows and accumulated elite frost, then grant a modest two-second ice ward. Does not cleanse poison or fire. | 0 / 17 / 7 / – / 1 / – | Partial morph. Shared action · party and summon heal |
| Crystal Aegis · `hydromancerBubbleWard` | Wrap yourself, nearby allied players and their summons in crystal armor for four seconds, reducing incoming damage by 24% before bonuses. This protects allies without freezing nearby enemies for free. | 0 / 16 / 8 / – / 1 / – | Partial morph. Shared action · party and summon flat absorption |
| Summon Glacial Reef Golem · `waveriderSummonReefGolem` | Call a durable frontline construct with heavy melee attacks. When destroyed, it breaks into two weaker Reef Golems that cannot split again. Use again to dismiss the group. This pact excludes the other Waverider summon. Evolves at Mastery 1, 5, 10, 20, and 50. Offensive hits chill and slow enemies. | 0 / 25 / 22 / – / – / – | Partial morph. Shared action · construct splits on death |

## Gravecaller · None

| Core | 2D behavior | Damage / cost / cd / hold / charges / drain | 3D status |
|---|---|---|---|
| Raise the Bound Dead · `summonLich` | Raise a skeletal henchman whose attacks steal 4% of actual damage as health for you, before bonuses. Commander raises three; mastery unlocks specter and lesser goliath forms. All summons share their healing limit. Use again to dismiss the group. | 0 / 18 / 12 / – / – / – | Adapted · life-stealing summon |
| Necrotic Bolt · `graveSpark` | Fire a fast necrotic orb toward your aim. Direct impacts steal life from damage actually dealt. | 15 / 6 / 0.55 / 1 / – / – | Adapted · charged drain |
| Ghostwalk · `gravecallerGhostwalk` | Glide through enemy bodies, leaving a spectral wake. Crossed enemies are Haunted and take stronger spirit hits. | 0 / 13 / 6 / – / – / – | Adapted · protected dash and vulnerability |
| Funeral Urn · `gravecallerFuneralUrn` | Throw a funerary vessel. After it shatters, four bound grave wisps seek nearby foes for three seconds. | 8 / 17 / 7 / – / – / – | Adapted · seeking wisps or weakening field |
| Soul Siphon · `soulSiphon` | Drain nearby enemies with a short necrotic pulse. Direct damage steals life within your shared healing limit. | 12 / 18 / 7.2 / 1 / – / – | Adapted · area drain with shared healing limit |

## Gravecaller · Acolyte

| Core | 2D behavior | Damage / cost / cd / hold / charges / drain | 3D status |
|---|---|---|---|
| Raise Specter · `summonLich` | Raise a melee specter with a spectral sickle. Primary strikes steal 8% of actual damage as health for you before bonuses, and heal nearby allies for 8%. Commander raises three. All summons share a 1% maximum-health-per-second healing limit. Use again to dismiss the group. | 0 / 18 / 12 / – / 1 / – | Partial morph. Shared action · life-stealing summon |
| Necrotic Bolt · `graveSpark` | Fire an aimed single-target projectile. Acolyte · Soulbound. Gather or consume Soul Fragments for spirit rites. Direct hits steal life from damage actually dealt; secondary effects do not heal. | 15 / 6 / 0.55 / 1 / 1 / – | Partial morph. Shared action · charged drain |
| Ghostwalk · `gravecallerGhostwalk` | Surge forward along passable ground. Acolyte · Soulbound. Gather or consume Soul Fragments for spirit rites.  | 0 / 13 / 6 / – / 1 / – | Partial morph. Shared action · protected dash and vulnerability |
| Funeral Urn · `gravecallerFuneralUrn` | Throw a spectral urn a medium distance along your aim. It shatters into three ghosts that seek nearby visible enemies, each striking up to four times before fading after four seconds. Throw more urns to overlap their spirits. Ghost attacks briefly weaken enemies; this skill does not heal you. | 8 / 9 / 0.85 / – / 1 / – | Partial morph. Shared action · seeking wisps or weakening field |
| Soul Siphon · `soulSiphon` | Cast a six-second soul-fire circle that slows enemies and refreshes a five-second Soul Burn. Casting heals you and nearby allies for 3% maximum health before bonuses; Soul Fragments increase this, up to 8%. Pay Spirit once; 12-second cooldown. | 12 / 18 / 12 / – / 1 / – | Partial morph. Shared action · area drain with shared healing limit |

## Gravecaller · Deathknight

| Core | 2D behavior | Damage / cost / cd / hold / charges / drain | 3D status |
|---|---|---|---|
| Raise Lesser Goliath Knight · `summonLich` | Raise a sturdy undead footsoldier with a cleaver and buckler. Primary strikes steal 4% of actual damage as health for you, before bonuses. It cleaves forward foes and draws attention; every third strike staggers lesser foes. Cleave damage does not heal. Commander raises three; all summons share their healing limit. Use again to dismiss. | 0 / 18 / 12 / – / 1 / – | Partial morph. Shared action · life-stealing summon |
| Necrotic Bolt · `graveSpark` | Cut nearby enemies with a spectral reaping blade. Three spaced close hits cause a Death Sentence strike. Direct hits retain Necrotic Bolt’s lifesteal. | 15 / 7 / 0.75 / 1 / 1 / – | Partial morph. Shared action · charged drain |
| Ghostwalk · `gravecallerGhostwalk` | Advance in spectral armour, cutting enemies along the route and gaining a short bone ward. | 0 / 13 / 7 / – / 1 / – | Partial morph. Shared action · protected dash and vulnerability |
| Funeral Urn · `gravecallerFuneralUrn` | Plant a bone standard nearby. Its deathly ground weakens enemies and builds Death Sentence through repeated pressure. Taunts visible nearby non-boss enemies. Taunting progression increases reach and duration. Committed attacks still finish; leaving range or falling ends the challenge. | 8 / 19 / 9 / – / 1 / – | Partial morph. Shared action · seeking wisps or weakening field |
| Soul Siphon · `soulSiphon` | Hold a close circle of grasping bone and death magic. It weakens enemies and retains the existing capped Soul Siphon lifesteal; release or dodge to stop. | 12 / 3 / 0 / – / 1 / 11 | Partial morph. Shared action · area drain with shared healing limit |

## Lightbringer · None

| Core | 2D behavior | Damage / cost / cd / hold / charges / drain | 3D status |
|---|---|---|---|
| Dawncarver · `lightbringerDawncarver` | Channel a 3-second steerable radiant beam with no cooldown. Drains Spirit while active; mastery reduces the cost. Available Lumens are consumed to increase width, reach, and damage. | 8 / 5 / 0 / – / – / 18 | Adapted · beam or melee with partial Lumen generation |
| Dawnstep · `lightbringerDawnstep` | Surge along a clear radiant path. Crossed enemies receive Halo Brand; solid geometry stops the surge. | 4 / 13 / 7 / – / – / – | Adapted · dash without branding |
| Wayfarer Aid · `wayfarerAid` | Restore a small share of missing health to nearby party members. Any class can learn it. | 0 / 14 / 10 / – / – / – | Missing · missing-health heal |
| Gleam Bolt · `lightbringerGleamBolt` | Fire a quick radiant bolt. Every few successful hits generate a Lumen; branded targets count faster. | 8 / 5 / 0.95 / – / – / – | Adapted · projectile or melee with partial Lumen generation |

## Lightbringer · Sunscorched

| Core | 2D behavior | Damage / cost / cd / hold / charges / drain | 3D status |
|---|---|---|---|
| Dawncarver · `lightbringerDawncarver` | Hold an aimed channel; release or dodge to stop. Sunscorched · Burning. Inflict a capped damage-over-time burn. Each tick applies reduced damage; channel payments continue while held. | 8 / 3 / 0 / – / 1 / 12 | Partial morph. Shared action · beam or melee with partial Lumen generation |
| Dawnstep · `lightbringerDawnstep` | Surge forward along passable ground. Sunscorched · Burning. Inflict a capped damage-over-time burn.  | 4 / 13 / 7 / – / 1 / – | Partial morph. Shared action · dash without branding |
| Wayfarer Aid · `wayfarerAid` | Restore a small share of missing health to nearby party members. Any class can learn it. | 0 / 14 / 10 / – / – / – | Partial morph. Shared action · missing-health heal |
| Gleam Bolt · `lightbringerGleamBolt` | Fire an aimed single-target projectile. Sunscorched · Burning. Inflict a capped damage-over-time burn.  | 8 / 5 / 0.95 / – / 1 / – | Partial morph. Shared action · projectile or melee with partial Lumen generation |

## Lightbringer · Dawnblade

| Core | 2D behavior | Damage / cost / cd / hold / charges / drain | 3D status |
|---|---|---|---|
| Dawncarver · `lightbringerDawncarver` | Sweep a short magical weapon arc. Dawnblade · Revealed. Successive close strikes amplify the third hit.  | 8 / 5 / 6 / 0.95 / 1 / – | Partial morph. Shared action · beam or melee with partial Lumen generation |
| Dawnstep · `lightbringerDawnstep` | Surge forward along passable ground. Dawnblade · Revealed. A short hard-light parry protects against the next hit.  | 4 / 13 / 7 / – / 2 / – | Partial morph. Shared action · dash without branding |
| Wayfarer Aid · `wayfarerAid` | Restore a small share of missing health to nearby party members. Any class can learn it. | 0 / 14 / 10 / – / – / – | Partial morph. Shared action · missing-health heal |
| Gleam Bolt · `lightbringerGleamBolt` | Sweep a short magical weapon arc. Dawnblade · Revealed. Movement attacks prime hard-light parries and short-range blade combos.  | 8 / 5 / 0.95 / 0.95 / 1 / – | Partial morph. Shared action · projectile or melee with partial Lumen generation |
