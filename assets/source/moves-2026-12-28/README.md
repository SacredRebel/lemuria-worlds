# The full movement package, 28 December 2026

Finished clips for our own skeleton, ready to play. `scripts/movement/build-moves.mjs` copies them into the build.

- `ways/`: 38 ways of moving, each a walk, most with a run and a way of standing. List: `src/avatar-pack/ways-list.ts`.
- `acts/`: the activities (dance, work, garden, magic, rest, class practice). Lists: `src/avatar-pack/acts.ts` and `acts-martial.ts`; the practice ones are built by `scripts/movement/martial.mjs`.
- `real/`: recorded jumps, vaults, climbs, and the chosen walk (`laf-b`), run (`rb`) and sprint (`sa`). `real.json` holds their paths.
- `beasts/`: bodies of the dragon and the eagle. Their moves come with the rest of the animals.

Where they come from, to be shown in the credits:

- Ways of moving (`st-*`): The 100STYLE Dataset, Ian Mason, CC BY 4.0. Converted to our skeleton, heads raised.
- Many activities: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."
- Other activities, `mx-*`: Mixamo.
- Walk, run, sprint and recorded jumps and climbs: LAFAN1, Ubisoft La Forge, CC BY-NC-ND 4.0 (non-commercial).
- Animals and beasts: Mesh2Motion, CC0.
