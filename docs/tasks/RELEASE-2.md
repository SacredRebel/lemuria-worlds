# duet-release-2: every move in every world, and one continuous game

Nothing here is published. Publishing waits for Paul's yes, goes out with the free movements only (as release 1), Worlds before the map.

| Layer | lemuria-worlds | the map | What is in it |
|---|---|---|---|
| 1 | `duet/S-release-2` | `duet/S-release-2` | `duet/game`, `duet/S2c-moves` ab9fc90 (map 0a66acc), `duet/S-one-game` b2b5b82 (map 750c9c7) |
| 2, a draft | `duet/S-release-2-mark` | none needed | layer 1 and Mark's newest work, `duet/J-mark` 8ead152. It stays out until Paul says yes |

Layer 1 goes out by itself. `arch/people` 0cbd2671 and `arch/two-worlds-live` (17e2dc8, 64c39d0) are in it. After it, in this order: `arch/animals` 518c6bc, `arch/powers` 7fbdef9, `arch/monastery` 0a8bacd (a draft, not in the menu).

## The one switch for the doors
`GATEKEEPERS` in `app/src/menu/doors.mjs`, the same file in the map (`twin/menu/doors.mjs`). `on: false` now: every world is open from the menu, every arch in the city and every door on the map, so that Paul and Mark can walk in and test. `on: true` at the launch: a door opens when its keeper has opened it. Keepers, wishes and Elowen are there either way, and what a player has opened is kept. After the change run `node scripts/menu-fingerprint.mjs <path to the map>`. The tests cover both positions. The browser checks `ways-in-check.mjs` and `start-game-check.mjs` expect the open position.

## Changed while joining
- Travel: in a world with a long list, "Back to the Sanctuary" stands first. It was below the edge at 1366x768 (Lyra).
- The pattern of a new world offers every dance, class, practice and way, and its Meditation works. It has its row in the table of moves.
- `/worlds/try/<name>` opens that world. It showed the start screen.
- Layer 2: in Mark's temple, his cushions and bowls work beside crouching, the view from behind and the activities; seated, one looks through one's own eyes. The Infinite Dream returns to the Sanctuary, or to the gate one came through.
- Two checks that hung on chance or on a slow computer. No limit was loosened.

## Repaired
- The round house: its ramp can be seen and walked, up to the roof. There: the door to the Celestial Kingdom, and five people who sit, breathe and balance. `app/tests/city-floors.test.ts` walks every floor of the city.
- Elowen waits beside the way when somebody comes home.
- From `done/RELEASE-2-TEST.md` (branch `arch/release-2-test`):
  - 1: taken over from `arch/two-worlds-live` 17e2dc8.
  - 2 and 3: in the Celestial Kingdom A begins the journey, Start and Back open only the one menu, the cross upwards opens the star map, B closes it. Enter begins as well.
  - 4: "Walk me there" ends beside the horse and the eagle, and nobody walks through them.
  - 5: a closed door says who opens it and leads to them (seen only with the keepers at their doors).
  - 6: Elowen waits nearer to the door than whoever talks to its keeper.
  - 8: an opened door stays the goal until somebody has gone through, also after a reload.
  - 12: a villager's words stay whole on the screen.
  - Phone: the menu was invisible in the Celestial Kingdom, the Lost Star Calendar, the Infinite Dream and on pages to read (ebecc1f, **menu files**). In the first and the third it no longer covers their own buttons (`menu.mjs`, `celestial.css`).
  - The people on the roof wear tunics and trousers: a long robe stood open when somebody sat.
  - 13 and 14, **menu files** (`menu.css`, `thumbs.mjs`, the same in the map), a commit of their own: a long word on the golden button takes a second line; no button can lie on Menu.

## For the release after
7, 9, 10, 11 and 15 to 25 of that list. Layer 2: the browser journey stopped once after the picture `garden-restored`, waiting 30 s.

## Not seen on a screen yet
- The map's arch to Skysea on foot, with its door closed.
- `/worlds/try/start`: arrival, stair, pond; the pages Character, Moves and Map, Travel there.
- The cushions of Mark's temple together with the view from behind and with an activity (layer 2).

## The one test, by angle
Each angle can be one helper's work. Each only looks and writes down: what, where, how to see it again, a picture. Nobody repairs while testing.
1. **The checks on GitHub**: one full run of both repositories, layer 1.
2. **The way through the game**: start, Elowen, home, each open door and back; closed doors here and on the map.
3. **Moves**: three ways, one dance, one breath, crouch, jump, in every world; `docs/MOVEMENT.md` says what belongs where.
4. **Phone**, 390x844: thumb, buttons, menu pages, lists that reach below the edge.
5. **Menu, keys and controller**: every page, focus, calm mode.
6. **Speed and size**: picture times and first load against release 1, at most 10 percent slower.
7. **Mark's look**, layer 2 only: his places beside pictures of his own branch.

Then one list, one repair, one retest of what was red.
