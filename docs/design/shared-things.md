# Shared things: how to connect one

For whoever builds powers, land, animals, the satchel or a story. You write **one pure rule**. The layer does the rest: sending, checking, two people at once, a lost connection, storing, and showing it early on the player's own screen.

## The idea
A shared thing has a name, `kind:key`, such as `lamp:gate`. Its kind is registered once in `app/src/multiplayer/shared/kinds/index.ts`. The same file runs in the game, in the room and in the tests.

| You write | It says |
|---|---|
| `start(key)` | How it stands before anyone touched it. `null` when there is no such thing |
| `state(v)`, `wish(v)` | Strict reading. What does not fit is refused, never repaired |
| `rule(state, wish, context)` | `yes(newState)` or `no('a friendly reason')` |
| `visible(state, context)` | Who is told about it |
| `keep`, `rest(state)` | Whether it is stored, and how it is written down: without the hands that hold it |
| `gone`, `back` | Somebody's line broke, they left, they were blocked, or they returned |
| `due`, `late`, `watch` | What time changes, and what walking away changes |

**Five things to know**
1. The rule never looks at a clock or at chance. Both are in `context`: `time`, `chance()`.
2. `context.who` and `context.where` come from the room, never from the wish.
3. Two things that change together go into one answer: `yes(mine, [['bag:'+other, theirs]])`. Everything is checked, then everything is kept, or nothing.
4. `context.at(other)` is `null` for somebody who is blocked. Ask `context.reach(other)` before you put a question to a person.
5. A wish sent twice, because a connection was bad, counts once. You need not think about it.

In the game: `live.together.wish('lamp:gate', {do:'light'})`, and `live.together.store.get('lamp:gate')` or `.all('lamp')` to draw. An offer on the screen ("Light the lamp", key E) is one line in `offers()` in `shared/together.ts`.

## Five worked examples
They are real code, run by `rooms/tests/plug-in.test.ts`: [rooms/tests/plug-in.ts](../../rooms/tests/plug-in.ts). None of them is in the game.

### 1. A power
`glow:<player>` holds one player's energy, rest and what they have learned. *Kindle* asks Duet's `rules.mjs` the plain question (learned, energy, rested, metres) and gets a plain answer. The energy and the lamp change in one step:
```ts
const why = mayKindle({learned, energy, rested, metres: away(c.where, lamp.at)});
return why ? no(why) : yes({...mine, energy: energy - 20}, [['torch:gate', {...lamp, lit: true}]]);
```
- Energy is counted from the last use and the room's clock, so nothing has to tick.
- A power never has a person as its target. One that needs a friend (*Lift a friend*) asks first, as `duo` in `kinds/people.ts` does.
- What others see of it is the recorded move, which travels already, and the thing that changed.

### 2. A piece of changed land
`land:<place>:<x>:<z>` is one piece of 8 × 8 m from `M6-land.md`: only the cells that differ, in steps of 2 cm.
- A wish names a cell and *dig* or *heap*, never a height. So two people can dig in the same piece, and both strokes count.
- `visible` tells only people within 250 m. Somebody who comes near is told then.
- Each piece is stored by itself, about 140 letters a hole. A minus sign in a key is allowed.
- The heap that slides and the surface (bare, trodden, planted) belong into the same pure function.
- Living in the game today: the meadow's digging ground, `soil` in `kinds/simple.ts`, limited to 40 cm.

### 3. An animal
`animal:<name>` holds who rides, and where it waits when nobody does.
- While somebody rides, the animal's place is the rider's own position (`ride: 'horse'` or `'wings'`), ten times a second. The thing itself changes only on getting on and off.
- If the rider's line breaks, it waits where they were last seen. `rest` takes the rider out of what is stored, so after a restart nobody sits on it for ever.
- Two people reach for the reins: one gets on, the other reads "Somebody is riding already."

### 4. A satchel trade
The whole of it exists: `trade` and `bag` in `kinds/people.ts`, with both sides visible, both saying yes, and any change of an offer taking both agreements back. For Duet's satchel, replace `bag` and keep `trade`:
- `canGive` refuses quest things, friends and gifts with a name on them.
- `swap` gives back both satchels or `null`. The rule puts both into one answer, so an interruption means nothing happened.
- An account's own satchel belongs to Playground later. Until then a shared world has its own, and nothing crosses over.

### 5. A step of a story
`story:<quest>` holds who did which part. The order, how many hands a step needs and where it happens are data.
- Somebody who returns reads the current step. Nothing is repeated.
- What a step gives is given by each player's own game, once, when their name appears. The room gives nothing of value.
- Jobs, lines of buckets and pressing at the same moment: use `kinds/mission.ts`, where a new mission is mostly data.

## Before you register one
- Write the failing test first, in `rooms/tests`.
- Add the kind to `KINDS`. The random test (`things.test.ts`) then also plays with it: nothing lost, nothing doubled, everybody agrees.
- A limit for everything that can grow: letters, entries, things. A world holds 3,000 things, each at most 16,000 letters.
