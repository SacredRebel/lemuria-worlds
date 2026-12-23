// Recovers the two-storey retreat lodge (L59 alternative LG-R1: the original 24 keys, each with its own bathroom) for the
// resort: assets/source/l66/lodge-r1.json. The one-level importer lists this building as not covered. Nothing is redrawn;
// numbers are the drawings' own, rounded to 1 mm.
// Usage: node scripts/assets/import-l59-lodge.mjs <black-mountain-spatial checkout> [--check]
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
const root = process.argv[2]; if (!root) throw Error('Give the path of a black-mountain-spatial checkout.');
const dir = 'docs/master-plan/l59/drawings/packages/c-retreat/lodge-r1', out = new URL('../../../assets/source/l66/lodge-r1.json', import.meta.url);
const mm = (v) => (typeof v === 'number' ? +v.toFixed(3) : Array.isArray(v) ? v.map(mm) : v), hash = (b) => createHash('sha256').update(b).digest('hex');
const a = readFileSync(join(root, dir, 'production-l59.json')), b = readFileSync(join(root, dir, 'drawings.json')), p = JSON.parse(a), d = JSON.parse(b), names = Object.fromEntries(d.room_schedule.map((r) => [r.id, r.name]));
const roomOf = Object.fromEntries(Object.entries(d.furniture).flatMap(([room, list]) => list.map((i) => [i, room]))), level = Object.fromEntries(d.room_schedule.map((r) => [r.id, r.level]));
const doc = {schema: 'lemuria.lodge.v1', id: p.id, name: d.name, status: 'L59 design drawings: not surveyed, engineered, approved or entitled', source: {repository: 'SacredRebel/black-mountain-spatial', path: dir, production: hash(a), drawings: hash(b)},
  envelope: {W: d.envelope.W_m, D: d.envelope.D_m, eave: d.envelope.eave_m, top: d.envelope.top_m, storey: d.envelope.floor_to_floor_m},
  floors: p.floors.map((f) => ({level: f.level, z: f.ffl_z_m, rooms: f.rooms.map((r) => ({id: r.id, name: names[r.id] ?? r.id, kind: r.kind, area: r.area_m2, poly: mm(r.poly_m)}))})),
  walls: p.walls.map((w) => ({level: w.level, a: mm(w.a), b: mm(w.b), z0: mm(w.z0_m), z1: mm(w.z1_m), t: w.thickness_m, type: w.type, material: w.material})),
  openings: p.openings.filter((o) => o.type !== 'skylight').map((o) => ({id: o.id, level: o.level, type: o.type, at: mm(o.at_xy), n: o.normal.map(Math.round), w: mm(o.width_m), z0: mm(o.z0_m), z1: mm(o.z1_m), ...(o.leaf ? {leaf: o.leaf} : {}), ...(o.between ? {between: o.between} : {})})),
  roof: p.roof_faces.map((f) => ({kind: f.kind, pts: mm(f.pts3)})), materials: {wall: p.materials.exterior_wall, roof: p.materials.roof},
  entrances: p.entrances.map((e) => ({door: e.door, main: e.main, canopy: e.canopy ? {w: mm(e.canopy.width_m), d: mm(e.canopy.depth_m), z: mm(e.canopy.soffit_z_m)} : null})),
  furniture: Object.entries(d.furniture).flatMap(([room, list]) => list.filter((i) => i.bbox_m).map((i) => ({room, level: level[room], kind: i.kind, bb: mm(i.bbox_m)})))};
const text = JSON.stringify(doc) + '\n';
if (process.argv.includes('--check')) { if (readFileSync(out, 'utf8') !== text) throw Error('lodge-r1.json does not match the drawings'); } else writeFileSync(out, text);
console.log(doc.name, doc.floors.map((f) => f.rooms.length + ' rooms').join(', '), doc.furniture.length, 'pieces');
