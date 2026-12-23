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

## Stage 2: the pages

Written before the pages were changed, ticked after each one was opened and checked. "Same page" means the content did not move.

| Old address | Content and functions | New place | Done |
|---|---|---|---|
| `/` | Enter, Return to the world, the save lines, guest journey | Same page, the one main button | ✓ |
| `/` | Explore | Map > Worlds > Sanctuary card | ✓ |
| `/` | Meet | Community in the bar | ✓ |
| `/` | Challenges | Missions > Challenges | ✓ |
| `/` | AR / VR | You > AR / VR; the Sanctuary keeps its own AR / VR panel | ✓ |
| `/` | Explore the village; Start somewhere else | One quiet row under Enter | ✓ |
| `/` | Search: village places | Same place | ✓ |
| `/` | Search: missions, left for Playground | Missions > Missions with the words filled in, and the same search on Playground marked with an arrow | ✓ |
| `/` | Header: Connect inbox | Community > Communities and inbox | ✓ |
| `/` | Header: Communities | Community | ✓ |
| `/` | Header: my account on Playground | You > Settings | ✓ |
| `/` | Today's Focus, village map, Black Mountain map, Featured Missions | Same page, from 951 px wide as before | ✓ |
| Badge and You | A fixed picture of a woman | A picture of the character the player chose, drawn from its own body and colours; a plain figure until one is chosen | ✓ |
| `/portal/you` | Your character (Playground); My look | One row, Your character, to `/avatar`. The Playground editor is the first button there | ✓ |
| `/portal/you` | Your Playground wallet; Wallet | One row, Wallet, to `/portal/wallet`, which opens the Playground wallet in place | ✓ |
| `/portal/you` | Account & settings on Playground; Settings; Account | Settings (with both Playground links) and Account (sign in, sign out) | ✓ |
| `/portal/you` | Verified progress, my missions, impact, AR / VR, about, back to Playground | Same page | ✓ |
| `/portal/worlds` | Seven Worlds as a list; the World gallery card | One section, Seven Worlds: seven cards and one link to the journal, the 3D viewer and the downloads | ✓ |
| `/portal/worlds` | Sanctuary village: four districts, walk the village | Same page | ✓ |
| `/portal/worlds` | Earth sites: Future Earth, Black Mountain | Future Earth card on the same page; Black Mountain under Map > Land | ✓ |
| `/worlds` | Explorer journal, seven worlds, 3D viewer, downloads, related missions, edit the layout, Black Mountain and Future Earth links | Same page, now titled Seven Worlds | ✓ |
| `/worlds/future-earth` | World sections row (8 links); Return to globe, My Higher Self, All missions | Nearby, one list at the foot | ✓ |
| `/worlds/future-earth` | Seven region buttons; Earth today / Future concepts | Two fields: Region, Show | ✓ |
| `/worlds/future-earth` | Directory, walk, portals, related missions, footer note | Same page | ✓ |
| `/worlds/black-mountain` | World sections row; three buttons; region buttons; proposal, regional world, Founders Collection, village | Nearby at the foot. Regions stay on Future Earth, one link away | ✓ |
| `/worlds/black-mountain` | Phases as buttons; terrain import; readiness; walk; portals; pilot panel | Same page. The phase is a field beside Show | ✓ |
| `/portal/land` | Five buttons, phases as a tab row, zones, missions, gates, sources | Same page. The phase is a field. The real-ground map opens inside at `/portal/map` | ✓ |
| `/portal/map` | The live map, about the land, phases and buildings, new tab | Same page | ✓ |
| `/portal/world` | Four tool tiles, other worlds, destinations, today's focus, way in, notes | Same page, tiles as cards | ✓ |
| `/portal/world`, `/regenerate`, `/builder` | One regenerative journey, five steps | Same pages, at the foot | ✓ |
| `/worlds/residences`, `/village`, `/sacred`, `/drawn`, `/estates`, `/resort` | Title a second time under the panel's title | The panel's title | ✓ |
| the same six | Introduction, proposal line, concept note, every building card, tours, not walkable yet | Same pages | ✓ |
| the same six | Row of links to the sister collections, Black Mountain, Sanctuary, portal, back to Playground | Nearby at the foot of the same page | ✓ |
| `/worlds/library` | Buildings, Full register, Communities as a button row, plus a family field | One field, Show | ✓ |
| `/community` | Account, card, membership, missions, progress, circle, events | Same page; the repeated title is gone | ✓ |
| `/portal/communities` | Status, communities on Playground, connect inbox, other communities (planned) | Same page, opened from the foot of Community; one tab fewer | ✓ |
| `/portal/communities` | Membership, events, Community Circle | Community, where they already stood | ✓ |
| `/portal/members`, `/portal/steward`, `/portal/onboarding` | Membership, directory (planned), role, review, five first steps | Same pages | ✓ |
| `/portal/missions`, `/portal/challenges`, `/portal/journey` | Mission list, library, my missions, real impact, challenges, Higher Self, practice journey, progress | Same pages | ✓ |
| `/portal/academy`, `/activities`, `/regenerate` | Activities, courses (planned), studio, prompts, export, seven learning worlds, real missions | Same pages; the hero is a plain heading | ✓ |
| `/portal/create`, `/builder`, `/build-future-earth` | Templates, saved worlds, tools, editor, AR, sharing, review, projects | Same pages; the hero is a plain heading. Tabs are named Create, Builder, Future Earth so all three fit a phone | ✓ |
| `/avatar` | Linen looks, thirteen movements, credits, walk into the Sanctuary | Same page, titled Your character | ✓ |
| `/portal/settings`, `/account`, `/portal/wallet`, `/portal/ar-vr`, `/portal/about` | Account links, look, about, bridge, wallet, AR / VR, doors, worlds | Same pages | ✓ |
| `/portal?depth=portal` | Start Game, places, characters, shared room, first journey | Same page | ✓ |

## Links that leave

Ours, now opened inside: the Black Mountain map from the start page and from Land (`/portal/map`), the way back from a building to the map when the map was opened inside the game, and the mission search.

Outside Lemuria, in a new tab with an arrow: the map's own "New tab", Read the land plan, public sources in the directory, outside places in the Library, About Lemuria, and mission, event, challenge, community, inbox and progress pages on Playground (accepting, proof and review happen there).

Must stay on Playground as they are: Account on Playground, Settings on Playground, Manage on Playground (sign-in page), Back to Playground and Return to Playground, the fallback link under the character and wallet panels, and "Open it on Playground" for an address this site does not have. Sign-in itself is this site's own page, `/sign-in`, and returns through `/auth/callback`.

Left alone: "Back to the map" for a visitor who came from the map's own site goes back to that site, at the same building.
