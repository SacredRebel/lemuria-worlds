# Playing together in Lemuria

**State: built and tested on one computer, closed on every real site.** Nothing was deployed, no account was made, no hosted database was touched.

## First page, for Paul

### What changed since 5164611b
1. **Joined with release 2** (`origin/duet/S-release-2`, 5e05900c). With multiplayer closed the game is release 2: same pages, no new call to any server, no line opened, and a start file 51 KB smaller (1,648 instead of 1,700 KB).
2. **The six faults you saw are repaired.** Names never cover each other and the player's wins; two people arrive side by side; a friend is a soft light until their figure is there; whoever joins a friend goes straight to them and the story waits; the page of the menu covers nothing at 900 × 560; the four buttons on the phone are round like the others.
3. **The Celestial Kingdom and the Lost Star Calendar can be shared.** Two friends went through the door on the roof together. In the Kingdom the leader sees its title first and presses *Begin the journey*; who stays with the leader follows by themselves a moment later.
4. **Three presses to give a code away, three to come in with one** (menu open to standing beside each other, without typing the ten signs). Counted by the check at 390 px.
5. **A bad line is calm.** A locked phone, another network, two minutes without a line: back on the same spot, or one sentence that says what to do. Without room server and without Playground the game plays on alone.
6. **Swimming is seen as swimming. Fence, gate, stone, seats, lamps and barn are solid.** Names and titles go through the word filter.
7. **The safety list is worked through**: everything in A and B, and C apart from a small rest in C1. [Table](#the-safety-list-note-191).
8. **New jobs on GitHub:** Windows from a fresh checkout, and two people meeting in Chromium and in Safari's engine. The Windows job found a real fault at once: with Git's usual line endings there, the first start stopped. Repaired.

### What works
1. **Two presses to a friend.** *Play together*, then *Go there*: you stand beside them. Also by code, by invitation, or through a public square.
2. **People look alive.** All recorded moves, horse, wings, climbing, swimming, their own figure and clothes. Names appear softly when you look at somebody.
3. **Talking.** Chat to all, nearby or privately; voice nearby, in a party of 7 or in a call; gestures on a wheel, and a mark that says "look here".
4. **Moves for two:** dance, hug, high five, lift the light, sit down together. Always asked first.
5. **Groups up to eight** travel together. Everybody is asked "Ready?", nobody is taken along.
6. **Shared places:** Sanctuary, Living Earth, the houses, Skysea, Lyra, Infinite Dream, Celestial Kingdom, Lost Star Calendar, the Seven Worlds.
7. **The Together Meadow:** a stone for two, a gate, lamps, a bench, beds to plant and water, ground to dig, gifts and a fair trade.
8. **Three missions:** barn raising (2 to 8 people), two keys, bucket line.
9. **It holds.** A lost line, a stopped room in the middle of a trade or the barn: nothing doubled, nothing lost.
10. **It is calm and safe.** Mute, block and unblock, report, quiet mode; strangers cannot call, write privately or talk nearby unless you let them; no one can push, take from or harm another.

### What it looks like
The repository holds no pictures; they went to Mark. **Computer:** the land or the city fills the window, the goal stands at the top left, four small buttons (people, chat, voice, gestures) at the top right, what one can do here in gold at the bottom. A trade and the barn open as one small dark card under the four buttons. **Phone, 390 px:** the same four as round buttons of 46 px, clear of the notch, the thumb pad and the action buttons; the chat stands above the keyboard.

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
- **No real phones, no two homes, no real microphones.** A phone was imitated at 390 px, Safari by Playwright's WebKit on Linux, which is its engine and not the iPhone itself. Voice was tested with test tones.
- **Windows was GitHub's server, not a Windows 11 computer with a screen.**
- **No real room server in the cloud.** Cloudflare's own local version was used.
- **24 people were walkers made by a program.** What a real crowd does is not known.
- Lyra opens with its film, also for somebody who follows a group there.
- In the Celestial Kingdom and the Star Calendar others wear the figures of those worlds, with their few gestures. Nobody is told there what the leader of a group is reading.
- In the Infinite Dream at most eight others are shown, and they show no gestures: it draws cloaked figures of its own.
- In houses your own body does not show your gestures; the others see them.
- The word filter is a short list. It catches the plain words, not every trick. World titles are only covered in the game, not refused by the database.
- A report reaches a list and nobody is told: a person has to read it.
- How many different worlds one address may ask for (30, then one every ten seconds) is remembered by each copy of the worker, so it is a first sieve. Cloudflare's own limit belongs in front.
- A hand-made client can still travel to any place of its world once in 0.7 seconds, as the travel menu does. It can no longer glide there in small steps.
- At 900 × 560 the menu's own long pages (not the multiplayer ones) still cover the row above them: `.info.long` in `menu.css`, a wish to Duet.
- On a very slow computer (two windows and the room server on one processor core) one journey as a group did not finish within 90 seconds. With two cores it took 25.
- A block made before the new database rules, or elsewhere in Playground, is not in the list and cannot be taken back in the game. Two friends who unblock each other are friends again.
- Station 12, voice for more than seven people, was left out.

### What the server side must do before the first session
In this order. Nothing on this branch does any of it by itself. Only public values go into settings; the relay's secret goes into the database and nowhere else.

| | What | Exact line or value |
|---|---|---|
| 1 | Database, on a throwaway project first, then the real one. Three files, in this order | `20261222030000_lemuria_live.sql` (playground-app), then `20261226050000_lemuria_live_skysea_scene.sql` and `20270102010000_lemuria_live_safety.sql` (`arch/live-safety`, `docs/design/proposed/live-safety/`) |
| 2 | Clean-up **every 5 minutes** | `select cron.schedule('lemuria-live-purge','*/5 * * * *','select playground_private.live_purge()');` (needs the extension `pg_cron`) |
| 3 | The two new worlds | **No database line is needed.** Their place names are cut to `celestial-kingdom` and `star-calendar` before the database sees them, and those already fit its rule |
| 4 | Room server online, from `arch/rooms-online` | Repository environment `rooms`: secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`; variables `ROOM_PLAYGROUND_URL` (Playground's `https://….supabase.co`), `ROOM_PLAYGROUND_KEY` (the **publishable** key), `ROOM_ORIGINS` (the exact address of the game, with `https://` and without a slash at the end; several with a comma) |
| 5 | Does it answer | `https://lemuria-rooms.….workers.dev/health` says `ok`; `/rooms/<any id>` from another page says 403 |
| 6 | Limit in front of it | Cloudflare's own rate limit for `/rooms/*`. The worker itself allows each address 240 lines at once (then 4 a second) and 30 different worlds (then one in 10 seconds) |
| 7 | Voice relay, or accept that voice may fail between two homes | `update playground_private.live_ice set stun=…, turn=…, secret=…, ttl=3600;` (insert the row if there is none). Without it the game says plainly that voice cannot connect and that text goes on |
| 8 | The game's settings where it is built | `VITE_LIVE_ROOM_URL=wss://lemuria-rooms.….workers.dev` and `VITE_LIVE_ROOMS=true`. The pages must be allowed to open `wss:` to that address, if a content policy is set |
| 9 | The approval, in a commit | `community/live-acceptance.json`: `accepted: true`, who, when, the evidence link and the 40-sign commit of the migration. Without every field it stays closed |
| 10 | The switch, last | `update playground_private.live_switch set open = true;` |
| 11 | Two people, who know each other | By code or as friends: [the first session](../design/live.md#the-first-session-mark-and-paul) |

Steps 8, 9 and 10 are the three switches: each one alone keeps it closed. **Before strangers come in:** name the person who reads `social_reports` and `playground_private.live_report_notes`, say in the privacy text that up to ten lines stay with a report for 180 days, also after an account is deleted. Public squares come after that, with `lemuria-squares.v1.sql` and `VITE_LIVE_SQUARES=true`.

To try the database rules: `test-local-lemuria-live.mjs` in playground-app does **not** run against a Supabase project. It accepts only `127.0.0.1` and needs Docker. With the new rules its accounts need `prefs {reach:'everyone'}` first. `app/scripts/live/safety-check.mjs` tries the new rules on the same throwaway stack.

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
**Release 2 is joined** (5e05900c). Three conflicts came up and were settled: `City.tsx`, `GameShell.tsx`, `SevenWorlds.tsx`, as in your note. What follows was the older trial with `duet/game`.

Trial merge with `origin/duet/game` (3492d908), on my machine only, not pushed: **one conflict**, in `app/src/worlds/city/City.tsx`. Both sides changed the lines round the canvas. Take Duet's version of the three lines (`side`, `return`, `Canvas` with `key` and `smooth`), keep my `const live=usePlace({…})` above them, and put `{live?.inside&&<RemotePlayers …/>}` behind `<Walk …/>` again. So joined, the type check is clean and the multiplayer tests pass, apart from two that need the generated lands.

**Lines outside my folders**
| File | What was added |
|---|---|
| `worlds/city/City.tsx` | `usePlace({place:'sanctuary',…})`, and `RemotePlayers` inside the canvas, loaded only when needed |
| `worlds/living-earth/LivingEarth.tsx` | In `enterScene`: who rides (`liveRide`) and moves of the own body (`livePerform`). On arrival: nobody is set down beside a spot that is their own (`exact`, after a reload) |
| `worlds/living-earth/Play.tsx`, `KitPlay.tsx` | `kitAct` may say how a move is done (`how`): hands only, or held |
| the same file | `liveSwim(…)` in the pose; `meadowSolids(…)` in `solids`, only inside a shared world and near the meadow; the prologue steps back for whoever joins friends |
| `worlds/residences/ResidenceExplorer.tsx` | The pose says when somebody is in the air |
| `worlds/celestial/Celestial.tsx`, `game.ts`, new `live-company.ts` | `usePlace({…})`; the company from the room in place of the other tab; `come(x,z,y,run)` sets somebody beside a friend |
| `worlds/star-calendar/StarCalendar.tsx`, `game.ts`, new `live-company.ts` | The same: `usePlace({…})`, `setCompany`, `come(x,z,y)` |
| `scripts/assets/build-architecture-registry.mjs` | Its `--check` reads Windows line endings too |
| `worlds/infinite-dream/InfiniteDream.tsx` | `useDreamCompany(dream, ready && !resting)` |
| `worlds/seven-worlds/SevenWorlds.tsx` | `useGallery({…})`, and `RemotePlayers` inside the canvas |
| `game/new-menu/GameShell.tsx` | `present(false)` closes the page again, so that "Go there" leads back to the land |
| `app/package.json`, `.gitignore` | `play:together`, and its build folder |

**What he needs to connect:** [shared-things.md](../design/shared-things.md), with five worked examples: a power, changed land, an animal, his satchel, a story step. A new world joins with one line, `usePlace()`; the head of `app/src/multiplayer/live/usePlace.ts` shows it.

**Wishes to the movement kit:** a real hug for two (now a healing gesture, close together), and two people carrying one thing with the hands at one height.

## The safety list (note 191)
Tests: *live-safety* is `app/tests/live-safety.test.ts`, *room*, *things* and *porch* are in `rooms/tests/`, *stack* is `app/scripts/live/safety-check.mjs` with real test accounts on the new database rules, *meet* is `app/scripts/live/meet-check.mjs` in two browsers.

| Point | Repaired | Name of the test |
|---|---|---|
| A1 Text about the test program | yes | a text, no test |
| A2 `live_purge` every 5 minutes, everywhere | yes | a text, no test |
| A3 Two people of different look in Lyra talk nearby | test written, the database side is yours | stack: "A3: two people of different look stand side by side in Lyra…", "A3: the same in Skysea and the Infinite Dream" |
| B1 Reach goes to the database | yes | live-safety: "B1: …" (three); stack: "B1, B2: a stranger beside you gets no line, no call and no private word…" |
| B2 Nearby voice asks who may reach me | yes, in the game and in the room | live-safety: "B2: nearby voice"; room: "B2: nearby voice goes only where both let the other reach them" |
| B3 The sentence about the internet address where a call is answered | yes, before the first one | live-safety: "B3, B8, B9: the words on the page are true"; meet: "who answers a first call is told about the internet address…" |
| B4 A line goes out once for each id | yes, also with the old database | room: "B4: a line goes out once for each id, whatever is sent under it later" (both databases) |
| B5 *Agree* belongs to one offer | yes | things: "B5: an agreement that crosses a changed offer…" |
| B6 Invented worlds end before a room is made | yes | porch: "B6: invented worlds from one address end before a room is made…"; `worker-check.mjs` |
| B7 Names and titles | yes | live-safety: "B7: names and titles" |
| B8 A block can be taken back | yes; hidden while the database does not know it | live-safety: "B8: …"; stack: "B8: …"; meet: "…a block can be taken back from the list" |
| B9 What happens after a report | yes | live-safety: "B3, B8, B9: …"; meet: "a report says honestly what happens next…" |
| C1 Small place messages, height, wings | mostly. Steps cost like walking, wings only where there is a sky, height counts for the pace. Left: one journey in 0.7 seconds | room: "C1: many small steps to the side are no faster than walking" |
| C2 Eight silent lines for each address | yes | room: "C2: …" |
| C3 Late answer about the old line | yes; it could happen | room: "C3: …" |
| C4 Looking into the bag writes nothing | yes | things: "C4: …" |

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
- Ground changes at most 40 cm, and only in the meadow. Things in the meadow are solid, except what is being carried and the seat one sits on (`shared/solid.ts`).
- Nobody is "host" in a public square.
- 60 people may come in at once from one address, then three a second.
- "Stay with the leader" travels along when the leader changes place or is more than 60 m away.
- Who may reach me: a choice made here is sent until the database has it. After that the account leads, so the phone and the computer agree.
- Nearby voice needs both to let the other reach them. A party is an invitation and stays as it was.
- The address sentence comes before the first call that is answered, and always on the voice page.
- Lint runs over the multiplayer files only on GitHub: release 2 itself has 11 lint errors that are not mine.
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

**Played by hand again after joining release 2, 2 January 2027**, all 15 steps with mouse and keyboard: Escape opened the menu behind the ring of gestures and left the ring standing. It closes the ring now (meet: "Escape closes the ring of gestures…"). *Go there* to a friend who was in another place set you down alone in Living Earth, because the room opens a moment before it says who is there; it waits for that now (live-safety: "going to a friend who is somewhere else"). The room server showed everybody as a friend, so *Add friend* was missing and a call was refused afterwards; now only friends are shown as friends, and a slow answer does not undo a new friendship (room: "only friends are shown as friends", "a slow answer from before…"). Starting a world right after opening the page could answer "Slow down", because the game had just told Playground who may reach the player; the press is now sent once more by itself (live-calls: "starting a world right after…").

### Checks that were red before
On `duet/M2-sanctuary` (b6d6637): `ci`, for 11 city pictures and two animal files in the binary check, and `menu`. Not mine, left alone.

### Where to go on
1. Watch two real people on two real devices. Everything else is guesswork until then.
2. Duet's powers and land into `KINDS`, when they stand.
3. The old wishes are done: swimming, solid things, names, unblock.
