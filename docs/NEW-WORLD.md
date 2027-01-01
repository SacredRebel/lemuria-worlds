# A new world

Whoever starts a world has the movement of the whole game from the first minute: walking, running, sprinting, stopping, turning, jumping, landing, climbing and swimming, the camera, keys, thumb and controller, the menu and the settings. When one of these gets better, every world gets it the same day. What a world is about, who lives there and what one does is its own.

```
cd app
npm run new-world tea-garden "Tea garden"
npm run dev
```
Open `/worlds/try/tea-garden` and walk. The world has an address and stands in no menu yet.

1. **Land.** `src/worlds/tea-garden/land.ts` says in numbers how high the floor is, what stands in the way, where water is and what may be climbed. Only the floor is needed.
2. **Look.** `World.tsx` draws it. Read the same numbers, then nobody floats or sinks.
3. **Your own character.** By default the player walks as themselves. For a world that brings its own figure call `joinWorld({ floor, figure })` yourself. Any person's skeleton fits, tall or small; names from Mixamo, VRM, Unreal and Rigify are known. Other names: `names: { 'their bone': 'our bone' }`; it tells you which are missing. A figure without a skeleton poses itself in `pose(walk, dt)`, and `walk.robe` says how cloth and steps go.
4. **Moves of your own** come on top: `moves: { 'tea-garden/bow': { seconds: 1, pose(t) {…} } }`, then `walk.play('tea-garden/bow')`. Nothing can be called walk, run or jump: those are everybody's. To make them better, change `src/movement`.
5. **Quests, people, animals, markets, places to dig, powers:** lists in the world's line of `assets/world-registry.v1.json`, when you want them. A world without them is complete.
6. **Something carries the player** (a horse, a wind): `walk.carry(where)`, and `walk.release()`.
7. `npm run check:movement`. Green? Then it may be opened: a route in `App.tsx`, a place in `places.ts`, a line in `menu/worlds.mjs`, and in its record the new `path` and `door`. The test of the registry says what is missing.

**What the check holds:** the record is there and whole; the world walks on the shared movement and has no speeds of its own; the template gets up its hill, its stair and its wall, through its pond and out again; feet do not slide in any of four kinds of body. Three worlds that are wrong on purpose have to fail.

**What to put into a world:** [design/new-worlds](design/new-worlds/README.md).
