# Waverider summon movement playback

The original Waverider renderer multiplied a shared fivefold walk clock by
1.6. This selected eight alternating stride poses per second. It also selected
those poses from a movement-intent flag, including attempts blocked by terrain.

## Sea Nymph

All three morphs and every mastery stage use the approved idle sequence
`0, 1, 0, 2` at its existing four-beat rate while floating or travelling.
Starting and stopping do not switch loops or reset the animation. Attack,
support-cast and hurt poses retain their existing priority and timing.

## Reef Golem and split fragments

The presentation samples successful travel once per summon simulation update,
before companion separation. Its transient WeakMap stores gait phase and facing,
not persistent gameplay state. Rendering only reads the result, so another view,
camera movement or repeated draw cannot advance the feet.

The sequence `0, 6, 1, 1, 1, 6, 0, 7, 2, 2, 2, 7` holds each contact/stride pose
for a quarter-cycle and adds two separately authored passing steps (6 and 7).
Planted neutral poses still separate the two sides. A parent completes
a cycle over 164 world units of travel, capped at 1.1 cycles per second.
Fragments use 144 units and a 1.35-cycle cap. At ordinary speeds a parent makes
roughly four footfalls over two seconds, with a slightly quicker fragment gait.
The two added transition poses provide more detail within that same stride
duration. They do not increase the footfall rate.

Small corrections do not count as strides. A 0.1-second settle window prevents
movement-intent flicker; a collision stall returns to planted feet. Recall
teleports reset the gait. Vertical travel retains its last side, brief horizontal
corrections are filtered and newly started attacks face their target immediately.
Network projections with no local presentation state convert the existing walk
clock back to seconds and use the slower planted sequence.

The original six sprite columns, native pivot, scaling, idle appearances,
collision, navigation, travel speeds, AI, damage, cooldowns, mastery and saved
IDs are retained. See [walking frame exports](REEF_GOLEM_WALK_FRAMES.md).

## Verification

- `node tools/verify-waverider-motion.mjs` checks all three morphs and five
  mastery stages, parent/fragment cadence at 20/30/60/120 simulation FPS,
  contact poses, blocked movement, corrections, recall, catch-up bounds,
  zero-dt updates, repeated rendering, facing and network clock fallback.
  It also uses real summon creation and the production follow loop for all
  six parent/morph combinations.
- `tools/verify-waverider-summon-art.cjs` passes in Edge and emulated mobile
  WebKit. It checks 330 source crops and mirrored poses, 45 two-second runtime
  movement timelines, unchanged nymph floating frames, stop settling and
  attack/hurt priority. It continues to cover the Glacial area slow and effects.
  With `RUNALIS_WAVERIDER_REVIEW` set, it emits a `.motion.png` contact sheet
  containing quarter-second production-render samples.
- The Waverider summon runtime, summon positioning and recovery suites pass.
  Engineering 13/13 and the build pass. The contact sheet was inspected;
  physical-phone play and a live remote multiplayer session were not exercised.
