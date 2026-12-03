# Higher Self v5 — editable sources

| File | Edit it to change |
|---|---|
| `src/lib/playground/higher-self-motion.mjs` | All 13 clips (keyframe source, named axes, presets) |
| `src/lib/playground/avatar-pilot.mjs` | How motion is sampled onto the 80-joint rig (accessor sharing, 512 budget) |
| `linen_wardrobe.py` | Linen tones, weave, garment masks; writes the two `*-linen.png` |
| `higher-self-*-linen.png` | Body colour textures (paintable in any image editor) |
| `src/lib/playground/higher-self-dress.mjs` | Texture swap, materials, pendant/cord/cuff fitting |
| `import_to_blender.py` | Opens a built GLB in Blender and saves an editable `.blend` (not run here: no Blender) |

Rebuild (needs the pinned MIT Rocketbox sources; hashes in `src/data/stock-human-avatars.v1.json`):

```
python3 -I assets-src/higher-self/linen_wardrobe.py <m006_body_color.png> <f007_body_color.png> assets-src/higher-self
node scripts/build-higher-self-avatars.mjs <dir with aarav.glb ananya.glb>          # writes GLBs + manifest
node scripts/build-higher-self-avatars.mjs <dir> --check                              # CI reproducibility gate
node scripts/capture-higher-self-v5-evidence.mjs                                       # Chromium evidence
```
The body PNGs are pulled from the source GLB images `m006_body_color` / `f007_body_color`.
