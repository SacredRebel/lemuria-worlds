# People: one more door, and people who listen

Branch `arch/people`, from b2b5b82, joined with `duet/S-release-2` at 392aab89. Nine files touched the same lines; both sides were kept, with the names of doors read through `placeOf` everywhere.

## What works
- **A door for the Lost Star Calendar**, only in a build that holds its models (the same condition as the menu). It stands on the ring's west side (113°), between the ten, which did not move. Tansy, the stone reader: turn three stones, sunrise, noon, evening. A half-done wish is kept. Elowen names it after Masterworks and Sacred, before Lyra and the Infinite Dream.
- **The Celestial Kingdom has no door on the ring.** Its door stands on the roof of the round house (`duet/S-release-2`), without keeper or lock. Orin, his wish and his door at 81° were taken out here; they are in commit 158af080 if they are wanted on the roof one day.
- Old `lemuria-doors-v1` records stay. Whoever played a realm before (its own save) finds the door open; a reset mark alone does not open it.
- Elowen waits 2 m beside the way first, not behind the player's back.
- **Listening:** someone in a talk with you, once their own line is over, nods now and then and raises the brows (first after 1.4 s, then every 4.6 s). The player's body does the same while a person speaks. Not while walking or speaking, not in calm mode.

## Shared files touched
- `menu/doors.mjs`: `LOCKS` (the ten and the one), one keeper, Elowen's order, one old save key. `menu/worlds.mjs`: one line ("A keeper at every door", was "Ten doors, ten keepers"). `menu/fingerprint.json` rewritten: **the map repository needs the same menu files.**
- `game/open-doors.ts`, `game/new-menu/menu-modules.d.ts`.
- `avatar-pack/moods.ts`, `body-layer.ts`, `KitHuman.tsx`.
- Changed expectations in `tests/one-game.test.ts` and `faces.test.ts`.

## Looked at
Both doors, as they stood before Orin's was taken out, and Orin at rest and mid-nod, PC size, in a build with flat stand-in textures (the city's leaf, stone and ground pictures are not on this PC; the stand-ins are in `split/scripts-people/stub`). Pictures: `split/scripts-people/door-celestial.jpg`, `door-star-calendar.jpg`, `listen-rest.jpg`, `listen-nod.jpg`. The nod in the picture was held by a script; its timing is covered by a test.

After the join, in the real city: the Celestial door on the roof, open meadow where its ring door was, the Star Calendar door with Tansy. Seen on the roof and not changed: the robes of the people who sit there stand open at the front like tubes.

## Nobody has looked at
- The three stones in the picture (tested in code only), and Elowen beside the way.
- The player's own nod, the villagers of Living Earth listening, the brows close up.
- A phone. The old walker of Living Earth (`OldKitPlay`) does not listen.
- A realm opened by typed address counts only once it has written its save.
