# RUNALIS engineering quality register

## Runalis 2D · Ashen Orchard surface and streamed quest scenery

- A fresh arrival from spawn reproduced all seven mutually exclusive Orchard aftermath props at once. The resident set had changed while the cached quest revision stayed equal. Activating a new set now invalidates the POI projection. Repeated stationary updates still use the cached revision.
- The region layered a second farmhouse on the cellar, placed the infirmary over the sluice, and shared positions between the engineer and a bone pile and between a brazier and a campfire. The farm track, clinic, household, garden, lower rows and millrace now have separate approaches. The Nav Stone, both descent anchors, quest IDs, encounters and gatherable identities remain intact.
- `verify-orchard-surface.mjs` covers arrival before and after the sluice clue, nine residents, twelve investigations, 36 interaction approaches, walks through four routes with contacts in both control modes and individual return visits for all seven outcomes. The Orchard browser check now reports to the surface engineer after the cellar reload and exit. It previously opened that dialogue and immediately asserted it was closed, then looked for the underground NPC on the surface.
- A follower stalled beyond the millrace during development. Moving the bend around the buildings reduced maximum separation on the irrigation walk from 176 to 55 world units. The old farmhouse and Bellwade follower waypoints intersected solid walls on the prior commit as well. The test now takes the open approaches to both doors and includes the west farm track.
- The full Act I accessibility sweep also reports 12 locations around Lastwatch, Thornroot and Steamhall on the parent commit. None are in the Orchard. The historical `verify-echoryn.mjs` comparison still lacks `docs/echoryn-reconstruction/content-before.json`. The current surface checks are independent of that snapshot.

## Runalis 2D · Elite identification and attack visibility

- Source review found an actor-space ring and two triangles driven by the primary modifier. Earlier enemies also emitted periodic circular markers. The new presentation reads up to three distinct modifier IDs from the live enemy, including legacy single-modifier records. The classic view projects the same moving forms. The existing dungeon puzzle pulse has a separate name.
- The perspective ground painter used a derived world. Host encounter hazards are keyed by the original world, so the derived object could miss their state. Both perspective cameras now use that original world and the existing guest presentation. Raised shields follow the committed guard direction. Waller constructs use the surviving collision segments. Damage, warning clocks, guard, healing, cooldowns and drops remain simulation-owned.
- The new geometry test checks all eight current and ten legacy effects for motion and depth, plus stacked IDs, cleanup, directional guard and gaps. The Edge check covers both views, identification at 530 world units, nearby elite packs and 24 simulated presentation phases including follow-up attacks. Deriving the visuals from the guest payload was tested locally. A separate live multiplayer session was not exercised.
- The hazard and defense suites initially reproduced failures on the previous commit. Their fixtures assumed a fixed hotbar key and a newly selectable Lightbringer. Using the block input and a legacy character fixture restored those checks. Fifteen hazard and ten defense groups passed along with the hazard browser, classic visual cues, field guide, third-person and shoulder visibility checks. Combat areas still communicate the affected ground independently of the creature's visual identity.

## Runalis 2D · Dungeon runs, encounters and Lastwatch

- Source review found that encounter detection used the combat viewport, including its margin. The new acquisition and pursuit bounds scale about each target by three. Sight, damage checks, attack reach and encounter gates remain separate. Veyreign bats use the same multiplier on their own approach radius.
- New expeditions store the host's seed. A fresh visit after clearing a repeatable site can roll a new route immediately. Backtracking, saves, retries, legacy layouts and story-locked encounters retain continuity. Seeded halls, branches and optional rooms vary around protected objectives. One hundred sampled combat floors across eleven sites had distinct passability layouts within each site. The expedition test also compares the first run at each site with a save round trip. This sample does not prove infinite uniqueness.
- The boss presentation test samples 66 basic and special attack sequences and checks recovery timing and world-space effect paths. Boss and vault staging uses clear floor inlays and overhead architecture. Browser samples covered the Foreman and Malakar. Visual review has not covered every enemy, phase and viewing angle.
- Reproduced a missed crypt entrance on its own solid foundation and an offscreen reticle with a compressed camera. The perspective views now share the last displayed aim between prompts and actions, extend reach by 22 world units and trace to a solid target's near tile edge. Classic range stays at 50 before object radius. The first west-door route test with character contacts also found the Relief Sister in one lane. Moving her north cleared both lanes.
- Passing contracts include reticle selection, enemy visibility and pursuit, solo and co-op boss rewards, retry and floor progression, camera stability, Root & Retort recovery, both gate collisions, vault reload and split-screen crypt entry. See [the art record](LASTWATCH_PIXEL_ART.md). The Iron Mire test now checks the gold wallet used by ash coin rewards.
- Two historical fixtures were absent from this checkout. Separate local comparisons used the preceding revision's 63 protected Orrakai records and Malakar's stored pre-multiplier health. Both passed. The broad Act I flood fill still reports inaccessible objects including the gated fort and Steamhall on both revisions. That check starts with gates closed. The separate Lastwatch browser test opens the gates and traverses the crypts.

## Runalis 2D · Forest camera movement

- Reproduced a separate shoulder camera problem after the combat and wall fixes. The shoulder, arm and corner probes still queried walking collision for Echoryn trunks, streamed pines and willows, and the impassable tiles between trees in dense woods. At 60 Hz an otherwise identical walk, strafe and orbit differed from open ground by up to 140.27 units of camera distance and 35.98 degrees of pitch.
- Camera clearance now ignores those trees and woodland boundaries. Terrain, buildings, doors, the continental border and encounter barriers keep their collision checks. Walking and spell paths still use the original tree rules. The view fades a tree as a unit using a fixed pixel pattern across trunk, roots and canopy. The shadow pass keeps the tree. Streamed continental pines now have a visible model at their collision location.
- In tools/verify-camera-stability.mjs the wooded and open routes now give matching camera frames at 30, 60 and 120 Hz, including a wall behind trees. Separate checks cover forest edges, overlapping obstacles, movement and spell blocking. The browser visibility test measured 8,800 changed pixels ahead, 4,403 alongside and 5 behind in an 8,800-pixel sample. Six rendered views around an oak in Hollow Bell Thicket held distance at 180 and pitch at 0.239 radians. These checks do not establish comfort on every path. A solid wall can still require a quick camera adjustment.

## Runalis 2D · Third-person camera stability

- Reproduced camera motion with a stationary player on 30730e6. A passing summon or opponent could add 0.43 radians of pitch and shorten camera distance by 12%. The camera also changed zoom during hit stop, tilted during heavy charge, and shifted its framing on acquiring or losing a lock. These automatic changes are removed. Lock rotation has a speed limit in third person, while targeting still uses the opponent's current coordinates.
- Horizontal following, ground height and wheel zoom ease separately. The shoulder moves in toward the body alongside masonry. The camera checks a short distance ahead when strafing or turning, and returns gradually through gaps. A sweep from the true body still overrides smoothing immediately if necessary to prevent wall clipping. The lens remains fixed. First-person and classic controls are unchanged.
- Deterministic before/after runs in tools/verify-camera-stability.mjs at 60 Hz measured stationary pitch excursion of 24.63 degrees falling to zero, peak range change in a single frame at a test corner from 64.69 to 10.62 world units, and brief reopening through gaps from 46.41 to 2.14 units. The same scenarios pass at 30 and 120 Hz. The fixture also exercises terrain, abrupt reversals, wheel zoom, near-wall limits, lock-on, teleporting and F7 return.
- Browser review included a dungeon side wall, backing into masonry, a nearby attacker, shoulder visibility, orbit input, F6/F7, world transitions and 106 base casts. A first pass filled too much of the screen with the player at minimum clearance. Raising the eye in close quarters kept more of the opponent in frame. A suddenly blocked camera can still move sharply, and a nearby body can briefly obscure the player. These checks do not cover every terrain and enemy arrangement.

## Runalis 2D · Actor damage, movement and defeat · 2026-12-23

- Source review found that defeated summons left the active list immediately, while the enemy removal countdown consumes a fixed amount per update. Neither lifetime is suitable for playing an entire fall. A transient list per world now holds the last visible pose independently of gameplay removal. It expires after 0.86 to 1.4 seconds, checks for revival and area changes, and holds at most 64 entries. Equipment dismissal and timeout alone do not trigger a defeat. Malakar retains his encounter sequence.
- The renderers sample the same underlying actor when projecting into a camera. Native dungeon and vampire hit and death strips retain their clocks. Other falls use the actor's existing pixel art with a ground contour, buckling legs, scattering fragments or a spirit dissolve. Player hit and fall poses include hands, head and equipped gear. The first-person eye lowers on death. The defeat screen still blocks input immediately and observes the original countdown. Static noncombatants have no new combat actions.
- Browser inspection exposed a clipped cloak in the first Deathknight fall, a missing hand strike on Lastwatch's lesser risen, and travel poses missing on older bosses. Rechecked after changing the pivot, adding the reach and sampling displacement. The new browser fixture checks 76 summon, enemy and boss variants, including Castle Veyreign's bandit alias, plus the player's fall in all three cameras. Checks exercise rendered differences and visibility, not every loadout or every network condition. The simulation fixture covers removal, dismissal, revival, map change and projected boss frames at 30, 60 and 120 updates per second.
- The existing animation, creature frame, summon evolution, Gravecaller, Lastwatch, Bellwade, bat, camera and defeat screen checks passed. The positioning browser fixture now levels combat as its Node counterpart does. Both bat fixtures wait for image decoding. The human identity fixture passed 72 cases in a local copy with a document event stub and redirected output.
- The older enemy overhaul fixture needs missing roster snapshots. Rebuilt them locally against 2d97dfc and verified identical IDs, kinds and combat fields for 4,284 enemies in 44 worlds. Both versions include the bandit alias outside the fixture's expected list. Including that alias in the comparison exposed the same collectible drop assertion failure on both versions. No changes to loot rules. A separate online guest session and a complete campaign were not tested.

## Runalis 2D · Creature gait and attack frames · 2026-12-23

- Source review found that both perspective cameras passed copies into animation code keyed by the original actor. Those copies lost the summon stride, enemy movement history and enemy attack phase. Camera poses now reference their simulation actor for timing, with facing and strike direction transformed into view space. Enlarged the pose area for tall Greater Lich forms.
- Nine pixel art sequences each contain eight travel and eight attack frames. The allied wolf, mini-demon, basic Thornling, unequipped skeleton servant, Lich, Ghostly Specter and Goliath Deathknight use these strips. Wolves, sword and shield skeletons and wraiths use them on the enemy side. Equipped servants keep the body with fitted gear anchors. The Specter's old lantern was part of its painted sprites. All five mastery sizes now cast empty-handed. The five sheets whose column counts changed use the Pages release in their requests.
- No strike timing, damage, movement speed, save, or mastery changes. Preparation samples the end of a summon cooldown in range. A hit starts the contact frame and recovery. An immediate first attack goes straight to contact. The camera and movement tests check both orientations, rotation, travel at 30/60/120 updates per second, planted stops, recall and attack release.
- Browser checks covered 1,312 renders, all eight glide frames in both perspective views, 360 Gravecaller cases, the two Petalknight groups, gear and morphs. The enemy combat check passed for 15 archetypes, 8 bosses and 8 elite types with video recording disabled. The historical Petalknight comparison file is absent, so the same four checks ran against the pre-change gardenRecovery.js at 7f1675e. Review in Orrakai caught bright accent pixels along the mini-demon's wings. Limiting the accent to bright embers restored the violet wing shading.

## Runalis 2D · F7 first-person view · 2026-12-23

- F7 toggles the solo perspective camera between eye level and the previous view. F6 still selects classic or shoulder. The editor retains F7 for playtesting. The mode stays in camera state for the session and follows area changes. Combat ranges, targeting, progression and saves are unchanged.
- Eye height follows the terrain. The camera stays inside the player collision circle during travel and sweeps for clearance when pulling back for a nearby speaker. The first-person hand uses equipped art, attack timing and combat readiness. Spell fragments close to the eye fade independently of the world and actors.
- Browser review of Orrakai reproduced a visible seam above the skyline at maximum upward pitch. Extending the panorama to the top of the view removed it on repeat inspection. Review included the South Gate, shop lane, Mael, guarding, a blade swing, a bow, a staff and a focus.
- Passing checks in verify-orbit-camera.mjs and verify-third-person.cjs cover F6 and F7 transitions, key repeat, lock, strafing, wall clearance, dialogue, shoulder zoom, dungeon combat and overworld transfer. The visibility test measures the enemy and hand during a charge. The 106-cast browser suite also passed with `node tools/verify-third-person-skills.cjs --first-person`. That run checks casting and rendering, without a visual review of every animation.

## Runalis 2D · Travel formation and Orrakai access · 2026-12-23

- The shoulder formation previously placed the first pair slightly ahead of the player. Unengaged companions now trail the camera in two files, closing to a single file where walls restrict the route. Aggro or a target lock brings the group back to close support. Individual attack, support and healing behavior still takes priority. No actor visibility toggle or save field was added.
- Root & Retort had one open row between the shop and the south wall. Moving its frontage back a tile and moving the wagon and cargo to the east yard opens two rows. The stairs, downstairs arrival and alchemist are unchanged. Browser review facing west showed a cutaway through the shop. Keeping the town's solid side walls in the camera pass fixed that view.
- Mael stands at the east edge of the South Gate approach except during his scheduled story scenes. Mara, the town watch, the journal and the tracked objective have matching directions. The South Gate approach and the two paved routes from the shop were traversed with actor and prop contacts enabled.
- Passing checks cover summon positioning, recovery, movement, combat response and regrouping, the shop and upstairs transitions, gate and street rendering, story NPC conversations, saved positions and the Mercy quest flow with 43 save/load checkpoints. The historical verify-orrakai.mjs check cannot start without docs/orrakai-reconstruction/content-before.json. A separate comparison against 1e93e40 found the same 126 object identities and the same reachable set with the workshop door closed.

## Runalis 2D · Overworld relief, strongholds and spell geometry · 2026-12-23

- Source review found walking collision in ranged targeting, projectiles and channel traces. The ranged path now allows water, ravines and low fixtures while retaining tall cover, terrain and barriers. Skill ranges, costs, movement rules for water and travel IDs are unchanged. The river test checks target lock and actual damage with Grave Spark, Murmuring Host, Thorn Lash and Water Torrent against water and wall controls. Riverbank screenshots showed sharp bends at the shoreline when the flight path used a fixed water height. Interpolating across both banks removed the bends. The regression checks continuity at each pixel and distinguishes a bench or crate from tall cover.
- The shoulder renderer samples one triangulated surface for terrain, actor feet and camera height. The outdoor visibility cutoff increased from 1,120 to 1,840 world pixels. The high ground at Castle Veyreign, stairs, rock, banks, bridge edges and ravines have distinct heights. Closed field buildings extend their collision behind the court with clearance for roads, actors and travel.
- Landmark checks cover 21 portals, 116 discoveries and 98 authored locations. The plan includes 111 field structures and 128 compound elements. Castle Veyreign and Last Dawn Keep use their existing wall, tower, court and descent plans. Browser review covered both approaches and halls. A steep approach under the Last Dawn gate reproduced stone covering the lower screen. Repeating the view with the camera constrained by the arches showed the player and the passage. The clearance test samples both directions on five arches.
- Third-person effects use solid geometry. Painted animation colours and outlines drive closed volumes for effects without a dedicated mesh. Ground warnings keep their original footprints. The simulation counts down remaining lifetime while increasing age. Converting this to full duration in the renderer keeps the second half of a throw or beam visible. No change to the game clock.
- Passing checks include 106 base casts, Host, Urn flight and landing, late Water Torrent and Thorn Lash reach, Petal Storm, the foreground and crowd checks, camera recovery, lock and movement, F6 and world transitions. The camera can still show physical occlusion by other actors. These checks sample representative views and do not establish visual quality for every morph, encounter or angle.

## Runalis 2D · Shoulder camera, actor visibility and spell depth · 2026-12-23

- Source review found a minimum boom distance greater than the width of several dungeon corridors, wall fragments discarded in front of the camera and an actor cutoff based on player depth. The camera now sweeps from the current player position through the shoulder offset and movement lag. It compresses immediately and eases out. Indoor masonry remains solid. The visible floor and actor bounds account for steep pitch.
- Browser reproduction in a narrow test room showed missing floor corners and a flattened player with only 13 world pixels of wall clearance. Rechecking the same view after adjusting the frustum and foot-anchored actor orientation showed a continuous floor and a visible player. Physical wall and body occlusion still applies.
- Character atlases can grow beyond one page. Live unregistered enemy variants can use a base model in shoulder view. Hidden encounter controllers stay hidden. Ground warnings and translucent effects no longer write actor depth. Charge feedback uses a narrow meter and an open hand arc.
- Removed the skill-name matching that added unrelated crystals and spikes. Channels follow the current aim and range in world space. Gravecaller spirits and the pot use the Acolyte pixel frames and palettes. Petal Storm follows its owner and uses the original animation's petal trajectories. Other releases, impacts and shots can reuse their painted frames on curved surfaces. Flat terrain warnings retain the gameplay footprint. No changes to damage, timing, saves or unlocks.
- Passing checks include the camera corner sweep at three pitch settings, action commitment, enemy visibility and respawn, Acolyte Host and Urn, Fae channel, Frost Beam and the browser tests for 106 base casts, live shoulder controls, dungeon and overworld travel, F6, a 104-enemy scene, charged foreground visibility and targeted spell geometry. Cast coverage verifies finite geometry, not visual approval of every morph.
- Baseline comparison on 736fc9f reproduced the same failures in verify-acolyte-urn-input.mjs line 33, verify-petal-storm.mjs line 34 and verify-thornbinder-forms.mjs line 131. verify-petalknight-art.mjs requires an absent October backup in both revisions. No gameplay changes were made to satisfy these checks.
- The npm build passed. The engineering gate passed 15 checks and timed out on the repository audit after 120 seconds. Running that same audit separately without the gate timeout succeeded with 1,074 scripts parsed and no syntax failures.

## Runalis 2D · Veyreign, dialogue and world depth · 2026-12-22

The shoulder view now frames nearby NPCs during conversations. The speaker stays in the scene with subtitles at the bottom and live choices beside them. Canvas painting and hit testing use the same wrapped rows. History, controller input, quest choices and services still go through the existing dialogue runtime. Mobile uses scrollable native controls over the scene. The camera returns to its prior bearing on exit.

- Restored the custom head atlas, frame metadata and head renderer from c1b4952, before the December 22 face changes. The fitted gear, body layers and directional animation work remain.
- Added world-space wagon wheels, canvas and shafts, signs, posts, gates, tree trunks, folded foliage, furnishings, ferry and landmark structures. Landmark entrances have recessed front bays, separate rear elevations and side walls. Smaller effects, foliage details and unmapped props can still use fixed intersecting art planes. Animated actors remain directional pixel sprites.
- Castle Veyreign uses its own floor materials, vaulted entrances, windows, candles, carpets and hanging fixtures. Each floor gets its own furnishings. The banquet tables, ossuary, bells, reliquaries, blood seals and throne follow the authored rooms. The new discovery labels replace stale locations from the generator. The boss keeps his damage shapes and safe gaps. His charges and the bats now use the movement solver.
- Weapon wrist, body and trail timing share the active hit window. A light slash, charged overhead attack, thrust, bow release and spell each have distinct body motion. Spell meshes use depth testing without masking the far side of a translucent effect. Warning areas and fine pixel detail still use projected artwork. The shoulder view no longer fades summons. An ephemeral spatial index separates nearby actors and solid props and tests projectile cover. Deliberate teleports, network simulation, cinematics, small details and extreme camera positions remain separate cases.
- Checks cover 106 base ability casts with finite geometry on three axes, shared hand poses, evasion and commitment, camera return, party spacing, dash and projectile contacts, castle progression, the two boss forms, companion recovery, landmark access and the engineering foundation. Browser review included a Veyreign reply, an Orrakai conversation and oblique views of the landmark entrances. The legacy head-fit checks used a temporary DOM event stub. The continent accessibility sweep tests the underlying map. It does not simulate every party formation or placement of movable props.

## Runalis 2D · Solo shoulder camera and combat · 2026-12-22

Single-player exploration now uses an orbit camera with a slightly elevated right shoulder position. F6 changes between perspective and classic for the current session. WASD moves, the arrows or a held right mouse drag turn, F4 toggles mouse capture, and the wheel adjusts distance. L or the middle button toggles target lock with default bindings. Right mouse also guards by default. Alt evades in the movement direction, or steps back while stationary in the shoulder view. Co-op, arena PvP, editor modes and specific scripted sequences use the classic presentation. Missing WebGL falls back to classic. The two views share character progress, world streaming, entrances, interaction ranges, collision data and save formats.

- The perspective pass reuses the existing actors, attack strips, equipment and creature artwork. Terrain, buildings, walls, stairs and roofs are depth tested. Characters and many details are upright pixel sprites. Light and contact shadows anchor them. Moving the camera hides intervening scenery and fades followers across the aim line. The walk cycle follows distance moved. The body, held equipment and guard use camera-relative poses.
- Casts, channels and charges exclude basic and heavy attacks. A successful spell can cancel an unreleased weapon charge. A committed swing finishes before a new cast can start. Existing projectiles, ongoing ground effects and summons keep ticking. Shoulder view adds a collision-checked step to light melee strikes and a late dodge buffer. Fixed an existing due-east or due-west lunge acquiring southward displacement when the aim Y component was zero.
- Automated checks cover camera bearing, damping, wall recovery, lock loss, summon sightlines, weapon commitment and opposite input order. The browser smoke uses an isolated character and tests a dungeon and streamed terrain. The ability sweep exercises base casts with the needed gear, bloodline, class and resource state, including archived Lightbringer skills. It checks the first and tenth simulation frames with a moving aim input. It does not verify every visual frame, skill morph, boss phase, device or camera position.
- The catalogue tests now identify the Rosebound Codex as a stowable grimoire with a projectile attack. The ignored heavy attack reference was missing locally. For this run it was generated from the unchanged dfb1b0f combat modules for 73 melee weapons at three levels. The separate legacy combat overhaul suite still expects Block in the fifth slot of a cleared modern hotbar. The identical failure at line 48 reproduces on dfb1b0f. No hotbar migration or ability ownership rule changed here.

## Runalis 2D · Equipment, walkable landmarks and companion recovery · 2026-12-22

The straight camera and movement axes from `3db1d69` remain. The six refreshed player combat strips retain identical alpha masks to that release, checked pixel by pixel. Updated art covers melee arm parts, faction weapons, garments, charms and valuables. Existing named equipment keeps its authored models. Related items can share a base illustration. Inventory and loot now resolve the same sprite.

- The item test rendered 438 drops and their matching inventory references. It checked the grip for 114 weapons in both orientations. The wardrobe test rendered 117,772 cases using 178 wearables, both bodies, up to four hair styles, four directions and thirteen poses. It also checked mixed kits, upgraded copies and free-hand shields. These are automated checks of registration, visibility and silhouette. Visual review sampled outfits and locations.
- The landmark survey covers 21 entrances, 116 discoveries and 98 authored locations. Existing compounds keep their own geometry. The 111 additional buildings have 1,270 collision sections. Field structures reveal the interior when a player enters. Dungeon approaches lead through a forecourt to the existing travel interaction. The Severed Causeway shrine uses the bridge deck. Tests cover wall placement, roads, return points, entrances and 1,247 interaction targets across progression states.
- Adjusted the Bellwade and Saltwell road bends, clinic entry and a blocked Thornwood resource. Earned Lastwatch passage is restored on activation. When an outer formation cannot find visible floor, companions search near the owner. Summon tooltips separate the creature description from healing and combat scaling. The Lich tests use the current combat unlock and encounter mastery rules.
- An initial WebKit comparison reported a walking archer mismatch. A second WebKit run and a repeat of the unmodified Chromium and WebKit suite passed all 2,016 comparisons per engine. The first mismatch has no confirmed cause.

## Runalis 2D · Straight camera and overworld architecture · 2026-12-22

The follow-up to `8e50f51` restores the original screen axes for play, touch and aiming. The perspective pass and its inverse input transform have been removed. The earlier terrain cache, lighting, smaller trees, Steamhall approach and dungeon relief remain. The angled camera entry below describes the earlier release.

- The new sheets cover 18 building designs and 18 regional props. The 19 revised sprite sheets include base clothing, custom heads, enemies, bosses, summons and common items. The two locomotion sheets have identical alpha masks to `8e50f51`. The collar pixels are still registered to the original neck. Attack, bow, cast and equipment rigs retain their registration. The player reference file records the new reviewed clothing hashes.
- `node tools/verify-landmark-sites.mjs` checks the continental plan against 21 entrances, 116 discovery markers and 98 named locations. It checks footprints, approach clearance and existing entrance IDs. The plan adds 111 structures with 191 solid side sections. Authored compounds, staffed landings and working entrances such as Bellwade keep their own presentation. The western workyard location now follows its relocated discovery marker. The Gilded Granary leaves the purification landing and river free of farm buildings.
- The art audit found no structural errors in 3,947 cells. Pose, head fit, landscape, Orrakai, Steamhall, aim, return and persistence checks passed. Local browser review caught buildings on water and doorway conflicts at Mirror Grove, Iron Mire and the orchard. Existing map features and road lines now constrain the new foundations.
- Separate checks reproduced the same failures on the unmodified `8e50f51` tree. The continent walking test flags Pilgrim Road, Grave Road and Thornwood Trail. The access test flags 15 interactions in the Lastwatch, Thornwood, Bellwade and Steamhall areas. These checks include gated content. The roads check expects older Eastwatch notice wording and the summon positioning test fails a loadout assignment. The landmark coverage check does not establish end-to-end quest reachability.

## Runalis 2D · Angled camera, visibility and the Steamhall road · 2026-12-22

The second art pass started from `392f013` on `main`. The playable camera projects the ground and anchors upright figures at their feet. Movement, combat and the map retain world coordinates. The editor still uses its straight grid while editing.

- The first angled view skewed shop fronts and labels. Upright sprites, raised walls, screen-space announcements and inverse pointer coordinates now share one camera transform. `verify-world-view.mjs` exercises 150 points across six viewport sizes. The live aim browser test covered moving the camera under a stationary cursor, switching to a controller, dragging on touch and releasing charged attacks.
- A stationary 1100 × 700 crypt view repeatedly evicted the terrain it needed. In a local headless Edge run, median draw time was about 145 ms. Culling invisible corners and retaining up to 72 underlay chunks reduced the same sample to 5–7 ms. The underlay can now use up to 28.125 MiB per live dungeon. The separate wall cache still holds at most 20 chunks. Device frame rates can differ from these local draw timings.
- Ordinary dead ground used the cliff material, and drained interaction landings could keep a bridge flag. The renderer now distinguishes heath from crags and draws continuous stair runs only where the whole route crosses a cliff. The road sites share a single interactive hearth. Smaller, sparser canopies fade when an actor passes behind them.
- The surface gate moved from row 33 to row 8. Its old approach is still walkable, the marker follows the gate, and leaving the estate places the party on row 11. The legacy estate bounds and local hall coordinates remain unchanged. The Steamhall suites covered the toll, crossing, save and reload, crew travel, restoration, the harbour and all six residents.
- The new estate atlas contains 18 cutouts. The landscape browser check inspected 64 cutouts across both scenery atlases and exercised six dungeon themes. Character checks covered 1,024 movement poses, 312 attack images and 3,776 legendary equipment renders. Visual review included the market, South Gate, eastern woods, Orchard Infirmary, Pilgrim Crossing, Steamhall and dungeon rooms. Physical phones, every equipment combination and live network multiplayer remain unverified.

## Runalis 2D · Terrain, character layers and visibility · 2026-12-22

Local work on `main` from `c1b4952`. See the [visual audit](RUNALIS_VISUAL_AUDIT.md) for the scene list and reproduction steps.

- Rendered poses showed empty rows at the collar and belt where replacement armor meets the body. The renderer now fills only beneath those joins and lets the fitted leg sheets use their gait frames. In Edge, 1,024 walk and sprint samples passed the seam and moving-foot checks. Another 312 sword, bow and staff attack images contained a rendered actor. This is a sample of equipment and strikes, not a check of every animation.
- The taller South Gate initially hid the arrival position. The cutaway now follows nearby party members. The street test checks the gate draw count, foreground order, opening, spawn, three southern doors, four stair crossings and six lamp pairs. On small touch layouts the Block and Attack targets were too close. Moving the attack and skill group four pixels cleared 84 layouts in each of Chromium and WebKit.
- The new landscape test checks eight source images and 46 cutouts. The initial moving-camera comparison found small color changes in procedural light gradients. With cached falloff textures and reduced motion, six dungeon families produced identical pixels for the same world-space window across camera pans and after closing and reopening a floor tile. Static relief is capped at 20 chunks of 512 by 512 pixels per live dungeon. The terrain layer sits below unit markers, combat tells and objects.
- The art inventory inspected 3,947 cells across 233 sheets and found no structural errors. Three sheets have warnings for edge pixels or unused cells. Anatomy and attack timing still need visual review when new equipment ships. Legendary locomotion covered 3,776 renders across 58 items. Both hostile-walk browser runs covered 224 direction and body cases and five pursuit fixtures.
- In the headless Edge scene fixture a small repeating road fill on the viaduct stalled later canvas commands. Replacing that fill with an image crop and using aligned source rectangles outside dungeon bounds reduced the median draw call from about 48 to 8–12 ms at the South Gate and from about 26 to 4 ms in the crypt. These figures describe this local fixture only. Frame cadence on physical devices remains unmeasured.
- The engineering gate passed 16/16 and the Pages build validated 1,409 files. The opening, level, road, minimap and art-readability checks passed. Isolated level UI setup now dismisses the boot overlay when replacing the entry module. The opening check looks for the existing watchfire at the eastern fork, where an obsolete sign was expected.
- Five legacy failures reproduced on a clean archive of the same revision. The Orrakai, world-rebuild and humanoid checks require absent `content-before.json`, `quest-dependency-audit.json` and `roster-before.json` files respectively. World overhaul assumes 36 locations against 98. Continent roads matches the old wording of the Eastwatch warning. No reference data was synthesized. Physical devices and live remote multiplayer were outside these checks.

## Runalis 3D · Harbour, combat and route decisions · 2026-12-15

- Local Pages build `c6568e34e96ab118` on main at `833c7a5` with uncommitted work. Godot 4.5.1 pack SHA-256 `4ab496835faf9a11183327692fe578d1333f5d96f769475f233386f176046a61`. Build and engineering gate passed (16/16). Packaged Edge checks at / and /Runalis/ moved and saved a 2D hero, returned to the menu and detected no 3D requests during 2D play.
- Combat source findings fixed in this pack included overwritten channel movement, a fractional mastery swarm index and incorrect resource selection. Godot training and combat fixtures passed 228 casts, Flow, channel release, seed wounds, Petal Knight checks, charge, guard, dodge, contact, summons and support credit. Training also checked 121 branches, mastery coefficients and save rules. These tests do not prove every modifier or morph interaction.
- Campaign and atlas contracts passed, including both Tavin outcomes, refused and accepted terms and rejection of an ineligible listener. Edge expedition tests started at saved checkpoints through the root menu. With ROUTE={"verified":"trace","maera":"wardPlan"}, run verify-3d-expedition.mjs verified pilgrimCrossing. The party followed Ivo’s sketch through the service hatch, presented evidence, defeated Lysa and reported to Maera. With HERO=gravecaller and ROUTE={"echoryn":"lastwatch","aldaRusk":"listen","lich":"terms","lichTerms":"pact"}, run verify-3d-expedition.mjs aldaRusk mireHound. All five defenders fell before the route advanced. The 2D cull eligibility path and collector station mechanics are still missing.
- Harbour contracts cover costs, cargo rotation, staffed reports, consent and forced storage failure recovery. The two-character exchange fixture checks veto, approved swap, guest purchase and rejoin. Voyage starts from an advanced Lantern Bank save and checks group travel, registration, construction, vault, survey, manifest and delivery. The personal vault and saved local guest swap are narrower than 2D banking and trading. Remote guest ownership, physical pads, phones and separate-device play were not verified in this pass.

## Runalis 3D · Class progression · 2026-12-13

- Local Godot 4.5.1 Web package `f33104d5c0afdc44` based on `833c7a5` on main. Pack SHA-256 `754d38eb7ee3676b38954a6717029106a9b1c513f45c5930bfe4e822da2b000c`. No changes to the root runtime or 2D storage.
- Fixed a progression rejection reproduced by granting two million combat XP, buying a node and reloading. A valid XP remainder above level ten can be fractional. The validator now accepts finite remainders within the level. Also fixed an advanced-training navigation exception after spending a point. The list of nodes shadowed the menu callback.
- `verify-3d-training.mjs` checks purchases and saves for all 121 non-root class nodes, requirements, exclusive branches, expertise multipliers, per-character and per-skill morph thresholds, and invalid selections. The Godot fixture started 228 casts across six classes and twelve starting subclasses, including purchased abilities. It checks selected charge queues, blade counts and Petalknight burst, summons, armament and healing bounds. For teardown the test waits for Hallowed Blades tweens. Freeing a caster mid-flight in the accelerated fixture previously printed dummy-renderer material errors.
- Packaged Edge, isolated profiles. `verify-3d-morphs.mjs` used a seeded high-mastery Petalknight through the real menu, charged Thorn Lash, learned Briar-Touched and Thorn Lash Mastery, switched the individual skill to Fae, reloaded, verified form and node and pressed Q again. On the preceding `d46c803796abb80b` package, 2D startup, movement, slot creation, menu return and asset isolation passed at both mounts. Touch emulation at 844 × 390 passed creation, summoning, dialogue, guard while moving, door and rotation. `verify-3d-party.mjs` passed split-screen, summoning, simulated controllers, disconnection and keyboard exit. The creator and appearance checks passed for Petalknight, Sinful and Deathknight on that package and restored the original slot. The other nine paths passed on `0e591798f682d492`. The first test used the internal Sinner name instead of the displayed Sinful label. The test now selects the correct label.
- Earlier development packages passed the unseeded Guild run and the combined Old Well then Guild run. These were before the final Oathkeeper and Gravecaller adjustments. Engineering gate 16/16, career, story, campaign, atlas, wardrobe and Godot combat contracts passed during the pass.
- Fixed two advanced techniques in the last export. Base Corpsebloom previously started a field on cast. The test now checks that a marked enemy produces exactly one field on death. Execution Window previously refunded on any credited kill. The new test checks that ordinary death callbacks cannot pay out and that four wounded weapon kills pay only three refunds. The live 2D runtime prioritizes the most recent cooldown despite the tooltip saying oldest. The 3D version follows the runtime among recovering gadgets.
- Remaining source differences. Learn Maelstrom, assign it and hold the skill. Expect a channel widening with Flow. The current adaptation creates a six-second moving field. Learn Seed Reliquary and cast the original form. Expect four pods. The current field is a single area. Other differences are in `3d/CORE_AUDIT.md`. Tooltips still include some unported 2D effects. Physical pads, phones, separate-device online play and the full encounter balance matrix remain unverified.

## Runalis 3D · Combat and Blender pass · 2026-12-13

- **Combined acceptance run.** `node tools/verify-3d-guild.mjs --well-first` passed on the above local work based on `833c7a5`. From the ordinary menu Iris and Bram completed Mercy through Mara, killed all three Well enemies, collected all five clues, witnessed the rite and returned to Mara. The first navigation attempt ran directly into Mael's desk. The passing test steps around it using the strafe key. Both continued to the board on those same saves. The clue check asserts movement and unchanged guest ID and yaw, plus stationary host and unchanged host yaw. Both reached level 4, earned four proofs, used their second slot, equipped a hunter bow and leather cap respectively, trained their class roots and received 16 gold and 18 renown each. Rejoin restored both career records, both appearances and the host's completed Mercy stage. A separate packaged `verify-3d-lock.mjs` check locked both seats onto the Last Dawn Fighter, switched the host to the Blighted Beast and released the host lock without changing the guest target. The Godot fixture also passed reach, contact and out-of-range checks for five weapon styles, guard payoff and dodge.

- **Build.** Clean starting revision `833c7a5` on main, Godot 4.5.1 Web and Blender 5.3.1. Tested local Pages package `32b2f50e2562b343`, pack SHA-256 `cb745149226890a2a8b9b45304846b08731157f276bdf4ac1df701c2df48b76b`. The archive matches the staged menu, 3D entry, pack, WASM and content. No root runtime changes.
- **Source comparison.** [Core audit](../3d/CORE_AUDIT.md) lists 87 base and starting-path entries against the live 2D resolver. 2D browser fixtures after launching an isolated menu profile used rootStaff and oathkeepersMace with regular and boss-flagged targets. In the three-second sample the spirit trio dealt 53 against both, with roots on the lesser target only. Oath Strike dealt 29 to each. This is controlled combat sampling, not an equivalent full boss playthrough. The 3D adaptation uses metre ranges, contact windows, line of sight, shared animated bones, a health threshold for boss resistance and reduced ability logic. It does not reproduce every secondary effect.
- **Browser observations.** Packaged Edge passed normal 2D creation and save isolation, solo Mercy with guard, dodge, death, retry, five clues, turn-ins and restore, simulated pad input, unsupported WebGL and return. Separate split-screen run from the menu passed Fae and Oathkeeper creation, Guild hunt, both rewards, gear, skills and rejoin. At the bill the host stayed at (1.361, 32.889), P2 Z changed from 28.872 to 30.317 and both yaw values stayed fixed. The seeded Custodian run checked chest, Root-Heart and exit. Class selection and editing, multi-touch emulation, simulated four-seat split and localhost WebRTC passed. No physical controller, phone or public internet result.
- **Reproductions.** A saved road coordinate over central Orrakai could load below the street because the terrain sampler returned the lower road elevation. Restoration now uses the town grade there. The controlled Godot run also reported seven orphaned bodies after seven actors were freed. Scenery now allocates its collision body on demand. The same run exits cleanly. The Gravecaller party script could read an empty hidden HUD after the relic panel appeared. It now checks each summon as it appears before continuing.
- **Contracts.** Engineering passed 16/16. The headless 3D combat fixture exercised aim cycling, independent locks, taunt resistance, ranged hunter, wounded summon bar, healing, ward and zero-heal credit, timed melee contact, Thorn Lash sustain and release, wings, Thornstorm, Waverider ward charging, Dawncarver and orbiting sword contact. GLB validation passed 15 bones, ten weighted meshes and six grip meshes. 3D story, career, campaign, atlas and the 2D Fae overhaul, channel, Thornstorm, summons, Petal Storm, Oathkeeper Spirit and combat foundation checks passed.
- **Separate 2D failures.** Run `node tools/verify-oathkeeper.mjs` for the line 34 expectation that every hammer-like item has type mace. A hammer is returned. Run `node tools/verify-oathkeeper-identity.mjs` for the line 31 Deathknight Funeral Urn mismatch with its protected digest. Run `node tools/verify-combat-tempo.mjs` for the line 18 profile count of 236 against 227 expected. These checks use unchanged root data and tests. No baseline or 2D rule was changed to suppress them.

## Runalis 3D · Orrakai Guild and character proof · 2026-12-13

- **Local reconnect proof.** `verify-3d-guild.mjs --reconnect` passed after correcting the input script to close on the target instead of stopping beside the host. The first attempt left the host down while the script tried to cast. In the passing run Bram left before acceptance, joined Iris's active contract, registered separately, moved while the bill was open with unchanged guest ID and yaw, caught up from 3/4 when Iris had 4/4, left and rejoined with his earned record intact before payment, claimed and rejoined again after returning to the main menu. This checks a keyboard guest, not remote persistence. The run did not certify the full revive and wipe matrix.

- **Artifact.** The local Pages ZIP has SHA-256 `56d6b92e00d29ed1464f87ab5451526109093219c91ad29af2442fab09be4d4f`. The embedded Godot 4.5.1 Web pack matches the tracked export, SHA-256 `b9c0f4dc665167842133404eae7f5d305eb4471491beee37c9d7fd59a5477ad8`. The source stylesheet subsequently lost one trailing blank line, so another source build can have a different release hash.
- **Additional passes on this artifact.** The engineering gate passed 16/16. `verify-pages.cjs` passed 2D profile creation and the full 3D Mercy opening including the prerequisite, block, dodge, death and retry, loot, five clues, hand-ins, reload, simulated pad, unsupported WebGL and return with the original 2D profile unchanged. A seeded `verify-3d-expedition.mjs orchardCustodian theCovenantBlessing.lightwardenCaelen` run defeated the Grafted Custodian, checked the first-clear chest, inspected the Split Root-Heart and used the exit to Ashen Orchard. All six class selections, appearance edits, simulated multi-touch movement with guard, a Sea Nymph and loopback WebRTC video, skill and disconnect passed.

- **Baseline browser observation.** Started via the packaged menu on main at `a40e386`, including the normal 2D profile. In Edge, solo conversations at Mara (`speakWithMara`), Mael (briefing and report), the three aid stops, gate guard, Callworth (`speakWithCaelen`), Mael (`returnOldWellEvidence`), Callworth (`confrontEvidence`) and Mara (`returnToMara`) did not reload the document or move the host to a new checkpoint. With a keyboard guest present, examined `oldWellBrokenLantern`, `oldWellRedWax`, `oldWellBurnedCloth`, `oldWellRitualMarking` and `oldWellPatrolEvidence` during `investigateOldWell`. The marker advanced without a scene reload. For Red Wax the host stayed at (10.081, 57.254), yaw 3.095, 81 HP, guest distance 5 m. No reset of a living enemy was demonstrated in this cleared encounter.
- **Source findings and changes.** The old dialogue layer cleared guest input and suspended the simulation. Interaction forced the hero to face the object and dungeon objective changes called camera focus again. Reading now leaves other seats live, the inspection turn is gone and automatic focus is confined to entry. The same sector updates its objective in place and outdoor residents are reused by site and speaker. Doorways, separate interiors and solo death retry remain deliberate transitions. Outstanding Guild enemies only gate new waves for their own contract.
- **Packaged proof.** On release `6568f21dc8fbd6b3`, Edge 159 via Playwright, `verify-3d-guild.mjs` created Iris (Fae Thornbinder) and Bram (Oathkeeper) through the main menu. After Callworth, both registered for Boots on Hollow Road. At the bill on the lower road the host stayed at (1.574, 34.228) with unchanged yaw, while the keyboard guest's Z moved from 30.870 to 32.184. They chose the single-enemy approach, each reached 4/4 and level 4, used the second skill slot, trained both class roots and equipped a riveted cuirass and hunter bow respectively. Iris ranked Thorn Lash to 2 and moved it to slot 5. Each claimed 16 gold and 18 renown. The return to menu and rejoin retained both appearance and career records. Split-screen tests also exercised Gravecaller summons, two simulated additional controllers and leaving.
- **Contracts.** `verify-3d-career.mjs` covers independent slots, late registration, rank E, free unlocks, assignment, ranks through 5, equipment, one-time chest and claim handling across serialization. `verify-3d-wardrobe.mjs` checks the exported GLB including all 15 joints, six skinned meshes, 12,520 normalized weighted vertices, 1,520 blended vertices, cloth materials and six rigid attachments. The Gamepad API and touch tests use emulation. No physical controller, phone or separate-device network certification.
- **Limits.** The host owns the journal, doors and management UI. Saved local seats retain character rewards. Joining through a streamed online room still supplies a temporary seat, so a guest cannot take progression home. Contract credit after late registration has a data test, not an uninterrupted remote gameplay test. Animation uses the shared skeleton and procedural poses. Pose clipping, sliding, all equipment combinations and later quest branches have not had exhaustive visual review. The previous entries below describe earlier builds.

## Runalis 3D · Continuous outdoor world and co-op prototype

- **Runtime change.** The sector approach described in the earlier campaign entry has been superseded. The surface has one compressed coordinate system, including 31 anchored sites in addition to the hand-built opening. Terrain streams around all outdoor players. The journal selects actors and dungeon thresholds, and the host keeps the outdoor position. Interiors regroup the party. The prototype samples off-road patrols, resources and recipes from the root world and content modules.
- **Reproductions and fixes.** An old lower-road collision extended across the east fork. The shortened collider allowed the trek out of Orrakai. At Choir Ravine the guide turned toward the destination halfway across the bridge and ran into the north railing. Guidance now follows the deck through the far end. The repeat run reached Zarynth and returned to the Unfinished Hour. A stale door prompt on entry to town could be read as the next interaction during initial terrain creation. Zone checkpoints clear those prompts.
- **Passing contracts.** The story, campaign and atlas scripts exercise the original saves and IDs, branching journal, outdoor destination continuity, regional ordering, harvest cooldowns, crafting and equipment bonuses. The engineering gate, geography, Act I and II, creator subclasses, Waverider summons, Fae summons, co-op session state and online protocol checks passed.
- **Browser observations across local builds.** Edge at the Pages mount passed the ordinary 2D save and 3D Mercy workflow, reload, save isolation, unsupported WebGL and return. From seeded saves, the Orchard trip covered leaving town, Hessa, cellar, cistern and the walk back to Callworth and Mara. Separate trips covered off-quest travel to the Orchard and Bellwade, returning to the wreck, crossing Choir Ravine both ways, gathering and cooking at the South Gate and fighting a Gravebound. Reload retained the field pack and the active journal. No uninterrupted all-branch playthrough was performed.
- **Party and input observations.** The packaged build passed six class selections, keyboard split-screen, summons, simulated controllers for four views, disconnect and return to solo. Edge touch emulation exercised creation, a Sea Nymph, simultaneous movement and guard, a door and rotation. Two local browser sessions used real WebRTC canvas video and guest controls with loopback signalling. The guest cast a skill and disconnected with its saved character unchanged. Internet play, physical gamepads and mobile hardware remain unverified. Host-only persistence, shared video, simplified skill access and condensed content remain limitations.
- **Separate 2D reproduction.** On the unchanged root modules, `node tools/verify-lich-summons.mjs` fails at line 35. The fixture successfully buys all four nodes and has `block` and `gravecallerSummonLich` in known abilities. It also expects the starter ID `summonLich`. The failure precedes later assertions. No change was made to the 2D unlock rules or fixture.

## Runalis 3D · Campaign extension

- **Source and scope.** The Godot pack streams one sector at a time after Mercy. The campaign journal records choices and victories using stable event IDs. Build-time snapshots reuse live investigations, conversations, starting paths, trials and rewards. The later maps are condensed routes, with shared art and combat patterns. This does not establish continent, equipment, level, subclass, estate or multiplayer parity.
- **Reproductions and fixes.** The packaged Scout Hessa prompt displayed the interact key without a name. The host now uses the scene objective for travelling actors and the NPC key only in Orrakai. The first aqueduct browser attempt died attacking outside melee range while waiting for a stationary root heart to approach. The test now walks into reach. A separate run from Tavia cleared both diversion valves, three hearts, the Behemoth and both final conversations.
- **Packaged browser observations.** Local Edge at the Pages project mount passed the original 2D and Mercy workflow, including save isolation, retry, replayable equipment choice, simulated controller input and missing WebGL handling. Separate keyboard runs from seeded 3D checkpoints covered the east fork, Orchard reload, cellar, Custodian and return to Mara, both routes to the chapel, Tavin’s care plan, regulator, Last Dawn Keep, the permit, Steamhall beacon and Lantern Bank, Black Pine Pass, Blackfen Landing, Saint Orvane, peaceful domain trials, causeway, Zarynth and the aqueduct. These were segmented runs across development builds. No single uninterrupted playthrough of all branches was attempted.
- **Class coverage.** The Edge character fixture selected one starting path in each of six classes, sent Q and R inputs, and restored the original slot unchanged. Combat balance and all individual ability effects were not verified by this test. No physical controller, mobile hardware, network play or live deployment was tested.
- **Automated contracts.** The 3D campaign suite replays journals through save round trips, checks route exclusions, regulator mistakes, peaceful and duel paths, alternate domain order, diversion, ration reserves, Act II rewards and tampered histories. The original story, Mercy flow, campaign dialogue, Act I and II campaign, geography, Steamhall, Bellwade and Lastwatch quest suites passed.

## Runalis 3D prototype · Mercy in Orrakai

- **Build and isolation.** A minimal Godot 4.5.1 single-threaded Web export ran at the local Pages mount `/Runalis/3d/` in Edge before the full build. The staged edition uses the same engine, its own pack and a snapshot of the current Runalis content. The 2D profile menu links to the new document. The 2D smoke at both mount paths observed no requests under `3d/` before navigation.
- **Reproductions and fixes.** Static geometry batching swallowed dynamic combat rings. Batching is now limited to world construction. Repeatedly facing the objective could turn the player back at the gate threshold or toward Mael’s desk on the return to Mara. The guide now changes before reaching the gate marker and follows the open lane to the apothecary. The packaged run followed the markers using movement and camera inputs through both transitions.
- **Passing contracts.** On the local Pages build, `RUNALIS_VERIFY_3D=1 node tools/verify-pages.cjs` created a normal 2D save, returned to the menu, launched 3D, completed the town errands and briefing, blocked, dodged, died and retried, equipped the mace, defeated all three enemies, recovered five clues, reported to Mael, witnessed the rite and finished upstairs. The reload retained the checkpoint including rewards. The serialized 2D collection remained identical through reload and return. A simulated gamepad activated the 3D control hints and paused and resumed play. A simulated WebGL failure displayed recovery and returned to the menu. A separate root-path Edge check covered right mouse guard, confirmed replay and an aborted Godot script request. No live deployment, physical gamepad, mobile 3D or multiplayer test was performed.
- **Other checks.** The engineering gate passed 16/16 and the Pages build passed. Both lantern custody branches, duplicate clue and kill suppression, gear stats and save round trips passed in `verify-3d-story.mjs`. The 2D main-menu return, South Gate, caravan leveling, watch, tracking, Mercy flow, Act I campaign and campaign dialogue checks passed.
- **Outstanding 2D checks.** `verify-orrakai.mjs` expects the Guild Factor to retain kind `guildClerk` while `orrakaiLayout.js` sets `npc`. `verify-orrakai-opening-browser.cjs` expects a Tower Vigil fork label absent from the current road. `verify-act1-browser.cjs` timed out waiting for the Order ledger input. The current `yourOrder.js` explicitly retires the UI and returns false from `openOrderLedger`. The assertions and those gameplay modules remain unchanged.

## Packaged opening and passive skill icons

- Reproduced the Pages smoke test failing its movement assertion while the caravan cinematic still owned input. The fixture now advances both scenes through their buttons and observes Canvas atlas draws from the running bundle. With movement restored, the fixture reproduced a 404 for Heavenbreaker Discipline. A scan of every authored skill node found three more missing icons, for Caltrops, Siphon Doctrine and Thornling Grove. All four now use the existing engraving pipeline and retain their current node IDs.
- The packaged Edge smoke passed at `/` and `/Runalis/`. Both runs reached the Zarynth Road, drew from 17 atlases, moved the new character, saved and returned to the main menu, and moved menu focus with a simulated controller. Neither run recorded a page exception or failed request. The icon suite passed 106 active icons, 229 passive icons and 160 morphs. Core Skills, caravan leveling, Act I, Bellwade, the engineering gate and the production build also passed. The packaged smoke covered local desktop browser sessions.

## What the River Carries

- Bellwade gates only the local Pilgrim Crossing deck. The grille and wagon clearance share the host’s bridge state, and a divided party cannot use a nearby dungeon transition to bypass the closure. Previously saved positions on the east bank remain usable. The separate southern routes use their existing rules.
- Bellwade’s journal, Sella’s dumping, Tavin’s fate, the outfall verification and the hidden collector use separate story facts. Pilgrim Crossing can open after a verified kill of Tavin, a verified consent withdrawal with freshwater casks, the watch’s nonlethal dispersal, or a completed cull of Nella and her three delegates. Only the speaking Oathkeeper or Thornbinder can propose mercy. The standard unanimous decision panel owns commitment in co-op.
- The mill has one authored dungeon with two separately committed encounters, retry points outside each arena, a two-way surface exit under standard readiness rules and existing first-clear chest rewards. Notes, the branch channel and the dispatch remain inspectable independently of the bridge. Lysa’s confrontation additionally requires Tavin’s resolution.
- Node regressions cover both banks, the ford, local travel bypass, native failed-dungeon recovery and re-entry for both bosses, save round trips, both subclass mercy routes, Waverider current reading, Sella’s real discharge, force passage, reordered secret evidence, and duplicate claim attempts. Desktop Chromium exercises the closed and reopened gate, both live boss loops with finishing damage supplied by a fixture, and Player 2 mercy with a simulated controller. The online recovery suite’s simulated transport verifies that the gate, wagons and journal follow the host without overwriting the guest’s solo history. Physical hardware and Bellwade play across separate networks remain unverified.

### Investigation handoffs and Old Mill access

- Starting revision `df2cb3c991ca4c15c95b156c2c8120140650cd42`, clean `main`. The dialogue and dungeon runtime reproduced immediate closure on the tally, ledger and Lysa’s directions, plus direct fresh-profile entry that credited earlier stages. The three conversations now answer the player on screen. The second record explains the mismatch and points to Ivo. Bram can act on dumping evidence and suggests watching the next pulse with the drain capped.
- The authoritative campaign saves `story.flags.bellwade.millKey` when Ivo accepts the paired records, a witnessed outfall pulse or a Waverider current reading. Earlier saves with a recorded mill visit or Tavin resolution retain access. Lysa’s directions and Ivo’s sketch are leads. A locked-door attempt leaves the player outside without advancing the mill stage or opening a party vote.
- The journal keeps the key and evidence notes and shows the optional Lysa lead once the notes, branch channel and dispatch agree and Tavin is resolved. The lead follows the collector and the return to Maera even after the bridge quest completes. The mercy water-and-verification handoff stays available under its existing conditions.
- The Bellwade model suite passed both record orders, accusation with and without proof, all three deductions, guest contribution to the shared campaign, key reload and legacy access, staged Lysa evidence, mercy task orders and cull recovery. Bellwade surface, Campaign Dialogue, Act I Campaign, Dungeon Dialogue Entry, the engineering gate and the production build passed.
- Both Bellwade quest and endings fixtures passed in desktop Edge. They exercised the locked door, the spoken tally, ledger and Lysa replies, Ivo’s key, a couch guest earning the shared key, unanimous mill entry, an optional Lysa journal lead after crossing completion, mercy reload and post-cull entry. The fixtures used staged positions, simulated controllers and supplied finishing damage. Live online play and physical controllers were untested.

### Downstream cull and mercy journal

- Starting revision `ee2ee45c2d9048e148b25e0e8ec051581872afd9`, clean `main`. Desktop Edge reproduced both findings via Bram’s watch conversation and the Maera → Tavin mercy → Nella verification route. Bram offered only dispersal and leaving. Nella had verified the clear outfall, and the journal still asked for verification while casks remained outstanding.
- Confirming the cull starts a transient confrontation with Nella and the three authored downstream delegates on the west toll approach. The crossing opens only when every member of that roster has been defeated. A retreat, wipe or reload during the fight restores the blockade for a fresh attempt. Completion updates the grille, collision, journal and resident population together. Afterward the outfall offers direct verification, and Tavin’s resolution and Lysa’s investigation remain available.
- The mercy journal derives the remaining tasks from `verified` and `cleanCasks`. Saving and reloading with stale objective copy re-derives it. Casks obtained before entry or through Sella’s existing restitution count, and the second task completes the reopening without a new conversation. Tavin’s killed route requires verification only.
- **Fort Lastwatch contract.** No Lastwatch pact implementation was found in the starting tree. When implemented, evaluate `actor.classId === 'gravecaller' || bellwadeState(campaignOwner).culled === true` with the actor and authoritative campaign owner selected by that quest’s co-op rules. Gravecaller subclasses retain the `gravecaller` class ID. The canonical durable fact is `campaignOwner.story.flags.bellwade.culled === true`, written only on completion. In a Bellwade session that owner is the host, with no cull fact copied to guest profiles. `bridgeOpen` and `bridgeHow === 'cull'` describe crossing access and its original reason. `tavin`, `dischargeStopped`, `verified` and Sella’s restitution facts describe separate events. Existing `bridgeHow === 'force'` saves retain their opening and have no cull credit.
- The Bellwade model suite passed both mercy task orders, casks before mill entry and via restitution, old force saves, partial defeats, retreat, interrupted-save retry, a simultaneous wipe, host-only credit, and both Tavin resolutions followed by Lysa after the cull. The NPC refuge and enemy pursuit suites also passed. A separate edit in the existing Bellwade browser suite waits for a particular Lysa vessel warning and timed out there. The ending browser fixture exercised both live mill encounters and the report to Maera with fixture finishing damage.
- `verify-bellwade-endings-browser.cjs` passed in desktop Edge. It checked the rendered casks-only objective after reload, cancellation, combat and defeat recovery, simultaneous couch inputs, a declined vote, unanimous retry after a party wipe, both actors’ closed and open gate collision, and both rendered journals before and after host reload and Player 2 rejoin. The fixture used simulated controllers and supplied finishing damage. The engineering gate passed 16/16, the production build and both local Pages mount paths passed, and the existing online recovery suite passed the force branch with simulated transport. Live online cull and physical hardware were untested.

## Bellwade and Pilgrim Crossing

### Town and standoff pass

- Starting revision `02da963`. Bellwade now extends west through a dyer’s cottage, a ferrier’s house and a storeyard. The enlarged market connects to the ward and chapel by Chapel Rise and to the mill and crypt by the lower lane. The meadow uses Echoryn’s native ground with dithered edges around Bellwade’s paving and yards.
- The deck now spans 25 by 7 tiles. Bram wears steel watch armor by the gatehouse winch. Two posted guards answer to him. The intervening deck stays walkable up to Nella and her four chained wagons, and the single collision barrier runs across the wagon line. The blockade retains the former east-side boundary for saves and keeps the river and millrace impassable.
- Nella can introduce the dispute before Bram. The lethal decision follows an explicit ultimatum to her delegation and uses the existing unanimous vote and completed-cull flag. The watch’s dispersal remains nonlethal. The encounter warns before the party retreats past its boundary. The two yard conversations and Sella’s dated ledger give context without adding quest requirements. Nella can arrange water and begin verification in one conversation when both are outstanding, and the existing single-task routes and journal still work.
- Model and desktop Edge checks passed the widened deck, reachable neutral ground, closed wagon line with no bypass, east-side save recovery, live Bellwade discovery, both mercy task orders and the combined handoff. The browser also covered couch traversal and the existing mill encounters with simulated controllers and fixture finishing damage. All 16 engineering checks and the production build passed.
- The endings browser fixture passed unanimous consent, decline, party wipe and retry, both players’ collision and journals, and reload and rejoin. The simulated online recovery suite passed in an isolated run, including the host’s force decision and the guest’s separate solo history. Its earlier subclass persistence assertion was timing-sensitive in other runs and stopped those runs before the Bellwade scenario.

### Original surface rebuild

- Bellwade replaces the old frontier settlement footprint at columns 219–266 and rows 85–123 of the live continent. The rebuild keeps the Lantern River, the 19-by-5 tile bridge deck and the western and eastern road connections. Its terrain and collision take precedence over generic road and interaction-landing generation. New exploration records identify the town separately from the crossing. The old ford and the millrace remain impassable.
- The old masonry scatter, Bridge Masons’ Yard dressing, crypt-bank shortcut and redundant deck sign placement were removed. The Pilgrim Crypt, merchant, hearth, mining node, existing residents, convoy evidence and associated enemies retain their identities. The convoy scene and its hostile encounters now sit east of town. The Old Well and Ashen Orchard keep their existing locations and story rules.
- The ward and apothecary are existing-world walk-in rooms with per-viewport roof cutaways. The town build established the mill exterior, stationary resident placements, and the walkable toll approach that the quest now uses.
- Node verification covers both approaches, two-player clearance, room and bank access, collision, no ford bypass, local spawn suppression, discovery, a save loading inside new masonry, and repeated chunk activation. Desktop Chromium covered a keyboard approach, the live town render, and opposing split-screen travel over the bridge and mill lane with simulated controllers. Act I campaign, Mercy save/load, Guild, Wayside Graves, instance returns and Orrakai South Gate suites passed. Play on physical controllers or mobile hardware remains unverified.
- The Echoryn follower suite passes using the new path to Pilgrim Crypt. The older general Echoryn audit stops at its historical `hungryShrine` assertion, reproduced against pre-patch `fba208d` with the same audit fixture.

## Fort Lastwatch and the Lastwatch Crypts

### Presentation polish

- Reviewed the in-progress Lastwatch route on `df2cb3c`. The baseline already had both saved occupations, a working grille, burial masonry, and a distinct commanders’ vault. The generic Guild silhouettes, Castellan corpse art, lantern cues, and inherited crypt display labels were the main presentation gaps.
- Lastwatch reuses the humanoid rig for its Guild actors and draws dedicated garrison figures for the hostile and friendly dead. New courtyard dressing is decorative and the existing gate collision stays authoritative. The crypt shares the surface garrison device. Legacy contract targets retain their encounter identities and receive local display names.
- The Cold Edict floor fill and foreground outline use the encounter’s same lane or circle. The ritual shows the chosen lantern, raising sites, release, and a distinct fizzle on interruption. Reduced-motion mode removes scrolling, contraction, and stepped movement from the new secondary cues.
- The Lastwatch model and Edge suites, Guild contract and first-clear checks, 16 engineering checks, and the production build passed. The Edge capture fixture also exercised the vault in split-screen with a Greater Lich summon, a completed raising ritual, and reduced-motion emulation. See [capture and placement notes](LASTWATCH_ART_POLISH.md).

### The Dead Below

- On `d2dda19`, normal movement into either closed grille reproduced the premature opening. The occupancy check used a 14-pixel actor radius where walking used 12 pixels, treating an actor stopped outside the gate as overlapping it. Occupancy now only delays the closure of an already-open north grille. The south grille uses the permanent quest outcome. Regression cases walk into both gates, check the north safety hold during an authorized crossing, and verify the burial stair remains locked before Alda’s briefing.

- Starting revision `df2cb3c991ca4c15c95b156c2c8120140650cd42`, with the environment conversion and Bellwade investigation already in the working tree. The new quest uses the existing north and south collision spans, `thornrootDungeonEntrance`, the three-floor `thornrootHollow` instance, and its existing surface return. Keep the Matron and Hermit identities and Guild contract proof separate from the Sepulchral Lich.
- The host owns `story.flags.lastwatch`. `admitted`, `courtyardCleared`, `briefed`, `lichDefeated` and `southOpen` are distinct. `support` and `miraAlive` capture the courtyard choices. `pact` and `betrayalBegun` represent commitments before completion. The ending is either `guild` or `lich`. The gate motion, combat roster and vote are transient. Fresh joins near a closed north gate use the safe exterior berth. Reserved online actors retain their pre-disconnect bank.
- Pact eligibility is the speaking actor’s Gravecaller class or the host campaign’s completed `story.flags.bellwade.culled === true`. Both subclasses use the same class ID. Ordinary force passage, killing Tavin and river cleanup add no eligibility. The pact seals off the lich-kill route and pays nothing at acceptance. Victory over the surviving local Guild roster opens both gates and projects the undead occupation on every visit.
- The Castellan’s recovery uses the existing interruptible Regenerator mechanic with a finite budget. A separate payout marker guards against farming retries. The Lich uses the native first-clear reward path with its own ID. Finite lantern charges, a four-add cap, and a timed interruption window stay in combat runtime. The original campaign boss, loot and region progression stay separate.
- Model checks cover both lane orders, the simultaneous support case, gate collision with dodge, Divine Leap and Riptide Step, canceled admission, controlled retreat, the Castellan retry, both endings, decline, optional casualty and betrayal retry, both Gravecaller subclasses, Bellwade cull versus force eligibility, P2 consent, and saved first-clear eligibility and claims. Melee, projectile and summon damage each defeated the Lich in controlled fixtures with player damage disabled. An actual floor-three save from the starting revision retained its discovery and old contract record and exited before Lastwatch authorization without completing the quest.
- Desktop Edge exercised both endings, the displayed attack cue, native lantern interaction, the lich and betrayal death-screen retries, vault reload, the first-clear chest, the final Alda exchange, and bidirectional travel through the south gate. Couch coverage used simulated controllers and exercised P2 dialogue, declined and accepted admission, both lane clears, and unanimous crypt entry. The browser fixtures used staged positions and supplied finishing damage. A blind balance playthrough, physical controllers and separate-network testing remain unverified.
- The simulated peer transport passed guest admission and voting, disconnection at the winch, recovery with the same actor on the original side, and replication of the host gates and journal through Alda’s final report. The guest’s solo campaign remained separate. The engineering gate, production build, Lastwatch map and save fixtures, Bellwade, Eastwatch, Act I Campaign, Guild, first-clear and boss-return regressions passed.

### Environment conversion

- Starting revision `df2cb3c991ca4c15c95b156c2c8120140650cd42`. The workspace already contained the Bellwade investigation patch. The live South Fen Road crosses the ledge at rows 145–147, with a separate cut at columns 82–87, another narrow opening at column 95, and walkable western ground through column 0. The north curtain closes those bypasses and uses the existing gorge between the western retaining wall and the gatehouse. The south gate ties into the wet banks at rows 175–177. Both gates start open. `setLastwatchGateOpen(world, 'north' | 'south', open)` changes only the chosen threshold for QA or future quest control.
- The new site keeps the Old Well, Orchard and the existing through-road. Its parade yard provides separate barracks and gatehouse lanes, a staging shelter and briefing ground, an east burial stair, stores, cistern and non-walkable ramparts. The Thornbound Seer, logging halt, resources and nearby authored enemies retain their identities. The patrol population skips the compound.
- The single `thornrootDungeonEntrance` now enters Lastwatch Crypts and returns to the parade yard. The underlying `thornrootHollow` key, seed, three floors, original Guild targets and encounter/reward IDs remain. The commanders’ vault uses an existing chamber apart from the original Matron and Hermit. Stone galleries, burial niches, regiment plaques and illuminated stairs replace the root dressing. The environment adds no encounter scripts or loot.
- Browser login previously ended all active dungeon expeditions. Lastwatch keeps its active floor and run record on login/logout. The model loaded a floor-three save generated on the unmodified starting commit, retained its discovery date and encounter records, found a safe landing and returned to the new courtyard. It also passed player-sized approaches, both gate closures and the old edge/cut survey, dashes, all three floors, and the empty commanders’ vault.
- Desktop Edge exercised both gatehouses with normal keyboard movement, the readable route and stairs, descent through all three floors, reload in the yard and vault, unsealed return to the burial stair, and the split-screen sightlines and unanimous entry. The fixture used staged approach and floor positions and simulated controllers. The model additionally cast Divine Leap and Riptide Step at both closed gates. The engineering gate, production build, Bellwade surface and quest, Eastwatch, Act I Campaign, Guild and first-clear checks passed. The existing Echoryn audit still expects a `hungryShrine` POI absent on the baseline. Live online play and physical controller hardware were untested.

## Orrakai South Gate exit

- Reproduced the graveyard arrival with a device-local Echoryn map override that removed the current gate and retained an old gate inside Wayside Graves. Orrakai exits now use the authored northwest road landing. Continental generation restores the current gate and its resident chunk after local overrides, removes obsolete Orrakai entrances, and preserves other overrides and Saint Orvane’s gates. Legacy object flags cannot hide the current gate.
- The regression checks cover the stale override, an outdated cached world, missing gate data, an old return snapshot, a town reload, and saved gate flags. Surface enemy health carries through the return. The browser suite exercises the normal desktop and landscape touch Interact controls, the Nav Stone road and town re-entry.
- The general continent-road suite still stops on outdated Eastwatch gate dialogue copy. The same assertion fails on the pre-patch `b8ef74f` source.

## First-clear boss spoils

- Boss gear now rolls once per persistent character and canonical encounter at final defeat. The audit exercises 65 reward identities across the current continent, campaign dungeons, optional instances and side-zone fixtures. It includes named Guild and eastern hunt leaders, generated guardians, Malakar’s story and Guild forms, the Veyreign rematch and the Act II guardian challenges. A combat-pattern ID alone cannot merge two different bosses. Summons, illusions, practice targets and unfinished transformations are excluded.
- Guaranteed rarity bands follow the encounter’s recommended area levels. Early guardians can roll Common–Uncommon, early bosses Common–Rare, intermediate bosses Uncommon–Rare and advanced bosses Rare–Legendary. The highest native endgame grades still require the existing character and enemy thresholds. Combat Level affects odds only up to the area cap. The same item and rarity have the same stats at any claimant level. Veyreign and Malakar use their themed item pools in the chest.
- Each participating character claims their own recorded roll from the chest or recovers it at a Nav Stone. The bag-capacity check runs before the claim. The local profile writes the item and claim state together and rolls both back on a failed write. Online uses the authoritative host’s inventory revision and the guest’s existing profile writer. The host save retains reward grants for disconnected guests who return on the same character. Dungeon and regional defeat records remain in place for quest and Guild proofs.
- Repeat combat XP is limited to 35% of the first-clear budget and capped by area XP. Early repeats lose boss-tier gold, exclusive equipment, cores and premium materials while ordinary drops remain possible. Guarded dungeon supply caches remain usable for a small gold and scrap payout. Later eligible boss kills still supply ordinary high-tier loot and forge materials.
- Node verification covers real defeat handling with the ordinary loot roll forced to miss, maximum rarity, unchanged stats, full bags, failed saves, canonical variants, reset and duplicate claims. Chromium covered a veteran and P2 newcomer opening via simulated controller. Online browser validation uses the production session handlers with a simulated transport. Physical controllers and an internet session between separate devices remain unverified.

## Core Skill balance after the `c6616d1` playtest

- Gravecaller earns Raise the Bound Dead, Necrotic Bolt, Ghostwalk, Funeral Urn and Soul Siphon at Combat Levels 2–6. The Lichbound Reaper doctrine grants the greater summon. Murmuring Host is a paid Spirit branch. Death’s Discipline improves Bolt through Reaper’s Scythe and Sovereign of the Pale Court, while the Blood Lance path improves Lance. Grave Repair and Sovereign affect actual field recovery or channel upkeep where Soul Siphon has no extra use.
- Oathkeeper earns the quick Oath Strike at Level 2. Divine Leap, Hallowed Blades, Last Rite and Heavenbreaker follow. Weight of Judgment still offers Judgment Smite, including the chargeable Sinful taunt. Fellhunter earns Daggers, Grappling Hook, Caltrops, Field Dressing and Bomb Toss. Caltrops and its two forms prepare enemies for the caster’s own bomb. The first catch gets one cue per deployment. Prepared damage works on durable targets without a hard disable, and Ashen Seal enables at most one Flashover per Brimstone Rupture cast.
- Dedicated Block uses G, Right Mouse, R3 or the touch Block button. Saved guard bindings are per profile. A legacy equipped Block still works and learned Block preserves Defence XP, mitigation, rank and Mastery. Fresh Core slots are free for class skills. Removed acquisition costs are refunded on migration, while previous Core ownership, paid ranks, Mastery, morph and slot assignments persist. Respec preserves earned Core skills.
- Runtime regressions used victory XP across all 15 class and starting-form combinations. At Rank 1 and 5, Field Dressing restored 23 and 27 HP with 70 HP missing, wards absorbed 7 and 8 per hit, Oath Strike dealt 27 and 31 damage with 1.350s and 1.188s recovery, and the early summon had 55 and 66 HP. One-use Torrent recast moved from 1.620s to 1.468s with Flow Discipline. Frost Beam upkeep with Flow Discipline and Deluge Crown fell from 7.00 to 5.25 Spirit/s. Grave Repair and Sovereign took Acolyte field recast from 12.00s to 8.04s and Deathknight upkeep from 11.00 to 7.37 Spirit/s. These are deterministic fixture readings at fixed levels and gear.
- Chromium exercised the Core tier, both Waverider pacts, desktop guard and rebinding through reload, landscape touch guard, and local split-screen guard ownership. Simulated controllers exercised Player 2’s XP, Core form, rank and rejoin. Physical controllers, live online behavior and manual encounter feel are unverified.
- The Waverider summon suite now exercises free pacts and passes both summons’ combat, evolutions and saves. Five older general tree, Oathkeeper and Fellhunter suites also fail against exported `c6616d1` source on historical passive, equipment or protected-form expectations. The focused cast and tree regressions cover the changes above.

## Core Skills and active-skill ranks

- Class progression, the Core tier, the creator's first-skill preview and hotbar hints read the same skill IDs, combat levels and bindings. The four supplied loadouts match the authored Sunken, Sinful, Fae and Acolyte icon geometry. Skills that stayed Core keep their existing levels. Previously purchased additions use the freed levels 3 or 4 and the new level 6 slot. Bindings come from the role guide and the code's keyboard/controller slot table. New five-skill kits learn Block with the hotbar reserved for their Core Skills. Existing hotbars keep their bindings.
- The existing rank-like systems were Mastery and final tree Expertise. Active Skill Rank now spends the shared point budget, keeps one canonical rank across morphs, and uses the existing ability-effectiveness and recovery paths. Respec resets paid ranks and preserves Core ownership and existing Mastery and morph choices. Removed acquisition-only payments fall out of spent points once. Purchased bonuses and their dependencies remain.
- Waverider's level-6 Core pact defaults to Reef Golem, with a free Sea Nymph choice from the Core tier. Only one pact is learned at a time. The current group must be dismissed and its cooldown finish before switching. Old paid pacts retain their selection, learned state and slots, and their paid cost is refunded once. Living Briar remains a branch skill and profiles that already earned it for free keep that ownership. Gravecaller doctrines and Thornbinder companion branches retain their paid bonuses. Raise Specter and Summon Ghostly Specter are separate skills, and Thornlings and the Elder Thornbeast retain their separate summon behavior.
- Focused regressions passed across all class trees, free grants, ranks, morphs, custom slots, respec and two save round trips. Desktop and landscape touch exercised the tier, upgrades and both Waverider pact selections. Both Gravecaller groups, both Thornbinder groups and the Waverider pacts were exercised through actual casts. Gravecaller evolution, Fae summons and Waverider art checks passed. Local split-screen verified the guest's Core grant, rank and morph through saving and rejoining with a simulated controller. Physical controllers and live online sessions were not verified. The older general tree suite continues to stop at the previously reproduced Vampire passive-count assertion.

## Wounded summons in local split-screen

- Each local split camera draws both players’ summons through the world depth queue. The compact bar reads the summon’s current HP and max HP while it draws. It uses atlas body extents, the camera’s local bounds and the viewport clip. The same frame removes a bar when the summon is healed, dismissed, dead, or absent. The option is scoped to offline split-screen.
- Desktop and emulated mobile landscape exercised a Fae/Acolyte pair with both armies present, partial and full Thornstorm healing, one-camera visibility at the divider, death and dismissal, dungeon travel, and guest rejoin. A browser fixture also checked the bar height across evolution tiers for wolf, demon, horror, Vampire Bat, Waverider and Petalknight summons. Physical controllers and native online play were not tested.

## Guild recruit variety

- New Guild hires roll a selectable class, one of its current subclasses, an outfit, and a coordinated dye palette. The saved roster owns those choices, and the NPC renderer uses the saved dyes. The recruit equips its class attack and early techniques in the rolled form and uses them through the regular companion AI. Existing hires keep their saved identities and loadouts.
- The recruitment regression covers all ten eligible class and subclass combinations, actual AI signature casts, five outfits, six palettes, rendered chest and leg dye inputs, and save/reload. Existing dismissal, rehire, gear transfers, XP, and Lightbringer retirement checks continue to use the same roster.

## Lightbringer retirement

- The shared availability gate excludes Lightbringer from new characters, direct class selection, and combat practice. Orrakai's trainer and the new hire and traveler options are retired. Existing Lightbringer profiles and old Guild hires retain their class and progression. The roster regressions exercise both selection paths, legacy mastery, morph and hotbar restoration, the former Lightbringer hire roll, and direct links into combat practice.
- Desktop and emulated mobile creator checks, Guild recruitment, combat morphs, the build, and all 16 engineering checks passed. The separate class-skill requirements suite still stops at the Reef Golem fixture because it attempts to learn the summon without its pact. That failure reproduced on `fe2f8d0`.

## Starting subclasses in the character creator

- The new-character Subclass row uses the live class catalogue and icons. It starts on Original, clears incompatible choices as Class changes, and is read-only in appearance editing. Compact landscape keeps the actions visible while customization fields can scroll and shows the selected playstyle in the class dossier.
- The profile stores `startingSubclass` separately from explicit skill overrides. Eligible skills use it at Mastery 1, with Original at 5 and the other form at 10. Original profiles keep the existing 1/5/10 order, and Princess keeps free Original/Fae and Mastery 10 Petalknight. A skill announcement, HUD, and combat resolve the same active form. Progression and hotbar ownership still use the canonical skill ID.
- Regressions cover all six class catalogues, Fae Thorn Lash's caravan grant and cast, tree unlocks, real Mastery 5 announcements, manual Original through saves and hotbar changes, old mixed saves, and Princess. Desktop and emulated mobile split-screen verify a P2-only level-up and persistence through rejoin. Simulated online transport verifies separate host and guest defaults and a guest override through join and reconnect. Physical hardware and native remote-network connections were not exercised.
- The older subclass-reduction and Fellhunter identity checks still stop at assertions reproduced on `fe2f8d0`. The subclass-reduction fixture assumes unrestricted Waverider summon learning, and the Fellhunter snapshot still expects stamina costs on Holyknight Vowchain.

## Princess creator option and Fae level grants

- The Princess code unlocks a creator option on the current browser. Princess profiles store a variant on the existing Thornbinder class, sharing its equipment, passive, tree, and combat skills. Eligible learned skills select Fae at Mastery 1. Explicit morph choices persist without awarding Mastery XP.
- Combat levels 2–6 grant Thorn Lash, Summon Fae Spirits, Briarstride, Wildshape, and Thornstorm on RT, Y, LB, LT, and X respectively. The default Wildshape assignment displaces Block from LT and leaves it learned. A grant respects custom occupied slots and uses an empty slot when possible. The Warding tree keeps the Princess summon bonuses, makes Living Briar purchasable, and leaves Thornstorm to progression.
- Passing checks covered unlock and creation in Edge and emulated landscape WebKit, save round trips, combat-level grants and controller slot mapping, a low-level Fae Thorn Lash channel, the three-spirit summon cast, and the existing Fae combat suites. Controller mapping was verified in software.
- Baseline reproductions: the general skill-tree suite stops at the vampire passive-count assertion, and the standalone creator gallery overflows its bottom actions in the 844 × 390 WebKit layout. Both reproduced on the starting revision.

## Fae Thornbinder combat and presentation

- Fae Wildshape now casts Wings Unbound as a self-buff for 17 seconds, with +20% movement speed and +25% personal direct damage. Ordinary weapon attacks work from the first input and the former volley heal and Spirit refund are removed. The seven-second cooldown starts at expiry or earlier interruption, and save/load uses the normal cooldown rebasing. The icon and timer describe the self-buff. Living Briar and Fairy support still use the healing-flight path.
- Wings Unbound now attaches at the shoulder blades inside the avatar's torso transform. Front-facing wings draw behind the shoulders, north-facing wings sit over the visible back, and side views use mirrored, swept-back projections. Edge and WebKit exercise 24 poses each across both bodies, four facings, and idle, walking and attacking. The render checks cover head clearance, torso bob, and fade.
- Fae Thorn Lash now costs 2 Spirit to start and 11 Spirit per second before modifiers, down from 3 and 12.5. Simulations verify both payments, all weapon families, the uninterrupted Wings timer, and the original and Petalknight forms. Browser checks verify the Thorn Lash stream, ordinary bow attacks under Wings, and local split-screen travel and rejoin.
- Reproduced an out-of-combat movement defect after restoring the original art. The Fae trio crossed up to 135.7 world units as a stationary owner changed aim. At a steady 45 units per second, each spirit stopped on 77 of 90 frames while following. The formation now turns from the owner's actual travel direction and followers ease into pace near their slots. Tests cover stationary aim, slow and normal travel, and settling after a stop. The combat chase and art paths are unchanged.
- Golem and Hunter followers reused the renderer's walk clock and flipped on the sign of `dirX`. Near-vertical corrections could flip their sprites while intermittent formation movement restarted the gait. Their simulation now advances strides from actual travel before nearby companions nudge their positions, stabilizes facing, and publishes the pose to all views. Idle and recall return to planted feet. Regressions cover following, stopping, vertical corrections, snapshot encoding and repeated browser draws.
- Fae Thornstorm's healing pulses and enemy Faerie Fire now follow the caster for the same seven seconds as Petalknight's storm. The visible bloom layout follows the same center and refreshes against nearby cover as the caster moves. Enemy visibility scans run on pulse ticks. Movement, cover changes, healing, Faerie Fire and field expiry have focused regression cases.
- Fae Thornstorm's initial heal and repeated pulses include living summons belonging to the caster or allies. The shared party support selector deduplicates summons and the existing healing radius and cover rules still apply.
- Summon Fae Spirits replaces only the Fae Thornlings morph. The original skill ID, morph, mastery and eight-companion cap remain in use. Group membership is keyed by source skill, so the separate Elder neither triggers the Spirits' dismiss command nor bypasses their cooldown. Existing Fae packs upgrade surviving members in place with their original IDs and wounded-health fractions. New casts contain one Golem, Fairy and Hunter. A partial group can be dismissed on demand without repaying Spirit, and a group in recovery cannot be duplicated.
- The Golem uses encounter-scoped taunts against engaged lesser foes. Its taunt clears on death, separation or world change and respects cover. The Fairy uses the normal healing flight and defense buff with an expiring pink-and-gold ward. It approaches wounded party members, supports summons, and uses secondary ranged bolts. The Hunter uses the shared companion navigation and offence paths, closing when the Golem controls the target and switching to ranged bursts when that protection goes away. The spells pass through normal damage attribution and scaled healing. Temporary wards, bolts and taunts are not saved.
- Three native pixel bodies, separate HUD portraits, and idle, walk and attack poses are verified across the existing five presentation tiers. The runtime fixture verifies taunt, armour, ward expiry, healing delivery, ranged fallback, role strength, old-save conversion and snapshot encoding. Desktop and emulated mobile-landscape couch tests use an Acolyte partner and exercise dungeon travel and dropout/rejoin. Physical hardware, a separate-network online session and a full campaign balance playthrough remain unverified. The unrelated Lich fixture has a tooltip assertion mismatch reproduced on the starting revision.
- The matched Fae rotation fixture tested the previous pack and the three new roles on the same gear and enemy setup. The mixed pack cleared in 2.20 s before and 2.38 s after. The scripted boss cleared in 18.23 s before and 19.30 s after, with summon damage changing from 405 to 357 of 1,000. This offensive fixture does not measure the value of the Golem's taunt or the Fairy's protection in a live encounter.
- Thorn Lash fires three live butterflies per channel pulse, spaced 55 milliseconds apart at a base speed of 570 units per second. The first launches straight, and the followers open about 17 degrees to the left and right before steering. Each prefers an unassigned visible enemy near its own path, with a fallback to its best target when fewer than three are available. A single target can receive all three butterflies. Sight results are shared across the three launch lanes. The pulse divides its damage between the shots, pays Spirit at the existing cadence, and advances Faerie Fire and follow-up marks once per target. The combat fixture checks lane-specific targeting, convergence, steering and wall collision. The browser fixture checks flight speed, spread and cadence.
- Crowded Thorn Lash casts were tracing terrain against out-of-range and behind-the-caster enemies on each acquisition and contact scan. A Node CPU profile identified passability and line of sight as the dominant work. Range, aim and hit geometry now filter candidates first, and lock acquisition stops after finding enough visible targets. In `tools/benchmark-fae-thorn-channel.mjs`, the median of seven 300-tick simulation runs with 144 enemies behind the caster dropped from 432.6 to 8.9 ms and from 18,654,520 to 3,314 terrain probes. At 96 enemies in front, it dropped from 11.5 to 10.2 ms and from 79,807 to 34,556 probes, with the same three enemies damaged. Separately, large enemy groups stop gathering allies once the existing ten-member list is full, dropping candidate visits from 20,736 to 1,450 per awareness sample in a 144-enemy group. These are local CPU fixtures. Full-game frame rates on physical devices and online sessions were not measured.

- Audited all twelve Fae morphs, Faerie Fire, morph-aware tree bonuses, both persistent summon choices, and the five existing summon mastery tiers. Lash upkeep dropped from 19 to 12.5 Spirit per second, and startup dropped from 5 to 3. Direct Fae hits open a short movement-only recovery window. Ironroot and Wildshape return a small amount of Spirit on their first eligible hit. The terrain-clipped spear still travels in its locked line.
- Wings Unbound uses Wildshape's existing slot and cast. Its separate 30-second cooldown survives save and load, while its six-second movement and personal damage buff ends on expiry, death, or world replacement. The bonus applies at direct damage delivery. Periodic effects, companions, and secondary procs do not inherit it. Wildshape keeps its three volleys and one visible, partner-first healing butterfly.
- Fae summon mastery still uses levels 1, 5, 10, 20, and 50. The tiers add pursuit, movement, cadence, and healing reach, with elder cleave starting at mastery 10. The healer approaches wounded partners through existing companion navigation. A full health target does not consume a healing pulse. The existing body atlases now have tier-specific iridescent wing details. The attack, heal, and wing effects use the shipped butterfly frames and bounded pixel trails.
- Rotation measurements use the same Root Staff, skill and mastery level 20, and 37 starting Spirit, with one Thornling cast and no ordinary weapon hits. The pack has three moving targets and 630 combined HP. The boss fixture has 1,000 HP with a 45-second cutoff. Spirit is gross spent before refunds. Downtime counts time below the rotation's 8-Spirit casting threshold while it is waiting to cast.

| Fixture | Clear time | Spirit spent | Forced downtime | Summon damage |
| --- | ---: | ---: | ---: | ---: |
| Mixed pack, 238d325 | 27.43 s | 61 | 25.13 s | 515 of 630 |
| Mixed pack, revised | 2.37 s | 37.82 | 0 s | 45 of 630 |
| Boss, 238d325 | Unfinished at 45 s | 76 | 41.57 s | 570 of 677 dealt |
| Boss, revised | 18.35 s | 81.46 | 12.42 s | 409 of 1,000 |

- The scripted combat and browser fixtures verify casting with the Root Staff, bow, dagger and unarmed. The Ironroot/Wildshape regression also exercises every weapon family and checks Original and Petalknight. Desktop and emulated mobile-landscape split-screen paired Fae with an Acolyte, tracked the heal to the wounded partner, and verified floor travel and couch rejoin. Floor travel kept the live summon group, while rejoining rebuilt it only on a fresh summon cast under the existing couch rules. Physical mobile devices, remote co-op, and a manual campaign playthrough remain unverified.

## Co-op travel, defeat and session recovery

- On f196b51, P2 stairs moved everyone immediately, either player bleeding out invoked shared dungeon recovery, a refused profile write still dropped P2, an occupied hotbar assignment discarded the displaced skill, and Escape left an online join running behind a hidden menu. The intermittent Start symptom could not be reproduced consistently with simulated controllers. That join path was consuming an already edge-triggered input through a second persistent lock.
- Dungeon stairs, tower stairs, voluntary exits and eligible return portals now share the existing consent panel. It names the requester and destination, consumes the opening input, and cancels when someone declines, time expires or the roster changes. Existing boss consent and route locks still govern entry. Fallen spectators travel with the party when living members approve an eligible retreat.
- Individual bleedout in a shared instance preserves the survivor and encounter. A wipe has its own presentation, charges each defeated character once, and restores the party at the discovered Nav Stone or existing fallback. Castle Veyreign still grants the earned floor-five retry. Couch drop-out requires a successful save, disconnecting during profile selection dismisses the picker, and occupied hotbar moves swap skills.
- Online cancellation invalidates the pending attempt. The host reserves an interrupted guest’s actor for 30 seconds and the guest retries with the existing room credentials and a private session token. A successful recovery restores the same actor and host-authoritative inventory. Intentional departure and host shutdown report the save outcome and restore the solo location and main story. A prolonged disconnect can only carry back the last state the guest received. Cross-network transport and physical-controller sign-off remain outstanding.
- Passing contracts include both stair directions, surface and tower travel, the Grove’s return-to-entrance vote, both individual bleedouts, the three-input revive, and one wipe penalty per defeated character. Browser checks covered simulated controller ownership, storage refusal and retry, both dropout chord orders, P2 skill and morph changes, touch hotbar swapping, solo and shared Castle retries, and four-player native WebRTC consent and reconnection on one machine. Transport fixtures exercised cancellation, stale callbacks, timeout, version mismatch and a trade interrupted both before and after host commit.
- The boss-return-portal aggregate stops when a partially cleared tower saves and reloads without reconstructing its portal. The new portal consent case passes before that failure. The packaged release smoke test also times out waiting for its startup marker. Both failures reproduce on f196b51 and the patch.

## Oathkeeper Spirit costs

- All 13 class abilities spend Spirit in their original, Holyknight and Sinner forms. Base costs range from 7 Spirit for Oath Strike to 32 for Last Rite. Divine Leap costs 14 on tap and 19 at full charge before modifiers. Litany of Iron and its morphs pay both startup and upkeep in Spirit. Shared Block uses its existing Stamina rules, and Sinner health sacrifices still apply where authored.
- Charge affordability, the deduction and HUD readiness use the same cost rules, including Last Rite’s capstone discount. The dedicated combat check passed all 39 forms, including zero Stamina, insufficient Spirit, charged release and channel depletion. Caravan leveling, morph combat, weapon Spirit recovery, engineering and the build passed.
- The older Oathblade comparison still stops on the Fellhunter Execution Window progression-category mismatch reproduced on the starting revision.

## Explicit quest tracking — December 4, 2026

- Source observation: clicking a quest title previously pinned it, with no untrack action. The HUD selected a story fallback when the pin was empty. A separate short-landscape CSS rule hid ordinary quest banners on mobile.
- The Quests tab now separates browsing from its Track Quest / Untrack Quest button. Tracking replaces the single selected quest. Untracking removes the quest HUD and saves an explicit suppression flag, so story fallback and profile reload cannot restore it. Existing profiles retain their story default until they untrack. The caravan's separate instructional overlay remains active during its tutorial.
- Short landscape screens show the ordinary tracker in the space below the minimap, with its height limited before the skill and utility controls. On the smallest safe-area layouts only the title fits; the full objective remains in the Quests tab.
- Passing contracts: tracking defaults, exclusive switching, invalid/completed selections, independent actor state and profile normalization; desktop mouse, keyboard and controller confirmation, mobile touch, HUD removal/reappearance and untracked profile reload. Mobile HUD checks passed 168 Chromium/WebKit viewport, safe-area and skill-count combinations. Engineering 13/13 and the production build passed. Browser checks use emulation; physical phones and live online peers were not tested.

## Skill icon readability

- The icon catalogue has 106 active silhouettes with individual accent strokes and 227 benefit engravings for passive, weapon, bloodline and Expertise nodes. A third chromatic swatch complements the existing class and skill-line colors over their dark ground. The duplicate Bronze Peal and Procession Vigil silhouettes now have their own artwork.
- Eight recurring marks distinguish healing, movement, damage, defense, support, control, summons and transformation by shape. Healing uses a coral cross and movement uses a forward arrow. HUD, trees, skill details and morph previews draw from the same art. Role labels in the skill menus follow the selected form. The 160 forms carry their respective palettes, emblems and role marks.
- The icon check verifies all 493 active, passive and morph designs, exact shipped assets, catalogue uniqueness and HUD-to-preview agreement. Visual review used 40-pixel icon sheets and browser views. Desktop tree and morph navigation, touch HUD and assignment, the morph combat suite, engineering and the production build passed.
- Two older checks also fail on the starting revision. The tree data fixture expects four Vampire foundation nodes and the mobile tree fixture expects an Inventory tab while a description sheet is open. Touch verification used browser emulation.

## Quest NPC combat buffers

- Allied and neutral quest givers, objective NPCs and Guild vendors now have a local protected radius in unsafe areas. Eligibility uses playable quest definitions and the dialogue system, and is reevaluated as NPCs move, disappear or become hostile.
- Pursuing enemies cancel their attacks, drop their target and retreat through the existing collision system. Enemy target selection and incoming hits respect each party member’s position. Arena-controlled main bosses retain their scripted movement.
- Passing checks cover melee and ranged attacks, boss splash damage, pursuit after leaving the buffer, neutral and hostile NPC eligibility, separate co-op targets, and an archer retreating during Scout Hessa’s dialogue in the browser. Enemy pursuit, enemy combat, boss pressure, dungeon boss co-op, Mercy flow, engineering and the production build passed.

## Orrakai opening quest flow

- Mael redirects players with an unfinished Mara introduction. The briefing and the turn-in expose the required response first. The opening tracker defaults to the main quest when no quest is pinned, shows the three errands individually, and keeps the South Road Guard’s Old Well clue below the current town objective. Callworth still introduces the authorized Old Well investigation and the wreck remains in its later stage.
- Accepting the errands requests a profile save through the existing game save path. The spare-flask outcome is recorded by the existing choice flags and acknowledged by the displaced farmer after Mael’s turn-in. The existing POI ledger credits earlier wreck evidence once its investigation is active.
- The Lower Road uses shared map and collision coordinates. The Road Scout points out the Nav Stone and broken wagon, with visible direction and danger signs from the road approaches. The Root & Retort floor runner crosses a wider passage with matching wall art and walkable cells.
- Passing browser coverage includes fresh Mercy state, the early Mael conversation, keyboard movement through the shop, the briefing checkpoint with unload saving suppressed, a partial save, both flask outcomes, the South Gate route with rendered signs and live encounter placement, and the tracker in emulated mobile landscape. The full Mercy and Act I flow passed 43 save checkpoints, including a legacy early-wreck clue. The Act I campaign, town watch, exit migration, engineering 13/13 and production build passed.
- The older Orrakai reconstruction suite expects the Guild Clerk’s former object kind and fails at the same assertion on the starting revision. Physical mobile play and live online co-op were outside this pass.

## Thornbinder Ironroot Slam and Wildshape

- Ironroot Slam and Wildshape replace Briar Hook and Thorn Burst under their original skill IDs. The tree unlock, level-up slot, hotbar, selected morphs and mastery carry forward. Wildshape consumes basic attack presses before the weapon moveset and leaves gear and inventory intact. Its temporary combat state is excluded from saves.
- Ironroot uses a charged wedge, a short rose-shield bash, or terrain-clipped piercing thorn spears. Wildshape's three strikes use the same authored sequence across weapon families. The Petalknight guard only reflects prevented damage into the hostile damage path, capped at 12 per hit and 30 per form. Existing reactive thorns yield to that cap during the rose form. Fae's final volley shares one hit ledger and one visible healing flight across all three lanes.
- The effects reuse Thornbinder root and briar colors, the existing Fae butterfly wing frames, and Petalknight's pixel rose stamp. The release outline uses the same angle and range as target selection and shortens at cover. Enemy warnings render over the ground effects. The existing Elder Thornbeast keeps its separate thorn-mouth impact.
- Passing coverage includes 36 form and weapon-family combinations, unarmed and shieldless loadouts, gear swaps, charge timing, boss resistance, terrain, guard caps, solo and co-op target selection, and a profile created by the starting revision. Browser checks cover keyboard and mouse aim, an emulated gamepad, WebKit touch, all three hits while repositioning, and visible enemy telegraphs alongside the new effects. The 456-cast morph suite, engineering 13/13 and the production build passed. The Garden/Grave protected-definition fixture and Combat Tempo catalogue count fail on the starting revision as well. Physical hardware and live online sessions were outside this run.

## Automatic class skills and skill-tree purchases

- Each of the seven playable classes grants four active skills through the existing level-up schedule. The tree catalogue strips duplicate unlocks before building the purchase graph. Eleven nodes retain their passive bonuses and original saved IDs and get passive icons. Six unlock-only nodes are removed. Techniques downstream of removed nodes use their surviving prerequisites.
- Tree version 18 preserves skills learned from legacy purchases, including early purchases, along with mastery and existing assignments. Removing unlock-only purchases restores their skill points through the existing spent-points calculation. New passive purchases grant bonuses only.
- The caravan leveling suite verifies the four grants per class, passive purchase and reload, legacy refunds, and respec. Class-tree verification passed all 149 nodes across seven class trees and 552 purchase steps. The browser suite passed 120 tree and viewport checks, including purchase, keyboard and controller. Waverider summon tests, engineering 13/13 and the build passed. The broader Vampire foundations, Oathkeeper protected-form hash, Combat Overhaul Orvane Peal, and Expertise morph assertions also fail on the starting revision.

## Mobile attack target and caravan instructions

- The circular Attack button now scales to 165% of a skill button, and the centered sword glyph fills 70% of its diameter. The caravan tutorial sits in the HUD stack between player stats and party frames. The regular quest tracker retains its existing placement.
- The native touch check verifies that a tap near the enlarged Attack rim performs a light strike, holding still releases a heavy strike, and the joystick and skills remain usable. The WebKit caravan check verifies that the banner is aligned beneath the stats and clears the attack controls. Engineering 13/13 and the production build passed.

## Unified Character Creator

- New profiles now choose a class and appearance together. The Class control uses the current class availability and Eldritch unlock rules. Class changes restart the demonstration. Appearance changes keep its timeline and update the staged actor. The new podium depicts one arch and one continuous dais.
- The creator constrains hairstyles to the selected build, including Random Look. New profiles use the existing face, facial hair and accent defaults. Saved profiles can update their appearance with the existing class locked. Back from an unstarted primary profile returns to the main menu. Start Game still creates and saves the chosen character and begins the caravan cinematic.
- Added two pink, two purple and two aquamarine shades to the six existing creator colour controls and the tailor's preset dye row. Red eyes are excluded from the selector and Random Look. Existing red-eyed characters retain their saved colour, which appears as a legacy selection until they choose another option. Browser checks cover all six colour cycles, appearance reload, all six dye applications and reloads, and the compact tailor layout.
- Browser verification covers seven selectable classes across 42 class-detail layouts, contrast of at least 4.5:1, controller reachability, unlock codes, legacy saves, appearance restrictions, and creation into the caravan. The preview suite verifies distinct animated frames and timeline cleanup. The caravan suite covers desktop keyboard and controller, mobile WebKit touch, defeat and recovery. See [Character Creator](creator-class-information/README.md) for the podium art reference.
- The broader phone dialogue smoke check stopped on the Leave button's touch-target size before reaching the creator. The dedicated creator and caravan checks passed.

## Seamless overworld road junctions

- Source inspection found that the Act I ground renderer painted each road and its outline separately. A branch drawn later could put its verge across a through road. The continental renderer also picked one road per collision tile, leaving gaps where roads met, and changed the whole view's ground pass as the camera crossed Eastwatch.
- Both ground caches now sample a common graded road surface. Roads share a continuous verge at joins and transitions from soil to paving. Wheel wear, chipped stone, gravel and cracks are fixed to map coordinates. Bridges, stairs, walls and collision retain their authored footprints. The western ground pass clips at the world boundary so mixed views keep the same pixels while panning.
- The road surface browser check verifies order-independent intersections, crack pixels, bridge and stair exclusion, matching chunk edges, and pixel-identical ground while panning across Eastwatch. It renders four actual overworld locations in desktop Edge and mobile WebKit.
- The Act I access check, Eastwatch border check, engineering gate and production build pass. The older continental travel suite still expects the former Eastwatch gate message. The same assertion fails on the starting revision.

## Adventurers Guild and Eastwatch progression

- The Guild Shop uses the existing market overlay and world day cycle. Chapter and rank access, gold, daily stock and inventory acquisition are checked at purchase. The host owns shared stock and validates remote purchase requests before sending the guest’s updated inventory.
- Passing Guild Shop checks cover rank locks, regular-gold purchases, merchant exclusivity, shared sell-outs, reloads, dawn rollover, Mythical level requirements and the host’s remote purchase handler. Edge keyboard and mobile WebKit touch purchases passed. External peer connections were outside this check.

- Orrakai and Saint Orvane use the quest log for personal Guild contracts and the existing dialogue, journal and contributor rules. Rewards are paid on claim. Reliable boss proof and prior bounty payments carry forward.
- Last Dawn Keep chooses the story encounter or the Guild encounter at the sanctum stair. Both use the same boss identity and combat. Guild victory opens Eastwatch and allows an independent Act II commission with Examiner Sera. A later Act I story visit can run the narrative encounter without a second first-kill award.
- The authored audit maps each current Act I overworld kind, fixed elite, world boss, dungeon guardian and boss to the Guild register. The Abandoned Mine currently exposes only its first floor through the side-zone entry point. Its contract targets the accessible wraiths. Act II Seraph accords and confirmed victories have distinct archive statuses.
- The pre-existing Orrakai layout suite expects `orrakaiGuildClerk` to have its former `guildClerk` kind. The same assertion fails on an isolated checkout of the starting revision. The current Guild suite verifies recruitment through the actual NPC.
- Verification coverage and the full commission roster are listed in [Adventurers Guild](ADVENTURERS_GUILD.md).

## NavStone interaction and combat-independent fast travel

- NavStones now use the existing travel interaction badge with a folded-map glyph. Interacting discovers the approached stone and opens the map tab directly. `ui.openGameMenuTab` routes local co-op actors to their own iframe menu, including a tab queued while the document loads. Remote actors cannot open a menu on the host's screen; a guest's local NavStone interaction opens its local map while travel remains host-authoritative.
- Removed enemy-proximity, remote enemy preview, recent-danger, attack, heavy-charge and hit-flash blockers from NavStone travel. Discoveries, Eastwatch access, one field ration, a living/gathered party and passable landing positions remain required. Successful travel clears party attack/channel/charge input through the existing travel cleanup before relocating actors. The unrelated map Return to Orrakai action retains its own rules.
- Passing: `verify-nav-stone-travel.mjs` exercises a real four-player teleport with enemies at both ends and recent/active combat, unchanged HP, one ration, cleared attacks, valid landings and failure cases without cost. `verify-nav-stone-menu-browser.cjs` checks near/far badge pixels, desktop keyboard and mobile WebKit touch interaction, discovery, real map-button travel and P1–P4 isolated map documents. Existing travel prompt, continent map, Keep sanctuary, Eastwatch, engineering 13/13 and build checks passed. Physical handheld and live online sessions were not tested.

## Boss basic strikes, pursuit and control immunity

- Source inspection found explicit zero-speed assignments and idle recovery returns in the Custodian, Grove Mother, Foreman and human Veyreign controllers. `bossPressure` now supplies collision-checked pursuit and a serial, telegraphed close-range basic strike during free recovery windows. Malakar, royal Veyreign and generic/Act II bosses use the same behavior. Signature cooldowns keep advancing during basics. Authored attack travel, phase transitions, introductions, transformations and inactive arenas retain their gates.
- Weapon knockback/stagger, Bastion Bash, Red Maw pulls, morph chain/pull helpers and separation now honor shared boss identity. Boss decisions clear external slow, root, stun, stagger, freeze and silence timers. Damage conditions, vulnerability debuffs and ordinary-enemy control remain intact. Basic strikes use one locked cone for warnings and real party/summon hits; dead/inactive arenas cancel unfinished strikes.
- Passing: `verify-boss-pressure.mjs` covers 17 controller/type cases, pursuit under attempted control, delayed real damage, stationary windups, dodging behind the cone, cancellation, terrain/cover, pause, a secondary player and real bash/heavy hits without displacement. `verify-boss-pressure-browser.cjs` verifies Alder in his authored arena in Edge and mobile WebKit: walking, visible warning, dodge, repeat-view invariance and serial signature windup. Enemy combat 16/16, pursuit, boss summons, Malakar climax, Veyreign feral, Orchard, Grove, Act II campaign, 152 morphs/456 casts, engineering 13/13 and build passed. Physical handheld and live online play were not tested.
- Iron Mire's first seven combat/quest checks pass, but its line-88 Ash Coin inventory-count assertion fails (0 versus 80). The identical failure was reproduced in an isolated archive of starting commit `7f5bb58`; it is not counted as passing coverage or attributed to this boss change.

## Cryomancer Frost Beam

- The Cryomancer form of Water Torrent is a six-second hold channel. It costs 4 Spirit to start and 7 Spirit per second before modifiers. It holds the nearest visible enemy it acquires, switches on defeat, range loss, or line-of-sight loss, and returns to automatic targeting after steering ceases. Directions from keyboard, sticks, drag, or a moving mouse override the lock. The existing Cryomancer effects apply paced Chill and resistance-aware control.
- Passing checks cover nearest-target selection, both line-of-sight and range loss, immediate steering, neutral co-op input, precise wall clipping, uptake and depletion, release, and boss freeze resistance. The Edge combat lab verified the rendered beam, mouse steering, automatic reacquisition, and release. Sunken, live aim, icon, online protocol, and full morph suites also passed. The legacy Cryomancer suite still stops at its existing morph-selection fixture. Live network play and physical touch controls were not tested.

## Waverider Maelstrom balance

- Maelstrom and Abyssal Maelstrom use a 175-unit base radius (previously 205), a base activation cost of 7 Spirit (previously 6), and 27 Spirit per second before modifiers (previously 21). The existing Flow bonuses and shared damage and visual boundary still apply. The original form retains its existing Waverider cast refund.
- Passing: Sunken simulation and Edge combat-lab suites, Waverider identity browser checks, the full skill-morph suite, engineering 16/16 and the Pages build. The legacy Cryomancer suite also fails its initial morph selection in an isolated checkout of the starting revision. The full skill-morph suite passes its Cryomancer casts.

## Waverider support includes allied summons

- Mending Current and Bubble Ward now include living party summons in original, Sunken and Cryomancer support. The shared resolver deduplicates references and rejects dead, removed, dismissed and inactive recipients. Sea Nymph triage uses the same eligibility while preserving its range, line of sight, single-target priority and cooldowns. Player discovery/ownership and other classes' support target lists are unchanged.
- Summons receive the caster's support scaling. Cryomancer defense now mitigates basic and advanced enemy damage, expires in simulation and clears on reload without mutating live shields. Bubble Ward renders on summons. Skill and morph descriptions name player/summon recipients.
- Passing: `verify-waverider-party-support.mjs` (P1–P4 casts and nymphs, all forms, all eight player/summon recipients, exclusions, duplicate protection, real hits, expiry and save cleanup); `verify-summon-ward-visuals.cjs` (Edge and mobile WebKit); existing party support/taunts, Waverider summons, Sunken, Bubble Ward save and 152 morphs/456 casts; engineering 13/13 and build. Live online and physical handheld sessions were not tested.
- Existing `verify-support-progression.mjs` fails at line 65's no-Warding-award assertion. Reproduced unchanged in an isolated archive of starting commit `0e50de6`; it is not attributed to this support change or counted as passing.

## Hostile human walking

- Source observation found that the hostile human adapter supplied seconds directly to a rig whose player and friendly-NPC clocks advance nine ticks per second. Hostiles therefore held each authored walk pose much longer. Their adapter now accumulates the matching clock only when displacement is observed; stationary/blocked actors settle, recall-sized jumps reset it, and additional views cannot advance it. The state remains transient and retains existing attack/cast priority.
- Act II human troops carrying bespoke Seraph sprite tags now delegate to the shared fitted human renderer. Nonhuman/spectral troops retain their own art. Kaedros retains his bespoke guardian body but uses the shared human locomotion sampler for active leg strides/lifts and movement-facing, replacing a zero-valued legacy walk clock. Stats, AI, equipment, saved IDs and other bosses' anatomy are retained.
- Edge and mobile WebKit passed the new hostile-human suite: eight human kind aliases at four frame rates, 224 body/faction/direction cases, 2,016 exact shared-foot rendering comparisons per engine, movement/idle/recall/view invariance, Act II routing, guardian steps and five production enemy-AI pursuit fixtures. Enemy combat 16/16, pursuit, Act II campaign and browser checks, engineering 13/13 and build passed. Reviewed the faction walking gallery. Physical handheld and live online play were not tested. Details are in [HOSTILE_HUMAN_WALK.md](HOSTILE_HUMAN_WALK.md).
- The older `verify-enemy-overhaul.mjs` stops at its line-54 collectible loot-delivery assertion (zero drops versus one expected), before its movement checks. The same failure was reproduced using an isolated archive of the unchanged starting revision; it is not counted as passing coverage here.

## Additional Reef Golem walking frames

- Appended two generated passing-step poses to all three parent and fragment forms at each of five mastery stages: 60 new runtime frames. The six atlases now have eight columns (1024 × 720). Pixel comparisons against the starting atlases passed for all 180 original frames, including idle and combat. New frames use each existing atlas's palette, native-sized sampling and foot registration. Source column gutters are normalized separately to avoid shrinking a passing pose because of uneven transparent margins.
- The travel-based gait now inserts frames 6 and 7 while retaining the prior stride length, cycle-speed caps and quarter-cycle footfall holds. Tests count contacts rather than raw pose changes, and require both additional frames in every parent/fragment walk. Sea Nymph playback is retained.
- Edge and mobile WebKit passed 330 crops/mirrors and 45 movement timelines with both additional poses and unchanged action priority. Motion tests pass all forms/stages/fragments across 20/30/60/120 simulation FPS. Waverider combat, engineering 13/13 and build passed. The complete authoring pipeline reproduced all six final PNGs byte-for-byte. Reviewed the production-render movement contact sheet. Physical handheld play remains untested. Details and built-in imagegen prompts are in [REEF_GOLEM_WALK_FRAMES.md](REEF_GOLEM_WALK_FRAMES.md).

## Waverider summon movement playback

- Source observation traced the rapid stride playback to the shared `walkTime += dt * 5` clock multiplied by 1.6 in the Waverider renderer, producing eight pose changes per second. That clock also advanced while idle and the moving flag could be set even without successful travel.
- Sea Nymph movement now retains its approved four-beat idle float across starting and stopping. Reef Golems and their fragments use travel sampled once per simulation update, before separation nudges, with planted passing poses between opposite strides. Parent cadence is slower than fragment cadence; sprint catch-up is capped, stopped/blocked travel settles, recalls reset feet and short sideways corrections do not flip the whole body. The existing attack/hurt selection keeps priority. All sprite bytes and gameplay movement rules are retained.
- `verify-waverider-motion.mjs` passes every morph, five mastery stages and fragments at 20/30/60/120 simulation FPS; it covers blocked travel, small corrections, recall, catch-up, stable facing, pause, repeated views, legacy-clock network projections and real summon follow updates. The Edge/mobile WebKit art suite passes all 270 crops/mirrors and 45 timed movement sequences, preserving nymph floating frames and attack/hurt priority. Reviewed the quarter-second production-render contact sheet. Waverider combat, summon positioning/recovery, engineering 13/13 and build passed. Physical handheld play and live online movement were not tested. See [WAVERIDER_SUMMON_MOTION.md](WAVERIDER_SUMMON_MOTION.md).

## Discovered NavStone death respawns

- Source inspection found that nearest-stone selection ignored saved discovery, and respawn attempted to discover the destination after arrival. Selection now requires the shared party owner's `worldMemory.stones` entry and still respects Eastwatch access. Retired saved IDs and saved coordinates cannot create destinations. Respawn no longer calls discovery.
- If no discovered stone is eligible, recovery uses the surface world's ordinary spawn without unlocking a stone. The legacy dungeon entrance shortcut also requires discovery. Death prompts and recovery messages describe the discovered-stone route or starting-point fallback.
- `verify-discovered-nav-respawns.cjs` passed 29 production browser contracts: a nearer unknown versus farther discovered stone, saved discoveries, locked eastern destinations, all four player slots, P4 bleedout, four-player wipe, dungeon/side-zone/tower deaths, legacy dungeon recovery, unchanged discovery IDs and a walkable no-discovery fallback. These use isolated Edge fixtures; live online sessions and physical handheld play were not tested.
- Existing desktop keyboard, controller and mobile touch death-screen checks, Castle human/feral and co-op retry contracts, Eastwatch border checks, engineering 13/13 and the build passed. Death-screen and Castle retry fixtures now explicitly seed their expected destination as discovered.

## Reef Golem model replacement

- Replaced base, Sunken and Glacial parent and fragment atlases with pixel art following the three supplied concepts. Each parent has five separately drawn evolution designs and six poses per stage. Each morph has a dedicated compact fragment design exported at five native sizes. Shell plates, barnacles, kelp and a starfish define the base; abyssal fins, coral, teeth, jellyfish motifs and a cyan lure define Sunken; ice plates, frozen coral and icicles define Glacial. The existing 128 × 144 cell layout and frame selection are retained.
- The export fits complete six-pose rows around one registration, limits each source-derived palette to 32 colours and keeps alpha binary. A shared input helper performs palette reduction and transparent-row detection for both summon authoring tools. Re-exporting all three nymph atlases through the shared helper reproduced their prior bytes exactly.
- Edge and mobile WebKit passed 270 runtime art crops and 270 mirrored poses per engine, covering all six changed golem atlases and the nymphs. Each pose is distinct, mastery size grows and cells retain clear borders. The Waverider runtime suite passed split limits, inherited morphs, group cooldowns, dismissal and owner-death cleanup alongside its other contracts. Production scene, punch and HUD portrait fixtures were reviewed. Engineering 13/13 and build passed. Physical handheld play and a full combat playthrough were not performed. See [REEF_GOLEM_ART.md](REEF_GOLEM_ART.md) for exports, local source files and prompts.

## Glacial Sea Nymph and Frostbloom

- Replaced the Glacial atlas with five separately drawn evolutionary designs and six poses per stage. The final reference drives its ice crest, white hair, crystalline armour, wing-like fins and icicle-edged tail ribbons. Atlas dimensions, mastery milestones and native sampling remain compatible. See [GLACIAL_SEA_NYMPH.md](GLACIAL_SEA_NYMPH.md) for the source, export and generation prompt.
- A successful Glacial nymph bolt can release Frostbloom every seven simulation seconds. It applies the existing slow for three seconds within 90 world units of the impact, scaled independently by existing elite/boss resistance. It checks hostile living targets, immunity and line of sight; healing/warding keep priority. The relative cooldown survives saves. The burst uses the existing pixel-art Cryomancer presentation and applies no secondary damage.
- Passing contracts cover area bounds, walls, friendly/dormant/removed/dead/immune targets, existing stronger slows, per-target resistance, repeated attacks, zero-dt updates and save/reload cooldowns. Edge and mobile WebKit passed 270 art crops, 90 mirrored nymph poses, a real summon/bolt/area-slow cast and three production burst-render frames per engine. Waverider behavior, 152 morphs/456 casts, engineering 13/13 and build passed. Scene, cast and HUD portrait fixtures were reviewed; physical handheld play was not measured.
- The older `verify-cryomancer.mjs` stops at its morph-selection setup assertion. The same failure was reproduced against an isolated archive of the unchanged starting commit, before this pass's combat changes. It is not counted as passing Cryomancer coverage.

## Sea Nymph pixel-art correction

- Sunken now follows the supplied abyssal concept with fin ears, a shell crest and shoulder structures, violet membranes, cyan eyes and an angler lure. Five separately drawn evolution designs replace the scaled-only Sunken progression. The exporter detects source row gutters to avoid cut crests and neighbouring-row fragments. Base and Cryomancer exports are unchanged. Edge and mobile WebKit passed the 270-crop and 90 mirrored nymph checks per engine; production scene, cast and portrait fixtures were reviewed. Waverider runtime, engineering 13/13 and build passed. Physical handheld review remains unperformed.
- Replaced all three Sea Nymph atlases with raster artwork based on the supplied water-spirit concept and the established summon art. Six pose exports, five mastery size stages, native atlas dimensions, animation selection and all gameplay rules remain compatible. Each form has 32 colours and hard alpha. Authoring/export details and the generation prompt are in [SEA_NYMPH_ART.md](SEA_NYMPH_ART.md).
- Edge and mobile WebKit passed the 270-crop Waverider art contract and 90 additional mirrored nymph pose checks per engine. Reviewed production scene fixtures beside the player, both facings, cast release and the HUD portrait. The Waverider summon runtime suite, engineering 13/13 and build passed. Physical-phone play and a full combat art review were not performed.

## Castle Veyreign surface

- **Implemented.** The old freestanding facade and perimeter entrance were replaced with an elevated estate, a full-width stair cut into collision-backed rock, straight curtain walls, a walk-through gatehouse, and two explorable side wards. The hall roof reveals an interior stair to the existing five-floor dungeon. The entrance, Nav Stone, exterior guard and cache IDs remain stable.
- **Save behavior.** Older dungeon returns resolve the new hall landing. Old surface positions inside revised masonry recover locally. Wounded guards with saved positions inside the new construction resume at their authored posts with their damage intact.
- **Coverage.** The surface verifier checks stair width and side blocking, ward access, guard footprints, interaction range and line of sight, discovery, and legacy saves. Edge rendered the estate at several distances and confirmed a real keyboard walk from the approach through the gate and hall into floor one. The walkthrough suppressed combat to isolate traversal and entry. Remote co-op traversal was not exercised.
- **Art and reload.** The castle ground passed a moving camera origin into a context that was already translated, so its cobbles, flagstones and earth slid during movement. Those materials now sample the fixed estate coordinates. The stair, roofs, masonry, braziers and harvestable trees use the existing raster art, and two unsupported props use authored alternatives. Profile startup keeps the loading screen over the first frame while the scene's art decodes. Asset errors settle without trapping a profile, and unrelated atlases can continue loading in the background.
- **Art verification.** `verify-world-art-loading.cjs` held the terrain and regional atlases during reload in Edge and WebKit at an emulated mobile size. The loading screen stayed up across partial arrivals and cleared while an unrelated sheet was still held. Three sampled ground materials stayed fixed across integer and fractional camera pans within canvas channel rounding. An injected missing atlas still allowed entry. The packaged startup recovery suite passed in both engines.

## Saint Orvane

The 122 × 98 city loads through the South Gate of the continental ramparts. The possession and dialogue IDs for Sister Elian, Kaelen Dusk and Examiner Sera remain in use inside the city. A separate stock list serves the quartermaster, alchemist and canticle scribe. Chromium exercised entry through the gate, the loading overlay, a canticle purchase, save/reload inside the city, and return to the continental road. Model checks covered resident reachability, gate collision, exclusive stock, learning both canticles, and the Act II testimony chain. Remote multiplayer travel and shopping were not playtested.

## Three Seraph realm approaches

Each highway branch has its own roadside markings and arrival court. The interiors add a Bastion muster passage, an Ossuary memorial gallery and a diagonal observatory crossing. Room inlays and boundary masonry follow each realm. The Act II campaign and overworld suites passed, including objective reachability, relic resolution, old-instance repair and road continuity. Chromium rendered all three dungeon arrivals for side-by-side inspection.

## Dungeon atmosphere

Dungeon and side-zone floors use site-specific light geometry and airborne materials, with seeded variation for generated floors. The pass draws behind actors and attack warnings. Reduced-motion mode holds the particles still. Chromium verified visible atmosphere pixels on five generated dungeon maps. Dungeon floor progression and boss animation contracts passed. Whole-room visual balance across every floor and physical handheld performance remain unmeasured.

## Overworld light and depth

Overworld and travel-route rendering now places directional shadow bands below actors and softly lit haze and drifting motes above them. Nearby fires, lanterns and Nav Stones cast local light on the ground. These passes consume camera and scenery data and leave collision, combat and saves to their existing systems. Visual tuning on physical handheld devices remains unverified.

Established October 31, 2026. Evidence comes from the
[engineering audit](RUNALIS_ENGINEERING_AUDIT.md) and
[validation record](engineering-audit/VALIDATION.md). Update status and evidence
when behavior changes. Director-specific IDs remain linked to their owning audits.

CRITICAL = demonstrated save loss/core corruption or comparable failure;
HIGH = serious ownership, reliability or trust fault; MEDIUM = bounded defects,
meaningful duplication or coverage/coupling risks; LOW = cleanup with limited impact.
An investigation is not a demonstrated defect. File length and dependency cycles
do not establish severity by themselves.

## Exploration and pursuit music

- The original exploration score opens with plucked lute and low bowed strings in 6/8. Flute, answering strings and a walking drum enter across the phrase. Capital, road and dungeon settings vary pacing and orchestration. Dungeon phrases also use the parallel minor. Enemy engagement interrupts with a drum and horn downbeat and a 3+3+2 pursuit rhythm. Clearing danger resumes the interrupted area's phrase. Boss music retains priority.
- The music browser suite renders a 48-second stereo passage through the game scheduler and mixer. It checks the quiet opening, fuller middle, enemy detection, prompt percussion on entering combat, phrase recovery and silence after pause. It also rejects friendly actors, training dummies, dormant enemies and returning enemies as threats. The fixture measures synthesized output; physical-device playback latency is unmeasured.

## Active skill feedback

- Oath Strike, Bastion Bash, Practical Strike, Tidal Cut, Divine Leap, Riptide Step, and related close-range forms now draw a short-lived outline using their cast's actual sweep or impact footprint. Enemy body overlap counts at the edge and intervening terrain blocks contact. The Tidal Cut footprint includes charge and Flow, and the splash on the Petalknight cleave has its own outline.
- The melee browser verifier checks 17 forms in Edge and mobile WebKit emulation for near, side and edge contacts, misses, barrier occlusion, target caps, cast direction, and Canvas fading. The build, engineering gate, class morph, aim-assist, caravan-leveling, Sunken and Vampire suites passed. Older Oathkeeper checks reproduce the Deathknight Funeral Urn hash, starter weapon category and Second Wind healing assertions on the baseline revision.
- Successful releases carry the resolved skill motion, material and morph palette into the front-layer renderer. Small deterministic bursts use the world effect clock. Held Block emits its cue on entering guard. Casts and direct hits use short synthesized accents through the existing sound mixer.
- The feedback browser suite draws all 102 skills and 156 alternate forms through the world renderer and synthesizes their releases in offline Web Audio. It checks visible pixels, signal level and distinct images and waveforms among each skill's forms. The class morph suite also checks the emitted release record during 444 casts.
- Charge initiation and each tier use the held form's timbre. Impacts now lead with a short contact mark, followed by directional fragments or a ground ripple and material-specific resonance. The browser suite samples three impact frames per form, renders cast and hit audio separately, and checks both charge tiers for chargeable forms. A live arena cast confirmed Field Dressing's linen strips and braced pose. The skill has its own icon, and the eight previously missing Vampire motion profiles now resolve through the existing pose renderer.
- The broader art suite completes its active-skill checks and stops at the shared Hemorrhage passive emblem. The combat-overhaul suite resolves every active motion profile, then tries to cast Litany of Iron from slot 3 after loadout normalization places it in slot 1. The earlier Block mastery and morph menu pointer checks remain open. Physical speaker playback and live network mixing were not auditioned.

## Waverider summon pacts

- Hydromancy's exclusive summon pact is now a free level-6 Core Skill. Reef Golem is the default and Sea Nymph can be selected from the same Core slot. Ability and profile normalization reject the unchosen summon. Old paid pacts retain their learned selection and recover their spent points. In a malformed save containing both old pact nodes, Reef Golem takes precedence.
- Reef Golem uses melee companion navigation, armour, stagger and summon threat. It reserves two of the eight companion spaces and produces two weaker fragments on defeat. Each fragment uses the same source skill, morph and visual mastery, and the group's cooldown starts after both are gone. Sea Nymph uses ranged companion positioning and spends its action on healing or protective bubbles when eligible party members or their summons need support. Its shield uses the existing Bubble Ward absorption path. Sunken strikes use existing pressure burns and Cryomancer strikes use the existing slow timer with enemy control resistance.
- Nine authored raster atlases cover the Reef Golem, fragments and Sea Nymph in all three forms at mastery 1, 5, 10, 20 and 50. Edge and mobile WebKit verify 270 runtime animation crops and 45 distinct summon appearances, distinct pact icons, and matching morph tooltips. Runtime fixtures exercise both purchases, respec and reload, every reachable combat tier under the normal Mastery 5 and 10 morph gates, fragment status inheritance, bounded splitting, group dismissal and cooldowns, ward absorption, ranged evasion and support priority.
- A second art pass retained the original poses, proportions and ground pivot and painted in native 128 × 144 cells. Shell ribs, coral, seaweed, ice facets, bioluminescent seams and wave highlights now use single-pixel accents and clustered shading based on the shipped Fae and Rose Siegebeast atlases. Both browser engines passed the full 270-crop check for hard alpha, clear borders and distinct stages. The Waverider runtime suite and production build passed.
- Existing summon evolution, positioning, recovery, Sunken and 456 morph cast fixtures pass. Lich and Fae legacy suites reproduce an older summon-summary text mismatch on the starting revision. The full icon authoring script still detects the existing Wayfarer Sweep duplicate path. Both new shipped icons decode through the tree icon path. Live remote co-op and physical handheld performance were not measured.

## Caravan opening and class progression

- **Playable opening.** The first raider awards enough combat XP for a fresh character to reach level 2. A torchbearer gives the player a target for their signature. Two exploration rallies lead through a shieldbearer and bowhand to the captain's three-person seal guard. The pilgrim south of the road offers one heal and escapes. Defeated raiders and the rescue persist across loads. The reliquary then manifests an echo with Seraphel's silhouette and judgment attacks. Breaking its health threshold or surviving its assault triggers a final, road-wide toll. The echo has its own encounter ID and cannot yield a kill or campaign reward.
- **Illustrated opening and continuity.** New characters see The Journey and The Ambush after the creator. Both use the supplied stills, paced text, and a separate Interact confirmation. The playable encounter freezes while these cards are active. A fall anywhere on the road, including the last toll, switches to the illustrated Defeat card. Continuing fades through black to Mara's room and begins Mercy in Orrakai. The existing rescue checkpoint, earned XP, gold, and chosen character carry through. Reload resumes a pending card, and legacy saves in the middle of combat resume play.
- **Cinematic verification.** The browser verifier exercised a new character, gradually revealed copy, keyboard and controller confirmation, reloads at Ambush and Defeat, and recovery after an actual raider strike in Edge. WebKit with touch emulation exercised all three cards and restored movement between Ambush and Defeat. The longer playable opening and ordinary death suites passed.
- **Subtitle layout.** The opening uses bottom-centered white text with a thin black outline. The caption panel and Continue prompt have transparent backgrounds, and the extra dark gradient over the artwork has been removed. The caravan browser verifier checks the caption layout and styling on desktop Edge and across all three scenes at 844 × 390 in WebKit touch emulation.
- **Starter builds.** Levels 2 through 5 grant four original-form class skills alongside Block. Each build includes movement and recovery. The grants use empty slots, preserve manual assignments and cost no tree points. First-time purchase, placement and morph hints follow the player's actions and persist per character.
- **Passing contracts.** `verify-caravan-leveling.mjs` exercises all seven level 2 signatures, automatic builds, custom bars, respec, all nine defeat points, one-time aid, partial-wave reload and the final toll's health and time triggers. The morph suite exercises 148 forms across 444 casts. The desktop opening browser test kills the first raider with the starting weapon, reloads, casts Divine Leap, walks the two rallies, visits the pilgrim, witnesses the breach, faces the echo and wakes at Mara's. It accelerates enemy deaths in the two larger waves and the echo's health trigger. It then exercises purchase, assignment and morph selection with fixture-supplied points and mastery. The mobile browser test stands still until the first raider defeats the player, then reaches Mara's dialogue and Save & Quit. The separate death-screen suite checks ordinary respawn and gold penalties outside the opening.
- **Combat playthrough.** A separate keyboard and mouse Oathkeeper run cleared the shield line, cantor, vanguard and reinforcing captain at their normal health and damage, reached the apparition and woke at Mara's after falling in the boss encounter. The damage scaling and Legendary weapon suites also passed. The latter synchronizes its simulated level 100 character's skill grants before checking that equipping a weapon preserves the skill library.
- **Remaining checks.** The broad mobile suite subsequently fails its landscape character-appearance arrow height assertion (44 px). The compact creator CSS is present in the starting revision. The broad Act I browser suite stops at its retired Order Ledger before reaching the opening. The legacy Block mastery and skill-tree foundation suites also fail on the starting revision. Physical-device audio, remote co-op play and sustained combat balance were not playtested here.

## Act II and III continental roads

### Eastwatch border

- **Implemented.** The eastern curtain and southern wall enclose Echoryn against the map edges. Eastwatch Gate is the single break, with Castle Veyreign and Last Dawn Keep on the western side. A signed stone road starts at the Keep Nav Stone and meets the Pilgrim Road and Blackfen road beyond Eastwatch.
- **Progression.** Malakar’s first defeat opens the host’s gate, including clears in free roam. The same proof governs eastern Nav Stone destinations, route transitions and instance entry. Existing eastern saves without a Malakar clear resume at the Keep Nav Stone with their inventory and attunements retained. Guests receive the host’s gate presentation in the existing world snapshot.
- **Coverage.** The border verifier walks the gate and checks the full wall footprint, western and eastern access, saved first kills, old save placement and Nav Stone costs. The Keep descent suite exercises the actual Malakar death path with six classes. Edge rendered both gate states and the roadhead, then launched a profile and opened the sergeant’s dialogue by keyboard in both states. A live remote session crossing Eastwatch remains untested.

- **Waystations and wilderness traffic.** Five signed spurs lead to Sunmeal Mill, the Thirteen Bells, Rushlight Ferry, the White Sounding and Copper Tide Exchange. Each site has two local residents, supplies, a hearth and a protected, discoverable Nav Stone. Eastern roads and open-country patrol territories draw from eight regional pack compositions and ten civilian roles. A per-save roll and the existing encounter cycle determine traffic. Defeats, first kills and Nav Stone identities use their existing ledgers.
- **Verified.** `verify-eastern-waystations.mjs` walks the five track centerlines against production collision, checks the residents and supplies, attunes the stones and fast-travels between them. It compares two wilderness seeds, reloads a populated save and observes a fresh encounter cycle on a later visit. The Nav Stone spacing suite retains all nine established regional destinations alongside the campaign and waystation stones. Chromium rendered all five sites. Remote co-op and sustained pacing across the full map remain unmeasured.
- **Existing suite failure.** The broad enemy-density verifier stops at the empty entry refuge on floor one of Iron Mire Dungeon. The same assertion fails on the unchanged Git HEAD. The continental encounter, visibility, persistence and sanctuary suites run independently.

- **Implemented.** Six new workplaces have wandering residents and gatherable supplies. Pollarded groves, madder beds, glass outcrops and exposed mineral seams vary across the Marches, Heartlands, Causeway and Wastes. Ten named elite packs and four optional world bosses use the existing continental population, combat and reward systems. Each boss carries a distinct first-kill trinket.
- **Corrected during integration.** A roaming enemy can yield to a nearby co-op target while the host is outside detection range. Overworld world-boss kills award boss credit without writing the continent name into the completed-dungeon ledger.
- **Verification.** `verify-eastern-roads.mjs` traverses each patrol circuit with production collision, checks protected landings and approach notices, verifies all new spawn footprints and supplies, and exercises first-kill trophies, duplicate reward suppression and persisted boss defeats. The campaign browser suite observes the Cantor walking and detecting the player through the live update loop. Full-length balance and remote multiplayer play remain unverified.

## Act II campaign and admission

- **Implemented.** The Three Seraphs adds three independently visitable domains, physical relic custody, a host-owned admission decision, Zarynth's inner ward and the aqueduct finale. Character saves retain the admission, individual resolutions, outbreak outcome and completed instance state. Previous completed campaign records and earned rewards are retained. See [N-001 and N-002](RUNALIS_NARRATIVE_AUDIT.md).
- **Confirmed corrections.** The Shattered Choir no longer grants Act II completion. The Ascension Spire story callback requires the main boss and Act III progression. The new Concordant Gate verifies all three relics after party readiness. The Act II completion flag comes from Mael's final report.
- **Coverage.** `verify-act2-campaign.mjs` exercises reachability, all three duels, all three negotiated routes, the three aqueduct outcomes, unanimous admission, save and reload, and boss tell geometry. `verify-act2-browser.cjs` exercises profile launch, Mael's interaction, Ward denial, capital admission and Canvas rendering. Full-length balance and remote network play remain unverified.
- **Seraph polish.** The three domains now have separate trial annexes, animated pixel-art custodians and distinct mob silhouettes. Optional freight, funeral and parallax routes persist their intermediate steps. Attack volleys use a second committed warning before the follow-up hit. The instance repair adds missing fixtures and updates surviving enemies while preserving killed enemies and claimed caches. The model suite exercises retries, an interrupted trial, supply deductions, legacy instance repair and both bell volleys. Browser smoke checks draw all three custom bosses and trial fixtures.
- **Overworld density and traversal.** The prior continental blueprint held four authored Marches enemies and zero Heartlands residents. The Act II routes now have 17 roadside packs and six optional elevated garrisons with guarded caches. New pixel scenery distinguishes the harvest steps, headworks, signal ridge, burial bank, observatory shelf and estuary spillway. Each raised site has two playable stairs with collision-defined retaining faces. The public arrival courts remain outside the new packs’ aggro range.
- **Corrected route defect.** The Ossuary road crossed the solid Amberfield Grange. Its centerline now passes around the grange, with the approach and entrance using their existing identities. The continental runtime verifier now checks the current Act II opening quest and asserts that the archived quest stays inactive.
- **Overworld coverage.** `verify-act2-overworld.mjs` verifies 75 resident spawn footprints, two stair approaches per terrace, blocked retaining faces, protected courts, road continuity, streaming, and persisted defeats and cache claims. The continental runtime and access verifiers pass. Chromium drew all six sites and the updated Saint Orvane and Blueglass scenes using the production renderer. The browser campaign test also verified live engagement by the Blueglass guards. Sustained encounter balance and remote co-op combat on the new routes remain unverified.
- **Historical baseline.** `verify-world-rebuild-contracts.mjs` has the same two failures on the starting revision and the updated code. Its captured roster expects the retired `hollowCrown` quest and an older `nav-hearthmereFrontier-pilgrimBridge` stone.

## Correctness and progression: act first

### E01 · CRITICAL · Save migration/quota can discard characters · FIXED, local validation passed

- **System/evidence:** `gameSave.readProfiles/writeProfiles` removed legacy sources
  before confirming writes; co-op's parallel migration did the same.
  `emergencySlimProfileCollection` sorted and sliced to six profiles.
  Controlled storage scenarios passed 1/12 before the correction, 12/12 afterward.
- **Impact:** a failed migration could delete its only source; an otherwise
  successful emergency write could silently drop older characters. Malformed
  legacy co-op bytes were also deleted without a usable migration.
- **Correction:** cleanup follows successful writes in both paths; malformed/non-array
  legacy data remains; emergency slimming preserves the complete profile set.
  No persisted field/schema change or gameplay change. Removal: only the six-profile
  truncation and premature cleanup operations; no modules/content removed.
- **Dependencies/verification:** host/current/legacy and local co-op writers;
  `verify-profile-storage.mjs` covers failure, success ordering, malformed input,
  eight-character quota fallback and gold/inventory/XP/story preservation. Related
  migration/co-op suites, production build, co-op browser regression and twenty
  packaged save/quit cycles pass. CI now includes this regression. Not deployed.

### E02 · HIGH · Unreadable active saves can be overwritten · OPEN, reproduced

- **System/evidence:** `gameSave.readProfiles` catches parse errors and returns `{}`;
  `couchCoop.loadUnifiedProfiles` also returns an empty collection on parse/shape
  failure. In a disposable Storage mock, seed the active key with truncated JSON,
  then call `upsertProfile` for a new character: it returns `saved:true` and replaces
  the recovery bytes with only the new ID.
- **Impact:** recovery information disappears; load failure is indistinguishable
  from a genuinely empty collection. E01 does not solve this separate contract.
- **Correction:** distinguish unavailable/corrupt storage from empty storage and
  block destructive collection writes until recovery is explicit. Preserve/export
  original bytes; show a useful failure through existing menu/save boundaries.
- **Dependencies/verification:** coordinate both writers, title creation/deletion,
  co-op autosave and online guest `upsertProfile`; verify malformed JSON, wrong
  shapes, inaccessible storage, one malformed legacy key alongside valid data,
  successful recovery and unchanged unrelated profiles. Requires a small boundary/API
  design before implementation; do not add another silent backup/fallback chain.

### E03 · HIGH · Guest character updates bypass host transactions · OPEN, reproduced

- **System/evidence:** `onlineSession.hostMessage` accepts allowlisted gold,
  inventory/equipment/progression fields while `networkMenuBusy`. The controlled
  browser dispatch sets a disposable guest's gold to 987654321 and receives
  `character-accepted`; host gold stays unchanged. No public room/exploit was opened.
- **Impact:** imported-character trust extends into ongoing host-world economy
  updates; field-name allowlisting is not transaction authorization or schema validation.
- **Correction:** with Multiplayer, define permitted initial imports and menu
  operations, then validate/apply service transactions against host state. Preserve
  deliberate portable-character behavior. See [MP-002](RUNALIS_MULTIPLAYER_AUDIT.md).
- **Dependencies/verification:** guest menu services, workshop/shop quotes,
  character commits/acknowledgements, reconnect/save; test forged quantities/gold,
  malformed nested fields, stale revisions, legitimate purchases and host isolation.

### E04 · HIGH · Loot owner is a reusable session slot · OPEN, reproduced

- **System/evidence:** `lootSystem` stores `ownerSlot` and finds a current member
  by that slot. `audit-multiplayer-foundation.mjs` confirms a replacement profile
  in slot 2 receives three iron ore belonging to the departed profile.
- **Impact:** progression/rewards transfer between characters on leave/rejoin.
- **Correction:** stable character/session identity with explicit legacy fallback,
  using existing party identity mechanisms; do not change allocation rules.
  See [MP-001](RUNALIS_MULTIPLAYER_AUDIT.md).
- **Dependencies/verification:** local/online joining, drop persistence and continent
  memory. Test P1–P4 departure/rejoin, different profile reusing a slot, same owner
  returning, legacy saved drops, no double pickup and existing XP/loot percentages.

### E05 · HIGH · Support resolution assumes the caster owns the party · OPEN, reproduced

- **System/evidence:** real ownership links put `coop.players` on the host and
  `questOwner` on allies. Combat `healPartyNear/forPartyNear` enumerate the caster's
  own party; C04 shows P2 Mending Current heals itself but not P1.
- **Impact:** actor-slot-dependent cooperative support delivery.
- **Correction:** one resolver over existing actor/owner links, preserving separate
  resources and legitimate support variants. See [C04](RUNALIS_COMBAT_AUDIT.md).
- **Dependencies/verification:** Combat and Multiplayer; P1–P4 casters/recipients,
  range, terrain, downed/dead/departed actors, wards, fields, summons, support XP
  and isolated resource/cooldown state. Do not fix by sharing mutable player state.

### E06 · HIGH · Effective damage and reward attribution disagree · OPEN, reproduced

- **System/evidence:** C01 heals two HP from a hit removing one HP through
  pre-final legendary damage; C02 reflection directly kills without a contribution,
  yielding no Combat XP. Re-executed foundation probes confirm both.
- **Impact:** excess lifesteal and lost progression/incorrect fallback credit.
- **Correction:** account for effective HP loss and source ownership through
  existing hit/death/ledger paths. See [C01/C02](RUNALIS_COMBAT_AUDIT.md).
- **Dependencies/verification:** Combat, legendary procs, defense hooks, suppression
  and co-op identity. Test overkill/mitigation, lethal reflect, assisted targets,
  bosses, repeated death callbacks and proc recursion. Preserve formulas and shares.

## Bounded corrections and consolidation

| ID / severity / status | System, evidence and likely impact | Correction, dependencies and verification |
| --- | --- | --- |
| **E07 MEDIUM · OPEN, reproduced** | `onlineTransport` sends a permitted 6,289,437-character packet as 525 chunks, but accepts at most 512. Large permitted snapshots disconnect/fail synchronization. | Derive compatible packet/chunk limits from shared constants. Coordinate [MP-003](RUNALIS_MULTIPLAYER_AUDIT.md); test exact limits, Unicode length policy, out-of-order/duplicate/expired/oversized chunks and actual initial/large-scene sync. |
| **E08 MEDIUM · OPEN, source/definition comparison** | `player.js` and `classData.js` export parallel class tables; eAbility/slots/metadata differ. Alias helpers repeat elsewhere. Different consumers can observe different class contracts. No additional live cast failure is claimed. | Inventory callers/fields and reconcile onto the intended registry with preserved compatibility exports. Combat/creator/Narrative consumers; test all supported and hidden/legacy IDs, starter assignments, class selection, descriptions and old saves before removal. |
| **E09 MEDIUM · OPEN, source-confirmed** | `gameSave` and `couchCoop` independently read/write/migrate the identical profile key. E01 required matching fixes; E02 affects both. Divergent slimming/sanitization/error behavior increases regression risk. | After E02 contracts, extract only the common DOM-free storage boundary. Preserve actor snapshot differences and current public APIs. Run host/P2–P4/online guest fixtures, quota failures, legacy merges, same-ID conflicts, independent state and round trips. No universal save framework. |
| **E10 MEDIUM · PARTIAL, automation added** | Existing combat aggregate fails on a directly duplicated channel assignment; density aggregate fails on empty Orchard `triage` marked combat. Both model failures reproduce with pre-change save modules. The repaired Pages smoke now passes against the bundle at both local mount paths. | Keep the portable gate and PR/Pages wiring. Repair the combat fixture through assignment APIs and reconcile authored triage room semantics with Narrative/Combat. Expand mobile and iframe co-op coverage. |
| **E11 MEDIUM · OPEN, architectural risk** | Six cyclic production components, largest 33 files, connect player/world/story/skills and other modules. Some combat imports presentation; normal/menu-busy update tails repeat. No import-time crash or measured cost was established. | For the next touched responsibility, add behavior contracts and remove a specific reverse dependency/repeated sequence where this simplifies a real change. Test native ESM and bundle initialization, solo/co-op/menu/death branches and instance transitions. Do not globally reorder/split files. |
| **E12 MEDIUM · INVESTIGATE, measured growth** | Packaged ten-cycle contexts: listener count constant at 364 and old loops stop; post-GC heap rises about 2.3–2.4 MiB with slowing increments. Caches/JIT/retained UI roots have not been distinguished. | Capture retained-object paths and longer cycles, compare warmed baseline and native canvas/audio allocations. Investigate constructor-failure cleanup (E15) separately. No unbounded leak or performance fix is claimed. |
| **E13 MEDIUM · INVESTIGATE, source risk** | Frame simulation caps `dt` while expiries use session clocks; camera smoothing uses fixed per-frame factors. World work is duplicated across host-menu paths; migration/derived calculations run frequently. Behavior can diverge across low FPS/pause/suspend, but no new combat timing defect or bottleneck was reproduced. | Deterministic 30/60/120 Hz, pause/long-frame/tab tests, per-mode CPU/frame percentiles and network counters. Coordinate timing changes with Combat/Multiplayer. Preserve existing clamps until intended timing is defined; optimize only a measured root cause. |
| **E14 LOW · OPEN, removal candidates** | Unlinked `enemyAI.js` actually contains older floating-text helpers; `questSystem`/`dungeon` have tool consumers; dormant story data remains useful authored material. Nested upload is not shipped. Similar names can mislead future agents. | Root guidance now identifies the active tree. Update stale tool consumers/ownership labels before retiring confirmed obsolete code. Check HTML, dynamic/registry/string references and saves; coordinate dormant content with Narrative. No uncertain code was deleted. |
| **E15 MEDIUM · INVESTIGATE, source-confirmed exception boundary** | `RunalisGame` binds listeners/UI before loading its saved destination. If construction throws later, `startProfile` sets `currentGame=null`; it never receives a constructed object to destroy. A recovery catch can leave partial resources. Failure-path retained growth has not been reproduced. | Add deterministic initialization-fault injection and verify cleanup before changing initialization structure. Cover old game teardown, new game listeners/menus/audio/network, error UI and successful retry. Prefer scoped cleanup to a new lifecycle framework. |
| **E16 MEDIUM · OPEN, reproduced content contract** | Combat C03: Blackbow requires three/four pieces but all assigned items share weapon/chest slots; advertised higher bonuses are unreachable. Some set bonus consumers need tracing. | Combat owns compatible catalogue/threshold decisions; engineering verifies delivered stats and tooltip consumers. Test reachable combinations, no extra equipment slots, save compatibility and proc/equipment scaling. See [C03/Q01](RUNALIS_COMBAT_AUDIT.md). |

### E17 · HIGH · Humanoid locomotion assembly gaps · REOPENED; rejected pass reverted

- **Outcome:** the director rejected the eight-pose art replacement for palette,
  clothing silhouette and limb proportions. Numerical/render checks passing did
  not establish acceptable artwork. The original reported defects remain open.
- **Restoration:** eight runtime modules restored byte-for-byte from pre-task
  backups; original leg-gait test restored. New body sheets, authoring/verification
  tools and review pages removed from the active project and archived locally.
  Unrelated engineering, multiplayer and narrative work is preserved.
- **Evidence/policy:** [Rollback record](art-audit/REVERTED_WALKING_PASS.md).
  Future art work must follow the requested simple sprite-sheet cycle and retain
  the original character palette and anatomy; do not mark this fixed from technical
  assertions alone.
- **Subsequent conservative gap repair:** [Two-module patch](art-audit/WAIST_GAP_FILL.md)
  fills the existing waist join from original tinted pixels and stops the glove
  mask trimming valid trouser rows. No new assets, frames, rig, clock or proportions.
  Browser comparisons confirm only missing coverage is added; broader animation
  quality remains separate from this bounded repair.

### E18 · MEDIUM · Ordinary Bat Beast art replacement · IMPLEMENTED, verified

- Replaced placeholder geometric art with authored pixel poses based on the user's
  bat-pterosaur references and the existing summons' cluster treatment. Source cells
  are 96×80 to contain wings/tail; six states, sixteen held slots, timing and combat
  remain. Renderer changes only source/destination width and existing-direction mirroring.
- Passing: 96 production browser crop contracts, mirrored draw, padded cells,
  binary alpha, shared 32-color palette, art foundation, engineering/build and four
  Veyreign feature suites. Royal boss and player assets unchanged.
- [Art report and limits](art-audit/bat-beast/README.md). Four authored poses/state;
  still captures/contracts do not certify every combat or co-op scene.

### E19 · MEDIUM · Royal Bat Beast placeholder replacement · IMPLEMENTED, verified

- Replaced crowned humanoid geometry with the requested evolved beast, without a
  crown. 112×80 cells contain the wider wings/tail; seven state rows and 48 timing
  slots remain, using 28 distinct authored drawings. Native-size art inspected for
  future summon reuse; no new summon gameplay introduced.
- Passing: engineering/build, four Veyreign Node suites, art foundation, 336 source
  cell padding/alpha/palette checks, all royal production crop/hidden-state contracts,
  mirroring and ordinary Bat Beast regression. Actual boss browser test covers weapon
  transition, saved transformation, blood waves and compact viewport without errors.
- [Artwork, encounter captures and limits](art-audit/royal-bat-beast/README.md).
- Subsequent user-directed distinction pass: keep the accepted build, add a smaller
  lower wing pair (four wings total), black hide and antique-gold membranes/accents.
  Approved crimson master/export preserved locally. Artwork and palette metadata
  only; existing dimensions/renderer retained. Re-ran engineering/build, feral Node,
  art foundation, 336 padding/alpha/palette checks, production royal browser and
  actual feral encounter browser suites; all pass. Boss/native previews refreshed.
- Final user-directed palette refinement: four wings retained, blood-red membranes
  and mane, black body/struts, narrow gold edging only. Black/gold version backed up.
  No new renderer/gameplay changes; engineering/build, art foundation, all source
  padding/alpha/palette checks and both royal production/encounter browser suites pass.

### E20 · MEDIUM · Director-limited quest roster · IMPLEMENTED, verified

- **Change:** only the main campaign and Castle Veyreign, Blighted Grove,
  Ashen Orchard cellar and WIP Iron Mine quests remain playable. Removed 36
  other definitions and their dialogue/resolution/assignment paths. Stable IDs
  for retained content remain. Character rewards, bloodlines and past world
  outcomes are preserved; retired journal/tracker entries are removed on load.
- **Source corrections:** active and compatibility quest logs/notifications are
  cleaned without mutating their source save maps. UI no longer synthesizes
  old tutorial tasks. Saved dialogue refresh and stale-choice checks prevent
  retired content returning. Radar and overhead NPC markers use the same
  current eligibility, ignoring retired cached IDs. Retained Castle acceptance
  is no longer filtered out merely because its authored option closes dialogue.
- **Verification:** exact-roster/absence/save/host-P2/marker/action regression;
  actual Canvas/radar/journal and old-profile browser checks; main campaign,
  Grove/Orchard/Iron Mine/Veyreign, training/medicine and visibility suites;
  engineering gate/build; packaged startup/save/reload at both hosting prefixes.
  A UI-helper truncation during implementation was caught by startup testing,
  restored, and the final source and packaged browser checks pass.
- **Scope/limits:** user-directed content removal, not a redesign of acts,
  combat, mythology or personal bloodline choices. No live network or physical
  controller playthrough is claimed. [Roster and evidence](quest-roster/README.md).

## Sequence and review policy

1. E02 first; E03–E06 next, coordinated with their directors. E01 remains guarded.
2. E07 and E10 are bounded reliability/validation work; then E09/E08 consolidation
   under established behavioral contracts, followed by defensive damage parity.
3. Address E11 as concrete feature work needs it. Measure E12/E13/E15 before choosing
   optimizations or lifecycle restructuring. Resolve E16 through Combat ownership.
4. E14 is lower priority than real progression/ownership failures. Keep dormant
   authored content until its owning director resolves purpose and compatibility.

Keep each correction independently reviewable. Mark fixed only after affected
contracts and integration checks pass; record unavailable checks. No performance,
memory, security or gameplay readiness claim follows solely from a green build.

### E20 · Vampire bloodline overhaul · IMPLEMENTED, verified

- Replaced universal Vampire drain and retired tree bonuses with maximum-HP costs and one effective-damage recovery path. Added nine actives, ten passives, eight morphs, transient Royal form and owner-attributed Bat companions using existing combat/channel/companion systems.
- Idempotent tree normalization refunds obsolete investments through available points. Save snapshots terminate transient states and preserve end recovery without changing the live actor. Bloodline identity, mastery and unrelated trees remain.
- Verified: 16 Vampire scenario groups, browser tree/menu/controller/render checks, all 11 engineering suites and 14 affected combat regression scripts. See [implementation and numerical decisions](vampire-overhaul/README.md). Human endurance balance, hardware latency and a real online session remain unmeasured. C01’s wider non-Vampire healing behavior remains open.

### E21 · Bat mastery evolution and shared royal art · IMPLEMENTED, verified

- Added bounded visual milestones from persistent Call Bat Beast mastery, synchronized per owner during existing summon updates without changing health, identity or combat scaling.
- Replaced the royal atlas with 28 newly authored poses while retaining existing dimensions, seven states, timing slots and feet pivot. Boss and player consume the canonical export; summons share its silhouette through one cached allied palette.
- Focused model/browser checks cover threshold boundaries, four owners, save/load, palette/alpha identity, crop geometry and the actual Veyreign transformation encounter. See [art prompt, paths and verification](bat-mastery-evolution/README.md).

### E22 · Persistent summon visual evolution · IMPLEMENTED, verified

- All persistent summon skills now use visual mastery milestones 1/5/10/20/50 without altering combat evolutionStage, source, identity or statistics. Owner-stamped mastery travels with existing summon snapshots; temporary legendary procs are excluded.
- Inspected shipped art before built-in ImageGen production. Added 48 source-matched Fae Thornling, Fae Elder and Rose Siegebeast poses as sibling atlases; shipped midpoint bodies remain intact. Other fixed bodies receive five size stages retaining equipment and morph identities.
- Verified actual spawn/live evolution/save-load-recast for three Thornbinder doctrines × two skills × four local owners. Browser production rendering covers 15 forms × five tiers, all authored animation crops, palettes, hard alpha and no clipping/mutation. Fae, Petalknight, lich and Bat regression suites, engineering 11/11 and build pass. [Coverage and validation limits](summon-evolution/README.md).

### E23 · Gravecaller authored mastery evolutions · IMPLEMENTED, verified

- Added 96 new poses for six Bound Dead/Lich forms around retained mastery10 bodies; milestones remain1/5/10/20/50 and morph gates remain enforced. Uses source-derived 32-color palettes, fixed ground pivots and existing simulation-driven animation.
- Standard skeletons retain actual equipment overlays, marksman bows and legacy gear; corrected charm rendering from a profile-object argument to its item ID. Owner/source mastery remains independent, with no health/identity/stat mutation on evolution.
- Verified six forms × four local slots × five milestones, wire clones and save/load/recast. Browser: 360 cases covering every authored pose, facing and equipped variant. Engineering11/11, build and affected sustain/lich/movement/positioning/recovery/evolution suites pass. [Production notes and limits](gravecaller-evolution/README.md).

### E24 · Abandoned Iron Vault authored overhaul · IMPLEMENTED, verified

- Replaced the generic Iron Mire dungeon with three authored industrial floors,
  five-stage crew-record/memorial quest, guarded pumps/records/brakes, 56/72/21
  solo encounter populations, profession nodes, stores and a sealed Foreman boss.
  Level-16 map guidance and 11,200-HP/64-damage boss place it above Orchard's
  7,000/50 contract; three phases and five telegraphed move families retain the
  existing party/minion damage, consent, arena, completion and reward systems.
- Added 24 original boss drawings and twelve mine machinery props via built-in
  ImageGen, then native packing/palette/alpha/padding validation. Environmental
  layers and props use the existing Canvas/depth pipeline. Player art untouched.
- Passing nine focused model scenario groups, actual startup/production browser
  progression and compact capture, four-owner/minion damage and wire geometry,
  save/load/retry/old cleared-save migration, single-award victory/report, art
  foundation, engineering 11/11/build and nine related dungeon/party regressions.
- [Implementation, tuning, migration and limits](iron-mire/README.md). Browser
  fixtures accelerate pack deaths; human balance/endurance and a real transport
  session remain unmeasured. No broader audit findings are marked closed.

### E24 · Class-open boss weapons, book focuses and distinct shots · IMPLEMENTED, verified

- Added eight rare boss finds with sixteen-percent themed pools (eight-percent each), at most one additional armory item. Uses existing seeded death/owner/pickup handling, equipment tiers and class-open proficiency rules.
- Nine generated/packed assets supply eight equipment designs plus sixteen projectile motifs. All fifteen registered focuses have separate silhouette identities, latched on their committed move/projectile. Actual item art serves inventory and player grips; original assets remain intact.
- Verified64 class/item equip-hit-save combinations, real Petalknight casting with Rose Reaper, four slots ×15 focuses ×light/heavy across gear swaps, exactly-once physical boss drops/pickup; browser64 player renders,16 grips,120 projectile checks. Engineering11/11, build and loot/stance/heavy regressions pass. [Assets, prompts, stats and limits](boss-armory/README.md).

### E25 · Universal gear rarity, bag capacity and disposal · IMPLEMENTED, verified

- Added one shared enemy gear roll (1.5%/6%/30%) across all202 bases, receiver-level rarity formulas and level50 gates. Per-copy metadata resolves real stats and quality-gates Legendary/Mythical effects; legacy owned stats and upgrade records remain intact.
- Enforced20 unequipped combat-gear slots per actor. Purchases, crafting and quest claims preflight; full-bag world reward copies remain on the ground. Exact-copy sale quotes reject stale/repeated commits. Live blacksmith deconstruction previews materials and protects equipped gear. Material stacks and legacy overfull saves are retained.
- Model/browser checks cover formulas, all bases, real stats/UI/save, four owners, disposal, full-bag recovery, controller navigation and mobile. Existing loot/workshop/quest/boss/sustain/support suites and engineering11/11/build pass. [Detailed evidence and limitations](gear-itemization/README.md). No broader online character-trust or human economy-balancing claim.

### E26 · Mobile Bat Beast atlas compatibility · FIXED, verified

- Reproduced the old royal summon renderer throwing on a 5,376 × 560 recolour canvas under a controlled 4,096-side limit. Older iOS has this restriction; modern WebKit has raised the limit. Physical user-device diagnosis remains unconfirmed.
- Losslessly packed ordinary/royal sheets into four columns and exported the allied palette ahead of time. All 432 source timing slots match original pixels; runtime sheets are at most 448 × 560, with no palette readback. New asset names avoid old sprite cache entries. Narrow-view boss scale and HP/nameplate offsets agree.
- Four touch/mobile browser profiles pass across Chromium/WebKit and portrait/landscape, including all five mastery sizes, crop bounds, intended sheets, no oversized canvases or wide requests, and no page errors. Existing animation, mastery/four-owner save-load, Vampire gameplay/browser, real Veyreign encounter/browser, engineering11/11 and build pass. [Reproduction, repair and limits](mobile-bats/README.md).

### E27 · Selected player wearable anatomy and art · FIRST PASS IMPLEMENTED

- User-selected Gravebound Helm, Patched Road Leathers and Gravebound Greaves now
  use native authored directional surfaces registered to both approved bodies.
  Chest/legs no longer force replacement limbs or stance; original body alpha,
  gait, arm geometry and weapon anchors remain. Helm has an open face and restrained
  iron shading. Other item families and non-human equipment fitting remain separate.
- Passing 4,992 end-to-end silhouette comparisons across two bodies/four heads/
  four facings/thirteen pose samples/four weapon families, plus per-copy refs,
  underlying-color isolation, non-human overlay coverage and render non-mutation.
  Browser checks compare original/current production rendering and actual inventory
  equip operations for the full screenshot outfit. Engineering11/11, build and
  armour/head/gait/melee/stance/Gravecaller regression suites pass.
- Full art audit remains red on 24 pre-existing metadata-format/coverage errors.
  Reproduced identical errors from an isolated clean HEAD archive; this sheet adds
  24 inspected cells and zero errors. Eight approved player-sheet hashes remain.
  [Comparison, exact scope, prompts and limits](player-wearables-first-pass/README.md).

### E28 · Covenant / Last Dawn fitted wearables · IMPLEMENTED, verified

- Extended the anatomy-preserving garment path to twelve existing faction items:
  helm, plate chest, greaves, ceremonial robe, scout hood and scout leathers for
  each order. Added 48 authored directional designs, 96 native body registrations
  and twelve matching raster icons. Covenant ivory/brass and Last Dawn oxblood/
  blackened steel retain their distinct identity. Existing item IDs/stats remain.
- Reproduced attack silhouette drift from the unarmoured arm path selecting a
  plate/cloth source row. Base arms now retain their original source geometry;
  rig math, weapon anchors, movement and approved body files remain unchanged.
- Passing 9,984 silhouette comparisons including mixed factions and all thirteen
  pose samples; original first-pass 4,992 comparisons and affected armour/head/
  gait/melee/stance/Gravecaller suites. Browser compares 48 previous/64 fitted
  production renders and real equip operations for all twelve items, no page errors.
  Engineering11/11/build pass; 108 new art cells add zero structural audit errors.
  The aggregate art audit retains its 24 documented pre-existing format errors.
- [Scope, visual evidence, exact prompts and limits](faction-wearables/README.md).
  Robes retain the existing fitted torso silhouette. Non-human standalone fittings,
  separate authored enemy/boss bodies and faction weapons/cloaks/shields are outside
  this wearable pass; this is not a claim that every catalogue item is corrected.

### E29 · Complete player wearable catalogue · IMPLEMENTED, verified

- **Shield stance.** All 11 equipped shields use the existing Charm slot and follow the weapon readiness timer. Shields draw to the offhand and stow face-out over any back-mounted weapon. The targeted Edge suite checked normal equip, both body types, all four facings, draw order, the six-second return to idle, and stance with a bow or an empty weapon slot. Broader checks still flag the Rosebound Codex stance expectation, the focus fixture's catalogue count, and missing Orvane Mantle art registration.

- All 85 body wearables and 35 accessories now have explicit authored directional
  registrations and matching raster icons. Seventy additional body items cover
  remaining factions, regular/class clothing, legendary and mythical pieces;
  35 accessories include compact jewellery, seven cloaks and eleven hand shields.
  Crown/halo native rectangles and offsets are separate from full helmets.
- Retained the approved base anatomy, original body alpha, gait and arm/weapon
  anchors. Native equipment consumers use fitted garment materials; standalone
  non-human fittings retain their existing geometry. Item/save/progression rules
  and weapon art remain unchanged. Portable `check:wearables` catches any future
  non-weapon ID lacking authored art, slot registration or icon contracts.
- Visual review reproduced fixed-grid export importing neighbour fragments and
  clipping small ornaments; measured gutters/item clusters now isolate complete
  items. Rejected and regenerated one crowded seal master. Shield grip height
  corrected within the existing free-hand layer. Iron/red rings keep ring-sized
  geometry and now use material-appropriate colours.
- Verification fixture observation: prior short walkTime samples stayed in held
  key0. Corrected all three fitting fixtures, asserting actual gait keys0/1/2/3;
  no runtime gait/clock change. Passing79,057 renders/24,032 silhouette comparisons,
  120 browser equip operations/960 renders/120 decoded icons, 96 gait previews,
  four in-game mixed outfits, shield-grip and affected gear/armour/head/gait/melee/
  legendary/stance/Gravecaller regressions. Engineering11/11, build and coverage pass.
- New exports add808 inspected cells beyond E28 with no new audit errors and all
  eight approved player-sheet hashes intact. Aggregate audit retains the identical
  24 pre-existing format/coverage errors. [Full scope, prompts, review and limits](wearable-catalogue/README.md).

### E30 · Endgame high-fantasy equipment · IMPLEMENTED, verified

- Added twelve four-piece ensembles (48 new persistent item IDs), covering Mage,
  Knight, Archer and Battlemage at exact Legendary/Mythical/Primordial grades.
  Both wearer and encounter levels must meet 50/65/80; only existing elite/boss
  classifications qualify. Existing drop chances, grade weights and three-call
  RNG order remain. Eligible high-grade selections retain a 40% legacy pool.
- Acquisition/equip/reward boundaries reject forbidden grades and insufficient
  levels. Existing instance upgrades, bag recovery, ownership and save contracts
  remain authoritative. Added functional two/three/four-piece set bonuses using
  existing consumed stat keys. No new skill or transformation engine.
- Authored 192 directional drawings and 48 icons, registered to both base bodies.
  Approved body geometry, alpha, arm/weapon anchors and gait remain unchanged.
  Compact head fittings and existing cloak layers supply the ornate silhouettes.
- Passing contracts: all48 selections, 240 forbidden-grade cases, 192 four-piece
  loadouts across classes/owners, seeded real deaths at all three grades, full-bag
  recovery and save/load. Art: 40,296 renders/9,984 silhouette comparisons; browser
  equips all48 pieces, verifies live bonuses and captures twelve directional sets.
  Existing affected gear/loot/armour/head/gait/melee/stance/Gravecaller suites pass.
- Reproduced existing P3/P4 ground-drop labels incorrectly showing P1; labels now
  reflect all four owner slots. All-owner nearest-recipient and foreign-pickup
  rejection contracts pass; pickup authority is unchanged.
- Engineering11/11, build and all168 wearable coverage contracts pass. New art
  adds432 cells with no new structural errors; eight approved player hashes stay
  intact. Aggregate audit retains the same24 pre-existing errors. Balance/grind
  duration remains a human playtest limitation, separate from passing contracts.
  [Content, prompts, visual evidence and verification](endgame-equipment/README.md).

### E31 · Enemy auto-collection and dungeon loot quality · IMPLEMENTED, verified

- Enemy ground rewards now contain only combat gear and learnable scrolls. Other successful rolls credit the assigned nearest owner immediately, preserving materials/quest/discovery hooks and eliminating obsolete ground-cap resource loss. Old resource drops sweep safely; full gear bags do not block resources. Shared/split white receipts aggregate, expire and clear on both profile/game saves.
- Geographic common/green/blue pools override visiting level; Malakar/Veyreign allow legendary mobs and guarantee one final-boss gear copy with40% legendary probability per kill. Full eligible base pool and exact-grade endgame gates remain. Rarity glows and Legendary+ pixel-spire launch preserve identity and delay collection only through the0.8-second launch.
- Exact distribution/all-base/10,000-boss-roll contracts, four-owner/full-bag/exactly-once/legacy/save checks, six Chromium/WebKit viewport profiles, existing gear/loot/endgame/workshop/quest/boss suites pass. Engineering11/11/build pass. [Evidence and limitations](enemy-loot-delivery/README.md); no physical-device or human economy pacing claim.

### E32 · Lifelong gear rarity ascension · IMPLEMENTED, verified

- All owned gear supports +1–+20 cycles and successive rarity ascension, capped at Primordial +20. Retained completed-cycle steps prevent a strength drop at reset. Exact-copy identity/affixes, existing art, combat/display agreement, bag/equipped ownership and save metadata remain intact; owned endgame ensembles may improve above their authored drop quality.
- Cheap Common starts, rank/tier gold growth, staged ordinary/advanced materials, Boss Cores for Rare+ and Tower Fragments for Legendary+. Live smith quotes bind current rarity/tier/cycle and recalculate costs atomically. Forge previews, promotion confirmation, missing materials and level50 locks are explicit.
- Four full119-transaction starter paths,234 promotable bases, stat/preview/save/swap/atomicity contracts, four Chromium/WebKit desktop/mobile forge profiles and controller confirmation pass. Existing workshop, loot, itemization, endgame and enemy-delivery suites plus engineering11/11/build pass. [Exact costs and validation limits](gear-ascension/README.md); human economy pacing and physical-device/live-transport tests remain unclaimed.

### E33 · Legendary weapon collection · IMPLEMENTED, verified

- Added twenty persistent weapon IDs: four each of grimoires, swords, staves,
  maces and bows, with authored held models/icons and four grimoire projectiles.
  Existing source anatomy, gait, weapon rigs, moves/hitboxes and timing remain.
  Measured transparent source gutters prevent neighbouring-cell fragments;
  rejected/regenerated an initial sword master with clipped blade tips.
- Only found at Legendary quality from qualifying level50+ elites/bosses by a
  level50+ owner. Joined the existing 60% endgame pool without extra rolls or
  altered geographic rarity policy; 40% legacy pool remains. Existing owned-copy
  smith ascension is supported, including exact identity/passive preservation.
  Twenty named effects use existing effective Legendary types, not new engines.
- Passing contracts: 100 forbidden-grade acquisitions, all20 deterministic pool
  selections and passive effects, 320 real light/heavy eight-class combinations,
  four owners, save/load, 20 smith promotions, 32 latched book shots, real seeded
  exactly-once death/drop/pickup and full-bag recovery. Native art: 8,960 samples,
  40 pivot checks; browser: 520 actual-model renders, 20 decoded UI icons, five
  normal-game captures with no missing resources/page errors.
- Existing boss-armory model/browser now cover all19 focus identities, with152
  direction/weight cases. Endgame gear, itemization, loot overhaul, enemy delivery,
  lifelong ascension, 23,136 melee rig samples, 64 stance weapons and 3,776
  Legendary locomotion renders pass. Engineering11/11, build and wearable coverage
  pass. Forty-four new inspected art cells add no errors; eight approved player
  hashes intact; the same24 pre-existing aggregate art errors remain visible.
  [Content, prompts, visual evidence and playtest limits](legendary-weapons/README.md).

### E34 · Focus proportions and fixed hip carry · IMPLEMENTED, verified

- Reproduced nineteen focuses/books using raised wrist-rest placement and the
  weapon hand's east-rear/west-front layering. All now use75% world size and a
  fixed anatomical-right hip attachment for idle/walk/run. East draws in front;
  west draws before the body and is mostly occluded. Bob follows the existing
  root, without per-frame wrist/side switches or duplicate back-sheathed copies.
- Action poses retain their existing hand attachment with the smaller model.
  Inventory icons/projectiles, item IDs, gameplay data, original art, arm ownership,
  gait clock, body geometry and non-focus weapons remain unchanged.
- Passing native contracts:5,472 hip samples,608 active samples,38 actual pixel
  exposure comparisons,1,216 full-armour/mantle cases; both bodies/four heads/all
  facings/held frames, exact size/pivot, depth order, one model and no actor mutation.
  Browser all19 equip/1,368 samples pass, plus Legendary weapon520-render normal
  startup and existing boss-armory19-projectile/152-case browser coverage. One
  earlier fixture profile-load timeout repeated successfully; cause unconfirmed.
- Engineering11/11/build; affected weapon combat/save/loot/ascension,8,960 weapon
  art,3,776 locomotion,23,136 melee rig and64 stance cases pass.
  [Visual review, contracts and limitations](focus-hip/README.md).

### E35 · Grimoire/focus combat-ready persistence · IMPLEMENTED, verified

- Reproduced immediate return to hip after an action: Spirit focuses were absent
  from the shared stowable registry and the hip predicate ignored the live stance.
  All19 books/focuses now use the existing six-second readiness owner. Player and
  co-op renderers already supply its result; that result now selects hand versus
  hip placement through the visual pose. No second timer, saved state or proximity
  policy was introduced. Smaller scale and fixed resting-hip depth remain.
- Passing76 item/owner timelines cover all19 finds/four players, attack/cast/charge/
  guard refresh, exact expiry, continuously targeting enemies and existing dead/
  home-return/safe-zone/other-recipient exclusions. Native and Chromium each verify
  152 rendered after-attack/threat/expiry transitions across both bodies/facings.
  Existing1,368 browser hip samples,5,472 native hip samples,608 active samples,
  1,216 armour/mantle cases,83 stowable weapons,8,960 weapon art samples,3,776
  locomotion renders and actual weapon combat/save/loot/ascension checks pass.
- Engineering11/11/build pass. [Behaviour and verification](focus-hip/README.md).

### E36 · Orrakai Common practice shops · IMPLEMENTED, verified

- Aren's existing dialogue sells seven new plain martial weapons; Oren's counter
  sells four magical variants plus the established Wolf Summon scroll. Eleven new
  class-open weapon IDs cover all ten item-catalogue families, with separate book/
  lens options. No starter gear reused, no class/level/quest gate,4–8 gold weapons,
  explicit white Common/itemLevel1/+1 acquisition; original smith/restorative/
  market services remain. Owned copies use existing upgrades/ascension. No new
  random drop entries; unrestricted202-base/endgame pool probabilities retained.
- Eleven modest raster models/icons and two focus shots use existing native grips,
  stance and anatomy. Item source IDs/recipes/progression remain intact. Market
  selection/filter/purchase all use the current vendor's stock; dialogue preserves
  the NPC reference through the existing local/online shop path. Gold is debited
  only after successful acquisition; wrong stock/unfunded/full bag stay atomic.
- Passing352 level1 purchase/equip/save combinations across eight classes/four
  owners; all new bases weaker than every existing same-family base;22 real light/
  heavy hits and victory XP;11 actual smith upgrades; four real level1 Wolf Scroll
  purchase/read/assign/cast cycles with duplicate protection. Browser physical NPC
  interactions and keyboard dialogue open both stocks,12 real UI buys,88 native
  model renders,11 decoded icons and390px layout, no page/resource errors.
- Real XP contract reproduced spear light/heavy credit to Blade while item data
  declared Warding. Attack skill lookup now honours the existing alias and spear
  heavy fallback uses Warding. Existing XP/save data, hitboxes, timing and damage
  calculation are preserved. Corrected misleading staff purpose text to Warding.
- Engineering11/11/build/wearables pass; existing gear,24-group loot,265-base smith
  ascension,13-group workshop, boss armory,92-weapon stance and melee23,136 samples
  pass. Focus coverage expands to21, including6,048 native hip/672 active cases,
  1,512 browser hip/168 ready timelines and21 unique projectile silhouettes/168
  direction-weight cases. Existing gear sale/full-bag/mobile shop browser passes.
- Twenty-four new inspected cells add no structural errors; eight approved player
  hashes unchanged; aggregate audit retains24 pre-existing errors. Early dialogue
  fixture confirmation initially failed;160ms settling yielded repeats passing,
  without changing input runtime; exact original cause unisolated. Human economy
  pacing and live online transport untested. [Content, prompts and evidence](orrakai-practice-gear/README.md).

### E37 — Inventory disposal locks and equipped rarity text

- Fixed missing per-copy/stack disposal protection: owned item details now expose
  Lock/Unlock with a visible locked marker. Sale quotes, direct sale commits,
  direct deconstruction, inventory actions, forge confirmation and bulk salvage
  reject locked entries. Bulk selling removes only eligible unlocked entries,
  including legacy duplicate stacks. Lock revisions invalidate old confirmations.
- Lock metadata survives existing save/load, equipment changes, upgrades and
  Coterie transfers. Normal use, crafting consumption and equipment progression
  remain available; locks cover disposal rather than freezing item activity.
- Source observation confirmed important equipment-name and parchment rules
  overriding rarity colours. Scoped copy-specific rarity styling fixes equipped
  rows/details; slot lookup now resolves the actual equipped copy. Dark detail
  title backing preserves white/gold readability on parchment.
- Passing contracts: 120 owner/grade/slot lock combinations, stale quotes,
  protected mutations, exact-copy sales, stack merges, bulk sales, save/load,
  upgrades and real Coterie transfers. Browser verifies 36 computed colours across
  six grades, keyboard lock/unlock, protected shop/forge, stacks, equipped save
  persistence and 390px controls with no page errors. Existing gear, smith,
  workshop, loot and practice-gear contracts pass; engineering gate/build pass.
- Browser evidence is an isolated fixture using production components/styles;
  physical devices and live online transport untested. [Details](inventory-locks/README.md).

### E38 — Compact mobile inventory and copy-specific comparisons

- Source observations: responsive lexicon rules stacked the equipment panes;
  stronger touch rules forced normal flow, defeating the bounded desktop layout.
  The equipment tab now keeps bag / equipped / selected details in three adjacent
  columns on phone, tablet, short screens and coarse-pointer devices. Independent
  list/detail scrolling retains all gear; portrait art is omitted in compact mode.
- Equip/Unequip and Lock/Unlock precede secondary details with 44px minimum
  targets. Selection follows the same copy through equip/unequip and no longer
  changes on hover. Full-bag protection and disposal locks remain authoritative.
- Comparison now resolves the equipped instance's actual rarity as well as both
  upgrade tiers. It shows green/red directional indicators and signed per-stat
  deltas, plus equal/empty/trade-off cases. Build-specific passives/set effects
  remain descriptive rather than being ranked by an invented overall score.
- Passing browser contract: seven touch viewport sizes from 320×568 through
  1440×1000; full 20-entry list, adjacent panes, on-screen actions/comparison,
  zero outer/horizontal overflow, last-click retention, copy rarity, upgrades,
  mixed stats, locks, equip/unequip, full-bag rejection, expanded details, isolated
  local menu document and separate mouse desktop. No page errors. Existing lock,
  itemization, ascension, workshop and 12-group local-player browser suites pass;
  engineering gate and production build pass.
- Broader mobile-controls browser suite timed out before menus at its five-slot
  Block activation wait (line 38). Not a passing combat check; baseline cause not
  established. Concurrent legacy profile boots initially timed out; serial local
  menu rerun passed. Physical devices, Safari and live online transport untested.
  [Behaviour and verification](mobile-inventory/README.md).

### E39 — Subtle player ground identity and facing cue

- Added an unfilled ground circle and small facing arrow to the existing main/
  co-op player rendering paths. Static 18%/28% opacity, no glow or pulsing; anchored
  to the common foot offset with the actor's rendered scale. NPCs, summons and
  authoring/inventory previews remain outside these player-only call sites.
- Reuses the established party palette and authoritative online partyMapSlot.
  Arrow follows normalized facing, including diagonals, without changing input,
  aim, animation, gameplay or saves. Canvas state is restored after each marker.
- Passing browser contracts: 32 player-colour/direction cases, parent opacity,
  actor/Canvas state preservation and exactly four differently coloured markers
  through production world rendering. Inspected the decoded-sprite 4×8 gallery;
  no page errors. Engineering 11/11 and production build pass. Live transport and
  physical devices untested. [Behaviour and review](player-ground-indicator/README.md).

### E40 — Ground marker follows combat readiness

- Idle stance now hides the player ring/arrow. Combat-ready markers are about
  20% larger with 28% ring/42% arrow opacity and a slightly stronger 1.2px stroke.
  Player colours, ground anchor, facing and normal depth rendering are retained.
- Extracted the existing readiness sampler so both the player body and marker
  consume one shared result per render. Weapon sheathing policy is unchanged;
  bows and unarmed actors can now expose the same combat readiness to the marker.
  No new timer, actor/save fields, aggro rules or combat/input behavior introduced.
- Passing: original 92-weapon stance and 84 focus timelines plus all-four-owner
  bow/unarmed idle, attack, six-second recovery and sustained targeting cases.
  Browser verifies zero idle markers then four distinct combat markers through
  production rendering, 32 colour/facing cases and restored actor/Canvas state.
  Inspected updated sprite gallery. Engineering 11/11 and production build pass;
  live transport and physical devices untested. [Details](player-ground-indicator/README.md).

### E41 — Pages reruns collide on uploaded artifact names

- Remote evidence: release commit 00e8ffe passed engineering/build/upload, then
  failed publishing with an OIDC token request socket hang-up despite existing
  id-token:write permission. The live site continued serving cbd67bfeca189fda.
- Rerunning failed jobs reproduced a separate deterministic workflow defect:
  upload produced a second github-pages artifact and deploy-pages rejected the
  ambiguous name (artifact count 2). Run 41468367049 attempts 1 and 2 document
  both failures. This was a failed deployment, not proof of a phone cache defect.
- Upload and deploy now share a name containing github.run_id/run_attempt, so
  repeated attempts cannot select artifacts left by previous attempts. Existing
  checks, deployment permissions and release/save handling are unchanged. The
  new run still executes the engineering and package gates before publishing.

### E42 · Player-to-player trading · IMPLEMENTED, feature validation

- **Request/behavior:** four stationary seconds within 72 world units and line of
  sight in a marked safe zone expose the existing dialogue dots. E/controller
  A/touch Interact opens actor-owned offers. Both accept, then both confirm a
  separate final review. Offer edits invalidate approvals; decline/leave/death,
  controller loss, separation or world change cancels unfinished trades.
- **Authority/integrity:** common host/local transaction validates both projected
  bags and balances before committing. No crafting inputs/materials, quest/bound,
  locked or equipped items. Existing gear capacity/acquisition rules remain;
  exact instance/tier/rarity metadata is preserved. Local profiles are written
  together before live transfer; failure leaves the live exchange unchanged.
  Online commands belong to the authenticated actor; trade revisions reject stale
  approvals, and economy revisions fence delayed pre-trade character updates.
- **Scope:** `tradeSystem`/`tradeUi`, small existing input/interaction/camera/session
  hooks and a matching stylesheet. Reuses the existing NPC dot renderer and ally
  profile serializer. No save-schema change, balance/content change, new service,
  paid infrastructure or deployment. Online build compatibility is advanced so
  older clients must refresh.
- **Evidence:** eight Node transaction groups; local/source and packaged-browser
  trade checks (10/10 final staged cases), including native WebRTC host/guest, separate local profiles,
  gamepad ownership, compact panels, item fidelity, two approvals, delayed menu
  commits, guest-to-guest host isolation, guest quota failure/save retry and
  cancellation. The transaction suite joins the small engineering
  gate (12 checks); static build and existing
  independent-menu and online lifecycle suites pass. The broader online gameplay
  suite times out on its mobile dialogue Leave button on both unchanged HEAD and
  trading code; no claim that this pre-existing failure passed. See
  [complete evidence and limitations](player-trading/README.md).
- **Remaining boundaries:** E03's broader imported/updated-character trust is still
  open. Different-browser storage is not crash-atomic; durable delivery receipts,
  physical controllers, real phones and separate-network soak remain future work.

### E43 — Mobile menu chooser uses a vertical left-side list

- Source observation: generic touch navigation overrides flattened the chooser
  into a sticky horizontal strip, with focused labels expanding into neighbours.
  Chooser-scoped styles now provide a left rail, 18px stable labels, 44px targets,
  safe-area spacing and independent vertical scrolling. Existing handlers and
  all seven destinations are reused; open workspace navigation stays unchanged.
- Visual review caught inherited align-self:end pushing the list downward after
  portrait rotation. Explicit stretch/start alignment keeps it at the upper left.
- Passing actual-game touch checks at five portrait/landscape sizes from 320px
  to 1280px: left alignment after rotation, one column, no horizontal overflow,
  six sections open, Multiplayer opens, Menus closes, no page errors. Existing
  seven-size inventory checks, engineering 12/12 and production build pass.
  Physical devices untested. [Behaviour and evidence](mobile-menu-list/README.md).

### E44 — Remove the main navigation banner inside mobile workspaces

- Main tab strip now appears only in the chooser; the existing top-right Menus
  control provides the return route. Equipment/Bag and skill-section tabs remain,
  with room reserved for the button. Equipment top inset drops from 54px to the
  safe-area edge, reclaiming the banner's space.
- Layout verification reproduced invisible inactive Skills content occupying
  space before Quests: subtab-specific display rules overrode the hidden panel.
  Mobile direct-child inactive panels now use display:none, and active workspace
  content uses block flow rather than inherited grid placement. No menu state,
  action, inventory or save logic changed.
- Passing touch checks: six menus at five phone/tablet portrait/landscape sizes,
  no main strip, workspace at the top, section controls clear Menus, chooser and
  Multiplayer remain reachable. No page errors. Existing seven-size inventory
  suite, engineering 12/12 and production build pass; physical devices untested.
  [Behaviour and evidence](mobile-banner-removal/README.md).

### E45 — Shared device gear/gold bank · IMPLEMENTED, feature validation

- **Source observations:** the Bank Clerk lacked a dialogue identity and only
  logged a line; the Storage Bank service toggled 25 gold between carried funds
  and a private `storage.goldReserve`. No gear transfer or shared vault existed.
- **Behavior:** real teller dialogue offers Open Bank, with actor-owned gear and
  gold deposit/withdraw controls, whole amounts/all gold, exact instance/rarity/
  upgrade/lock preservation, current gear capacity/acquisition restrictions and
  cancellation on separation, death, controller loss, leave or world change.
  Local co-op shares the device vault; online guests bank in their own browser.
  Existing 12% carried-gold death penalties cannot reach stored funds.
- **Persistence:** one reserved metadata entry in the existing profile collection,
  hidden from character readers and preserved by both writers, fallback slimming
  and profile deletion. A single write commits bank and character before live
  mutation. Existing reserves migrate once with cleared originals in that write.
  Quota/corrupt-current-storage failure preserves data and reports the failure.
  No character schema change, additional service or dependency.
- **Passing contracts:** 6/6 Node groups and 8/8 final packaged-browser cases,
  including real teller input, two-profile legacy migration, save/reload into
  another character, actual death-penalty invocation, quota failure, three compact
  layouts, stale displayed-item rejection, independent local controller/panel ownership and native WebRTC guest
  vault isolation. Browser testing reproduced a bank overlay covering the local
  join picker; the panel now hides/yields input until that picker closes, and the
  two-local-player case passes. Zero page errors. Engineering 13/13/build pass;
  existing storage 12/12, trading browser 10/10, local menus 12/12 and online
  lifecycle 9/9 pass. [Contracts and evidence](banking/README.md).
- **Guest-to-host follow-up:** added direct packaged-browser coverage for both
  split-screen and native WebRTC visitors depositing exact gear and gold,
  leaving/reloading their character, starting a new online host world and
  withdrawing the same items/funds. Bank storage already belongs to the browser
  profile rather than the world; no runtime change was needed. The expanded
  banking browser suite passes 10/10 with no page errors; engineering 13/13 and
  build pass. Online import may add existing itemId/quantity aliases before
  banking; all original metadata and the complete deposited copy are verified.
- **Limits:** browser-origin/profile storage, not cross-device account sync.
  Existing E03 imported-character trust, distributed online recovery and general
  simultaneous-tab character-save concurrency remain open. Physical phones/
  controllers, Safari, separate networks and long soak remain untested.

### E46 — Separate Foci and Grimoire weapon categories · IMPLEMENTED, feature verified

- Twelve Foci spend stamina; nine authored Grimoires spend existing Mana/Spirit. Added class-open Grimoire proficiency, encounter XP/scaling, independent twelve-node mastery tree/shot perks and book emblems. Both categories share exactly6 Mana per successful target hit, including heavy attacks. No cross-bar payment; misses refund nothing.
- Preserved book IDs/art/projectiles/rarity/ascension, weapon handling, service materials and legendary identities. One-time old-book migration retains former Spirit proficiency in the new line without removing/repeatedly copying Spirit. UI distinguishes categories and actual attack costs.
- Passing168 four-owner hit/payment cases, tree/XP/save/migration coverage, four Chromium/WebKit UI profiles and boss/legendary/practice/Vampire/heavy/ascension regressions; engineering13/13/build pass. Three older aggregate failures reproduced or matched in unchanged1a19edf: Blood Communion fixture, six-vs-seven channel count, eight missing Vampire signature profiles. No broader audit closure. [Detailed evidence and limitations](grimoire-category/README.md).

### E47 — Headgear connects to shoulders and layers with torso/charm gear

- Reproduced Cloth Hood's missing shoulder connection on the Chapel Hermit:
  fitted head cells stopped above the shoulders. Hood cowls now use the existing
  cell palette and shared head/body/facing/bob anchors. Endgame mage/archer cloth
  headpieces declare the same fitting; hard helmets/crowns/halo retain their art.
- Covered heads restore a short authored neck patch. Headgear now draws after
  cloak collars and before chest charms/front arms. Charm chains are clipped to
  the torso, preserving the face. Original sprites, body rig, item IDs/stats,
  rarity, weapon handling, timing and saves remain unchanged.
- Passing native contracts: all 40 headgear × 52 chests plus bare torso × two
  bodies × four head styles × four facings (67,840 pairs); all 47 trinkets against
  the same head variants (60,160 pairs); 672 shoulder-seam cases and 10,240 mixed
  action cases. Actor state preserved. Browser baseline 13dc4ea shoulder probe
  improves zero→46 pixels; inspected 32 actual-NPC/mixed-kit previews, all headgear
  decoded, no page errors. Existing first-pass/faction/head-fit/endgame suites,
  168-item registration, engineering 13/13 and build pass.
- Pair coverage is factored, not exhaustive visual review of every three-item
  outfit. Physical devices/live transport untested. Initial unbatched native test
  stopped for cache churn; same pair coverage passes batched by torso, without
  changing runtime caches. [Evidence and limits](headgear-compatibility/README.md).

### E48 — Percentage primary weapon Spirit recovery · IMPLEMENTED, feature verified

- Grimoires restore40% maximum Spirit per successful target hit; Foci30%; other primary families/unarmed25%. Recovery remains capped, fractional, attacker-owned and subject to existing target-hit guards. No miss/dead-target refund or cross-resource payment change. Committed family identity now covers ordinary weapon attacks/arrows as well as books/Foci.
- Shared pure rate/amount/text rule supplies actual combat and hotbar, equipment/help and Grimoire tree descriptions. The old flat numeric export remains compatibility-only, with no runtime/UI use.
- Passing288 real hit cases covering twelve families, four owners and three Spirit pools, repeat updates, caps/misses/dead targets/cleaves/fractions/weapon swaps;168 Grimoire cases and boss/legendary/practice gear checks. Chromium/WebKit desktop/mobile UI and engineering13/13/build pass. [Evidence and remaining broad-suite/human playtest limits](weapon-spirit-recovery/README.md).
### E49 — Encounter training and ability mastery · IMPLEMENTED, feature verified

- Fixed-budget progression from effective combat actions, equipment and selected priority. Light Armour, Heavy Armour, Channeling, Close Combat and Area Control give handling benefits. Three universal Wayfarer scrolls broaden class access to these playstyles.
- Effective abilities share 18% of victory Combat XP as mastery. Five distinct assigned abilities share 2% even on weapon-only victories. Preserved legacy ranks and morphs. At Combat Level 47, a full-hotbar model reaches M29 on the most-used ability. The new cap curves soften permanent damage stacking while retaining conditional combat effects.
- Four-slot encounter and healing checks, 11-class Wayfarer checks, save and browser tests, Grimoire and Spirit recovery regressions, engineering gate and build verified. Campaign balance and physical-controller use still need playtesting.
- Follow-up gives each distinct hotbar skill its own 2% of qualifying victory Combat XP. Assignment is read at settlement before level-up auto-assignment. Weapon-only victories train every equipped skill, and effective use still draws from the existing 18% bonus. The Abilities menu explains the rule and displays fractional mastery XP. The fixed proficiency allocation uses its existing first-contribution snapshot.
- Passing: the hotbar mastery, ability training, party XP and skill-morph suites, Edge victory and reload, engineering 16/16 and the production build. The older progression-overhaul suite's affinity assertion fails at the same values on the starting revision.

### E50 — Ability and morph progression labels

- Ability details and active tree nodes display combat training lines. Morph cards show their individual training profiles before unlock.
- Equipped abilities share 2% of the victory training budget within the existing offence allocation. The encounter snapshots the assigned forms on first contribution.
- Catalogue verification covers 101 base abilities and 154 morphs, plus equipped training on weapon-only victories and late loadout changes.

### E51 — Light, Medium and Heavy Armour roles

- Medium Armour has its own combat proficiency and worn-gear training. Armour weight affects ranged and close-range damage, protection, maximum Health and resource costs according to the piece's role.
- Armour catalogue, actual bow and melee damage, technique scaling, training attribution, save/load and Health swap checks pass in verify-armour-progression.mjs.

### E52 — Travel interaction indicators

- Doors, stairs, portals and travel gates lacked the NPC-style proximity prompt. World prompts now share Interact's target selection, quest visibility and Orrakai line-of-sight checks. Travel uses a doorway, directional arrow or lock glyph.
- Split-screen prompts use the viewport's actor. Shared-camera prompts show each local actor's target. Travel prompts take precedence over pending trade offers; an open trade still owns Interact.
- Mara's stairs now transition the host world when selected by a party member and place the party at the arrival point using the existing hub travel rules.
- `verify-travel-interaction-prompts.mjs` covers drawing and input contracts, including out-of-range and obscured targets, competing NPCs, both Mara stair directions through an actor view, and sealed versus open dungeon stairs. Physical mobile and live network play were not exercised.

### E53 — Explicit armour weights and Orrakai beginner stock

- All 126 wearable armour items declare a weight. Inventory and merchant labels, handling bonuses and combat XP use that designation. Existing player gear roles remain intact. The three plated faction helms now count as Heavy instead of defaulting to Light.
- The Root & Retort sells three Common Light pieces for 18 gold total. Orrakai's blacksmith sells three Common Medium pieces for 22 gold and three Common Heavy pieces for 26 gold. Each outfit covers head, chest and legs, with individual Tier 1 purchases and no class or level gate.
- Five new items reuse existing fitted sprite and icon cells. The catalogue, shop purchase/equip, role bonuses, save and XP contracts pass in `verify-armour-progression.mjs` and the wearable registration gate.
- The browser smoke test opened both shops through NPC dialogue, bought all 21 offers at level 1, and checked the displayed armour weight labels.

### E52 — Healing and Taunting progression

- Two universal Support trees and two combat proficiency lines. Shared classification drives ability cards, morph cards and combat training. Hybrid healing and protection trains Healing.
- Verified real casts, perk purchases, XP attribution, taunt exclusions and expiration, and save/load with the dedicated support progression and party support suites.

### E54 — Grimoire attack Mana costs

- Reduced final Mana spend for every Grimoire move by 65%, with hundredth-point precision. Equipment inspection uses the same conversion for the first light shot.
- Verified light and heavy costs across nine books and four owners, Grimoire and Focus perk isolation, misses, insufficient resources and percentage Spirit recovery. Damage tuning is deferred pending campaign balance evidence.
- Grimoire light shots now also spend 3 Stamina when fired. The cast checks Mana before using the normal Stamina payment, so an unaffordable shot spends neither resource. Heavy shots retain their Mana cost. Inventory shows both light-shot costs.
- The Grimoire, Spirit recovery and Legendary weapon suites passed, along with desktop/mobile Chromium and WebKit cost-label checks, engineering and the production build.

### E55 — Bounded ranged ability aim assist

- Uncharged directional projectiles, targeted abilities, ranged ground casts and channels use a 22-degree acquisition cone and up to 10 degrees of correction. Enemies behind cover, out of reach or outside the cone are ignored. Channels recalculate from current player intent.
- Dedicated checks verify real projectile hits across four player slots and beam retargeting, angle bounds, cover, exclusions and direct manual aim. Existing charged aim, Vampire beam and Fae channel checks pass. Physical-device play was not exercised.

### E56 — Grimoire and Foci weapon aim assist

- Light and heavy Grimoire and Focus shots use the ranged ability assist at attack commitment. Heavy charge aim tracks the input until release. The correction is committed to the projectile without changing stored player intent.
- Actual off-axis light hits and held heavy releases are verified for both weapon families across all four owner slots.

### Hood seating follow-up

- Lowered fitted hoods and headpieces with cowls by two native pixels while retaining the shoulder anchor and item-specific offsets. Browser review covered the Chapel Hermit and mixed outfits from four directions on both bodies.
- Follow-up lowered the hood shell another two native pixels and cropped the covered hair above the face when fitted hood art is ready. Reviewed the 32 browser poses again, including the Hermit's front view.
- Lowered the fitted hood shell one additional native pixel. The head fit checks and 32 browser previews passed.

### Orrakai tailor

- The Quiet Stitch is a walk-in house on the southwest edge of Orrakai, with a needle-and-thread radar marker. A valid nearby interaction opens the tailor for the interacting actor.
- Dye presets and custom colours preview through the normal human renderer. Dye remaps RGB in the fitted helm atlas and garment texture samples while preserving alpha. Changes are character cosmetics keyed by armour design and exclude weapons and accessories.
- Browser contracts covered 126 armour designs in 1,008 body/direction renders, dye apply/reset, profile reload, radar classification, radius-aware house access and mobile panel width. The historical reconstruction fixture still stops at the banker's existing NPC identity mismatch.
- The outfit preview had inherited the gameplay canvas's full viewport height. The preview now uses its intrinsic aspect ratio beside the compact dye controls. The layout, real interaction, preview/apply/reset and save round trip passed at three Edge desktop sizes and in emulated mobile landscape. The older full armour audit still stops on an armour entry without fitted art, also reproduced with the unchanged test fixture.

### Vendor Sell tab and visit buyback

- The shared market, practice merchants, Saint Orvane vendors and Guild Shop use the same Sell tab. Single sales and Sell All confirm the quoted items and gold. Equipped copies, locked gear and stacks, quest items, currency and other protected entries are excluded. Old salvage prices are preserved and the expanded ordinary stock prices were checked against purchase prices.
- Buy Back is scoped to the current shop visit. It restores the sold item at the original sale price, preserves exact gear identity and metadata, and checks available gold and gear capacity before consuming the receipt. Pending guest sales synchronize through the existing character update before a Guild purchase reaches the host. Leaving the vendor or replacing the online scene ends the visit.
- Passing: four-owner inventory/transaction checks, inventory and gear browser suites, real Orrakai merchant dialogue/purchases, Edge and WebKit Guild Sell All/Buy Back, simulated guest-to-host Guild request ordering, engineering and production build. The broader mobile menu scroll suite timed out on the Character tab before opening the shop. Live online sessions were not exercised.

### Living Adventurers

- `livingAdventurers.js` owns a six-character roster in character world memory. The host update projects nearby members into Orrakai or the Echoryn approach to Orrakai, routes them with bounded tile searches and the normal actor collision helper, and snapshots location, health, loadout and combat level. Town visits last about 75 seconds and expeditions about 135 seconds, staggered by roster index. Offscreen expedition XP is bounded and applied through the normal progression API on activation.
- `simulatedSubclassPlayers.js` supplies real class kits, targeting, movement, cooldowns and resource expenditure. Roster combat is restricted to ordinary dynamic encounters. Roster final blows skip world loot and quest credit while preserving normal XP for qualifying combat contributors. `objectRenderer.js` uses gold level labels, and `enemyNameplateArt.js` uses red hostile names and skulls for existing elite and boss ranks.
- The runtime fixture tests movement in the actual capital map, save round trips, death removal, real subclass damage, boss protection and loot isolation. Dungeon participation, a simulated equipment economy, detailed resource gathering and live multiplayer validation remain outside this implementation.
- Recruitment adds a 10-gold contract through adventurer dialogue. One hired companion follows the host across supported scenes and saves until dismissed or killed. Payment revalidates proximity, visibility and availability. Hired companions can join fights against ordinary enemies the real party has engaged. Quest and boss exclusions remain in force. The fixture covers the dialogue action, insufficient funds, duplicate payment, dismissal, reload and dungeon arrival.

### Adventurers Guild in Orrakai

- Warden’s Hall is now the Adventurers Guild. The two Covenant residents formerly in the hall relocated to the Sanctuary to preserve their dialogue. The Guild Factor offers six boss contracts and keeps tower milestones and travel permits in a separate service.
- Contracts record the kill count at acceptance and pay once after a new recorded boss defeat. Legacy paid flags prevent duplicate payouts on older characters.
- The lounge is an independently restored safe interior with shared-party stairs. Resting adventurers gather upstairs, and expedition anchors move away from the Orrakai landing. Older rosters clear their obsolete unhired coordinates once.
- The guild fixture checks the vendor dialogue, new kill proof, one-time payment, both stairs and a save restored upstairs.

- Adventurers now advance their gait clock at the same rate as ambient human NPCs, including during combat repositioning. Route arrivals consume reached waypoints before choosing the current frame’s movement, and the renderer skips the class-instructor ground marker for simulated adventurers.
- Hired adventurers appear with a human portrait and live HP in the standard and shared/split HUDs. Their follow route uses the summon movement-speed resolver. The owner must stand within talk range for three uninterrupted seconds before the companion can be selected for dialogue.
- Adventurer pathfinding now allows diagonal steps with corner-clearance checks. Their equipped weapons use the shared six-second player stance timer, and hired adventurers look for nearby ordinary hostiles around the party instead of their original spawn. The runtime fixture verifies a diagonal walk, idle and combat weapon stance, and a hired companion casting a real class skill and defeating an ordinary hostile away from its spawn.
- Adventurers take direct routes when the full actor footprint clears terrain. Travel speed ramps up, eases into the last waypoint, and stays lower near the owner, with separate distances for starting and stopping follow movement. Combat AI checks the real ability gate, applies a per-skill reuse delay, and independently attempts equipped-weapon attacks between casts. The runtime fixture verifies both a real class skill and a held-weapon hit against the same enemy.

### Guild-hired companions

- The Guild Factor hires randomized adventurers for 500 gold. Free-roaming adventurers have been retired, previously hired companions are retained, and paid reserves wait upstairs. Switching an existing hire is free.
- At zero HP a companion is downed for 20 simulation seconds, including across save and reload, then returns at full health. The HUD displays the remaining seconds.
- Companion dialogue opens an equipment inventory. Transfers move the original gear copy between the player's bag and the companion, preserve its tier, and honour locked items and bag capacity. Starting gear is supplied with the hire.
- Companions use the shared exponential combat and skill curves with simpler XP awards for the held weapon and dominant worn armour weight. Runtime checks cover fee, bench and active roster, exact transfers, armour XP, recovery and real combat.
- Both upstairs interiors now have timber floors, plaster and beams, rugs and daylight from visible windows. Stair approaches take priority over overlapping NPC talk prompts, and active companions stand aside at town stair landings. Browser review covered both rooms, and the travel fixture checks a closer NPC cannot intercept the stairs.

### Adventurer personalities and free conversation

- Recruitment rolls a unique name and a permanent voice, background, motive, values and temperament. Existing companions keep their names and get a stable personality when first loaded.
- Companion dialogue opens a free-text chat with a journal. It retains explicit memories, selected conversation excerpts, and gameplay notes for recruitment, travel, gear, downing and level milestones. Recent turns and each memory category have fixed bounds. Explicit cautious/bold requests influence positioning and retreat thresholds through deterministic gameplay rules.
- On-device replies are opt-in and offered only when the browser reports its language model is already available. The game supplies limited persona and memory context, treats returned text as dialogue only, and falls back to its local conversation engine on timeout or unavailability. No model keys or remote AI services are used.
- The runtime suite verifies uniqueness, memory retrieval, persistence, tactic changes, storage bounds and the model adapter with a mock. The touch-browser fixture verifies the chat panel and recall after profile reload. A live on-device model was not exercised.
- While an adventurer is active, the owner's skill, combat and mastery XP is reduced by 10 percent. The adventurer receives a separate 10 percent of the owner's net award as combat XP. Encounter proficiency and mastery allocations are penalized without counting the same combat budget again for the share. An adventurer receives the full base enemy award only on their final blow. Pending share XP survives saves.

### Smaller equipped Grimoires and Foci

- Reduced the common equipped-model scale from 0.75 to 0.65, approximately 13% smaller than the previous rendering in both held and hip poses.
- The production renderer check covers all 21 Grimoire and Focus models, 6,048 idle and movement samples and 672 combat action samples. Reviewed the generated hip overview. Item pivots and depth ordering pass.

### Smaller Grimoires at the hip

- Grimoires resting at the hip use an additional 0.8 scale around the existing attachment point, making the resting model 20% smaller.
- Verified all 21 Grimoire/Focus models across both bodies and four facings, including exact hip scale and anchor checks, 6,048 movement samples and 672 active poses. Reviewed the generated resting overview.

### Black elite name outlines

- Elite, Rare and Champion enemy names use a four-pixel black outline. Their larger bold names, rank line, modifiers and wider health bars preserve distinction from ordinary mobs.
- Canvas rendering checks cover normal, Elite, Rare, Champion and Boss nameplates. Reviewed the rendered comparison.

### Area banners replaying after session reload

- POI arrival banners and entrance captions contained performance-clock timestamps and were retained by save serialization and legacy profile normalization. A new session reaching the previous timestamp could replay an unrelated old arrival.
- Save sanitization omits both temporary presentation fields, and profile normalization clears them from older saves. Live cards and permanent discovered locations are preserved.
- verify-poi-arrival-save.mjs covers four player slots, host and co-op normalization, resetting and advancing the session clock, discovery persistence and a fresh arrival after loading.
- POI discovery no longer triggers the large arrival card. Discovery records, log messages, floating cues and entrance effects continue through their existing paths. The Bellwade browser check reproduced the card on first discovery and passed after removal, including its existing split-screen traversal checks.

### Last Dawn Keep Nav Stone sanctuary

- Reproduced 13 authored living enemies within the stone's 600-pixel travel danger check. Unlike Castle Veyreign's stone, the Keep stone had no navSafeRadius and therefore bypassed sanctuary protection.
- Moved the Keep stone six tiles north and assigned an 800-pixel sanctuary. Existing authored-enemy registration, saved-enemy restoration, streamed destination previews, population spawning/respawning and incoming-enemy checks use that radius. Existing attunements resolve the stone by its retained ID.
- verify-keep-nav-sanctuary.mjs verifies the position, landing footprint, authored and newly registered enemies, old saved enemy positions, exclusion from spawn/respawn candidates and a real four-player teleport with its ration cost.

### Player Health display on HUD

- Removed the overhead Health bar from the player and co-op player render paths. Player Health is displayed by the existing HUD unit frames.

### Injured online player overhead Health

- Other online players show a small overhead Health bar only while alive and below maximum Health. The remote-actor identity supplied by the online party controls eligibility; the local player and local co-op actors use their HUD frames.
- verify-player-health-bars.mjs exercises the production renderer for solo, local co-op, split-screen viewports, online host and guest representations, multiple remote peers, full recovery, downed and inactive actors.

### Dismissed adventurer duplicate after streaming

- Reproduced a dismissed hire reappearing at their old position after continental streaming refreshed. The streamer had registered the roster's temporary companion actor as a permanent resident.
- Companion projections are excluded from world registration and carried through streaming by the hire roster. Dismissal saves current Health and training, removes the scene actor immediately and refreshes the roster. Stale duplicate scene projections are discarded.
- verify-adventurer-dismissal.mjs exercises dismissal, repeated streaming refreshes, one upstairs reserve, rehiring, world return, save/reload, stale duplicate cleanup and a second dismissal. Existing hire, gear, revival, combat, personality and party XP suites pass.

- Lowered the five compact crown fittings (Blackbriar, Crown of the Endless, Drowned Convergence, Beast Sovereign and Blighted Star) by six native pixels to seat their bands into the hairline. Reviewed both bodies in all directions against the existing hood, helmet and halo fittings.
- Crown verification passed 48 head/torso fit cases and the registered wearable matrix (41 helms, 54 chests, 47 charms). The unfiltered catalogue gate stops on missing pre-existing trinket registrations for ochreTine, lastTollLink, spanTooth and stillPitch. Engineering 13/13 and build passed.

- Mobile dialogue now uses a 76×88 portrait with a closer face crop, 20px body text, 18px choices and tighter spacing with 44px touch targets. History controls are removed and choice views reclaim the footer space.
- The isolated mobile layout browser test passed landscape and portrait checks with production styles, real dialogue choices, long scrolling, disabled choices and Leave. The older full-launch mobile dialogue test timed out waiting for the profile menu before reaching dialogue. Build and engineering 13/13 passed.

- Removed the available skill-point count from the player HUD and reduced panel padding, level-row spacing and portrait height. Skills-menu point displays remain available. Isolated production-markup/style browser checks passed at 1280x720, 844x390 and 390x844, retaining all three resource bars with a shorter panel. Engineering 13/13 and build passed.

### Orrakai gate and terrace presentation

- The South Gate was drawn both before and after actors. The late redraw applied one viewer's cutout to the whole gate, which let actors show through a pier or covered actors in front. Both town gates now draw once in the shared foot-depth order using the opening in the sprite.
- The south curtain wall now sits beyond a paved walk with distinct thresholds for the Quiet Stitch, Covenant Infirmary and Root & Retort. The four terrace staircases run at the width of their collision openings, with the rails seated on the retaining-wall edges. Six pairs of grounded lantern posts mark the gates and open stair landings.
- `verify-orrakai-streets-browser.cjs` passed in Edge with a single South Gate draw, simultaneous near- and far-side occlusion, the original gate crossing, all three south door approaches, both walking edges of the four stairs and walkable anchors for all six lamp pairs. Browser captures were reviewed for the south wall, stairs, and both gates. The historical Orrakai and Echoryn reconstruction suites still stop at the Guild Factor kind and the missing `hungryShrine` respectively, both reproduced with the pre-change runtime files.

### Orrakai Wayside Graves

- Replaced the old outdoor expedition checkpoint with a discoverable burial garden. The Frontier Road skirts the garden and a footpath leads from the Lantern Rest approach to the south opening. The garden has 18 tended plots, a remembrance stone, two exits and a gravekeeper with two optional replies.
- The old checkpoint and its exterior staff and map listing are retired. Orrakai’s in-town North Gate retains its Pilgrim Road service, and Lantern Rest and the Infinite Tower retain their identities. Saves on a new stone footprint recover to a nearby walkable point and keep old discovery records.
- `verify-wayside-graves.mjs` verifies both entrances, wall and plot collision, discovery idempotence, both replies, local hostile spawn exclusion and a save reloaded at the old gate. Continental road, streaming, survey and instance-return checks also passed. In the packaged desktop browser build, walking into the garden triggered the arrival banner, Interact opened Merren’s dialogue, and the map listed the new site. Reviewed daytime and dusk renders.

### Walk-in Last Dawn Keep

- The outer gate hosted the dungeon interaction, and a landmark sprite stood over a solid footprint. The Keep now has straight curtain walls, a walk-through gate and a separate hall. The hall’s roof and towers cut away per view, exposing the torchlit stairs at the back of the nave.
- The stairs retain `emberVeilLairEntrance` and `demonCultLair`. Interaction requires an actor inside the hall, near the landing and in line of sight. The discovery marker remains on the approach. Older dungeon returns resolve to the interior landing, and an older surface save on a new wall steps to a nearby walkable point.
- `verify-last-dawn-keep.mjs` passed wall and threshold collision, interaction from the correct side, entry into the existing four-floor dungeon and the old-save return. The packaged game was walked from the outer gate to floor one using desktop keys and emulated landscape touch controls. A Canvas check confirmed separate cutaways for two viewers and roof restoration after leaving. The Act I campaign, descent, Malakar climax, sanctuary and final-portal suites passed. Physical handheld play was not verified.

- Reworked the rectangular ward into stepped ramparts around a fractured eclipse inlay and two chained reliquaries. The hall now has a cross-shaped floor plan and roof, with offset spires. The side wings are walkable and the cutaway follows the actual rooms. The descent and surface landing keep their existing coordinates and IDs. Rechecked both wings, all 1,040 Act I surface interactions, roof restoration, and packaged entry on desktop and emulated touch. The touch fixture suppressed damage to isolate navigation and interaction.
- Gate-approach profiling isolated repeated static art work. The warm 1100×700 view queued 58 depth layers, issued 1,181 rectangle fills and enabled a Canvas filter 49 times on each frame. The Keep now bakes each visible static depth piece and the roof when needed, using the decoded art version and anchored world coordinates. A warm gate frame queues 28 layers and issues 30 bitmap draws with zero rectangle fills or filter changes. Split-screen uses each viewport's bounds and the corresponding character's roof state.
- `verify-last-dawn-keep-performance.cjs` checks warm draw counts, culling, camera registration and independent cutaways in Edge. Interleaved 60-frame full-scene samples on this host took 38–47% less render time than the previous renderer. Reference images passed the silhouette and color checks for gate and both hall states in default and software Canvas. Keep collision, Nav Stone sanctuary, descent/exits, engineering and build passed. Physical-device frame rate was not measured.

### Thornbinder starter progression

- Thorn Lash now fills the first automatic skill slot. Thorn Burst (formerly Rosebite Burst) fills the fourth and retains its saved skill ID. Caravan leveling and skill morph checks passed.

### Pages artifact handoff

- Deployment run `46730705875` passed preparation and artifact upload, but three attempts failed when `deploy-pages@v5` found no artifact. The repository API listed the uploaded artifact afterward; a visibility or artifact-client compatibility problem remains a hypothesis.
- Changed `upload-pages-artifact` from v5 (upload-artifact v7) to v4 (upload-artifact v4.6.2) with the existing deploy action. Fresh run `46732552788` successfully uploaded and deployed the site. Engineering 13/13 and the build passed locally and in Actions; this verifies the workaround, not the upstream root cause.

### Mobile gameplay HUD — December 2, 2026

- Replaced the mobile action grid with circular gold-bordered controls: larger sword Attack, an icon-based equipped-skill arc, separate right-edge Sprint/Dodge and Interact beside the lower-left thumbstick. Empty slots leave the arc without changing saved slot bindings. Cooldown shading/text, charges, charge progress, resource warnings, availability and channel state mirror the authoritative combat HUD. Touch handlers and combat rules are retained; presentation is scoped to `body.mobile-input`.
- Compacted status, summon/party frames, minimap and Menu/Pause against safe-area insets. Long names truncate within their panel; large summon lists scroll. Narrow landscape and portrait have separate geometry. Existing mobile menu sheets retain their styling and desktop does not instantiate the touch controls.
- Passing contracts: `verify-mobile-hud.cjs` checks 84 size/safe-area/skill-count configurations per engine in Chromium and WebKit, zero through five skills, sparse bindings, circular styling, icon/state mirroring, disabled skills, hold/release/cancel, blocked/controller states and desktop geometry. The fixture uses production frame/slot renderers and styles; Windows WebKit needs a test-only `navigator.maxTouchPoints` override because its touch emulation reports zero. This is browser emulation, not physical-device verification.
- `verify-mobile-hud-gameplay.cjs` passed native Chromium touch through the running game: tap produces a light attack, hold/release produces a heavy attack, separate movement/attack contacts remain independent and equipped Block holds/cancels correctly. Reviewed actual landscape and portrait game captures. Engineering gate 13/13 and Pages build passed.
- Defect reproduction outside this change: the older `verify-mobile-browser.cjs` reaches character creation and fails its 44px appearance-button assertion. The focused gameplay suite measured the same 30px button with the new HUD stylesheet enabled and disabled. Prior movement, five-slot action, menu, pause, controller, rotation and opening-dialogue checks in that run completed; this does not make the legacy suite a passing contract. Character-creator geometry was left outside the HUD redesign.
- Follow-up visual revision: Interact joins Sprint/Dodge in a 40px right-edge column, 2px inside the safe area. Reduced skill diameters/radius, attack button and sword glyph; the same compact arc now fits both orientations. Player status is smaller, 2px from the safe area and uses a translucent fill. Summon/party rows show text and health bars without portraits, border, background or shadow.
- Added contracts for utility alignment/order, unboxed summon rows and player-content containment. The containment check exposed an implicit grid track expanding around long names; explicit `minmax(0,1fr)` now keeps names and stat rows inside the compact panel. Rechecked all 168 browser layouts and native attack/skill input; physical handheld verification remains outstanding.

### Female tied-head alignment — December 3, 2026

- The front-facing female torso atlas has its neck centred two render pixels right of the cell pivot. The tied/ponytail custom head previously centred its face at the pivot. Added the two-pixel correction only for that body/style/front-view combination in `humanHeadLayout`; facial details and fitted headgear consume the same corrected layout. Other hairstyles, male bodies and side/rear views retain their anchors.
- Reviewed front, side and rear renders with the starter shirt and Patched Road Leathers. `verify-head-armor-fit.mjs` now independently samples the female atlas neck and checks both tied aliases against it, alongside its 48 chest/direction/pose cases. `verify-face-hair-color.mjs` samples through the shared landmark transform and passed all 32 combinations. Engineering 13/13 and Pages build passed.
- Verification limitation: `verify-headgear-compatibility.mjs` stops during fixture setup at line 6 because a selected catalogue item has no `fittedWearable` record. It fails before exercising the head layout; the broader compatibility audit is not reported as passing.

### Stable mobile skill positions — December 4, 2026

- Removed equipped-count-based arc redistribution. Each of the five saved slots now has a permanent angle, including when empty/hidden. Learning or clearing another slot cannot move an existing button. `mobileHudLayout` supplies the same coordinates and Attack glyph to gameplay and the mobile Abilities assignment preview; desktop layout and save/input bindings retain their existing behavior.
- The mobile assignment panel uses numbered circular icon targets around the fixed Attack reference. Its Sprint, Dodge and Interact placeholders are removed. Existing tap, drag, clear, morph and save/reload handlers are retained.
- Passing contracts: 168 Chromium/WebKit responsive layouts now compare every occupied slot against its fully populated position. The native mobile-skills suite compares all five preview vectors to the actual HUD in landscape and portrait, verifies visible icons and a single fixed-action reference, and passes drag/tap/replacement/cancellation/clearing/morph/reload scenarios. Reviewed landscape and portrait captures. Engineering 13/13 and Pages build passed; physical handheld testing remains outstanding.

### Creator touch targets and Infinite Tower retirement — December 4, 2026

- Replaced mobile creator compression with 44px arrows/actions and scrolling within the existing three-column layout. A scoped, disposable VisualViewport listener handles shortened viewports. The portrait rotate prompt now appears above the creator. Packaged Chromium/WebKit tests pass both requested landscape sizes, portrait, orientation changes, short-height name/Start Game flow, real taps, Back and Random Look. Desktop/controller checks pass 42 layouts. A physical keyboard was not tested.
- Deleted the Infinite Tower runtime, all regional/town entrances and marker/interaction paths, reward/progression/Guild-only records, tower-only authoring and mixed-suite cases. Removed the exclusive Tower Vigil spur and redirected retained Guild directions to Saint Orvane. Authored dungeons/landmarks and shared combat, portals, loot and road approaches remain. The earned `towerFragment` item ID remains, labelled Masonry Fragment and supplied by existing non-tower sources.
- Read compatibility relocates legacy saves/parties to an accessible saved surface point or Orrakai, preserves items/gold/skill XP/unrelated progress, discards obsolete records without replaying reward claims and gives one notice. Added six migration cases, emergency snapshot/round-trip contracts and packaged legacy-party loads; stale editor objects and old network hosts cannot restore the mode. Normal dungeon stairs/boss portals, Castle Veyreign solo/co-op retries, campaign, Guild and landmark checks passed. No physical-device or live external peer coverage is claimed. Full removal map and evidence: [Infinite Tower retirement](INFINITE_TOWER_RETIREMENT.md).
- Additional audit limitation: `verify-loot-overhaul.mjs` passes 18 cases then fails the Lightbringer set stamina-discount assertion (`before-full.stamina < before-plain.stamina`). An isolated archive of starting revision `9b42df9` reproduces the same failure. It is not attributed to this change or included in passing coverage.

### Dedicated Fae spirit sprite atlases — December 5, 2026

- Replaced the three procedural Fae Thornling body painters with independent generated pixel-art atlases for the Tree Golem, Forest Fairy and quadruped Hunter, based on the supplied Fae Spirits concept. Each has five illustrated mastery stages and six poses, a 32-colour palette, hard alpha and shared per-stage registration. Existing role IDs, mechanics, saves and ward presentation are retained. Generation prompts, export contract and provenance: [Fae spirit art](FAE_SPIRIT_ART.md).
- Passing contracts: `verify-fae-spirit-art.cjs` checks all 90 exported cells for nonempty/padded artwork, unique poses/stages, palette and alpha; live browser checks cover asset loading, held walk poses, state changes, mirroring and no simulation mutations. It also passed against the production `_site` build after starting a normal saved character. The existing Fae party browser suite passed desktop/mobile landscape split-screen art, portraits, healing, floor travel and dropout/rejoin. Reviewed the evolution contact sheet and in-world co-op captures.
- Fae summon mechanics, Fae rotation, summon evolution and summon positioning suites passed; engineering 16/16 and production build passed. Other pre-existing Fae mechanics work in this checkout was preserved. Physical-device testing and live remote-network peer review were not performed.

### Fae Golem and Hunter walk cadence — December 5, 2026

- Source observation: their alternating walk loops completed in 0.76/0.64 seconds. Slowed the Golem/Hunter full strides to 1.44/1.32 seconds and introduced the existing neutral planted cell between footfalls (four distinct poses in six timed steps). This is a presentation-only correction; no new artwork, movement speed, combat timing or Fairy changes.
- Passing contracts: the art browser suite now holds the first pose through 200ms, verifies both planted transitions, distinct contacts and complete loop duration. Source and packaged-build checks pass, as do desktop/mobile Fae party browser scenarios, engineering 16/16 and production build. Physical-device review remains outstanding.

### Fae stepping artwork and continuous Fairy wings — December 5, 2026

- Superseded after visual feedback on one-sided Golem footfalls, clipped Fairy wings, and separated Hunter anatomy. The follow-up removes the motion-only atlases and exporter and restores the original full-body cells across all five tiers. It keeps measured travel and stable facing, resequences the Golem and Hunter footfalls, and uses complete original Fairy wing and cast poses. Browser regressions verify both facings and that all animation cells come from complete crops of the original atlases.
- The earlier cadence checks established timing but did not establish a convincing leg cycle. Replaced Golem/Hunter movement with dedicated eight-drawing pixel-art walk sheets at all five mastery stages. Export registers and locks their original torso/head/arm pixels while the raster legs alternate contacts and lifted passing steps. Original idle/attack sheets and gameplay speed/damage are unchanged. Minimum stride periods remain 1.44/1.32 seconds.
- Source observations: Fairy rendering still restarted its pose sequence when switching movement state and mirrored directly from `dirX`. She now has a dedicated six-frame wing sheet driven by a continuous 0.96-second simulation phase through travel, idle and casting. Her body is registered/locked and steering uses a sustained facing change. All three consume published simulation poses in every camera; drawing does not advance a gait. Save exclusion and guest snapshot compatibility remain intact.
- Passing contracts: all 110 new motion cells are distinct per stage, padded and use hard alpha; body-pixel comparisons catch torso/face shimmer. Browser rendering checks pass in source and production builds, including repeated cameras, all loop frames and original ground attack crops. Actual follow simulation observes all eight steps; Fairy tests cover uninterrupted cyclic flapping through movement/idle/casting/pause and tiny steering. Fae party browser scenarios pass desktop/mobile landscape, healing, floor travel and dropout/rejoin. One profile-menu harness launch timed out before the visual tests; a fresh run passed. No cause for the isolated launch timeout was established.
- Engineering 16/16, production build, Fae mechanics/rotation, summon evolution and positioning pass. Reviewed the step contact sheet and exported an animated preview via the actual motion sampler/renderer in `tmp/fae-spirit-motion/`. No physical-device or external live-peer review was performed. Art provenance, packaging and prompts: [Fae spirit art](FAE_SPIRIT_ART.md).

### Fae Tree Golem walking clearance — December 6, 2026

- Reproduced the foreground Golem closing to about 31 world units from its owner during a shallow southeast walk. Give its travel slot extra horizontal clearance on shallow southbound diagonals. It still leads the party and eases back into its original idle slot when the owner stops.
- The summon regression covers both diagonals, three slopes and three speeds at maximum mastery. A browser canvas check confirms that the Golem's ground poses leave the owner's central silhouette visible at the tested clearance. Desktop and emulated mobile split-screen party checks cover healing, travel and rejoin. No physical handset test.

### Sinful Oathkeeper overhaul — December 6, 2026

- Impaling Sentence now charges through the existing radial Sinful profile and moves its warning and blast with the caster. On impact it taunts visible non-boss survivors in the blast through the shared challenge and support-credit path. It retains its bind, health sacrifice, and Sin echo threshold. Reclaim retains its immediate Sin-scaled self-heal and adds six one-second healing pulses, 10% damage reduction, and a red aura for the buff's six seconds. The buff is encounter state and expires or clears with the existing subclass lifecycle.
- Targeted simulations covered taunt timing, walls and bosses, six caster-only healing pulses, mitigation and expiry. The aura passed desktop and emulated mobile Canvas checks. The support-progression suite stops at its Warding reward assertion on both the patch and an archive of the starting revision.

- Removed the floating direction glyph drawn for Oathkeeper defense buffs and Litany. The class still uses the shared ground-level combat cursor and its existing cast and ward effects. A Canvas regression reproduced the extra ward marker before the fix and checks both Oathkeeper paths separately from the shared cursor.

- Gravecleaver, Sinful Heavenbreaker, and Requiem now use round, caster-centered, terrain-checked blasts and the shared hold-to-charge input. Requiem's warning and blast follow the caster through its existing delay. Base Spirit costs are 16/20/24 for Gravecleaver and 32/40/48 for the two capstone forms. Full charge adds 50% damage and 30% radius in addition to Sin scaling. Model checks cover charge settlement, insufficient Spirit, both sides of the caster, walls, and the moving warning. Browser checks cover the directional symmetry of the charge preview and actual melee reach.

- Follow-up: Gravecleaver and Requiem spend all Sin on an accepted cast for 12% bonus damage per stack in place of the ordinary 5% per stack. Their reach still uses the pre-spend stacks. Original Heavenbreaker Judgment can spend Sin while Sinful is active, and Holyknight Heavenfall still uses Resolve. Requiem locks in its damage and five-stack echo threshold before the delayed impact. The regression covers zero, partial, and full meters, rejected casts, fresh Sin gained before impact, and kills that refill the meter after spending.

- Renamed the visible doctrine while retaining the saved `sinner` key. Sin replaces Penance. Credited enemy defeats grant up to ten stacks. Undead, training dummies, and reward-suppressed or summoned enemies are excluded. Each stack adds 5% Sinful damage and 3.5% attack reach to the next cast. Sin carries between areas in the same session and clears on defeat or profile reload. The solo and co-op HUDs show the same owner-specific meter.
- Wraithstep uses two terrain-checked blasts with separate world-space effects and one stronger hit for enemies in both footprints. The black-and-crimson sword formation rotates overhead with four swords for 20 seconds and a 0.48-second launch interval. All 13 Oathkeeper abilities retain Spirit costs in each form.
- The matched level-33 stationary boss fixture on `0e6c881` measured 100.3 DPS for the uninvested Sinner rotation. The revised rotation measured 182.8 DPS at zero Sin. The same Holyknight rotation remained at 198.1 DPS. The fixture also measured 231 versus 418 damage in the first six seconds of one sword cast. These are scripted comparisons with stationary targets and ample Spirit.
- Targeted mechanics, Spirit-cost, skill icon, and melee reach checks passed. Desktop and emulated landscape touch browsers showed the Sin HUD updating and rendered both crimson blast effects. Physical mobile and live network play were not tested. The legacy Oathkeeper, Oathblade, identity, combat tempo and Expertise suites stop on existing starting-weapon, Fellhunter category, Deathknight hash, catalogue count and morph selection assertions respectively. Those unrelated failures reproduced on the starting revision.

### Cryomancer Frost Beam visual pass — December 6, 2026

- Reworked only `drawCryoBeam`: centred dark-blue ice sheath, steady pale core, faceted edge ribbons, travelling frost slivers, a compact casting-hand flare and a target-contact shatter bloom. Detail follows the aim axis in all eight directions and uses the channel's elapsed time rather than advancing particles during rendering. Counts are bounded and scale down for short beams. No new simulation effects, image assets, damage, targeting, costs, cooldowns or channel rules were added.
- Passing contracts: `verify-frost-beam-art.cjs` covers 64 direction/length/contact combinations, animated and deterministic phases, repeated-camera equality, actor/context preservation, empty/invalid lengths and short wall-clipped empty endpoints. Frost Beam model and live browser suites pass targeting, input steering, retargeting, wall clipping, Spirit settlement, Chill and release/depletion cancellation. Reviewed the phase sheet and a live held-channel Canvas capture in `tmp/frost-beam-art/`.
- Engineering 16/16 and production build pass. Packaged desktop and emulated mobile both start a saved character without page errors and render distinct beam phase/contact readbacks. This packaged smoke checks application startup and the packaged renderer; the held-input combat scenario ran in the source proving ground. Physical-device and external network review were not performed.

### Opening-route and combat readability — December 10, 2026

- Reproduced Hellstalker traps drawing a rim capped at 55 world units and Brimstone Rupture showing nearly the same sigil in warning and impact. The trap renderer now uses the configured radius and distinguishes arming from armed. Rupture now shows inward warning chevrons, a ground fracture and brief ember recovery. The existing cast, damage, Flashover reaction and target padding remain authoritative.
- Reproduced Break the Vessel retaining its danger outline after a successful drain. The warning now clears immediately, the cradle goes dark and a broken conduit marks the interrupted station through early recovery. An undrained station still discharges and spends the vessel normally. The indication uses the existing attack's lifecycle and no saved field. Bellwade's arrival description now wraps within its card. The mill wheel advances its paddles at eight held poses per second and uses a stationary pose with reduced motion.
- Passing contracts: `verify-art-readability.cjs` covers real Hellstalker morph casts in the combat lab and Canvas camera registration, four arrival widths, the wheel cadence and reduced motion, and two players with three Fae summons during both a canceled and a successful vessel release. The collector fixture uses the source game and production split cameras in desktop Edge and emulated landscape touch. Bellwade surface, quest model, quest browser, Fae party, POI persistence, creator, 48 endgame equipment pieces, engineering 16/16 and the production build passed. The complete packaged creator flow passed in Chromium and WebKit touch emulation.
- The split-camera fixture measured 60 warm desktop draws at 11.8 ms median and 13.5 ms p95 before, and 12.2 ms median and 13.1 ms p95 after. The corresponding emulated mobile draws measured 12.0/13.2 ms and 11.9/14.2 ms. Each sample includes a Canvas readback and represents local draw cost, not device frame pacing. No raster asset bytes were added.
- Historical Fellhunter and Hellstalker suites reproduce older Block description, Holyknight cost, Fellhunter category and 30-versus-32-cast assertions on the starting revision. The separate mobile HUD and skill assignment suites timed out waiting for a visible starter skill and an Oath Strike selector, respectively. These runs are outside passing coverage. Evidence and scope are indexed in the [visual audit](RUNALIS_VISUAL_AUDIT.md).
- Supporting visual checks passed for 106 active icons, 229 passive icons, 160 morphs, 26 Oathkeeper casts, Waverider's pressure and frost casts, and 330 Reef Golem and Sea Nymph crops per browser in Chromium and WebKit. A temporary Gravecaller fixture replaced a hanging image-event wait with a bounded readiness check and passed 360 atlas renders. Petal Knight passed its pre-summon atlas checks, then its live fixture stopped at the two-group summon assertion.

### Bellwade boss art and impact cues

- Baseline `9c92bb8` showed a mostly static procedural Drowned Bloom, collector Lysa in an unrelated human palette, and shared rectangle treatments for the attack lanes. Tavin now uses ten dedicated native poses with a common contact line, including separate collapse and withdrawal sequences. Collector Lysa shares the town palette and normal four-facing human rig. Only the collector boss draws the fitted ritual accessories. The apparent mismatch between the tally prop and Tavin's stopping point is handled by aiming the pose at the rendered prop.
- Root Wake, Sluice Surge, Tithe Channel and Break the Vessel use their existing locked geometry and clocks. Most impact color draws below actors. The footprint stays visible above allies. Vessel drain, cancellation and normal discharge have different visual cues. The room's remaining seals fade after victory. These changes add sprite samples and effect records at existing transitions. They preserve attack geometry, damage, timings, decisions and reward paths.
- Passing contracts include binary alpha and padding in all 17 used atlas cells, Tavin's contact line and mirror, four Lysa facings, Root Wake hits and misses, Sluice Surge, Finish the Names, both endings, vessel drain, interruption and natural release, and reduced-motion shake suppression. Desktop split views rendered both bosses with three Fae summons. Landscape touch emulation covered the collector in split-screen. The Bellwade quest and ending fixtures passed using real decision paths and fixture finishing damage. The head-fitting check passed 48 cases. Physical hardware and live network play were outside this review.
- Engineering passed 16/16 and the Pages build included all three atlases, which total about 43 KB. Sources, prompts, export conventions and capture paths are in [Bellwade boss art](BELLWADE_BOSS_ART.md).

### Overworld house doors and local roof cutaways

- Walked into and out of the Quiet Stitch and Corin’s Workshop on the starting checkout. Orrakai used open arches and could fade a roof over an outside actor. Existing split views passed the host into Orrakai’s roof renderer. The shared room footprint now drives the roof layers for each viewer. Exterior approaches and the door threshold keep the roof intact.
- The inventory covers 23 new operable leaves, two retained public Bellwade arches with corrected cutaways, and seven other existing Orrakai walk-in buildings. It covers residential continental placements, eight Saint Orvane ward homes, the Zarynth City residence, and two houses after Greyhaven restoration. Ruins, nonresidential façades and dungeon entrances remain in their established paths. The [housing inventory](OVERWORLD_HOUSES.md) records each map and exclusion.
- The focused model passed all 25 door footprints, including closed collision, furniture, opening from inside, exit, re-entry and the Bellwade blockade. Edge passed live open/enter/exit, simulated controller opening and movement, emulated touch opening and entry, reload/respawn and four split-view room combinations. A focused host/guest variant passed door replication and local roof rendering over simulated transport. Engineering, build, Orrakai streets, Bellwade surface and quest, and Act II overworld and browser suites passed.
- The historical Orrakai reconstruction fixture stopped at its Guild clerk identity assertion. The broader online recovery fixture stopped at the remote Holyknight subclass assertion. Neither is included as passing coverage. Physical hardware and live network transport were untested.
- Release verification reproduced a failed Bellwade ward reachability assertion with a tile-center-only search. The ward and apothecary openings center between two tiles. The fixture now samples half-tile steps and passes from both road entrances. The overworld house and Bellwade browser checks also passed, and a fresh simulated online recovery run reached and passed the Bellwade scenario.

### Steamhall Act I first playable release

- Discovery art pass on `221b452` replaced the placeholder ship and Sylvester
  art, reused Orrakai and Echoryn modules, and redressed the existing meadow
  and working stations. The renderer projects a single hull across the fixed
  berths from existing voyage state. The service door artwork follows the
  physical gate tile and an empty rack stays after the lens is collected.
  See [the art and capture notes](STEAMHALL_DISCOVERY_ART.md).

- Starting revision `d2dda19`. Steamhall composes the north meadow and inlet on the generated continent, projects its local gate from Bellwade campaign clearance, and shares the existing house, dialogue, quest, bank, workshop and party travel paths. Independent progress is recorded for the harbour and home. The charter uses the existing organization save namespace and stable NPC IDs.
- Independent review reproduced a service-vault walking bypass and legacy saves starting in the new walls or inlet. The new wall encloses the service vault and the first world projection recovers the explicit footprint collision and locked-access cases. The greeting also now uses Sylvester’s own portrait.
- Passing coverage includes Steamhall automated geometry and simulated party votes, legacy-save collision recovery, character membership persistence, Edge staged-position play with keyboard door/boarding and dialogue, the Bellwade world and quest suites, the Lastwatch quest suite, engineering and the production build. Physical controller, separate-network and blind-route testing are unverified. See [the Steamhall implementation notes](STEAMHALL.md) for the state contract, captures and unfinished later phases.

- The general workshop regression suite stopped at its Orrakai provider reachability assertion on both the patch and a clean detached `d2dda19`. The Steamhall browser workshop flow passed.

### Steamhall standalone estate

- Starting revision `221b452`. Existing uncommitted Steamhall concept-polish art, original atlas and native scenes were retained. The old continental hall and port were replaced by one toll gate and a deterministic estate scene. The Lantern Bank berth continues to use the continental map. Orrakai's South Gate was exercised in both directions in the source build before the changes.
- The one-gold purchase saves campaign unlock and the paying local character's balance in one collection write. A simulated failed write restored both. Prior owners keep access. Coverage includes a migrated occupied footprint, unsupported positions, an intact quest and workshop path, the wider collision span, and a couch payer's independent profile.
- The standalone fixture and captures are documented in [Steamhall](STEAMHALL.md). Browser testing uses staged positions and simulated couch controllers. External peer devices are outside this verification.

### Steamhall home-base loop

- In the standing checkout at `221b452`, the standalone estate was already in progress. The baseline browser run opened the hall door and moved north with the Oathkeeper. The art centre and the right offset entered, but six world units left of centre stopped against the edge of the old threshold tiles. The same two cells now share a centred 56-unit opening with the rendered jamb. The underlying house and independent roof cutaways are retained.
- The reported solo chest failure did not reproduce from four tested approaches. A separate reproducible conflict placed two stationary players beside the restored chest. The interaction target selected Personal Chest, then a ready trade consumed Interact. Steamhall stations now win against a ready trade from the same interaction, and the prompt shares the station reach and line-of-sight decision. The locked chest gives the hearth instruction.
- Repair feedback now names the adjacent valve, service door, lens and route chart. Stewardship names the fitting stores, the chest, Orrin and the Ledger. The Ledger explains founder permissions. It sells the workshop, Physic Garden and Infirmary, and shows the Archives, Expanded Quarters and Ceremony Room as planned for new purchases. Installed legacy facilities and assignments are retained. The fitting station still sells the three-scrap reinforced gangway.
- Orrin can staff the workshop. Ida can work the garden or infirmary. Kit explains that he needs expanded quarters. Nella, Mara and existing Guild links use authored affiliation paths, with their canonical identities and original service locations. Non-founders can inspect the roster. Work reports retain the single pending-supply limit.

- Final Edge verification covered the centred and offset door passages, the gear and gold round trip, P2 chest access while trade was ready, Orrin crafting, Ida's garden and infirmary assignments, Kit's condition, reload, shared travel decline and consent, and rejoin. The report loop also now rotates eligible workers so later assignments receive a turn without bypassing the single-stock limit. Material rollback and repeated purchase were exercised in the Steamhall model. Engineering passed 16/16 and the production build passed.

### Steamhall river line and restoration

- Starting revision `221b452` already had uncommitted gate, estate, art, storage and co-op work in the checkout. The previous Ledger marked quarters unavailable while Kit required them. The new construction path covers quarters, archives, ceremony room and barn. All six residents can be recruited and assigned. The new river and estate quest IDs use the existing journal registry.
- Model checks cover a river-only character, blocked destinations, failed keel payment and XP rollback, a reload at Reed Cut, direct travel between river ports, wrong-port freight, failed unloading and exactly-once collection. The merchant test uses a fixture to verify affiliation by standing without replacing the merchant’s own dialogue.
- Browser evidence comes from headless Chrome with source files served by Playwright interception, a staged Bellwade clearance, isolated profiles and simulated controllers. It includes the gate and greeting, walking the door and gangway, the two new river stops, returning the manifest, a freight run, chest separation, co-op decline and acceptance, rejoin, building all seven facilities, staffing the new posts, finishing the timber run, decorating and reloading. Screen captures and limitations are in [the Steamhall guide](STEAMHALL.md). No separate-device online session, hardware controller or full manual campaign run was performed.
- The broad `verify-act1-access.mjs` sweep reports 15 entries. Every ID also appeared in the same sweep on a separate archive of `221b452`. It includes the initially depleted Steamhall parcel. The range predicate rejects depleted objects. Chrome collected the parcel after Edda activated it. The remaining Thornwood, Bellwade and Lastwatch findings are outside this change. The sweep remains failing and its assertions are unchanged.

### Continental routes and eastern terrain · 11 December 2026

- Baseline `a890eb2` had one Eastwatch exit, a northern road near the Saint Orvane court and a Blackfen road ending at (1056, 235). Both approaches now meet at the existing South Gate apron. The southern road visits the existing Blackfen Landing at (744, 550) and passes west of Pilgrim Mirror. The road onward to the Imperial Highway leaves the apron southeast. No quest, gate, Nav Stone, resident, dungeon or settlement moved. Orrakai, Old Well, Ashen Orchard, Bellwade, Pilgrim Crossing, the separate Steamhall estate, Fort Lastwatch and Eastwatch retain their clearance rules.
- The playable surface grew from 2880 × 960 to 4680 × 960. The divide runs near column 2920, beyond the old eastern shore. The two Zarynth wards and all three Seraph sites remain west. The existing Act III story trigger is still in the Ascension Wastes on that bank. No transition to the eastern reserve exists. The old geography version continues to identify continental coordinates. Increasing it would reapply the earlier regional migration.
- [Terrain checks](../tools/verify-geography.mjs) exercise both directions on both arrival roads, both Zarynth roads and all three Seraph roads with actor collision. All 960 rows block movement. Large displacements, invalid returns, all 20 cleared Nav Stone landing groups, respawn placement and reload fixtures passed. A flood reached 1,355,927 eastern ground cells including all three fords, excluding water, cliffs, summits and the chasm. This is tile connectivity before streamed tree trunks.
- [Chrome walkthrough](../tools/verify-geography.cjs) used an isolated Oathkeeper with Guild clearance. The two long trips use fixed-step WASD movement from the Eastwatch split in both directions. Gate interaction and exit use live keyboard input. Separate staged checks cover dash attempts, walking the central ford and interaction range at the three Seraph entrances. Simulated couch controllers covered refusal, acceptance, city exit, leave and rejoin in the city and by the west lip. A profile created with the old build on the removed bridge at (1007.5, 329.5) loaded on passable ground at (1017.5, 339.5) with 173 gold intact. A separate city approach save reloaded in place.
- [Full survey](geography/world-map.png) uses a QA-only hidden fog layer and seeded discoveries. [Normal fog](geography/survey.png), [north](geography/north.png), [south](geography/south.png), [Black Pine](geography/saddle.png), [Blackfen](geography/causeway.png), [north lip](geography/ravine-8.png), [west lip](geography/ravine-430.png), [south lip](geography/ravine-775.png), [valley](geography/valley.png), [ridge](geography/ridge.png) and [coast](geography/shore.png) are local captures. Repository ignore rules exclude PNG evidence from version control.
- Reproduced on both the checkout and an archive of the starting revision: `verify-continent-runtime` reports Pilgrim Road, Grave Road and Thornwood Trail. `verify-continent-access` returns the same 15 early interactions. `verify-continent-roads` expects “is sealed” where Eastwatch says “stays sealed”. `verify-nav-stone-respawns` tests eastern destinations without unlocking Eastwatch and still expects nine stones. The four suites remain failing. Their assertions are unchanged. The separate Nav Stone travel suite passed with four actors. The Act II browser suite verified ward denial and admission with staged relics. Separate-device play, hardware gamepads, a complete campaign and every movement skill remain outside this verification.
