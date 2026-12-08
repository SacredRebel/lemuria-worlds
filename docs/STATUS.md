# Status: Lemuria Worlds (5 December 2026 PST)

**W-01 is complete. Move done at `ff9c410b49e7b264853b3a11557c288e7d555faf`.** Mark's Claude owns this repository from that commit on (AGENTS.md → Ownership). Live at https://lemuria-worlds.vercel.app (Vercel production of `main`).

## In progress: V17.1 playable game (branch `worlds/V17.1-playable-game`, 7 December 2026)
Full-screen play mode at `/sanctuary/play` on the existing engine, scene, character and locomotion: orbit camera, keyboard / touch joystick / standard gamepad, six-chapter first session with five learning stations, two environmental puzzles, the existing orchard route, eight discoveries, cottage doors, save points with recovery, pause, settings and a practice-versus-verified summary. Design: [docs/design/play-mode.md](design/play-mode.md). Not merged; CI on its PR is the gate for typecheck, build and the 3D browser acceptance (`results.play`).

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
