// The four founding estates the one-level importer (import-l61-estates.mjs) leaves out: three with two levels and one
// on a curved plan. Copies what the walkable compiler needs from the project's own L61 drawings into
// assets/source/l61/storeyed-estates.json, with the source commit and a SHA-256 for every file read.
// Geometry, stairs and furniture: production-l61.json. Walking floors, stair flights, colliders and standing spots:
// interaction-l61.json. Garden: production-landscape-l61.json, only what lies wholly inside the walkable grounds.
// Nothing is redrawn here: numbers are the drawings' own, rounded to 1 mm.
// Usage: node scripts/assets/import-l61-storeyed.mjs <black-mountain-spatial checkout> [--check]
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = process.argv[2];
if (!root) throw Error('Usage: node scripts/assets/import-l61-storeyed.mjs <black-mountain-spatial checkout> [--check]');
const L61 = 'docs/master-plan/l61', out = fileURLToPath(new URL('../../../assets/source/l61/storeyed-estates.json', import.meta.url));
const git = (...a) => execFileSync('git', ['-C', root, ...a], {encoding: 'utf8'}).trim();
if (git('status', '--porcelain', '--', L61)) throw Error('The drawings in that checkout have local changes; import only committed drawings.');
const commit = git('rev-parse', 'HEAD'), hash = (b) => createHash('sha256').update(b).digest('hex');
const mm = (v) => (typeof v === 'number' ? +v.toFixed(3) || 0 : Array.isArray(v) ? v.map(mm) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, mm(q)])) : v);
// Forest Sanctuary: two loft stairs do not work as drawn (open decision L61-D21). Those lofts are built but not offered.
const WAITS = {'forest-sanctuary': {decision: 'L61-D21', stairs: ['FS-STAIR2', 'FS-STAIR3']}};
const NAMES = ['crystal-light-residence', 'earth-sanctuary', 'forest-sanctuary', 'mountain-panorama'];

const buildings = NAMES.map((name) => {
  const read = (p) => { const bytes = readFileSync(join(root, L61, p)); return [JSON.parse(bytes), hash(bytes)]; };
  const [p, h1] = read(`production/${name}/production-l61.json`), [q, h2] = read(`production/${name}/interaction-l61.json`), [g, h3] = read(`drawings/${name}/production-landscape-l61.json`);
  const ix = q.worlds_interaction, named = Object.fromEntries(p.rooms.map((r) => [r.id, r.name])), rooms = p.floors.flatMap((f) => f.rooms.map((r) => ({...r, level: f.level, ffl: f.ffl_z_m})));
  const inside = (e) => e.poly_m.every(([x, y]) => x > ix.site.x0 && x < ix.site.x1 && -y > ix.site.z0 && -y < ix.site.z1);
  return {
    id: p.id, as: 'estate-' + name, name: p.identity.founder_name, tagline: p.estate.design_language.tagline, use: 'single-family residence (founding estate)', area: mm(rooms.reduce((a, r) => a + r.area_m2, 0)),
    envelope: mm({W: p.envelope.W_m, D: p.envelope.D_m, eave: p.envelope.eave_m, top: p.envelope.top_m}), waits: WAITS[name] ?? null,
    levels: p.floors.map((f) => mm({level: f.level, ffl: f.ffl_z_m, slab: f.slab_thickness_m, ceiling: f.ceiling_z_m})),
    rooms: rooms.map((r) => mm({id: r.id, name: named[r.id] ?? r.id, kind: r.kind, level: r.level, area: r.area_m2, poly: r.poly_m})),
    walls: p.walls.map((w) => mm({level: w.level, a: w.a, b: w.b, z0: w.z0_m, z1: w.z1_m, t: w.thickness_m, type: w.type, material: w.material})),
    openings: p.openings.filter((o) => o.at_xy && ['door', 'window'].includes(o.type)).map((o) => ({id: o.id, type: o.type, level: o.level, at: mm(o.at_xy), n: o.normal.map((v) => +v.toFixed(6) || 0), w: mm(o.width_m), z0: mm(o.z0_m), z1: mm(o.z1_m), ...(o.leaf ? {leaf: o.leaf} : {})})),
    // A window in the roof slope is given by its slope length and heights; its plan size follows from those.
    skylights: p.openings.filter((o) => o.c_xy).map((o) => { const run = o.size_m ? 0 : Math.sqrt(o.slope_length_m ** 2 - (o.z1_m - o.z0_m) ** 2); return mm({id: o.id, at: o.c_xy, size: o.size_m ?? (Math.abs(o.slope_dir[0]) > 0.5 ? [run, o.width_m] : [o.width_m, run])}); }),
    roof: p.roof_faces.map((f) => mm({kind: f.kind, pts: f.pts3, ...(f.planted || /PLINTH|PLANT/.test(f.item ?? '') ? {sod: true} : {})})),
    faces: p.envelope_faces.map((f) => mm({kind: f.kind, role: f.role, pts: f.pts3})), closures: p.wall_closures.map((c) => mm({wall: c.wall, t: c.thickness_m, type: c.type, pts: c.pts3})),
    materials: {wall: p.materials.exterior_wall, roof: p.materials.roof},
    entrances: p.entrances.map((e) => mm({door: e.door, main: !!e.main, canopy: e.canopy ? {w: e.canopy.width_m, d: e.canopy.depth_m, z: e.canopy.soffit_z_m} : null})),
    stairs: p.stairs.map((s) => mm({room: s.room, form: s.form, riser: s.riser_m, going: s.going_m, guard: s.guard_m, flights: s.flights.map((f) => ({id: f.id, from: f.from, to: f.to, width: f.width_m, risers: f.risers, z0: f.z0_m, z1: f.z1_m})), landings: s.landings.map((l) => ({z: l.z_m, outline: l.outline}))})),
    furniture: p.furniture_items.filter((f) => f.kind !== 'turning-circle').map((f) => { const b = f.bbox_m, poly = f.poly_m ?? [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]; return mm({kind: f.kind, room: f.room, level: f.level, z0: f.z0_m, poly}); }),
    garden: g.elements.filter((e) => ['paving', 'water', 'seat', 'wall', 'fire', 'raised-bed', 'bed', 'pergola', 'tree', 'compost'].includes(e.kind) && inside(e)).map((e) => mm({kind: e.kind, name: e.name, poly: e.poly_m, z0: e.z0_m ?? 0, z1: e.z1_m ?? 0, material: e.material, ...(e.posts_m ? {posts: e.posts_m} : {})})),
    walk: mm({markers: ix.markers, doors: ix.doors, colliders: ix.colliders.map((c) => [...c.min, ...c.max]), obstacles: ix.obstacles.map((c) => [c.kind, ...c.min, ...c.max]), levels: ix.levels, stairs: ix.stairs, rooms: ix.rooms, site: ix.site}),
    source: {production: h1, interaction: h2, landscape: h3},
  };
});
const text = JSON.stringify({schema: 'lemuria.storeyed-buildings.v1', source: {repository: 'SacredRebel/black-mountain-spatial', commit, path: L61, revision: 'L61', frame: 'metres, Z up, origin at the footprint centre, front = -Y; walk = glTF frame at finished floor 0'},
  status: 'Founding estate design drawings for the Black Mountain Ranch proposal: not surveyed, engineered, approved, placed or entitled', buildings}).replaceAll('{"id":"bm-', '\n{"id":"bm-') + '\n';
if (process.argv.includes('--check')) { if (readFileSync(out, 'utf8') !== text) throw Error('storeyed-estates.json does not match the drawings at ' + commit); } else writeFileSync(out, text);
console.log(buildings.length + ' estates, ' + text.length + ' B, from ' + commit.slice(0, 7));
