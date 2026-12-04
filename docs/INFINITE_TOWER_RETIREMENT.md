# Infinite Tower retirement and mobile creator

December 4, 2026. The root application is the supported game; the archived
`Runalis/` upload is unchanged and excluded from production.

## Mobile Character Creator

The class dossier, staged character and customization form retain their left,
middle and right columns. Mobile arrows, name input and primary actions have
44px minimum dimensions. The form and dossier scroll independently; portrait
can scroll horizontally through the columns. Controls no longer shrink to fit
a short screen. Safe-area padding and an owned VisualViewport listener keep
the form reachable as the visible browser viewport changes. Closing the creator
aborts those listeners. Desktop and owned co-op viewports keep their geometry.
The rotation prompt appears above an active creator.

`verify-creator-packaged-mobile.cjs` uses production `_site`, not the creator lab.
Chromium and WebKit touch tests cover 844×390, 740×360 and 390×844, plus a 740×200
shortened viewport. Actual taps exercise class cycling and synchronized copy /
preview labels, body-specific hair restrictions, Random Look, Back, name entry
and Start Game into the caravan. Hidden Face, Facial Hair and Accent selectors
remain absent. The desktop/controller class-information suite passes 42 layouts.
Keyboard occlusion is simulated through viewport reduction; a physical mobile
keyboard was not tested. Windows WebKit needs a test-only maxTouchPoints shim.

## Removed runtime

- Deleted `towerSystem.js`: tower generation, encounters, floors, stairs,
  reward claims, boss/exit portals and progression.
- Removed Orrakai's Trial Tower and the frontier Infinite Tower, regional
  Confession Vaults and Light Beneath Names entrances, metadata and map/minimap
  entries. These regional entrances are distinct from authored side dungeons.
- Removed entry interactions, tower-specific Guild archive/milestone claims,
  unlock notifications, story unlock metadata, tool/editor palette entries,
  presentation paths and co-op/world-mode special cases. Guild directions now
  reference Saint Orvane instead of a removed landmark.
- Removed the exclusive Tower Vigil road spur and its warning/sightline. The
  shared approach to the Frontier Road remains as Frontier Approach. Regional
  route roads, Wayside Graves and other authored destinations remain intact.
- Retired the tower-only authoring tool and tower portions of mixed tests/tools.
  Kept the shared dungeon stair renderer, now named `drawDungeonStairs`. No
  standalone tower-only image file existed; shared architectural atlases remain.

The internal material ID `towerFragment` is retained to preserve earned gear,
crafting and inventory. Its display name is now Masonry Fragment. Existing
sources include regional masonry, authored bosses, side-zone rewards, salvage
and the Guild shop. No retained recipe or commission requires entering the
removed mode. Castle Veyreign's towers, Ascension Spire, Watcher Ridge's cache,
story dungeons, Guild commissions and architectural tower art remain.

## Legacy data

`retiredTowers.js` is a read-compatibility boundary, not an alternate mode or
feature flag. Old save states normalize to their saved surface/town return.
Inaccessible or missing locations fall back to Orrakai's valid settlement
spawn. Eastwatch access checks still apply. Each party member receives a valid
landing; embedded legacy parties retain their actors and belongings. Old
network hosts attempting to send the retired mode are disconnected rather
than reconstructing that mode. Legacy published editor objects are discarded
on decode, and stray retired objects cannot become interaction targets.

Only obsolete progress, encounter/survey/discovery records and tower Guild
records are removed. Inventory IDs/quantities, gold, skill XP and unrelated
story/quest data remain. Removed reward chests are never opened or replayed.
A log entry and short relocation notice are generated once; successful reloads
and subsequent saves contain no active tower state. Pending migration flags are
consumed at load. Original input snapshots remain unchanged.

## Verification

- Engineering gate includes `verify-retired-towers.mjs`: six legacy / party
  cases, quota-recovery snapshots, immutable migration input, saved town/surface
  returns, missing/invalid/blocked return fallbacks, preserved inventory/gold/XP,
  no reward replay, one-time notice and clean save round trips. Fresh factories
  across all eight regions expose no tower entrances or retired interactions.
- Packaged Chromium/WebKit tests apply a legacy party save through the running
  game and confirm settlement relocation, retained gold/items and party members.
- Normal dungeon progression (21 transitions across seven themes), side-zone
  save/returns, boss portals, Castle Veyreign progression and solo/co-op retries,
  Last Dawn Keep traversal, Wayside Graves, travel prompts, Act I campaign and
  Guild contracts/shop suites passed. Production build and engineering gate pass.
- Physical handhelds, real on-screen keyboards and live external multiplayer
  peers were not tested. Co-op save, consent and retry tests use simulated actors.
- The optional loot-overhaul suite passes its first 18 cases, then fails the
  Lightbringer set stamina-discount assertion. An isolated archive of the starting
  revision reproduces the identical failure. This suite is not counted as passing;
  no shared loot/combat mechanics were changed to satisfy it.

The requested Git push uses a CI-skip commit marker because the repository's
main-branch push workflow otherwise automatically deploys Pages. No deployment
is requested or started by this task.
