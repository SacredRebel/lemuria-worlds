# Where the movement files come from, and which ones were taken out

Everything the game plays may be used in a sold game. File by file: `assets/source/moves-2026-12-28/README.md`. What has to be credited: the same place, `app/src/movement/LICENCES.md`, and the credits page of the menu (`app/src/menu/credits.mjs`).

## Taken out on 29 December 2026

68 files, because of their conditions:

| Files | From | What its owner allows | What stands in for them |
|---|---|---|---|
| walk, run, sprint, the jumps and landings, the hurdle, the vault, the step up, two moves nobody played (15 in `real/` and three copies in `ways/`, `laf-b rb sa jr jg jh jb js jl jm vt vh up sl su`) | LAFAN1, Ubisoft | CC BY-NC-ND 4.0: no commercial use, and changed versions may not be passed on. Ours were converted to our skeleton, which is a changed version | Carnegie Mellon and MotionBricks |
| hang, grab, pull up, hop up, hop aside, shimmy, run up a wall (`hi gr hc hu hr sh wc`) | Parkour projects on GitHub whose clips are Mixamo's | as Mixamo | poses set by hand and MotionBricks |
| 40 activities and the ways `mx-happy_walk`, `mx-swagger_walk` | Mixamo, Adobe | free in any game, also a sold one; the animation files themselves may not be given away, and a public repository gives them away | Carnegie Mellon, or poses set by hand and MotionBricks |
| `ld`, a ladder nobody played | Carnegie Mellon | free | not needed |

The new files carry the old names, because the kit and the worlds ask for them by name. `app/tests/chosen-moves.test.ts` knows the fingerprints of the files that were taken out and fails if one of them comes back, or if anybody asks for a move that is not there.

This is a reading of the owners' own pages, not legal advice.

## What is left of them

They stay in the history of these branches of `lemuria-worlds`, which is public: `duet/M2-sanctuary` since commit 2207400, `duet/M7-free-moves`, `duet/M5-M6-plan`, `arch/M3-all`. `main` never had them. Two rules keep it so:

1. **Merge into `main` as one new commit** (a squash). An ordinary merge would bring every commit of the branch, and with them the files, into the history of `main`.
2. **Branches that still carry them** get the state of this one before they are merged, or are deleted once their work is in. Whether the old branches are deleted or rewritten is Paul's to decide. GitHub keeps unreachable commits for a while; its support can clear them.
