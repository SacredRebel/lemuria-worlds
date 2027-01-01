# Playing together in Lemuria

**State: built and tested on one computer, closed on every real site.** Nothing was deployed, no account was made, no hosted database was touched.

## First page, for Paul

### What works
1. **Two presses to a friend.** *Play together*, then *Go there*: you stand beside them. Also by code, by invitation, or through a public square.
2. **People look alive.** All recorded moves, horse, wings, climbing, swimming, their own figure and clothes. Names appear softly when you look at somebody.
3. **Talking.** Chat to all, nearby or privately; voice nearby, in a party of 7 or in a call; gestures on a wheel, and a mark that says "look here".
4. **Moves for two:** dance, hug, high five, lift the light, sit down together. Always asked first.
5. **Groups up to eight** travel together. Everybody is asked "Ready?", nobody is taken along.
6. **Shared places:** Sanctuary, Living Earth, the houses, Skysea, Lyra, Infinite Dream, the Seven Worlds.
7. **The Together Meadow:** a stone for two, a gate, lamps, a bench, beds to plant and water, ground to dig, gifts and a fair trade.
8. **Three missions:** barn raising (2 to 8 people), two keys, bucket line.
9. **It holds.** A lost line, a stopped room in the middle of a trade or the barn: nothing doubled, nothing lost.
10. **It is calm and safe.** Mute, block, report, quiet mode; strangers cannot call or write privately; no one can push, take from or harm another.

### Try it with two windows
Needs Node 22 and nothing else: no Docker, no account. The first start also makes the lands and takes several minutes.
```
cd app
npm ci
npm run play:together
```
It prints four addresses, one for each made-up player. Open two, side by side. `Ctrl+C` ends it.

### A walk of 15 steps
| | Do this | You should see |
|---|---|---|
| 1 | Open player 1 and player 2 in two windows. Press *Skip the prologue* in both | Two people, each alone on the land |
| 2 | Window 1: *Play together*, then *Enter* beside "Our first evening" | "1 here" at the top right |
| 3 | Window 2: *Play together* | Amara is online, with *Go there* beside the name |
| 4 | Press *Go there* | You stand beside Amara. Both windows say "2 here" |
| 5 | Walk, run and jump in one window | The other window shows it smoothly, feet on the ground |
| 6 | Press `F`, then *Wave*; turn round in the other window | The wave, and the name when you look |
| 7 | `F`, then *Dance together* | The other is asked. After *Yes* both dance, face to face |
| 8 | `Y`, write something, Enter | It stands above your head and in the other window |
| 9 | Press "2 here", *Do together*, *Go to the meadow*, in both | A fence, a gate, a stone, beds and beams |
| 10 | Each stand at one end of the stone, press `E` | You carry it together. Press `E` again: it lies there, in both windows |
| 11 | `F`, *Trade*. Put things down, both *Agree* | Both things move at once. Walk away before: nothing happened |
| 12 | Go to the beams. Both *Join* the barn, one presses *Begin* | One lifts, one pegs. After three frames and the ridge, the roof closes |
| 13 | "2 here", *People*, *Ask …* to form a group, then *The Sanctuary* | "Ready?" in the other window. Both arrive together |
| 14 | In one window, reload the page (`F5`) | "Reconnecting" in the other window, then they are back on the spot where they stood. Whoever closes the tab comes back with *Play together*, *Go there* |
| 15 | Stop the command, start it again, enter the world | The world is new: this try-out forgets when it ends. On a real room server the barn would still stand |

### What is weak, and what was not tested
- **No real phones, no two homes, no real microphones, no Safari.** A phone was imitated at 390 px. Voice was tested with test tones.
- **No Windows computer.** The command was written for Windows 11 (only Node, no shell tricks) and run on Linux.
- **No real room server in the cloud.** Cloudflare's own local version was used.
- **24 people were walkers made by a program.** What a real crowd does is not known.
- Lyra opens with its film, also for somebody who follows a group there.
- Living Earth shows others swimming as walking, because its own water is not the movement kit's.
- In the Infinite Dream at most eight others are shown, and they show no gestures: it draws cloaked figures of its own.
- In houses your own body does not show your gestures; the others see them.
- Rude words are covered in chat, not in names and world titles.
- On a very slow computer (two windows and the room server on one processor core) one journey as a group did not finish within 90 seconds. With two cores it took 25.
- A block cannot be taken back yet. That is Playground's rule.
- Station 12, voice for more than seven people, was left out.

### Opening it later, step by step
Nobody has to do this now. Nothing on this branch does it by itself.
1. **Throwaway project first.** Apply `20261222030000_lemuria_live.sql` from playground-app to a new, empty Supabase project. Run `scripts/test-local-lemuria-live.mjs`. Schedule `playground_private.live_purge()` once an hour: it removes old messages and ended calls.
2. **Room server.** Needs a Cloudflare account with Workers. In `rooms/`, set `PLAYGROUND_URL`, `PLAYGROUND_KEY` (the public one, never a secret key) and `ORIGINS` (the exact address of the game), then `npx wrangler deploy`. Ask `/health`: it says "ok".
3. **Voice relay.** Without one, voice between two homes may fail; everything else works. Put its address and secret into `playground_private.live_ice`.
4. **The three switches, in this order.** Build the game with `VITE_LIVE_ROOM_URL=wss://…` and `VITE_LIVE_ROOMS=true`; record your approval in `community/live-acceptance.json`; open `playground_private.live_switch`. All three are needed, each one alone closes it.
5. **First session with two people.** The order is in [live.md](../design/live.md#the-first-session-mark-and-paul).
6. **Public squares come last**, with `lemuria-squares.v1.sql`, `VITE_LIVE_SQUARES=true` and a person who reads the reports.

**To close it within one minute:** `update playground_private.live_switch set open = false;`. Everyone is told within about five seconds, and microphones close.

### What it costs
Prices from the official pages, read on 1 January 2027; amounts from my own measurements. Estimates, not a bill.

| | Price | For us |
|---|---|---|
| Cloudflare Workers, paid plan | [$5 a month at least](https://developers.cloudflare.com/workers/platform/pricing/) | The free plan also runs rooms, with [100,000 requests and 13,000 GB-s a day](https://developers.cloudflare.com/durable-objects/platform/pricing/): about 28 room-hours a day. Enough for the first sessions |
| A room that is open | $12.50 a million GB-s after 400,000; a room uses 0.128 GB | 0.6 cents an hour. About 860 room-hours a month are included |
| Messages | 20 incoming count as one request; $0.15 a million after the first million. Outgoing are free | 50 people who never stand still: about 1.5 cents an hour |
| Playground's database | [Supabase traffic](https://supabase.com/docs/guides/platform/manage-your-usage/egress): $0.09 a GB after what the plan includes | A full world of 50 asks 8 to 10 times a second instead of 250 |
| Voice relay | [Cloudflare: $0.05 a GB after 1,000 GB](https://developers.cloudflare.com/realtime/turn/faq/) | About 2 cents for ten hours of one relayed call. Its passwords expire in its own way, so a small change on the server is needed |

### What was measured
On one computer with four cores and no graphics card. Everybody simulated, except where two browsers are named.

| Ten minutes in one room | 2 people | 24 | 50 | Limit |
|---|---|---|---|---|
| Down, KB a second, each | 0.1 | 2.5 | 4.2 | 15 |
| Up, KB a second, each | 0.2 | 0.2 | 0.2 | 2 |
| Age of what you see, ms, middle and slowest 5 % | 153 / 271 | 125 / 235 | 137 / 260 | |
| The room's work, ms for each of its ten beats a second | 0.04 | 0.8 | 2.7, worst 34 | 100 |
| Lines lost, messages dropped | 0 | 0 | 0 | 0 |

These three ran at once: together they asked Playground 15 times a second, and the room server used 423 MB (145 when empty).

A hundred over two squares of 50, also ten minutes: 4.2 KB down and 0.2 KB up for each, 138 / 262 ms, 2.8 ms for each beat (worst 39), 20 questions a second to Playground, 418 MB, nothing lost.

| Time per picture, ms | Alone | 2 people | 8 | 24 |
|---|---|---|---|---|
| Light level: middle / slowest 5 % / longest | 102 / 105 / 130 | 106 / 117 / 227 | 109 / 113 / 138 | 113 / 121 / 150 |
| Light level, more than alone | | +8 % | +7.5 % | **+11 %** |
| Full level, more than alone | | +11 % | +8.5 % | **+11 %** |

The limit was 20 %. Pictures were drawn at 640 × 360, because there was no graphics card. Alone again at the end, both levels were a little faster than at the start, so the true cost is between 11 and 19 %.

Two browsers in one room: inside a world after 4.5 s, a chat line after 0.17 s, back 3.2 s after the room server was stopped and started, back 2.5 s after 20 seconds without a line.

With multiplayer closed: the start file is 54 KB smaller than on `duet/M2-sanctuary` (1,631 instead of 1,685 KB), because the live session now loads only when playing online is open. Five pages compared with the version before: no call to any server was added, no line was opened, no page error. Two to five small files of the site itself load separately now.

With real test accounts on a throwaway copy of the backend, on my machine:

| Journey | Result |
|---|---|
| Two accounts through the room server: code, chat, call, group journey, stone, trade, barn, room stopped twice, 20 s without a line, coming back | 13 of 13 |
| Two players through the database, as before, with voice | 30 of 30 |
| Phone at 390 px, guided tour, activities, second device | 17 of 17 |
| Two new accounts from sign-up to a call in a house | 16 of 16 |
| Five networks, up to 250 ms each way and 5 in 100 lost | all |

The voice relay check ran on GitHub, where it passed, as did ten minutes with up to 100 people.

Bad line (250 ms there and back, 100 ms of wobble, 5 in 100 lost): your own steps are immediate, others walk smoothly, and everybody ends with the same picture (`rooms/tests/game.test.ts`). Ten thousand broken messages: the room goes on.

## Joining with Duet's work
Trial merge with `origin/duet/game` (3492d908), on my machine only, not pushed: **one conflict**, in `app/src/worlds/city/City.tsx`. Both sides changed the lines round the canvas. Take Duet's version of the three lines (`side`, `return`, `Canvas` with `key` and `smooth`), keep my `const live=usePlace({…})` above them, and put `{live?.inside&&<RemotePlayers …/>}` behind `<Walk …/>` again. So joined, the type check is clean and the multiplayer tests pass, apart from two that need the generated lands.

**Lines outside my folders**
| File | What was added |
|---|---|
| `worlds/city/City.tsx` | `usePlace({place:'sanctuary',…})`, and `RemotePlayers` inside the canvas, loaded only when needed |
| `worlds/living-earth/LivingEarth.tsx` | In `enterScene`: who rides (`liveRide`) and moves of the own body (`livePerform`). On arrival: nobody is set down beside a spot that is their own (`exact`, after a reload) |
| `worlds/living-earth/Play.tsx`, `KitPlay.tsx` | `kitAct` may say how a move is done (`how`): hands only, or held |
| `worlds/infinite-dream/InfiniteDream.tsx` | `useDreamCompany(dream, ready && !resting)` |
| `worlds/seven-worlds/SevenWorlds.tsx` | `useGallery({…})`, and `RemotePlayers` inside the canvas |
| `game/new-menu/GameShell.tsx` | `present(false)` closes the page again, so that "Go there" leads back to the land |
| `app/package.json`, `.gitignore` | `play:together`, and its build folder |

**What he needs to connect:** [shared-things.md](../design/shared-things.md), with five worked examples: a power, changed land, an animal, his satchel, a story step. A new world joins with one line, `usePlace()`; the head of `app/src/multiplayer/live/usePlace.ts` shows it.

**Wishes to the movement kit:** a real hug for two (now a healing gesture, close together), and two people carrying one thing with the hands at one height.

## SQL proposals, none applied
| File | What for | Tested |
|---|---|---|
| [lemuria-squares.v1.sql](../design/proposed/lemuria-squares.v1.sql) | Public squares for the Sanctuary: friends land together, otherwise the fullest square with space, a new one when all are full. 40 squares of 50, with a switch of its own | `app/scripts/live/squares-sql-check.mjs`, six checks on the throwaway database |

More than 50 in one world would need a change of the limit in `lemuria_live_v1`. It was not proposed: squares do the same with less risk.

## For the next agent

### Stations
| | | Last commit |
|---|---|---|
| 0 | Ground, Mark's live changes, contracts | 62f106d3 and before |
| 1 | `play:together`, stand-in, proof that it is not in the site | before b7078e57 |
| 2 | Room, enter, seats, pulling back, second device, version | c04312f8 |
| 3 | Bodies, moves, riding, levels of detail | 0dceaa49 |
| 4 | Chat, voice set-up, gestures, moves for two, mute | c04312f8 |
| 5 | Groups, places, "Go there" | 1d405365 |
| 6 | Shared things | 0dceaa49 |
| 7 | Mission kit, three missions. The five older activities go on through the room | 1d405365 |
| 8 | Storing, last good copy, restart in the middle | 1d405365 |
| 9 | 50 in one world, squares | 0dceaa49 |
| 10 | Safety, [what is stored](../design/live-what-is-stored.md), attack | c04312f8 |
| 11 | Menu, phone, keyboard, calm | c04312f8 |
| 12 | Left out | |
| 13 | This page | the commit that holds it |

### Decisions, one line each
- No `partysocket`: reconnecting is 40 lines that also hold the seat and the stage number.
- Cloudflare's test package for Vitest was not used: the heart is tested in plain Node, the real server by `worker-check.mjs`.
- The game loads the room's code only when `VITE_LIVE_ROOM_URL` is set and somebody is inside a shared world.
- The live session, its lines on screen and its page in the menu are loaded on demand (`LiveProvider`, `LivePanel` → `LivePages`).
- Move numbers 1 to 307 are the kit's list, from 1001 further ones. The list only grows at its end.
- Without the room server, shared things are neither shown nor offered. Everything else goes on through the database.
- In a move for two nobody is really moved. Each screen draws the pair face to face.
- A stone that one sets down is set down for both. A barn frame needs two thirds of those who lift.
- Whoever dropped out of a mission and returns within 40 m has their place back.
- Ground changes at most 40 cm, and only in the meadow. Things in the meadow have no solid sides yet.
- Nobody is "host" in a public square.
- 60 people may come in at once from one address, then three a second.
- "Stay with the leader" travels along when the leader changes place or is more than 60 m away.
- Simple marks for pings and gathering appear only where `RemotePlayers` is drawn.

### Found on the way, and repaired
- *Go there* to the land from inside a house did nothing, also before this work: the menu took the land that waits behind the house for the place one is in. Repaired in `LiveProvider.tsx`; the menu itself (`way` in `GameShell.tsx`) is untouched.

**Played by hand as two people, 1 January 2027** (mouse and keyboard in two windows, then a 390 px window beside a computer):
- While a line was typed on a slow computer, the browser held all timers back for many seconds: the line to the room broke, the others saw "Reconnecting", and the words were lost. What is due is now also done while a picture is drawn (`live/steady.ts`), a busy page no longer takes its line for dead, and words are sent again until they arrive, once.
- The leader of a group who left from the menu was asked once more by the menu, and stayed behind alone. Whoever says "we go" now goes.
- After a reload people stood at the entrance. In Living Earth and the Sanctuary they are now back on their spot; elsewhere they arrive at the entrance.
- Two people who carried a stone stood with their backs to it after walking. Whoever stands now faces what they hold.
- The four made-up players looked the same. Each has their own figure now.
- Two checks on GitHub came out red now and then, and both were the check: the tap on "Skip the prologue" had worked, and the party voice was measured before it had come up softly to full volume.

### Checks that were red before
On `duet/M2-sanctuary` (b6d6637): `ci`, for 11 city pictures and two animal files in the binary check, and `menu`. Not mine, left alone.

### Where to go on
1. Watch two real people on two real devices. Everything else is guesswork until then.
2. Duet's powers and land into `KINDS`, when they stand.
3. Swimming in Living Earth, and solid things in the meadow.
4. Names and titles through the word filter, and an unblock button in Playground.
