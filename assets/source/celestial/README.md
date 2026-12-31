# The Celestial Kingdom: source

Everything seen in the world comes from these files. Nothing binary is committed.

| File | What it makes |
|---|---|
| `kit.py` | Geometry kit: columns, arches, domes, stairs, ramps, trees, cliffs. Each piece also writes what feet and shoulders can touch |
| `islands.py` | The 13 islands, the bridges, the far continents, the three constellations |
| `things.py` | The traveller, the moving parts of the puzzles, the plants |
| `build.py` | Real-time GLBs (near and far), baked shade, `nav.json`, `scene-manifest.json` |
| `cinematic.py` | One editable `.blend` at 4.5 million triangles with 4K materials and five cameras, and its stills |
| `compress.mjs` | Meshopt compression into `assets/export/worlds/celestial/` |
| `pack_stars.py` | The star catalogue into `stars.ts` |
| `fetch_sources.py`, `sources.json` | Licensed downloads, each pinned by SHA-256 |

```sh
pip install bpy numpy pillow              # made with bpy 5.3.1
python3 fetch_sources.py                  # add --cinematic for the 4K maps
python3 build.py && node compress.mjs     # all models, about 40 s on four cores
python3 build.py traveller flora          # or only some: an island id, bridges, props, materials
python3 build.py nav                      # collision only
python3 build.py cinematic --render --samples 40 --size 1600x900
cd ../../../app && npm run build:celestial      # dist-celestial/page: one page and a models folder
npm run check:celestial                         # plays every gate with real key presses, then two windows and a phone
```

To change an island, edit its method in `islands.py`, rebuild, and run the check: it walks to everything the missions ask for.
A mark placed with `k.mark(name, x, y, z)` appears in the game as `marks(island, name)`.
An island's own frame is metres, y up, +z away from the Council, +x towards the next island.
