# Sacred Collection · L63-SG-01 Octave Hearth House

Conceptual design study for the Black Mountain Ranch proposal. Not surveyed, georeferenced, acquired or entitled; not approved drawings, not permit-ready and not structurally certified. It has no placement: the Black Mountain twin shows it only on a labelled candidate spot.

## What it is
A lantern-lit hearth hall at the centre of an octagon of rooms: a φ² ring of three bedrooms, kitchen and dining, a study and two covered terraces, with a natural pool on the south axis.

- **Geometry.** A regular octagon core (circumradius 4.5 m) inside a concentric octagon ring of R = 4.5 · φ² = 11.78 m. Eight radial lines from ring vertex to core vertex make eight equal trapezoid wedges; the two on the east–west axis are covered terraces. The glazed lantern's radius is 0.3 × the core radius.
- **Size.** About 22.2 m flat to flat (23.4 m over the plinth); ridge of the lantern roof about 9 m above grade.
- **Rooms (9).** Hearth hall, entry and boot room, kitchen and dining, east terrace, primary bedroom, bath (through the primary bedroom), bedroom 2, west terrace, study and bedroom 3.
- **Materials.** Rammed-earth outer walls, lime plaster inside, light timber floors, limestone plinth, hearth and terrace paving, standing-seam metal roof, bronze trims, glazed lantern.
- **Furniture.** 64 pieces from the L63 furniture schedule (including terrace chairs and olive planters); every piece is checked against its room and the door paths when the source is exported.

## Source and build
- Source: `app/scripts/assets/sacred/l63-sg-01-octave-hearth-house.json`, exported by the L63-06 lane (`SacredRebel/black-mountain-spatial`, `docs/master-plan/l63/sg01_full_l63.py`). The same lane holds the drawings (A-100 plan, section and elevation; A-500 details), the DXF plan and the specification.
- Build: `node app/scripts/assets/sacred-collection-generator.mjs` (part of `npm run assets`) writes `assets/export/worlds/sacred/`; `--check` proves the files reproduce. The GLBs are never committed.
- Contract: the founding-residence `interaction` node, so the Founders Collection card, explorer, walk and camera serve it. Diagonal walls become chains of small box colliders; their doorway gaps are 0.45 m wider than the axis-aligned 1.25 m route gap so the 0.25 m route grid always finds them. Turned furniture becomes a chain of small boxes along its long side.

## Budgets (canon `building-lod0` / `building-lod1`)
LOD0 4,304 triangles, 11 draw calls, 686 KB. LOD1 816 triangles, 2 draw calls, 124 KB (walls, roofs, lantern and trees; no furniture).

## Not done
- Interior glass doors onto the terraces: the terraces are entered from outside (they are open on the outer side).
- Cycles renders and the Blender package are Codex's (L08 handoff in black-mountain-spatial).
- Engineering, fire (the pack maps the area as CAL FIRE Very High FHSZ, SRA), septic, water and access review; county review.
