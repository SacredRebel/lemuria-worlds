# Animals, second half: on the map (branch `arch/animals-2` in both repos)

- The map has the kit (`twin/animals/`, copied by `node scripts/animals/fingerprint.mjs <map folder>`, both repos test the fingerprint), `twin/world/creatures.mjs` and the list `twin/data/animals.json`: 69 animals on a computer, 44 on a phone. They show in the Vision, on foot only.
- One switch: `"on"` in the list. `?animals=off` or `on` decides for one look. A missing list, body or kit file, or a fault in a step, leaves the map without animals, not without a map.
- Kit repairs after looking at every kind: fox and bear measured (they walk on their Trot, whose feet are even) and made the right size; the lean across a slope was the wrong way round; walks go where the animal looks; the dog no longer sits with its paws in the air; cow, deer, horse and donkey rest standing, because lying down cut their hind legs through the body; ducks lie in the water; shadows a little stronger.
- Every position of 10 played minutes at four hours was asked: none off the land, in a building, tree or water (ducks and geese may), no jump.
- Open: real shadows (they have soft discs), sounds, riding, two players seeing the same animals, a long wall still holds an animal until nobody looks. No real phone was used.

## Animals, first half: the kit without a picture (M4 step 1, and of step 2 what needs no models)

## What works (tests only; nothing is loaded by either game yet)
- `app/src/animals/kinds.mjs`, `day.mjs`, `herd.mjs`, `trust.mjs`: plain modules, no three.js, no browser, no import from outside the folder. Chance comes from an animal's name, time and hour are handed in: same list, same time and same steps give the same animals.
- Animals stay in their places, out of what `free()` forbids, never on each other or the player; they flee, come back, follow the day, walk when seen and are there when not, follow who leads, are driven home by a `drive` threat. A refused step says why (`blocked`, `occupied`, `outside`).
- Trust: curious after two kinds of kind acts, friend after five over two parts of the day, each act once per part of the day. One number an animal, joined by adding, nothing takes it away, a newer version is never written over.
- `body.mjs` (needs three): 25 / 70 / 160 m steps with 8+14 (phone 4+8) moving bodies, clip speed = speed / pace, slope lean, soft shadow discs, meshopt loader, one file at a time, nearest first.
- `index.mjs`: the frame loop, one offer (stroke, feed, brush, call) with up to three more, the quiet minute, keeping trust.
- Measured: one step with 69 animals (the PC counts of section 4) 0.44 ms in Node, no drawing, flat test ground that answers at once. On the map `free()` and `height()` will cost more, and drawing is not in it.
- `tests/animals-kit.test.ts`, `tests/animals-body.test.ts`: 21 pass. Types clean, build stands.

## For whoever has the map (the 17 bodies are there, branch `duet/M4-animals`, `twin/assets/animals/`)
1. Copy `app/src/animals/*.mjs` to the map as the movement kit is copied, with the fingerprint and the test that fails when copies differ (not written). `body.mjs` imports `three` and `three/addons/...` (GLTFLoader, meshopt decoder, SkeletonUtils): the map's import map must resolve them.
2. `twin/world/creatures.mjs` (pattern: `horses.mjs`), made after the world is up (import of `./world/horses.mjs`, about line 1970): `createAnimals({list, world, scene, base: 'assets/animals/', small})`.
3. `world`: `height(x,y)`, `open(x,y)` (true inside the land), `solid(x,y)` (buildings and trees, NOT the animals, or it calls itself), `water(x,y)`, `player()`, `hour()`, `prompt(offer|null)`, `play(move)`, `keep {load, save}` on `localStorage[KEY]` from `trust.mjs`; optional `time()`, `seen(x,y)`, `place(object,x,y,height)`.
4. `body.mjs` assumes y up, x east, north = minus z, and `rotation.y = heading + PI`. If the map differs, hand in `place` and check the lean.
5. Hooks: `blocked()` beside `horses?.solid` (about 1268) gets `creatures.solid(x,y)`; every frame `creatures.step(dt)` (about 1654); the offer is `h.act` (about 1994), `offer.more` is the held list.
6. The list `twin/data/animals.json`: `{schema: 'lemuria-animals/1', who: [{id, kind, n: [PC, phone], home: [x,y], r, pen?, names?, day?: {night: ['house','sleep']}}], places: {house: {at: [x,y], r}}}`. Start with hens, dog, deer. Give deer places a radius of 40 m or more: they never leave their place, so a small one looks like they do not flee.

## Open or weak
- Nobody has seen an animal move: no body was loaded, no picture, no frame rate. Feet on the ground are untested here.
- `pace`/`stride` of fox and bear are guesses; measure them.
- No path finding: a long wall can hold an animal until nobody looks (marked `shortcut` in `herd.mjs`).
- Times of two players match only roughly once their frame steps or their players differ; real sharing is not built.
- Not built: `finds.mjs`, lead, ride, eggs, milk, stick, the herding prompt, "good turn" trust, sounds (`sound`, `trees` are not used), code-made small animals, cat, antlers.

## Shared files
None. Only new files.
