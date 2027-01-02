// Lemuria Village (arrival), Black Mountain territory L: the second asset family of batch 2 (V34).
// Conceptual design studies only: not approved drawings; not surveyed, engineered or entitled. Black Mountain
// Ranch stays a proposal (AGENTS.md rule 2). Designed with the world team (.claude/skills/team-world): place and
// layout in docs/design/village/level-design.md, look in docs/design/village/art-bible.md.
//
// Every building is sized from the Black Mountain twin's own massing (SacredRebel/black-mountain-spatial,
// structures.geojson, read only): width and depth are the footprint, and the eave stays at or below the twin's
// height. They are built with the founding-residence kit (residence-family-generator.mjs), so the GLBs carry the
// same interaction node and the Founders Collection explorer walks them unchanged.
// Usage: node scripts/assets/village-family-generator.mjs [--check]
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {FLOOR, footprint, identity, writeGlb} from './residence-family-generator.mjs';
import {village as craft} from './village-craft.mjs';

const family = {generator: 'Lemuria village family v1', provenance: 'project-original procedural geometry (village-family-generator.mjs on the residence kit)'};

// twin: the twin's own record (type, building ids, width, depth, eave height, storeys, scenario phase).
export const VILLAGE = [
  {id: 'village-01-farm-stand', name: 'Farm Stand', family, craft,
    idea: 'A small timber stand with a living roof at the road: the ranch\'s produce on a stone counter, a vine-shaded market table in front.',
    twin: {type: 'farm_stand', ids: ['b029'], width: 9, depth: 4, height: 3.0, storeys: 1, phase: 'phase1', note: 'Small agricultural sales facility of 400 sq ft or less (the twin\'s own label)'},
    envelope: {width: 9, depth: 4, height: 3.3}, site: {width: 20, depth: 16},
    volumes: [{x: 0, z: 0, w: 9, d: 4, h: 2.6, mat: 'timber_light', roof: 'sod', glass: ['s'], use: 'stand', overhang: 0.9}],
    terrace: {x: 0, z: 3.6, w: 9, d: 3.2, pergola: true}, trees: [[-7.2, -4.5, 0.85], [7.5, 5.8, 0.7]], entry: [2, 6.8]},
  {id: 'village-02-visitor-centre', name: 'Visitor Centre and Commons', family, craft,
    idea: 'A tall limestone commons hall for gatherings and shared meals, joined to a low rammed-earth visitor centre where the proposal is explained.',
    twin: {type: 'visitor', ids: ['b105'], width: 32, depth: 16, height: 5.0, storeys: 1, phase: 'phase2', note: 'Visitor centre and commons'},
    envelope: {width: 32, depth: 16, height: 7.6}, site: {width: 38, depth: 28},
    volumes: [{x: -6.5, z: 0, w: 18, d: 11, h: 4.4, mat: 'limestone', roof: 'gable', glass: ['s', 'n'], use: 'commons'},
      {x: 9, z: 1.5, w: 13, d: 8, h: 3.4, mat: 'rammed_earth', roof: 'sod', glass: ['s'], use: 'visitor'}],
    terrace: {x: -6.5, z: 7.3, w: 16, d: 3.6, pergola: true}, trees: [[-14.5, -9.5, 0.9], [14.5, -9, 0.85], [14, 10, 0.75], [-14, 10, 0.7]], entry: [9, 10.5]},
  {id: 'village-03-shop-row', name: 'Village Shop Row', family, craft: {...craft, lean: true},
    idea: 'Three shopfronts (a shop, a café and bakery, a makers\' gallery) under a timber gallery of studios, with an arcade along the street.',
    twin: {type: 'village_shop', ids: ['b115', 'b116', 'b117', 'b118', 'b119', 'b120', 'b121', 'b122'], width: 22, depth: 12, height: 7.2, storeys: 2, phase: 'phase3', note: 'Village shop row: shops, dining and galleries need a rezone (the twin\'s program note)'},
    envelope: {width: 22, depth: 12, height: 9.9}, site: {width: 30, depth: 22},
    volumes: [{x: -7.2, z: 0, w: 7.2, d: 9, h: 3.25, mat: 'plaster', roof: 'none', glass: ['s'], use: 'shop'},
      {x: 0, z: 0, w: 7.2, d: 9, h: 3.25, mat: 'limestone', roof: 'none', glass: ['s'], use: 'cafe'},
      {x: 7.2, z: 0, w: 7.2, d: 9, h: 3.25, mat: 'rammed_earth', roof: 'none', glass: ['s'], use: 'gallery'},
      {x: 0, z: 0, w: 19, d: 9, h: 3.0, mat: 'timber_light', roof: 'gable', glass: ['s'], use: 'studio', base: 3.6, balcony: true, levelName: 'studios and gallery', floorLift: 0.012}],
    trees: [[-12.5, 8.2, 0.8], [12.6, 8.6, 0.85]], entry: [0, 8],
    // Interior timber stair along the café's back wall climbs east to the studios; the studios open onto the gallery.
    // Shop ceilings stop 0.10 m under the gallery floor and the studio floor sits 12 mm above the gallery slab, so no
    // two surfaces are coplanar (V34 review: z-fighting in the studios).
    stair: {vol: 3, axis: 'x', dir: 1, at: -3.4, start: -2.4, width: 1.1, from: 0.3, mat: 'timber', going: 0.24},
    extraDoors: [{vol: 3, side: 's', coord: 0}, {vol: 0, side: 's', coord: -7.2, interaction: 'outside'}, {vol: 2, side: 's', coord: 7.2, interaction: 'outside'}]},
];

/** Eave height (top of the highest wall above grade), the number compared with the twin's massing height. */
export const eaveOf = (c) => Math.max(...c.volumes.map((v) => FLOOR + (v.base || 0) + v.h));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = new URL('../../../assets/export/worlds/village/', import.meta.url);
  mkdirSync(root, {recursive: true});
  const manifest = {generator: 'village-family-generator.mjs', status: 'conceptual', territory: 'L', area: 'Lemuria Village (arrival)', assets: []};
  for (const c of VILLAGE) for (const lod of [0, 1]) {
    const r = writeGlb(c, lod), file = c.id + (lod ? '-lod1' : '') + '.glb', path = new URL(file, root);
    if (process.argv.includes('--check')) { if (!Buffer.from(r.bytes).equals(readFileSync(path))) throw Error('Non-reproducible village building: ' + file); }
    else writeFileSync(path, r.bytes);
    const f = footprint(c);
    manifest.assets.push({id: c.id + (lod ? '-lod1' : ''), concept: c.id, name: c.name, lod, file, triangles: r.triangles, drawCalls: r.drawCalls, bytes: r.bytes.length, colliders: r.colliders, doors: r.doors, rooms: r.rooms, stairs: r.stairs,
      ...(lod ? {} : {idea: c.idea, twin: c.twin, eave: +eaveOf(c).toFixed(2), ridge: +f.height.toFixed(2), ...identity(c)})});
    console.log(file, r.triangles, r.drawCalls, r.bytes.length);
  }
  if (!process.argv.includes('--check')) writeFileSync(new URL('manifest.json', root), JSON.stringify(manifest, null, 2) + '\n');
}
