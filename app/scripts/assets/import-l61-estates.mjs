// Copies what the walkable compiler needs from the project's own drawings of the founding estates
// (SacredRebel/black-mountain-spatial) into assets/source/l61/founding-estates.json, with the source commit and a
// SHA-256 for every file read. Geometry: the L61 corrected production files. Names, sizes and furniture: the L60
// drawings. Nothing is redrawn here: numbers are the drawings' own, rounded to 1 mm.
// Usage: node scripts/assets/import-l61-estates.mjs <black-mountain-spatial checkout> [--check]
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = process.argv[2];
if (!root) throw Error('Usage: node scripts/assets/import-l61-estates.mjs <black-mountain-spatial checkout> [--check]');
const L60 = 'docs/master-plan/l60/drawings/estates', L61 = 'docs/master-plan/l61/production', dir = fileURLToPath(new URL('../../../assets/source/l61/', import.meta.url)), out = join(dir, 'founding-estates.json');
const git = (...a) => execFileSync('git', ['-C', root, ...a], {encoding: 'utf8'}).trim();
if (git('status', '--porcelain', '--', L60, L61)) throw Error('The drawings in that checkout have local changes; import only committed drawings.');
const commit = git('rev-parse', 'HEAD'), mm = (v) => (typeof v === 'number' ? +v.toFixed(3) : Array.isArray(v) ? v.map(mm) : v), hash = (b) => createHash('sha256').update(b).digest('hex');
const buildings = [], skipped = [];
for (const name of readdirSync(join(root, L60)).sort()) {
  const file = join(root, L61, name, 'production-l61.json'), plan = join(root, L60, name, 'house/drawings.json');
  if (!existsSync(file) || !existsSync(plan)) continue;
  const bytes = readFileSync(file), draw = readFileSync(plan), p = JSON.parse(bytes), d = JSON.parse(draw), rooms = p.floors.flatMap((f) => f.rooms), area = mm(rooms.reduce((a, r) => a + r.area_m2, 0));
  const names = Object.fromEntries(d.room_schedule.map((r) => [r.id, r.name])), label = d.name, source = {production: hash(bytes), drawings: hash(draw)};
  // Same rule as the L59 import: one level, rectangular rooms on the axes. Everything else is listed, never approximated.
  const slant = (w) => Math.abs(w.a[0] - w.b[0]) > 0.01 && Math.abs(w.a[1] - w.b[1]) > 0.01;
  const why = p.floors.length > 1 ? 'two levels: needs stairs and upper floors' : rooms.some((r) => r.poly_m.length !== 4) || p.walls.some(slant) ? 'curved plan: its walls and rooms are off the axes' : null;
  if (why) { skipped.push({id: p.id, name: label, area, reason: why, source}); continue; }
  const sod = new Set((d.envelope.roof.items ?? []).filter((r) => r.planted).map((r) => r.id));
  buildings.push({
    id: p.id, as: 'estate-' + name, name: label, use: d.use, area, gap: 1.25, envelope: {W: mm(d.envelope.W_m), D: mm(d.envelope.D_m), eave: d.envelope.eave_m, top: d.envelope.top_m}, twinCandidates: [],
    floor: {ceiling: p.floors[0].ceiling_z_m, rooms: rooms.map((r) => ({id: r.id, name: names[r.id] ?? r.id, kind: r.kind, area: r.area_m2, poly: mm(r.poly_m)}))},
    walls: p.walls.map((w) => ({a: mm(w.a), b: mm(w.b), z0: mm(w.z0_m), z1: mm(w.z1_m), t: w.thickness_m, type: w.type, material: w.material})),
    openings: p.openings.filter((o) => o.type !== 'skylight').map((o) => ({id: o.id, type: o.type, at: mm(o.at_xy), n: o.normal.map((q) => Math.round(q) || 0), w: mm(o.width_m), z0: mm(o.z0_m), z1: mm(o.z1_m), ...(o.leaf ? {leaf: o.leaf} : {}), ...(o.between ? {between: o.between} : {})})),
    skylights: p.openings.filter((o) => o.type === 'skylight').map((o) => ({id: o.id, at: mm(o.c_xy), size: mm(o.size_m)})),
    roof: p.roof_faces.map((f) => ({kind: f.kind, pts: mm(f.pts3), ...(sod.has(f.item) ? {sod: true} : {})})),
    // What closes the shell above the walls: gables, fascias, high glazing, oculi, posts, and the walls carried up to the roof.
    faces: p.envelope_faces.map((f) => ({kind: f.kind, role: f.role, pts: mm(f.pts3)})), closures: p.wall_closures.map((c) => ({wall: c.wall, t: c.thickness_m, type: c.type, pts: mm(c.pts3)})),
    materials: {wall: p.materials.exterior_wall, roof: p.materials.roof},
    entrances: p.entrances.map((e) => ({door: e.door, main: e.main, canopy: e.canopy ? {w: mm(e.canopy.width_m), d: mm(e.canopy.depth_m), z: mm(e.canopy.soffit_z_m)} : null})),
    furniture: Object.values(d.furniture).flat().filter((i) => i.bbox_m).map((i) => ({kind: i.kind, bb: mm(i.bbox_m)})), source,
  });
}
const text = JSON.stringify({schema: 'lemuria.drawn-buildings.v1', source: {repository: 'SacredRebel/black-mountain-spatial', commit, path: L61, revision: 'L61', frame: 'metres, Z up, origin at the footprint centre, front = -Y'},
  status: 'Founding estate design drawings for the Black Mountain Ranch proposal: not surveyed, engineered, approved, placed or entitled', buildings, skipped}, null, 0).replaceAll('{"id":"bm-', '\n{"id":"bm-') + '\n';
if (process.argv.includes('--check')) { if (readFileSync(out, 'utf8') !== text) throw Error('founding-estates.json does not match the drawings at ' + commit); }
else { mkdirSync(dir, {recursive: true}); writeFileSync(out, text); }
console.log(buildings.length + ' estates, ' + skipped.length + ' not yet covered, ' + text.length + ' B, from ' + commit.slice(0, 7));
