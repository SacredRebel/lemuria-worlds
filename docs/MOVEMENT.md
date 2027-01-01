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
