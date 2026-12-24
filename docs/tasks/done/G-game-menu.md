# The new game menu in Lemuria Worlds, row by row

What stood where, and where it is now. The menu itself is `app/src/menu` (the same files as `twin/menu` of the map, one fingerprint), its adapter for this game is `app/src/game/new-menu`. Every world hands over its own rows through `useWorldSide`.

| | Before | Now | Walked by |
|---|---|---|---|
| ✓ | bar at the bottom, drawer "You", page panels (`WorldPortal`, `game-screen.css`, `MenuDrawer`) | the five parts Map, Journey, Character, Worlds, Settings | `new-menu-check` |
| ✓ | Home (`WorldPortalHub`), `StartGame` with its place list | the start at `/`: Begin, or Continue where the player last was | `start-game-check` |
| ✓ | Map: Land, Worlds, Places (`MapPanel`, `PlacesPanel`, `Shelf`) | Map, Places (search, kinds, every building); Map, Study (the land, the plan); Worlds (the arches) | `new-menu-check`, `explore-check` |
| ✓ | Missions, challenges, journey | Journey: Playground missions, Done | `browser-check` |
| ✓ | Community, communities, members; `LivePanel`, `LiveHud` | Journey, Neighbours: "In the story", "Here now", "Community". A small bar stays only inside a shared world | `browser-check`, `live/*` |
| ✓ | Steward, onboarding | Settings, Account, only for people with that role | `new-menu-check` |
| ✓ | Academy, activities, regenerate | Journey, Learn | `new-menu-check` |
| ✓ | Create, builder, Future Earth builder | Worlds, last arch "Build your own" | `browser-check` |
| ✓ | You: avatar, wallet, settings, account, AR and VR, about | Character, Look; a link to Playground (nothing about money in the game); Settings; Settings, Comfort; Map, Study | `browser-check`, `xr-browser-check` |
| ✓ | `PlaygroundPanel`, `SpatialPilotPanel`, `WorldPanel`, `RegenerationStations` | their functions in Journey, Missions and Neighbours; no panels of their own | `browser-check` |
| ✓ | Living Earth: bar, quest card, tips, compass, use button, action pads, next card, dance wheel, start card | goal, compass, hand button, views, round buttons on a phone; tips and hints said once; a finished quest lights its note | `living-earth-check`, `walker-check` |
| ✓ | Living Earth: map, journal, pack, settings, community, field lab, Higher Self, film desk, VR | Map, Places and Travel and Study; Journey; Character, Pack; Settings; the film desk and VR open from Travel and Comfort | `living-earth-check`, `tale-check` |
| ✓ | Sanctuary: Journey, Community Circle, Village guide, Controls and comfort, Links, arrow pad | Journey, Missions; Neighbours; Map, Places; Settings; Missions. The arrow pad stays only in the Community Circle, where everyone moves in the same steps | `browser-check`, `explore-*-check` |
| ✓ | Courtyard: heads-up display with Minimal and Cinematic, two drawers | the walking parts; Journey, Missions and Neighbours. The free view of the menu takes the place of Minimal and Cinematic | `browser-check` |
| ✓ | Skysea: title, counter, touch pads, call card, P menu | begins at once; calls in Journey, Missions; finds in Places found; today's things in Done; settings in Settings | `skysea-check`, `skysea-calls-check` |
| ✓ | Seven Worlds: a page of text with a small window | the world fills the screen; its lists are rows | `browser-check` |
| ✓ | Houses, village, estates, resort, sacred, masterworks: page around the 3D view | the house fills the screen; rooms in Map, Places; ways in and out in Travel; About in Study; rooms found in Journey | `residence-check`, `drawn-check`, `masterworks-check` |
| ✓ | Account: saving line, "Add it to my account" for a journey played as a guest | Settings, Account | `account-save-check` |

Old addresses open the right part of the menu (`OPENS` in `GameShell.tsx`). `?menu=new` is gone.

## Different on purpose

- Keys: the menu keeps Tab, R (rest) and C (camera) in every world. In Living Earth crouch moved to X and the next seed to G. All other keys are as before; they can be changed under Settings, Account, "Your Living Earth save", as until now. The change on the Controls page itself comes when `worlds/W2-one-control` is on main.
- Controller: Start opens the menu, View the circle, X is the hand in Living Earth, RB everywhere else.
- Talks and lessons of Mark's story keep their words and their sheet over the land, in the menu's look.
- AR and VR keep a small sheet of their own, because the headset draws into it.

## How fast it draws

Measured on the same machine in the same visit, old pages against the new menu (test machine without a graphics card, so only the comparison counts, not the numbers themselves).

| | Old page | New menu | The same with the menu taken off |
|---|---|---|---|
| A house, computer | 7.2 pictures a second (870 × 610 points) | 4.1 (1440 × 900) | 4.1 |
| A house at about the old size | | 7.4 (1152 × 612) | |
| A house, phone | 13.5 | 11.2 | 11.2 |
| Living Earth, computer | 3.2 | 3.8 | 5.0 |

In a house the menu itself costs nothing that shows; in the Living Earth the numbers swing too much from one look to the next to tell. The houses, the masterworks and the sanctuary were slower only because they now fill the whole screen. So they do what the Living Earth already did (`shared/spatial/screen-pixels.tsx`): a computer that keeps up draws every pixel; one that falls behind draws fewer, in small steps, down to 0.6 a side, which is below the old window's size. The ring of the small map now turns as one finished picture.
