# One game screen: where everything went

Lemuria Worlds used to be a website with scrolling pages. It is now one game screen: the living world, a bar with seven
items, and panels that open over the world. This table is the proof that nothing was lost. Every old address still works
and opens the panel named here, with its query string and `#` anchor.

Ways a panel can open: **side** (a drawer beside the running world), **wide** (most of the screen), **full** (the
whole screen above the bar, for the map and for places with their own 3D). Long lists scroll inside their panel.

## The bar

| Item | Opens | Also in this group (tabs at the top of the panel) |
|---|---|---|
| Home | `/` | |
| Map | `/portal/map` | Land (`/portal/land`) |
| Missions | `/portal/missions` | Challenges, My journey |
| Community | `/community` | Communities, Members, Steward room, Onboarding |
| Learn | `/portal/academy` | Activities (`/activities`), Regenerate (`/regenerate`) |
| Build | `/portal/create` | World Builder (`/builder`, `/world-builder`), Build Future Earth |
| More | a menu | every other panel: Worlds, Seven worlds, Future Earth, Black Mountain, Founders Collection, Lemuria Village, Sanctuary, World, AR / VR, My look, Wallet, Settings, Account, About Lemuria Worlds, character and wallet from Playground, Back to Playground |

All 16 portal pages are kept: Home, journey, missions, world, communities, academy, create, worlds, challenges, ar-vr,
settings, members, steward, onboarding, land, wallet.

## Old addresses

| Old address | Now |
|---|---|
| `/` | Home |
| `/portal`, `/world-portal`, `/play` | Home |
| `/portal?depth=portal` | Start Game (character choice), over the world |
| `/portal?depth=world` | the world, playing |
| `/portal/<page>` | that panel |
| `/community` | Community, wide |
| `/worlds`, `/worlds/gallery` (`?world=`) | Seven worlds, wide |
| `/worlds/future-earth`, `/worlds/black-mountain` (`?building=&scenario=&enter=`) | Future Earth, wide |
| `/worlds/residences` (`?residence=`), `/worlds/residences/<id>` | Founders Collection, wide |
| `/worlds/village` (`?building=`) | Lemuria Village, wide |
| `/regenerate` (`?world=`) | Regenerate, wide |
| `/activities`, `/activity-studio` | Activities, wide |
| `/avatar`, `/higher-self` | My look, wide |
| `/worlds/living-earth` | Living Earth as a full-screen world ([design](LIVING-EARTH.md)) |
| `/sanctuary`, `/worlds/lemurian-sanctuary` | the Sanctuary as a full-screen world |
| `/sanctuary?district=…#village-guide` | the Sanctuary with its Village panel open |
| `/sanctuary#sanctuary-xr` | the Sanctuary with its AR / VR panel open |
| `/builder`, `/world-builder` (`?template=&mode=`), `/build-future-earth` | Build, full |
| `/account` | Account, wide |
| `/sign-in`, `/auth/callback` | unchanged, on their own |
| any other address (`/missions`, `/connect`, …) | the "This page is on Playground" panel, side |

## Block by block

### `/` the old front page

| Block | Now in |
|---|---|
| Eyebrow, "Enter the worlds of Lemuria", concept text, Black Mountain proposal line | About Lemuria Worlds |
| Enter Lemuria | Home: Start Game; also About |
| About Lemuria (website link) | About |
| 7 doors | About; each door is also in the bar or More |
| Worlds list, 7 with categories | About; also Seven worlds |
| Multiplayer note | About |

### `/portal` Home

| Block | Now in |
|---|---|
| Brand, motto, search, inbox, communities, account, sign in | Home top bar (hidden inside Playground, except search) |
| Left menu of 16 pages, character, wallet, account, Back to Playground | the bar and More |
| Profile: portrait, name, path, Verified progress, Higher Self, Wallet, My missions, Impact | Home, left |
| "The World Portal", tagline, Start Game, Explore the village | Home, centre |
| Explore / Meet / Challenges / AR-VR | Home, centre |
| Village map | Home, right, beside the Black Mountain map |
| Today's Focus | Home, right |
| Featured missions | Home, right |
| Black Mountain card | Home, right; opens the Map panel |
| Progress card | My journey |
| Gather Together, Community Circle | Communities |
| Launchers: My Higher Self, Future Earth, Academy, Create & Build | World |
| Start Game screen: character choice, consent, shared entry, first journey chapters | Start Game (`?depth=portal`) |
| "Your regeneration journey" | World |
| Explore other Lemuria worlds | World |
| Portal destinations and "Explore related missions" | World |
| Today's focus links (missions, Build Future Earth, World Builder, Activities, community design) | World |
| Social preview note | World |

### `/community`

| Block | Now in |
|---|---|
| Intro, Your Playground account, Portable character card, Membership, Featured missions, Verified progress, Community Circle, Events | Community, all of them, same order |

### `/worlds`

| Block | Now in |
|---|---|
| World discovery, the 7 world buttons, 3D viewer, downloads, headset, social and the rest of the gallery | Seven worlds, unchanged |
| "Virtual Worlds" list (search, 9 worlds, coming soon, community directory) | was already unreachable: `/worlds` has shown the seven worlds since the gallery replaced it. The code stays where it is |

### `/worlds/future-earth`, `/worlds/black-mountain`, `/worlds/residences`, `/worlds/village`

| Block | Now in |
|---|---|
| Future Earth explorer with its map, projects and places | Future Earth, unchanged |
| Founders Collection: concept note, journey links, 10 cards, explorer with rooms, walk, materials, facts, return | Founders Collection, unchanged |
| Lemuria Village: concept note, journey links, building cards, explorer | Lemuria Village, unchanged |

### `/regenerate`, `/activities`, `/avatar`

| Block | Now in |
|---|---|
| Regenerate: intro, journey, seven world buttons, learning activity, mission links, Black Mountain card | Learn › Regenerate |
| Activities: intro, activity buttons, player, station production (prompt, copy, export, note), portal link | Learn › Activities |
| Avatar: 3D stage, look, movement, licence note, "Walk into the Sanctuary" | My look |

### `/sanctuary`

The world fills the screen. Everything else opens over it.

| Block | Now in |
|---|---|
| Title, "World 01 · concept preview", text | Sanctuary › Journey |
| The world, movement pad, Run, Orbit view, Return to arrival, name, gait, portals found | on the world |
| Village actions: guide, sit, meditate, walk to select, go, wave, heart greeting | Sanctuary, the action row over the walk |
| Journey · Discovery: 4 districts, Guide me | Sanctuary › Journey |
| Near-portal missions, each portal's missions, practice note, evolution | Sanctuary › Journey |
| Community Circle: gathering, controls | Sanctuary › Community Circle |
| Village guide (`#village-guide`, `?district=`) | Sanctuary › Village guide |
| Stewardship | Sanctuary › Journey |
| Comfort controls | Sanctuary › Controls & comfort |
| From `worlds/l61-09`: Explore controls, First person, Crouch, Visit village buildings | Sanctuary, the action row over the walk |
| From `worlds/l61-09`: keys, turn speed, reduced motion | Sanctuary › Controls & comfort |
| From `worlds/l61-09`: garden observation and practice | Sanctuary › Journey |
| AR scale and rotation, headset, export tabletop, download, edit assets, Quick Look, safety text (`#sanctuary-xr`) | Sanctuary › AR / VR |
| Links to My look, portal, worlds, Black Mountain, residences, community, Asset Studio, spatial | Sanctuary › Links |

### Page headers

The old site header (Sanctuary, Seven worlds, Avatar, World portal, Learn, Real impact, Back to Playground, account)
is not drawn inside panels: the bar and More hold the same links.

## Links that used to leave for missing pages

`/missions`, `/progress`, `/my-missions`, `/connect`, `/communities`, `/challenges`, `/create`, `/settings`, `/help`,
`/tools`, `/spatial`, `/zomes`, `/asset-studio` and `/community-design` are not pages of this site. Links with a panel
of their own go to it; the others open the "This page is on Playground" panel, which links to the same page there.

## Wording that stays

"Proposal, not surveyed, acquired or entitled" on the map; the concept, preview and no-invented-activity notes stay
with the blocks they belong to.
