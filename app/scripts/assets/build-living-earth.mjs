// Living Earth ground: height tiles and a small world file, cut from the pinned Black Mountain geographic pack
// (SacredRebel/black-mountain-spatial). The pack stays the only source of positions: this repository names twin ids and
// territory letters, and reads where they are at build time. Parcels, addresses, wells and geographic coordinates are
// never read into the output; everything is in metres from a local origin. Elevation: USGS 3DEP, public domain.
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {cutTile, decodeGrey16, levelSpot} from './living-earth-pack.mjs';

/** Drawn buildings with no twin candidates in the plan: the twin type in their own territory they stand on. */
const DRAWN_TYPE = {
  'drawn-h-market-barn-barn': 'barn', 'drawn-h-greenhouses-gh1': 'greenhouse', 'drawn-h-greenhouses-gh2': 'greenhouse', 'drawn-h-greenhouses-gh3': 'greenhouse',
  'drawn-i-farmworker-homes-home1': 'farmworker', 'drawn-i-farmworker-homes-home3': 'farmworker', 'drawn-i-farmworker-homes-shared': 'farmworker',
  'drawn-n-private-stable-stable': 'stable',
};
const manifest = (out, name) => { try { return JSON.parse(readFileSync(join(out, 'worlds', name, 'manifest.json'), 'utf8')).assets.filter((a) => a.lod === 0); } catch { return []; } };

/**
 * Every walk-in collection on the land, same model on the same spot every build: the ten Founders residences on the ten
 * estate lots of Founders Estates, each drawn building on its own twin building (shared candidates dealt in turn, its own
 * territory first), the Sacred Collection beside Founders Estates, and anything left on level ground near its area.
 * A collection whose models were not built is left out.
 */
export function placeCollections({out, twin, X, Z, base, footprints, used, spot}) {
  const all = [], taken = [], place = (b, root, a, group) => {
    used.add(b.id);
    const fp = a.footprint ?? {width: b.w, depth: b.d};
    all.push({id: b.id, model: a.id, root, name: a.name, group, x: r1(X(b.x)), z: r1(Z(b.y)), yaw: b.rot, w: Math.max(b.w, fp.width), d: Math.max(b.d, fp.depth), pad: Math.round((b.pad_z - base) * 100) / 100});
  };
  const free = (id, root, a, group, area) => {
    const fp = a.footprint ?? {width: 20, depth: 20}, near = area ?? {x: 0, z: 0}, r = Math.hypot(fp.width, fp.depth) / 2;
    const s = spot({near, radius: r, taken});
    taken.push(s);
    all.push({id, model: a.id, root, name: a.name, group, x: s.x, z: s.z, yaw: 0, w: fp.width, d: fp.depth, pad: s.pad});
  };
  const area = (letter) => { const v = twin.vision.find((t) => t.letter === letter); return v ? {x: X(v.x), z: Z(v.y)} : null; };
  const lots = twin.buildings.filter((b) => b.territory === 'A' && b.type === 'estate_home' && !used.has(b.id)).sort((p, q) => p.id.localeCompare(q.id));
  manifest(out, 'residences').forEach((a, i) => lots[i] ? place(lots[i], 'residences', a, 'residences') : free(a.id, 'residences', a, 'residences', area('A')));
  for (const a of manifest(out, 'sacred')) free(a.id, 'sacred', a, 'sacred', area('A'));
  const drawn = manifest(out, 'drawn').map((a) => {
    const letter = a.id.split('-')[1].toUpperCase(), listed = (a.drawing?.twinCandidates ?? []).map((c) => c.id);
    const typed = DRAWN_TYPE[a.id] ? twin.buildings.filter((b) => b.territory === letter && b.type === DRAWN_TYPE[a.id]).map((b) => b.id) : [];
    const own = [...listed, ...typed].filter((id) => twin.buildings.find((b) => b.id === id)?.territory === letter);
    return {a, letter, queue: own.length ? own : listed, got: 0};
  });
  for (let more = true; more;) {
    more = false;
    for (const d of drawn) { const id = d.queue.find((q) => !used.has(q)); if (!id) continue; place(twin.buildings.find((b) => b.id === id), 'drawn', d.a, 'drawn'); d.got++; more = true; }
  }
  for (const d of drawn) if (!d.got && d.letter !== 'G') free(d.a.id, 'drawn', d.a, 'drawn', area(d.letter));
  return all;
}

const COMMIT = '92831d8ddf9ef4c9e98d9d5da7852bbd12d38c3a';
const root = 'https://raw.githubusercontent.com/SacredRebel/black-mountain-spatial/' + COMMIT + '/';
const SOURCES = {
  dem: {path: 'analysis/grids/dem.png', sha256: 'd870b9903c2c907c4bf9585a2acf0fd82023c17a20c7e7c89c0d2bd12b483b0b'},
  twin: {path: 'twin/data/twin.json', sha256: '740ae7c5b77ded764f5854f1d3276a76bf224af76a32f5f36328dd6adfbf15af'},
};
const LOW = 198.49188232421875, HIGH = 860.2869262695312, CELL = 5, TILE = 64, OVERVIEW = 8;
/** Walk-in buildings: only the ids game/twin-transition.ts already opens from the map. */
const WALK_IN = [['b029', 'village-01-farm-stand'], ['b105', 'village-02-visitor-centre'], ...['b115', 'b116', 'b117', 'b118', 'b119', 'b120', 'b121', 'b122'].map((id) => [id, 'village-03-shop-row'])];
/** Proposed areas to walk to. G (a ceremonial proposal) is left out: this game does not depict or stage ceremony. */
const AREAS = 'ABCDEFHIJKLMNOPQR'.split('');
const sha = (b) => createHash('sha256').update(b).digest('hex');
const r1 = (v) => Math.round(v * 10) / 10;

export async function buildLivingEarth({cache, out}) {
  mkdirSync(cache, {recursive: true});
  const bytes = {};
  for (const [name, s] of Object.entries(SOURCES)) {
    const file = join(cache, 'black-mountain-' + name + '-' + s.sha256.slice(0, 12));
    if (!existsSync(file) || sha(readFileSync(file)) !== s.sha256) {
      const res = await fetch(root + s.path);
      if (!res.ok) throw Error('Download failed: ' + root + s.path);
      const got = Buffer.from(await res.arrayBuffer());
      if (sha(got) !== s.sha256) throw Error('Pinned source hash mismatch for ' + s.path);
      writeFileSync(file, got);
    }
    bytes[name] = readFileSync(file);
  }
  const grid = decodeGrey16(bytes.dem), twin = JSON.parse(bytes.twin.toString('utf8'));
  if (grid.width !== 1251 || grid.height !== 935) throw Error('Unexpected height grid size');
  // The pack's own worked check, so a changed encoding cannot pass silently.
  const metres = (v) => LOW + v / 65534 * (HIGH - LOW);
  if (Math.abs(metres(grid.data[400 * grid.width + 600]) - 379.962) > .01) throw Error('Height check failed');
  if (grid.data.includes(65535)) throw Error('Height grid has gaps');

  const building = (id) => { const b = twin.buildings.find((v) => v.id === id); if (!b) throw Error('Missing twin building ' + id); return b; };
  const home = building(WALK_IN[0][0]), ox = home.x, oy = home.y, base = home.pad_z;
  const X = (x) => x - ox, Z = (y) => oy - y;
  const x0 = X(CELL / 2), z0 = Z(grid.height * CELL - CELL / 2);
  const height = (x, z) => {
    const c = (x - x0) / CELL, r = (z - z0) / CELL, i = Math.floor(c), k = Math.floor(r), u = c - i, v = r - k;
    if (i < 0 || k < 0 || i + 1 >= grid.width || k + 1 >= grid.height) return NaN;
    const h = (a, b) => metres(grid.data[b * grid.width + a]) - base;
    return (h(i, k) * (1 - u) + h(i + 1, k) * u) * (1 - v) + (h(i, k + 1) * (1 - u) + h(i + 1, k + 1) * u) * v;
  };
  const footprints = twin.buildings.map((b) => ({x: X(b.x), z: Z(b.y), r: Math.hypot(b.w, b.d) / 2}));
  const spot = (radius, taken) => levelSpot({height, footprints, near: {x: 0, z: 0}, min: 45, max: 170, clear: 6, radius, taken});
  const garden = spot(13, []), sanctuary = spot(15, [garden]);
  const used = new Set(WALK_IN.map(([id]) => id));
  const collections = placeCollections({out, twin, X, Z, base, footprints, used,
    spot: ({near, radius, taken}) => levelSpot({height, footprints, near, min: 25, max: 260, clear: 6, radius, taken: [garden, sanctuary, ...taken]})});
  const world = {
    schema: 'lemuria.living-earth.v1',
    source: {repository: 'SacredRebel/black-mountain-spatial', commit: COMMIT, dem: SOURCES.dem.sha256, twin: SOURCES.twin.sha256},
    credit: 'Elevation: USGS 3D Elevation Program, public domain, resampled to 5 m by black-mountain-spatial',
    status: 'Proposal: not surveyed, georeferenced, acquired or entitled',
    grid: {cols: grid.width, rows: grid.height, cell: CELL, x0, z0, low: LOW - base, range: HIGH - LOW},
    tile: {cells: TILE, cols: Math.ceil((grid.width - 1) / TILE), rows: Math.ceil((grid.height - 1) / TILE)},
    overview: {step: OVERVIEW, cols: Math.ceil((grid.width - 1) / OVERVIEW) + 1, rows: Math.ceil((grid.height - 1) / OVERVIEW) + 1},
    buildings: WALK_IN.map(([id, model]) => { const b = building(id); return {id, model, x: r1(X(b.x)), z: r1(Z(b.y)), yaw: b.rot, w: b.w, d: b.d, pad: Math.round((b.pad_z - base) * 100) / 100}; }).concat(collections),
    areas: AREAS.map((letter) => { const v = twin.vision.find((t) => t.letter === letter); if (!v) throw Error('Missing area ' + letter); return {id: 'area-' + letter.toLowerCase(), name: v.name, type: v.type, x: r1(X(v.x)), z: r1(Z(v.y))}; }),
    // Drainage lines only: the pack records no flow for any of them, so the game never says they carry water.
    channels: twin.streams.map((s) => s.p.flatMap(([x, y]) => [r1(X(x)), r1(Z(y))])),
    grounds: {garden, sanctuary},
    spawn: {x: r1(X(twin.spawn.x)), z: r1(Z(twin.spawn.y))},
  };
  const dir = join(out, 'worlds/living-earth');
  rmSync(dir, {recursive: true, force: true}); mkdirSync(join(dir, 'tiles'), {recursive: true});
  for (let k = 0; k < world.tile.rows; k++) for (let i = 0; i < world.tile.cols; i++) writeFileSync(join(dir, 'tiles', i + '-' + k + '.bin'), cutTile(grid, i, k, TILE));
  const o = world.overview, far = Buffer.alloc(o.cols * o.rows * 2);
  for (let r = 0; r < o.rows; r++) for (let c = 0; c < o.cols; c++) far.writeUInt16LE(grid.data[Math.min(grid.height - 1, r * OVERVIEW) * grid.width + Math.min(grid.width - 1, c * OVERVIEW)], (r * o.cols + c) * 2);
  writeFileSync(join(dir, 'overview.bin'), far);
  writeFileSync(join(dir, 'world.json'), JSON.stringify(world));
  return world;
}
