# Steamhall implementation

Steamhall is an optional Act I location. The approach leaves Pilgrim Crossing on its east bank at about tile (255, 100), follows the utility pipe north, and enters through the south meadow threshold at (279–282, 33–34). The hall front door sits at about (279.4, 23). The working wharf is at (294, 22) and the first berth is Lantern Bank (313, 15). Coordinates use the generated Runalis overworld grid and 32-world-unit tiles.

The local threshold reads the authoritative Bellwade campaign flag `story.flags.bellwade.bridgeOpen`. All legitimate Bellwade openings grant access. No Steamhall fact participates in main quest clearance. Continental streaming loads the site from the generated layout. The house uses its existing physical door, collision, and per-viewer cutaway. Converted inlet and wall collision uses the existing nearest-passable routine to recover invalid legacy positions.

## Campaign and character state

- `story.flags.steamhall` records the greeting, valve and lens progress, beacon repair, voyage arrival, independent home restoration, optional Orrakai recognition, and founding. The shared journal derives from those flags using the existing quest data and stage APIs.
- `yourOrder.steamhall` stores the campaign charter, facilities, stable members, assignments, doctrine, reports, one pending stock delivery, and history. Legacy organization fields remain intact. Member entries reference canonical NPC IDs. Joining does not move Orrakai service providers or replace their quest identities.
- `storage.steamhallChest` belongs to the active character. Its gear and gold transactions use the existing bank transfer planner and profile write. It is independent from the device bank and from every other character's chest.
- Voyage consent uses the existing party travel decision. Source proximity, campaign access, and the current party are checked again on commitment. Architectural and journal snapshots are shared with guests. The founder owns the Order Ledger.
- Facility construction uses existing character inventory. The charter change and material cost are restored in memory if the save fails. Staffed work delivers at most one uncollected supply batch. The Ledger records changes and offers separate initial shelter, study, and private-rites doctrines.

## First release and follow-on work

Discovery, a pressure-lock problem, the beacon repair, Lantern Bank's round trip and parcel, and home/founding are playable. The restored hearth uses campfire rest, the chest stores character gear and gold, and the workshop opens existing crafting and can be repaired before or after founding. The Ledger supports naming and banner choice, assignments, release, construction, basic doctrine reactions, bounded reports, and one contextual shelter petition.

Recruitment is available through shared dialogue for supported persistent world NPCs, including residents, settled merchants, guards, commissioned adventurers, and narrative NPCs. Mael and Callworth keep their duties. Mara can affiliate while keeping her apothecary when an infirmary is available and compatible with Order policy. Nella can found as an affiliate if she survived Bellwade. Authored Steamhall prospects move to their actual work posts when assigned, using the same NPC identity. The Ledger can assign a recruited Guild adventurer to existing field-companion duty with their class and equipment intact. Negotiable hostile actors without supported dialogue, broader resident relocation, additional routes, and the larger Act II through endgame progression are still open. Later politics, faction campaigns, sustained cult rituals, leadership succession, and the full organizational simulation are not complete.

## Verification

- `node tools/verify-steamhall.mjs` covers close/open terrain, both independent branches, voyage completion, legacy collision recovery, membership identity and save persistence, and P2 proposal, decline, timeout, disconnect and unanimous acceptance using simulated participants.
- `tools/verify-steamhall-browser.cjs` runs Edge against a locally served checkout. It uses an isolated Oathkeeper, a fixture for Bellwade clearance, and staged positions between interactions. Keyboard input opens the real door, walks into the greeting, crosses the boarding ramp, drives dialogue and charters, and opens the chest and restored workshop. The same browser joins a second local profile with simulated controllers, stages a player inside and one outside, and sends a voyage proposed by Player 2 through the real vote interface.
- Captures from the source build: [Meadow approach](steamhall/meadow-approach.png), [Sylvester’s greeting](steamhall/sylvester-greeting.png), [Working dock](steamhall/working-dock.png), [Split-screen roof](steamhall/split-roof.png).
- Physical controllers, external-network online play, a blind northbound walk, movement-skill bypass checks, and a complete main-story playthrough were outside this verification.

The general workshop suite fails its pre-existing Orrakai provider reachability assertion at line 27 on both this patch and a clean detached checkout of the starting revision. The source-game Steamhall workshop opened successfully.

## Changed files

- Site, assets and feature rules: `src/steamhallSite.js`, `src/steamhallArt.js`, `src/steamhallData.js`, `src/steamhallSystem.js`, `style.css`.
- Terrain, placements, maps and drawing: `src/echorynLayout.js`, `src/world.js`, `src/continentStreaming.js`, `src/encounterPopulation.js`, `src/worldContent.js`, `src/worldMapData.js`, `src/objectRenderer.js`, `src/render.js`, `src/dialoguePortrait.js`.
- Gameplay integration: `src/main.js`, `src/gameInteraction.js`, `src/dialogueSystem.js`, `src/questData.js`, `src/livingAdventurers.js`, `src/questRoster.js`, `src/bankUi.js`, `src/onlineSession.js`, `src/ui.js`.
- Verification and evidence: `tools/verify-steamhall.mjs`, `tools/verify-steamhall-browser.cjs`, `docs/ENGINEERING_QUALITY_REGISTER.md`, this document, and gameplay captures in `docs/steamhall/`.
