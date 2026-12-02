# Glacial Sea Nymph production pass

The Glacial form follows the supplied ice-spirit concept. White flowing hair,
a crystalline crest, wing-like ice fins, layered ice armour and long serrated
icy tail ribbons distinguish it from both the base and Sunken morphs.
Five separately drawn evolution designs build toward the final form with
increasing fins, crest, armour and icicles. The existing mastery rows at
1, 5, 10, 20 and 50 and the Cryomancer morph unlock gate remain in use.

## Files and export

Final runtime atlas: `assets/art/sprites/waverider-nymph-cryomancer.png`.
It remains 768 × 720, six 128 × 144 poses across and five mastery rows down.
Each row contains idle, glide A, glide B, cast windup, cast release and recoil.
The renderer's existing mirroring and animation selection consume it directly.

The built-in imagegen tool generated the source master at
`assets/art/source/sea-nymph/glacial-evolution-master.png`. The repository's
existing ignore policy keeps authoring masters local; the runtime PNG is the
portable final asset. Set `RUNALIS_CANVAS_MODULE` to the installed
`@napi-rs/canvas` module and run `node tools/pack-sea-nymph.cjs --glacial`.
The exporter finds transparent row gutters, preserves shared registration for
all six poses within a stage, uses nearest-neighbour sampling, and exports a
32-colour palette with binary alpha. Base and Sunken artwork is retained.

## Frostbloom

A successful offensive bolt from the Glacial Sea Nymph releases an ice burst
when its independent seven-second cooldown is ready. The impact slows visible
hostile enemies within 90 world units for three seconds. Existing control
resistance reduces that duration for elites and bosses. A stronger existing
slow is preserved, and walls and invulnerability prevent secondary application.
The burst spreads control; the primary bolt remains the damage source.
Healing and shielding still consume the nymph's action before offense.

The cooldown counts simulation seconds and persists as remaining duration.
It does not advance on zero-dt updates. The presentation uses the existing
Cryomancer crystal-burst renderer. Morph tooltips describe the new ability.

## Verification

The Waverider runtime fixture covers area bounds, independent target resistance,
wall occlusion, hostile eligibility and immunity, heal priority, cooldown reuse,
zero-dt updates, save/reload and unchanged non-Glacial summon behaviour.
Edge and mobile WebKit check all 270 Waverider art crops, 90 mirrored nymph
poses, a real Glacial summon and bolt that slows a secondary target, and three
frames of the actual burst renderer. Production scene, cast and HUD portrait
fixtures were inspected. Engineering 13/13, 152 morphs/456 casts and build pass.

The older generic Cryomancer fixture fails at morph-selection setup on both
this tree and an isolated archive of the starting revision. It did not validate
this change. Physical handheld play and full online combat were not exercised.

## Generation prompt

Built-in imagegen with transparent output. Reference 1 was the supplied Glacial
concept; reference 2 was the existing `summons-core-preview.png` craft sheet.

> Create a production pixel-art GAME SPRITE SHEET for Runalis. Image1 is the exact design reference for the FINAL evolved GLACIAL SEA NYMPH. Image2 is the game's dark-fantasy pixel-art craftsmanship reference. A feminine sentient ice-and-water elemental with a readable expressive face, blue skin, white flowing hair, ice-spined shell crest, cyan eyes, sharp crystalline shoulder and hip armour, wide wing-like ICE FINS behind her shoulders, and multiple long curling translucent-looking blue ice ribbons with serrated white icicle edges. Lower body is one elegant coiling S-shaped glacial current fringed with ice, never human legs or a solid fish tail. Closely follow Image1's crystalline silhouette, white/ice-blue/cyan/sapphire palette and long flowing hair. No gold halo, no angler lure, no violet membranes. Beautiful, majestic, wintry and powerful. Give her solid connected torso, generous readable head and normal arms/hands so she matches Runalis summons. Actual low-resolution pixel art: strong dark blue one-pixel contour, carefully stepped curves, connected shaded clusters, 3-4 principal values per material, sparse pure white glints. NO smooth gradients, photorealism, painterly texture, bloom or blur. True transparent background, no scenery, no floor shadows, no text, labels or cell borders.
> EXACT LAYOUT: SIX equal columns and FIVE separate rows, 30 complete sprites, square sheet. Leave generous transparent gutters between all rows and columns and empty margin on every side of every figure. Do not crop or overlap any fins, hair, ice tails or hands. Each figure faces 3/4 RIGHT, consistent face and body registration throughout each row. SIX COLUMNS are animation poses: 1 floating idle arms resting, 2 gliding A hair/tail sway slightly left, 3 gliding B opposite sway, 4 cast windup right hand close to chest gathering ice, 5 cast release right hand extended right with a SMALL cluster of ice crystals at fingers, 6 recoil lean back slightly arms drawing inward. Natural restrained motion, preserve face/body identity and costume within each row.
> FIVE ROWS are FIVE SEPARATELY DRAWN EVOLUTION DESIGNS that grow toward Image1, not identical figures or scaled copies. Row1 lesser glacial spirit: short white wave hair, small icy ear fins, single small ice crest, simple frost bodice, two short icicle-edged curling ribbons, narrow curled icy current. Row2 developing: longer white hair, paired ice crest tips, small shoulder crystals, 3 longer ice ribbons, emerging shoulder-back fin. Row3 mature: distinct spined ice crest, crystalline shoulder/forearm and hip plates, two medium wing-like ice fins behind the upper body, 4 flowing jagged ice ribbons. Row4 elder: tall branching ice crest, larger translucent-blue wing fins with white icicles, layered shell-like ice armour, longer hair and trailing ribbons, more powerful curved tidal lower body. Row5 FINAL GLACIAL SEA NYMPH matching Image1: tall elaborate ice-spined crest, broad white-edged wing-like ice fins behind the shoulders, strong layered ice pauldrons/hips, long flowing white hair, several sweeping serrated crystal ribbons, hanging icicles and elegant spiralling sapphire/cyan icy tail. Intricate but readable at small game scale. All five still clearly the same creature evolving, same coherent lighting and pixel craft. Sprite extraction target native 128x144 cell; leave room for complete limbs and tails in every pose.
