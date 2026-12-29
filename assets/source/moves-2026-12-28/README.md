# The full movement package

Finished clips for our own skeleton, ready to play. `app/scripts/movement/build-moves.mjs` copies them into the build. Every file here may be used in a sold game. How the ones from Carnegie Mellon and MotionBricks were made: `app/scripts/movement/free/README.md`.

- `ways/`: ways of moving, each a walk, most with a run and a way of standing. List: `app/src/movement/ways.mjs`.
- `acts/`: activities (dance, work, garden, magic, rest). List: `app/src/avatar-pack/acts.ts`.
- `real/`: walk, run, sprint, jumps, vaults and climbs. `real.json` holds their paths.
- `beasts/`: bodies of the dragon and the eagle. Their moves come with the rest of the animals.

Some names are older than the files that carry them (`laf-b`, `mx-*`): the kit asks for these names, and they say nothing about where a file comes from. This table does:

| Files | What | Made from |
|---|---|---|
| `real/laf-b` | walk | Carnegie Mellon 02_01, led through MotionBricks |
| `real/rb` | run | Carnegie Mellon 35_24, led through MotionBricks |
| `real/sa` | sprint | Carnegie Mellon 127_07, led through MotionBricks |
| `real/jr jg jh jb js jl jm vh` | jumps, landings, the hurdle | Carnegie Mellon 127_21, 49_04, 127_22, 16_07, 16_04, 16_04, 16_07, 127_25 |
| `real/vt up` | vault, step up | poses set by hand, MotionBricks between them |
| `real/hi gr hc hu hr sh wc` | hang, grab, pull up, hop up, hop aside, shimmy, run up a wall | poses set by hand, MotionBricks between them |
| `real/rl br bm` | roll, breast stroke, beam | Carnegie Mellon 127_23, 125_01, 132_01 |
| `acts/`, 40 activities (dances, magic, gestures) | | 29 from Carnegie Mellon, 11 from poses set by hand with MotionBricks between them; list in `app/scripts/movement/free/acts.mjs` |
| `acts/`, the others | | Carnegie Mellon; list in `app/scripts/movement/acts.mjs` |
| `ways/mx-*` | happy walk, swagger | Carnegie Mellon 142_04, 91_12 |
| `ways/st-*` | the other ways of moving | The 100STYLE Dataset |
| `beasts/` | dragon, eagle | Mesh2Motion |

Credits to be shown:

- The 100STYLE Dataset, Ian Mason, CC BY 4.0. Converted to our skeleton, heads raised.
- "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217." Free for all uses, also inside a sold product; the recordings themselves may not be sold, also not in another file format. The BVH files are Bruce Hahne's conversion, which adds no conditions.
- MotionBricks, NVIDIA: the model is under the NVIDIA Open Model Agreement, which allows commercial use and makes no claim to what the model puts out. The sample motions that come with it were not used.
- Mesh2Motion, CC0.

Fingers are not recorded: they rest as the body rests.
