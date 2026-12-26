# Lemuria: The Hidden World (mission L74-07)

The editable production code for the 2-minute film, its 60-second cut, 30-second teaser and vertical version.
No film files, frames, models or textures are stored here (AGENTS.md rule 6).

**Standing:** every building shown is a proposal. Not surveyed, not georeferenced, not acquired, not entitled, not built.
The films are architectural visualization and conceptual cinematic, never gameplay, and say so on screen.

**Status on 26 December 2026:** finished. All 23 new shots are rendered and the four versions are exported. `REFERENCE-BIBLE.md` lists each shot, the model behind it, and how many of its frames were rendered; the rest of a half-rate shot is filled in by optical flow. Picture is native 1920x1080; the 4K files are enlarged from it, with titles drawn at 4K. There is no 8K.

| File | What it does |
|---|---|
| `src/fetch_kit.py` | downloads the CC0 and MIT plants, skies, surfaces and people |
| `src/build_master.py`, `src/world.py` | build the Black Mountain land, trees and placed buildings |
| `src/add_l72.py` | adds the twelve L72-06 buildings (Temple of Resonance, seven chambers, courts, pavilions) at their candidate sites |
| `src/real.py`, `src/shots_lib.py` | surfaces, planting, wind, people, sky, light |
| `src/shots2.py`, `src/shots3.py` | every shot: camera path, light, people |
| `src/thick.py` | separates building panels stored in exactly the same place, which otherwise render solid black (affects several GLB models, the originals are unchanged) |
| `src/shoot3.py SHOT`, `src/queue4.sh` | render with Blender Cycles; can be stopped and restarted |
| `src/edit3.py film\|cut60\|teaser30\|vertical` | cut, titles, labels, score and sound |
| `src/score.py` | the original music and place sounds, synthesised in code |
| `src/manifest3.py` | writes the reference bible |
| `src/gameplay.mjs`, `src/two_players.mjs` | capture real gameplay (used in the earlier trailer only) |

Paths are the ones of the production machine (`/home/user/film`, plus clones of this repo and of `black-mountain-spatial`), so change them before running. Needs Python with `bpy` 5.3, numpy, scipy, OpenCV and Pillow, and FFmpeg. A shot needs about 7 GB of memory.

**Sources:** land from USGS 3DEP; ground colour contains modified Copernicus Sentinel data 2024; buildings around the site © OpenStreetMap contributors and Microsoft; people and movement from Microsoft Rocketbox (MIT) and Quaternius (CC0); plants, surfaces and skies from Poly Haven (CC0). Music and sound are original. No paid generation was used.

**Held back:** the Temple of the White Buffalo and the Indigenous Wisdom Center are not shown and have no model here. That waits for written permission.
