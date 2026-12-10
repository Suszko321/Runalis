# Fort Lastwatch art polish

The baseline was the running root game on `df2cb3c` with the in-progress
Lastwatch environment and quest already in the working tree. Both saved
occupations, the gate collision spans, and the three crypt floors were in place.
The comparisons use normal gameplay zoom in desktop Edge.

| Area | Presentation changes |
| --- | --- |
| North gate | A worn garrison device, paired banners, siege damage and a lit winch beside Renn's existing post. The grille rises after the open state, retracts into the arch, and resets from the live gate state. |
| Courtyard | Broken barricade beside the supply lane, fallen equipment by the southern lane and rampart, and a clear center route. Renn, Alda and Mira use the existing humanoid proportions with a winch key, captain's cloak, and medic's satchel respectively. |
| Fallen Castellan | Crested helmet, broad garrison plate, battered shield and a sword pose sampled from the existing anticipation, execution and recovery. The other garrison corpses share worn armor and cold eyes. |
| Burial route | Stair, niche, seal, and tomb art repeat the fort's device. Lastwatch's inherited Matron and Hermit use burial-facing display names and the Guild contracts match those labels. Their canonical encounter identities remain available to the save and contract systems. |
| Sepulchral Lich | A broken crest, asymmetric funerary mantle, and a square lantern staff separate the hostile Lich from the player's floating familiar. Cold Edict uses its live lane or circle, while a thin foreground outline stays visible above summons. Raising links to its live lantern. The actual spawn sites get a short release, and interruption collapses the cue at the broken lantern. |
| South gate | A barred or open road marker and steady lamps follow the existing ending. Guild occupation retains warm lights. The pact has cool lights and clearly labelled friendly sentries with lowered spears and clean service tabards. |

Figure and scenery art use native Canvas drawing, as the existing Lastwatch
architecture and dressing do. The new figures and device live in
`src/lastwatchFigures.js`, with dressing and effects in `src/lastwatchArt.js`.
The new props are decorative. Encounter positions, hit areas, timings, rewards,
and quest flags come from the existing game.

## Capture index

Paired captures are in `tmp/lastwatch-polish/before/` and
`tmp/lastwatch-polish/after/`.

| File | What to compare |
| --- | --- |
| `01-north.png` | Closed north grille and Renn's lookout post |
| `03-siege.png`, `04-castellan.png` | Supply lane and garrison silhouettes |
| `05-descent.png` | Burial marker, lamps and stairs |
| `06-edict.png`, `07-raising.png`, `08-interruption.png` | Warning geometry, lantern link and interrupted ritual |
| `09-guild-south.png`, `10-lich-south.png` | Guild and pact approaches to the opened south route |
| `11-split-with-summon.png`, `12-split-reduced-motion.png`, `13-raising-release.png` | After-only comparison with a real Greater Lich summon in simulated two-controller split-screen, including a completed raising ritual |

The browser fixtures use staged positions and controlled finishing damage for
repeatable captures. The walkthrough exercised normal keyboard gate movement
and interactions. The model suites separately verify native attacks,
collision, contract proof, saved outcomes and first-clear rewards.
The split views use the Lastwatch bosses’ in-world nameplates to keep the
vault and the player panels clear.
