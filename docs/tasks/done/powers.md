# Powers, first half (branch arch/powers, from duet/game 50de175)

## What works
- Pure rules, no three.js or DOM: `app/src/powers/powers.mjs` (the 78 as data), `powers/rules.mjs` (learned, energy, rest, reach, world; refusals with a reason), `land/land.mjs` (dig, heap, plant, water, grow, lift, set down, undo, give back, save/load). Tests: `app/tests/powers-rules.test.ts`, `land.test.ts`.
- Land one can dig: a practice lawn in the Sanctuary's garden, south of the flower beds (x -40..-26, z 6..14), open with `/sanctuary?place=soil` and walk south. Fine 25 cm ground; feet, trees and stones stand on the changed ground; no face steeper than 39 degrees; nothing grows there that would be left floating. No other world is changed.
- Four of the sixteen powers: Raise and dig, Grow (plant), Lift water, Telekinesis (lift, carry, set down a stone). A column of buttons at the right edge (menu's line icons, gold, type) and keys 1-7; E does what fits; a tap during a move is kept and done after it. A tree grows one size for every day it is watered; the garden is kept on the device.

## Open
- The other 12 powers: data only.
- Not "hold, aim, let go": a tap lifts, a tap sets down; water and lifting take the nearest tree or stone.
- Fewer things than the plan: no crumbs/sound on heaping, no sign line for refused spots (a toast instead), no three-day droop seen in the browser (tested in rules only), no meadow returning after days, one 14x8 m piece instead of 48 pieces.
- Trees are the orchard's own (`smallTree` in nature.ts) drawn small, stones are rounded blocks in the city's stone, dug ground shows bare soil with a ragged grass edge. Seen from straight behind, the carried stone is mostly hidden by the body.
- The move for water (`act-tai-wild-horse`) is not in the offline proxy; it was copied by hand from `assets/source/moves-2026-12-28/acts`. Check that the deploy serves it.
- `docs/design/shared-things.md` named in the task does not exist.

## Shared files touched
`worlds/city/City.tsx` (GardenBar, release on menu), `life.ts` (Garden made, ticked, offers, disposed), `plan.ts` (`terrain()` = old land + `dug.at`), `nature.ts` (no coarse ground and no plants in the lawn; `smallTree` exported with a size, unchanged for the orchard), `scene.ts` (fine ground with its soil material added), `city.css` (bar).

## Checked / not checked
Seen at 1280x720 and 390x844 (headless Chromium, low quality): dig, plant, water, lift, carry, reload keeps the garden, restore and undo. Frame time on the lawn (no vsync, three runs each): medians 1.3 ms before, 1.5-1.6 ms after. Not checked: a real phone, high quality, sitting/riding while holding, Living Earth and the map (untouched).
