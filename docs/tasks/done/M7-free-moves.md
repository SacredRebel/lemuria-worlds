# M7: a free set of movements to compare

Asked for on 28 December 2026 ("Yes, build it"). Branches `duet/M7-free-moves` (from `duet/M2-sanctuary`) and `duet/G-M7-free-moves` for the map's copy of the kit. Not merged, not published. The chosen moves are still the standard everywhere.

## How to compare

`/avatar?course`: the switch **Chosen moves | Free moves** is at the top right, the key is M. It works in the middle of a step, on a phone with the other thumb. `/avatar?course&set=free` opens with the free ones. `/avatar?activities` has the same switch for the dances and the magic.

## What was made

| | Chosen | Free |
|---|---|---|
| Walk | step 0.69 m, 1.2 m/s | step 0.69 m, 1.2 m/s |
| Run | step 1.26 m, knees up to 55° | step 1.28 m, knees up to 55° |
| Sprint | recorded at 5.25 m/s, lean 26° | recorded at 5.18 m/s, lean 24° |
| Longest slide of a standing foot in one step, 25 scenes | 1.1 cm (stairs) | 1.0 cm (stairs) |
| First movement after a key | 0.02 s | 0.02 s |
| Stop from a walk, from a run | 0.17 m, 0.65 m | 0.18 m, 0.66 m |

Also seven jumps and landings, a hurdle, a vault, a step up, seven climbing moves, 40 activities and two ways of moving. Roll, breast stroke and beam are the same files in both sets, because they were free already. Sources and licences: `assets/source/moves-free-2026-12-29/README.md`.

## NVIDIA's tools

MotionBricks runs on an ordinary processor, costs nothing and may be used in a sold game. It made the climbs, the vault and the spells out of poses set by hand, and led recordings to the right speed. Kimodo, which makes movements out of a written sentence, could not be tried: its files are only on a site that this computer may not open.

## Where the free set is weaker

- The dances are calmer. The chosen ones were performed for a show, the free ones are students in a laboratory; the belly dance is an Indian dance, the front flip goes over the hands.
- The leap sideways between two ledges is quieter, the legs swing less.
- Some dances go round after one to two seconds.
- The arms swing a little further forward in the run.

## Left for Paul

Which set stays. Then one word changes the game (`STANDARD` in `app/src/movement/real.mjs`), and `docs/MOVES-SOURCES.md` says what taking the other files out would involve. A real phone and other people in the same world were not tried.

## Where to pick this up

- Unit tests are green (1346). The films are jobs 26, 27 and 28 of the `movement` workflow (`films.sh`): both sets side by side on a computer and a phone, and the switch pressed while walking. Their video and sheets are in the job logs as `VIDEO` and `PICTURE` lines. Look at them before calling the comparison finished.
- `ci` stops at its first step on this branch and on `duet/M2-sanctuary` alike: the guard against committed pictures and models finds the city's pictures and the two flying animals, which were committed on purpose. Somebody has to decide whether that guard gets an exception.
- To run the game on the free set alone: `STANDARD = 'free'`, `SETS = ['free']`, put the 42 free files (`APART`) and the free `real/` in place of the old ones in the package, and take the bound files out. As long as the old package lies there, `build-moves.mjs` still copies it into the build. Merge it as one new commit, so that the history of `main` never holds the bound files.

## Unfinished: the free set alone (29 December, stopped to save usage)

Done, not tested: the LAFAN1 and Mixamo files, the switch and the second folder are out; the free files stand in the one package; kit, credits and licence pages follow. The last finished and tested state is f3e2e93.
Next: adapt `app/tests/chosen-moves.test.ts` (the vault and climb test of f3e2e93, without `useSet`), run `fingerprint.mjs` with the path of the map, update `docs/MOVES-SOURCES.md` and `free/README.md`, set the film numbers for this branch in `movement.yml` back, change the credits of the map (`twin/menu/credits.mjs`) after taking in the newer `duet/G-M1-movement`, then all tests.
