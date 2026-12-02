# Sea Nymph sprite replacement

The replacement follows the supplied sea-spirit concept and the existing
`summons-core-preview.png` craft reference. It uses a readable female face,
flowing water hair, a connected bodice and arms, foam-edged tidal tail, ribbons
and a restrained broken halo. Glacial has a separate ice-spirit design with
white hair, a crystalline crest, wing-like ice fins and serrated icy ribbons.
Its five separately drawn stages gain larger fins, armour and icicles toward
the supplied final-form concept. See [the Glacial pass](GLACIAL_SEA_NYMPH.md).
Sunken has its own abyssal design, with an angler lure, cyan eyes, shell crest,
ear and shoulder fins, dark tendrils and violet membranes. Its five mastery
stages have separately generated designs that gain fins, shell structures,
longer tendrils and a bead chain toward the final reference form.

## Runtime exports

- `assets/art/sprites/waverider-nymph-base.png`
- `assets/art/sprites/waverider-nymph-sunken.png`
- `assets/art/sprites/waverider-nymph-cryomancer.png`

Each atlas remains 768 × 720 with six 128 × 144 pose cells across and five
mastery rows (1, 5, 10, 20, 50). Poses are idle, glide A, glide B, cast windup,
cast release and recoil. The existing renderer selects and mirrors these cells.
Summon IDs, morph selection, mastery rules and frame selection remain compatible.
Glacial offensive bolts now periodically release the Frostbloom area slow.

The built-in imagegen tool generated the 18-pose master, saved locally at
`assets/art/source/sea-nymph/sea-nymph-master.png`. Authoring sources remain
ignored by Git under the repository's existing policy. The three runtime PNGs
are the portable final assets. `tools/pack-sea-nymph.cjs` mechanically exports
the local master with shared animation registration, nearest-neighbour sampling,
32 source-derived colours per form and binary alpha. The original base uses five
size exports; Sunken and Glacial each use five separately drawn evolution rows.
It does not draw substitute geometry.

To repeat the export, set `RUNALIS_CANVAS_MODULE` to the installed
`@napi-rs/canvas` module and run `node tools/pack-sea-nymph.cjs` with the local
master present. Review source changes before re-exporting all stages.

The updated Sunken source is
`assets/art/source/sea-nymph/sunken-evolution-master.png`, generated with the
built-in imagegen tool from the second supplied concept. It contains six poses
for each of five distinct evolution designs. The exporter detects transparent
row gutters to preserve the entire crest and lure despite uneven source spacing.
Run `node tools/pack-sea-nymph.cjs --sunken` to export this form alone. The full
command uses the new Sunken source too, so it cannot restore the earlier variant.
Base and Cryomancer runtime PNGs were retained during the Sunken revision.
The subsequent Glacial revision uses
`assets/art/source/sea-nymph/glacial-evolution-master.png`; export it alone with
`node tools/pack-sea-nymph.cjs --glacial`. The full export command uses both
updated evolution masters.

## Verification

- Edge and mobile WebKit passed the existing 270-crop Waverider art matrix,
  including all three nymph forms and five mastery stages. It checks decoding,
  frame distinction, stage growth, clipping, binary alpha and actor immutability.
- Added exact mirror registration checks for all 90 nymph frame/stage/form
  combinations in both engines.
- Reviewed production scene renders beside the player in Orrakai, both facings,
  cast release and the actual HUD portrait. These were isolated render fixtures,
  not a full combat playthrough or physical-phone review.
- Waverider summon runtime contracts, all 13 engineering checks and build passed.

## Original Sea Nymph generation prompt

Built-in imagegen, transparent output. Reference 1 was the user's supplied
`1-Photo-1.jpg`; reference 2 was `summons-core-preview.png`.

> Create a production GAME SPRITE SHEET, actual crisp low resolution pixel art for Runalis, not an illustration or concept board. Reference 1 is the subject design, reference 2 is the game's pixel art craft and outline/shading style. A beautiful feminine water elemental SEA NYMPH, floating gracefully: readable face, long flowing wave-shaped hair, coherent shoulders and arms, sea-blue layered bodice, elegant long torso dissolving into one substantial curling S-shaped tidal tail made of water, pale foam edges, 2-3 flowing water ribbons, a thin incomplete muted brass halo behind her hair. Entire figure visible. No legs, no fish fin, no weapon, no terrain. Face 3/4 right, body 3/4 right in EVERY frame. Strong dark navy one-pixel contours, connected shaded pixel clusters, carefully stepped curves, 4 values per material, limited palettes, same finish/detail as lich and tree spirit reference; retain expressive generous head size and normal arm thickness, never stick limbs. NO smooth gradients, NO antialiasing, NO painterly texture, NO blur, NO bloom, NO outline glow. Pure transparent background, no shadows beneath.
>
> LAYOUT exact regular grid SIX equal columns by THREE equal rows, wide 3:2 landscape sheet. Each cell contains ONE complete character, centered horizontally, floating tail ends on the same baseline, plenty of transparent margin on all four edges. No overlapping cells, no text or borders or labels. Six columns are sequential animation frames: (1) neutral floating idle, arms lowered, (2) flowing glide A hair/tail sway left, (3) flowing glide B hair/tail sway right, (4) cast windup one hand lifted near chest, (5) cast release hand elegantly extended right with small water curl at fingers, (6) recoil head and shoulders tilt back left, arms drawing inward. Maintain consistent face, anatomy, costume and registration across six columns. Motion subtle with clear pose changes. ALL 18 figures same size. Row1 normal Sea Nymph: teal, ocean blue, cyan, restrained white foam and small brass halo, closely translating concept. Row2 Sunken Sea Nymph: distinct abyssal water version, deep navy teal shaded body, long darker tide hair, torn flowing foam ribbons, small subdued turquoise lights, dark bronze broken halo. Row3 Cryomancer Sea Nymph: distinct ice-water version, pale blue and indigo shaded body, frosty segmented wave hair, angular icy ribbons, restrained snow-white glints, pale silver halo. Keep all three recognizable as same nymph. Precise 6x3 sprite grid intended for extraction into native 128x144 cells.

## Sunken evolution generation prompt

Built-in imagegen, transparent output. Reference 1 was the supplied abyssal
concept; reference 2 was the existing summon craft sheet.

> Create a production pixel-art GAME SPRITE SHEET for Runalis. Image1 is the exact design reference for the FINAL evolved Sunken Sea Nymph. Image2 is the game's dark-fantasy pixel-art craftsmanship reference. This is an abyssal sea spirit, clearly different from a normal water nymph: deep navy-blue flowing feminine torso, readable cyan eyes, fin-shaped ears, spined organic shell head crest (NOT a human crown), violet translucent-looking fin membranes portrayed in opaque shaded pixel clusters, shoulder and hip shell ridges, flowing dark ocean tendrils, bioluminescent cyan speckles and ONE anglerfish lure arching over the forehead with a cyan bulb. Lower body dissolves into a serpentine curled water-tendril vortex, never human legs or a solid fish tail. Elegant, ominous, powerful, closely referencing Image1. No gold halo. Maintain solid connected anatomy and readable generous head and hands. Production sprite style with crisp single-pixel navy contours, intentionally stepped curves, connected colour clusters, limited colour ramps, no smooth gradients, painterly texture, blur, bloom or soft edges. Use actual transparent background, no backdrop, no floor, no shadows, no text, no grid lines.
> LAYOUT: square sheet, EXACTLY SIX equal columns and FIVE equal rows, 30 full figures. Plenty of empty margin in every cell, never touch cell boundaries. All figures face 3/4 RIGHT. Same vertical ground anchor and head registration within each row. Columns are SIX ANIMATION POSES in this exact order: 1 floating idle arms resting, 2 gliding A with slightly swaying tail/hair, 3 gliding B opposite sway, 4 cast windup right hand gathered near chest, 5 cast release right hand extended outward with cyan water at fingertips, 6 hurt/recoil slight lean back hands drawing inward. Frame-to-frame motion is restrained, recognizable, no changes of identity or outfit within a row.
> FIVE ROWS ARE FIVE SEPARATELY DRAWN EVOLUTION DESIGNS, not copies or mere recolours. Every row still looks like a lesser/greater version of Image1, all stages have a short-to-long anglerfish lure and navy/cyan/violet identity. Row1 juvenile: small ear fins, tiny single head spine, short lure with small bulb, simple shoulderless bodice, 2 short trailing membranes, simple coiled tide. Row2 developing: paired head spines, modest shoulder fin ridges, 3 trailing membranes, slightly longer lure. Row3 mature: pronounced shell brow crest, larger ear fins, shoulder shell pauldrons, finned forearms, hip fins, longer arching lure, 4 trailing membranes. Row4 elder: taller multi-spined crest, broader ribbed shoulder and hip fins, long violet membranes with cyan spots, longer and more elaborate flowing sea tendrils, luminous eyes and lure. Row5 FINAL SOVEREIGN ABYSS NYMPH exactly like Image1: impressive branching fin crest, wide ribbed ear/shoulder fins, arm and hip shell structures, several long layered tattered violet/cyan-edged trailing membranes, long streaming dark hair-tendrils, elegant thin pearl-like cyan bead chain along lower water body, large arched angler lure and cyan bulb. Final form is ornate yet clear at small game size. Each row grows in silhouette complexity and stature, but each figure fits fully inside its cell. Subject identity, face, directional lighting and costume construction remain coherent across all 30 sprites. This is a sprite atlas for native 128x144 cells, not a concept illustration.
