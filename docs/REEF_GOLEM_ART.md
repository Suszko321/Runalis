# Reef Golem pixel-art production pass

The three supplied concepts define the final parent forms. Five separately drawn
parent evolution designs build toward each final form. Each morph also has its
own compact split-fragment design with the same materials and silhouette cues.

- Base uses ivory and shell-pink plates, hollow barnacle tubes, dark wet reef
  stone, olive kelp, a starfish and a restrained cyan chest rune.
- Sunken uses layered abyssal shells, violet shoulder fins, pink-purple coral,
  a toothed mouth, cyan eyes and lure, and jellyfish-like marks on the gauntlets.
- Glacial uses sapphire reef stone beneath white-edged ice plates, frozen coral,
  folded crystalline fins, a starfish and hanging icicles.

## Final runtime files

- `assets/art/sprites/waverider-reef-base.png`
- `assets/art/sprites/waverider-reef-sunken.png`
- `assets/art/sprites/waverider-reef-cryomancer.png`
- `assets/art/sprites/waverider-fragment-base.png`
- `assets/art/sprites/waverider-fragment-sunken.png`
- `assets/art/sprites/waverider-fragment-cryomancer.png`

Each atlas is now 1024 × 720. The first six 128 × 144 cells across retain idle,
stride A, stride B, windup, punch and recoil; columns 6 and 7 add two new passing
steps. Five rows retain the mastery milestones 1, 5, 10, 20 and 50. All 180
original frames were retained pixel-for-pixel and 60 new frames appended.
See [the walking extension](REEF_GOLEM_WALK_FRAMES.md). Parent stages
use different designs; the dedicated fragment's six poses are exported at five
sizes. The existing renderer, stats, collision, splitting and combat logic remain
in use. The nymph atlases retain their previous bytes.

## Authoring and repeatable export

Built-in imagegen generated three 36-pose masters. Each master contains five
parent evolution rows and one dedicated fragment row, all with six poses.
The local source files are:

- `assets/art/source/reef-golem/base-master.png`
- `assets/art/source/reef-golem/sunken-master.png`
- `assets/art/source/reef-golem/cryomancer-master.png`

The existing Git ignore policy keeps authoring masters local. The six runtime
PNGs are the portable final assets. With those local masters present, set
`RUNALIS_CANVAS_MODULE` to the installed `@napi-rs/canvas` module, then run
`node tools/pack-reef-golem.cjs`.

The full command first exports the original six columns, then invokes
`tools/pack-reef-golem-walk.cjs` to append the additional generated poses.
That extension requires the three `*-walking-master.png` sources described in
the walking notes. Repeating the complete command reproduced all six final
atlases byte-for-byte.

The mechanical exporter detects transparent row gutters, samples with nearest
neighbour, reduces to 32 source-derived colours per morph and thresholds alpha
to 0 or 255. It uses a shared registration for all six poses in a row. A common
fit factor keeps the complete fist/fin silhouette inside the atlas without
distorting proportions or reversing growth. Fragments have a separate native
size schedule. Pixel contours and anatomy originate in the generated art;
the exporter does not draw substitute shapes.

Palette reduction and row detection live in `tools/summon-atlas-input.cjs`,
also consumed by the nymph exporter. All three nymph PNGs were re-exported
and compared by SHA-256, with identical bytes.

## Verification and limits

Edge and emulated mobile WebKit passed the production renderer's complete
270-frame Waverider matrix and exact horizontal mirror comparisons for all
270 poses. Checks include binary alpha, clipping, nonempty cells, six distinct
poses per stage, mastery growth, distinct morph/stage appearances and no actor
mutation. Icons, tooltips and the existing Glacial nymph frost check also pass.

The Waverider runtime suite passes parent/fragment inheritance, the bounded
two-fragment split, slots, dismissal and group cooldowns, owner defeat cleanup
and its other current summon contracts. Engineering 13/13 and build pass.
Isolated production scene renders were reviewed beside the player, including
all three parent forms and matching fragments, left/right facing, punch release
and the actual HUD portrait. These are render fixtures, not a full combat
playthrough or a physical handheld performance measurement.

## Built-in imagegen prompt set

Each generation used its matching supplied concept as Image 1 and
`assets/art/sprites/summons-core-preview.png` as Image 2, with transparent
output enabled.

## base generation prompt

> Create a production GAME SPRITE SHEET in crisp low-resolution dark fantasy PIXEL ART for Runalis. Image1 is the exact design reference for this golem's FINAL evolutionary form. Image2 shows the game's pixel craftsmanship, cluster shading and outlines. BASE REEF GOLEM, closely matching Image1: massive hunched humanoid made of dark wet blue reef stone, heavily layered cream/ivory and muted shell-pink seashell plates, hollow barnacle tubes growing from huge shoulders and boots, thick olive kelp hanging from shoulder and waist, one muted coral-pink starfish on a knee, readable cyan eyes and a restrained glowing cyan chest rune. Very heavy shell gauntlets, thick connected arms and legs, huge feet, deep dark joints. Mouth a dark rough shell opening. No fins or wings, no ice or purple. Distinctly marine shell/stone, never a robot or square toy blocks.
>
> EXACT GRID: SIX equally spaced columns and SIX separate rows, 36 complete figures on a square sheet. Large transparent gutters between all rows and columns, all limbs and decorations stay inside each cell with empty margin. Face 3/4 RIGHT in every pose. SIX COLUMNS are: (1) planted idle fists resting low, (2) heavy walking stride A left leg forward, (3) heavy walking stride B opposite leg forward, (4) attack windup near fist drawn back up, (5) attack release one huge fist thrust forward but keep it close enough to fit the cell, (6) recoil slight backward lean, elbows drawing inward. All six poses within each row share consistent body proportions and ground baseline; no jumps or changes of identity. Bodies have strong chest/shoulder mass, thick arms, solid connected hips and knees, weight-bearing feet; no stick limbs, no disconnected pieces. Make punch and both strides visibly different. Limit widths so sprite can fit native 128x144 cells; folded back decorations, no vast wingspans.
>
> ROWS 1 TO 5 are FIVE SEPARATELY DRAWN EVOLUTION STAGES of the same form, not recolours or duplicate scaled figures. Row1 lesser compact golem with modest plating, sparse growths and a small readable head. Row2 larger developing golem with thicker gauntlets, additional shell growths and knee plates. Row3 mature golem with robust layered torso, distinctive shoulder structures and stronger native form features. Row4 elder with broad intricate shoulders, heavy boots, denser coral/barnacles and larger form-specific features. Row5 final sovereign golem faithful to Image1 with strongest crest/shoulder structures, heavy organic layered armour, all the reference's distinctive silhouette and signature details; impressive but readable at small game scale. Row6 is a DEDICATED SMALL SPLIT FRAGMENT design with its own same six poses: compact squat lesser golem, oversized shell fists and head, short thick legs, a few broken shell growths; match this form's identity/materials/colours, simplify its shoulder decoration, keep arms/legs fully connected and functional. The fragment is a smaller creature, not a cut-out body part.
>
> Crisp dark navy one-native-pixel contours, stepped silhouettes, connected material clusters, limited palette, three or four main values per material, controlled cyan highlights. Match the supplied game's summons craftsmanship. No gradients, antialiasing, soft glow, blur, photorealism, painterly texture or noisy dithering. True transparent background with no floor, no scenery, no cast shadow, no labels, no text or cell borders. Entire characters visible in every cell.

## sunken generation prompt

> Create a production GAME SPRITE SHEET in crisp low-resolution dark fantasy PIXEL ART for Runalis. Image1 is the exact design reference for this golem's FINAL evolutionary form. Image2 shows the game's pixel craftsmanship, cluster shading and outlines. SUNKEN REEF GOLEM, closely matching Image1: powerful abyssal humanoid with dark navy layered shell/scales, enormous jagged shell gauntlets, open anglerfish-like mouth with pointed teeth and cyan light deep inside, bright cyan eyes, long arched angler lure ending in ONE cyan bulb, violet fin membranes rising behind the shoulders, purple branching coral and shell tubes on shoulders and knees, long ragged violet seaweed/tendrils, sparse cyan bioluminescent marks and small jellyfish-like motifs on gauntlets. Broad jagged deep-sea silhouette, wings/fins compactly folded back so full body fits. No ivory base armour, no ice, no gold crown, no smooth glow.
>
> EXACT GRID: SIX equally spaced columns and SIX separate rows, 36 complete figures on a square sheet. Large transparent gutters between all rows and columns, all limbs and decorations stay inside each cell with empty margin. Face 3/4 RIGHT in every pose. SIX COLUMNS are: (1) planted idle fists resting low, (2) heavy walking stride A left leg forward, (3) heavy walking stride B opposite leg forward, (4) attack windup near fist drawn back up, (5) attack release one huge fist thrust forward but keep it close enough to fit the cell, (6) recoil slight backward lean, elbows drawing inward. All six poses within each row share consistent body proportions and ground baseline; no jumps or changes of identity. Bodies have strong chest/shoulder mass, thick arms, solid connected hips and knees, weight-bearing feet; no stick limbs, no disconnected pieces. Make punch and both strides visibly different. Limit widths so sprite can fit native 128x144 cells; folded back decorations, no vast wingspans.
>
> ROWS 1 TO 5 are FIVE SEPARATELY DRAWN EVOLUTION STAGES of the same form, not recolours or duplicate scaled figures. Row1 lesser compact golem with modest plating, sparse growths and a small readable head. Row2 larger developing golem with thicker gauntlets, additional shell growths and knee plates. Row3 mature golem with robust layered torso, distinctive shoulder structures and stronger native form features. Row4 elder with broad intricate shoulders, heavy boots, denser coral/barnacles and larger form-specific features. Row5 final sovereign golem faithful to Image1 with strongest crest/shoulder structures, heavy organic layered armour, all the reference's distinctive silhouette and signature details; impressive but readable at small game scale. Row6 is a DEDICATED SMALL SPLIT FRAGMENT design with its own same six poses: compact squat lesser golem, oversized shell fists and head, short thick legs, a few broken shell growths; match this form's identity/materials/colours, simplify its shoulder decoration, keep arms/legs fully connected and functional. The fragment is a smaller creature, not a cut-out body part.
>
> Crisp dark navy one-native-pixel contours, stepped silhouettes, connected material clusters, limited palette, three or four main values per material, controlled cyan highlights. Match the supplied game's summons craftsmanship. No gradients, antialiasing, soft glow, blur, photorealism, painterly texture or noisy dithering. True transparent background with no floor, no scenery, no cast shadow, no labels, no text or cell borders. Entire characters visible in every cell.

## cryomancer generation prompt

> Create a production GAME SPRITE SHEET in crisp low-resolution dark fantasy PIXEL ART for Runalis. Image1 is the exact design reference for this golem's FINAL evolutionary form. Image2 shows the game's pixel craftsmanship, cluster shading and outlines. GLACIAL REEF GOLEM, closely matching Image1: huge hulking humanoid with dark sapphire layered stone/shell body, sharp crystalline ice plates on shoulders, gauntlets, hips and huge boots, white frost edges and long hanging icicles, glowing cyan eyes, open toothy ice-shell mouth with cyan light deep inside, white branching frozen coral and hollow frost-covered barnacle tubes on shoulders, 2 jagged blue ice fin structures folded back behind upper shoulders, small pale starfish on one knee, subtle cyan chest rune. Heavy connected limbs, rounded organic shell construction beneath jagged ice, no robot blocks, no purple membranes, no angler lure, no gold crown.
>
> EXACT GRID: SIX equally spaced columns and SIX separate rows, 36 complete figures on a square sheet. Large transparent gutters between all rows and columns, all limbs and decorations stay inside each cell with empty margin. Face 3/4 RIGHT in every pose. SIX COLUMNS are: (1) planted idle fists resting low, (2) heavy walking stride A left leg forward, (3) heavy walking stride B opposite leg forward, (4) attack windup near fist drawn back up, (5) attack release one huge fist thrust forward but keep it close enough to fit the cell, (6) recoil slight backward lean, elbows drawing inward. All six poses within each row share consistent body proportions and ground baseline; no jumps or changes of identity. Bodies have strong chest/shoulder mass, thick arms, solid connected hips and knees, weight-bearing feet; no stick limbs, no disconnected pieces. Make punch and both strides visibly different. Limit widths so sprite can fit native 128x144 cells; folded back decorations, no vast wingspans.
>
> ROWS 1 TO 5 are FIVE SEPARATELY DRAWN EVOLUTION STAGES of the same form, not recolours or duplicate scaled figures. Row1 lesser compact golem with modest plating, sparse growths and a small readable head. Row2 larger developing golem with thicker gauntlets, additional shell growths and knee plates. Row3 mature golem with robust layered torso, distinctive shoulder structures and stronger native form features. Row4 elder with broad intricate shoulders, heavy boots, denser coral/barnacles and larger form-specific features. Row5 final sovereign golem faithful to Image1 with strongest crest/shoulder structures, heavy organic layered armour, all the reference's distinctive silhouette and signature details; impressive but readable at small game scale. Row6 is a DEDICATED SMALL SPLIT FRAGMENT design with its own same six poses: compact squat lesser golem, oversized shell fists and head, short thick legs, a few broken shell growths; match this form's identity/materials/colours, simplify its shoulder decoration, keep arms/legs fully connected and functional. The fragment is a smaller creature, not a cut-out body part.
>
> Crisp dark navy one-native-pixel contours, stepped silhouettes, connected material clusters, limited palette, three or four main values per material, controlled cyan highlights. Match the supplied game's summons craftsmanship. No gradients, antialiasing, soft glow, blur, photorealism, painterly texture or noisy dithering. True transparent background with no floor, no scenery, no cast shadow, no labels, no text or cell borders. Entire characters visible in every cell.

