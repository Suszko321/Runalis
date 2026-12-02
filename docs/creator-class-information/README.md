# Character Creator

The left panel describes the selected class. The center stages the character,
starting equipment and class animation. The right panel contains appearance
selectors, the new-player class unlock and the final actions. Landscape uses
three columns. Narrow portrait screens stack preview, customization and details.

The previews use a shared charcoal-and-brass shrine with class-specific lighting,
particles and animations. The source for the revised stage is
[`assets/ui/creator-shrine.webp`](../../assets/ui/creator-shrine.webp), edited
from the game's original shrine with the built-in ImageGen tool.

<details>
<summary>Podium art prompt</summary>

Edit target: the attached Runalis creator shrine image. Retain the dark fantasy art direction, charcoal stone texture, antique brass trim, warm candlelight and quiet black backdrop. Produce a portrait game backdrop (roughly 4:5, centered composition), with ONE tall Gothic arch bearing on exactly two masonry piers, each with a visible footing. Use simple carved stone and a small single brass keystone. Remove the mirrored skeleton figures, small nested archways, floating trim, intersecting vines and duplicate shelves. At the bottom make ONE broad low elliptical stone dais, one continuous dark stone face with thin worn brass rim, one low matching step touching the floor. Make the top a single flat plane in coherent perspective. Its standing surface should be around 83% of image height with ample clear dark space above, wide enough for a game character and side companion; stage should read clearly in a narrow panel. Put a small candle cluster on the floor outside each side of the dais, no other structures. No characters, text, interface, or painted magic; the game overlays its own characters, class colors and animation. Restrained realism consistent with the original. Full bleed, no padding.

</details>

The dedicated browser checks are `tools/verify-mobile-creator.cjs`,
`tools/verify-class-previews.cjs`, `tools/verify-controller-sheets.cjs`,
and `tools/verify-creator-class-information.cjs`.
