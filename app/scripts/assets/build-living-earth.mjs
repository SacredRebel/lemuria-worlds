// Living Earth ground: height tiles and a small world file, cut from the pinned Black Mountain geographic pack
// (SacredRebel/black-mountain-spatial). The pack stays the only source of positions: this repository names twin ids and
// territory letters, and reads where they are at build time. Parcels, addresses, wells and geographic coordinates are
// never read into the output; everything is in metres from a local origin. Elevation: USGS 3DEP, public domain.
import {download} from './download.mjs';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {civicSites} from './living-earth-civic.mjs';
import {farmSites} from './living-earth-farm.mjs';
import {boxesMeet, carveWater, coreRect, cutTile, decodeGrey16, insideBy, levelSpot, openBank, padFit, readExtras} from './living-earth-pack.mjs';
import {botanicalSpot, DECK, network, recordedWays} from './living-earth-ways.mjs';
import {choosePlaces, estateGreen, furnish, groveOf, openGates} from './living-earth-masterplan.mjs';
import {masterplan, storySpots, walks} from './living-earth-plan.mjs';
import {daily, rails} from './living-earth-daily.mjs';
import {importResonance} from './import-resonance.mjs';

const COMMIT = '92831d8ddf9ef4c9e98d9d5da7852bbd12d38c3a';
const root = 'https://raw.githubusercontent.com/SacredRebel/black-mountain-spatial/' + COMMIT + '/';
const SOURCES = {
  dem: {path: 'analysis/grids/dem.png', sha256: 'd870b9903c2c907c4bf9585a2acf0fd82023c17a20c7e7c89c0d2bd12b483b0b'},
  twin: {path: 'twin/data/twin.json', sha256: '740ae7c5b77ded764f5854f1d3276a76bf224af76a32f5f36328dd6adfbf15af'},
};
/** Where the map itself shows the Octave Hearth House: a labelled candidate site from its own land checks. */
const SITES = {
  commit: '4283461db099a7ace19300eca9fb00615d792999', path: 'twin/data/placements.json',
  sha256: 'a7fed803c7d2b7a89468b1ee4fe9949470caf447c430d0f436c9889da2049133',
};
/** Where the map shows the twelve civic, farm and lake concepts (L66-05) and the nine sacred residences (L70): candidate sites from the same land checks. */
const CIVIC_SITES = {
  commit: 'c0a643c77a8bb830064fde6c6485c642b82c715d', path: 'twin/data/placements.json',
  sha256: '81a5f63f15348d65225f84a15589425b5a48d6aed0c97ddaac389d82eaa527b5',
};
/** The recorded pond: its outline (wetland inventory) and the level of its surface (2018 lidar). */
const WATERS = {
  commit: '3ae292317b18681e9eeaf6b4284fb424d649578b', path: 'waterscape.geojson',
  sha256: 'c2c766f79940c30004135d4bb61572debdf86d46ea19cf438eb2bde642aed69f',
};
/** Roads and tracks the map records, from OpenStreetMap by way of Overture Maps (ODbL 1.0). Not field checked; legal access unknown. */
const ROADS = {
  commit: '06f2186323575b8b17e24964d5ebd7dca6ba2033', path: 'circulation.geojson',
  sha256: '068af252cf78a8e44db0dcfe44976e3f56f59cf37ea04cdae3296014cd58076d',
};
/** The drawn surface sits this far under the recorded one, so the flat shore samples around it read as wet sand, not as water. */
const BRIM = .06;
const LOW = 198.49188232421875, HIGH = 860.2869262695312, CELL = 5, TILE = 64, OVERVIEW = 8;
/** Walk-in buildings: only the ids game/twin-transition.ts already opens from the map. */
const WALK_IN = [['b029', 'village-01-farm-stand'], ['b105', 'village-02-visitor-centre'], ...['b115', 'b116', 'b117', 'b118', 'b119', 'b120', 'b121', 'b122'].map((id) => [id, 'village-03-shop-row'])];
/** Proposed areas to walk to. G (a ceremonial proposal) is left out: this game does not depict or stage ceremony. */
const AREAS = 'ABCDEFHIJKLMNOPQR'.split('');
/** Short names for the parts of the land, by territory letter. G is absent: nothing is ever placed there. */
const DISTRICTS = {M: 'Chalets & Ridge Retreat', A: 'Founders Estates', B: 'Earth Village', C: 'Resort & Wellness', D: 'Healing Campus', E: 'Retreat Center', F: 'Majestic Studios', H: 'Regenerative Farm', I: 'Farm Community', J: 'Partner Campuses', K: 'Energy Hub', L: 'Lemuria Village', N: 'Ranch', O: 'Lakeside', P: 'Healing Gardens', Q: 'Research', R: 'Conservation'};
const VILLAGE_NAMES = {'village-01-farm-stand': 'Farm Stand', 'village-02-visitor-centre': 'Visitor Centre', 'village-03-shop-row': 'Shop Row'};
/** Drawings whose own size matches no box, and the twin type that shows the same use. Within SPARE metres of the box is accepted. */
const SAME_USE = {'drawn-h-market-barn-barn': 'barn', 'drawn-h-greenhouses-gh1': 'greenhouse', 'drawn-h-greenhouses-gh2': 'greenhouse', 'drawn-h-greenhouses-gh3': 'greenhouse', 'drawn-i-farmworker-homes-home1': 'farmworker', 'drawn-i-farmworker-homes-home3': 'farmworker'};
const SPARE = 1.5;
const NAMES = {'drawn-i-farmworker-homes-home1': 'Farm community home', 'drawn-i-farmworker-homes-home3': 'Farm community family home'};
/** A building is dropped when levelling its ground would cut or fill more than this many metres. */
const MOST_CUT = 6;
const ESTATES = Array.from({length: 10}, (_, i) => 'b' + String(i + 1).padStart(3, '0'));
const sha = (b) => createHash('sha256').update(b).digest('hex');
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;

export async function buildLivingEarth({cache, out}) {
  mkdirSync(cache, {recursive: true});
  const bytes = {};
  for (const [name, s] of Object.entries({...SOURCES, sites: SITES, civic: CIVIC_SITES, waters: WATERS, roads: ROADS})) {
    const file = join(cache, 'black-mountain-' + name + '-' + s.sha256.slice(0, 12));
    if (!existsSync(file) || sha(readFileSync(file)) !== s.sha256) {
      const from = root.replace(COMMIT, s.commit ?? COMMIT) + s.path, res = await download(from);
      if (!res.ok) throw Error('Download failed: ' + from);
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

  // ---- Concept placements. None is approved: each stands on a box or site the map already shows, and says "concept". ----
  /** What each family planted round its buildings, in the building's own frame; the game grows real plants there. */
  const gardens = {}, doorsOf = new Map();
  const models = (folder) => JSON.parse(readFileSync(join(out, 'worlds', folder, 'manifest.json'), 'utf8')).assets.filter((a) => a.lod === 0).map((a) => { const ix = readExtras(readFileSync(join(out, 'worlds', folder, a.file))); if (ix.plants) gardens[a.id] = ix.plants; doorsOf.set(a.id, ix.doors ?? []); return {...a, folder, core: coreRect(ix)}; });
  const placed = WALK_IN.map(([id, model]) => { const b = building(id); return {id, model, name: VILLAGE_NAMES[model], folder: 'village', district: DISTRICTS.L, basis: 'recorded', x: r1(X(b.x)), z: r1(Z(b.y)), yaw: b.rot, w: b.w, d: b.d, pad: Math.round((b.pad_z - base) * 100) / 100}; });
  const cores = new Map(models('village').map((m) => [m.id, m.core])), solid = placed.map((b) => ({...b, core: cores.get(b.model)})), dropped = [];
  const used = new Set(placed.map((b) => b.id)), relief = (b) => { const f = padFit(height, {x: X(b.x), z: Z(b.y), yaw: b.rot, hx: b.w / 2, hz: b.d / 2, y: 0}); return f.high - f.low; };
  const drop = (model, why) => dropped.push({model, why});
  /** Puts a model on a spot, or says why it cannot stand there honestly. */
  const put = (m, id, name, letter, b) => {
    if (!DISTRICTS[letter]) throw Error('No building may be placed in territory ' + letter);
    // The level ground covers the model's own walk-in core, which can reach past the map's box (terraces, eaves).
    const at = {x: r1(X(b.x)), z: r1(Z(b.y)), yaw: b.rot}, w = r1(2 * Math.max(-m.core.x0, m.core.x1)), d = r1(2 * Math.max(-m.core.z0, m.core.z1));
    const fit = padFit(height, {...at, hx: w / 2, hz: d / 2, y: 0}), pad = r1((fit.low + fit.high) / 2), cut = (fit.high - fit.low) / 2;
    if (!Number.isFinite(cut)) return id + ': outside the mapped ground';
    if (cut > MOST_CUT) return id + ': levelling would cut and fill ' + cut.toFixed(1) + ' m';
    const mine = {...at, core: m.core};
    for (const o of solid) if (boxesMeet(mine, o, 5)) return id + ': too close to ' + o.id;
    for (const o of twin.buildings) if (o.id !== id && boxesMeet(mine, {x: X(o.x), z: Z(o.y), yaw: o.rot, core: {x0: -o.w / 2, x1: o.w / 2, z0: -o.d / 2, z1: o.d / 2}}, 1)) return id + ': meets ' + o.id + ' (' + o.type + ')';
    for (const [kind, g] of Object.entries({garden, sanctuary})) if (boxesMeet(mine, {x: g.x, z: g.z, yaw: 0, core: {x0: -g.r, x1: g.r, z0: -g.r, z1: g.r}}, 8)) return id + ': meets the ' + kind;
    const p = {id, model: m.id, name, folder: m.folder, district: DISTRICTS[letter], basis: 'concept', ...at, w, d, pad, blend: Math.round(Math.min(14, Math.max(6, cut * 2.6)))};
    placed.push(p); solid.push({...p, core: m.core}); used.add(id); return '';
  };
  // Founders homes: no crosswalk is approved, so the rule is only this. The widest home takes the most level estate box, and so on down.
  const estates = ESTATES.map(building).sort((a, b) => relief(a) - relief(b) || (a.id < b.id ? -1 : 1));
  const area = (m) => (m.core.x1 - m.core.x0) * (m.core.z1 - m.core.z0);
  models('residences').sort((a, b) => area(b) - area(a) || (a.id < b.id ? -1 : 1)).forEach((m, i) => { const why = put(m, estates[i].id, m.name, 'A', estates[i]); if (why) drop(m.id, why); });
  const sites = JSON.parse(bytes.sites.toString('utf8')).placements.filter((p) => p.site);
  for (const m of models('sacred')) { const s = sites.find((p) => p.model === m.id); const why = s ? put(m, s.site.id, m.name, s.site.territory, s.site) : ''; if (why) drop(m.id, why); }   // the rest follow below, once everything that stood before them stands
  // Drawn buildings: the map's boxes of the same size (architecture.v1.json), else a box of the same use in the same part of the land.
  const registry = JSON.parse(readFileSync(fileURLToPath(new URL('../../../assets/architecture.v1.json', import.meta.url)), 'utf8'));
  for (const m of models('drawn')) {
    const design = registry.designs.find((v) => v.worlds?.model?.endsWith('/' + m.id + '.glb')); if (!design) { drop(m.id, 'not in the architecture registry'); continue; }
    const boxes = design.spatial.candidates.length ? design.spatial.candidates.map(building)
      : twin.buildings.filter((b) => b.type === SAME_USE[m.id] && b.territory === design.area && m.footprint.width <= b.w + SPARE && m.footprint.depth <= b.d + SPARE);
    const free = boxes.filter((b) => !used.has(b.id) && DISTRICTS[b.territory]).sort((a, b) => Number(b.territory === design.area) - Number(a.territory === design.area) || relief(a) - relief(b) || (a.id < b.id ? -1 : 1));
    if (!free.length) { drop(m.id, boxes.length ? 'every matching box is taken' : 'the map has no box of its size or use'); continue; }
    const why = []; if (!free.some((b) => { const w = put(m, b.id, NAMES[m.id] ?? design.name.replace(/ \(.*\)$/, '').replace(/ \d+$/, ''), b.territory, b); why.push(w); return !w; })) drop(m.id, why.join('; '));
  }

  // ---- Showcase (brief 160): what has no honest box still shows, on open level ground that claims no site. ----
  // The concept yard holds every drawn model the map has no box for; the seven concept worlds each get a level clearing.
  // Neither is a placement in the plan, and both say so (see `yard[].district` and the client's labels).
  const sevenWorlds = JSON.parse(readFileSync(fileURLToPath(new URL('../../src/worlds/seven-worlds/data/seven-worlds.v1.json', import.meta.url)), 'utf8')).worlds;
  const builtOn = [...footprints, ...placed.map((b) => ({x: b.x, z: b.z, r: Math.hypot(b.w, b.d) / 2}))];
  const yardModels = models('drawn').filter((m) => dropped.some((q) => q.model === m.id)).sort((a, b) => (a.id < b.id ? -1 : 1));
  const size = (m) => ({w: r1(2 * Math.max(-m.core.x0, m.core.x1)), d: r1(2 * Math.max(-m.core.z0, m.core.z1))});
  const cols = 3, cell = Math.max(...yardModels.map((m) => { const q = size(m); return Math.max(q.w, q.d); }), 10) + 10, rows = Math.ceil(yardModels.length / cols);
  const shown = [garden, sanctuary];
  const yardSpot = yardModels.length ? levelSpot({height, footprints: builtOn, near: {x: 0, z: 0}, min: 90, max: 420, clear: 10, radius: Math.hypot(cols, rows) * cell / 2, taken: shown}) : null;
  if (yardSpot) shown.push(yardSpot);
  const yard = yardModels.map((m, i) => {
    const q = size(m), at = {x: r1(yardSpot.x + ((i % cols) - (cols - 1) / 2) * cell), z: r1(yardSpot.z + (Math.floor(i / cols) - (rows - 1) / 2) * cell)};
    const fit = padFit(height, {...at, yaw: 0, hx: q.w / 2, hz: q.d / 2, y: 0});
    return {id: 'yard-' + m.id, model: m.id, name: NAMES[m.id] ?? m.name, folder: 'drawn', district: 'Concept yard', basis: 'concept', site: 'yard', ...at, yaw: 0, ...q, pad: yardSpot.pad, blend: Math.round(Math.min(14, Math.max(6, (fit.high - fit.low)))) };
  });
  // A world's landmarks reach about 43 m from its middle and its batched hills further: the clearing is its bound and 14 m.
  const worlds = sevenWorlds.map((v) => { const g = levelSpot({height, footprints: builtOn, near: {x: 0, z: 0}, min: 160, max: 900, clear: 12, radius: v.bound + 14, taken: shown}); shown.push(g); return {id: v.id, title: v.title, ...g}; });

  // The Lemuria World Resort (L66). The original lodge stands on the box the map already shows for it (b057), if its ground
  // allows. Everything else has no approved site: each building gets its own level clearing, near one another, and says so.
  const resort = [], resortModels = models('resort'), lodge = resortModels.find((m) => m.id === 'resort-retreat-lodge'), lodgeWhy = lodge ? put(lodge, 'b057', lodge.name, 'C', building('b057')) : 'not built';
  if (lodgeWhy) console.warn('Retreat Lodge is shown in the clearings, not on b057: ' + lodgeWhy);
  let around = null;
  for (const m of resortModels.filter((q) => q !== lodge || lodgeWhy).sort((a, b) => area(b) - area(a) || (a.id < b.id ? -1 : 1))) {
    const q = size(m), g = levelSpot({height, footprints: [...builtOn, ...placed.map((b) => ({x: b.x, z: b.z, r: Math.hypot(b.w, b.d) / 2}))], near: around ?? {x: 0, z: 0}, min: around ? 40 : 200, max: around ? 420 : 1100, clear: 12, radius: Math.hypot(q.w, q.d) / 2, taken: shown});
    shown.push(g); around ??= g; resort.push({id: 'resort-' + m.id.replace(/^resort-/, ''), model: m.id, name: m.name, folder: 'resort', district: 'Resort clearings', basis: 'concept', site: 'yard', x: g.x, z: g.z, yaw: 0, ...q, pad: g.pad, blend: 12});
  }

  // Where a building now stands on an area's own point, its marker moves to the open ground in front of the door side.
  const inFront = (p) => {
    const o = solid.find((q) => boxesMeet({...p, yaw: q.yaw, core: {x0: -1, x1: 1, z0: -1, z1: 1}}, q)); if (!o) return p;
    const c = Math.cos(o.yaw), n = Math.sin(o.yaw), x = 6, z = o.d / 2 + 6; return {x: r1(o.x + c * x + n * z), z: r1(o.z - n * x + c * z)};
  };
  const channels = twin.streams.map((s) => s.p.map(([x, y]) => [r1(X(x)), r1(Z(y))]));
  const civic = civicSites({height, footprints: [...footprints, ...placed.map((b) => ({x: b.x, z: b.z, r: Math.hypot(b.w, b.d) / 2}))], taken: [...shown, {x: 14, z: -21, r: 7}], channels});
  // The civic, farm and lake concepts come last, on the map's own candidate sites, so nothing that stood before them moves.
  const civicRows = JSON.parse(bytes.civic.toString('utf8')).placements.filter((p) => p.site);
  for (const m of models('sacred').filter((q) => !sites.some((p) => p.model === q.id))) {
    const s = civicRows.find((p) => p.model === m.id); if (!s) { drop(m.id, 'the map shows no site for it'); continue; }
    // `offset` and `turn` as the map applies them: from the middle of the footprint to the model's own origin.
    const rot = s.site.rot + (s.turn ?? 0) * Math.PI / 180, [u, v] = s.offset ?? [0, 0], c = Math.cos(rot), n = Math.sin(rot);
    const at = {x: s.site.x + u * c + v * n, y: s.site.y + u * n - v * c, rot}, q = size(m), x = X(at.x), z = Z(at.y);
    const other = [...shown, ...civic].find((o) => Math.hypot(o.x - x, o.z - z) < (o.r ?? 8) + Math.hypot(q.w, q.d) / 2);
    const why = other ? 'meets ' + (other.id ?? 'a clearing') : put(m, s.site.id, m.name, s.site.territory, at); if (why) drop(m.id, why);
  }
  // The pond the map records. Only its outline and level are data; the bottom is shaped here and labelled illustrative.
  const frame = twin.frame, unit = (HIGH - LOW) / 65534, pond = JSON.parse(bytes.waters.toString('utf8')).features.find((f) => f.properties.kind === 'pond');
  if (!pond || pond.geometry.type !== 'Polygon') throw Error('The map records no pond');
  const outline = pond.geometry.coordinates[0].slice(0, -1).map(([a, b]) => [r1(X((a - frame.origin_lng) * frame.metres_per_deg_lng)), r1(Z((b - frame.origin_lat) * frame.metres_per_deg_lat))]);
  const recorded = Math.round((pond.properties.level_m - LOW) / unit), surface = metres(recorded) - base;
  const shaped = carveWater(grid, {ring: outline, x0, z0, cell: CELL, recorded, unit});
  if (shaped.carved < 400 || shaped.carved > 700) throw Error('The pond outline no longer matches the elevation data: ' + shaped.carved);
  const bank = openBank({ring: outline, height, level: surface, clear: (x, z) => footprints.every((f) => Math.hypot(f.x - x, f.z - z) > f.r + 4)});
  const waters = [{id: 'pond', name: 'The Lake', level: Math.round((surface - BRIM) * 100) / 100, ring: outline.flat(), bank, acres: pond.properties.acres, note: 'Shoreline and level are recorded (wetland inventory, 2018 lidar). Depth, plants and fish are illustrative.'}];
  // The regenerative plots come after everything else, so nothing that stood before them moves.
  const point = (letter) => { const v = twin.vision.find((t) => t.letter === letter); if (!v) throw Error('Missing area ' + letter); return {x: r1(X(v.x)), z: r1(Z(v.y))}; };
  const farm = farmSites({height, channels, near: point('H'), keep: [point('G'), point('R')],
    footprints: [...footprints, ...[...placed, ...yard, ...resort].map((b) => ({x: b.x, z: b.z, r: Math.hypot(b.w, b.d) / 2}))],
    taken: [...shown, ...civic, ...'ABCDEFHIJKLMNOPQ'.split('').map((l) => ({...point(l), r: 5})), {x: bank.x, z: bank.z, r: 20}, ...outline.map(([x, z]) => ({x, z, r: 14}))]});
  // The Temple of Resonance campus (L72-06) comes last of all, on the candidate sites its own study found (sites-l72.json, the same
  // rows as the map's `s-l72-` placements). The approved position is still open; a building that does not fit its site is left out and says why.
  const campus = JSON.parse(readFileSync(join(out, 'worlds/resonance/manifest.json'), 'utf8')).sites;
  for (const m of models('resonance')) {
    const s = campus.find((q) => q.model === m.id), x = s && X(s.x), z = s && Z(s.y), q = size(m);
    const other = s && [...shown, ...civic, ...farm].find((o) => Math.hypot(o.x - x, o.z - z) < o.r + Math.hypot(q.w, q.d) / 2);
    const why = !s ? 'its study has no site for it' : other ? 'meets ' + (other.id ?? 'a clearing') : put(m, s.id, m.name, s.territory, s); if (why) drop(m.id, why); else placed[placed.length - 1].district = 'Temple of Resonance';
  }
  const sound = await importResonance({cache, out}), hall72 = {x: r1(X(sound.site.x)), z: r1(Z(sound.site.y)), yaw: sound.site.rot, w: sound.size[0], d: sound.size[1]};
  // The campus stands closer together than anything else here: a slope ends before it reaches a neighbour's floor.
  const hill = placed.filter((b) => b.folder === 'resonance'), gap = (b, o) => Math.hypot(Math.max(0, Math.abs(b.x - o.x) - b.w / 2 - 4 - o.w / 2), Math.max(0, Math.abs(b.z - o.z) - b.d / 2 - 4.5 - o.d / 2));
  for (const b of hill) b.blend = Math.min(b.blend, Math.floor(Math.min(...[...hill, hall72].filter((o) => o !== b).map((o) => gap(b, o))) * 10 - 1) / 10);
  // The ways come last of all: they go round what stands, and move nothing.
  const stands = [...placed, ...yard, ...resort], every = [...stands, ...twin.buildings.map((b) => ({x: X(b.x), z: Z(b.y), yaw: b.rot, w: b.w, d: b.d}))];
  const story = await storySpots(), realmGates = story.filter(g => g.id?.startsWith('realm-gate-'));
  const rounds = [...realmGates, ...worlds.map((g) => ({id: g.id, x: g.x, z: g.z, r: g.r})), ...civic.map((g) => ({id: g.id, x: g.x, z: g.z, r: g.r})), ...farm.map((g) => ({id: g.id, x: g.x, z: g.z, r: g.r})), {id: 'garden', ...garden}, {id: 'sanctuary', ...sanctuary}];
  const hall = placed.find((b) => b.id === 's-l63-ce-03'), G = point('G'), corridor = channels.map((c) => c.flat());
  const botanical = botanicalSpot({height, footprints: every.map((b) => ({x: b.x, z: b.z, r: Math.hypot(b.w, b.d) / 2})), near: {x: hall.x, z: hall.z + 40}, taken: [...rounds, ...outline.map(([x, z]) => ({x, z, r: 14}))]});
  const front = (b) => ({x: b.x + Math.sin(b.yaw) * (b.d / 2 + 8), z: b.z + Math.cos(b.yaw) * (b.d / 2 + 8)}), edge = (g, to) => { const l = Math.hypot(to.x - g.x, to.z - g.z); return {x: g.x + (to.x - g.x) / l * (g.r + 2.5), z: g.z + (to.z - g.z) / l * (g.r + 2.5)}; };
  const square = {x: 14, z: 6}, gate = edge(botanical, hall), nearby = (o, r) => Math.hypot(o.x, o.z) < r;
  // The ground as the game shows it round the campus (terrain.ts, `land`): its floors lie close together on a hill, so the ways and the things beside them follow the finished ground there.
  const floors = hill.map((b) => ({x: b.x, z: b.z, hx: b.w / 2 + 4, hz: b.d / 2 + 4.5, y: b.pad, blend: b.blend}));
  const finished = (x, z) => { let top = 0, sum = 0, mix = 0; for (const p of floors) { const out = Math.hypot(Math.max(0, Math.abs(x - p.x) - p.hx), Math.max(0, Math.abs(z - p.z) - p.hz)); if (out >= p.blend) continue; const t = 1 - out / p.blend, w = t * t * (3 - 2 * t); top = Math.max(top, w); sum += w; mix += w * p.y; } const h = height(x, z); return sum ? h * (1 - top) + mix / sum * top : h; };
  const net = network({height: finished, boxes: every, rounds: [...rounds, {id: 'botanical', ...botanical}], ring: outline, channels: corridor, away: G});
  net.walk([
    {id: 'garden-walk', name: 'Garden Walk', half: 1.6, ...square, to: gate, reach: 160, cell: 3},
    {id: 'sanctuary-walk', name: 'Sanctuary Walk', half: 1.6, ...edge(worlds.find((g) => g.id === 'lemurian-sanctuary'), {x: 0, z: -60}), reach: 240, cell: 3},
    {id: 'lake-trail', name: 'Lake Trail', half: 1.3, x: bank.x, z: bank.z, reach: 1250, cell: 5},
    {id: 'valley-trail', name: 'Valley Trail', half: 1.6, ...front(placed.find((b) => b.id === 'b109')), reach: 1500, cell: 5},
    ...worlds.map((g) => ({id: g.id, name: g.title, half: 1.3, ...edge(g, {x: 0, z: 0}), reach: 420, cell: 4})),
    ...[...placed, ...resort].filter((b) => nearby(b, 520) || b.id === 'b107').sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).map((b) => ({id: b.id, name: b.name, half: 1.1, ...front(b), reach: b.id === 'b107' ? 420 : 300, cell: 3})),
  ]);
  if (net.missed.length) console.warn('No walk found to: ' + net.missed.join(', '));
  // The masterplan comes after all of it: new places, the estates and the walks that join the districts. It moves nothing.
  const roads = recordedWays({geojson: JSON.parse(bytes.roads.toString('utf8')), X, Z, frame, inside: (x, z) => x > x0 + 10 && z > z0 + 10 && x < x0 + (grid.width - 1) * CELL - 10 && z < z0 + (grid.height - 1) * CELL - 10});
  const round = (b) => ({x: b.x, z: b.z, r: Math.hypot(b.w, b.d) / 2}), spawn = {x: r1(X(twin.spawn.x)), z: r1(Z(twin.spawn.y))};
  const lines = [...net.paths.flatMap((p) => p.points.map(([x, z]) => ({x, z, r: p.half + 2}))), ...roads.flatMap((w) => { const out = []; for (let i = 0; i + 3 < w.line.length; i += 2) { const n = Math.ceil(Math.hypot(w.line[i + 2] - w.line[i], w.line[i + 3] - w.line[i + 1]) / 10); for (let k = 0; k <= n; k++) out.push({x: w.line[i] + (w.line[i + 2] - w.line[i]) * k / n, z: w.line[i + 1] + (w.line[i + 3] - w.line[i + 1]) * k / n, r: w.half + 2}); } return out; })];
  const held = [...rounds, {id: 'botanical', ...botanical}], areaAt = (l) => inFront(point(l)), dips = channels.flatMap((c) => c.flatMap(([x, z], i) => { const o = c[i - 1] ?? [x, z], n = Math.ceil(Math.hypot(x - o[0], z - o[1]) / 12) || 1; return Array.from({length: n}, (_, k) => ({x: o[0] + (x - o[0]) * k / n, z: o[1] + (z - o[1]) * k / n, r: 3})); }));
  /* Oak Sanctuary has a world of its own, behind its own gate. */ const homes = models('estates').filter((m) => m.id !== 'estate-oak-sanctuary').map((m) => ({...m, model: m.id, ...size(m)}));
  const lane = lines.filter((g) => Math.hypot(g.x - 460, g.z + 230) < 600), inBox = (one, g, by) => { const c = Math.cos(one.yaw), s = Math.sin(one.yaw), dx = g.x - one.x, dz = g.z - one.z; return Math.abs(c * dx - s * dz) < one.w / 2 + by && Math.abs(s * dx + c * dz) < one.d / 2 + by; };
  const clearOf = (one, own = 0) => { const r = Math.hypot(one.w, one.d) / 2; return every.every((b) => !boxesMeet(one, {...b, core: {x0: -b.w / 2, x1: b.w / 2, z0: -b.d / 2, z1: b.d / 2}}, 8)) && [...held, ...story.filter((g) => Math.hypot(g.x - one.x, g.z - one.z) > own)].every((g) => Math.hypot(g.x - one.x, g.z - one.z) > g.r + r + 4) && lane.every((g) => !inBox(one, g, g.r + 4)); };
  const group = estateGreen({height, homes, near: {x: 640, z: -400}, reach: 64, clear: clearOf, channels}), manors = group.homes, houses = [...every, ...manors], grove = groveOf(readFileSync(join(out, 'worlds', 'estates', manors[0].model + '.glb')), manors[0]);
  const anchors = {spawn, lake: bank, botanical, ...Object.fromEntries([...worlds, ...civic, ...houses.filter((b) => b.id)].map((q) => [q.id, q])), ...Object.fromEntries('ACDEFHIJKLMNOPQR'.split('').map((l) => ['area-' + l.toLowerCase(), areaAt(l)]))};
  const places = [group.green, ...choosePlaces({height, footprints: houses.map(round), boxes: houses, taken: [...held, ...story, ...grove, group.green, spawn && {...spawn, r: 3}], lines: [...lines, ...dips], anchors, away: G, ring: outline, worlds})];
  for (const b of manors) net.block('boxes', b); for (const t of grove) net.block('rounds', t); for (const p of places) net.block('rounds', p);
  // The Temple of Resonance stands where the map itself shows it (L72-06), a labelled candidate site; one more walk leads there.
  const square72 = {...hall72, core: {x0: -hall72.w / 2, x1: hall72.w / 2, z0: -hall72.d / 2, z1: hall72.d / 2}}, dug = padFit(height, {...hall72, hx: hall72.w / 2, hz: hall72.d / 2, y: 0});
  if (Math.hypot(hall72.x - G.x, hall72.z - G.z) < 260 || !clearOf(square72, /* Its own seats and instruments (tale/arrival.ts) are meant to stand there. */ 34)) throw Error('The Temple of Resonance meets something on the land');
  const temple = {id: 'temple-of-resonance', name: 'Temple of Resonance', line: 'A round hall under a lantern, for sound and for silence. Walk in from any side.', note: 'Concept on a candidate site of the map: not surveyed, not approved. At 80 ft it is higher than the mapped rule allows.', ...hall72, pad: r2((dug.low + dug.high) / 2), blend: Math.floor(Math.min(14, ...hill.map((b) => gap(hall72, b) - .1)) * 10) / 10, walls: sound.walls};
  net.block('boxes', temple);
  floors.push({x: temple.x, z: temple.z, hx: temple.w / 2 + 4, hz: temple.d / 2 + 4.5, y: temple.pad, blend: temple.blend});
  walks({net, places, estates: manors, placed, resort, yard, front, edge, spawn, recorded: roads});
  // The walk comes round the hill to where the ground lies as high as the temple's floor, so nobody climbs the bank; from there the forecourt is level to the south door.
  { const R = temple.w / 2 + 4 + temple.blend + 5, bank = {id: 'resonance-bank', x: temple.x, z: temple.z, r: R - 3}, rims = Array.from({length: 73}, (_, i) => Math.PI + i / 72 * Math.PI).map((a) => ({x: r1(temple.x + Math.sin(a) * R), z: r1(temple.z + Math.cos(a) * R)})).concat(Array.from({length: 36}, (_, i) => -Math.PI / 2 + i / 36 * Math.PI / 2).map((a) => ({x: r1(temple.x + Math.sin(a) * R), z: r1(temple.z + Math.cos(a) * R)}))).filter((p) => !net.blocked(p.x, p.z)).sort((a, b) => Math.abs(finished(a.x, a.z) - temple.pad) - Math.abs(finished(b.x, b.z) - temple.pad));
    net.block('rounds', bank); let rim = null;
    // The place where the ground is nearest to the floor's own height is asked first, then the others round the rim.
    for (const at of rims.filter((_, i) => i % 6 === 0)) { for (const cell of [5, 7, 4]) { net.walk([{id: 'resonance-walk', name: 'Resonance Walk', half: 1.8, ...at, reach: 1100, cell, steepest: .19}]); if (net.paths.some((p) => p.id === 'resonance-walk')) { rim = at; break; } } if (rim) break; }
    if (!rim) throw Error('No gentle walk to the Temple of Resonance');
    bank.r = -5; net.walk([{id: 'resonance-court', name: 'Resonance Court', half: 2.2, x: temple.x, z: r1(temple.z + temple.d / 2 + 3), to: rim, reach: 40, cell: 2}]);
    const laid = net.missed.filter((id) => !id.startsWith('resonance')); net.missed.splice(0, net.missed.length, ...laid); for (const id of ['resonance-walk', 'resonance-court']) if (!net.paths.some((p) => p.id === id)) throw Error('No gentle walk to the Temple of Resonance: ' + id); }
  // Supply spur uses the same protected-site-aware path solver. No new placement; reject steep or missing routes.
  const orchard = farm.find(p => p.id === 'orchard'), joinOrchard = orchard && net.nearest(orchard);
  if (orchard && joinOrchard) net.walk([{id: 'orchard-supply', name: 'Orchard supply path', half: 1.2, ...edge(orchard, joinOrchard), reach: 460, cell: 3, steepest: .19}]);
  openGates(places, net.paths);
  const lit = (x, z, r) => grove.every((t) => Math.hypot(t.x - x, t.z - z) > r + 2) && houses.every((b) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z; return Math.abs(c * dx - s * dz) > b.w / 2 + r + 1.2 || Math.abs(s * dx + c * dz) > b.d / 2 + r + 1.2; }) && [...held, ...places].every((g) => Math.hypot(g.x - x, g.z - z) > g.r + r + .5) && story.every((g) => Math.hypot(g.x - x, g.z - z) > g.r + r) && houses.every((b) => !b.id || Math.hypot(front(b).x - x, front(b).z - z) > r + 4) && net.paths.every((p) => p.points.every(([u, v]) => Math.hypot(u - x, v - z) > p.half + r + .7)) && dips.every((q) => Math.hypot(q.x - x, q.z - z) > r + 2);
  const furniture = furnish({paths: net.paths, height: finished, clear: lit});
  // Everyday things: at the doors, along the walls and at the resting places.
  const own = (b, x, z, by) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z; return Math.abs(c * dx - s * dz) < b.w / 2 + by && Math.abs(s * dx + c * dz) < b.d / 2 + by; };
  /* The map's own box of a building is that building. */ const boxOf = new Map(houses.filter((b) => b.id).map((b) => [b.id, b]));
  const open = (x, z, r, id) => grove.every((t) => Math.hypot(t.x - x, t.z - z) > r + 1.6) && [...houses, temple].every((b) => !own(b, x, z, id && (b.id === id || !b.id && boxOf.get(id) && Math.hypot(b.x - boxOf.get(id).x, b.z - boxOf.get(id).z) < 2) ? r + .1 : r + 1)) && [...held, ...places].every((g) => Math.hypot(g.x - x, g.z - z) > g.r + r + .5) && story.every((g) => Math.hypot(g.x - x, g.z - z) > g.r + r + .5) && net.paths.every((p) => p.points.every(([u, v]) => Math.hypot(u - x, v - z) > p.half + r + .8)) && dips.every((q) => Math.hypot(q.x - x, q.z - z) > r + 2) && insideBy(outline, x, z) < -6 && Math.hypot(x - G.x, z - G.z) > 205 && (/* two banks of the campus can meet at a corner */ !floors.some((f) => Math.hypot(x - f.x, z - f.z) < 34) || [[r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => Math.abs(finished(x + a * .6, z + b * .6) - finished(x, z)) < .35));
  const planted = houses.filter((b) => gardens[b.model]).flatMap((b) => gardens[b.model].map(([, x, z, size]) => ({x: b.x + Math.cos(b.yaw) * x + Math.sin(b.yaw) * z, z: b.z - Math.sin(b.yaw) * x + Math.cos(b.yaw) * z, r: Math.min(1, .5 * size)})));
  const life = daily({buildings: [...houses.filter((b) => b.id && !b.id.startsWith('yard-')).map((b) => ({...b, doors: doorsOf.get(b.model)}))], paths: net.paths, height: finished, free: open, away: G, spots: [...planted, ...furniture.map(([, x, z]) => ({x, z, r: 1.7}))]});
  life.rails = rails({paths: net.paths, height: finished, only: new Set(['arrival-road', 'arrival-avenue', 'plaza-street', 'garden-walk', 'estate-lane', 'lake-trail', 'lake-terrace', 'campus-walk', 'resonance-walk', 'hill-green', 'portal-walk'])});
  console.log('everyday things: ' + life.pieces.length + ', plants ' + life.beds.length + ', rails ' + life.rails.length);
  if (net.missed.length) console.warn('No gentle walk to: ' + net.missed.join(', ') + ' (each keeps its labelled explorer)');
  // A lookout at the end of the lake trail: a level deck from the recorded open bank a little way over the shallows.
  const at = (d) => [r1(bank.x + Math.sin(bank.yaw + Math.PI) * d), r1(bank.z + Math.cos(bank.yaw + Math.PI) * d)], look = Array.from({length: 5}, (_, i) => at(1 + i * 3)), 
    // Flush with the end of the trail, so that nobody has to step up; still clear of the water.
    trail = net.paths.find((p) => p.id === 'lake-trail'), floor = Math.max(trail ? trail.points[0][2] + .01 : height(...look[0]), Math.round((surface + .3) * 100) / 100);
  net.bridges.push({path: net.paths.length, from: 0, to: 4, closed: true}); net.paths.push({id: 'lake-lookout', name: 'Lake Lookout', half: 1.7, points: look.map(([x, z], i) => [x, z, floor, i && i < 4 ? DECK : 0])});
  const ways = {
    credit: 'Roads and tracks: © OpenStreetMap contributors (ODbL 1.0), via Overture Maps',
    note: 'Recorded roads are shown where the map has them: not field checked, legal access unknown. Footpaths, bridges, walls, lamps and the botanical garden are a concept of this game: not surveyed, designed for construction or permitted.',
    recorded: roads,
    paths: net.paths.map((p) => ({...p, points: p.points.flat()})), bridges: net.bridges,
    botanical: {...botanical, yaw: Math.round(Math.atan2(gate.x - botanical.x, gate.z - botanical.z) * 1000) / 1000},
  };
  const world = {
    schema: 'lemuria.living-earth.v1',
    source: {repository: 'SacredRebel/black-mountain-spatial', commit: COMMIT, dem: SOURCES.dem.sha256, twin: SOURCES.twin.sha256, sites: {commit: SITES.commit, sha256: SITES.sha256}, civicSites: {commit: CIVIC_SITES.commit, sha256: CIVIC_SITES.sha256}, temple: {commit: sound.commit, sha256: sound.sha256}, waters: {commit: WATERS.commit, sha256: WATERS.sha256}, roads: {commit: ROADS.commit, sha256: ROADS.sha256}},
    credit: 'Elevation: USGS 3D Elevation Program, public domain, resampled to 5 m by black-mountain-spatial',
    status: 'Proposal: not surveyed, georeferenced, acquired or entitled',
    grid: {cols: grid.width, rows: grid.height, cell: CELL, x0, z0, low: LOW - base, range: HIGH - LOW},
    tile: {cells: TILE, cols: Math.ceil((grid.width - 1) / TILE), rows: Math.ceil((grid.height - 1) / TILE)},
    overview: {step: OVERVIEW, cols: Math.ceil((grid.width - 1) / OVERVIEW) + 1, rows: Math.ceil((grid.height - 1) / OVERVIEW) + 1},
    buildings: placed, notPlaced: dropped,
    gardens: Object.fromEntries(Object.entries(gardens).filter(([id]) => placed.some((b) => b.model === id) || yard.some((b) => b.model === id))),
    yard, worlds, resort, estates: manors, temple, life,
    masterplan: masterplan({height, channels: corridor, recorded: roads, net, places, furniture, buildings: [...placed, ...yard, ...resort, ...manors], worlds, civic, farm, botanical, bank, ring: outline, areaAt, away: G}),
    areas: AREAS.map((letter) => { const v = twin.vision.find((t) => t.letter === letter); if (!v) throw Error('Missing area ' + letter); return {id: 'area-' + letter.toLowerCase(), name: v.name, type: v.type, ...(letter === 'L' ? {x: r1(X(v.x)), z: r1(Z(v.y))} : inFront({x: r1(X(v.x)), z: r1(Z(v.y))}))}; }),
    // Drainage lines only: the pack records no flow for any of them, so the game never says they carry water.
    channels: channels.map((c) => c.flat()), waters, civic, farm, ways,
    grounds: {garden, sanctuary},
    spawn: {x: r1(X(twin.spawn.x)), z: r1(Z(twin.spawn.y))},
  };
  const dir = join(out, 'worlds/living-earth');
  rmSync(dir, {recursive: true, force: true}); mkdirSync(join(dir, 'tiles'), {recursive: true});
  for (let k = 0; k < world.tile.rows; k++) for (let i = 0; i < world.tile.cols; i++) writeFileSync(join(dir, 'tiles', i + '-' + k + '.bin'), cutTile(shaped, i, k, TILE));
  const o = world.overview, far = Buffer.alloc(o.cols * o.rows * 2);
  for (let r = 0; r < o.rows; r++) for (let c = 0; c < o.cols; c++) far.writeUInt16LE(shaped.data[Math.min(grid.height - 1, r * OVERVIEW) * grid.width + Math.min(grid.width - 1, c * OVERVIEW)], (r * o.cols + c) * 2);
  writeFileSync(join(dir, 'overview.bin'), far);
  writeFileSync(join(dir, 'world.json'), JSON.stringify(world));
  return world;
}
