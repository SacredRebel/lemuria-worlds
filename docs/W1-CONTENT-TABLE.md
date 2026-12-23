# One menu: where everything went

Nothing is deleted. Every address still works and opens the menu and tab listed here (`app/tests/game-screen.test.ts` holds it to that). Stage 1 moved the shell. The insides of the pages are untouched until stage 2, which ticks them off below.

## Stage 1: the shell

| Before | Now | Done |
|---|---|---|
| Bar: Home, Map, Missions, Community, Learn, Build, More | Home, Map, Missions, Community, Learn, Build. More is gone | yes |
| More > Worlds, 16 entries in one tab row | Map > Worlds and Map > Buildings, as cards | yes |
| More > You | The character badge, top left | yes |
| More > Playground: your character, your wallet, account and settings, back to Playground | You | yes |
| Home profile card: portrait, name, path, Higher Self, wallet, verified progress, my missions, impact | You | yes |
| Home, small screens: Map and Missions buttons | The bar | yes |
| Home, small screens: Village button (guide of the Sanctuary village) | Map > Worlds > Sanctuary village card, and the Sanctuary's own Village tab. On Home from 951 px wide | yes |
| Home "Start Game / Resume Game" to the start page | Enter, straight into the world. The start page (another place, a shared room, simple character) stays at `/portal?depth=portal`, linked as "Start somewhere else" | yes |
| Map: "Back to the game" | The close button, Esc or Back | yes |
| Exit world, to the start page | Home, where Enter goes back in | yes |

## Addresses

| Menu > tab | First page | Also there |
|---|---|---|
| Map > Land | `/portal/map` | `/portal/land`, `/worlds/black-mountain` |
| Map > Worlds | `/portal/worlds` | `/worlds/living-earth`, `/sanctuary`, `/worlds/skysea`, `/worlds` (gallery), `/worlds/future-earth`, `/portal/world` |
| Map > Buildings | `/portal/buildings` (new) | `/worlds/residences` and `/worlds/residences/:id`, `/worlds/village`, `/worlds/estates`, `/worlds/resort`, `/worlds/drawn`, `/worlds/sacred`, `/worlds/library` |
| Missions | `/portal/missions` | `/portal/challenges`, `/portal/journey` |
| Community | `/community` | `/portal/communities`, `/portal/members`, `/portal/steward`, `/portal/onboarding` |
| Learn | `/portal/academy` | `/activities`, `/regenerate` |
| Build | `/portal/create` | `/builder`, `/world-builder`, `/build-future-earth` |
| You | `/portal/you` (new) | `/avatar`, `/portal/wallet`, `/portal/settings`, `/account`, `/portal/ar-vr`, `/portal/about` |

Forwarded as before: `/worlds/lemurian-sanctuary`, `/worlds/gallery`, `/world-portal`, `/play`, `/activity-studio`, `/higher-self`. Any other address opens the "On Playground" drawer.

## Stage 2: the pages (not started)

Each page's content and functions are listed here before it is folded. Seen so far: You names the character and the wallet twice (Playground's and this site's own); the Seven Worlds list under Map > Worlds repeats the gallery.
