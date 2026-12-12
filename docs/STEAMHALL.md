# Steamhall implementation

Steamhall is an optional Act I zone. The approach leaves Pilgrim Crossing on its east bank near tile (255, 100), follows the utility pipe north, and reaches Sylvester's toll post at the estate gate near (281, 34). The hall and wharf are in the separately loaded zone. Lantern Bank is on the continental map at (313, 15). Coordinates use 32-world-unit tiles.

The approach and gate clearance use the campaign's Bellwade flag. Steamhall uses the shared party vote, physical house doors and per-player roof cutaways. The campaign can be completed without visiting the estate.

## Play the river line

After Bellwade opens the crossing, follow the utility pipe north and pay Sylvester one gold. The estate is optional. The two branches can be completed independently.

1. For travel, inspect the beacon, vent the workshop line, unbolt the service door, retrieve the lens and light the beacon. Cross the gangway and use the SteamHull chart. A stop changes the party’s actual world position through the shared travel vote. Return trips cost nothing.
2. The Last Soundings starts on the first voyage. Talk to Edda at Lantern Bank and open the parcel. Fit the shoal keel at the drydock for 3 Echoryn Softwood. Read the gauge at Reed Cut (258, 65). At Seamanship 2, fit the condenser for 4 Iron Scrap. Recover the manifest at Cinder Quay (221, 144) and take it to Sylvester. A reinforced gangway costs 3 Iron Scrap and is optional.
3. The manifest unlocks the river pennant and rotating freight contracts. Load at the home chart, visit the named quay and unload at home. Each completed trip earns 75 Seamanship XP and two supplies, rising to three at level 4. A wrong port cannot discharge the cargo. The port office previews routes.
4. For a residence, ask Sylvester about making a home. Recover the fittings and light the hearth. The Ledger can change the rug, both porch displays and the wharf before the Order is founded. Choose a charter with Sylvester after finding a willing founder.
5. A Light in Every Window starts at founding. Expand the quarters, recruit and assign Kit, rebuild the barn and speak to Sylvester. The timber run adds one wood to matching deliveries. A barn shortens future report intervals from 180 to 150 seconds of world time.

## Residents and work

| Resident | Work | Where to ask |
| --- | --- | --- |
| Orrin Vale | Workshop | Hall yard |
| Ida Fen | Physic Garden or Infirmary | Hall yard |
| Kit Reed | Expanded Quarters | Hall yard after construction |
| Rue Sedge | Archives | West road after construction |
| Vesper Moss | Ceremony Room | West road after construction |
| Bram Wick | Carriage Barn | West road after construction |

Construction earns 95 Stewardship XP and collecting a delivery earns 40. Level 3 adds one supply per delivery. A resident who reaches two loyalty can be appointed house steward. The steward produces an extra item on their own shift. A single stock slot bounds unattended production. Shelter benefits the garden, open study benefits the archives and private rites benefit the ceremony room. Healers and Covenant affiliates withdraw their labour under private rites.

The shared dialogue hook offers individual terms for authored contacts and a role-based path for other persistent speakers. Eligible merchants, trainers, healers, artisans and residents can support a facility remotely when a relationship, faction standing or Mael’s recognition warrants it. Guards and officials can refuse. Service and quest NPCs retain their identities and posts. Script-only scenes without the shared dialogue hook and hostile encounters are outside this coverage.

## River expansion changes

- Definitions and progression live in `src/steamhallData.js` and `src/skills.js`. The existing skills migration supplies the new world skills. Campaign route, freight and quest flags use the existing story record. Decorations and appointments live in the saved Steamhall charter.
- World placement and map discovery use `src/steamhallSite.js`, `src/worldContent.js` and `src/worldMapData.js`. `src/steamhallSystem.js` owns gameplay and the Ledger. `src/steamhallArt.js` and `style.css` draw the facilities, ship fittings, displays and controls.
- Regression coverage is in `tools/verify-steamhall.mjs` and `tools/verify-steamhall-browser.cjs`. Findings are in `docs/ENGINEERING_QUALITY_REGISTER.md` and this guide, `docs/STEAMHALL.md`.
- Local Chrome captures include [meadow](steamhall-river/arrival-meadow.png), [greeting](steamhall-river/sylvester-greeting.png), [dock](steamhall-river/working-dock.png), [SteamHull](steamhall-river/steamhull.png), [Reed Cut](steamhall-river/reed-cut.png), [north court](steamhall-river/north-court.png), [barn](steamhall-river/carriage-barn.png), [hall](steamhall-river/restored-hall.png), [Ledger](steamhall-river/ledger.png) and [split view](steamhall-river/split-roof.png). The repository ignores documentation PNGs.

The added buildings are exterior work sites with Ledger services. They have no separate interiors. The river network is Act I only. Free sailing, additional companion combat kits, faction campaigns, sustained ritual progression, succession and a complete endgame organization simulation remain outside this build.

## Campaign and character state

- `story.flags.steamhall` records the greeting, valve and lens progress, beacon repair, voyage arrival, independent home restoration, optional Orrakai recognition, and founding. The shared journal derives from those flags using the existing quest data and stage APIs.
- `yourOrder.steamhall` stores the campaign charter, facilities, stable members, assignments, doctrine, reports, one pending stock delivery, and history. Legacy organization fields remain intact. Member entries reference canonical NPC IDs. Joining does not move Orrakai service providers or replace their quest identities.
- `storage.steamhallChest` belongs to the active character. Its gear and gold transactions use the existing bank transfer planner and profile write. It is independent from the device bank and from every other character's chest.
- Voyage consent uses the existing party travel decision. Source proximity, campaign access, and the current party are checked again on commitment. Architectural and journal snapshots are shared with guests. The founder owns the Order Ledger.
- Facility construction uses existing character inventory. The charter change and material cost are restored in memory if the save fails. Staffed work delivers at most one uncollected supply batch. The Ledger records changes and offers separate initial shelter, study, and private-rites doctrines.

## Earlier release notes

Discovery, a pressure-lock problem, the beacon repair, Lantern Bank's round trip and parcel, and home/founding are playable. The restored hearth uses campfire rest, the chest stores character gear and gold, and the workshop opens existing crafting and can be repaired before or after founding. The Ledger supports naming and banner choice, assignments, release, construction, basic doctrine reactions, bounded reports, and one contextual shelter petition.

Recruitment uses shared dialogue for the authored Steamhall prospects and eligible outside affiliates. Existing members from older saves stay on the roster. Mael and Callworth keep their duties. Mara can affiliate while keeping her apothecary when an infirmary is available and compatible with Order policy. Nella can found as an affiliate if she survived Bellwade. Authored Steamhall prospects move to their actual work posts when assigned, using the same NPC identity. The Ledger can assign a recruited Guild adventurer to existing field-companion duty with their class and equipment intact. Negotiable hostile actors without supported dialogue, broader resident relocation and the larger Act II through endgame progression are still open. Later politics, faction campaigns, sustained cult rituals, leadership succession, and the full organizational simulation are not complete.

## Verification

- `node tools/verify-steamhall.mjs` covers close/open terrain, both independent branches, voyage completion, legacy collision recovery, membership identity and save persistence, and P2 proposal, decline, timeout, disconnect and unanimous acceptance using simulated participants.
- `tools/verify-steamhall-browser.cjs` runs Edge against a locally served checkout. It uses an isolated Oathkeeper, a fixture for Bellwade clearance, and staged positions between interactions. Keyboard input opens the real door, walks into the greeting, crosses the boarding ramp, drives dialogue and charters, and opens the chest and restored workshop. The same browser joins a second local profile with simulated controllers, stages a player inside and one outside, and sends a voyage proposed by Player 2 through the real vote interface.
- Captures from the source build: [Meadow approach](steamhall/meadow-approach.png), [Sylvester’s greeting](steamhall/sylvester-greeting.png), [Working dock](steamhall/working-dock.png), [Split-screen roof](steamhall/split-roof.png).
- Physical controllers, external-network online play, a blind northbound walk, movement-skill bypass checks, and a complete main-story playthrough were outside this verification.

The general workshop suite fails its pre-existing Orrakai provider reachability assertion at line 27 on both this patch and a clean detached checkout of the starting revision. The source-game Steamhall workshop opened successfully.

## Earlier release files

- Site, assets and feature rules: `src/steamhallSite.js`, `src/steamhallArt.js`, `src/steamhallData.js`, `src/steamhallSystem.js`, `style.css`.
- Terrain, placements, maps and drawing: `src/echorynLayout.js`, `src/world.js`, `src/continentStreaming.js`, `src/encounterPopulation.js`, `src/worldContent.js`, `src/worldMapData.js`, `src/objectRenderer.js`, `src/render.js`, `src/dialoguePortrait.js`.
- Gameplay integration: `src/main.js`, `src/gameInteraction.js`, `src/dialogueSystem.js`, `src/questData.js`, `src/livingAdventurers.js`, `src/questRoster.js`, `src/bankUi.js`, `src/onlineSession.js`, `src/ui.js`.
- Verification and evidence: `tools/verify-steamhall.mjs`, `tools/verify-steamhall-browser.cjs`, `docs/ENGINEERING_QUALITY_REGISTER.md`, this document, and gameplay captures in `docs/steamhall/`.

## Standalone estate zone

The continental map now holds the Steamhall gate and toll post at approximately (281, 34). Lantern Bank remains a separate continental destination. The hall, port, stations, and resident custodian are authored once in a deterministic 83 × 61 Steamhall scene. The inner gate leads into a meadow around (37, 46), with the hall to the north, the barn yard to the west, and the port and drydock to the east. Two bounded expansion plots sit north of the public route.

Toll clearance is the host campaign flag `story.flags.steamhall.tollPaid`. The one-gold toll and gate unlock are written together. A couch player can pay from their own profile in the same collection write, without inheriting the host campaign or changing their solo return point. Online guests can vote and travel with the party. Purchases are made on the host device, where both spending and campaign state can be saved together. The gate and arrival anchors are independent of the harbour quest.

The fitting-out station shows the existing ship's repair state and the reinforced gangway's cost of 3 Iron Scrap. The fitting opens one additional walkable row across the slip and draws the corresponding planks. It sets `story.flags.steamhall.reinforced` independently of repair and voyage progress.

Save migration recognizes old discovery, progress, or an occupied retired footprint after Bellwade clearance as prior access. It keeps the old quest, workshop, storage, and charter records. Legacy live positions in the footprint translate to their local equivalents and fall back to the arrival meadow if obstructed. Legacy continental return points use the new outside approach. New saves load the standalone scene by mode and regenerate its geometry.

Gameplay captures are under [docs/steamhall-zone](steamhall-zone). The Edge fixture uses an isolated profile and staged positions for repeated interactions. It walks the real arrival-to-hall route, house door, harbour path, and boarding span with keyboard movement. It uses simulated controllers for couch join, rejoin and party votes.

## Home-base repair and recruitment verification

Starting revision `221b452` on `main`, with the standalone estate already in the working tree.

| Finding | Reproduction and expectation | Verified result |
| --- | --- | --- |
| Open hall door snag | Open the hall door and walk north six world units left of its art centre. A visible opening should pass a standard player, but the baseline stopped near the threshold. | Keyboard walking at the centre and eight units to either side works in both directions. Closed-leaf collision and per-viewer roof behaviour passed. |
| Personal Chest lost interaction to trade | After restoring the home, have two players wait together beside the chest until trade becomes available. The chest was the selected target, but Interact started a trade. The reported solo failure did not reproduce from four tested approaches. | The selected chest opens for the interacting player, even with a ready trade. Its prompt names it and the closed chest names the hearth prerequisite. Edge passed gear and gold deposit and withdrawal, exact gear identity and tier, reload, and separate P2 ownership. |
| Handoffs were easy to miss | Interact with the valve early, unbolt the door early, or leave the estate after inspecting the beacon. Several interactions previously fell silent or gave broad directions. | The live repair loop resumes at the valve after leaving and re-entering. A saved mid-repair fixture restores the valve objective. The hearth directs players to Orrin and the Personal Chest. |
| Later workers could miss every report | With Orrin and Ida assigned, move Ida from garden to infirmary. After the garden ceased to match the current doctrine, the report loop kept selecting the first worker. | Reports rotate between eligible workers and keep a single uncollected supply. Edge collected Emberleaf, Iron Scrap and Bloodmoss Fortifier through the Ledger. |

The live facility path built and used the Workshop, Physic Garden and Infirmary. Orrin staffed the bench and the player crafted a Crude Fishing Rod. Ida worked the garden and infirmary, was released, rejoined and returned to her assigned post after reload. Kit's expanded-quarters condition prevented recruitment on the fresh profile. Nella's surviving affiliation and the Guild companion identity were covered in models. Mara's eligible path and legacy installed advanced facilities were outside live coverage.

The live dock path verified repair, the fitting station's insufficient-material status, purchase of the reinforced gangway, traversing it both ways, the Lantern Bank parcel and safe return. Model cases injected save failure into the toll, gangway and workshop paths and verified that resources were restored. The gangway rejects repeat purchase.

Edge used an isolated Oathkeeper profile, a Bellwade clearance fixture, keyboard traversal for thresholds and staged positioning between interactions. Couch testing used simulated controllers, with P2 interaction, the read-only Ledger, separate chest contents, a declined travel vote, accepted travel and leave/rejoin. Separate-device online play and the original intermittent solo chest report remain unverified. Engineering, production build, Steamhall, house collision and Bellwade quest suites passed.
