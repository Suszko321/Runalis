# Lastwatch and stair artwork

Created with built-in ImageGen in text-to-image mode with transparent backgrounds. The original PNGs are stored at the paths below. The game reads the frames directly from those sheets.

## [Fort soldiers, Castellan and Sepulchral Lich](../assets/art/sprites/lastwatch-dead.png)

`assets/art/sprites/lastwatch-dead.png` uses four rows and four poses. See [lastwatchFigures.js](../src/lastwatchFigures.js) for the per-pose feet and pivots.

### Generation prompt

Create one production sprite atlas for Runalis, a dark medieval fantasy pixel RPG. Square transparent PNG, EXACTLY 4 columns by 4 rows, 16 equal cells in a regular invisible grid. Absolutely no text, labels, grid lines, scenery or shadows underneath, genuine alpha transparency. Pixel art like a beautifully hand-pixelled late 1990s CRPG with strong silhouettes, square pixels and 1-pixel dark contours, sharp and crunchy, detailed bone ivory and weathered charcoal iron, deep umber, tiny glowing turquoise eyes, muted crimson cloth, brass edging. Slightly top-down front three-quarter view facing the viewer's right. Full creature centered in every cell, small empty padding all around every sprite including weapons. No overlap. Each row shows the SAME character consistently in FOUR animation key poses from left to right: standing ready, stepping forward in a wide stride, leaning back winding up weapon or arms, aggressive strike with weapon or arms outstretched. Four different character designs from top row to bottom:
Row 1: resurrected skeletal infantryman, battered steel kettle helmet, torn maroon tabard with rusty chainmail and both bare skeletal hands reaching to claw, pale skull.
Row 2: reanimated hooded crypt soldier, draped dark turquoise tattered burial shroud, bone face half hidden, rusty brigandine and clawing hands.
Row 3: Fallen Castellan, powerful armored skeleton commander with a huge red plumed helmet, gilded dark plate, torn red cape, kite shield on his left and broad steel sword in his right hand.
Row 4: Sepulchral Lich, floating skeletal sorcerer, ornate spiky iron crown, flowing ragged black and teal robes with a bronze gorget, grasping a tall skull staff, turquoise magic only in his free hand.
16 isolated centered character sprites total, no cropping.

## [Gatehouse, portcullis, levers and stairs](../assets/environment/highlands/gates-stairs.png)

`assets/environment/highlands/gates-stairs.png` supplies the gate, moving grille, both states of the lever, oak and masonry stairways and lighting details. See [thresholdArt.js](../src/thresholdArt.js) for crops and world geometry.

### Generation prompt

One square transparent game sprite atlas for a medieval dark fantasy 2.5D pixel art RPG. Four rows of game architecture sprites separated by blank transparent space, each row the same height, each object complete and independent. No lettering anywhere. Orthographic front view from slightly above, structured dense hand-placed crisp pixels, no smoothing. Weathered gray granite, oak, blackened wrought iron with brass details, crimson heraldry and golden fire. Assets only, no background, no ground around props.
First row occupying the full width: one wide symmetrical gothic stone fort gatehouse facade, ornate heavy square battlements, two towers flanking a large OPEN archway with transparent opening. Tattered dark blood red banners hanging to each side and burning torches affixed to the towers. Roof crenellations. No doors across the opening.
Second row, 3 equal isolated objects: left an iron spike portcullis grate for the archway with gaps between bars, middle a chunky waist-high mechanical bronze gate release lever on a heavy stone pedestal with a large red knob tilted LEFT, right the same bronze lever tilted RIGHT with a green knob.
Third row, 2 equal objects: on the left a whole staircase going UP away from the viewer with 9 wooden stairs flanked by sloping oak banisters and two brass lanterns, amber glow at the top. On the right a staircase DOWN into a dark cellar hole framed in oak, nine descending wooden steps clearly visible vanishing into darkness, with brass handrails and lamps.
Bottom row, 2 equal objects: left a grand stone staircase going UP towards a tall gothic arch bathed in warm light, on the right a descending stone staircase going DOWN into a black underground hole between two crumbling stone rails, turquoise torches. Use realistic scale, very readable step treads and direction. Keep each object within its cell, separated by plenty of transparent space, no captions, no symbols, no arrows, all crisp outlined pixel sprites.
