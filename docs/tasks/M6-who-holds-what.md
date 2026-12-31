# Two repositories, one game: who holds what

Proposal for the top of both READMEs. It replaces the short table there once M5 and M6 stand. Written from the state of 28 December; lines marked *new* do not exist yet.

**The rule:** everything is written in one place. What the other one needs is copied there by a script and never edited there. A test in both turns red when a copy is old.

| What | Written in | The other one gets it by | Red when they differ |
|---|---|---|---|
| The one list of worlds, menu, keys, shared settings | worlds `app/src/menu` | `scripts/menu-fingerprint.mjs` | `new-menu.test.ts` here, `menu.test.mjs` on the map |
| Movement: walking, jumping, climbing, body, camera | worlds `app/src/movement` | `scripts/movement/fingerprint.mjs` | `movement.test.ts` here, `movement-kit.test.mjs` on the map |
| Recorded moves, characters, clothes | worlds, built into `/assets` | loaded from the shared address | the map's walk check |
| *New:* the plug `join()` and the world records | worlds, movement and menu | with the two above | with the two above, and `check:movement` |
| *New:* the powers, their rules and light | worlds `app/src/powers` | a script like the two above | the same test, one more folder |
| *New:* land that changes | worlds `app/src/land` | the same | the same |
| *New:* satchel, its things, trading | worlds `app/src/satchel` | the same | the same |
| *New:* the stories and people of Black Mountain | worlds, `worlds/living-earth/tale` | packed into `twin/tale/tale.mjs` | the same |
| Animals (M4) | worlds | as M4 decides | as M4 decides |
| Entrance, Sanctuary, keepers, portals, all other worlds | worlds | not needed there | |
| Signing in, saving to the account, the community | worlds `app/src/plugs`, `shared` | signed in only there | |
| The land: heights, parcels, water, roads, plans | map, `*.geojson`, `terrain`, `twin/data` | worlds builds Living Earth from one named version of it (`build-living-earth.mjs`) | the build stops when a file is not the named one |
| Buildings and where they stand on the land | map | links and places by id | `m5-links.test.mjs` |
| Mark's worlds, models and buildings | Mark, on his own branches | taken over by name, never edited; ours lies beside | the list of versions in `scripts/assets/*.json` |

## Where do I change it?
- **How somebody walks, a button, a colour of the menu, a power:** in `lemuria-worlds`, then run the script with the path to the map.
- **A hill, a road, a house on Black Mountain:** in `black-mountain-spatial`.
- **Something in one of Mark's worlds:** not in his files. In our layer beside it, or tell him.

## Setting out together
Both are published separately, and the map loads moves and characters from the worlds. So: **worlds first, then the map.** The other way round, the map asks for something that is not there yet.
One address holds both: `/black-mountain/twin/` on the address of the worlds. Everything a player chose lies on their device under that one address, so it is the same in both. On the map's own old address the map still works, only with its own memory.

## What one player notices
Nothing. Same menu, same person, same walk, same satchel, same powers. **The test for that** presses every button and every key in both, and compares what they do. The list of keys comes from the one file `app/src/menu/keys.mjs`, so a new key without a test turns it red.
