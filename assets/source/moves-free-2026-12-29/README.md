# The free set of movements, 29 December 2026

A second set beside the chosen one (`../moves-2026-12-28`), with the same names, made only from recordings and tools that a sold game may use. It is there to be compared. Nobody plays it unless he asks for it: `/avatar?course` and `/avatar?activities` have a switch. `app/src/movement/real.mjs` holds the one line that decides which set the game plays (`STANDARD`).

What is in it, and what it stands in for:

| Folder | What | Made from | Stands in for |
|---|---|---|---|
| `real/laf-b` | walk | Carnegie Mellon 02_01, led through MotionBricks | LAFAN1 |
| `real/rb` | run | Carnegie Mellon 35_24, led through MotionBricks | LAFAN1 |
| `real/sa` | sprint | Carnegie Mellon 127_07, led through MotionBricks | LAFAN1 |
| `real/jr jg jh jb js jl jm vh` | jumps, landings, the hurdle | Carnegie Mellon 127_21, 49_04, 127_22, 16_07, 16_04, 16_04, 16_07, 127_25 | LAFAN1 |
| `real/vt up` | vault, step up | poses set by hand, MotionBricks between them | LAFAN1 |
| `real/hi gr hc hu hr sh wc` | hang, grab, pull up, hop up, hop aside, shimmy, run up a wall | poses set by hand, MotionBricks between them | Mixamo-type clips |
| `real/rl br bm` | roll, breast stroke, beam | the very files of the chosen set: Carnegie Mellon 127_23, 125_01, 132_01 | the same |
| `acts/` | 40 activities | 29 from Carnegie Mellon, 11 from poses set by hand with MotionBricks between them; list in `app/scripts/movement/free/acts.mjs` | Mixamo |
| `ways/` | happy walk, swagger | Carnegie Mellon 142_04, 91_12 | Mixamo |

The other 36 ways of moving (100STYLE) and the other activities are free in both sets and are not doubled.

Credits to be shown:

- "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217." The recordings are free for all uses and may be part of a sold product; the recordings themselves may not be sold, also not in another file format. The BVH files are Bruce Hahne's conversion, which adds no conditions.
- MotionBricks, NVIDIA: the model is under the NVIDIA Open Model Agreement, which allows commercial use and makes no claim to what the model puts out. The sample motions that come with it were not used.
- No pose of LAFAN1 and no pose of Mixamo went into this set. Of the chosen moves only numbers were read (step, pace, posture) to come close to them.

Fingers are not recorded in any of these: they rest as the body rests.
