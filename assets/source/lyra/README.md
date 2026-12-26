# Lyra: source of the city, its people and surfaces

Everything is generated; no outside model, picture or font is used. Python 3.13 with `bpy`, `numpy` and `pillow`.

```
python build.py    raw        # one GLB per building or prop, with baked ambient light (about a minute)
python citygrid.py raw        # the walk grid and the rooms; prints every spot that cannot be reached on foot
python pack.py     raw        # ground, land-use map, plan.json
python people.py   people     # ten rigged bodies with face shapes, full and lite
python textures.py tex        # tiling surfaces
python master.py   raw save lyra-aurelia.blend      # the capital as one editable Blender scene
cd ../../../app && node scripts/assets/pack-lyra.mjs <raw> <people> <tex> <out>     # joins, compresses, writes manifest.json
```

The packed files live in `SacredRebel/black-mountain-spatial`, `docs/master-plan/l75-10/runtime`. `app/scripts/assets/lyra.json`
pins the commit and the manifest's hash; `npm run assets` fetches and checks them. Without a changed pin nothing changes here.
