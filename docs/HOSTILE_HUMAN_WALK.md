# Hostile human walking correction

Hostile human actors use the existing player/NPC humanoid renderer, fitted
equipment and authored four-pose locomotion cycle. Their adapter previously
passed wall-clock seconds as `walkTime`; the player and friendly NPC simulation
advance that clock at nine ticks per second. This made enemy walk poses hold
for about nine times as long, often reading as sliding.

## Changes

The adapter observes successful displacement and advances a transient walk clock
at the player/NPC rate. Multiple render views cannot advance it repeatedly.
Standing or blocked actors settle to idle, and recall-sized jumps reset the gait.
The existing attack, casting, hit and death priorities remain in use. No gameplay
movement, speed, navigation, damage, cooldown, item ID or save fields were changed.

Act II human troops with Seraph sprite tags now fall through to the fitted human
renderer rather than being intercepted by the coarse procedural creature path.
Their existing human equipment profiles remain authoritative. Nonhuman bodies,
skeletons, spectral figures and creature bosses keep their own render paths.

Kaedros is a human guardian with bespoke boss art. His body/equipment art is
retained; the human animation sampler now supplies front/back leg stride and
foot lift, bob and movement-facing. His previous custom leg code used a walk
clock that was not advanced by enemy simulation. His attack arm poses and
combat tells remain in use.

## Verification

Run `node tools/verify-hostile-human-walk.cjs` with `RUNALIS_NODE_MODULES`
pointing at the installed Playwright modules. Edge and emulated mobile WebKit
both pass:

- Human/humanoid/bandit/roadlessBandit/archer/cultist/demonCultist/shieldKnight
  adapter clocks at 20, 30, 60 and 120 observations per second, reaching all four
  shared gait poses within a second.
- Stop settling, teleport handling and repeated-view clock invariance.
- Both bodies, seven faction outfits and four cardinal directions: 224 cases
  and 2,016 exact foot-region comparisons against the direct human renderer.
  Feet must change during travel and combat stats remain intact.
- Act II human troop delegation and active Kaedros strides while keeping his
  guardian artwork. Nonhuman classification and casting priority remain intact.
- Actual enemy creation and production AI pursuit for five human archetypes,
  each travelling and reaching all four shared walk poses.

Set `RUNALIS_HUMAN_WALK_REVIEW` to a PNG path to export the faction walk gallery.
The production-render gallery was inspected. These are isolated render/pursuit
fixtures, not a full campaign playthrough or a physical-phone test.

The enemy combat suite passes 16 contracts; enemy pursuit, Act II campaign and
Act II browser suites also pass. Engineering 13/13 and build pass.
The older enemy-overhaul fixture fails its collectible loot-delivery assertion
before reaching movement checks. That same failure was reproduced against an
isolated archive of the unchanged starting commit. It does not certify this pass.
