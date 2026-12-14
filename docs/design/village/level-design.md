# Level: Lemuria Village (arrival), Black Mountain territory L

World-team document (V34, `.claude/skills/team-world`, adapted from the Claude Code Game Studios level-design template). Conceptual design only. Black Mountain Ranch is a proposal: not surveyed, georeferenced, acquired or entitled (AGENTS.md rule 2).

## Quick reference

- **Area:** Black Mountain Ranch proposal, territory L, "Lemuria Village (arrival)". It sits on the twin's highway frontage (twin `program.geojson`, id `lemuria-village-arrival`).
- **Type:** arrival and gathering area. Non-combat: arrival, orientation, shared meals, buying from the farm and makers.
- **Play time:** 5–8 minutes for all three buildings. About 2 minutes for one.
- **Prerequisite:** none. It opens from the Black Mountain twin page, the Founders Collection or its own link (`/worlds/village`).
- **Status:** Graybox (generated GLBs at LOD0 and LOD1, walkable). The art pass is the art bible below. The plaza assembly is the next layer.

## Narrative context (world-builder)

| Fact | Canon level | Source |
|---|---|---|
| Territory L is the arrival: visitor centre, farm stand and commons on the frontage lots, then a resort arrival and agrihood behind | Established | twin `program.geojson` `why_here` |
| A farm stand of 400 sq ft or less is a small agricultural sales facility (the lightest permit path) | Established | twin `program.geojson` `permit_path` |
| Shops, dining and galleries as a commercial village are not permitted under the current zoning and need a rezone (phase 3) | Established | twin `program.geojson` `permit_path`, `scenarios.json` phase 3 |
| Farm stand 9 × 4 m, 1 storey, 3.0 m, flat roof, phase 1 (b029) | Established | twin `structures.geojson` |
| Visitor centre and commons 32 × 16 m, 1 storey, 5.0 m, gable, phase 2 (b105) | Established | twin `structures.geojson` |
| Village shop row 22 × 12 m, 2 storeys of 3.6 m, gable, phase 3, eight placements (b115–b122) | Established | twin `structures.geojson` |
| Village plaza 40 × 28 m, phase 2 (b076) | Established; not built here | twin `structures.geojson` |
| Coast live oak, chaparral and sage, limestone and fieldstone, rammed earth, living roofs | Provisional (regional ecology and the Founders kit; not a site survey) | `docs/design/asset-canon.md`, residence generator |

Contradictions check: none. The twin gives the farm stand a flat roof, and this concept uses a flat living (sod) roof. The twin's heights are massing heights, read here as eave heights over the 0.30 m plinth, with gable ridges above them (see Technical notes).

**Emotional target:** you have arrived somewhere that grows its own food and makes its own things, and you are welcome before you have decided anything.

## Layout (level-designer)

Each building is its own site, in the twin's local frame (+Z is the front, facing the arrival road). The placements belong to the twin lane, and this layer does not move them.

```
        Farm stand (9 x 4)                Visitor centre and commons (31 x 11)
   +---------------------+           +-------------------+----------+
   | [@] counter         |           | commons hall  [!] |[D] visitor|
   |                     |           | hearth  tables    |  desk [@] |
   +--------[D]----------+           +---[D]---------[=]-+---[D]----+
   | pergola market table|           | pergola terrace   |          |
   +---------------------+           +-------------------+          |
           [=]                                 [S]------------------+
           [S] road

        Village shop row (21.6 x 9, studios above, gallery 22 x 12)
   +----------------------------------------------------------+   <- timber gallery (balcony) at +3.9 m
   |  [^] studios (upper)                                      |
   +-------------+--------------------+-----------------------+
   | shop  [D]-> | café and bakery [^]| <-[D] makers gallery   |
   +----[D]------+--------[D]---------+---------[D]-----------+
   ===================== arcade under the gallery ====================
                             [S] street
```

### Critical path

1. Arrive on the road at the farm stand. The stepping-stone path leads under the vine pergola to the stand's glazed front (the only door).
2. Go on to the visitor centre. Its entry is at the visitor wing (desk and model table). A door through the shared wall leads into the tall commons hall, and the hall's own terrace door opens to the pergola terrace.
3. Go on to the shop row. Enter the café from the street under the arcade. Shops and gallery connect through the shared walls, and each has its own street door. The timber stair along the café's back wall climbs 20 risers of 180 mm to the studios, and the studios open onto the timber gallery that wraps the building.
4. Step outside and return to the road (Step outside).

### Points of interest

| Location | Type | Purpose |
|---|---|---|
| Farm stand counter | Story beat [!] | The ranch's food, sold where it is grown |
| Commons hearth and long tables | Rest | Shared meals; the social heart |
| Visitor model table | Orientation [!] | Where the proposal is explained, clearly labelled as a proposal |
| Café stair | Leading line [^] | Draws you up to the makers' studios |
| Studio gallery | View [?] | Overlooks the street and the arcade |

### Non-combat encounters

| ID | Position | Type | Description |
|---|---|---|---|
| V-01 | Farm stand | Arrival | The first person you meet would stand here: a host point for a later mission, none today |
| V-02 | Visitor desk | Orientation | Labels and links for the proposal and the Founders Collection |
| V-03 | Commons | Gathering | Where a future Playground event could be held. Nothing live is shown (AGENTS.md rule 4) |
| V-04 | Studios | Making | Makers' benches, where a later creation activity could hook in |

### Pacing

```
Calm 10 |  *                       *
      8 |    *     *  *               *   *
      6 |      * *      *  *        *
      4 |                    *  *
        S--stand--terrace--visitor--commons--shops--stair--studios--E
```

Quiet at the road, fuller in the commons, intimate in the studios, and a view from the gallery.

### Audio direction

Wind in the oaks and chaparral, distant birds and the low murmur of a market. Inside the commons, a soft room tone with a crackling hearth, and in the café, cups. No music cues are added in this batch.

### Visual direction

See `art-bible.md`. The landmarks are the commons gable (the tallest roof), the arcade and gallery of the shop row, and the vine pergolas. The camera and section-cut rules of the residences (`residence-view.ts`) apply unchanged.

## Technical notes (technical-artist)

| Building | Twin w × d, height, storeys | Concept footprint | Eave / ridge | LOD0 tris / draws | LOD1 tris / draws | Doors | Rooms |
|---|---|---|---|---|---|---|---|
| Farm Stand | 9 × 4, 3.0 m, 1 | 9 × 4 (36 m², ≤ 37.2 m² = 400 sq ft) | 2.9 / 3.3 (flat living roof) | 2,476 / 9 | 328 / 2 | 1 | 2 |
| Visitor Centre and Commons | 32 × 16, 5.0 m, 1 | 31 × 11 | 4.7 / 7.1 | 3,888 / 11 | 672 / 2 | 3 | 3 |
| Village Shop Row | 22 × 12, 7.2 m, 2 | 21.6 × 9 (gallery 22 × 12) | 6.9 / 9.3 | 4,600 / 11 | 716 / 2 | 6 | 4 |

- Generator: `app/scripts/assets/village-family-generator.mjs`, on the residence kit. The kit now accepts a site, an envelope, a budget, GLB labels and new room uses per concept; residence outputs are byte-identical (`--check`).
- Units are metres, +Y up and +Z front, with the origin at grade under the footprint centre. The `interaction` node matches the residences, and the files are registered in `assets/canon.v1.json` (group `lemuria-village`, territory L now "produced").
- Ridge heights: the twin records massing heights. Here the eave stays at or below them (plus the 0.30 m plinth), and pitched roofs rise above the eave as in the twin's own gable roof type. Whether the twin's height means eave or ridge is a question for the twin lane.

## QA (qa-tester)

- `app/tests/village-family.test.ts`: twin fit (footprint, eave, storeys, the 400 sq ft stand), canon registration, reproducibility, audit and budgets, labels, the residence outputs unchanged, every rendered doorway open at both LODs, the rooms of this layout, every room reached from the road with the traveller in sight at every 10 Hz step, and the links.
- `app/scripts/residence-check.mjs` (CI): the village collection at desktop and 390 px. On desktop it tours all three buildings and every room (settled view, traveller in sight, no single-surface frame); at 390 px it tours the shop row. It also checks the deep link, the number alias and the unknown-link notice. A `territory-l` contact sheet is printed to the log.
- Needs a human: a real phone, the owner's eye on the look, and the twin lane on how to read heights.

## Not in this batch

The plaza (b076, 40 × 28 m), and assembling the three buildings, the plaza and the drive into one walkable village scene at the twin's placements. Signage, people, audio and missions are also later.
