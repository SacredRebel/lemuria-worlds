# Start Game, destinations and in-world wayfinding (L61-07)

Feature flag: on by default. Builds with `VITE_START_GAME=off` show neither the Start Game panel nor the in-world compass and map. Everything else stays as it was.

## The first-time journey (P0)
Open `/portal` → sign in with Playground or play as a guest → choose a Higher Self (existing character panel) → press the one main button, **Start Game** (**Resume Game** once a start record or saved journey exists) → enter → learn movement and the camera (chapter 1) → explore with the compass and map → complete a first activity (plant and water a garden plot) → saved on this device → reload → resume.

## The arrival screen
- One gold main button near the top: "Start Game" for a new player, "Resume Game" for a returning one. Without a character the panel first says "First, choose your character. Then press Start Game." with a "Choose your character" button.
- One line under it: where it leads and the first activity (new), or the saved resume line and "last played" (returning). Saving is described as "on this device" only; account saving is not built here.
- The six destinations sit in a closed fold, "Choose another place" (native details element, so open/closed is announced). Picking one changes the main button's target. Every title, summary, status and time is kept. The fold also holds a link to the Black Mountain proposal page and "Enter Lemuria" / "Resume Journey" (same as the Sanctuary start).
- "Enter shared Lemuria" and "Advanced customization" stay below, as secondary controls.
- The start record is written before leaving. Resume goes to that place.

## Destinations
| id | Opens | Status shown |
|---|---|---|
| `sanctuary` | the World Portal world (`/portal?depth=world`), through the arrival screen's own entry, so the character is saved first | Concept world |
| `village` | `/worlds/village` | Concept buildings; not built or approved |
| `residences` | `/worlds/residences` | Design studies |
| `black-mountain` | the real 3D map, `TWIN_MAP_URL` from `src/game/twin-transition.ts` (a full page navigation, another site). The proposal page `/worlds/black-mountain` stays linked in the fold | Proposal: not surveyed, georeferenced, acquired or entitled |
| `future-earth` | `/worlds/future-earth` | Concept and published projects |
| `seven-worlds` | `/worlds` | Concept worlds |

All of these are existing routes or the existing twin address. No new engine, loader, registry or asset.

## Saved state (this device only)
- `lemuria:start:v1:<account id|guest>`: `{"destination":"<id>","at":"<ISO time>"}`. Strictly validated on read, capped at 256 bytes. A bad record is ignored.
- Journey progress stays in the existing `playground:sanctuary-campaign:v1:<scope>`. The in-world "Saved" chip reports whether that write succeeded.
- Nothing is sent to a server. There is no XP, token, wallet or reward anywhere in this flow.

## In-world wayfinding
It sits inside the existing objective card, so the HUD layout does not change.
- **Compass:** a north-up tape (the follow camera faces north). It has a marker toward the current objective's target, with direction and distance on wider screens.
- **Save status:** "Saved" or "Not saved".
- **World map (M, or the Map button):** gates, garden plots, the objective and the player. The first-journey checklist and links to the other destinations are on it too. It is a modal dialog in a portal above the dashboard bar. Escape or the close button returns focus to the Map button. It says plainly that this is a concept world and that only the player sees their position.

## Not in this batch (proposed next, in order)
1. **P3 real-world exploration.** The location permission prompt opens only on an explicit tap. Only coarse (city-level) geography reaches the globe. Precise positions are never stored or shown to others. AR stays with L09's WorldXR. No on-site Black Mountain mission without written permission (AGENTS.md rule 2).
2. **P4 multiplayer.** Reconnection and moderation tests against a disposable backend. They are blocked here, as before (BLOCKERS P7).
3. **P6 L01 import.** Proposal: Playground's account store may import `lemuria:start:v1` and the campaign as *practice progress*, kept apart from verified contributions and financial rewards.
