// Copies what the walkable compiler needs from the L59 architectural drawings (SacredRebel/black-mountain-spatial,
// docs/master-plan/l59/drawings/packages) into assets/source/l59/drawn-buildings.json, with the source commit and
// a SHA-256 for every file read. Nothing is redrawn here: numbers are the drawings' own, rounded to 1 mm.
// Usage: node scripts/assets/import-l59-drawings.mjs <black-mountain-spatial checkout> [--check]
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = process.argv[2];
if (!root) throw Error('Usage: node scripts/assets/import-l59-drawings.mjs <black-mountain-spatial checkout> [--check]');
const base = 'docs/master-plan/l59/drawings/packages', out = fileURLToPath(new URL('../../../assets/source/l59/drawn-buildings.json', import.meta.url));
const git = (...a) => execFileSync('git', ['-C', root, ...a], {encoding: 'utf8'}).trim();
if (git('status', '--porcelain', '--', base)) throw Error('The drawings in that checkout have local changes; import only committed drawings.');
const commit = git('log', '-1', '--format=%H', 'HEAD', '--');
const mm = (v) => (typeof v === 'number' ? +v.toFixed(3) : Array.isArray(v) ? v.map(mm) : v);
const hash = (b) => createHash('sha256').update(b).digest('hex');
const twin = JSON.parse(readFileSync(join(root, 'twin/data/twin.json'), 'utf8')).buildings;

const twinLike = ({envelope: e}) => twin.filter((b) => Math.abs(b.w - e.W_m) < 0.06 && Math.abs(b.d - e.D_m) < 0.06).map((b) => ({id: b.id, type: b.type, territory: b.territory, phase: b.phase}));
// Every building box in the twin, grouped by type and size, so the registry can say which have architecture and which do not.
const groups = new Map();
for (const b of twin) { const k = [b.type, b.w, b.d].join('|'); if (!groups.has(k)) groups.set(k, {type: b.type, w: mm(b.w), d: mm(b.d), storeys: b.storeys ?? null, territories: [], ids: []}); const g = groups.get(k); g.ids.push(b.id); if (!g.territories.includes(b.territory)) g.territories.push(b.territory); }
const buildings = [], skipped = [];
for (const pkg of readdirSync(join(root, base)).sort()) for (const type of existsSync(join(root, base, pkg)) && !pkg.includes('.') ? readdirSync(join(root, base, pkg)).sort() : []) {
  const dir = join(root, base, pkg, type), file = join(dir, 'production-l59.json');
  if (!existsSync(file)) continue;
  const bytes = readFileSync(file), draw = readFileSync(join(dir, 'drawings.json')), p = JSON.parse(bytes), d = JSON.parse(draw);
  const rooms = p.floors.flatMap((f) => f.rooms), names = Object.fromEntries(d.room_schedule.map((r) => [r.id, r.name]));
  // The compiler covers one level with rectangular rooms on the axes. Everything else is listed, never approximated.
  const why = p.floors.length > 1 ? 'more than one level (needs stairs and upper floors)'
    : rooms.some((r) => r.poly_m.length !== 4) || p.walls.some((w) => Math.abs(w.a[0] - w.b[0]) > 0.01 && Math.abs(w.a[1] - w.b[1]) > 0.01) ? 'rooms or walls off the axes' : null;
  if (why) { skipped.push({id: p.id, name: d.name, reason: why, twinCandidates: twinLike(d), source: {production: hash(bytes), drawings: hash(draw)}}); continue; }
  const W = d.envelope.W_m, D = d.envelope.D_m;
  buildings.push({
    id: p.id, name: d.name, use: d.use, envelope: {W, D, eave: d.envelope.eave_m, top: d.envelope.top_m},
    // Twin buildings of the same footprint: candidates only, nobody has approved which drawing goes on which box.
    twinCandidates: twinLike(d),
    floor: {ceiling: p.floors[0].ceiling_z_m, rooms: rooms.map((r) => ({id: r.id, name: names[r.id] ?? r.id, kind: r.kind, area: r.area_m2, poly: mm(r.poly_m)}))},
    walls: p.walls.map((w) => ({a: mm(w.a), b: mm(w.b), z0: mm(w.z0_m), z1: mm(w.z1_m), t: w.thickness_m, type: w.type, material: w.material})),
    openings: p.openings.filter((o) => o.type !== 'skylight').map((o) => ({id: o.id, type: o.type, at: mm(o.at_xy), n: o.normal.map(Math.round), w: mm(o.width_m), z0: mm(o.z0_m), z1: mm(o.z1_m), ...(o.leaf ? {leaf: o.leaf} : {}), ...(o.between ? {between: o.between} : {})})),
    skylights: p.openings.filter((o) => o.type === 'skylight').map((o) => ({id: o.id, at: mm(o.c_xy), size: mm(o.size_m)})),
    roof: p.roof_faces.map((f) => ({kind: f.kind, pts: mm(f.pts3)})),
    materials: {wall: p.materials.exterior_wall, roof: p.materials.roof},
    entrances: p.entrances.map((e) => ({door: e.door, main: e.main, canopy: e.canopy ? {w: mm(e.canopy.width_m), d: mm(e.canopy.depth_m), z: mm(e.canopy.soffit_z_m)} : null})),
    furniture: Object.values(d.furniture).flat().filter((i) => i.bbox_m).map((i) => ({kind: i.kind, bb: mm(i.bbox_m)})),
    source: {production: hash(bytes), drawings: hash(draw)},
  });
}
const text = JSON.stringify({schema: 'lemuria.drawn-buildings.v1', source: {repository: 'SacredRebel/black-mountain-spatial', commit, path: base, revision: 'L59', frame: 'metres, Z up, origin at the footprint centre, front = -Y'},
  status: 'L59 design drawings for the Black Mountain Ranch proposal: not surveyed, engineered, approved or entitled', buildings, skipped, twinGroups: [...groups.values()]}, null, 0).replaceAll('{"id":"bm-', '\n{"id":"bm-') + '\n';
if (process.argv.includes('--check')) { if (readFileSync(out, 'utf8') !== text) throw Error('drawn-buildings.json does not match the drawings at ' + commit); }
else writeFileSync(out, text);
console.log(buildings.length + ' drawn buildings, ' + skipped.length + ' listed as not yet covered, ' + text.length + ' B, from ' + commit.slice(0, 7));
