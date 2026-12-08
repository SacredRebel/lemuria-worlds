# Living Earth (V17): gameplay design

Route `/living-earth`. Code in `app/src/game/living-earth/`. Tests in `app/tests/living-earth.test.ts`; browser acceptance in `app/scripts/living-earth-check.mjs`.

## The ten activities and where they live

| # | Activity | Implementation |
|---|---|---|
| 1 | Restore a virtual garden | **Existing**: courtyard garden plots and garden lesson in the World Portal (`garden-challenge.ts`, `world-activities.ts`). The hub only reads its status from the Sanctuary campaign save. |
| 2 | Explore a watershed | New design activity `watershed`: seeded hillside with a valley, a rain simulation (`simulateFlow`), flow arrows in Look mode. |
| 3 | Discover environmental knowledge | New knowledge journal: 12 cards found through patterns in the design activities. Links to the existing House of Wisdom lessons. |
| 4 | Design a small regenerative habitat | New design activity `habitat`. |
| 5 | Restore a village gathering space | New design activity `gathering`: clear rubble, step-free access, shade, water. |
| 6 | Assemble a conceptual sustainable home | New design activity `home`: siting, west shade, south sun, water and nutrient loops, level path. Labelled as a concept, not an engineered design. |
| 7 | Creative learning challenge | New design activity `creative`: six seeded open briefs; any layout that covers the brief's tags works. |
| 8 | Discover hidden landmarks | New: each design land hides one landmark (seeded), found with Look or by building beside it. |
| 9 | Develop a personal food forest | New design activity `food-forest`: seven layers, nitrogen partners, canopy spacing, soil cover, a name of your own. |
| 10 | Prepare a real-world contribution | **Existing** contract `fieldPacket` / `fieldChecks` (`field-missions.ts`), now with a UI. Produces a self-reported preparation note; links to the mission on Playground. |

## Shared mechanics (`design.ts`)
- **Objective states:** each goal returns met, a deficit and a plain-language detail. Goals can be layout goals or actions (look, name).
- **Checkpoints:** a goal is recorded the first time it is met, in order, and saved.
- **Completion:** the player presses Finish once every goal is met, so they can keep shaping first. An optional mastery goal adds depth.
- **Retry:** Undo (60 steps), Reset land (same seed, confirmed), New land (new seed, confirmed), Replay after completion.
- **Hints:** the next move that best advances the earliest open goal, with a one-step lookahead that suggests clearing something when the board is boxed in. Tests use the hint to prove every land can be finished (40 seeds each in Vitest; 500 seeds checked during development).
- **Variation:** every land comes from a seed; replay rebuilds the same land, a new seed gives a new one.
- **Accessibility:** a grid of buttons with roving focus (arrow keys, Enter), a label for each cell (contents, ground, water flow), a live status line for every result, glyph and text as well as colour, cells at least 44 px, no timers or motion needed.

## Save and resume (`progress.ts`)
`localStorage` key `lemuria:living-earth:v1:<account id | guest>`, the same scoping as the Sanctuary campaign. Saved: seed, layout, flags, name, checkpoints, completion, completion count, mastery, cards, landmarks and the preparation checklist. Every field is checked on load; unknown ids are dropped, a "complete" that the rebuilt layout does not satisfy is reopened, and oversized or broken saves start fresh. If storage is refused, play continues and the page says progress will not be kept.

## Practice and verification stay apart
- The save has no XP, score, token, reward or verified field (a test scans for them).
- The hub shows "Verified on Playground" in its own panel, read only through `useVerifiedProgress` (Playground's `get_progress`). Nothing on the page writes to Playground.
- Completion panels link to the real mission on Playground and say its permissions and evidence steps apply.

## Engagement rules
First five minutes: one "Start here" button opens the watershed with Look selected; the first tap meets the first goal and shows the water moving. First 30 minutes: six activities of 5–15 minutes, with cards and landmarks appearing along the way. Reasons to return: new lands, open briefs, mastery goals, the journal and landmarks. No timers, streaks, loss on absence, energy, purchases or random rewards.
