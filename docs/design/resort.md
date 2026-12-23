# Lemuria World Resort and International Healing Center (L66)

Concept design for a proposal. Not surveyed, engineered, approved, placed or entitled. Places for rest and pleasure: no medical use and no health claim.

- **Walk it:** `/worlds/resort` (13 buildings, 219 rooms). In Living Earth the original lodge stands on its recorded box `b057`; the other twelve stand in labelled "Resort clearings" that claim no site.
- **Editable master:** `app/scripts/assets/resort-design.mjs` (plans, doors, windows, roofs, furniture), `resort-campus.mjs` (layout, water, paths, ground), `resort-fittings.mjs` and `resort-nature.mjs` (furniture, planting).
- **Build:** `node scripts/assets/resort-generator.mjs`. **Check every room:** `npx tsx scripts/resort-walk-check.ts`.

## Original and new

| Building | Origin | Source | What L66 did |
|---|---|---|---|
| Retreat Lodge, 24 rooms, 2 floors | Original | L59 drawing LG-R1 | First walkable model. The drawing gives the stair rooms and doors but no flight: the two stairs (20 risers of 170 mm) are new |
| Guest Lodge of Three Courts, 12 rooms | Original | L63-WR-05 | First walkable model; furniture and court planting new |
| Thermal Bath House | Original | L63-WR-01 | First walkable model; furniture new |
| Movement Hall | Original | L63-WR-02 | First walkable model; furniture new |
| Sauna and Plunge Pavilion | Original | L63-WR-06 | First walkable model; furniture new |
| Arrival House | New | L66 | Drop-off, reception, lounge, library, water court |
| International Healing Center | New | L66 | Cloister, conversation and quiet rooms, library, tea room, gathering hall. It joins the original kitchen hall and three pavilions; it does not replace them |
| Garden Suites, 8 rooms a house | New | L66 | |
| Retreat Villa, 1 room | New | L66 | |
| Water Court Bathing House | New | L66 | Hydrotherapy pools, steam, sauna, four treatment suites |
| Orchard Table | New | L66 | Restaurant, hearth kitchen, garden terrace |
| Meadow Yoga Pavilion | New | L66 | |
| Still Water Pavilion | New | L66 | |

No original file was changed. The original cabins, spa, kitchen hall, healing pavilions and greenhouse stay in `/worlds/drawn` and are used in the campus as they are.

## The room count

The founding proposal names a hotel of 100 rooms. The project's documents also show 300 (concept boards), 36 (the drawn 24-room lodge and 12 cabins) and 142 (the full-vision map: those 36, 6 cabins at the Retreat Center, and two undrawn 50-room hotel wings, `b113` and `b114`).

L66 reaches exactly 100 with low buildings: lodge 24, cabins 12, Three Courts 12 (48 original), five houses of Garden Suites 40 and 12 villas (52 new). They stand in place of the two hotel wings, so the wings must not be added on top.

## Open decisions
1. **Site.** The campus is a layout with its own ground, not a site plan. The map's own land check found no spot in area C that passes for a 41 m building: 95% of the area is mapped landslide or liquefaction zone. A hotel is not a permitted use in the Open Space zone today; the drawn "retreat with sleeping facilities" needs a Conditional Use Permit.
2. **100 rooms or fewer.** Review item RV-RESORT-CAPACITY stays open.
3. **Pools, sauna, kitchen and assembly rooms** need health, fire and building review. Nothing here is engineered.
