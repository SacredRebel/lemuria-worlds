# M4: animals everywhere, and creatures to discover. The plan

Plan of 29 December 2026, handed over on 1 January 2027. **Where it stands and where to go on: the last section.** Where the plan and that section differ, the last section holds.

This file names every secret of the animals (sections 8 and 9). Do not read those two if you want to find them by playing.

Scope as it stands now: **Black Mountain map and Sanctuary**. No new animals in Living Earth and Future Earth for now; what lives in Living Earth today stays as it is. Lyra, Infinite Dream, Skysea and Masterworks stay untouched in M4; ideas for them are at the end.

## 1. What is there already
| What | Where | Use |
|---|---|---|
| Horse, cow, donkey, goat, dog with walk, two rests, grazing; hooves solved to stay on the ground | `scripts/assets/rocketbox-animals.mjs` | the builder for all farm bodies |
| The ridden horse with idle, walk, trot, canter, reins | `living-earth/kit/horse.ts`, `ride.ts`; map `twin/world/horses.mjs`, `travel.mjs` | riding stays exactly this |
| 84 clips: bird, dragon, fox, horse, snake and more | `movement/animals.mjs` | fox, bear, cat, eagle, dragon. Never: attack, bite, death, hurt, hit, kick, headbut |
| Dragon and eagle bodies, flying rules, four mounts | `assets/source/moves-2026-12-28/beasts`, `avatar-pack/sky.ts`, `Skyride.tsx` | flight in step D |
| Player moves pet-animal, feed-hand, kneel, pick-low, throw-ball | `acts.ts` | step C |
| 15 small wild kinds of Living Earth, one draw call a kind | `living-earth/wildlife.ts`, `Wildlife.tsx` | stays in Living Earth. Its drawing method is the pattern for far animals; owl, quail, rabbit, jay, lizard and frog shapes are reused |
| Hidden finds with "Still hidden" | map menu, Journey, Found; Worlds menu, Field journal | where discoveries are kept |

**The map has no night.** `daylight.mjs` knows morning 8, midday 12.5, afternoon 16.2, golden 18.1. M4 needs *first light* (6.0) and *night* (22.0) with a moon. Two more choices in the same light picker; the four of today do not change.

## 2. Missing kinds: solved without a new style
The set the game already uses (Microsoft Rocketbox, MIT) also has hen (2 colours), rooster, drake, duck, goose (2), sparrow, pig, sheep, white goat, black cow, bull, roe deer, light horse, beagle. They match our horse and cow, look more real than the Quaternius pack, and need no other site (Quaternius cannot be reached from here).

**Tried, not only planned** :
| Animal | Source | Size with 4 moves | Foot off its place |
|---|---|---|---|
| pig / sheep | Rocketbox, MIT | 195 / 209 KB | 0.2 / 0.9 % of the leg |
| hen, rooster, drake, goose | same, two-legged version of our own walk | 125 to 158 KB | 0.0 % |
| roe deer, to become our mule deer | same | 205 KB | 1.7 %, to be brought under 1.2 |
| beagle | same | 250 KB | 7.4 %: not usable yet, the shepherd dog is |
| black bear | Mesh2Motion panda body (CC0), our own black-brown coat | 142 KB plus fox clips | walk, sit, sleep fit |
| gray fox | Mesh2Motion fox (CC0), gray coat | 118 KB plus clips | walk, run, sit, sleep fit |
| cat | Mesh2Motion "Carrot", David Revoy, **CC-BY: he must be named in the credits** | 278 KB | head turns wrong with the fox clips; gets its own poses |

Made by our own script, no download: chicks, ducklings, lamb, kid, fawn with spots, bear cub (young proportions, not only smaller), antlers for the buck, cottontail, squirrel, owl, pond turtle, giant turtle.

About 25 bodies, pictures at 512 px, packed: about 3 MB for the map. Limit 6 MB.

**Small downloads.** The untouched picture files of this set are 12 MB each. So only the finished small files go into a repository, with the script and the checksums beside them.

## 3. What truly lives there
Checked with the Ojai Valley Land Conservancy's species page and a county study of Sulphur Mountain ridge: black bear (mates June and July, cubs in January and February), California mule deer (oak woodland near water, fawns in spring), **gray fox, not the red one**, bobcat, coyote, desert cottontail, raccoon, striped skunk; red-tailed hawk, acorn woodpecker, California quail (seen on the ridge). Golden eagles live in coastal Southern California (USGS, NPS); a nest on this land is not claimed. Not used: roe deer look, wolves, grizzly, red fox.
Sources: ovlc.org/wildlife, filelib.wildlife.ca.gov VCPD23_1_IS, usgs.gov golden eagles in coastal Southern California.

One honest difference: these bears live mostly on berries and acorns. The fishing bear was asked for and stays, at a pool of the game's creek.

## 4. Who lives where (map metres, x east, y north)
All spots checked against slope, trees, buildings and the ranch boundary. Every place is a proposal; all of it happens in the game.

| Who | How many (PC / phone) | Place | Ground |
|---|---|---|---|
| Hens, rooster, chicks | 9+1+5 / 5+1+3 | Farm barn b016 (4632, 3152); hen house and yard on its west side | level, no trees |
| Cows, one calf | 4+1 / 3 | meadow (4552, 3105) | 3 %, open |
| Pigs | 3 / 2 | beside the orchard (4782, 3162) | 7 % |
| Sheep, two lambs | 9 / 6 | day meadow (4100, 2980), home at farm barn b023 (3862, 2702), 370 m apart: the herding way | 2 % and 11 % |
| Goats, one kid | 4 / 3 | slope above that barn (3860, 2540) | 4 % |
| Ducks, ducklings, geese | 8 / 5 | the mapped pond (4308, 2031), 150 by 127 m | water and shore |
| Horses | the two of today plus 3 loose / 2 | meadow (4660, 2380) near the stable b033 (4472, 2292) | 2 % |
| Donkeys | 2 | near the arrival (5250, 3341): the first animals a newcomer meets | 4 % |
| Farm dog, cat | 1, 1 | dog at b016; cat at the farm stand b029 (5032, 3092) | |
| Mule deer with fawns | 3 groups, 9 / 5 | (5180, 3180) near the arrival, (5260, 2580) at the oaks, (5820, 3540) | 1 to 3 %, beside trees |
| Black bear with cub | 1+1 | stream in the woods (4940, 2420), 465 m from any building | 26 % |
| Cottontails, squirrels, quail | by cover | brush edges; oaks | |
| Gray fox | 2 | edges between farm and wood, dusk to dawn | |
| Great horned owl | 3 | tall trees, night | |
| Eagle, circling | 1 | above the ridge (4862, 1312) | |

Fences: hen yard, pig yard, sheep fold, one side of the horse meadow. Gates stand open by day. Fences are drawn as proposals with the Vision and go with it. "Today" shows only the wild animals.

## 5. Their day
| | First light | Morning | Midday | Afternoon | Golden | Night |
|---|---|---|---|---|---|---|
| Farm | rooster crows, doors open | out, grazing | shade, lying down | grazing | walk home in a line | asleep inside or lying in the fold |
| Deer | in the open | go to the trees | lying in shade | shade | in the open | grazing, ears up |
| Bear | at the stream | berries | asleep | wandering | at the stream | asleep |
| Fox, owl | going home | hidden | asleep | hidden | first fox | awake |

Each animal starts a few minutes earlier or later than the others, by its own number. Changing the light in the menu lets them *walk* to the new place when you see them and be there already when you do not.
**Resting**: sit at a fire or bench and choose "Rest a while": the next part of the day comes. So nobody needs to wait for a real morning, and days can pass in the game.

## 6. The kit: `app/src/animals/*.mjs`, copied to the map like the movement kit
Plain files without React, one fingerprint, one test that fails when the copies differ.

| File | Holds | Pure, tested without a picture |
|---|---|---|
| `kinds.mjs` | every kind: body, sizes, speeds, distances, food, clips, sounds, which acts fit | yes |
| `day.mjs` | where and what at each part of the day | yes |
| `herd.mjs` | walking, keeping together and apart, turning from walls, following, being herded | yes |
| `trust.mjs` | the steps, what counts, saving | yes |
| `finds.mjs` | every discovery: conditions, order, hint, line | yes |
| `body.mjs` | loading, near and far bodies, feet on the ground | |
| `index.mjs` | the frame loop, prompts, sounds | |

**A world's record gets one optional field, `animals`**, the address of its list. No field: the kit is not even loaded, and everything else works. An empty list is valid. A test opens a world without the field, with an empty list and with a full one.
The world gives the kit: `height`, `open`, `solid`, `water`, `trees`, `player`, `hour`, `prompt`, `play(move)`, `sound`, `keep`. The kit knows nothing of any world.
```
{"schema":"lemuria-animals/1","world":"black-mountain","who":[
 {"id":"hens","kind":"hen","n":[9,5],"home":[4618,3168],"day":{"morning":["yard","graze"],"night":["house","sleep"]},"pen":"hen-yard","names":["Biscuit","Marigold","Dot"]}],
 "places":{"hen-yard":{"at":[4606,3166],"r":14}},"finds":["great-eagle","pegasus"]}
```
**Light on the computer**
| Distance | Body | At most, PC / phone |
|---|---|---|
| to 25 m | full skeleton, every frame | 8 / 4 |
| to 70 m | full skeleton, ten times a second | 14 / 8 |
| to 160 m | one light mesh a kind in three poses, drawn together | all |
| farther | not drawn, only counted | |
Loading: nothing before the world is walkable; then the nearest kinds, one file at a time. Yuka is not needed: herds here are at most nine, and our own version is about 150 lines.
Before and after are measured with `tests/l70-perf.mjs` and at five fixed standpoints. Limit: 10 % slower.

**Feet.** The walk clip follows the distance covered, so nothing slides. Four-legged bodies lean with the slope from two ground points along and two across; above 20 degrees they go round. Test: the lowest point of each foot stays within 2 cm of the ground on flat land and 4 cm on slopes.

## 7. Trust
Three steps, seen in behaviour only: **shy** keeps its distance; **curious** lifts its head, comes a few steps, sniffs an open hand; **friend** comes when called and walks along for a while.
- What counts: a quiet minute near it; food it likes; stroking; brushing; a good turn (home before dark, a lost lamb found).
- Curious after 2 *different* kind acts. Friend after 5, spread over at least 2 parts of the day. The same act counts once in each part of the day, so nobody can press a button twenty times.
- Fright takes nothing away. The animal goes off and is ready again a little later.
- Distances: running makes a deer leave at 34 m, walking at 18 m, slow walking or crouching at 5 m. A friend does not leave.
- Kept for each named animal, in `lemuria-animals-v1` on the device, beside M2's record of opened worlds: joined only by adding, versioned, under 2 KB, no database. Where the two addresses are separate it goes along in the same hand-over as the settings.

**One button, one prompt**, the best act for the nearest animal; held, it shows the others (at most four).
| Act | Whom | Move of the player |
|---|---|---|
| Stroke | all farm animals; friends in the wild: deer only | pet-animal, kneel for small ones |
| Feed | all, from the farm's feed bin or what grows there | feed-hand |
| Call | friends | wave |
| Lead | horse, donkey, goat, cow | walk, with a rope |
| Brush | horse, donkey, cow | pet-animal |
| Ride | horse as today; donkey at a walk | mount as today |
| Collect eggs | hens, morning | pick-low |
| Milk | goat, morning and evening | kneel |
| Throw a stick | dog | throw-ball |
| Herd | sheep, with the dog, golden hour | walk; the dog takes the far side by itself |

The bear is never touched. It stands up, looks, and moves on. Stay still for a while and it goes back to its fishing.

## 8. Great creatures (SPOILERS)
No arrow, no goal line. Each hint comes from an animal, a teacher, a carving or a song.

| Creature | Place | What opens it, exactly | The hint |
|---|---|---|---|
| **Great eagle** | ridge (4862, 1312), 814 m, highest on the ranch | on foot to the top; first light; stand still 20 s. It lands. Second meeting: it lets you up | small birds go quiet and all look at the ridge at first light |
| **Pegasus** | from the horse meadow to the hill (4302, 1252), 719 m, on the track | one horse is a friend; ride it up under a full moon | at night that one horse looks up at the hill |
| **Unicorn** | hidden spring (4940, 2060) in the woods | **not won here.** The newer decision: the quest in the Dream decides. Here is her waiting place: white flowers, hoof prints, soft light. Who has befriended her in the Dream finds her drinking (M5 carries that over) | prints that begin and end at the water |
| **Dragon egg** | cave under the cliff (5544, 2079), 24 m high, beside a stream; the waterfall is the game's | warmth in 4 different parts of the day, of at least 3 kinds: fire, song, breath, sleeping beside it | snow never lies on one stone; the bear sleeps with its back to that wall |
| **Old dragon** | cloud island above the ridge, by eagle only | wakes only for whoever hatched the small one | the small one looks up and hums the first half of a song |
| **White stag** | from the deer at (5260, 2580) into the forest (5620, 2500) | first light, follow at 12 to 40 m without running, about 400 m. Running: he is gone until the next first light. At the end a door of leaves to the Infinite Dream | the deer step aside and leave a lane |
| **Giant turtle** | the pond | pick up all 7 lost things on the shore. The island opens one eye and swims a slow round; you may sit on it | small pond turtles sun themselves only on that island |
| **Fire fox** | Sanctuary, night | follow three lights through the lanes without overtaking; it sits down beside you at the fire circle | lanterns bow as something passes |

Full moon: the real moon is worked out from the date, as in M2's fire circle. For whoever cannot wait a month, the stable keeper says "Rest here until she is full": the game's night then has one.

**Own creatures for other worlds of ours:** Seven Worlds: a heron that stands in each of the seven landscapes, always half hidden, and in the seventh lets you stand beside it. Sacred Collection: a snail whose trail of light draws the golden spiral on the floor; follow it to the middle. Residences: swallows that nest at the house whose lamp you leave on.

**My own addition, the sky journal.** Every creature you have met appears at night as a constellation above Black Mountain. Before that there are only a few stars that do not seem to belong together. Lie down in the grass beside the dog to see the lines. No page, no number.

In the existing Found page: a drawing in one line of ink and one sentence each. Not met yet: only a dark shape.

## 9. Small surprises (SPOILERS)
Asked for: the golden egg (one hen, once, after you have thanked her by name); the goat on a roof; the cat in every world of ours, always asleep where it cannot have got to; the rooster and the village that answers; the bear that dances when you look at it only in the water's reflection; three feedings and all ducks follow you.
Mine: a sheep that believes it is a dog and helps you herd, badly; a donkey that will only come if you walk backwards; a scrub-jay that brings you a button, a bead, then something it stole from you, after you gave it acorns; a hen that crosses the road and waits on the other side to see your face; ducklings that count themselves, and you are the sixth; an owl that turns its head exactly as far as you walk round it, and then a little too far.

## 10. Joining M5's mounts later
Riding and flying go through one small face: `mount = {id, kind, seat, call(from), update(flight, dt), free()}`. `sky.ts` gets the land as a parameter instead of its own islands; its rules stay. The eagle, Pegasus and dragon use only this, so M5 can put horse and unicorn beside them without a rebuild.

## 11. Order of building
1. Animal builder: all bodies, credits, checksums. Contact sheet and foot test.
2. Pure files with tests: day, herd, trust, finds.
3. Kit in the map with hens, dog and deer only. **First thing to look at, eye level, PC and phone.** Frame rates.
4. First light, night and moon on the map; resting.
5. The whole farm, fences, their day. Then acts, trust, eggs, milk, stick, herding.
6. The wild.
7. Eagle, egg, stag, turtle, Pegasus, old dragon. Then the Sanctuary's fire fox, on the lanes M2 made.
8. Small surprises, sky journal, Found page, sounds.
9. Films (feeding chickens, the deer that stays, herding, eagle landing, egg hatching), pictures, frame rates, all old tests, `docs/tasks/done/M4.md` with "Spoilers".

Each step is pushed to `duet/M4-animals`. No merge, no publishing.

## 12. Weak points I already see
- Mule deer comes from a roe deer body. Ears, tail and coat decide whether it convinces.
- The bear's body is simple. It is met at 15 m and more, which helps. If it fails at eye level I grow my own.
- It has to run on computers without a graphics card: the counts in section 4 are wishes until measured.
- The map draws the pond as a level surface. The turtle needs depth or a clever shore.
- The beagle's feet miss by 7.4 %: left out. The deer is mended.

## 13. Suggestions for Mark's worlds (nothing is changed there)
- **Skysea:** a young whale that answers when you hum, one note behind you; crabs that carry small lamps at low tide.
- **Infinite Dream:** his own fox could lead to the hidden library when the player is lost; his otters could juggle a page.
- **Lyra:** star cranes that cross the plaza once a day and bow to whoever bows first; the market's stray cat with a stall of its own.
- **Masterworks:** swallows under the domes, a tortoise in the water garden older than the temple.

## 14. Where it stands on 1 January 2027, and where to go on

### Rules that hold for all of it
- Black Mountain Ranch is a proposal: never ask a player to go to the real place. No hunting; predators do not kill; the bear never attacks.
- One animal system. The map gets the same files as Worlds (copied with a fingerprint, like the movement kit) plus only its own list of who lives where. A world without a list has no animals.
- Feet never float, sink or slide. Nobody walks through walls, trees or people. Judge it at eye level.
- At most 10 % slower, on PC and phone. Animals load after the world can be walked in, under 6 MB a world.
- Shared menu, colours and prompts. No cards over the screen, no new pages, no numbers for trust, no coins. Nothing that is there today is removed. Calm mode holds for everything new.
- Mark's worlds (Lyra, Infinite Dream, Skysea, Masterworks) stay as they are; section 13 holds ideas only.
- Sounds quiet, by distance, and off when the player's sound is off.

### Done
- `app/scripts/assets/animal-bodies.mjs` makes 17 finished, packed bodies, 3.4 MB together: hen, hen-white, rooster, drake, duck, goose, pig, sheep, goat, cow, cow-black, donkey, horse, dog, deer, fox, bear. Sources are pinned by commit and SHA-256 in `animal-bodies.sha.json`. It is run by hand, and only when a body changes: it fetches about 150 MB of sources.
- Clips: Idle, Idle_2, Walk, Run, Eating, Lie, Sleep, Call (`Call`: not the deer); the dog also has Sit. The fox has Idle, Idle_2, Walk, Trot, Run, Sit, Sleep, Bow. The bear has Idle, Idle_2, Walk, Run, Sit, Sleep, Scratch.
- In each Rocketbox body `asset.extras` holds `pace` and `run` (metres a second at which the clip's feet stand still on the ground) and `height` in metres. Play the clip at speed / pace. Fox and bear carry no such numbers yet: measure them.
- Foot misses at most 1.2 % of the leg on walk and run. Looked at on a contact sheet, not yet in the game.
- `rocketbox-animals.mjs` learned running, lying, sleeping, sitting, calling and two-legged birds. The village's cow, donkey and dog were compared and come out byte for byte as before.
- The finished files are in the map's repository, branch `duet/M4-animals`, `twin/assets/animals/`, with their licences.

**Nothing in either game loads any of this yet. No kit, no list, no test exists yet.**

### Decided
- Worlds' CI refuses committed `.glb` files. So the bodies live in the map, and Worlds fetches them by pinned commit and hash, as `build-life-kit.mjs` does with `horse-ridden.glb`.
- The files are packed: the loader needs `setMeshoptDecoder(MeshoptDecoder)` from `three/addons/libs/meshopt_decoder.module.js`. The map does not use it yet.
- The kit's plane is x east, y north, heading as the map's yaw. Rocketbox bodies look along +z, so `rotation.y = heading + Math.PI`.
- Skeleton every frame to 25 m, ten times a second to 70 m, frozen to 160 m, not drawn beyond. This is simpler than the far bodies of section 6; build those only if the measuring asks for it.
- Shadows are soft discs on the ground in one instanced mesh. The map redraws its real shadows only when told to, so moving animals cannot use them.
- Young ones are a smaller body with a bigger head bone. Chicks are `hen-white` tinted yellow. Rabbit, squirrel, owl and turtles are made in code.
- One button offers first what has not been done in this part of the day, then stroking.
- Flying: `fly()` in `app/src/avatar-pack/sky.ts` already takes the land as its `air` argument (floor, sea, roof, far, sink). Move its rules into a plain `.mjs` and let `sky.ts` re-export them with types, so that the map can use the same file. Do not write a second flying system.

### Hooks in the map, `twin/index.html` (line numbers of 5164024, search for the words)
| What | Where |
|---|---|
| nobody walks through an animal | `blocked()`, beside `horses?.solid(x,y)`, about 1268 |
| the use button | `else if (horses?.near) horses.ride()`, about 1428 |
| every frame | `horses?.step(dt, walkPos.x, walkPos.y, ...)`, about 1654 |
| making them, after the world is up | the import of `./world/horses.mjs`, about 1970; `prepare` with `day.adoptAll` |
| the offer on the screen | `up.game.hud`, `h.act = {icon, name, run}`, about 1994 |
| first light (6.0) and night (22.0) | `HOURS` and `setHour` in `twin/daylight.mjs`; there is no handling of a sun below the horizon yet |
| found creatures | `foundPage()` in `twin/menu-map.mjs` |

`twin/world/horses.mjs` is the pattern to follow.

### Next, in this order
1. `app/src/animals/`: `kinds`, `day`, `herd`, `trust` as plain files without a picture, each with tests.
2. `body.mjs` and `index.mjs`, the fingerprint copy to the map, an adapter `twin/world/creatures.mjs` and the list `twin/data/animals.json`, with hens, dog and deer only. Look at it at eye level, PC and phone size. Frame times before and after.
3. The whole farm, fences, their day, the acts and trust; then the wild animals.
4. First light, night and resting on the map.
5. The flying animals, then the great creatures and small surprises; the Sanctuary's fire fox.
6. Found page, sounds, credits in both games.
7. Films, pictures, all old tests, `docs/tasks/done/M4.md` with a separate "Spoilers" section, and the line of station 4 in `PIPELINE.md`.

### Missing
- Cat: its head turns wrongly with the fox's clips, it needs its own poses (and its maker David Revoy named, CC-BY).
- Antlers for the buck and the stag; the code-made small animals; the great creatures' bodies except the dragon and the eagle.
- Every sound.
- Any measuring in the game. The animals' counts are wishes until then.
