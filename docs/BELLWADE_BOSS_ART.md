# Bellwade boss art

The comparison starts at `9c92bb8` on the root game. The earlier Drowned Bloom
was a bespoke Canvas drawing with one stance. Lysa was a separate humanoid
palette with a borrowed conductor weapon. The attacks used a shared outline
and interior marks for the sluice and the collector. The existing broken
conduit marker was already tied to a correctly interrupted vessel.

## Assets and animation

- `bellwade-drowned-bloom.png` contains ten original poses in 112 × 100 cells.
  The native draw starts at `(-56,-83)` relative to the combat origin. All ten
  root cradles sit at the same ground height. Tavin uses two mirrored oblique
  facings. Travel poses advance by actual distance moved. The action clock
  selects the coil, brace and recovery, and the reaching hand faces the actual
  tally prop. Defeat lets his body slump. The mercy beat lowers his hand first
  and holds the upright pose after the roots let go.
- `bellwade-ritual-kit.png` contains three 24 × 24 cells for the cuff, seal tool
  and vessel stone. Collector Lysa uses her town palette and the existing
  four-facing human rig. The wrist fitting follows the rig's existing hand
  landmarks. Only the boss supplies the ritual-kit draw callback.
- `bellwade-impact-debris.png` contains four 16 × 16 hand-placed fragments for
  the sluice. The Python packer keeps the stamps and the color ramps editable.
  Root and foam stamps draw inside the encounter's world-space shapes.
- Boss outlines above the actor layer keep the full locked footprint visible.
  Water, roots, the amber ribbon and the conduit draw under actors. Vessel
  release scatters fragments outward. A player drain collapses light inward
  and only breaks the conduit if that station was preparing a cast. The
  collector darkens after victory while the depleted cradles remain scenery.
  Reduced motion reduces travel within the effects and suppresses the
  encounter shake while preserving the warning outlines.

The transparent masters are in `assets/art/source/bellwade/` using the
project's local source convention. Pillow runs the [export script](../tools/pack-bellwade-boss-art.py).
It crops the hand-registered source cells, resolves them onto the native grid,
maps the material palette, removes isolated islands, and sets binary alpha.
The three runtime PNGs are in `assets/art/sprites/`.

Captures at native game scale are in `tmp/bellwade-boss-before/` and
`tmp/bellwade-boss-after/`. The [browser fixture](../tools/verify-bellwade-boss-art.cjs)
starts the actual local game, moves to the authored rooms and advances the
existing encounter controller at selected phases. The campaign fixtures cover
dialogue decisions, both encounter loops and post-fight progression.

## Original generation prompts

The transparent masters were created with built-in ImageGen. The third job
used the combat master as its character reference. The spill and impact
stamps were drawn directly into the export script.

### Tavin combat master

> Create an original transparent PNG game sprite source sheet for Runalis, an earthy dark-fantasy pixel-art Canvas RPG. Drowned Bloom is Tavin Reed, a drowned human mill apprentice kept upright by slick BLACK roots; hunched asymmetrical profile three-quarter facing screen-right with one plainly human pale, five-fingered reaching hand on screen-right, pale vertical gill slits at throat, swept wet brown hair, torn ochre apprentice satchel strap, olive-gray wet clothes, gray/green corpse flesh, wet reeds and two broad bracing tendrils spread along ground. Human distress, not a generic green plant monster. Upper-left lighting, near-black stepped contours, clusters of 3-4 values, no gradient, no text, no bloom, no cast shadow, no scenery, no water base under feet. Strict game sprite pixel art only with clean chunky clusters appropriate when reduced to an approximately 100 by 84 pixel character. Sheet layout exactly four EQUAL columns by two EQUAL rows, eight isolated full-body poses, each occupying the middle 75 percent of its own cell with clear air around it and same ground line. Row 1 left to right: crouched supported idle with hand half-open, breathing idle with gills opened, dragged step with forward root planted while torso trails, dragged step torso catches up. Row 2 left to right: tightly coils for root attack, slams/braces with roots extended, kneeling straining with human hand reaching up and right toward a household tally outside the sprite, collapsed defeat with loose tendrils. Keep exact character design scale and anatomy across cells, keep each background completely transparent. Use a visibly consistent stepped logical pixel grid. No guides or grid lines.

### Lysa ritual-kit master

> Transparent game sprite accessory pixel-art sheet for Runalis, a grounded dark-fantasy Canvas RPG. This must NOT include a human body, hands or a portrait. Create three isolated clean readable render-ready sprites on a strict three columns by one row sheet for Lysa Venn's concealed mill ritual: left cell a small folded russet and muted brass Order wrist cuff with a broken dawn mark etched in dull brass; middle cell a thin antique iron chisel/key for prying glass vessel seals, forged dark metal and a little ochre at the grip; right cell small glowing fractured amber seal stone with a black rim. Upper-left light, near-black outlines, connected clusters, no gradients, no cast shadows, no text, no border, genuine transparent outside. The cuff and tool should read when reduced to roughly 14 by 14 and 10 by 21 game pixels, stone about 15 by 14. Equal isolated cells, ample gutter. Restrained ochre, iron gray, and russet matching simple low resolution RPG pixel sprites.

### Tavin mercy master

> Create two additional transparent pixel-art sprite poses of Tavin Reed, the drowned mill apprentice in the reference sprite sheet. Use the same face, gray-green apprentice jacket, ochre strap, left shoulder wrapped in black roots, and pale right hand. Two equal cells in one horizontal row. Both are compassionate resolution poses, alive and upright on one knee, still visibly the same drowned human. Left cell: strained kneeling like the reference's reaching pose but his pale arm has lowered forward with a relaxed OPEN hand, roots still tied around shoulder, steady head held up. Right cell: same planted knee and human upright torso, arm lowered near thigh with open hand and face breathing, root tendrils now detached from shoulder and visibly fallen limp to floor at his sides. No magical glow, no gore, no shadow, no background. Strictly same proportional scale, near-black contours and sparse olive gray material clusters, head height and ground line consistent between these 2 poses. Well separated transparent sprites with padding. Front-oblique facing screen right.
