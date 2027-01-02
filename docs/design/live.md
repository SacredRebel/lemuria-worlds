# Lemuria Live: people together in Living Earth

How shared worlds work, what protects people, and how to switch them on, run a session and switch them off.
**State: closed.** `community/live-acceptance.json` says `accepted: false` and the server has its own switch, also closed. Test results are in the pull request, not here.

## How it works
- **One engine.** `app/src/multiplayer/live/` sits above the routes, so a walk from the open land into a house keeps the world, the conversation and the call. It is part of Living Earth and the walkable houses, not a separate page. The older same-browser session stays for two tabs without an account.
- **The server decides.** Everything goes through one Playground function, `lemuria_live_v1` ([contract](https://github.com/SacredRebel/playground-app/blob/platform/l64-live-rooms/docs/schemas/lemuria-live.v1.md)). Each browser sends its position and gets back who is near. The pace follows need: 5 a second beside others, 2 when they are far, 1 when alone, one every 3 s in a hidden tab. No Realtime channel. A room server can carry the fast part; see the end of this page.
- **Smooth movement.** Others are drawn slightly in the past, between known positions: about 0.4 s on a good connection, further back when news arrives late (up to 1.4 s of smoothing, on top of the connection's own delay), so they keep walking instead of stopping and jumping. The pace counts from when the last update was sent, so a slow connection does not also wait. While two people talk, positions also travel directly between their browsers; they are believed only while they agree with the server.
- **Who sees whom.** Quick updates carry travellers within 250 m, and a full list follows every two seconds. The nearest four within 26 m get the full human model; the rest are simple figures up to 260 m.
- **Doors.** A door opens for anyone near it, not only for the player on this screen, on the land and in every walkable house. Nothing extra is sent: each screen works it out from where people are drawn. There are no locks or doors that stay open.
- **Places.** `earth` is the open land; `house:<id>` is the inside of one building. A meeting point can be set in either. Everyone chooses for themselves whether to go there.
- **Building and activities.** A shared world has its own ground and beds. A player's own sanctuary, garden and saved place are never touched; missions finished along the way count as usual. Five practice activities finish once per world and give one keepsake per account. They are simulations: no XP, token, land access or physical result.

## Voice
- **Direct between browsers** (WebRTC), set up through the same function. Modes: nearby (fades out by 18 m, adjustable), party (up to seven, any distance) and private calls.
- **Consent.** The microphone opens only when a player presses a voice button. Mute takes the track off every connection, so nothing is sent. Ending, leaving, signing out or moving to another device closes it. Nothing is recorded or transcribed.
- **Relay.** Two homes can often connect directly once a STUN address is set; strict or mobile networks need a TURN relay. **None is set up**, so voice between two homes is not promised. The game says when voice cannot connect, and text keeps working.

| Relay choice | Cost, checked 22 December 2026 | Notes |
|---|---|---|
| Own `coturn` on a small server | The server's rent; no charge per call | Open source. Works with the built-in expiring passwords. Someone must keep it patched |
| Twilio Network Traversal | [STUN free; TURN $0.40/GB in the US and Germany, up to $0.80/GB elsewhere](https://www.twilio.com/en-us/stun-turn/pricing) | About 2 cents an hour for a relayed call (assumes 50 kbit/s each way, 45 MB/h). Needs a small change: Twilio issues its own passwords |

- **Larger groups** need a media server. LiveKit (Apache-2.0) is the likely choice later; seven is the limit until then.
- **Database traffic** is the other cost: about 3 KB a second each for two people, and about 30 KB a second each in a full world of 24, before compression. That is roughly 20 MB and 2.5 GB an hour. Supabase includes [5 GB on Free, 250 GB on Pro, then $0.09/GB](https://supabase.com/docs/guides/platform/manage-your-usage/egress).

## What protects people
- Identity comes from the signed-in session, never from a message. Others see a chosen name and an id that means nothing outside that world. No email or account id is ever sent.
- Private messages, calls and voice set-up reach only the people in them. Blocking works both ways at once and everywhere.
- One place at a time per account. A second tab or device has to ask, and the first is told.
- Speed, distance, message, call and invitation limits are checked on the server. So is every shared change: where you stand, and who owns what.
- Hosts can remove someone or close a world. Reports go to Playground's existing list, which needs a person to read it before opening.

## Known limits
- The open land inside a shared world does not yet carry Genesis' commons frame; that still works between two tabs.
- Events and screenings are not a feature of their own; a guided world with a note and a meeting point serves small groups.
- Shared building has take-back and history on the server, but no redo and no screen showing the history.
- A server cannot tell a real walk from a program that walks. Movement checks stop jumps, not careful cheating.
- iPhone and Safari, real microphones, headsets and echo have not been tested.

## The first session: Mark and Paul
**Before (Paul):**
1. Review and merge the Playground migration. Try it on a disposable project first, then stage it.
2. Set up a relay, or accept that voice may fail between two homes.
3. Set `VITE_LIVE_ROOMS=true` in the staging deployment, record the approval in `community/live-acceptance.json`, and open `playground_private.live_switch`.
4. Both use their own existing accounts. Do not create or share passwords.

**Then (current Chrome or Edge on a computer; use headphones to avoid echo):**
1. Both sign in, open Living Earth and press Start. Press the people button (**Play together**) and choose the name others will see.
2. Mark enters **Black Mountain walk** as the world's name and starts it. Mark reads Paul the code, or invites Paul from the friends list.
3. Paul enters the code, or presses **Join**. Paul arrives a few steps from Mark.
4. Walk towards each other. Send a message each: **Chat**, or `Y`.
5. Only friends can call, write privately or talk nearby, unless somebody lets everyone reach them. So both open **People**, choose the other and press **Add friend**. Then Mark presses **Call** beside Paul. Paul presses **Answer**. Both allow the microphone.
6. Talk while walking. Try mute (`N`) and push-to-talk (`B`).
7. **Do together → Meet in Octave Hearth House.** Both press **Go there**, walk in, and sit down.
8. Go back outside and plant the shared garden, or finish another activity.
9. Paul closes the tab. Mark sees "Reconnecting", then that Paul has left. Paul comes back and joins again from **Play together**.
10. End the call. Both check that the browser's microphone sign has gone out.

| If | Then |
|---|---|
| "Voice could not connect" | A relay is needed. Carry on by text |
| No sound | Check **Voice → speaker** and the browser tab's own mute |
| "The microphone was not allowed" | Allow it from the icon beside the address, then press the voice button again |
| "Already playing in another tab…" | Confirm to move here, or close the other one |
| You cannot see each other | Compare the world's name and code in **World** |

Write down for the record: both devices, browsers and networks, whether each heard the other, and anything odd.

## Switching off
1. **At once:** `update playground_private.live_switch set open = false;`. Everyone is told, and their microphones close at the next update.
2. **In the app:** remove `VITE_LIVE_ROOMS` or set `accepted` to `false`, and deploy. Living Earth plays on alone, with two tabs as before.
3. **The code:** revert the merge. No saved data of the player's own depends on it.

## Checks
`PLAYGROUND_DIR=… GOTRUE_DIR=… node scripts/live/stack.mjs` starts a disposable backend (Docker). Build with `VITE_LIVE_LOCAL_STACK=true` into `dist-live`, then:

| Script | Covers |
|---|---|
| `scripts/live/journey-check.mjs` | Two signed-in browsers, the whole journey above, with test tones instead of voices |
| `scripts/live/more-check.mjs` | 390 px touch, relay only, guided tour, all five activities, second device |
| `scripts/live/skysea-live-check.mjs` | Two people go through a tide door, answer one Skysea call together, and come back |
| `scripts/live/load-check.mjs` | 2 to 50 simulated players |
| `scripts/live/network-check.mjs` | The game's connection code between two accounts, on five simulated networks from this machine to a poor mobile link |

A test tone proves that sound travels. It does not replace two people hearing each other.

## The room server (protocol 1, closed like everything else)
Playground stays the door and the passport. The room in `rooms/` carries what is fast. It is used only when the game is built with `VITE_LIVE_ROOM_URL`; without it, or when it cannot be reached, everything goes through the database as above.

- **Where things are.** `rooms/src/room.ts` is the heart, plain TypeScript. `rooms/src/worker.ts` is the thin layer for Cloudflare Durable Objects: one object for one shared world. `app/src/multiplayer/shared/` holds what game and room share: messages (`wire.ts`), shared things (`contract.ts`, `things.ts`, `kinds/`). `app/src/multiplayer/live/room-line.ts` is the game's end of the line.
- **Coming in.** The line opens at `/rooms/<world>`. The first message carries version, world, `conn` and the sign-in token; the address carries nothing. The room asks Playground with that token (`sync`). In every world an account has another alias, so the answer also proves which world. An alias the room has never seen proves the world once more with `enter` and `rejoin`. The room has no key of its own. Tokens stay in memory and are never written or logged.
- **Every five seconds** the room repeats `sync` for each player. Removal, sign-out, a block or a closed switch count from that moment. If somebody plays through the database at the same time, the room asks every second, so both kinds of players see each other.
- **Who sees whom.** Two people are shown to each other only after Playground has named one to the other, and not after either answer leaves them out. Blocked people are never named to one another, not even in a shared thing: there it says "someone".
- **Rhythm.** The room beats ten times a second and sends only what changed. Near people every beat, from 40 m every second beat, from 100 m every fifth, from 250 m every twentieth. Alone once a second, a hidden tab every three seconds, an empty room sleeps.
- **Positions** are 15 bytes, 19 with a recorded move. A move is a number from a list that only grows at its end, and the moment it began.
- **Walking is the player's own** and immediate. The room checks the distance for the way of moving (walk, sprint, horse, wings, fall, climb) and pulls back gently what cannot be. Doors and journeys are `place` messages, one in 0.7 s.
- **Limits.** 20,000 bytes a message and 4,096 for most, 60 messages a second, 8 wishes a second, one new question to somebody else in five seconds after four, 64 silent lines from one address. After 200 broken messages the line is closed.
- **Losing the line.** The seat is held for 60 seconds. What somebody held is put down, an open trade is called off, a place in a mission is kept until somebody else wants it.

### Trying it
`npm run play:together` in `app/` starts the game, the room and a stand-in for sign-in with four made-up players, without Docker and without an account. It listens on this computer only and is not part of the built site; `app/tests/stand-in.test.ts` proves that.

| Check | Covers |
|---|---|
| `rooms/`: `npm test` | Rules, blocking, random wishes with a broken network, limits, the examples in `shared-things.md` |
| `rooms/tests/worker-check.mjs` | The real room server: false tokens, 10,000 broken messages, a full restart |
| `scripts/live/together-check.mjs` | Two browsers: code, chat, call, journey, stone, trade and barn with the room stopped in the middle, 20 s without a line. `real` uses accounts of the throwaway backend |
| `scripts/live/room-load.mjs 2,24,50 600` | Data, delay, memory and working time; `squares 100 600` for public squares |
| `scripts/live/picture-check.mjs` | Time per picture with 1, 2, 8 and 24 people |
| `scripts/live/squares-sql-check.mjs` | The proposed function for public squares, on the throwaway database |
