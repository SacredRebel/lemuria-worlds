# One way of moving

Every character in every world walks, runs, jumps, climbs and swims with the kit in `app/src/movement/`. The Black Mountain map uses the very same files in `twin/movement/`. The kit is plain JavaScript without React, without a physics engine and without a build step. It never imports three.js; it is handed the bones and turns them.

Change the kit here, never in the map. Then run

    cd app && node scripts/movement/fingerprint.mjs ../../black-mountain-spatial

It writes the fingerprint and copies the kit to the map. A test in each repository fails when the files differ.

Try everything at `/avatar?course` (the practice course and the climbing park) and look at every move at `/avatar?moves`.

## How a world joins

A world says where its ground is and what stands in the way. That is all.

```js
import {createMover, createClimber, createPerson, stepPerson, stand, markClimb} from '../../movement/index.mjs';

const world = {
  ground: (x, z, fromY) => heightHere(x, z, fromY),        // metres; -Infinity where there is no floor
  move: (from, by) => myWalls(from, by),                   // {x, z} really gone; leave out where nothing is in the way
  water: (x, z) => lakeLevel(x, z),                        // -Infinity where there is none; leave out without water
  climb: markClimb([{kind: 'block', x: 4, z: 2, w: 3, d: 1, top: 1.1}]),   // only what may be climbed
};
const mover = createMover(spawn.x, spawn.y, spawn.z, spawn.yaw), climber = createClimber();
const person = createPerson(group, {sex: 'feminine'});     // the group stands between the feet and looks along +z
await person.ready; mover.scale = person.scale;

function frame(dt) {
  // x, z: the way asked for in the world, length 0 to 1
  stepPerson(climber, mover, {x, z, run, sprint, crouch, jump, action}, world, dt);
  stand(group, mover);
  person.update(mover, dt, {ground: world.ground, hand: mover.hand, foot: mover.foot});
  button.textContent = climber.offer?.word ?? '';          // Vault, Climb, Ladder, Rope …
}
```

Without climbing use `stepMover(mover, push, world, dt)`.

What the hands mean is the same everywhere: a key or a gentle push walks, a stick pushed all the way runs, Shift or the Run button sprints, Space jumps, **E** (or the round button that shows the word) does what the place offers.

- **Loading a saved place:** `place(mover, x, world.ground(x, z, y), z, yaw)`.
- **Someone else moves the body** (an animal, a train, a story): `carried(mover, {x, y, z, yaw}, dt)` each frame, then `person.update`.
- **Another player** whose place arrives a few times a second: `chase(mover, {x, y, z, yaw, speed}, world, dt, stepMover)`.
- **A villager with a goal:** `stepMover(mover, towards(mover, goal), world, dt)`.
- **First person or talking to someone:** give the push a `face` (a yaw to keep) or a `look` (a yaw to turn to while standing).
- **A body far away:** the last argument of `person.update` is `detailFor(metres, phone)`.
- **A figure without a skeleton** (Mark's robed travellers): `Robe`, `drape` and `Legs` in `figure.mjs` make cloth and legs follow the speed, the turn, the jump and the landing.

**Numbers.** Every speed, height and time stands once in `table.mjs`: walk 1.6, run 3.6, sprint 7 metres a second, jump 0.75 m. A world never has its own. If something should be faster, change it there and it is faster everywhere.

**React worlds** can use what is already there: `src/game/kit-walk.ts` for flat rooms, houses with stairs and walk meshes, `KitHuman.tsx` for the player's body, `person-body.ts` for villagers.

`app/tests/one-way-of-moving.test.ts` fails when a world reads the walking keys without the kit, uses another mover, or writes down speeds of its own.

## Every move in every world

The player chooses; nothing is ever taken away. In the menu, Character has two pages that are the same in every world:

- **Way of moving:** "As this world was made" on top, then the 38 ways. It counts at once, in every world and on the map, and is still there after a reload. Until somebody chooses, the shared movement is used. "As this world was made" gives a world its own first walker back (`asMade()` in `avatar-pack/old-walker.ts`); the people of a world keep their steps. Activities are always the kit's: the first walker steps in again when they end.
- **Moves:** what the world itself brings, then the activities by kind. They start where one stands, on the real ground, and any step ends them. What a move covers (a cartwheel, a kata) is walked by the world's own walls and floor (`carry`).

An improved move comes in beside the old one, as an entry of its own, until Paul has compared the two.

A world says what it offers in its `Side` (`game/new-menu/side.tsx`): `ways: {made, only, why}` and `acts: {only, why, not, start}`. A figure without arms or a skeleton shows a way by lean, sway, weight and the length of its steps (`MANNERS` in `figure.mjs`, `avatar-pack/robe-acts.ts`).

Crouching: Z everywhere. The Crouch button is hidden at first and can be shown in Settings, Controls. The Celestial Kingdom and The Lost Star Calendar have buttons of their own and no Crouch among them.

How it is checked: `tests/every-move.test.ts` on every push; `scripts/movement/every-world.sh <world> check|film|cost` plays a world in a browser (`every-world.yml`, on GitHub). Those machines have no graphics card: their frame times compare before and after and say nothing of a real computer.

<!-- every-move: written by app/scripts/moves-table.mjs -->

| World | Walk, run, sprint | Jump, land | Crouch | Turn, stop | Ways of moving | As this world was made | Climb, vault | Ladder, rope | Swim | Dive | Ride | Fly | Dance | Yoga | Tai chi | Qigong | Kung fu, karate | Ninja | Breathing | Training without equipment | Practice and breath | Music and gatherings | Gym equipment |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| **Sanctuary (the city)** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| **The first Sanctuary** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| **Living Earth** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | – | ✓ | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| **Black Mountain (the map)** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| **Skysea** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | ✓ | – | – | – | – | – | – | – | ✓ | – | ✓ | ✓ | – |
| **Lyra** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| **The Infinite Dream** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | ✓ | – | – | – | – | – | – | – | ✓ | – | ✓ | ✓ | – |
| **Seven Worlds** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| **Masterworks** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| **Sacred Collection** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| **Residences** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| **Lemuria Village** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| **Founding estates** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| **Resort and healing center** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| **Drawn buildings** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| **Future Earth, where one walks** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| **The Celestial Kingdom** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | – | ✓ | – | – | – | – | – | – | ✓ | – | ✓ | ✓ | – |
| **The Lost Star Calendar** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | – | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| **A new world (the pattern every new one is copied from)** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ | – | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – |

✓ works. – is not offered there; why:

- **Climb, vault** in Sanctuary (the city), The first Sanctuary, Living Earth, Black Mountain (the map), Skysea, Lyra, The Infinite Dream, Seven Worlds, Masterworks, Sacred Collection, Residences, Lemuria Village, Founding estates, Resort and healing center, Drawn buildings, Future Earth, where one walks, The Celestial Kingdom, The Lost Star Calendar: Nothing in this world is marked for climbing. Paul and Mark choose what may be climbed; the practice course has one of each.
- **Ladder, rope** in every world: No ladder and no rope stand in this world.
- **Swim, Dive** in Sanctuary (the city): The creek and the pool reach to the hip: one wades.
- **Gym equipment** in every world: The equipment stays in its own place, the practice rooms.
- **Swim, Dive** in The first Sanctuary, The Infinite Dream, Seven Worlds, Masterworks, Sacred Collection, Residences, Lemuria Village, Founding estates, Resort and healing center, Drawn buildings, Future Earth, where one walks: No water here that is deep enough.
- **Ride** in The first Sanctuary, Lyra, Seven Worlds, Masterworks, Sacred Collection, Residences, Lemuria Village, Founding estates, Resort and healing center, Drawn buildings, Future Earth, where one walks, The Celestial Kingdom, The Lost Star Calendar, A new world (the pattern every new one is copied from): No animal to ride in this world.
- **Fly** in The first Sanctuary, Skysea, The Infinite Dream, Seven Worlds, Masterworks, Sacred Collection, Residences, Lemuria Village, Founding estates, Resort and healing center, Drawn buildings, Future Earth, where one walks, The Lost Star Calendar, A new world (the pattern every new one is copied from): Nobody flies in this world.
- **Dive** in Living Earth, A new world (the pattern every new one is copied from): The banks slope gently into the water: there is no edge to dive from.
- **Fly** in Living Earth: The camera flies over the land; the body stays on foot.
- **Swim, Dive** in Black Mountain (the map): No lake on the land is open to walkers.
- **Swim, Dive** in Skysea: The sea has gone out: the pool is shallow and one wades.
- **Dance, Yoga, Tai chi, Qigong, Kung fu, karate, Ninja, Training without equipment** in Skysea, The Infinite Dream: The traveller wears a robe without arms or knees to show it.
- **Swim, Dive** in Lyra: One walks along the sea floor, as this world was made.
- **Swim, Dive** in The Celestial Kingdom: The islands stand in the clouds: there is no water to swim in.
- **Dance, Yoga, Tai chi, Qigong, Kung fu, karate, Ninja, Training without equipment** in The Celestial Kingdom: The robe shows no knees and no elbows for it.
- **Dive** in The Lost Star Calendar: One can jump into the cenote; a dive needs an edge marked for it, and Paul and Mark choose where.

- Sanctuary (the city): Built on the shared movement: As this world was made is Normal here. Ride the horse, fly with the eagle.
- The first Sanctuary: Activities when one walks alone; in a shared room everybody goes in whole steps.
- Black Mountain (the map): Horse, bicycle, car and glider. Staff form and sword form are left out: the map has no staff and no sword to hold. Breathing shows in belly and chest, the hands rest.
- Skysea: 23 of the 38 ways: those that lean, sway, weight and the length of a step can tell. Of the breathing practices the nine that need no hands and no lying down; meditate and bow.
- Lyra: In the form the player has taken. The ten peoples keep their own steps.
- The Infinite Dream: 18 of the 38 ways: the robe reaches the ground, so what only feet can tell is left out too. Of the breathing practices the nine that need no hands and no lying down; meditate and bow.
- Seven Worlds: Activities when one walks alone.
- Masterworks: A view behind the body stands beside the own eyes; an activity changes to it and back.
- Sacred Collection: The houses share one walk. A view behind the body stands beside the own eyes and the view from above.
- Residences: The houses share one walk. A view behind the body stands beside the own eyes and the view from above.
- Lemuria Village: The houses share one walk. A view behind the body stands beside the own eyes and the view from above.
- Founding estates: The houses share one walk. A view behind the body stands beside the own eyes and the view from above.
- Resort and healing center: The houses share one walk. A view behind the body stands beside the own eyes and the view from above.
- Drawn buildings: The houses share one walk. A view behind the body stands beside the own eyes and the view from above.
- Future Earth, where one walks: The seven regions behind the golden gates. The globe itself is turned, not walked.
- The Celestial Kingdom: 23 of the 38 ways, as in Skysea, with the arms of the robe swinging along. The leap, the wings and the free flight are the kingdom's own and stay as they are. The same nine breathing practices; meditate and bow.
- The Lost Star Calendar: The scholars and fellow travellers keep the steps they have.
- A new world (the pattern every new one is copied from): Built on the shared movement: As this world was made is Normal here. A garden wall and a crate are marked for climbing, a pond for swimming.
- Land on a table: Nobody walks here: it is looked at from above.
- Library: Nobody walks here: it is a page of pictures and texts.

**The live site.** On the live site, with the free movements only, no way and no activity is missing by name. 40 activities and the ways Swagger and Happy show their free version there.

<!-- /every-move -->

`app/tests/every-move.test.ts` fails when a way, a move or an activity disappears, when a world is missing here or a field is open, and when a world no longer offers what the table says. The table is `assets/moves-table.v1.json`.

## How a move is played

```js
person.play('dance1');                                     // by name; it is fetched the first time
person.play('wave', {upper: true});                        // only from the hips up, the legs walk on
person.play('sit-ground-idle', {then: null, hold: true});
person.stop();
```

`moveNames()` lists the names by group, `moveNames(true)` also those marked `fix` or `off`. A world can play only what is marked `good`. A move is loaded when it is first used. The walk, the stops, the turns and the jump come together in one file of 0.17 to 0.20 MB a body.

## What stands on top of the library

- **The chosen moves, `real.mjs`.** The walk, run, sprint, jumps, vaults and climbs that Paul chose by eye. They stand in for the library's own by name: whoever asks for `walk` gets `laf-b`. The first of them come with the first steps in one small file, the others when somebody first climbs or falls far. To choose another one, change its name in `CHOSEN`, `FIRST` or `LATER`; nothing else asks which recording is played.
- **Everybody walks as fast as their own feet do.** `pace` in each file is the speed at which the feet stand still on the ground; the mover takes its speeds from there. A new walk therefore needs no numbers of its own.
- **Ways of moving, `ways.mjs`.** A walk, a run and a way of standing that belong together, worn by any person with `wearWay(person, id)`. What a player chose is kept as `way` in the shared record and holds in every world. Jumps and climbs stay the same for everybody.
- **`classic` bodies** (`createPerson(frame, {classic: true})`) keep the library's own walk. Lyra's peoples use it, because their steps belong to that world.
- **Activities.** Names that begin with `act-` are whole activities (dig, eat, tai chi, dances), listed with their tools in `src/avatar-pack/acts.ts` and played like every other move. A tool is made by `held-tool.ts` and follows the hands. A world that offers one puts it behind the action button and lets any step end it.
- **Seats.** `sit` is for a chair or bench: hold the body at the seat (as `Life.sits` does in the city) and give it back its own feet when it stands up. `sit-ground-idle` needs nothing.
- **Horse and eagle.** Riding and flying steps live in `src/worlds/city/mounts.ts`; the bodies and moves of the animals in `animals.mjs`.

## The two sets of recorded moves

Walk, run, sprint, jumps, vaults, climbs, 40 activities and two ways of moving exist twice, under the same names: the **chosen** set and a **free** one made only from recordings and tools that a sold game may use. `STANDARD` in `real.mjs` is the one line that says which the game plays; the build puts that set in its place and the other one beside it, where a visitor downloads it only if he asks for it.

```js
await useSet('free');                                      // everybody goes over in the middle of a step, and back with 'chosen'
```

Compare them at `/avatar?course` and `/avatar?activities`: the switch is at the top right, the key is M, and `?course&with=free` opens with the free ones. Where each move comes from: `assets/source/moves-free-2026-12-29/README.md`. What a change-over means for the files in the repository: `docs/MOVES-SOURCES.md`.

## How a move is added

1. Put a line into `library.mjs`: the name, where it comes from (`R` Rocketbox, `M` mesh2motion, `Q` Quaternius), its group, `loop: 1` if it goes round, and `is: 'fix'`.
2. A new source file goes into `scripts/movement/sources.lock.json` with its address and SHA-256, and its licence into `LICENCES.md` and `assets/LICENSES.md`.
3. `npm run assets` converts it for the man and the woman. The result is built, never committed.
4. Look at it at `/avatar?moves` on a man and a woman, from the front and the side. Feet on the ground, no arm through the body, hands where they belong? Then `is: 'good'`. If not, `'fix'` or `'off'` with a `why`.

A move that belongs to one body only (a greeting made for it) is taken over with `ownMove(person, name, …)`.

## How something is marked for climbing

Only marked things can be climbed, so nobody gets over a wall that ends the world. `markClimb` takes metres; `n` is the side a person stands on, as a yaw.

| kind | for | example |
|---|---|---|
| `block` | crates, low and high walls, rocks with a flat top: hopped, vaulted, climbed, hung from | `{kind: 'block', x, z, yaw, w, d, top, bottom}` |
| `ledge` | an edge for the hands; `stand: true` if one can pull up | `{kind: 'ledge', a: [x, z], b: [x, z], y, n}` |
| `wall` | a face with holds all over | `{kind: 'wall', a, b, n, bottom, top}`, and `holds: [[metres from a, height], …]` where the stones are drawn |
| `ladder` | | `{kind: 'ladder', x, z, n, bottom, top}` |
| `pole`, `rope` | a rope hangs free below and swings | `{kind: 'rope', x, z, bottom, top}` |
| `run` | a wall to run along | `{kind: 'run', a, b, n, bottom, top}` |
| `slide` | | `{kind: 'slide', a: [x, y, z], b: [x, y, z], w}` |
| `beam` | walked with care | `{kind: 'beam', a: [x, z], b: [x, z], w, y}` |

The world's own `ground` and `move` still have to know the thing, or a body walks through it. `src/avatar-pack/course-land.ts` marks one of each.

## Measuring

    cd app
    node scripts/movement/film.mjs village /sanctuary      # needs npm run build; one exact picture after the other
    python3 scripts/movement/read.py village                # speeds, stopping, how far a planted foot slides
    npm run check:people                                    # the course in a browser: slopes, stairs, narrow door

A planted foot slides less than 2 cm a step, a key moves the body within 0.1 s, a stop takes at most 0.3 m from a walk and 1 m from a run, half a turn 0.6 to 1 s.

`?walker=old` in the address walks as before the kit, to compare.
