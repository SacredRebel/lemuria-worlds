# The one list

Paul's order of 31 December 2026, for everybody who works on the game. Every new start begins here: read this page, go on at the first open line.
Prompts 174 (Sanctuary), 176 (animals), 177 (living worlds) and 178 (powers, land, one game) keep their details; where they disagree about order, this page counts.

**Where to pick up:** the line marked `->`.

**Two lists of worlds, and no third.** `assets/world-registry.v1.json` leads on which worlds exist, and no world may ever vanish from it. `app/src/menu/worlds.mjs`
says what the menu shows and how. `tests/world-registry.test.ts` holds them together: every world of the menu stands in the registry, every world
marked live has an address that works. A new world gets its line in both, in the same commit.

## How we work

- One line of work: `duet/game`, in lemuria-worlds and in black-mountain-spatial. Each station has its own branch from it and comes back when its checks are green. The shared branch is never left broken.
- Commit and push after every finished piece. No push to `main`, no force-push, no push to Mark's branches. At most one open pull request.
- After each station: pictures and a short film, frame times before and after (the worst pictures, not the average), three lines for Paul with the address to open. Then go on.
- `rooms/`, `app/src/multiplayer/`, `app/scripts/live/` and `.github/workflows/live.yml` belong to `worlds/multiplayer`. Only the joins of stations 1 and 2b may bring changes there.
- Shared decisions (powers, land, animals, satchel, trades) each have one pure rule file: state, wish, who, where, time and chance go in; the new state or a refusal with its reason comes out. See `docs/design/shared-things.md` and `app/src/multiplayer/shared/contract.ts` on `worlds/multiplayer`.
- From the library `SacredRebel/Tools-skills` take the technique, write it small, name the source. Nothing is installed. The exception is `playbooks/demos/npc-senses`: our own code, copy it with its test. three stays at 0.176.
- Kits that both games share are changed here and copied over: from `app/`, `node scripts/menu-fingerprint.mjs <map>` and `node scripts/movement/fingerprint.mjs <map>`.

Always: nothing that is there today goes away. Old saves keep working. Nothing floats, sinks or slides; judge at eye level. After station 2 a station may cost at most 10 percent of the frame time. Calm mode and fewer flashes hold for everything new. Black Mountain Ranch is a proposal and not owned. No secrets, e-mails or private links in the public repositories. Mark's worlds keep their look. No new animals or people in Living Earth and Future Earth for now.

## Stations

| | Station | Branch | Last commit |
|---|---|---|---|
| -> | **1. Join and make green** | `duet/game` | see below |
| [x] | **2. Speed before beauty**, open ends of M2, tag `duet-release-1` | `duet/game` | |
| [ ] | **2b. Mark's newest work** | `duet/J-mark` | |
| [ ] | **2c. Every move in every world** | `duet/S2c-moves` | |
| [ ] | **3. Make it look real** | `duet/S3-look` | |
| [ ] | **4. Animals, and flying in the real game** | `duet/S4-animals` | |
| [ ] | **5. Powers and land that changes** | `duet/S5-powers` | |
| [ ] | **6. Worlds that live** | `duet/S6-living` | |
| [ ] | **7. Powers in the worlds, the monastery, one game** | `duet/S7-one-game` | |
| [ ] | **8. Multiplayer, Mark's newest, the full walk** | `duet/S8-walk` | |

### 1. Join and make green

- [x] The city `duet/M2-sanctuary` b6d6637, the base
- [x] The red guard: the city's pictures are drawn in the build, the two animals fetched from their source. The guard is as strict as before
- [x] `arch/M3-all` 452e7ac: breathing, gym, yoga, tai chi and qigong, kung fu and karate, ninja, climbing, diving, swimming
- [x] `duet/T1-talking-faces` 3fd49fc
- [x] `duet/M5-M6-plan` 323bc23: the plans for stations 5 to 7
- [x] `duet/realism-rim-light` 2391ceb: corrected in station 3
- [x] `duet/M7-free-moves`, only f3e2e93: the switch for comparing at `/avatar?course` and `/avatar?activities`. The moves Paul chose stay the standard
- [x] The morning on the plaza: tai chi in seven movements and yoga, everybody in the same movement at the same moment, whoever joins too
- [x] The map's `duet/game` from `duet/G-M1-movement` (1055c81, the same branch as 75e9b04 with its last corrections) and `main`, with the same kit files as here
- [x] Older checks run again and repaired: start-game, new-menu, new-worlds, links, views, first-look, worlds, browser, media, one-home, account-save. Most still played the first Sanctuary at `/sanctuary`; it stands at `/sanctuary/village` now. One found a real fault: a body that leans into its turns circled round a waypoint for ever (`tests/steps-in-a-row.test.ts`)
- [x] Every practice move played at PC and phone size: `/avatar?activities`, `?moves`, `?course`, `?fly` (`scripts/practice-check.mjs`). The five gym machines of Poly Pizza cannot be fetched on the computer that builds here, so they were not looked at
- [x] One full green round: 3492d90, 50 parts on GitHub (ci 12, menu 29, movement 9), 1 January 2027

### 2. Speed before beauty

- [x] Weak machines start on light, quality steps down by itself, sharp slanting pictures off on light
- [x] Fewer pixels when slow, near things drawn first, one shadow light, no full-screen effects on light; soft shapes under everybody's feet instead of a second shadow (`city/feet.ts`)
- [x] Shaders built behind the start picture, and before a body joins
- [x] The worst pictures: same spots, PC and phone size, light and full, before and after. Goal reached: on light the city is quicker than Living Earth on the same machine

  Thousandths of a second for one picture on a computer without a graphics card, 32 views each, slowest / middle:

  | | before | after | Living Earth |
  |---|---|---|---|
  | PC 1366x768, light | 1760 / 1001 | 215 / 160 | 480 / 346 |
  | Phone 390x844, light | 611 / 420 | 240 / 81 | 522 / 270 |
  | PC 1366x768, full | 3848 / 2152 | 2131 / 1224 | |

- [x] Six standpoint pictures at eye level, old player and direct links (`scripts/ways-in-check.mjs`), Run and Jump in Seven Worlds, Masterworks, Residences and the Infinite Dream
- [x] No sliding feet: 14 people walking and running in the city, less than a millimetre a step at 30 and at 8 pictures a second
- [x] Gift link: open, hear who it is from, land on the map, keep the gift, on phone and PC size. Two faults repaired on the map: the name on the
  gift vanished while the land loaded behind it, and Enter did not always take the keyboard
- [x] Phone menu over the running city, processor slowed four times and no graphics card: one picture at rest 481 (over Living Earth it was
  738), 17 of 32 presses answer later than a tenth of a second (20 of 32), the slowest answer 0.23 s. After opening the map or the worlds
  the world behind still needs about a second for its last picture; a graphics chip should take that away (not tried here)
- [x] Everything ready for publishing, in both repositories: [RELEASE-1.md](RELEASE-1.md), with a copy that holds only the free movements (`duet/S2-release-free`)
- [ ] Tag `duet-release-1` in both repositories: on 16640fd, map 435608a. This computer may push branches but no tags (GitHub answers 403), so the
  architect sets both, the lines stand in [RELEASE-1.md](RELEASE-1.md). The copies to publish are green: c2dc006 (50 parts) and, on the map, d6c6525. Paul is asked

### 2b. Mark's newest work

- [x] Join `worlds/l85-procedural-pbr-world-engine` 8f461ca, then `worlds/L87-campaign-validation` 99d929b. His look wins in his places, our movement for how people move. Every decision goes into `docs/tasks/J-mark.md`
- [x] Do not join `worlds/L84-01-physical-fidelity` 0f00dd8: compare pictures and speed, say which is better
- [x] Read `worlds/L86-05-citizen-intelligence-review` f796d81 (for station 6) and `media/grok-production` 78954a8 (Alder's character)
- [x] His places before and after from the same views: exactly like his branch. Measure on light; lower his part only there if it must be
- It is his draft (`docs/releases/L85-01_ACCEPTANCE.md`): it stays on the work branch and out of every release until Paul says so
- Result: on `duet/J-mark`, 1,687 tests pass, his cameras equal to the dot. L85 is the better whole, L84-01 has the better light hall and is
  faster there. A tenth slower in Living Earth on a PC on light, nothing on a phone. Open: the built files of his two fantasy worlds

### The two worlds before the release

- [x] The Celestial Kingdom and The Lost Star Calendar joined as the architect publishes them (`arch/two-worlds-live` 0ec7204): his finished models and
  light beams, our movement, menu and city. Through both gates and back, with one step of the story kept: passes here
- [x] `main` has them since 6644782: joined once more (9b5230b). Only check files differed
- [x] The free set, found by its own round and by the movement thread: a woman's hands hung 16 cm under a ledge (now 3), the hands of the
  cartwheel went 14 cm into the floor (now 1). And Meditation in the city's menu asked for a move that does not exist

### After the release

- [ ] The Celestial Kingdom and The Lost Star Calendar get a shared room between two computers. Today they meet only between two windows of one
  browser. First agreed with Mark's agent, because `worlds/multiplayer` owns that

### 2c. Every move in every world (Paul's top wish, after `duet-release-1`, before station 3)

Add, never replace: whatever moves today stays and can still be chosen. The player chooses, until then the shared movement is used. A figure's
look, clothes, size and colours stay as its world made them.

- [ ] Menu, Character, Way of moving: on top of the 38 ways "As this world was made", a world's own first walking where it has one. Counts at once, everywhere, also after a reload
- [ ] Everywhere: walk, run, sprint, jump, land, crouch, turn, stop. Where the place offers it: climb, vault, ladder, rope, swim, dive, ride, fly. No new walls or lakes in Mark's worlds
- [ ] Activities start from the menu in every world one walks in, on the real ground, and end when the player moves. Gym equipment stays in its places
- [ ] A move that cannot look right on a robed figure is left out of that world's list, with the reason
- [ ] The table in `docs/MOVEMENT.md`: worlds down, moves across, each field works, not offered here (why) or open; also which moves the live site lacks
- [ ] One check through every world: three ways, walk, run, sprint, jump, one activity, stop, reload, same choice; no sliding, floating, sinking, on slopes and stairs too
- [ ] A test that fails when a way, a move or an activity disappears
- [ ] A short film per world, PC and phone size, old and new side by side; frame times before and after, at most 10 percent more; a moves file loads only when used
- Worlds: the city, the first Sanctuary, Living Earth, the Black Mountain map, Skysea, Lyra, Infinite Dream, Celestial Kingdom, Lost Star Calendar,
  Seven Worlds, Masterworks, Residences, Village, Estates, Resort, Drawn buildings, Sacred Collection; Future Earth only where one already walks

### The shared start of every world (`duet/M5-pipeline`)

- [x] `app/src/world-kit`: `joinWorld()` gives a world the whole movement from one line, for any figure; `WorldView` adds screen, hands, menu and camera
- [x] Each line of `assets/world-registry.v1.json` is the record of its world: `moves_by`, `figure`, and the parts it may have or not
- [x] `npm run new-world my-world "My world"`, a template, and [NEW-WORLD.md](../NEW-WORLD.md)
- [x] `npm run check:movement`: every world has its record and walks on the kit; the template walked up, down, over, through water, in four kinds of body; three worlds that must fail do fail
- [ ] Looked at on a screen: `/worlds/try/start`, PC and phone size
- The older worlds keep their own plugs for now. Station 2c brings climbing and the rest to them; whoever touches a plug next may put `joinWorld()` in its place
- [ ] The same start on the map, copied like the menu and the movement

### 3. Make it look real

Read first in `Tools-skills`: `handoffs/2026-12-28-realism-guide.md` and the notes realism-words-and-device-rules, realism-order-of-operations, lighting-and-colour-rules, scale-detail-and-wear, samurai-ride-twelve-words, character-movement-fifteen-words. One thing at a time, each with a switch, a before and after picture and its cost. The target is `docs/tasks/M2-target.webp`; name the three most fake things first.

- [ ] Light and depth: warm sun, cool shadows, far hills that fade into bluish air
- [ ] Dark clothes get sky and ground light until folds can be seen
- [ ] Rim light softer: from sky and sun only, nearly nothing from below. In the Sanctuary its strength is right
- [ ] Seen in the film of station 2: a tall flower pot between the view and the player hides the player for a moment. Living Earth melts such
  things away (`living-earth/kit/Fade.tsx`); use the same for the city
- [ ] The hills behind the city: size, colour, gaps, single trees
- [ ] Light through leaves, with `THROUGH` of Living Earth's `flora.ts`
- [ ] Small things where they belong; petals and leaves in the wind
- [ ] Hair, mane, robes and banners follow late: springs, as in `figure.mjs` (Robe) and andrewtdiz-anime-pilot. One person first
- [ ] Riding feels fast; one weather record (`air.ts`) for all our worlds; order of a storm from maxliebscher-allweatherjs
- [ ] Movement: knees give way when landing, leaning into turns, hands touch what they hold; thumbs on fists, too far forward on the bike, hips low in the plank, the dive that ends too suddenly
- [ ] Faces listen; the villagers get the six feelings
- [ ] Every action answers with a small sound, dust or drops
- Not: WebGPU, calculated oceans, volume clouds, full-screen mirrors, motion blur. Nothing in Lyra, Skysea, the Infinite Dream or the Masterworks; write suggestions for Mark

### 4. Animals (prompt 176)

- [ ] Animals on the Black Mountain map and in the Sanctuary, as prompt 176 says
- [ ] The four flying animals come into the real game with `avatar-pack/sky.ts` and `Skyride.tsx`, at the places and through the discoveries of 176 step D. No second flying system
- [ ] Computer: W, A, D, Space up, C down, Shift fast, F fire or light. Phone: the same as thumb buttons. The menu shows them
- [ ] On and off without a jump, no flying through houses or hills, soft landings on slopes, camera behind, no freezing. A creature that is not found yet stays a secret

### 5. Powers and land that changes (prompt 178, A and B)

Base: `M6-powers-and-moves.md`, `M6-powers.json`, `M6-land.md`.

- [ ] First the piece one can feel: dig a hole, plant a tree, water it with the water power, lift a stone beside it, climb out again
- [ ] The rest of A and B. Every battle effect becomes something peaceful; no names or figures from films

### 6. Worlds that live (prompt 177)

Base: `M5-worlds.md`, in its order. In Mark's worlds everything stands behind "Added life: on / off", and off is exactly his world.

- [ ] npc-senses in this order, each shown before the next: two keepers notice, greet, and greet differently the second time; they remember one kind thing and friends hear of it; they choose (rain, an empty jar) by bending the daily plan that exists; something small opens because of it; then everybody, and the animals' trust
- [ ] What a person remembers belongs to each player, stays on the device, stays small, can be cleared in Settings. People far away think rarely. Frame time with the whole city awake
- [ ] Practice belongs to people and places: tai chi and qigong on the terrace, yoga in the garden, breathing at the pool, the gym before dusk, kung fu in the monastery
- All lines are written by us. No language model speaks in the game

### 7. Powers in the worlds, the monastery, one game (prompt 178, C to E)

- [ ] Lyra's seven powers, the second lessons in the Dream, the Mountain monastery, every button in every menu, "who holds what" in both READMEs
- [ ] `docs/design/world-pipeline.md` also carries the look: light, haze, weather, leaves, springs, sounds, faces, levels

### 8. Multiplayer, Mark's newest, the full walk

- [ ] Join `worlds/multiplayer` once Paul's side says that it is tested. Online play stays closed on the live sites
- [ ] The room of the Community Circle is reached only in the first Sanctuary (`/sanctuary/village`): it needs its place in the city
- [ ] New branches of Mark since 2b
- [ ] The whole game played like a new player, PC and phone size; every place that confuses, floats, slides, blinks or stops is written down and repaired
- [ ] One film of three minutes

After this list: the character creator (prompt 181). Not now.

### One continuous game (branch `duet/S-one-game`, both repositories)

`docs/tasks/ONE-GAME.md`: the way of a new player, what was mended on it, and Paul's choice: free, with a guide. Built: Elowen names one
good next door at every homecoming, and the Black Mountain map goes by the same doors (`menu/doors.mjs`). Tested in numbers, not seen on a
screen yet.

## Only Paul decides

Publishing (an older yes covers at most `duet-release-1`, never Mark's drafts). Which set of movements goes live. Jumping that feels different. Online rooms, voice, payments, tokens, the database. New packages, any download over 50 MB. Which of Mark's two temples and estates stays. One land out of Living Earth and the map.

Questions that wait for him:

1. After station 2: may `duet-release-1` go live?
2. Later, no longer for this release, which goes out with the free movements only: the walk, run, jumps and vaults he chose come from Ubisoft's LAFAN1 (non-commercial, changed versions may not be passed on), some dances and climbs from Mixamo (the files may not be given away). The free set stands beside them. `docs/MOVES-SOURCES.md` has the whole picture.

## Where the practice moves come from

| Moves | Source | Licence |
|---|---|---|
| Karate, kata, sword, flips, cartwheel, ninja roll, several gym and climbing moves | Carnegie Mellon University, mocap.cs.cmu.edu | free for any use, with its credit line |
| Tai chi, qigong, yoga, breathing, ninja sneaking, most gym exercises | posed in code (`scripts/movement/martial-poses.mjs`, `scripts/gym`, `movement/breath.mjs`) | our own |
| Gym equipment | poly.pizza, fetched by the build and checked by hash | CC0 and CC BY 3.0, authors in `assets/LICENSES.md` |

**Easy to leave out:** the Ubisoft and Mixamo files are the names in `APART` of `src/movement/real.mjs`, `real/`, `ways/laf-b|rb|sa|mx-*` in `assets/source/moves-2026-12-28`. `STANDARD = 'free'` in `real.mjs` makes the game play without them; `docs/MOVES-SOURCES.md` says how the files leave the repository. A release goes to `main` as one squashed commit, so that `main` never holds what was taken out.
