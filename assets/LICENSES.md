# Asset register

Every model served by Lemuria Worlds is **built from source** by `npm run assets` (`app/scripts/assets/build-all.mjs`). No model binary is committed to this public repository; CI fails if one is.

Each generator was checked against the archived playground-app binaries at `53bf145`; the results are in `docs/MOVE-LOG.md`.

| Output (served from `assets/export/`) | Made from | Licence | Status |
|---|---|---|---|
| `worlds/lemurian-sanctuary/sanctuary.glb` (textured concept v2) | `build-lemurian-sanctuary.mjs`, project-authored procedural code | Project original | Built in CI |
| `worlds/sanctuary-kit/*.glb` (10 modules and source) | `source-sanctuary-generator.mjs` → `rebuild-sanctuary-kit.mjs` | Project original | Built in CI |
| `worlds/seven-worlds/*.glb` (6) | `build-seven-worlds.mjs` from the kit modules | Project original | Built in CI |
| `worlds/detail/*.glb` (6) | `build-world-detail.mjs` | Project original | Built in CI |
| `worlds/landmarks/*.glb` (7) | `world-landmark-generator.mjs` | Project original | Built in CI |
| `assets/lemuria/{temple,garden}-v1.glb` | `generate-lemuria-assets.mjs` | Project original | Built in CI |
| `assets/avatars/lemurian-linen-{feminine,masculine}.glb` | Body, face, skin, hair, rig and shape keys: Microsoft Rocketbox Female_Adult_07 and Male_Adult_04, as converted by react-ai-voice-avatar@fc1398c (sha256 pinned in `app/src/avatar-pack/data/stock-human-avatars.v1.json`). Linen colour and weave: `assets/source/higher-self/linen_wardrobe.py`. Motion (13 clips): `avatar-pilot.mjs` + `higher-self-motion.mjs` | Rocketbox: MIT, Copyright (c) 2020 Microsoft (full text: `assets/export/assets/rocketbox-license.txt`, also embedded in each GLB). Linen and motion: project original | Built in CI. Generic characters, not a likeness of anyone. |
| V17 character regions inside `lemurian-linen-{feminine,masculine}.glb` (images `lemuria_body_regions`, `lemuria_head_regions`) | Generated data masks (garment, skin, hair, iris) classified from the same pinned Rocketbox body, head and hair-card textures by `assets/source/higher-self/linen_wardrobe.py --regions`; embedded by `app/scripts/assets/character-regions.mjs` | Derived from Rocketbox textures: MIT, Copyright (c) 2020 Microsoft. Classification code: project original | Built in CI. Data textures, not pictures. |
| V17 accessories, hair ties, head wrap and starter items (runtime meshes) | `app/src/avatar-pack/character-attachments.ts`, project-authored procedural geometry (no imported model) | Project original | Generated at runtime. Generic designs; not regalia, ceremony or any real nation's dress. Not the owner's jewellery (still awaiting redistribution approval). |
| `portal/portal-{sanctuary,traveler,earth}.webp` (World Portal artwork) | Mark's files in `SacredRebel/playground-app@31a82fe`, downloaded at build, sha256 pinned in `build-all.mjs` | **Source and licence not recorded: owner to confirm with Mark** | Fetched at build, not committed |
| Pendant and cuff (`build-lemuria-accessories.mjs`) | Project-original procedural geometry | **Owner must confirm public redistribution** | **Not in this repo** (BLOCKERS P6) |
| Dressed V5 avatars with jewellery | As above, plus the pendant and cuff | Blocked with the accessories | **Not in this repo** |
| `quanta/<id>.q2` pictures (none yet) | Each is listed in `assets/quanta.json` and encoded from its `png` by `build-quanta.mjs` | The licence of its source picture, recorded on its own row here | Built in CI |
| `public/lovable-uploads/*.png`, any fal-generated file | Unknown | Unknown | **Not in this repo** |

**Project original** means geometry and textures written by the Lemuria / Playground project's own code. Publishing that code here, in the public repository Paul created for the move, publishes what it generates. The founder explicitly approved public redistribution of these original generated environments and licensed jewellery-free avatars, the reproducible runtime source-generation exception, continued public visibility, and synthetic CI gameplay screenshots on 3 December 2026. [Approval record](https://github.com/SacredRebel/lemuria-worlds/pull/3#issuecomment-7397577550). This does not clear pendant/cuff jewellery, private documents, personal data or other unreviewed assets. Preserve upstream MIT notices and source pins; keep original source archive intact.
