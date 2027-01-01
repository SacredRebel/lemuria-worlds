# Every world moves the same

**Built on 31 December 2026:** parts 1 to 5 and the quick half of 6. How to use it: [NEW-WORLD.md](../NEW-WORLD.md). What came out different from this page: `join()` is called `joinWorld()` and lives in `app/src/world-kit`; the record of a world is its line in `assets/world-registry.v1.json`, which had become the one list of worlds meanwhile, instead of a file per world; the walk through all worlds in a browser is the check of station 2c. The table of today is from 28 December.

**In Paul's words:** "If I create a new map today, I want to have the walking of the character that we do now, like the best possible walking and running and jumping. And then I can add on top as I'm building." Characters, quests, missions and surroundings are different in every map. The movement is not.

## The promise
1. A new map has the chosen walking, running, sprinting, stopping, turning, jumping, landing and climbing from its first minute. Nothing has to be set.
2. When the movement gets better in one place, it is better in every map, also in those made long ago.
3. A map brings any figure it likes. The movement fits itself to the figure, never the other way round.
4. A map may add moves of its own on top. It cannot change the shared ones.
5. How far a map is does not matter. No people, no quests, no animals: it still moves perfectly, and nothing is broken or missing.

## Where we stand today
Read from the code of `duet/M2-sanctuary` (2f0934a):

| | Speeds, stops, jump from the shared kit | The chosen recordings on the player's body | Climbing | The camera that reacts to walking | Water |
|---|---|---|---|---|---|
| Sanctuary | yes | yes | no | no | no |
| Living Earth | yes | yes | no | no | yes |
| Black Mountain map | yes, a copy | yes | no | no | no |
| Seven Worlds, Residences, Sacred, Village, Resort | yes | yes | no | no | no |
| Lyra | yes | **no: Mark's peoples keep their steps** | no | no | no |
| Infinite Dream | yes | robe without a skeleton | no | no | no |
| Skysea | yes | robe and two legs, without a skeleton | no | no | shallow pool |
| Masterworks | yes | seen through the eyes, no body | no | no | no |
| Future Earth, walk | yes | yes | no | no | no |

So the numbers are the same everywhere. Not the same are:
- **each world wrote its own way of plugging in**: eight different ones here and a ninth on the map. That is why climbing and the living camera exist on the practice course and in no world, and why every improvement has to be carried to nine places by hand;
- **the test looks at the text of the files**, not at whether somebody really walks well there;
- **Lyra's peoples** walk with the older steps, because M2 said that Mark's own characters keep theirs. This stays so. It is one word in one line, should Paul and Mark want it otherwise.

## The parts
### 1. One plug: `join()`
In the movement kit itself, so the map gets it too. A world hands over where its floor is, and whom to move:

```js
import {join} from '../../movement/index.mjs';

const walk = join({
  floor: (x, z, y) => heightHere(x, z, y),      // the only thing a world must know
  walls: (from, by) => ({x, z}),                // left out: open land
  water: (x, z) => level,                       // left out: dry
  climb: [{kind: 'ladder', x, z, n, bottom, top}],   // left out: nothing to climb
  figure: group,                                // left out: the player's own person
  camera,                                       // left out: the world has its own
  moves: {bow: 'worlds/tea-garden/bow'},        // left out: none of its own
});
// once a frame
walk.step(hands, dt);        // moves, poses the body, turns the camera, tells of steps and landings
```

`join()` holds everything that today is written nine times: push, climbing, putting the body there, pace to the length of the legs, sound of steps, detail by distance, the living camera. A world does not copy it, it calls it. **That is how improvements arrive by themselves.** The present plugs become thin sleeves around it, one after the other, each compared with before. In Mark's worlds only the sleeve changes; his files stay.

A world that needs more (a stag, wings, a train) takes over with `walk.carry(place)` and hands back with `walk.release()`: the body flows on without a jump.

### 2. Any figure
| The figure has | What happens | Example |
|---|---|---|
| a person's skeleton with our bone names | fits at once, any size and proportion | all our people, Lyra's peoples |
| a person's skeleton with other names | a list "their name → ours", in one file; common families (Mixamo, VRM, Rigify, Unreal) are known already | a bought or newly made character |
| no skeleton, cloth and legs | `Robe`, `Legs`, `drape` move the points of the drawing | the Dream's traveller, Skysea's walkers |
| something else: four legs, floating, a ball | the same speeds, starts, stops and jumps; the figure is told how fast, how far, in the air or not, and poses itself | a spirit, an animal one becomes |

Long legs take longer steps and short legs shorter ones, so no foot slides. Everything else is the same.

If a skeleton cannot be read, the world does not go blank: a plain figure walks, and the check names the bones that are missing.

### 3. Moves of its own, on top
A world's own moves live beside the world and carry its name: `lyra/leap`, `tea-garden/bow`. The kit refuses a move that is called like a shared one (`walk`, `run`, `jump`, the stops, turns, landings and climbs), with a sentence that says what to do instead. What a world makes well can be lifted into the shared library later, by one line, and then everybody has it.

### 4. One record per world
There is one list of worlds, `app/src/menu/worlds.mjs`, and it stays the only one: name, line, colour, address. The record adds what a world is made of. It sits beside that list as `app/src/menu/records/<id>.mjs`, also for Mark's worlds and for the Black Mountain map, so none of his files is touched.

```js
export default {
  id: 'tea-garden',            // the same id as in the list
  stage: 'draft',              // draft: only by its address. open: in the menu and with a door
  figure: 'player',            // or the world's own
  // everything below may be left out, and then it is simply not there
  moves: [], quests: null, people: null, animals: null, scenes: null, market: null, dig: null, powers: null, extras: null,
};
```

| Must be there, and comes by itself | May be there, and is safely empty |
|---|---|
| **movement** (the one that may never fail) | moves of its own |
| menu and settings | quests |
| saving: what the player chose, and where they stood | people, animals, scenes |
| its line in the list, once it is open | market |
| satchel and powers, when M5 and M6 have built them | places to dig, which powers work here |

- **Left out means empty.** Whoever asks for the quests of a world gets a list with nothing in it, never an error. So satchel, journal and menu work in a world with nothing in it.
- **Nothing is written twice.** A record holds no speeds, no version of the movement, no name or colour.
- **Old records stay good.** New fields are always optional; a test opens every record that was ever shipped.
- `extras` is the switch for what we add to Mark's worlds.

### 5. The template
`npm run new-world tea-garden "Tea garden"` copies `app/src/worlds/_start/`: a hill, a wall, some stairs, a ledge, a pond, light, a way back to the Sanctuary. About 60 lines, and one walks at once. It asks nothing, downloads nothing, and the world is a draft at `/worlds/try/tea-garden` until somebody opens it.

Twice the same start: once in React, once as a plain module like Lyra, Skysea and the Dream, because our worlds are made in both ways. Both call the same `join()`.

### 6. The check that must never fail
**`npm run check:movement` walks through every world**, the way a player does: opens it, presses the keys, and reads what the body really does.

| In every world, on a free flat spot | Has to be |
|---|---|
| Walk, run, sprint | the speeds of the table, for the length of these legs |
| First movement after the key | within 0.1 s |
| Stop from a walk, from a run | at most 0.3 m, 1 m |
| Turn round | 0.6 to 1 s |
| Jump | as high as the table says, and landed on the floor |
| A foot that stands | slides less than 2 cm a step |
| Feet | not in the floor, not above it |
| Steps up, a wall | climbs the one, stops at the other |
| Which movement | the same fingerprint as the kit, and the chosen recordings (or, for Lyra's peoples, the ones written down as an exception) |

- Every id in the list must have a record, and every record must be walked. **A new world is in the check the moment it exists**, nobody has to remember it.
- **The template is one of the worlds**, and it is walked with four figures: the player's person, a tall figure with other bone names, a robe without a skeleton, a small round thing without legs.
- A quick part without a browser runs with `npm test` in seconds: records, own moves, no second walker, no speeds of one's own. The walk itself runs in the round before merging.
- **The Black Mountain map** has the copy, made by `scripts/movement/fingerprint.mjs`. Its own test fails when the copy is older. The walk opens the map too, under the shared address.
- An exception stands in one list with a reason and a name. Today: Lyra's peoples (their own steps), Masterworks (no body in view), Future Earth's globe (nobody walks on it).

### The three ways to fail, on purpose
The check is itself checked: a world with its own speed, one with the old recordings, one with a foot that slides. All three have to turn it red, or the check is worth nothing.

## How to add a world
1. `npm run new-world my-world "My world"`, open `/worlds/try/my-world`, walk.
2. Replace the hill with your land. Tell `floor` how high it is, and `walls` what is in the way.
3. Your own character? Give it as `figure`. If the check names missing bones, add the list of names.
4. Moves of its own go into `worlds/my-world/moves`, and are called `my-world/…`.
5. Mark what may be climbed.
6. People, quests, animals, a market: when you want them, one line each in the record.
7. `npm run check:movement my-world`. Green? Add its line to `worlds.mjs` and set `stage: 'open'`.

## Order of building
On one small branch from the finished Sanctuary, each step tested before the next:
1. `join()` with what is there, and the practice course on it.
2. The walk through all worlds as they are now, so that we see today's truth in numbers before anything is changed.
3. Records for all eleven worlds, readers that answer with nothing.
4. The template, both kinds, four figures, the command.
5. The sleeves moved over, one world at a time: Sanctuary, Seven Worlds and houses, Living Earth, Masterworks, then Skysea, the Dream, Lyra. Before and after are filmed and must be the same, except where the shared movement is better.
6. The copy to the map, its own sleeve, its test.

What this branch does **not** do: new people, animals or quests anywhere, climbing places in Mark's worlds (he and Paul choose those), anything in Future Earth's globe.

**Living Earth and Future Earth** keep movement, menu and saving like every other world. Nothing new is added to them for now, and nothing is taken away.
