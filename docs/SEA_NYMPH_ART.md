# Sea Nymph sprite replacement

The replacement follows the supplied sea-spirit concept and the existing
`summons-core-preview.png` craft reference. It uses a readable female face,
flowing water hair, a connected bodice and arms, foam-edged tidal tail, ribbons
and a restrained broken halo. Sunken uses darker abyssal blues; Cryomancer uses
icy blue-white and indigo.

## Runtime exports

- `assets/art/sprites/waverider-nymph-base.png`
- `assets/art/sprites/waverider-nymph-sunken.png`
- `assets/art/sprites/waverider-nymph-cryomancer.png`

Each atlas remains 768 × 720 with six 128 × 144 pose cells across and five
mastery rows (1, 5, 10, 20, 50). Poses are idle, glide A, glide B, cast windup,
cast release and recoil. The existing renderer selects and mirrors these cells.
Combat, AI, summon IDs, morphs and mastery rules are unchanged.

The built-in imagegen tool generated the 18-pose master, saved locally at
`assets/art/source/sea-nymph/sea-nymph-master.png`. Authoring sources remain
ignored by Git under the repository's existing policy. The three runtime PNGs
are the portable final assets. `tools/pack-sea-nymph.cjs` mechanically exports
the local master with shared animation registration, nearest-neighbour sampling,
32 source-derived colours per form and binary alpha. Five native size stages
are exported from each form's six poses. It does not draw substitute geometry.

To repeat the export, set `RUNALIS_CANVAS_MODULE` to the installed
`@napi-rs/canvas` module and run `node tools/pack-sea-nymph.cjs` with the local
master present. Review source changes before re-exporting all stages.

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

## Final generation prompt

Built-in imagegen, transparent output. Reference 1 was the user's supplied
`1-Photo-1.jpg`; reference 2 was `summons-core-preview.png`.

> Create a production GAME SPRITE SHEET, actual crisp low resolution pixel art for Runalis, not an illustration or concept board. Reference 1 is the subject design, reference 2 is the game's pixel art craft and outline/shading style. A beautiful feminine water elemental SEA NYMPH, floating gracefully: readable face, long flowing wave-shaped hair, coherent shoulders and arms, sea-blue layered bodice, elegant long torso dissolving into one substantial curling S-shaped tidal tail made of water, pale foam edges, 2-3 flowing water ribbons, a thin incomplete muted brass halo behind her hair. Entire figure visible. No legs, no fish fin, no weapon, no terrain. Face 3/4 right, body 3/4 right in EVERY frame. Strong dark navy one-pixel contours, connected shaded pixel clusters, carefully stepped curves, 4 values per material, limited palettes, same finish/detail as lich and tree spirit reference; retain expressive generous head size and normal arm thickness, never stick limbs. NO smooth gradients, NO antialiasing, NO painterly texture, NO blur, NO bloom, NO outline glow. Pure transparent background, no shadows beneath.
>
> LAYOUT exact regular grid SIX equal columns by THREE equal rows, wide 3:2 landscape sheet. Each cell contains ONE complete character, centered horizontally, floating tail ends on the same baseline, plenty of transparent margin on all four edges. No overlapping cells, no text or borders or labels. Six columns are sequential animation frames: (1) neutral floating idle, arms lowered, (2) flowing glide A hair/tail sway left, (3) flowing glide B hair/tail sway right, (4) cast windup one hand lifted near chest, (5) cast release hand elegantly extended right with small water curl at fingers, (6) recoil head and shoulders tilt back left, arms drawing inward. Maintain consistent face, anatomy, costume and registration across six columns. Motion subtle with clear pose changes. ALL 18 figures same size. Row1 normal Sea Nymph: teal, ocean blue, cyan, restrained white foam and small brass halo, closely translating concept. Row2 Sunken Sea Nymph: distinct abyssal water version, deep navy teal shaded body, long darker tide hair, torn flowing foam ribbons, small subdued turquoise lights, dark bronze broken halo. Row3 Cryomancer Sea Nymph: distinct ice-water version, pale blue and indigo shaded body, frosty segmented wave hair, angular icy ribbons, restrained snow-white glints, pale silver halo. Keep all three recognizable as same nymph. Precise 6x3 sprite grid intended for extraction into native 128x144 cells.
