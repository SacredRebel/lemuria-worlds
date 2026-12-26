# The multiverse: gates and one passport (L78-04)

Living Earth is the ground everybody comes from. Every other world is entered through something that stands there, and left again in front of it. Nothing here draws: each world keeps its own scene, and only one runs at a time.

| World | Way in from Living Earth | Way home | Page |
|---|---|---|---|
| Sky Sea | eight tide doors, one per call | the same tide door | `/worlds/skysea` |
| Lyra | the gate at (-18, 54) | the same gate | `/worlds/lyra` |
| The Infinite Dream | the gate at (-34, 36) | the same gate | `/worlds/infinite-dream` |
| The Celestial Kingdom | the gate at (-10, 72) | the same gate | `/worlds/celestial-kingdom` |
| The Lost Star Calendar (the Maya brief) | the gate at (-38, 54) | the same gate | `/worlds/star-calendar` |

The game menu's list of worlds opens them too. A world whose models are not in the build has no gate, no place in the menu, and says so on its page (`__REALMS__` in `vite.config.ts`).

## Files
- `app/src/game/multiverse/worlds.ts`: the list of gates and the notes a journey carries (`into`, `backThrough`, `home`, `outOf`).
- `app/src/worlds/living-earth/WorldGates.tsx`: the one gate, in each world's colours. Living Earth itself gained about five lines.
- `app/src/game/multiverse/passport.ts`: whose progress it is, and what of it travels.
- `app/src/worlds/<world>/passport.ts`: which finished things a world names, and how they are put back.

## Adding a world
Write its `passport.ts`, add it to `worlds.ts` and `scenes.ts`, take `useVisit` in its React door, and add its key to `WORLD_KEYS`. `tests/multiverse.test.ts` then checks its gate against buildings, work sites, people and other doors.

## The passport
- A guest keeps the save a world always had, under its old name. Each account has its own copy: `<name>:<account>`. Nobody sees or changes another's.
- Finished things (missions, gates, quests) travel with the account as place records of the existing practice save. The save's format and the server are unchanged.
- Things are only ever added together, never taken away. The place, puzzles half done, clothes and settings stay on the device.
- What a guest did is never taken over unasked. It is offered by the account's own question "add guest play".
- "Start anew" ends every open world of that account first, so an old tab cannot bring back what was erased.
- It is practice: no verified XP, token or money.

## Limits
- A finished Star Calendar mission that arrives from another device sets its dials as solved.
- When progress from another device arrives while a world is open, that world opens anew once.
- Lemuria Live reaches Living Earth, Sky Sea and Lyra. The Dream, the Celestial Kingdom and the Star Calendar meet only between tabs of one browser. For the Celestial Kingdom the server would have to allow more than 10 m/s.

## Checks
```sh
cd app
npm run assets && npm run assets:realms     # models; the second needs python3 with bpy
npm run build
npx vitest run tests/multiverse.test.ts
npm run check:gates                         # each gate: walk, enter, do something, come home, enter again. PHONE=1 for 390 px
npm run assets:realms -- --check            # the files against assets/realms.v1.json
```
In `check:gates` the walking, entering and re-entering are real key presses or touches; what is "done" inside is set by the script. Whole stories are played by each world's own check.
`npm run check:passport` signs two made-up accounts in on two browsers: progress in the Dream, the Celestial Kingdom and Lyra reaches the second device of its owner and nobody else. It needs the build described at the top of `account-save-check.mjs`.
