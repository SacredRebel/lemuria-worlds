# Status: Lemuria Worlds (5 December 2026 PST)

**W-01 is complete. Move done at `ff9c410b49e7b264853b3a11557c288e7d555faf`.** Mark's Claude owns this repository from that commit on (AGENTS.md → Ownership). Live at https://lemuria-worlds.vercel.app (Vercel production of `main`).

**Waiting for Paul:** `worlds/L64-genesis`, the Living Earth Genesis release candidate. What it holds, what to decide and how to undo it: HANDOFF.md, 22 December 2026.

## Visual fidelity L88-02 (2 January 2027), branch `worlds/L88-02-visual-fidelity`, not merged, not deployed
On top of `worlds/L85-01-two-player-gates` (7a50485). What Paul must decide: [HANDOFF.md](../HANDOFF.md). Run by the session that built it: **not independent acceptance**.

| Place | Before | Now |
|---|---|---|
| Wellness resort, 13 buildings | furniture of plain boxes and 14-sided discs; rooms dark | 29 kinds of furniture from named parts: corded cushions pressed 18 to 38 mm, draped bedding, framed cabinet leaves with hinges, tiled showers with valve, hose and glass screen; lamps light the rooms |
| Signature Estate | walls blotchy and nearly black indoors | even lime plaster, lamp light against daylight; the model itself is unchanged |
| Central village: farm stand, visitor centre, shop row | plain walls, panes without frames, box furniture | corner blocks, plinth stones, framed windows with sill and lintel, rafter ends, copper gutters and downpipes, joined furniture |
| Temple of Resonance | twelve cushions nearly flat on top | pressed 34 mm with folds; nothing else changed |
| Sky Sea | flat colour | relief, patina and sand ripples by formula; same triangles and draws |
| Lyra | flat named colours | hammered bronze and gold, veined lapis and turquoise, grained wood, woven cloth by formula |
| Sitting down indoors | the body sat on nothing where it stood | it takes the nearest free chair, sofa or bench place within 1.3 m |

**Cost of the near models** (limit for a resort building: 62,000 triangles; for a village building: 14,000). Far models: the same bytes.

| Model | Triangles | Draws | MB | SHA-256 begins |
|---|---|---|---|---|
| l63-wr-01-thermal-bath-house | 4,133 → 13,013 | 20 → 22 | 0.28 → 0.58 | `650cbca7bb4f` |
| l63-wr-02-movement-hall | 3,492 → 9,660 | 18 → 18 | 0.27 → 0.48 | `eeb719743fa4` |
| l63-wr-05-guest-lodge-of-three-courts | 14,700 → 60,740 | 25 → 25 | 1.23 → 2.58 | `8a5024dc7198` |
| l63-wr-06-sauna-and-plunge-pavilion | 3,530 → 6,434 | 16 → 17 | 0.28 → 0.34 | `d4bbde7c0fa1` |
| resort-arrival-house | 25,653 → 60,745 | 29 → 29 | 1.92 → 3.08 | `954c8f484c5c` |
| resort-garden-suites | 22,564 → 60,684 | 26 → 26 | 1.66 → 3.25 | `7b885f5ad628` |
| resort-international-healing-center | 43,038 → 60,758 | 30 → 30 | 3.24 → 3.88 | `81e79e60d940` |
| resort-meadow-yoga-pavilion | 5,526 → 18,370 | 19 → 19 | 0.41 → 0.98 | `1b033e77f4c7` |
| resort-orchard-table | 29,630 → 60,736 | 27 → 28 | 2.18 → 3.41 | `322580b11990` |
| resort-retreat-lodge | 60,744 → 60,744 | 23 → 23 | 4.28 → 4.28 | `c239a585da6d` |
| resort-retreat-villa | 8,597 → 36,425 | 28 → 28 | 0.68 → 1.61 | `083aa0e4d79e` |
| resort-still-water-pavilion | 2,284 → 17,796 | 12 → 13 | 0.18 → 0.62 | `29029df7eb47` |
| resort-water-court | 17,570 → 60,750 | 27 → 27 | 1.33 → 2.88 | `b0224840985f` |
| village-01-farm-stand | 2,556 → 6,252 | 9 → 10 | 0.38 → 0.64 | `d863cd2c545c` |
| village-02-visitor-centre | 4,032 → 12,152 | 11 → 13 | 0.60 → 1.25 | `7d14e07f1284` |
| village-03-shop-row | 5,196 → 13,860 | 12 → 13 | 0.77 → 1.26 | `f7dd4e34ef5b` |
| grand-temple | 200,354 → 202,082 | 24 → 24 | 4.92 → 4.95 | `713e6ff0d786` |

Stored light of all buildings: 6.04 to 6.75 MB. Runtime textures: the same bytes, so the same picture memory. Furniture uses no pictures of its own.

**Frames**, High, 1280×720, drawn by a processor without a graphics card, alone on the machine, base and new taking turns. They compare the two builds and say nothing about a real frame rate.

| View | Triangles drawn | Draws | Median of each run, base | Median of each run, new |
|---|---|---|---|---|
| Resort kitchen | 1,571,197 → about 1,649,700 | 514 → 514 | 1,853, 1,845, 1,855 ms | 1,976, 1,848 ms |
| Visitor centre door | about 2,146,000 → 2,259,000 | about 795 → 815 | 1,889, 1,501, 1,480 ms | 1,793, 1,636 ms |

The kitchen costs the same within the spread; the visitor centre door is probably about a tenth slower, with too much spread to be sure. A 3840×2160 Cinematic still of the kitchen took 244 s; where its tiles meet, a faint step in brightness shows.

**4K sources.** Five building scans are pinned at 4096 pixels. Until now the 4096 size was 2048 pixels enlarged; the real ones hold 1.6 to 2.5 times as much change from pixel to pixel. They feed source masters only. The game still loads 512 (High) and 1024 (Ultra), Cinematic 2048.

**Light through the day.** The sun, sky and haze follow the clock without steps, so dawn (6.1 h), midday (12.5), golden hour (17.6) and night (21.5) are hours, not separate profiles. Shots: `render-check.mjs --shots plaza-dawn,plaza-midday,plaza-golden,plaza-night`.

**Not done:** Blender was not used (all sources here are generators in code); temporal anti-aliasing (the renderer uses SMAA); carved capitals beyond the temple's own; new instruments; 8K sources; a pose with folded legs, so nobody is put on a floor cushion; cloth that answers to a sitter; the retreat lodge has no triangles to spare and keeps its plain furniture. **Not seen or measured:** a graphics card, a phone, a headset, real frame rates, loading over a network. **Weak spots:** the red of the clay-dyed cloth is strong under lamps; the village plaza itself is unchanged.

**Checks** on the final code. Pass: unit tests (1,518 and 1 skipped; two founding-estate tests went past their 5 s limit with both halves running at once, pass alone, and take as long on the base), `typecheck`, `lint` (0 errors), `build`, `check:walker`, `living-earth-check village` and `phone`, `gates-check lyra`, `check:skysea`. **Fails:** `physical-detail-check --browser` never arrives at its seat within 30 s; the base fails the same way. Not run: the other parts of `living-earth-check` and the other browser checks. Against the base, only 17 near models and 98 light files differ of 548 assets.

## Physical detail L84-01 (27 December 2026), branch `worlds/L84-01-physical`, not merged, not deployed
On top of `worlds/L80-02-prototype` (33d0069). What Paul must decide: [HANDOFF.md](../HANDOFF.md). Run by the session that built it: **not independent acceptance**.

| Place | Before | Now |
|---|---|---|
| Temple of Resonance | plain drums, dark slabs behind the glass, a blank floor, planting inside the walls | carved columns, reliefs, open windows, a star floor, sunbeams, twelve sewn cushions with 24 gathers |
| Signature Estate | its hidden walking surface was drawn: white slabs outside, white blocks and a black great room inside; ground through the floor; torn leaves | the house as drawn, L83-02 rooms and furniture, 122 living trees where the model names them, stored light indoors |
| Village plaza | one blank round | flags cut in rings with open 14 mm joints |
| All ten estate models | no stored light indoors | stored light, 1.07 MB together |

**Cost.** Chromium with a software renderer, 1280 x 720, `rich`, one run each with nothing else running; good for comparing, not for a frame rate. The estate was measured before its new rooms went in.

| View | Draw before | Draw after | Triangles before | Triangles after | Draws before and after |
|---|---|---|---|---|---|
| Temple, inside, evening sun | 2,490 ms | 2,809 ms | 1,859,843 | 1,688,128 | 508, 513 |
| Temple, front door | 2,662 ms | 2,428 ms | 2,174,954 | 1,858,321 | 393, 396 |
| Signature Estate, front | 2,539 ms | 2,750 ms | 2,012,799 | 1,931,254 | 533, 546 |
| Village plaza | 1,964 ms | 2,321 ms | 1,499,496 | 1,502,792 | 370, 372 |
| Phone detail, 390 x 844: temple door | 115 ms | 104 ms | 325,870 | 331,255 | 95, 95 |
| Phone detail: Signature Estate | 95 ms | 108 ms | 413,495 | 406,051 | 177, 178 |
| Phone detail: temple hall | 86 ms | 80 ms | 335,586 | 362,782 | 107, 100 |

Sunbeams alone: about 250 ms of the 2,809 ms. Depth in the joints: too small to measure. Files: temple 3.12 to 4.92 MB, Signature Estate 8.07 to 8.77 MB.

**Not done:** faces, fur, foot planting (Paul's `duet/M1-movement` has movement), water, wildlife, Sky Sea and Lyra beyond the tide door, 4K sources. **Not seen or measured:** a phone, a headset, a graphics card, GPU time, frame stability, loading time over a network. **Weak spots:** depth in the paving is hardly visible; the weave of the cushions does not show from standing height; cushions do not give under a visitor; the estate's rooms are rather dark and their walls blotchy. The five reels gave only their captions.

**Checks on the code of 382d195.** Unit tests 1,483 passed, 1 skipped, 0 failed; types clean; lint 0 errors. Two players with real local accounts (`journey-check`): 30 of 30. `living-earth-check`: 12 of 12 parts, the garden at the second try (the first ran out of its 20 s while two checks shared the computer). Also passed: `walker`, `skysea`, `masterworks`, `start-game`, `physical-detail`, `tale` parts near, quiet, together, phone, shore and arrival (all fifteen quests, through the carved temple); the shared Sky Sea adventure for two accounts (`skysea-live-check`). GitHub's own runs: not awaited.

## Prototype candidate L80-02 (27 December 2026), branch `worlds/L80-02-prototype`, not merged, not deployed
What it is, what was put right and what Paul must decide: [HANDOFF.md](../HANDOFF.md), 27 December 2026.

**One adventure, start to finish.** Two accounts sign in, meet on Black Mountain, visit a house and the Temple of Resonance, answer Sky Sea's bell, wake Lyra's Two Lights, come back, and find their own progress in new, empty browsers. Everything was run by the session that built it, on a computer without a graphics card, against a throwaway copy of Playground's database: **this is not independent acceptance.**

### Official gates M01 to M12
The names come from the L63-00 receipt (`lemuria-life` issue 33). Their full definitions and thresholds were not found, so none is claimed. **Independently accepted: 0 of 12.** ● shown here by a check, ◐ partly, ○ not possible here.

| Gate | Here | What was shown, what is missing |
|---|---|---|
| M01 registration and secure login | ◐ | Emailed code, two accounts, sign-out, outsiders refused, on the local stack. Hosted accounts not tried |
| M02 stable Start Game | ● | `start-game-check`, desktop and 390 px |
| M03 avatar movement and camera | ● | `walker-check` from 60 down to 8 pictures a second, water included |
| M04 Living Earth geographic engine | ● | All 12 parts of `living-earth-check` |
| M05 walkable Black Mountain architecture | ● | Masterworks, drawn buildings, a quarter of the homes; two walks from the gate to the Grand Portal along the paths. 17 buildings have no gentle path |
| M06 regenerative gameplay | ● | Garden, plots, orchard to kitchen, The Seed of Tomorrow. Simulated, nothing physical |
| M07 cooperative multiplayer | ◐ | Presence, chat, voice, shared beds, bell and lights with two real local accounts. Not hosted, not with Mark and Paul |
| M08 persistent Personal OS | ◐ | Saves for each account, second device, new browser. The rest of a Personal OS is Playground's |
| M09 desktop and mobile acceptance | ◐ | 1366 and 390 px in Chromium. No real phone or graphics card |
| M10 physical-device AR | ○ | 16 of 16 imitated headset scenes only |
| M11 original asset preservation | ◐ | Parity with the map holds (88 designs). The original L08 Blender file was not found |
| M12 full regression and integrated release | ○ | Needs GitHub's CI on the merged head and Paul's release |

### The fixed 12-gate evidence list (issue 33, 26 December 2026)
Recorded there for `main`: 3 of 12. **On this branch, shown locally: 5 of 12.**

| # | Gate | This branch |
|---|---|---|
| 1 | Worlds build and unit tests | Pass: 1,469 tests |
| 2 | Full desktop and mobile | Pass: `browser-check`, 14 walks, Cedar Lane included |
| 3 | Map to building to map | Pass, desktop and 390 px, against the map at `1811c89` |
| 4 | Two travellers in one room | Pass, with two real accounts |
| 5 | Imitated headset and phone input | Pass: 16 of 16 |
| 6 | Worlds production | Not run: nobody has allowed a deployment |
| 7 | Life website validation | Not this lane; a candidate is at `ac25363` |
| 8 | Playground fresh and upgrade | Not this lane; a candidate is at `84aaac4` |
| 9 | Hosted login and recovery | Not run: needs hosted test accounts |
| 10 | Original L08 Blender file | Not found |
| 11 | Place and AR on a real device | Not run: needs a phone |
| 12 | Save, sign out, sign in, resume across the apps | Worlds alone passes; across the apps not run |

### Release manifest
| What | Which |
|---|---|
| Code | The head of `worlds/L80-02-prototype`, on `main` `cbe6fa8` |
| Playground, for the database checks | `646a4e48` (needed by the shared Sky Sea bell) and `07c26b4f`; 25 of 25 rule groups on each |
| Black Mountain map | `1811c89` |
| Assets | Built by `npm run assets` from the pins in `assets/*.json`; nothing binary is committed |
| Not in the build | Celestial Kingdom (19 MB) and Lost Star Calendar (128 MB): their models are not hosted |
| To undo | Nothing is merged. Delete the branch |

### Runs
| Check | Result |
|---|---|
| Unit tests, types, lint | 1,469 passed, 1 skipped, 0 failed; 0 type errors; 0 lint errors, 117 warnings |
| Database rules, fresh database | 25 of 25 groups, both Playground versions |
| `journey-check`, two accounts: meet, talk, call, house, offline and back | 30 of 30 |
| `skysea-live-check`, two accounts: the whole shared adventure, then new empty browsers | all 22 steps |
| `seed-live-check`, two accounts: The Seed of Tomorrow, alone and together | 9 of 9 (needs a fresh database each time) |
| `founder-check`, `lyra-live-check`, `more-check`, `network-check`, `load-check` | all pass |
| Story, 12 quests | pass |
| Arrival in Lemuria, 15 quests, 37 minutes of game time | pass in two sittings: the check lost its way beside a bench, was put right and went on from the save |
| Temple quests; two tabs together | pass |
| `browser-check`, `start-game-check`, `account-save-check`, `drawn-check`, `masterworks-check` | pass |
| `living-earth-check`, 12 parts, 49 steps, with the longer waits of a slow machine | pass |
| `walker-check`, `skysea-check`, `skysea-calls-check`, gate of Lyra, `district-life-audit`, a day of weather | pass |
| `residence-check` | part 1 of 4 passes; parts 2 to 4 not run on this branch |
| `xr-browser-check` | 16 of 16 |
| `passport-check` | Lyra and the Dream pass; the Celestial Kingdom cannot, its models are missing |
| GitHub, live, `266b003` | 6 of 8 jobs pass: rules, journey, founder, networks, load, tour. Relay and the shared adventure ran out of time (over 4 s for one picture of the Temple there); both pass here. Longer waits were added after |
| GitHub, `ci` | queued, no result yet |

The unit tests, both chapters and the three large two-account checks ran on the last change to the game (`d2e1f0b`) or later. Most browser checks ran on `ab62d42`; the only change to the game after it is how friends are drawn in Live. `start-game-check`, the gate of Lyra and the local network and load runs are from earlier builds of this branch the same day.

Two players, one machine: seen after joining in 1.6 to 2.5 s, call set up in 4.8 to 5.8 s, a friend drawn within 1 cm of the true place at rest. 2 to 50 imitated players: no errors; with 50, updates arrive within 68 ms for 95 of 100, 30 KB/s for each player.

| Drawing | Desktop | 390 px |
|---|---|---|
| Living Earth | 441 calls, 0.48 M triangles, 31 MB | 242, 0.37 M |
| Sky Sea | 148, 0.61 M, 8 MB | 100, 0.40 M |
| Lyra | 430, 1.40 M, 31 MB | 281, 1.43 M |

The two-player adventure takes the automatic players 8 minutes, the arrival chapter 37. Whether people need the 20 to 30 minutes asked for has not been tried.

**Not done:** a real phone, headset or graphics card (so no true pictures a second); hosted accounts; Mark and Paul themselves; someone listening to the sound; the account passport of the Celestial Kingdom (its models are missing here).

## Multiverse candidate L78-04 (26 December 2026), branch `worlds/L78-04-multiverse`, not merged, not deployed
How it works: [design/MULTIVERSE.md](design/MULTIVERSE.md). Files by hash: `assets/realms.v1.json`.

**No world is at 100 %.** ● shown by a check on this branch, ◐ there but partly, limited or not checked here, ○ missing. Everything was run on a computer without a graphics card.

| | Black Mountain (Living Earth) | Sky Sea | Lyra | Infinite Dream | Celestial Kingdom | Maya: Lost Star Calendar |
|---|---|---|---|---|---|---|
| 1 Complete place | ● | ● | ◐ capital full, six other worlds small | ● hub and 7 realms | ● 13 islands | ● 18 zones |
| 2 Own architecture | ◐ concept buildings | ● | ● | ● | ● | ● |
| 3 Interiors | ● | ◐ few | ● 85 rooms in the capital | ◐ temple; most is open air | ◐ | ● temples, caves, city below |
| 4 Vegetation | ● | ● | ◐ | ● | ● | ● |
| 5 Water, air, light | ● | ● | ● | ● | ● | ● |
| 6 Inhabitants | ● | ◐ animals, few travellers | ● | ◐ creatures | ◐ few people | ◐ five scholars |
| 7 Things to use | ● | ● | ● | ● | ● | ● |
| 8 Walking, collision | ● | ● | ● | ● every task reachable | ● | ● three spots where the bot leaned on a wall and still reached the switch |
| 9 Sound, music | ◐ nobody has listened | ◐ same | ◐ same | ◐ same | ◐ same | ◐ same |
| 10 Story played to its end | ● 12 of 12 quests | ● 8 of 8 calls | ● 35 of 35, placed at each goal instead of walking | ● 29 of 29 | ● 12 gates and the finale | ● 16 missions, on foot |
| 11 In and back out | ● home of all gates | ● tide door | ● | ● | ● | ● |
| 12 Kept, for each account | ● | ◐ tests; two real accounts not run here | ● two devices, two accounts | ● same | ● same | ◐ tests only |
| 13 With others | ◐ Live not run here | ◐ Live not run here | ◐ Live not run here | ◐ tabs of one browser only | ◐ tabs only | ◐ tabs and a local relay only |
| 14 Cheap to draw | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ |

**Atlantis, Golden Kingdom of the Sun, Kingdom of Eternal Nature:** ○ throughout. No code, model or design of them was found in this repository's branches, `lemuria-life`, `Tools-skills` or the main branch of `black-mountain-spatial`. Each needs a batch of its own.

**First private prototype:** Black Mountain, Sky Sea and Lyra. Lyra is the third because it is the only other world with Lemuria Live, and its story runs to the end.

One picture, median, the setting each world chooses itself (`npm run measure:realms`):

| World | 1280 x 720 | 390 x 844, touch | Loaded on opening |
|---|---|---|---|
| Living Earth | 420 calls, 0.38 M triangles | 209, 0.29 M | 30 MB, 33 on a phone |
| Sky Sea | 149, 0.61 M | 100, 0.40 M | 8 MB |
| Lyra | 435, 1.40 M | 220, 1.01 M | 31 MB |
| Infinite Dream | 151, 1.61 M | 108, 0.99 M | 8 MB |
| Celestial Kingdom | 237, 0.22 M | 204, 0.21 M | 19 MB |
| Lost Star Calendar | 352, 0.97 M | 92, 0.30 M | 80 MB, 69 on a phone |

**Before anyone calls it finished:** frames a second on a real phone and graphics card; two people in Lemuria Live; someone listening; a Maya reader for the Star Calendar's texts; a decision where 19 MB and 128 MB of Blender-built models are hosted (without them those two worlds are simply left out).

## Release history on `main`
| Commit | What | Verification |
|---|---|---|
| `6a0db593` | W-01 transfer from playground-app (PR #3) | Main CI 47252620019: build/tests green; the browser step logged the intentional renderer disposal as context loss (diagnosed and fixed in #6) |
| `b7c5f06` | W-02 walkable village in the Sanctuary (PR #5) | Main CI 47254458492: the avatar rollback check raced (fixed in #6) |
| `ff9c410` | Gameplay stabilization (PR #6): avatar rollback, renderer disposal classification, Vercel avatar build and 404s for missing assets | Main CI [47404469949](https://github.com/SacredRebel/lemuria-worlds/actions/runs/47404469949) green; production acceptance below |
| `7a318e2` | W-01 production verification (PR #7) | Main CI and production green |
| `7f8285f` | Full-viewport World Portal HUD (PR #12) | Main CI and production green |
| `5c08d04` | L-04 seven-chapter journey on the existing gameplay loop (PR #15) | Main CI and production green |
| `938c261` | L-04 review fixes: camera tutorial, guided walk, published events (PR #20) | Main CI 47555110059 green |
| `0d794cc` | L-07 spatial AR/VR on the single WorldXR engine, reconciled with L-04 (PR #14) | Main CI and production [47571343252](https://github.com/SacredRebel/lemuria-worlds/actions/runs/47571343252) green; acceptance below |

## Acceptance of `0d794cc` (5 December 2026)
- PR head `91008ec` CI [47569892599](https://github.com/SacredRebel/lemuria-worlds/actions/runs/47569892599): typecheck, build, Vitest 41 files / 154 passed / 1 skipped.
- Journey: all 7 chapters (arrival, garden restored, journey panel, village districts, creation saved, community board, contribution board, return to Playground) completed with real movement; 3 save-and-reload checks; no errors. The objective stays on screen at 390 px.
- XR (mocked WebXR in Chromium): 10/10 scenarios — no-WebXR fallback, confirm-cancel, permission denied, interrupted init, stale session, VR lifecycle/comfort/exit, VR seated, AR placement at 390 px, AR without DOM overlay, VR teleport and portal travel back to browser gameplay.
- Production job on main (same run 47571343252) after Vercel reported `0d794cc` deployed: full browser acceptance against https://lemuria-worlds.vercel.app, no errors, 7 chapters and save/reload repeated.
- Screenshots: PNG artifacts of those runs (approved PNG gate); contact sheets inspected.

## Production acceptance of `ff9c410` (4 December 2026)
CI run [47435024975](https://github.com/SacredRebel/lemuria-worlds/actions/runs/47435024975), job `production`, ran the full browser acceptance against https://lemuria-worlds.vercel.app after Vercel reported `ff9c410` deployed. Result: no errors.
- Both human GLBs download as `model/gltf-binary`: feminine 4,724,716 bytes, masculine 4,955,608 bytes. Both are valid glTF 2.0 with exact lengths, 13 clips and the 80-joint rig. HTML returned as an asset is rejected.
- Avatar: both looks load, render and persist across reload. 26/26 clip playback checks pass, and 2/2 looks match between the studio and the Sanctuary. An invalid model rolls back, a valid model recovers, and a stale request is rejected.
- 11 routes at desktop and 390 px: 22 loads, no page errors, no horizontal overflow.
- All seven worlds walked at desktop and 390 px (14/14), using the navigation map and destination, then a station interaction or a portal. Both Sanctuary → Living Gardens portals released the previous renderer (intentional, detached) while the next one rendered. Four disposals were observed, all intentional; there was no genuine context loss.
- Local same-browser room: two travellers see each other and chat is delivered.
- The screenshots were inspected. One defect was found: the Sanctuary arrival camera sat inside the oak canopies. It is fixed in PR #7.

## Gates that stay in force
- Online multiplayer, voice and the social beta flag are off (BLOCKERS P7). Money and finance features are off.
- Public repository: no secrets, personal data or confidential documents. Screenshots are published only through the approved PNG gate (`LEMURIA_PUBLIC_EVIDENCE_APPROVED=true`, [approval](https://github.com/SacredRebel/lemuria-worlds/pull/3#issuecomment-7397577550)).
- The original archive in playground-app stays intact until BLOCKERS P9 is done.
- Black Mountain Ranch stays a proposal. Demo content is labelled as demo.

## In progress: L-06 connected community (`worlds/L-06-community`)
Community page, hardened sign-in, portable card, membership, missions and progress from Playground, remote looks and gestures, peer mute and honest reports in the local preview. Online rooms stay off behind the recorded security acceptance. Dependencies with owners and acceptance: HANDOFF.md, 4 December 2026 L-06 entry.

**MW-05 local Community Circle (5 December 2026).** Branch reconciled with `main` at `0d794cc` (L-07 spatial XR merged); merge commit `14fb28f` branch CI [47571495558](https://github.com/SacredRebel/lemuria-worlds/actions/runs/47571495558) green including XR acceptance. Local preview changes at `447f842`, branch CI [47573293329](https://github.com/SacredRebel/lemuria-worlds/actions/runs/47573293329) green: typecheck, 45 test files (193 passed, 1 skipped), build, browser and XR acceptance; screenshot artifact 15955557512.
- Per-sender sequence numbers on every local event; replayed, duplicated and reordered deliveries are dropped. Chat keeps message-id dedup.
- Local names come from the sender's random id, so a tab cannot pose under another name. People cards say "Local preview · this browser only"; online cards say "Authorized member · server-confirmed".
- Departure: leaving or closing a tab sends a goodbye (`pagehide`), with nothing re-announced afterwards. A hidden tab shows as away for up to 70 s instead of flickering out. A silent tab expires after 6 s.
- Blocks last for the page session through leave and rejoin, and reset on account change.
- Two-tab browser evidence (desktop Chromium, local synthetic build): chat ordered both ways, a replayed and an unsequenced duplicate each shown once, wave and heart greeting delivered, movement observed both ways (0.8 and 1.6 world units), presence label, leave seen in 6 ms, rejoin, block survives rejoin, closed tab removed in 1.7 s. Consent voice with a fake device (not a real call) still passes.
- **MW-06 interactions** at `f0aad2b`, branch CI [47577928013](https://github.com/SacredRebel/lemuria-worlds/actions/runs/47577928013) green: 46 test files (197 passed, 1 skipped), browser and XR acceptance; screenshot artifact 15956859610 (adds `desktop-community-chat-bubble`, `desktop-community-unread`). Added: speech bubbles above remote travelers (6 s), gold ring under the selected traveler, dimmed disc when away; per-traveler mute that hides lines and silences voice until unmuted; Chat unread badge (muted lines not counted); messages that arrive before a traveler's first position held up to 3 s instead of dropped; roster with active travelers nearest first; a specific hint when nobody is nearby. Browser evidence: bubble shown in the other tab's scene, mute hides then restores, unread appears and clears.
- Not done here: authenticated A/B/X, revocation, rate-limit and reconnect tests against a disposable backend. Neither the stack nor the server migration is reachable from this lane's environment. Online rooms and voice stay off. Reports from the local preview are not sent anywhere, and the UI says so.

## Not verified
Physical phones and headsets (XR is verified only against a scripted WebXR session), live sign-in with Playground (BLOCKERS P4/P8), online rooms and voice. The 390 px checks are a mobile browser viewport in Chromium, not a device.

## Next
Open in this lane: #19 village integration (flagship village, W-04 collisions, third-person follow camera) and #21 Playground stock body card; both must keep the journey and the 10 XR checks green. MQ-04 visual acceptance is tracked in issue #22.

Follow docs/ROADMAP.md (W-02 onward) and playground-app `docs/architecture/PLAYGROUND-GAME.md`. The character kit moves to playground-app, and lemuria-worlds keeps Lemuria's own looks and worlds.
