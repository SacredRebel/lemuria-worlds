# The Celestial Kingdom: The Twelve Celestial Gates

An imagined sky world (L75-05). **Since L78-04 it is in the app** at `/worlds/celestial-kingdom`, behind a gate in Living Earth, whenever its models are in the build (`npm run assets:realms`); see [MULTIVERSE.md](MULTIVERSE.md). It is not deployed.
Source: `app/src/worlds/celestial/` and `assets/source/celestial/`.

## The journey
| Gate | Island | Asked of the players |
|---|---|---|
| 1 | Lanternrest, floating village | Light the lanterns, walk out a constellation |
| 2 | Verdance, cosmic gardens | Gather and plant comet seeds, first glide through rings |
| 3 | Farsight, observatory | Climb the ramp, find Vega, Altair and Deneb in the telescope |
| 4 | Aurelion, golden temple | Align three rings, hold two plates at once. Gives free flight |
| 5 | The Scriptorium, library | Read three star tablets, answer the reader |
| 6 | Lunessa, moon temple | Order the phases, strike in time with the moonbeam |
| 7 | Solarch, solar sanctuary | Turn four mirrors to one lens |
| 8 | Tessera, palace of geometry | Carry the five solids to their stands |
| 9 | The Long Falls | Ring chimes, ride the wind to the spring |
| 10 | Asterism, constellation sanctuary | Walk two larger figures |
| 11 | Worldgate, planetary gateway | Align four orbits, strike with the sun's hand |
| 12 | Resonance, harmonic isle | Play three lines on the stones, hold the chord together |
| Finale | The Grand Council | Build the last bridge, enter, let twelve lights arrive |

Alone, a player leaves an echo where a second person would stand. Together, steps, dials and notes are shared.

## Files
`plan.ts` land and collision, `gates.ts` missions and rules, `body.ts` walking, gliding, flying, `company.ts` who else is here, `world3d.ts` models and levels of detail, `materials.ts`, `sky.ts`, `stage.ts` puzzles and particles, `hero.ts`, `sound.ts`, `ui.ts`, `game.ts` the loop, `Celestial.tsx` the React door. `pilot.ts` is only for checks. `plan`, `gates`, `body` and `company` use neither three.js nor the browser's page.

`scene-manifest.json` (in the source folder) lists every GLB, its triangles, each island's place and its named marks.

## Putting it in the app
Steps 2 to 4 are done (L78-04). Step 1 is open for CI, step 5 is not written.

1. **Models.** Run `python3 build.py` and `node compress.mjs` before `vite build`, or publish the 32 GLBs (18 MB) with the other generated assets. They are served from `/worlds/celestial/`. CI would need `pip install bpy`.
   Then add a `celestial-kingdom` group with its own budget class to `assets/canon.v1.json`. It is left out now, because `npm run assets` does not make these files and `assets:audit` would call them missing. The near islands (up to 1.4 MB) are heavier in triangles than the `world` class allows and are Meshopt compressed, which the audit must then read.
2. **Route.** In `app/src/App.tsx`: `const Celestial=lazy(()=>import('./worlds/celestial/Celestial'));` and `<Route path="/worlds/celestial-kingdom" element={<Celestial/>}/>`.
3. **Dashboard.** In `app/src/game/dashboard/places.ts`: `{id:'celestial-kingdom',path:'/worlds/celestial-kingdom',label:'Celestial Kingdom',Icon:Sparkles,size:'full',ownWorld:true}`.
4. **Held under a menu (optional).** Add it to `HELD_WORLDS` in `game/world-rest.ts` and `SCENES` in `game/scenes.ts`, and use `element={null}` for the route, as Skysea does.
5. **Lemuria Live (not written).** `live/protocol.ts` must know the place `celestial` in `splitPlace`, accept a height up to 260 m and the acts `air`, `glide` and `fly`, and carry `note:{n,k}`. The server's speed limit (10 m/s) is below gliding (13.5) and flying (15). Then a `live-company.ts` like Skysea's implements `Company`. This needs the platform lane.

A guest's save is `lemuria.celestial.v1` in the browser; an account has its own, and its finished gates travel with it ([MULTIVERSE.md](MULTIVERSE.md)). Playing awards nothing.
