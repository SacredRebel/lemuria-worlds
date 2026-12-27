# M1: one way of moving, in every world

Written 27 December 2026 by the architect, for Claude Duet. **This is Paul's total priority.** It comes before every other open task.

## The goal, in Paul's words
"the character needs to move perfectly in perfect animated movements, and second to this, consistent in all the worlds"
"extremely smooth and realistic and also easy flowing and working"
"almost like Assassin's Creed type of movement style or Horizon Zero Dawn type of movement style"
"a full package of movements, even if we don't use them for now, but should be easy to access later on in games and new worlds"
"it needs to be the standard for character movement"

## How you work
- **Keep going until every step below is done.** Paul is away. Do not stop to ask and do not wait between steps. When something is unclear, take the option that is easiest to undo, write it under "Decisions" in your report, and go on.
- If one step is blocked, write down why and do the next one. Come back to it later.
- **Commit and push to your own branch after every finished part**, so nothing is lost.
- **Save usage.** Give reading, clip checks, converting and repeated test runs to Sonnet 5.6 subagents, three at a time at most. Plan, build the core and judge how it looks yourself.
- Ready-made first: use the free code and clips named here and write as little new code as you can. Keep the licence text of everything you copy.

**Allowed by Paul:** the downloads in this file, about 61 MB together. Any other download: write it down with its size, do not load it, work around it.

**Not allowed, whatever happens:** publishing or merging to `main`, force-pushing, pushing to Mark's branches, database, multiplayer switches, sign-in, tokens, wallets, payments. Everything stays on your branches until Paul has played it.

## Where
| Repository | Branch | Starts from |
|---|---|---|
| `SacredRebel/lemuria-worlds` | **`duet/M1-movement`** (exists, this file is in it) | main cbe6fa82 |
| `SacredRebel/black-mountain-spatial` | make **`duet/G-M1-movement`** | main 1811c890 |

Run `git fetch` first. If `main` has moved, merge it into your branch. Add your Worlds branch to the lists in `.github/workflows/ci.yml` and `menu.yml`. On the map, `duet/G*` branches run only the short tests; put `[whole]` in the last commit's message for the full round. A newer commit on a `duet/` branch stops the round of the older one.

Known red on main before you start: `checks (browser)` in Worlds, "The guide did not reach Cedar Lane". Do not count it as yours, and do not hide it.

## What is wrong today, measured on the live sites

| Place | Walk / run m/s | Standing foot slides, walking | Running | Jump |
|---|---|---|---|---|
| Black Mountain map | 1.6 / 3.6, sprint 7 | **2 cm a second** | not measured | 0.74 m |
| Sanctuary village | 2.2 / 4.6 | 42 to 52 cm | **125 cm** | 0.37 m |
| Living Earth | 4.4, up to 7.4 | 49 to 82 cm | 77 to 93 cm | 0.46 m |
| Residences | 2.2 / 4.6 | 41 cm | not measured | **none** |
| Lyra | 2.6 / 6.2 | 21 to 24 cm | 22 to 24 cm | 0.94 m |
| Practice course (`PersonBody`) | 1.5 / 4.6 | 14 cm | **23 cm** | 0.49 m |

Infinite Dream (3.4 / 6.6) and Sky Sea (3.3 / 6.4) draw their own figures; their feet were filmed, not measured.

Causes, in order of weight:
1. **Ten different on-foot movers**, each with its own speeds. Mark's branches add two more (`worlds/celestial/game.ts`, `worlds/star-calendar/game.ts`).
2. **`avatar-pack/HumanModel.tsx`, `kitStep`:** the usual speeds (2.2, 4.4, 4.6) lie between two clips (walk 1.35, jog 3.1, run 5.6), so two gaits are always mixed. Each clip is sped up on its own (0.5 to 1.8) and the left and right foot of the two clips do not line up. This is the "stick" look.
3. **We already own a better body.** `avatar-pack/person-body.ts` has one step rate for all clips, foot offset (`gait.ts`, `stride.ts`), feet planted on the ground, look and lean (`body-layer.ts`). Only villagers, other players and the practice course use it. No player does.
4. No start, stop or turn motion. `walkStop`, `runStop`, `turnLeft`, `turnRight` are in our kit and no player ever plays them.
5. Full speed or standstill at once in Lyra, the Dream and Masterworks. The body turns 11 to 16 radians a second without a turn motion.
6. Shared rooms move in whole steps (`future-earth/GlobalWorldWalk.tsx`).
7. Living Earth swaps between two walkers (ecctrl and `movement.ts`) on slow frames.

## The standard: one kit
One folder, plain JavaScript modules on top of three.js, no React and no physics engine inside, **the same files in both repositories**, checked by a fingerprint like `app/src/menu` and `twin/menu`. Suggested place: `app/src/movement/` and `twin/movement/`. Mind the versions: Worlds has three 0.176 and React 18, the map three 0.170 from a link and no build step. No React upgrade.

| Part | Take it from |
|---|---|
| Mover: speed, jump, late and early jump, landing | the map's `twin/play/move.mjs`, `tuning.mjs`, `walk-motion.mjs`. Paul says the map feels closest |
| Body: blending, foot planting, look, reach | `person-body.ts`, `body-layer.ts`, `gait.ts`, `stride.ts` |
| Steps locked to the ground actually covered | the map's `twin/walk-clips.mjs` (`measure`, `mix`) |
| Soft change from one move to the next | inertialization from [orangeduck/Motion-Matching](https://github.com/orangeduck/Motion-Matching) `spring.h` (MIT): play only the new clip and let the difference fade, half-life about 0.1 s. Instead of `fadeIn` and `fadeOut` |
| Lean into a run, quick change of direction | [Kinema](https://github.com/2600th/Kinema) `character/runLean.ts`, `AnimationController.ts` (MIT); [BVHEcctrl](https://github.com/pmndrs/BVHEcctrl) speeding up and braking (MIT) |
| Camera | one camera with one feel; never inside a wall or the ground |

**A world hands in only:** `ground(x, z, fromY)` for more than one floor, `move(from, delta)` for walls (the type `Go` in `courtyard-motion.ts` is already this), its edges, scale, water depth, what can be climbed, and spawn point. Everything else comes from the kit.

**One set of numbers everywhere**, in one table. Start with walk 1.6, run 3.6, sprint 7, jump 0.75 m, late jump 0.12 s, early jump 0.14 s. If a shipped clip looks better at a slightly different speed, change the number in the table, never in a world. Keys, gamepad and thumb behave the same: gentle push walks, full push runs, Shift or the button sprints.

**Must keep working:** saves (Living Earth reads `sim.current.walker.body {x,y,z,yaw,vx,vz}`; Lyra `save.at`), multiplayer messages (`company.move`, `company.pose`, `tell()`, `useSocialWorld` which checks whole steps, the map's `walkPos` and `yaw`), and the `canvas.dataset.rendered*` values that tests read. Keep the formats; feed them from the kit. On loading, set the body on the ground.

## The clips
**1. Start, stop and turn: Microsoft Rocketbox** (MIT), commit `0943055db6ec570bcef9f2c8b41c9e5467c808f9`, about 34 MB for both sexes. Add to `RPLAN` in `app/scripts/assets/rocketbox-clips.mjs`; the converter, the hash check and the retargeting are already there.
- folder `XY`: `walk_start`, `run_start`, `walk_to_run`, `run_to_walk`
- folder `TURN`: `turn_left_…` and `turn_right_…` 60, 120, 180, and 60, 120, 180 `_to_walk` (90 is in already and has no `_to_walk`)
- Turn clips carry their turning in the hips. Move that turn onto the character; the retargeter does not do it yet.

**Try `walk_start`, `walk_stop` and `turn_left_180` on one body first.** If they do not join our walk cleanly, start them on the matching foot or shorten them. If that fails too, make the start with the soft change above and go on.

**2. The full library: [Mesh2Motion](https://github.com/Mesh2Motion/mesh2motion-app)** (clips CC0, see `LICENSE-CC0.MD`), commit `342da14956893dab0d2a4687588c2ce09f423e01`.
- People: `static/assets/human/animations/*.glb`, 249 moves and a `rest-pose`, 16 MB
- Animals: `static/assets/{horse,fox,bird,shark,snake,spider,dragon,kaiju}/animations/*.glb`, 92 moves, 5 MB
- Quick look before you load anything: `static/animpreviews/human/dark_<Name>.mp4`, a few KB each

**No binaries in Git.** `ci.yml` refuses them. Fetch by commit and hash at build, like `build-motion-kit.mjs` and `quaternius-clips.mjs`.

**For comparison only: [three-player-controller](https://github.com/hh-hang/three-player-controller)** 0.6.3 (MIT) with `three-mesh-bvh`, about 6 MB. As a development dependency of the practice course. It must not reach the players' download.

Already checked and left out: ecctrl 2 (needs React 19), nara-motion (flat ground only), ai4anim-webgpu and LAFAN1 (non-commercial), the Ready Player Me library, `doppl3r/kinematic-character-controller-example` and `IK-test` (no licence, do not copy).

## The steps

### 1. The kit on the practice course
`/avatar?course` (`avatar-pack/MovementCourse.tsx`, `window.__course`). Add steep and gentle slopes, stairs up and down, a narrow door, a low wall, a gap, water. Same person on two movers with a switch on the screen: **our kit** and **three-player-controller**. Playable with keys and thumb. Measure both, take the better one, write down why, **leave the switch in** so that Paul can compare them himself, and go on. Climbing onto the low wall (`climbup-1m-rm`) is part of this step.

### 2. The movement library
- All moves on our skeleton, for both sexes. One list with name, group, loop or once, speed, source and licence, and whether it needs a thing in the hand. Doubles: keep the better one.
- A world asks by name: `play('climb-wall')`. A new move is one file and one line in the list.
- **A move loads only when it is used.** Measure the first load of a world before and after; it must not grow.
- A page to look at every move: search, groups, any of our people. Put it beside the wardrobe and the course under `/avatar`, not as a new page in the menu.
- Look at **every** clip on one man and one woman: feet, hands through the body, twisted arms, wrong direction. Mark each one `good`, `fix` or `off`. Worlds may use only `good`. Fix the ones the steps below need.
- Group "fighting" is `off`. Lemuria has no combat.

### 3. The climbing park, on the course
Wall, two ledges, ladder, pole, rope, beam, slide, wall run, roll after a high fall, swimming, gliding.
- Finding and grabbing a ledge, vaulting, jumping to the next ledge: carry over the logic of [Dynamic-Parkour-System](https://github.com/knela96/Dynamic-Parkour-System) (`ClimbController.cs`, `DetectionCharacterController.cs`, `VaultingController.cs`, `JumpPredictionController.cs`) and [Traverser](https://github.com/AitorSimona/Traverser) (`TraverserClimbingAbility.cs`, `TraverserParkourAbility.cs`). Both MIT, both C# for Unity. Do not take their animations.
- Ladder and rope: Kinema `LadderMode.ts`, `RopeMode.ts`, `ladderClimb.ts`. They sit on Rapier; take the logic.
- **One action button** that does what fits the place in front: vault, climb, ladder, rope, dive. It shows the word for the move. Same with the thumb.
- Hands and feet lie on the real edge. Nothing floats, nothing goes through.
- No free clip exists for moving sideways on a ledge or jumping from ledge to ledge. Build them from `ledge-hang` with hands moving in turn. If it does not look good, leave it `fix` and say so.
- Flow counts most: run, vault, grab, pull up, keep running, without a stop between.
- Only marked things can be climbed, so that nobody leaves a world.

### 4. The worlds, one at a time, one commit each
1. **Sanctuary village, courtyard, Future Earth, Black Mountain gate, Seven Worlds, DraftWalk** (`sanctuary-locomotion.ts`, `courtyard-motion.ts`, `GlobalWorldWalk.tsx`, `builder/DraftWalk.tsx`). Shared rooms: smooth on the screen, whole steps to the server as before.
2. **Residences** (`residence-walk.ts`, `mesh-walk.ts`): with a jump. **Masterworks** (`walk-grid.ts`): first person, same speeds, smooth start and stop.
3. **Living Earth** (`movement.ts`, `KitPlay.tsx`, `world-walk.ts`): one mover, no swapping. Then riding with `mount-idle`, getting on and off, swimming.
4. **The Black Mountain map** (`twin/`): the new body and moves on its own mover. Its other players are capsules; give them a body only if frames allow. It runs at 35 to 39 frames a second on Paul's PC with stutters over 130 ms; find out where they come from, and do not make it slower.
5. **Lyra** (`worlds/lyra/game.ts`, `beings.ts`): speeding up, braking, blending. Ten peoples, wings and tails: watch each one. `game.ts` cuts a frame at 0.05 s, which makes him slow on slow machines.
6. **Infinite Dream** (`dream.ts`, `leap.ts`) and **Sky Sea** (`worlds/skysea/game.ts`): kit mover, speeds and camera. The robe answers to speed, turning, jump and landing. In the Dream the camera passes through a big root while running; fix the camera, not the root.
7. **Other players and villagers** (`RemotePlayers.tsx`, `RemoteTraveler.tsx`, `Life.tsx`): same body, smooth between messages.
8. **Mark's next worlds:** do not touch his branches. Write one page, `docs/MOVEMENT.md`: how a world joins the kit in about twenty lines, how to add a move, how to mark something climbable. Celestial and Star Calendar follow it once they are merged.

After each world: remove its old mover from use, but **keep the old file** until Paul has said yes to that world. Put a switch `?walker=old` in the address so he can compare.

At the end add a test that fails when a world brings its own walker.

## Mark's worlds keep their look, 100%
In Lyra, Infinite Dream and Sky Sea nothing changes in looks: bodies, robes, colours, light, buildings, buttons, menu layouts. Only how they move. Take the same pictures before and after. Do not remove any content anywhere. The private guest character (`own-moves.ts`) keeps its body and clothes and gets the same moves.

Leave alone: `app/src/menu`, `twin/menu` and `twin/play/input.mjs`, unless the action button needs a line there; then make it its own small commit and name it in the report.

## How to test
```
cd app
node scripts/movement/measure.mjs village https://worlds.lemuria.life/sanctuary
python3 scripts/movement/read.py village
```
Real keys, reads the player's own skeleton, and says speeds, reaction, foot sliding, stops, jump and frames. `film` as a third word also saves the pictures. The other places: `/worlds/living-earth`, `/worlds/lyra`, `/worlds/infinite-dream`, `/worlds/skysea`, `/worlds/residences/residence-01-oak-court`, and for the map https://black-mountain-spatial.vercel.app/twin/ with `TURN=0,0,180`. Course: `/avatar?course&crowd=0`. Its slide number contains some natural rolling of the foot, so compare before and after, and use the course's own check for the strict limit (`npm run check:people`, step "a sole that carries weight stays put"). Playwright is not in `package.json`; install it the way `ci.yml` does.

**Good enough means:**

| | Limit |
|---|---|
| Foot that carries weight | under 2 cm a step, at every speed, on flat, slope and stairs |
| Key to first movement | within 0.1 s |
| Stop | from a walk within 0.3 m, from a run within 1 m, with a real stopping motion |
| Between two moves | no jump of an arm or leg from one frame to the next |
| Turn round on the spot | 0.6 to 1 s, feet step, no spinning statue |
| Speeds, jump and controls | the same in every world |
| Frames | no world slower than before; at most 1 ms a frame for the player's body on Paul's PC, which has no graphics card. If your machine cannot measure this, say so |
| Phone | thumb walks, runs, sprints, jumps and climbs at 390 x 664; foot planting lighter, far people with fewer steps |

**Look at it.** Numbers do not see a stiff run. For every world and move, film it, make a strip of pictures, and compare with the strip from before. If he looks like a man on a stick, it is not done, whatever the numbers say.

End to end in every world: walk, run, sprint, stop, turn round, sideways, backwards, jump standing and running, slope, stairs, wall, narrow door, water, ride, sit, talk, open and close the menu, leave and come back to the same place, reload. Keys and thumb. No errors in the browser. All existing tests stay green; never weaken a test to make it pass.

## The report
Keep `docs/tasks/done/M1.md` up to date while you work, because Paul may look at any time:
- which step you are on, and which worlds are finished
- the table of numbers before and after for every world
- decisions you made, and why
- what is not good yet, honestly, and what you did not test
- branch and commit in both repositories, and the addresses to play

When everything is done, run one full round in both repositories. Then tell Paul in plain words what to play first. The architect checks it, Paul plays it, and Paul decides about publishing.
