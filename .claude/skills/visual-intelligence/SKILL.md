---
name: visual-intelligence
description: Author, export and validate physical finishes and geometric details in Lemuria Worlds.
---

Use metres, +Y up and the existing camera, navigation and quality profiles. Check the active branch and the placement authority first. Keep consultation holds and private sources out of public exports.

1. Read app/scripts/assets/l84-visual-dictionary.json. Record each required asset field, including the exact source revision, licence, physical dimensions, moving parts, interaction envelope and export cost. Run node scripts/assets/l84-validate.mjs FILE from app. A structural pass establishes completeness of fields only.
2. Use scripts/assets/physical-library.mjs for the Signature Estate source-name bindings and village joint dimensions. Keep the glTF vertex colour linear. Preserve named doors, navigation extras and artist UVs. Leave undeclared finishes untouched.
3. Run npm run assets and npm run check:l84. Rebuild twice, inspect bounds, compare bytes, draw counts, triangles and collision data. Check the Temple approach, seats, instruments, estate room walks, Lyra and Sky Sea. Follow Tools-skills workflows/character-movement-standard.md before changing shared movement.
4. Repeat the two device profiles in docs/qa/l84. Record captures, projection, render counters, timing method, failures and omissions. Only approve a cost increase after hardware profiling. Evidence from software rendering cannot qualify hardware.
