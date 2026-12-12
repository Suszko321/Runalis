# Steamhall discovery art

Comparison baseline `221b452` on a clean `main`. The supplied concept
establishes the sequence of the discovery. The game keeps its original
downward view, zoom, forest trail, hall footprint and playable inlet.

## Reused and new art

- The meadow keeps the continental grass and water vocabulary and the legal
  opening. Echoryn canopy atlas variants 0 and 1 frame the opening. Mossed stone
  returns and edge flowers break up the curtain and keep the playable approach
  open. The paved yard gives way to a worn path, gravel apron, and low service
  awning leading east.
- The hall uses Orrakai's `timberRoof` shingle sample and `retainingWall`
  facing through their existing renderer. The bench and tidy fuel reuse
  `town-details` entries 0 and 3. The new towers, arched oak leaf, pressure
  window, louver, dormant pipework, winch and mooring pieces use native Canvas
  art. This keeps the real door leaf and foundations registered to the gameplay
  house. The outside roof and front can be replaced by the short inside walls
  independently for each viewer.
- A separate raster atlas adds the steamship and Sylvester. The transparent
  image is `assets/environment/steamhall/discovery.png` at 384 × 320 pixels.
  `tools/draw-steamhall-sprites.cjs` is the original pixel artwork and
  reproducible exporter. Its silhouettes use binary alpha.

| Atlas entry | Source rectangle | Anchor inside entry |
| --- | --- | --- |
| Steamship | 0, 0, 216, 274 | 112, 158 |
| Sylvester idle | 224, 4, 30, 24 | 20, 22 at the forepaws |
| Sylvester blink | 256, 4, 30, 24 | 20, 22 at the forepaws |
| Sylvester dialogue bust | 224, 40, 64, 72 | 32, 72 at the bottom of the chest |

The ship anchor follows the existing Steamhall berth. The Lantern Bank
presentation reflects the same sprite and offsets its hull 131 units west of
the existing marker to meet the pier. Both banks keep their existing deck and
chart geometry. The rendering projection selects one visible hull using the
host's existing voyage marker, with a current-location fallback. The gangway,
mooring, beacon, cabin lighting and intermittent plume are separate passes.
The moored ship has no wake.

The shared house collision, door interaction, and floor renderer still serve
Steamhall. Legacy decorative sign and rope identifiers are handled without
duplicating the new sign and mooring artwork. The board interaction keeps its
existing target and cue. The old polygon ship and reused cat portrait have
been removed from the live draw path.

## Repair and route verification

The valve rests in a new position after venting. The service leaf swings clear
at the actual gate tile, the lens leaves a visibly empty rack, and the restored
hearth, bunks and workshop add warm light and used surfaces. The valve puff and
ship plume use the browser's reduced-motion preference. The first greeting
still triggers inside the hall.

The two berths remain separate fixed traversable surfaces in the game world.
The art selects the visible hull and leaves those surfaces in place. An actual
sailing animation or persisted physical vessel simulation would require work
on the route system.

Paired gameplay evidence is under `tmp/steamhall-polish/before` and
`tmp/steamhall-polish/after`. Compare `meadow-approach.png`,
`fortress-door.png`, `sylvester-greeting.png`, `cold-dock.png`,
`working-dock.png`, `split-roof.png`, and `split-gangway.png`.
Both dock states use the same camera staging. The browser fixture stages
positions and Bellwade clearance for repeatability. Keyboard input crosses
the actual gate, hall threshold, service opening and gangway. The lens is
collected from a checked walkable position. The second local profile uses a
simulated controller. The Steamhall and 26-door model suites, Bellwade models,
engineering gate and production build passed.
