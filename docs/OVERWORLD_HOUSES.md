# Overworld houses

The audit started on `02da963` with the Bellwade town and quest changes already
in the working tree. The root game uses a streamed continent for the main
overworld. Orrakai, Saint Orvane, and Zarynth City also have playable local maps.
The old compact regional layouts feed continental geography and save migration.
Their placement data was checked through the live continent.

## Inventory

| Map or site | Houses and rooms covered | Other uses of building art |
| --- | --- | --- |
| Orrakai | Eight existing walk-in interiors. Corin’s Workshop received an operable door. The other seven civic and shop entrances retain open arches. All eight use room-based roofs. | Perimeter arches, walls, market stalls and terrace scenery retain their existing presentation. |
| Bellwade | Dyer’s Cottage, Ferrier’s House, Reed House and Weaver’s House received doors and rooms. The ward and apothecary keep their public openings and local cutaways. | The storehouse, chapel, gatehouse and Old Mill retain their existing purposes. The mill door remains the dungeon interaction. |
| Cinder Terraces and Saltwell | One farmhouse, the mill workers’ cottage and one fishing cottage received doors and rooms. | The second fishery sprite represents a forge. The orchard shed and collapsed cellar farmhouse remain workshop scenery and a dungeon approach. |
| Greyhaven | Both homes receive doors and rooms when the existing restoration flag is set. | The hall, workshop and storehouse retain their authored settlement functions. Before restoration, the houses remain ruins. |
| Blackfen Landing | The ferryman’s house received a door and room. | The ruined sluice shelter retains ruin collision and art. |
| Saint Orvane local map | Eight residential ward buildings received doors and rooms. | The basilica, abbey, market and granary placements retain their civic functions. The continental records wing is an archive façade. |
| Imperial Heartlands | Provincial Milehouse and Amberfields Grange received doors and rooms. | The grain house, warehouse, fields and roadside installations retain their authored functions. |
| Zarynth approach and City | Wayfarer Rooms and the City’s southwest residence received doors and rooms. | The customs house, grain store, shrine, gates and towers retain their existing purposes. |
| Other continental routes and regions | The runtime placement search found no additional intact residential houses. | Open shelters, survey-house ruins, granaries, ritual structures, watchposts, and dungeon entrances keep their existing presentation. |

There are 23 newly operable house doors and two public Bellwade openings in the
focused 25-building check. Seven other Orrakai walk-in buildings keep their
existing open entries. The two Greyhaven houses are counted after restoration.

## Behavior

The shared footprint starts from Orrakai’s two-cell south opening. A closed
leaf blocks movement and sight at the threshold. Its interaction goes through
the existing nearest-target path. Once opened, a leaf stays open during the
current visit so another party member can use it. An occupant can open a fresh
closed door from inside after a reload.

Cutaways read the viewer’s current position against the room cells. The
threshold itself remains an exterior view. The wall footprint, furnishings
and lower original façade draw through the interior view. Positional state
also selects the cutaway after movement, reload and respawn. Co-op shares the
door object. Each viewport derives its own roof visibility.

The continental dressing generator skips house tiles. This keeps generated
trees and other scenery out of occupied rooms. House collision fits the
existing placements and uses the same world movement checks as the rest of
the map.

## Checks

- [Model coverage](../tools/verify-overworld-houses.mjs) covers every converted
  footprint, closed doors, room and threshold boundaries, open entry, exit,
  immediate re-entry, reopening from inside and the Bellwade bridge barrier.
- [Browser coverage](../tools/verify-overworld-houses-browser.cjs) starts the
  root game in Edge. It covers Corin’s, Bellwade and Amberfields, including
  keyboard movement, controller input, emulated touch, save position and
  split-screen viewer combinations. Review captures are under
  `tmp/overworld-houses/`.
- A focused variant of the existing online recovery fixture passed with a host
  outside and a guest inside the same Bellwade house. It sent the opened leaf
  through the production synchronization path over the fixture's simulated
  transport. Both clients rendered from their local actor position. Physical
  controller, handset, and live PeerJS network testing were outside this pass.
