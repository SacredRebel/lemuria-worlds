# M2: one home, all movements everywhere, and the Sanctuary as a living city

Written 28 December 2026 by the architect, for Claude Duet. It follows M1 and replaces "what is next" in every older task file.

## The goal, in Paul's words
- "This one is the official repo where everything needs to happen and everything needs to go." (lemuria-worlds)
- "Black Mountain is just an integration into the Lemuria one." "I don't want to develop on both simultaneously."
- The Sanctuary is "the Lemuria home and check-in": "imagine like a real Lemurian headquarter city with doors to many worlds". It is "the first map users will land into".
- "make it like the starting image that Mark had … if you press on continue here, the menus just disappear and you keep walking."
- "really those nice rounded pillar style temple structures, and then with that crystal in the middle floating around", "nice stone paths with a nice creek through the middle".
- "make everything walkable, and every structure should be easy to access … just like a clean map."

Target picture: `M2-target.webp`. Plan: `M2-city-plan.svg`. Both are beside this file.

## Rules
- **Repositories.** `lemuria-worlds` is the game: entrance, menu, characters, movement, keepers, portals, every world. `black-mountain-spatial` holds only the land, buildings and map of Black Mountain. Its copies of the menu kit and movement kit are made from Worlds by script and never edited there. Change the map repository only for step A and for those copies.
- **Mark's work.** His worlds, characters, looks and layouts stay 100% (Lyra, Infinite Dream, Masterworks, the Signature estate). His own characters keep their own way of moving. Never push to his branches. Nothing of his is dropped.
- **Nothing is removed.** The Sanctuary's gardens, four gates, five portals, four districts, lessons, seats, orchard, guide and saved progress all keep working, with the same ids and the same save. They get a better place and a better look.
- **Polish, not a redesign** of the menu. Same parts, same look.
- **Not allowed:** publishing, merging to `main`, force-push, database, multiplayer switches, sign-in, tokens, wallets, payments. New packages or files from the internet only with the size and only when Paul has said yes in the chat. Until then use what the repository has and mark the place where better material will go.
- Every change is judged on screen, at eye level, on PC and phone. Nothing floats, nothing sinks.
- Black Mountain stays marked as a proposal. No invented facts about land, buildings or money.
- Save usage: reading, clip checks and test runs to Sonnet 5.6 subagents, three at a time at most.

## Where
| Repository | Branch | Starts from |
|---|---|---|
| lemuria-worlds | **`duet/M2-sanctuary`** (exists, this file is in it) | `duet/M1-movement` ba45eada plus the full movement package |
| black-mountain-spatial | continue on `duet/G-M1-movement` | 75e9b04 |

Fetch first. Add the branch to `ci.yml`, `menu.yml`, `movement.yml`. Push after every finished part. Keep `docs/tasks/done/M2.md` current: what is done, pictures, numbers, decisions, what is not good yet.

Order: **A, B, C, then D to F.** If one step is blocked, write it down and do the next.

## A. One home
Found today:
- Two front doors that look alike: Worlds "Begin" arrives in Living Earth, the map "Begin" arrives on the land.
- Worlds lists eleven places (`GameShell.tsx` WORLDS), the map only five (`twin/data/portals.v1.json`).
- The menu kit is the same file set in both (good), but the pages inside are built twice, and settings are kept separately because the addresses differ (`lemuria-…` and `bmr-…` keys).
- Character and text size travel across. Keys, sound, graphics, last place and way of moving do not.
- Worlds has its own older Black Mountain page with its own copy of the plan data.

Do:
1. **Begin lands in the Sanctuary.** `enterPlan` in `game/start-game.ts` starts new players there, no longer in Living Earth. For someone who has played: "Continue" walks on in the Sanctuary, and a second sign offers the last world by name. Direct links to any world keep working.
2. **One list of worlds,** in Worlds. The map reads a copy made by script. A test fails when they differ.
3. **One address, as a test first.** Serve the map under `worlds.lemuria.life/black-mountain/…` through `vercel.json`, before the catch-all rule. The map uses `../docs` and `../models`, so its whole root has to go through, not only `/twin`. Then both share one storage: settings, keys, sound, look and way of moving are known everywhere. Move the old `bmr-…` values over once, never overwriting newer ones. The old map address, the welcome link (`/welcome/…`) and the arrival film must work exactly as now. Prove it on a local proxy. If it costs loading time or breaks something, keep the two addresses, carry those settings in the hand-over as the character is today, and write down why.
4. **The way through the portal, both ways, proven in a real browser:** menu to map, map to menu, Sanctuary door to Black Mountain and back to the same door. Same character, same way of moving, no second start screen, no page in between. My own test could not find the Black Mountain arch by keyboard and Tab did not open the map's menu from its start screen: check both.
5. Correct both READMEs: what each repository is, and the rule above. The Worlds one still says there is no app code.

## B. All movements, in every world
The branch carries the finished package: `assets/source/moves-2026-12-28` (README there), copied into the build by `build-moves.mjs`. See it at `/avatar?course&feel&real`, `/avatar?activities`, `/avatar?fly&beast=dragon|pegasus|unicorn|eagle`, and in the menu under Character, Way of moving.

Paul has chosen by eye. Do not choose again:
- **Walk `laf-b`, jog `rb`, run and sprint `sa`.** Recorded climbs `hi sh gr hu hr hc wc`, jumps and vaults `jr jh jg js jl jb jm vt vh up br rl bm`.
- **The earlier slide and ladder stay** (not `ld`, `sl`, `su`).
- The camera that reacts to walking and sprinting (`FEEL` in `camera.mjs`).
- Motion matching was tried and rejected.

Do:
1. Make these the standard in the kit (`real.mjs` and `FEEL` are still test switches, `REAL.on` is off, and the practice page loads the clips itself). Clean API, no second copy of the styles in `PracticeCourse.tsx`. Core clips load first, the rest when asked for.
2. Every world uses it: Sanctuary, Living Earth, Skysea, Lyra, Infinite Dream, Masterworks, Residences, Village, Seven Worlds and the map. Each world gives its real walls to `move`; in the Sanctuary the camera goes through the wooden gate today.
3. The player's way of moving is kept, travels to every world and is seen by others. Each of our own people gets a fitting one.
4. Activities where they belong: planting in gardens, tai chi and yoga on terraces, dance at the fire, wood and craft in the workshops, fishing and rowing at water. One action button, on PC and phone.
5. Flying: the four animals work in the test sky. Skysea first, then a flight round the Sanctuary.
6. The kit is the same in both repositories (`fingerprint.mjs <path to the map>`). Two tests stay red until that copy is made.
7. Credits for every source inside the game (the package's README has the exact lines).

## C. The menu, smooth
For this task the menu files are yours: `app/src/menu/*`, `game/new-menu/*`, and on the map `twin/menu-map.mjs`, `twin/play/input.mjs`.
1. Measure first: longest frame and time to first picture for opening, every tab, the wheel of worlds, closing. This PC without a graphics card, and a slowed phone profile.
2. Then fix what is slow. Goals: an answer to a press within 100 ms, no frame over 50 ms while something moves, only position and opacity animated, a movement can be interrupted, no jump when a picture arrives.
3. Phone: one hand, thumb zone, notch, landscape, nothing stuck after a tap. Test with real touch events.
4. Keyboard, mouse, touch and gamepad all reach every arch, and Esc always goes back one step.

## D. The Sanctuary city
**The first ten seconds are the most important thing in the whole task.** The start screen stands in the real, living scene: the player's own person from behind, under the old tree on the stone path, crystal ahead, in the framing of the target picture. Continue: the signs and title fade, the camera eases into the walking camera, the person walks on. No loading page, no cut. While the scene loads, Mark's picture stands there in the same framing and melts into it. Mark's picture is never deleted.

The plan (metres, north up, about 180 across; see the drawing):
- **Arrival, south.** Old tree, flowers, stone path 5 m wide, lily pool, the pillared market terrace on the left.
- **Crystal Temple, middle.** A plaza 40 m wide. In it an open round temple, 15 m across, twelve columns about 7 m high (the round temple in Tivoli has columns about half its width), steps and a ramp on four sides. Above it the great crystal, slowly turning, with its golden ring. It is seen from everywhere, so nobody gets lost.
- **Ten doors on a ring,** each in its own small round pillared temple, in the colour and spirit of its world. Any door is under 40 seconds on foot from the middle.
- **The creek** comes from the waterfalls in the north, round the middle, under bridges, down to the lily pool.
- **Gardens, fire circle, Cedar Lane, workshops, orchard** between the doors: today's places, moved with their ids.
- **Waterfall lookout, north,** with real height. Mountains stand behind.

Looks: warm white stone with age and moss, terracotta and wood from the present village, hanging green, teal cloth, gold, sun low from the left. Curves, not boxes. Lemuria is a myth: be free, but one family of shapes. Look at real round temples (Tivoli, Delphi, Vesta in Rome), pictures of Lemurian and elven garden cities, and Lyra's city for ideas. Use them as inspiration, do not copy anybody's design, and do not change Lyra.

Walkable everywhere:
- Every building can be entered and every terrace reached. Ramps beside stairs, no dead ends, nowhere to get stuck.
- A test walks from arrival to every door, garden, seat and lookout and back, on foot, on PC and phone size.
- The map in the menu shows the same plan and can guide you to each place.

How to build it, in this order, a picture after each from the same six standpoints:
1. Plain shapes with the right sizes. Walk it. Fix the plan now.
2. **The arrival view finished to the target, with one door (Living Earth) working from beginning to end.** Put side-by-side pictures with the target in the report. This is what Paul judges first. Then go on without waiting.
3. Light and sky, then stone, then plants and water, then small detail.

Few pieces used many times: one column in three heights, one arch, one dome, steps, balustrade, paving, planter, vine. Drawn as instances, so a whole city stays light.

Budgets to prove, not to promise: this PC has no graphics card and runs the Sanctuary at 60 pictures a second today; do not go under 50. Phone at least 30. First walkable picture no later than today plus one second, the rest arrives while you walk. Quality setting low, middle, high. No moving shadows on far things, no heavy effects on low.

### Tools, checked in Paul's library (Tools-skills) on 28 December
| Job | Tool |
|---|---|
| Already in the project | three.js, drei, postprocessing, rapier, recast (walking paths), glTF-Transform, meshoptimizer, ktx2-encoder |
| Building the stone kit | Blender 5.2 on Paul's PC, or code like `rebuild-sanctuary-kit.mjs` |
| Old tree, cypresses, bushes | EZ-Tree (MIT) |
| Grass and flowers near the path | FluffyGrass (MIT), or our own wind and foliage |
| Many equal pieces, with distance steps | instanced-mesh by agargaro (MIT), only if three's own is not enough |
| Pool and creek | Living Earth's and Skysea's own water first, threejs-water (BSD) as the reference |
| Soft dark corners | baked into the pieces; N8AO only on high |
| Stone, moss, plaster, sky | Poly Haven and ambientCG, both CC0 |
| Method | Three.js Game Skills, Threejs-Awesome-Graphics-Agent-Skills, dream-loop (compare with the target picture) |
| Reading | `workflows/game-realism.md`, `playbooks/notes/plain-to-realistic-blueprint.md`, `cherry-blossom-valley-ladder.md` in Tools-skills |

Read through GitHub, do not clone the library. Paid generators are not needed: this is architecture and repeats well.

## E. Keepers and doors
Every door has a keeper: one of our own people with a dress, a way of moving and an activity that fit the world. You meet the keeper, hear in three short lines what waits behind, do one small thing, and the keeper opens the door with a gesture and light. Each world is opened differently:

| Door | Keeper, way of moving | To open it |
|---|---|---|
| Living Earth | Gardener, calm | Plant a seed in the Sanctuary garden and water it (the existing garden) |
| Black Mountain | Ranger with a horse, big steps | Ride once round the path; hear that the land is a proposal |
| Skysea | Wind reader, dreamer | Fly the eagle through three rings round the crystal |
| Lyra | Star guide, graceful | Repeat four slow movements after the keeper |
| Infinite Dream | Dreamer, on tiptoe | Sit by the pool and breathe with the light |
| Seven Worlds | Wayfinder, proud | Find the seven signs hidden in the city |
| Masterworks | Master builder, thinker | Bring the last three stones to an arch |
| Sacred Collection | Geometer, balancing | Walk the flower of life on the floor |
| Residences | Host, cool shoulders | Light the lanterns of the terrace |
| Future Earth | A keeper who says it is still being shaped | Opens at once, exactly today's page. Paul and Mark decide what it becomes. Do not invent it |

- The Guide at the start explains it in one sentence and leads to the first door. The first world opens within three minutes.
- **After opening,** the world is in the menu and can be reached from anywhere. A closed one shows as a quiet arch with "Its keeper waits in the Sanctuary" and "Walk me there".
- **Nobody is locked out:** whoever has been in a world before has it open. A direct link always works and counts as opened. A gift link is never stopped. In calm mode, or without fast hands, the keeper offers a gentle way.
- Kept on the device in one small versioned record beside the existing progress, joined only by adding, never lost. Do not change the account save or its strict format: prepare a note on what would be needed, that is Paul's own decision.
- Words are short, warm, plain. No long cards. Conversation in the style that exists.

## F. A living place
1. People with a day: morning tai chi on the terrace, planting, market, workshop, music and dance at the fire in the evening. About twelve near you, simple figures farther off. They walk on real paths, greet you and can be joined with one button.
2. Fire circle with the real calendar: full moon, solstices, New Year. No date shown that is not computed.
3. Birds, butterflies, water sound, steps on stone. The horse at the ranger's door.

Mark's branch `worlds/L86-05-citizen-intelligence-review` has a careful beginning for people who work and teach (`citizen-intelligence.mjs`). Read it and build on it instead of writing a second one.

## G. Bringing Mark's newest work together
His branches L84-01, L85-01, `l85-procedural-pbr-world-engine`, L86-05 and L86-06 all start from today's main and meet yours in the same thirteen files (among them `person-body.ts`, `GameShell.tsx`, `KitPlay.tsx`, `SanctuaryJourney.tsx`, `MasterworkView.tsx`, `lyra/game.ts`, `skysea/game.ts`, `ci.yml`). Your movement goes first, his work goes on top of it. After B, try the merge on a branch of your own (`duet/M2-with-mark`), keep both sides' meaning in every one of the thirteen, and list what you decided. Do not merge to main.

## Finished means
- [ ] Begin and Continue go from the start screen into walking in the Sanctuary without a cut, PC and phone. Film.
- [ ] Six standpoint pictures beside the target; the arrival clearly belongs to the same place.
- [ ] Every place reached on foot by the test, both sizes. Nothing floats, no camera inside a wall.
- [ ] Ten keepers, ten ways to open, each done once from start to end in a browser. Old player, new player, direct link and gift link checked.
- [ ] Portal to Black Mountain and back, same person, settings and way of moving.
- [ ] Chosen walk, run, sprint, jump and climb in every world and on the map; foot slide measured with M1's tool.
- [ ] Menu numbers before and after. Pictures a second before and after, in every world.
- [ ] All old tests green, or named with the reason. Mark's worlds look the same: pictures before and after.
