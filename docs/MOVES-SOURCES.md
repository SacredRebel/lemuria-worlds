# Where the movement files come from, and what taking some of them out would mean

> **On this branch it is done:** `app/scripts/release-moves.mjs` has taken the bound files out and put the free set in their places. The rest of
> this page describes `duet/game`, where both sets lie side by side.

Written on 29 December 2026 for a later decision.

## Which files are bound by conditions

All of them are in `assets/source/moves-2026-12-28/` of `lemuria-worlds`.

| Files | From | What its owner allows |
|---|---|---|
| `real/` and `ways/`: `laf-b`, `rb`, `sa`. `real/`: `jr jg jh jb js jl jm vt vh up` (played), `sl su` (not played) | LAFAN1, Ubisoft | CC BY-NC-ND 4.0: no commercial use, and changed versions may not be passed on. Ours are converted to our skeleton, which is a changed version |
| `real/`: `hi gr hc hu hr sh wc` | Parkour projects on GitHub whose clips are Mixamo's | As Mixamo, as far as the clips show it |
| `acts/`: the 40 named in `APART` in `app/src/movement/real.mjs`. `ways/`: `mx-happy_walk`, `mx-swagger_walk` | Mixamo, Adobe | Free in any game, also a sold one, without a credit. The animation files themselves may not be given away, and a public repository gives them away |

Everything else there is free: `ld br rl bm` and the other activities (Carnegie Mellon), `st-*` (100STYLE, with its credit), `beasts` (CC0).

This is a reading of the owners' own pages, not legal advice.

## Where they are

| Repository | Branch | Files |
|---|---|---|
| lemuria-worlds | `duet/M2-sanctuary` | the whole package, since commit 2207400 |
| lemuria-worlds | `duet/M5-M6-plan` | the same, from the branch above |
| lemuria-worlds | `arch/M3-all` | the same, with 72 more activities (martial arts, yoga, gym) that are neither LAFAN1 nor Mixamo by their own notes |
| lemuria-worlds | `duet/M7-free-moves` | the same, with the free set beside it |
| black-mountain-spatial, playground-app, Tools-skills | none | the map fetches its moves from Worlds |

`main` of both games has none of them, so nothing of this has been published. The repository itself is public, though, so the branches can be read by anybody.

## What taking them out would involve

1. **The free set becomes the standard.** One word in `app/src/movement/real.mjs`: `STANDARD = 'free'`. After the next build the game plays it and no longer needs the other.
2. **The files leave the branches.** Copy the 40 activities and two ways of the free set over the old ones, move its `real/` in place of the old, delete the bound files, take the switch off the practice pages. Half a day with the tests, on the branch that is merged next. The other three branches either get the same commit or are deleted once they are merged.
3. **They stay in the history.** Whoever knows a commit can still fetch the files. There are two clean ways, and both are Paul's to decide:
   - Merge as one new commit (a squash), so that `main` never has them, and delete the branches afterwards. GitHub keeps unreachable commits for a while; its support can clear them.
   - Rewrite the branches without the files (`git filter-repo`) and push over them. That changes every commit since 28 December, so everybody who works on those branches has to fetch them anew. Other branches that were cut from them have to be rewritten too.
   Making the repository private also ends the public copy, but changes how Vercel and the others reach it.

As long as the chosen set stays: the game must not earn money with it, because of LAFAN1. Asking Ubisoft for a licence would be the way to keep these very moves.
