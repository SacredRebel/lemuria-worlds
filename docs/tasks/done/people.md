# People: two more doors, and people who listen

Branch `arch/people`, from b2b5b82. Not pushed.

## What works
- **Doors for the Celestial Kingdom and the Lost Star Calendar**, only in a build that holds their models (the same condition as the menu). They stand on the ring's west side (81° and 113°), between the ten, which did not move. Orin, the lamp lighter: three fallen stars to pick up. Tansy, the stone reader: turn three stones, sunrise, noon, evening. Both half-done wishes are kept. Elowen names them after Masterworks and Sacred, before Lyra and the Infinite Dream.
- Old `lemuria-doors-v1` records stay. Whoever played a realm before (its own save) finds the door open; a reset mark alone does not open it.
- Elowen waits 2 m beside the way first, not behind the player's back.
- **Listening:** someone in a talk with you, once their own line is over, nods now and then and raises the brows (first after 1.4 s, then every 4.6 s). The player's body does the same while a person speaks. Not while walking or speaking, not in calm mode.

## Shared files touched
- `menu/doors.mjs`: `LOCKS` (the ten and the two), two keepers, Elowen's order, two old save keys. `menu/worlds.mjs`: one line ("A keeper at every door", was "Ten doors, ten keepers"). `menu/fingerprint.json` rewritten: **the map repository needs the same menu files.**
- `game/open-doors.ts`, `game/new-menu/menu-modules.d.ts`.
- `avatar-pack/moods.ts`, `body-layer.ts`, `KitHuman.tsx`.
- Changed expectations in `tests/one-game.test.ts` and `faces.test.ts`.

## Looked at
Both doors and Orin at rest and mid-nod, PC size, in a build with flat stand-in textures (the city's leaf, stone and ground pictures are not on this PC; the stand-ins are in `split/scripts-people/stub`). Pictures: `split/scripts-people/door-celestial.jpg`, `door-star-calendar.jpg`, `listen-rest.jpg`, `listen-nod.jpg`. The nod in the picture was held by a script; its timing is covered by a test.

## Nobody has looked at
- The fallen stars and the three stones in the picture (tested in code only), and Elowen beside the way.
- The player's own nod, the villagers of Living Earth listening, the brows close up.
- A phone. The old walker of Living Earth (`OldKitPlay`) does not listen.
- A realm opened by typed address counts only once it has written its save.
