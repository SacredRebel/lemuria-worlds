# Play mode (V17.1): the Sanctuary as a game

Route `/sanctuary/play`. Entries: the home page ("Play the Sanctuary game" and a door card), the World Portal ("Play the game") and the classic Sanctuary page ("Play in game mode"). The classic `/sanctuary` page is unchanged.

## One engine
Play mode adds no engine. It draws the existing Sanctuary GLB (`Landscape`), sun shadow and character kit from `SanctuaryJourney`, and moves the explorer with the existing locomotion (`stepLocomotion`, `planPath`, `steer`) and collision (`walk`). New code:

| File | Role |
|---|---|
| `app/src/game/play/controller.ts` | Per-frame controller: orbit camera (yaw, zoom), camera-relative movement, guide, pause gate. Pure. |
| `app/src/game/play/input.ts` | Keyboard, joystick and standard gamepad → one input; radial dead zone; button edges. Pure. |
| `app/src/game/play/stations.ts` | Every interactable, in manifest metres, on walkable ground reachable from the spawn (tested). |
| `app/src/game/play/quest.ts`, `session.ts`, `puzzles.ts`, `lessons.ts` | Story, objectives, milestones, interactions, the two puzzles and five lessons. Pure. |
| `app/src/game/play/save.ts`, `settings.ts` | Save points with field-by-field validation and fallback to the previous save; player settings. Pure. |
| `app/src/game/play/usePlayGame.ts` | React wiring: one frame loop, listeners, autosave, pause on hidden tab. |
| `app/src/game/play/PlayHUD.tsx`, `play.css` | HUD, panels, pause menu, settings, controls, summary. React only. |
| `app/src/worlds/sanctuary/SanctuaryPlay.tsx` | Full-screen canvas, orbit camera with obstruction pull-in, markers, doors, sluices, sun stones, beacon. |

## The first session (about 15 to 25 minutes, estimated; not measured with players)
1. **Arrival**: look around; read the Welcome Stone; open your cottage door on Cedar Lane (save point); run to the Community Circle.
2. **Water**: lesson (3 questions); wake the rill by setting three pond sluices (orchard open, meadow open, market closed).
3. **Soil**: lesson; grow the community orchard through the existing six stewardship steps (shared with `/sanctuary`).
4. **Community**: visit the four districts (shared with the campaign); rest on a bench.
5. **Wisdom**: lesson; align the three sun stones (east, south, west).
6. **Return**: meditate at the heart of the Sanctuary → session summary.
Optional: eight discoveries, the weaver's door, mission gates, the Future Earth gate (saves, then travels).

Guided mode shows a beacon and offers "Guide me" (G / X). Free roaming hides the beacon; every station works in any order.

## Controls
Keyboard: WASD/arrows walk, Shift runs, J/L or drag turns the camera, −/= or wheel zooms, E/Enter/Space interacts, G guides, Esc/P pauses. Touch: analog joystick, Run, ⟲ ⟳, tap the prompt, drag the view. Gamepad (standard mapping): left stick or D-pad, B or RT run, right stick or LB/RB camera, A interact, X guide, Start pause; D-pad moves focus in menus.

## Phones
Graphics "Automatic" picks low quality on coarse pointers, screens under 900 px, 4 or fewer cores or 4 GB or less memory: no shadow map, device pixel ratio up to 1.25, no antialiasing, nearer fog, no bobbing markers. Markers share a few geometries and materials. A lost WebGL context pauses, saves and offers a scene reload.

## Truth in the UI
Every badge, score and milestone is labelled **Practice**: simulated, saved on this device. The summary shows practice and verified contribution side by side; verified figures come only from Playground (`useVerifiedProgress`). Mission gates link to Playground missions and say a steward checks evidence. Nothing here awards verified XP, tokens, land access or physical impact. The concept village depicts no real place, nation or ceremony.

## Save and recovery
Slot `lemuria:play:v1:<account or guest>` plus `:prev`. Saves at the cottage door, after lessons, solved puzzles, the finale, travel, "Save now", every 30 s of play and when the tab hides. On load every field is checked on its own; a position inside a collider returns to the save point; an unreadable slot falls back to the previous save, then to a new game, with a notice. "Return to save point" recovers a stuck explorer.

## Tests
- `app/tests/play-game.test.ts`: placement, puzzles, a complete scripted session, milestones, save recovery, settings, input, controller (including guided walks to every story target at 30 and 4 fps).
- `app/scripts/play-harness/`: a logic harness (real hook, controller and HUD over a top-down 2D view, not the 3D renderer) played end to end with keyboard, pointer joystick and a scripted gamepad at desktop and 390 px.
- `app/scripts/browser-check.mjs` → `results.play`: the actual three.js play mode at desktop and 390 px (walk, run, camera, guided walk, interact, door, pause, reload/resume).
