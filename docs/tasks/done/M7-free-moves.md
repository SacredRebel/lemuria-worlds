# M7: a free set of movements

Asked for on 28 December 2026 ("Yes, build it"). Branches `duet/M7-free-moves` (from `duet/M2-sanctuary`) and `duet/G-M7-free-moves` for the map's copy of the kit. Not merged, not published.

It was built beside the chosen set, with a switch between them (last state with both: f3e2e93). On 29 December Paul asked for everything finished to go live, so this branch now has the free set alone: the LAFAN1 and Mixamo files, the switch and the second folder are out.

## What was made

| | Chosen | Free |
|---|---|---|
| Walk | step 0.69 m, 1.2 m/s | step 0.69 m, 1.2 m/s |
| Run | step 1.26 m, knees up to 55° | step 1.28 m, knees up to 55° |
| Sprint | recorded at 5.25 m/s, lean 26° | recorded at 5.18 m/s, lean 24° |
| Longest slide of a standing foot in one step, 25 scenes | 1.1 cm (stairs) | 1.0 cm (stairs) |
| First movement after a key | 0.02 s | 0.02 s |
| Stop from a walk, from a run | 0.17 m, 0.65 m | 0.18 m, 0.66 m |

Also seven jumps and landings, a hurdle, a vault, a step up, seven climbing moves, 40 activities and two ways of moving. Roll, breast stroke and beam are the same files as before, because they were free already. Sources and licences: `assets/source/moves-2026-12-28/README.md`.

## NVIDIA's tools

MotionBricks runs on an ordinary processor, costs nothing and may be used in a sold game. It made the climbs, the vault and the spells out of poses set by hand, and led recordings to the right speed. Kimodo, which makes movements out of a written sentence, could not be tried: its files are only on a site that this computer may not open.

## Where the free set is weaker

- The dances are calmer. The chosen ones were performed for a show, the free ones are students in a laboratory; the belly dance is an Indian dance, the front flip goes over the hands.
- The leap sideways between two ledges is quieter, the legs swing less.
- Some dances go round after one to two seconds.
- The arms swing a little further forward in the run.

## For the release

- **Merge into `main` as one new commit** (squash), so that its history never holds the files that were taken out: `docs/MOVES-SOURCES.md`.
- Worlds goes first, then the map: the map fetches its moves from Worlds, and its copy of the kit reads numbers from the new `real.json` that the old one does not have.
- `ci` stops at its first step on this branch and on `duet/M2-sanctuary` alike: the guard against committed pictures and models finds the city's own. That is decided with the Sanctuary.

## State on 31 December, set aside (Paul's chosen moves stay the standard; this branch waits in case he picks the free set)

- **Tested (5042b80; map c91586f):** no LAFAN1 or Mixamo file is left and nobody asks for one; the movement, climbing, practice course and sanctuary movement tests; in the map the six test files that touch the kit or the menu; 27 scenes with a man and a woman in our own test pictures.
- **Not tested:** the full rounds in both repositories were still waiting, no film in the game with the free set alone, no real phone, no second player.
- **For the comparison switch (f3e2e93):** its films opened with `?set=free` show the chosen moves in both rows, so that address does not change the set there; compare with the button or M, and check it first. In its free set the hands of a hanging woman end 19 cm under the edge; `scripts/movement/free/hands.mjs` here repairs that (the seven climb files and `real.json`).
- **For the city:** the menu's Meditation asks for `act-meditate`, which does not exist; the move is called `meditate` (`CitySide.tsx`, repaired here).
