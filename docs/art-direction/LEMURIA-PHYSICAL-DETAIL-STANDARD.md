# Lemuria physical detail standard

What a surface, a part or a place in Lemuria must say before anyone builds it, and how we check that the game shows it.

- **Data:** [`assets/physical-detail.v1.json`](../../assets/physical-detail.v1.json), with its schema [`physical-detail.schema.json`](../../assets/physical-detail.schema.json).
- **Code it describes:** `app/src/worlds/living-earth/render/` (`library.ts`, `wear.ts`, `micro.ts`, `meso.ts`).
- **Checks:** `app/tests/physical-detail.test.ts` and `app/scripts/detail-audit.mjs`.

Sizes, axes, file names, triangle budgets and picture budgets stay in the [asset canon](../design/asset-canon.md). The [village art bible](../design/village/art-bible.md) stays the guide for style. This page adds how things are made and what the eye should find at each distance.

## 1. The rule

**Write what can be observed or measured.** Words such as "realistic", "premium", "cinematic" or "high quality" do not tell anyone what to build, and the test refuses them in the data.

| Instead of | Write |
|---|---|
| A beautiful rammed earth wall | Lifts 140 mm high, each its own tone. The lift line is broken up and shades 1 to 4 mm. Gravel to 8 mm shows at the foot of each lift. Corners are broken to 20 mm. |
| A realistic wooden door | Leaf 50 mm thick, stiles 115 mm wide, panels 12 mm back from the face, lever at 1.0 m on a 52 mm rose, three 100 mm hinges. |
| Premium linen | Threads 1.2 mm apart, thicker lengths of 20 to 60 mm, a pale rim when seen along the surface, no shine. |

## 2. The twenty things to specify

Each is a field in the data. Leave none out: if one does not apply, say so ("none: opaque").

| # | Item | Field for a material | Field for an object |
|---|---|---|---|
| 1 | Dimensions and proportions | in `construction` | `dimensions` |
| 2 | How it is made | `construction` | `construction` |
| 3 | Primary and secondary material | the entry itself | `materials` |
| 4 | Surface microstructure | `microstructure`, `engine.micro` | `microstructure` |
| 5 | Edges | `edge`, `engine.wear.edge_m` | `edge` |
| 6 | Roughness | `roughness_range` | `roughness` |
| 7 | Reflection | `reflection`, `engine.micro.f0` | `reflection` |
| 8 | Light passing through | `transmission` | `transmission` |
| 9 | Imperfections | `imperfections` | `imperfections` |
| 10 | Weathering | `weathering`, `engine.wear.dirt` | `weathering` |
| 11 | Contact with what is next to it | `contact` | `contact` |
| 12 | Response to light | `light_response` | `lighting` |
| 13 | Shadow | `shadow` | `shadow` |
| 14 | Weight and deformation | `density_kg_m3`, `deformation` | `weight` |
| 15 | Interaction | by object | `interaction` |
| 16 | Movement | by object | `movement` |
| 17 | Viewing distance | `nearest_view_m` | `viewing_m` |
| 18 | Camera | by object | `optics` |
| 19 | Texture density | `engine.texels_per_m` | `texture_density` |
| 20 | Cost while playing | by object | `budget` |

## 3. Three scales

| Scale | Size | Seen from | What carries it |
|---|---|---|---|
| **Macro** | over 1 m | 10 m and more | Model geometry: outline, roof, openings, how it sits on the land |
| **Meso** | 5 mm to 1 m | 1 to 10 m | Real parts where they change the outline or throw a shadow. Relief maps for joints under about 10 mm. Rounded edges on every convex corner |
| **Micro** | under 5 mm | under 1.5 m | A formula in the shader, because a picture that repeats every 2 m ends at 2 to 4 mm a pixel |

**Which tool to use:** if a part is seen against the sky, or stands out more than about 10 mm, model it. If it is a joint or a grain you would feel with a finger, use relief. If it is smaller than that, use the formula.

**When it must fade:** nothing is drawn finer than a pixel. `micro.ts` fades grain out between 0.45 and 2.2 grains a pixel, so a wall across the yard neither shimmers nor costs time.

## 4. What the game draws now

| Part | Numbers | Where |
|---|---|---|
| Grain, fibre, yarn, brush marks | 47 material names; 0.4 to 3 mm; slope 0.03 to 0.5 | `MICRO` in `micro.ts` |
| Pores | From 0 (glaze) to 1 (travertine, oak) | `OPEN` in `micro.ts` |
| Rammed layers | 0.14 m, wandering by about a fifth of a layer | `uBuild.x` in `micro.ts` |
| Mirrored share when faced | 0.036 (cloth) to 0.05 (slate, glaze); metals keep their own colour | `f0` in `micro.ts` |
| Pale rim of cloth | 0.2 to 0.34 of the light around it | `sheen` in `micro.ts` |
| Weave | 1.2 mm for linen, 2.5 mm for wool (it was 6 mm and 11 mm) | `MADE` in `library.ts` |
| Hue of stone and lime | Comes from the material; the small picture files add only light and dark. This removes yellow blocks on pale stone | `library.ts` |
| Standing seams | 28 mm high, 14 mm wide, every 0.5 m, on slopes only | `withSeams` in `meso.ts` |
| Doors | Stiles, rails, beads, panels, lever, rose, keyhole, hinges; panels and beads carry their own shade so they show on Low; at most 900 triangles and 2 draws, as before | `doorLeaf` in `meso.ts` |
| Relief up close | Holds to a pixel of 0.001 mm. Before, relief stopped wherever a pixel was finer than about 1 mm, so walls went flat as one walked up to them | `bendBy` in `library.ts` |
| Rounded and rubbed edges, splash, runs | 3 to 30 mm | `WEAR` in `wear.ts` (from before) |
| Furniture of the resort | Seat cushions 145 mm with an 18 to 30 mm dent, 6 mm cords; cabinet frames 62 mm with the panel 9 mm back; tiles 1 mm uneven; four grades by distance from the eye and room in the budget | `resort-craft.mjs` |
| Village walls, windows and eaves | Corner blocks 520 and 320 mm long in turn; frames 55 mm; sills 50 mm clear; 150 mm copper gutters; seams 32 mm | `village-craft.mjs` |
| Light of lamps indoors | Worked out with shadows and five bounces, one byte a point | `build-room-light.mjs`, `LAMPLIGHT` in `library.ts` |
| Sky Sea and Lyra | Stone, shell, wood, sand, bronze, gold, lapis and cloth by formula at true scale; off on weak devices | `RELIEF` in `skysea/shape.ts`, `CRAFT` in `lyra/look.ts` |

**By setting:** Low and headsets get the door parts only; they load no material maps, so there is no grain and there are no seams. High, Ultra and Cinematic get everything.

**A model with its own pictures** keeps them. If its surfaces carry canon names, it also gets the grain, so it holds up nearer than its pictures do.

## 5. Adding or changing something

1. Find the surface in the data. If it is new, add an entry with all fields. Run `npx vitest run tests/physical-detail.test.ts` from `app/`: it names what is missing.
2. Put the same numbers in the code. The test fails if the data and the code differ.
3. Measure the model: `node scripts/detail-audit.mjs <file or folder>`. It reports what is missing at each scale.
4. Take pictures before and after with the same camera and light:
   - close up: `node scripts/detail-bench.mjs --out <dir> [--src <old checkout>/app]`
   - in the game: `node scripts/render-check.mjs --out <dir> --shots near-earth,near-door,near-post,near-roof`
5. Look at them. Numbers that pass do not make a good picture.

**What the audit checks**
- Macro: the size is a possible size in metres.
- Meso: at least one part is thinner than 60 mm.
- Micro: every building surface has an entry, and its pictures have at least 256 pixels a metre. Plants, water and lamps are left out because they have their own systems.

It cannot judge proportion, taste or likeness to a drawing.

## 6. Not covered yet

These are open. Nothing here should be reported as done.

- **Light through cloth and paper.** The data describes it, marked `"in_game": false`.
- **Cloth that moves, cushions that give, doors that swing by weight.** Cushions have a pressed seat modelled in; it does not answer to a sitter. Doors take 0.6 s whatever they weigh.
- **Sitting on the floor.** The cushions hold a seat point, but the motion set has only a chair pose, so visitors are put on chairs, sofas and benches.
- **Animals** have no entry. **People** have one that describes what is drawn today; it adds nothing new to them.
- **Land, grass, trees, water and daylight** have entries that describe the systems already in the game. This work did not change those systems. Only the door, seam and material numbers are held to the code by the test.
- **Fantasy worlds** use other surface names and their own shaders. Sky Sea and Lyra have relief of their own (section 4); Celestial Kingdom, Star Calendar and Infinite Dream have none.
- **Dust on glass.**
- **Origin of the numbers:** ordinary building practice, chosen for this project. They are not measured from samples and are not a building specification.

## See also

[`L79-01-PRODUCTION-RECORD.md`](L79-01-PRODUCTION-RECORD.md): the production record for new assets, written in the other L79-01 lane. Where the two differ, the numbers on this page win, because a test holds them to the code.
