# Living Earth (L63-07, grown into the Genesis campaign by L64)

`/worlds/living-earth` is one open, walkable landscape on the recorded ground of the Black Mountain **proposal**. It is not surveyed, georeferenced, acquired or entitled, and the game says so on the start card, in play and on the map. Everything is practice on the player's device: no XP, token, wallet, purchase, land access or verified impact.

## What the player does
Start or continue, choose who to walk as, then follow or ignore 25 missions in four chapters of the campaign *Genesis: the Awakening of Living Earth*.

| Area | Rules live in | Notes |
|---|---|---|
| Ground and streaming | `terrain.ts`, `Land.tsx` | 6.25 × 4.67 km at 5 m, 300 tiles; near tiles stream in, a coarse sheet shows the rest. Pads level the ground under buildings |
| Movement | `movement.ts`, `world-walk.ts` | Walk, jog, sprint, crouch, jump (with coyote time and input buffer), slope speed, sliding on steep ground. Indoors it uses the residences' own walk-in contract |
| Camera | `view.ts`, `Play.tsx` | Third person with collision, first person, cinematic walk, flyover, photo camera |
| Input | `input.ts` | Keyboard (keys can be changed), mouse, touch, standard gamepad. Keys 1–7, Escape and pad buttons 1, 4, 5 stay with the game screen |
| Garden | `garden.ts` | Eight beds; water, soil life, mulch, six species. A teaching model, not agronomy advice. Nothing dies while the player is away |
| Sanctuary | `plot.ts` | 14 × 14 m, seventeen pieces (five unlocked by missions), undo and redo, share codes, grounds, accents, a name. A private design that claims no land |
| Buildings | `Buildings.tsx`, `build-living-earth.mjs` | 42 walk-in buildings: ten where the map names the model, 32 on our own **concept** placements, awaiting approval. The build refuses a spot that would need more than 6 m of cut or fill or meets another building, and lists what it could not place in `world.json` `notPlaced`. Loaded by distance |
| Sun, weather, seasons | `climate.ts`, `air.ts`, `Sky.tsx` | One moving clock: a sun day of 16 minutes, a season of 12 garden days, rain that starts and ends inside its day |
| Wildlife and sound | `wildlife.ts`, `Wildlife.tsx`, `sound.ts` | Fifteen Californian kinds with habitats and hours; a richer community brings more. Sound is made in the browser; no recordings. Calls, water and leaves come from where the animal, the water and the tree are (`nature/spatial.ts`) |
| The lake | `water.ts`, `fish.ts`, `water-look.ts`, `Water.tsx` | The pond the map records: its outline and level are data, its depth is shaped at build time (`carveWater`). Wading, swimming at the surface, rings, two kinds of native fish, reeds |
| Virtual reality | `xr-walk.ts`, `XRPlay.tsx` | The same land, place, missions and buildings in a headset, through the shared `WorldXR` session. Teleport by an arc that lands on the real ground, floors and stairs and never through a wall; steps in the real room; optional smooth walking; snap turn, seated height and vignette from the shared comfort settings. Draws the light picture. **Checked against a scripted headset only, never a real one** |
| Trees | `tree.ts`, `flora.ts` | Six kinds grown limb by limb from a seed (four individuals of oak and sycamore, three of the others), in a full and a light version |
| Native plants (L70-04) | `nature/ecology.ts`, `nature/species.ts`, `scatter.ts`, `nature/floor.ts` | Seven kinds of country (oak woodland, valley oak savanna, grassland, coastal sage scrub, chaparral, streamside, rock) worked out from slope, side of the slope, height, hollows, drainage and soil. 23 plants with their seasons. Sources are listed in `SOURCES`; the numbers in the rules are ours |
| Regenerative plots (L70-04) | `nature/plots.ts`, `nature/crops.ts`, `nature/Farm.tsx` | Orchard, contour field, food forest, medicinal garden and restoration ground: forty places with soil, water, weeds and mulch, stepped once a garden day. **Invented rates.** Sited at build time by `living-earth-farm.mjs`, at least 280 m from the ceremonial and conservation points |
| Field lab (L70-04) | `nature/models.ts`, `nature/FieldLab.tsx` | Reads the ground where you stand; a year of water (TR-55 curve numbers, one public rain gauge), a year of sunlight, twenty years of living land. Each input is shown as published, worked out or assumed |
| Nature's budget (L70-04) | `nature/budget.ts`, `Land.tsx` | Near plants, far outlines, thinning with distance; when frames run long for a while, shrubs drop to as little as 40% and come back slowly |
| Community projects | `civic.ts`, `CivicThings.tsx`, `Community.tsx` | Water, energy, food, housing, learning, making, wildlife. Eleven projects in three stages, three standing choices, why each store moves. **A teaching model with invented numbers** |
| Film | `director.ts`, `Cinema.tsx` | Camera keys, lens, time of day, pictures, video, shot files. `?film=1` opens a frame-exact hook on localhost only |
| Links | `?place=<building id>` | Arrives in front of that building; anything not in the land file is ignored |
| Missions | `missions.ts` | 25, each step proved by something the player did |
| Higher Self | `guide.ts` | Optional written tips, always labelled "AI-written guidance". No model is called and nothing is sent |
| Save | `save.ts` | `lemuria:living-earth:v1:<guest or account>` with the previous copy kept; checked backup files; one tab at a time writes |
| Together | `coop.ts` | Strict message contract over a transport. Together, everyone takes time, weather, season and the animals' clock from the wall clock (`nature/shared-sky.ts`), and tabs share the plots by revision. How animals react to a walker is worked out on each screen. Today: two tabs of one browser. Online rooms stay behind `online-gate.ts` |

## The Listening Land (L70-06)
The story layer, in `app/src/worlds/living-earth/tale/`. An original story, not history and not anyone's tradition: a spring has gone quiet, eight neighbours each keep part of what it needs, and seven notes bring it back.

- **Quests:** 41. Twelve make the story; 29 belong to nine places and to playing together. Two need a second player and are never in the way of the rest. The 25 Genesis missions still count and can be followed from the Journal.
- **What fills them:** talk with answers that are remembered (three lasting choices that the ending comes back to), gathering, making and giving, twelve places to mend in three stages, the garden, short lessons, keepsakes, a pavilion to design, a song to compose, and mending days the neighbours come to.
- **No enemies, no loss, no timers.** Punch, Kick and Block are gone from the controls. A click with the mouse captured does what the screen offers.
- **Worth nothing outside the game.** Ranks and deeds are names. The pavilion is a game design, not a building plan or a claim to land. Lessons at the wellness places say they are not treatment.
- **Where things are decided:** `quests.ts`, `talk.ts`, `tale.ts`, `deeds.ts`, `lessons.ts` and `places.ts` are plain rules with tests. `useTale.ts` joins them to the game. The `.tsx` files only draw.
- **Saving:** every step saves at once on this device, with the save before it kept as a spare and the last three finished quests kept as checkpoints (Settings). A signed-in account also keeps finished quests and the three choices. The pack, keepsakes, garden and pavilion do not fit the account contract yet: they move with the backup file.
- **In a headset** neighbours speak in the message line. Lessons, designing, the song and the lasting choices need the screen.

### For a person testing it
Nobody but scripts has played this from start to end yet. About an hour, on a computer or phone, without signing in:
1. Start a new game. Did you know what to do in the first two minutes? Where did you first feel lost?
2. Play the twelve story quests. Note every time you opened the map because the marker was not enough.
3. At one choice, say aloud why you chose it. Did the neighbours remember?
4. Close the tab in the middle of a quest and come back. Is everything as you left it?
5. Play one place you like (Journal). Would you play another?
6. Tell us: the best moment, the dullest moment, and anything that sounded like a promise about real land, money or health.

## Truth and privacy
- No building placement is approved, surveyed or entitled. Plants and animals are illustrative.
- The pond's shoreline (wetland inventory) and level (2018 lidar) are recorded. Its depth, reeds and fish are illustrative, and the map sheet says so.
- Drainage lines are lines only: the pack does not record flow, so the game never says there is water in them.
- The area of a ceremonial kind in the pack is left out, and the build refuses to place anything there. No parcel, address, well or coordinate is copied or shown.

## How the land gets its real look
On High and Ultra the ground, stones, bark, leaves and grass blades come from photo scans (Poly Haven, CC0). `scripts/assets/scans.mjs` fetches them by hash, `foliage.mjs` cuts single leaves out and lays them into sprays, and `build-surfaces.mjs` packs all of it as KTX2. In the game `render/foliage.ts` loads the sprays and pictures the distant trees from the near ones, so near and far match. Low, phones and headsets keep the painted plants and download none of this. To repin after changing a scan: `node scripts/assets/scans.mjs --pin`. The scans are look-alikes, not photographs of Ojai plants.

## Footpaths, bridges, walls, lanterns and the botanical garden (L74-05)
- **Routes are found, not drawn.** `scripts/assets/living-earth-ways.mjs` looks for the easiest walk over the recorded ground: under about 11% where it can, never through a building, pond or clearing, and never within 200 m of the ceremonial proposal. It turns back on itself where a hill is too steep. Where a walk crosses a drainage line deep enough, it bridges it.
- **The ground is one rule for all**: `ground.natural` is the recorded land, `ground.land` adds pads and footpaths, `ground.height` adds bridge decks. Drawing, planting, walking and physics read the same three. Do not lay a path any other way.
- `ways.ts` holds the rules, `ways-models.ts` the shapes (plain geometry, dressed by the material library), `WaysView.tsx` draws what is near, `render/ways-paint.ts` paints paths, roads, tracks and drainage lines into the ground shader from one distance picture, with the light of the nearest ten lanterns.
- **Botanical garden**: ten beds of native plants round a valley oak, in `nature/botanical.ts`. It uses the land's own 24 kinds.
- Roads and tracks come from OpenStreetMap: only a highway or local road is drawn as paved, because the map does not say what the others are made of. They are drawn where they are recorded, and the land under them is not reshaped.
- `?off=ways` draws none of the built parts, to measure what they cost.

## The masterplan (L78-01)
- **Twenty districts, three kinds of truth.** `world.json` holds `masterplan`: districts, places, street furniture, explorers, portals, how each building is reached, and the order of the grand walk. Every district says what it is: `recorded` (the lake), `proposal` (the territories and the buildings on them) or `game` (gates, plaza, courts, gardens, estates and portals, which claim no site). The menu shows the same words under Map, Places, "The masterplan".
- **Made in the build**: `scripts/assets/living-earth-masterplan.mjs` holds the brief and chooses each new place on the recorded ground: gentle, dry, clear of water, drainage, roads and buildings, 200 m from the middle of the ceremonial proposal. Of the spots that pass, the best has higher ground behind, an open view, winter sun and water near but not under it. `living-earth-plan.mjs` lays the streets and writes the plan. Feng shui is a way to compose here, never a measurement.
- **No recorded or approved placement moved.** The older footpaths and all buildings stand as they were; new walks grow out of the old net. The nine estates of the Signature family stand round one green, in clearings of the game. The Oak Sanctuary has a world of its own.
- **Every building is reached** by a path to its door, or, where no gentle path exists, in a named explorer. `masterplan.access` says which.
- **In the game**: `masterplan/plan.ts` holds the rules, `route.ts` finds the way along the net, `models.ts` the shapes (near and far), `MasterplanView.tsx` draws what is near and gives walls, seats and towers their collision, `PlanSheet.tsx` is the menu page. `?off=plan` draws none of it.
- **White Buffalo** keeps its own identity: the plan has no district, path, label or picture for it, and nothing new comes within 200 m of its middle. The build stops if anything does.
- **To see it all**: `node scripts/masterplan-walk.mjs` walks 7.4 km from the gate to the Grand Portal in one take with the game's own walker (`--film` records it), `node scripts/masterplan-plans.mjs` draws the overview and the district plans, and `node scripts/nature-film.mjs --stills --shots ../docs/film/masterplan-shots.json` takes the pictures. Nothing they write is committed.

## Craft and everyday life (L79-02)
- **Things** (`craft/pieces.ts`, drawn with `craft/shapes.ts`): benches, stone seats, café tables under a parasol, long tables, planters, pots, shelters, fountains, tools, carts, firewood, notice boards, washing, railings and baskets. No model files. Edges are cut back, boards and stones differ a little, joints are sunk, roof tiles lap, gutters are open. Their materials carry the names that `render/library.ts` dresses, so they weather and get wet like the houses.
- **Where they stand** (`scripts/assets/living-earth-daily.mjs`, written to `world.json` as `life`): each family of buildings has its own things. A thing is left out when it would stand in the way of a door, a path, a story spot, a plant, a drainage line or another thing. On the walks there is a seat about every 110 m and a shelter about every 400 m, on ground that is level enough. Rails stand where a walk has a drop beside it.
- **What stops a walker** (`craft/site.ts`): circles, looked up by square.
- **Drawing** (`craft/CraftView.tsx`): within 22 m fine shapes, one draw for each kind and material and one for their shadow; to 150 m plain ones, one draw for each kind; with low detail only plain ones, to 75 m. `off=craft` in the film address leaves all of it out, to see what it costs.
- **Paving** (`render/ground.ts`, `pavedAt`): footpaths are limestone in the village, at the estates' green and at the temple, and turn to gravel stone by stone further out.
- **Doors** (`game/door-leaf.ts`): boarded leaves with frames, hinges and bronze handles on both sides.
- **The Temple of Resonance** (`scripts/assets/import-resonance.mjs`): the map's concept of L72-06, fetched at a pinned commit and checked by hash, without its pictures. It stands on the map's candidate site. The walk comes round the hill to where the land is as high as the floor, so there is no step or steep bank on the way to the south door.
- **To see it**: `node scripts/masterplan-walk.mjs --journey` walks from the gate through the plaza, the village, the Signature Estate, the gardens and the lake into the temple's hall (9.2 km). `node scripts/nature-film.mjs --stills --shots ../docs/film/craft-shots.json` takes the pictures.

## Checks
`tests/living-earth*.test.ts` cover the rules. `npm run check:living-earth` plays the built game in twelve parts; pass part names to run some of them.
`npm run check:tale [part …]` plays the story and every other quest in the built app with real keys, touch and a scripted gamepad (`FILM=1` keeps video, `FROM=save.json` starts from a save).

`node scripts/nature-survey.mjs` counts what grows where. `node scripts/nature-film.mjs` shoots dawn, day, sunset, night and rain from `docs/film/nature-shots.json` in the built game, on a graphics card or without one. With `--shots ../docs/film/landscape-shots.json` it shoots the district between village, lake and sanctuary.

`node scripts/export-unreal.mjs <new folder>` writes an optional package for Unreal Engine: heightmap, splines, instances and GLB. The game never reads it.

## Next
Online rooms once their security acceptance passes, an account save for the garden, sanctuary and unfinished steps (today the account keeps finished missions and the last place), and testing on real phones and graphics cards.
