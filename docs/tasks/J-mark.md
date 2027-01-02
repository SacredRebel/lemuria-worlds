# J-mark: Mark's newest work on the shared line

Branch `duet/J-mark`, from `duet/game` with the repairs of station 1 and 2. Joined by merge, his history stays whole. Nothing here
goes to `main` or onto one of Mark's branches: his version of the temple and the estate is a draft (`docs/releases/L85-01_ACCEPTANCE.md`),
and which one stays is Paul's and Mark's choice.

| What | From | State |
|---|---|---|
| Procedural world engine, the campus of the Temple of Resonance, the arrival chapter, two fantasy worlds | `worlds/l85-procedural-pbr-world-engine` 8f461ca | joined |
| Campaign check, slow pictures no longer cut the guided temple walk, stronger two-player checks | `worlds/L87-campaign-validation` 99d929b | joined |
| Physical fidelity | `worlds/L84-01-physical-fidelity` 0f00dd8 | not joined, only compared (below) |
| People who guide and work | `worlds/L86-05-citizen-intelligence-review` f796d81 | read: for station 6 (below) |
| Characters for the films | `media/grok-production` 78954a8 | read: for the films, no game files (below) |

## The rule for every conflict
In his places his look counts, unchanged. How people move is the movement kit of every world. What belongs to rooms and voice is
`worlds/multiplayer`'s.

## What was decided, file by file
- **Living Earth, walking** (`kit/KitPlay.tsx`): our walker. It stands on `ground.height`, so his decks, bridges and stairs carry people
  without the extra boxes of the old physics bridge. His longer reach for work at a bed stays.
- **Sanctuary, guided temple walk**: our walker; his `stepGuidedLocomotion` serves the old walker (`?walker=old`) only.
- **Lyra and Skysea**: his loop of short steps for slow computers, around our walker.
- **Masterworks**: his file, with our stride, the Run and Jump buttons, and no walking while someone sits.
- **The Celestial Kingdom**: on the ground the kit walks (1.6, 3.6 and 7 m/s instead of 4.4 and 8.4). The leap, the wings and the flight are
  its own and stay as he set them. The pilot that plays all twelve gates for the test walks instead of runs on the unfinished bridge, and
  goes back for a star it stepped on by the way. All gates can be finished.
- **The Lost Star Calendar**: walking, running, stopping, turning, swimming and the jump of the kit; his capsule, his stairs, his water.
  `tests/star-calendar-body.test.ts` holds it to the table.
- **Other travellers** (`multiplayer/RemotePlayers.tsx`): as on `worlds/multiplayer`.
- **Menu**: one list of worlds as before; the two fantasy worlds join it from `game/multiverse/worlds.ts`, only in a build that holds them.
- **Faces**: Ilan, Nerin and Cass, the hosts of the arrival, have feelings for their lines.
- **Package**: `three-mesh-bvh`, which three's helpers already brought along, is named in `package.json` because his body uses it by name;
  `ws` is his, for the two-player check only.

## His places, before and after
The same cameras on his branch 8f461ca and here (`scripts/render-check.mjs`), dot by dot:

| Camera | Light, 960x540 | Full, 480x270 |
|---|---|---|
| Temple from the path, temple hall | no difference | no difference |
| Signature estate from the road | no difference | no difference |
| Temple cushion, estate room, plaza | no difference | not taken |
| Architecture, characters, lookout | only the people differ: our stand, our edge light, somebody walking by | not taken |

Four more draws a picture, out of 200 to 700.

## Speed on the light level
Thousandths of a second for one picture on a computer without a graphics card; two runs of the same thing differ by up to a tenth.

| | His branch | Here | Physical fidelity (L84-01) |
|---|---|---|---|
| Temple hall, 480x270 | 238 | 228 | 172 |
| Signature estate from the road | 208 | 213 | 195 |
| Temple from the path | 255 | 261 | 187 (a bush stands before it) |

Living Earth at the arrival, eight ways round, without and with his work (slowest / middle):

| | `duet/game` | with his work |
|---|---|---|
| PC 1366x768 | 555 to 574 / 337 to 374 | 578 to 632 / 397 to 412 |
| Phone 390x844 | 266 / 193 | 237 / 192 |

So a phone feels nothing and a PC pays about a tenth. It is the ground: his footpaths are laid into it in finer steps (24,000 triangles
more). Nothing was lowered. **For Mark:** on light the ground under the paths could keep its coarse steps away from the player.

## Physical fidelity (L84-01) beside this version
It starts from an older base (before his engine of L85), so only the cameras both have were compared.

- **Better here (L85):** plants, paving and walls around the temple and the estate, pale wooden floor and warm rugs in the great room,
  cushions sewn in segments, a door in the hall that shows the land.
- **Better there (L84):** the hall on light. Its floor keeps the laid stone, the benches and panels keep their grain; here the light floor
  is one flat colour. Its bluish inlay in the full look is stronger too.
- **Verdict:** this version stays the better whole. Worth taking over by Mark: stone and wood pictures on light for the hall floor, the
  benches and the panels. Which version stays is Paul's and Mark's choice.

## What was read
- `worlds/L86-05-citizen-intelligence-review`: `living-earth/kit/citizen-intelligence.mjs`. `topicsFor` gives every trade and
  district its two or three subjects, `guideLine` one written lesson from them, `districtPerformance` a fitting move and tool only when
  somebody has arrived and stands still. All lines are written, none generated. Station 6 builds on it: senses decide *whether* a person turns to you, this decides *what* they do and say. It joins there, not here.
- `media/grok-production`: character bibles for the films (Alder, Coral, Rowan, Reed and others). Its own rule is that it does not go to
  `main` without a yes. It holds no game files. Whoever writes lines for Alder reads his page first.

## Open
- The model files of the Celestial Kingdom and the Lost Star Calendar are built with Blender on Mark's computer
  (`npm run assets:realms`). No build here or on GitHub has them, so both worlds stay out of the menu, as he planned it. To show them, the
  finished files are needed, or Paul's yes to installing Blender's Python module here (several hundred megabytes) and to reaching Poly Haven.
- The people of the Star Calendar keep the walk and run that came with their models until those files are here; then they get the kit's moves too.
