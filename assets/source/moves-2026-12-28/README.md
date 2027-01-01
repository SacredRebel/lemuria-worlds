# The full movement package, 28 December 2026

Finished clips for our own skeleton, ready to play. `scripts/movement/build-moves.mjs` copies them into the build.

- `ways/`: 38 ways of moving, each a walk, most with a run and a way of standing. List: `src/movement/ways.mjs`.
- `acts/`: the activities (dance, work, garden, magic, rest, class practice). Lists: `src/avatar-pack/acts.ts` and `acts-martial.ts`; the practice ones are built by `scripts/movement/martial.mjs`.
- `real/`: recorded jumps, vaults, climbs, and the chosen walk (`laf-b`), run (`rb`) and sprint (`sa`). `real.json` holds their paths.
- The bodies of the dragon and the eagle are fetched with the other animals (`build-moves.mjs`).

Where they come from, to be shown in the credits:

- Ways of moving (`st-*`): The 100STYLE Dataset, Ian Mason, CC BY 4.0. Converted to our skeleton, heads raised.
- Many activities: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."
- Walk, run, sprint, recorded jumps and climbs, the other activities and `mx-*` (only the name is old): Carnegie Mellon and MotionBricks, listed in `README-free.md`.
- Animals and beasts: Mesh2Motion, CC0.
