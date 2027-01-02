// The masterplan of Living Earth (L78-01): what ties the placed buildings into one settlement. It adds a gateway, a plaza,
// courts, gardens and a portal ground, the walks that join them and the furniture along the streets, and it describes twenty
// districts. Three standings, never mixed: `recorded` is what the pinned pack measures or maps, `proposal` is a concept on a
// territory the pack proposes, `game` is a place of this game only. None is approved, surveyed or permitted, nothing here moves
// anything that stood before, and nothing is ever placed in the ceremonial proposal (territory G).
import {boxesMeet, insideBy, levelSpot, padFit} from './living-earth-pack.mjs';

const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
/** No path is laid here that is steeper than this anywhere: the place behind it then keeps its labelled explorer instead. */
export const STEEPEST = .19;

/**
 * The new places: id, name, what is built (`kind`, drawn by src/worlds/living-earth/masterplan/models.ts), radius, the district it
 * belongs to and where to look for level ground: near what, how far. The order is the order in which ground is chosen.
 */
export const PLACES = [
  {id: 'gateway', name: 'The Arrival Gate', kind: 'gateway', r: 14, near: 'spawn', min: 0, max: 72, line: 'Two stone towers, a cedar beam and the ridge framed between them.'},
  {id: 'plaza', name: 'Lemuria Plaza', kind: 'plaza', r: 19, near: [70, -60], min: 0, max: 110, line: 'The village’s open floor: a fountain, shade and room for everybody.'},
  {id: 'portal', name: 'Grand Portal Sanctuary', kind: 'portal', r: 21, near: 'lemurian-sanctuary', min: 60, max: 330, line: 'One great ring and six small gates. Each leads to a virtual explorer.'},
  {id: 'quiet-court', name: 'The Quiet Court', kind: 'quiet', r: 12, near: [-28, -216], min: 0, max: 0, clear: 1, line: 'Twelve cedar posts, a turning walk and a bowl of still water.'},
  {id: 'moon-garden', name: 'Moon Gate Garden', kind: 'moon', r: 12, near: 'resort-still-water-pavilion', min: 24, max: 260, line: 'Raked gravel, five stones and a round gate that frames the ridge.'},
  {id: 'water-court', name: 'Reflecting Court', kind: 'pool', r: 14, near: 'resort-l63-wr-01-thermal-bath-house', min: 24, max: 260, line: 'A long still pool between two shaded walks.'},
  {id: 'rain-garden', name: 'The Rain Garden', kind: 'rain', r: 11, near: [70, 20], min: 30, max: 190, line: 'Shows how a basin slows roof and street water. Illustrative, not an engineered design.'},
  {id: 'orchard-rows', name: 'The Long Orchard', kind: 'orchard', r: 24, near: [-400, -60], min: 40, max: 330, line: 'Seven rows of walnut on swales, with a picking table at the end.'},
  {id: 'forest-garden', name: 'The Forest Garden', kind: 'forest', r: 15, near: 'orchard-rows', min: 48, max: 260, clear: 9, line: 'Canopy, shrub, herb and root in rings round one tree.'},
  {id: 'studio-court', name: 'Studio Court', kind: 'stage', r: 14, near: 'area-f', min: 20, max: 260, line: 'An open stage, three curved rows of seats and the sound stage behind.'},
  {id: 'healing-court', name: 'Healing Court', kind: 'court', r: 11, near: 'area-d', min: 18, max: 200, line: 'A quiet round of benches between the healing rooms.'},
  {id: 'learning-court', name: 'Learning Court', kind: 'court', r: 11, near: [-1600, 640], min: 10, max: 200, line: 'Where the Commons and the Headquarters meet outdoors.'},
  {id: 'farm-green', name: 'Farm Community Green', kind: 'green', r: 12, near: 'area-i', min: 14, max: 220, line: 'A shared green with a roofed cistern, between the farm homes.'},
  {id: 'hill-green', name: 'Hillside Green', kind: 'green', r: 12, near: [630, 0], min: 0, max: 200, line: 'The neighbourhood green of the hillside homes.'},
  {id: 'lake-terrace', name: 'Lake Terrace', kind: 'terrace', r: 10, near: 'lake', min: 14, max: 200, clear: 2, sees: true, line: 'Benches and a shade roof above the lake.'},
  {id: 'paddock', name: 'The Paddock', kind: 'paddock', r: 21, near: 'b106', min: 40, max: 420, line: 'A railed ring, a trough and shade for the horses.'},
  {id: 'overlook', name: 'Conservation Overlook', kind: 'overlook', r: 7, near: 'area-r', min: 10, max: 420, line: 'The path ends here on purpose. The land beyond is left alone.'},
  {id: 'hidden-oak', name: 'Hidden Sanctuary: Oak', kind: 'hidden', r: 6, near: 'botanical', min: 34, max: 260, line: 'A small gate among leaves.', explorer: 'sanctuary'},
  {id: 'hidden-dream', name: 'Hidden Sanctuary: Dream', kind: 'hidden', r: 6, near: 'moon-garden', min: 30, max: 260, line: 'A small gate among leaves.', explorer: 'dream'},
  {id: 'hidden-sky', name: 'Hidden Sanctuary: Sky', kind: 'hidden', r: 6, near: 'forest-garden', min: 40, max: 260, line: 'A small gate among leaves.', explorer: 'skysea'},
];

/** Worlds and galleries of this app that a gate on the land can open: labelled as virtual wherever they are named. */
export const EXPLORERS = [
  {id: 'signature', name: 'Founding Estates Explorer', path: '/worlds/estates', about: 'The Signature Estate and its eight sisters, room by room'},
  {id: 'resort', name: 'Resort Explorer', path: '/worlds/resort', about: 'The thirteen wellness resort designs'},
  {id: 'homes', name: 'Founders Homes Explorer', path: '/worlds/residences', about: 'The ten hillside homes'},
  {id: 'sacred', name: 'Sacred Collection Explorer', path: '/worlds/sacred', about: 'Halls, pavilions and geometry houses'},
  {id: 'masterworks', name: 'Masterworks Explorer', path: '/worlds/masterworks', about: 'The great temples and halls'},
  {id: 'black-mountain', name: 'Black Mountain Explorer', path: '/worlds/black-mountain', about: 'The whole proposal as a model'},
  {id: 'sanctuary', name: 'Oak Sanctuary Explorer', path: '/sanctuary', about: 'A quiet world under one oak'},
  {id: 'dream', name: 'Infinite Dream Explorer', path: '/worlds/infinite-dream', about: 'A world of the imagination'},
  {id: 'skysea', name: 'Skysea Explorer', path: '/worlds/skysea', about: 'A world of water and light'},
];
/** The great ring first, then the six gates round it. */
export const PORTALS = ['black-mountain', 'signature', 'resort', 'homes', 'sacred', 'masterworks', 'sanctuary'];

/**
 * The twenty districts. `letters`: the pack's territories it lies on. `places`, `families` (id prefixes) and `letters` choose what
 * belongs to it. `standing`: see the head of this file.
 */
export const DISTRICTS = [
  {n: 1, id: 'arrival', name: 'Arrival Gateway', standing: 'game', places: ['gateway']},
  {n: 2, id: 'village', name: 'Central Village and Headquarters', standing: 'proposal', letters: 'L', extra: ['s-l63-ce-03', 's-l63-ce-05'], hq: true},
  {n: 3, id: 'plaza', name: 'Community Plaza', standing: 'game', places: ['plaza'], civic: ['commons']},
  {n: 4, id: 'artisans', name: 'Artisan Streets, Cafes and Markets', standing: 'game', model: 'village-03-shop-row', civic: ['open-kitchen', 'makers']},
  {n: 5, id: 'homes', name: 'Residential Neighborhoods', standing: 'proposal', letters: 'ABI', places: ['hill-green', 'farm-green']},
  {n: 6, id: 'estates', name: 'Signature Estate District', standing: 'game', places: ['estate-green'], families: ['estate-']},
  {n: 7, id: 'lake', name: 'Lake and Waterfront', standing: 'recorded', letters: 'O', places: ['lake-terrace'], lake: true},
  {n: 8, id: 'botanical', name: 'Botanical Gardens', standing: 'game', letters: 'P', botanical: true},
  {n: 9, id: 'wellness', name: 'Wellness Resort', standing: 'proposal', letters: 'C', families: ['resort-'], places: ['water-court']},
  {n: 10, id: 'healing', name: 'Healing and Education', standing: 'proposal', letters: 'DJ', places: ['healing-court', 'learning-court']},
  {n: 11, id: 'studios', name: 'Majestic Studios', standing: 'proposal', letters: 'F', places: ['studio-court']},
  {n: 12, id: 'farms', name: 'Agricultural Villages', standing: 'proposal', letters: 'HI', places: ['farm-green']},
  {n: 13, id: 'orchards', name: 'Food Forests and Orchards', standing: 'game', places: ['orchard-rows', 'forest-garden'], farm: true},
  {n: 14, id: 'ranch', name: 'Equestrian Ranch', standing: 'proposal', letters: 'N', places: ['paddock']},
  {n: 15, id: 'temples', name: 'Sacred Architecture', standing: 'game', places: ['quiet-court'], worlds: ['lemurian-sanctuary', 'house-of-wisdom']},
  {n: 16, id: 'meditation', name: 'Meditation Gardens', standing: 'game', places: ['moon-garden'], worlds: ['water-sanctuary', 'living-gardens']},
  {n: 17, id: 'hidden', name: 'Hidden Virtual Sanctuaries', standing: 'game', places: ['hidden-oak', 'hidden-dream', 'hidden-sky']},
  {n: 18, id: 'conservation', name: 'Conservation Lands', standing: 'proposal', letters: 'R', places: ['overlook']},
  {n: 19, id: 'ecology', name: 'Ecological Infrastructure', standing: 'proposal', letters: 'KQ', places: ['rain-garden'], civic: ['rain-tanks', 'solar-roof', 'battery', 'reed-bed', 'hedgerow', 'creek']},
  {n: 20, id: 'portal', name: 'Grand Portal Sanctuary', standing: 'game', places: ['portal']},
];

/** Level round ground for every new place, clear of all that stands, of the paths already laid and of the story's own spots. */
export function choosePlaces({height, footprints, boxes, taken, lines, anchors, away, ring, worlds = []}) {
  const out = [], roundAt = [...taken, ...lines, ...ring.flatMap(([x, z], i) => { const [u, v] = ring[(i + 1) % ring.length], n = Math.ceil(Math.hypot(u - x, v - z) / 5) || 1; return Array.from({length: n}, (_, k) => ({x: x + (u - x) * k / n, z: z + (v - z) * k / n, r: 6})); })];
  // Open water is level too; it is no ground.
  // Neither is the level floor of a building: a place's own floor is square and eases into the land over 7 m, a building's begins 4.5 m out.
  // The floors of the gated worlds are square too, and ease out over 8 m.
  const floors = [...boxes, ...worlds.map((q) => ({x: q.x, z: q.z, yaw: 0, w: 2 * q.r - 6.4, d: 2 * q.r - 6.4}))].map((b) => ({b, c: Math.cos(b.yaw), s: Math.sin(b.yaw)})), dry = (x, z) => insideBy(ring, x, z) > -2 || floors.some(({b, c, s}) => { const dx = x - b.x, dz = z - b.z; return Math.abs(c * dx - s * dz) < b.w / 2 + 11.6 && Math.abs(s * dx + c * dz) < b.d / 2 + 11.6; }) ? NaN : height(x, z);
  // A lakeside terrace has to see the lake: from standing height, at least 7 in 10 points of the water stay in sight over the land between.
  const level = Math.min(...ring.map(([x, z]) => height(x, z))), mid = ring.reduce((a, [x, z]) => [a[0] + x / ring.length, a[1] + z / ring.length], [0, 0]), water = ring.flatMap(([x, z]) => [.35, .85].map((k) => [mid[0] + (x - mid[0]) * k, mid[1] + (z - mid[1]) * k])), seen = new Map();
  const sees = (x, z) => { const X = Math.round(x / 5) * 5, Z = Math.round(z / 5) * 5, id = X + ',' + Z; if (!seen.has(id)) { const eye = height(X, Z) + 1.6; seen.set(id, water.filter(([u, v]) => { const l = Math.hypot(u - X, v - Z); /* nor may its own level floor, 11 m to the edge, hide the water */ if ((eye - level) / l > 1.5 / 11) return false; for (let d = 12; d < l - 2; d += 4) { const x = X + (u - X) * d / l, z = Z + (v - Z) * d / l; if (insideBy(ring, x, z) > 0) return true; if (height(x, z) > eye + (level - eye) * d / l) return false; } return true; }).length / water.length); } return seen.get(id) >= .7; };
  for (const p of PLACES) {
    const near = Array.isArray(p.near) ? {x: p.near[0], z: p.near[1]} : anchors[p.near] ?? out.find((q) => q.id === p.near); if (!near) throw Error('No anchor for ' + p.id + ': ' + p.near);
    let spot; try { spot = levelSpot({height: p.sees ? (x, z) => sees(x, z) ? dry(x, z) : NaN : dry, footprints, near, min: p.min, max: p.max, clear: p.clear ?? 3, radius: p.r, taken: [...roundAt, ...out.map((q) => ({...q, r: q.r + 6})), {...away, r: 205}]}); } catch { throw Error('No level ground for ' + p.name); }
    if (insideBy(ring, spot.x, spot.z) > -p.r) throw Error(p.name + ' would stand in the lake');
    out.push({id: p.id, name: p.name, kind: p.kind, line: p.line, x: spot.x, z: spot.z, r: p.r, pad: spot.pad, yaw: 0, gates: [], ...(p.explorer ? {explorer: p.explorer} : {})});
  }
  return out;
}

/**
 * The Signature Estate stands at the head of a long green with its sisters on both sides, facing in. They have no box on the
 * map, so the ground is only searched for: the whole group is moved and turned until every house has level ground of its own.
 * The Signature model brings its own olive grove, much wider than the house; the green and the sisters begin where that ends.
 */
export function estateGreen({height, homes, near, reach, clear, channels}) {
  const HEAD = 'estate-lemuria-signature-estate', head = homes.find((h) => h.model === HEAD), rest = homes.filter((h) => h !== head).sort((a, b) => b.w - a.w || (a.model < b.model ? -1 : 1));
  /* The sisters stand back 29 m, so that no floor of theirs reaches under the paving of the green. */ const GROVE = {side: 67, front: 55}, mid = GROVE.front + 18, wet = channels.flatMap((l) => l.flatMap(([u, v], i) => { const o = l[i - 1] ?? [u, v], n = Math.ceil(Math.hypot(u - o[0], v - o[1]) / 8) || 1; return Array.from({length: n}, (_, q) => [o[0] + (u - o[0]) * q / n, o[1] + (v - o[1]) * q / n]); })).filter(([u, v]) => Math.hypot(u - near.x, v - near.z) < reach + 400);
  let best = null;
  for (let d = 0; d <= reach; d += 16) for (let a = 0; a < 360; a += d ? 20 : 360) for (let t = 0; t < 360; t += 15) {
    const c = {x: near.x + d * Math.sin(a * Math.PI / 180), z: near.z - d * Math.cos(a * Math.PI / 180)}, yaw = t * Math.PI / 180, u = {x: Math.sin(yaw), z: Math.cos(yaw)}, set = []; let cut = 0;
    const at = (s, o) => ({x: r1(c.x + u.x * s + u.z * o), z: r1(c.z + u.z * s - u.x * o)});
    const stand = (h, s, o, turn) => {
      const p = at(s, o), yawed = r3(yaw + turn * Math.PI / 2), box = {...p, yaw: yawed, w: h.w, d: h.d, core: {x0: -h.w / 2, x1: h.w / 2, z0: -h.d / 2, z1: h.d / 2}}, fit = padFit(height, {...p, yaw: yawed, hx: h.w / 2, hz: h.d / 2, y: 0});
      if (!(fit.high - fit.low < 6)) return false; const c1 = Math.cos(yawed), s1 = Math.sin(yawed);
      if (wet.some(([x, z]) => { const dx = x - p.x, dz = z - p.z; return Math.abs(c1 * dx - s1 * dz) < h.w / 2 + 6 && Math.abs(s1 * dx + c1 * dz) < h.d / 2 + 6; }) || !clear(box)) return false;
      cut += fit.high - fit.low; set.push({...box, h, pad: r1((fit.low + fit.high) / 2), cut: (fit.high - fit.low) / 2}); return true;
    };
    const g = at(mid, 0), hub = padFit(height, {...g, yaw: 0, hx: 16, hz: 16, y: 0}); if (!(hub.high - hub.low < 3) || wet.some(([x, z]) => Math.hypot(x - g.x, z - g.z) < 22) || !clear({...g, yaw, w: 34, d: 34, core: {x0: -17, x1: 17, z0: -17, z1: 17}}) || !stand(head, 0, 0, 0)) continue;
    // Widest first, each to the side where it comes nearest to the head; a stream or a lane on the way is stepped over.
    const ends = [GROVE.front + 4, GROVE.front + 4]; let ok = true;
    for (const h of rest) { let done = false; for (let extra = 0; extra <= 90 && !done; extra += 5) for (const k of ends[0] <= ends[1] ? [0, 1] : [1, 0]) if (stand(h, ends[k] + extra + h.w / 2, (k ? 1 : -1) * (29 + h.d / 2), k ? -1 : 1)) { ends[k] += extra + h.w + 8; done = true; break; } if (!done) { ok = false; break; } }
    if (!ok) continue; const long = Math.max(...ends);
    // The head of the group looks away from the higher land behind it: a protected back and an open front.
    const back = skyline(height, g.x, g.z, -u.x, -u.z), open = skyline(height, g.x, g.z, u.x, u.z), cost = cut + d * .02 + long * .06 - Math.max(-6, Math.min(6, back - open)) * .8; if (!best || cost < best.cost) best = {cost, long, set, c: g, pad: r2((hub.low + hub.high) / 2), turn: t};
  }
  if (process.env.PLAN_DEBUG && best) console.log('estates', best.cost, best.long, best.c, best.turn);
  if (!best) throw Error('No ground for the estates');
  return {green: {id: 'estate-green', name: 'Signature Green', kind: 'signature', line: 'The Signature Estate and its eight sister houses round one green. A clearing of the game: it claims no site.', x: r1(best.c.x), z: r1(best.c.z), r: 16, pad: best.pad, yaw: r3(best.turn * Math.PI / 180), gates: [], explorer: 'signature'},
    homes: best.set.map(({h, pad, cut, x, z, yaw}) => ({id: 'estate-' + h.model.replace(/^estate-/, ''), model: h.model, name: h.name.replace(/^.*\((.*)\)$/, '$1'), folder: 'estates', district: 'Signature Estate clearings', basis: 'concept', site: 'yard', x, z, yaw, w: h.w, d: h.d, pad, blend: Math.round(Math.min(14, Math.max(8, cut * 2.6)))}))};
}

/** Where the trunks of the Signature model's own trees stand on the land, read from the finished file, so that paths go round them. */
export function groveOf(glb, home) {
  const len = glb.readUInt32LE(12), j = JSON.parse(glb.toString('utf8', 20, 20 + len)), node = j.nodes.find((n) => n.name === 'timber'), a = node && j.accessors[j.meshes[node.mesh].primitives[0].attributes.POSITION], out = [];
  // Signature 1.2 stores the living trees separately from structural timber.
  // Match regrow() in nature/replant.ts. Coordinates already use model metres.
  const trees = j.nodes.find(q => q.name === 'trees')?.extras?.trees;
  if (trees !== undefined) {
    if (!Array.isArray(trees) || trees.length < 20) throw Error('The Signature model has lost its grove');
    const cos = Math.cos(home.yaw), sin = Math.sin(home.yaw);
    return trees.map(([, x, y, z, height]) => {
      if (![x, y, z, height].every(Number.isFinite) || height <= 0) throw Error('Invalid Signature tree');
      return {x: home.x + cos * x + sin * z, z: home.z - sin * x + cos * z, r: 2.3};
    });
  }
  if (a?.componentType !== 5122 || a.normalized || node.rotation || node.matrix) throw Error('The Signature model has changed: read its trees anew');
  const v = j.bufferViews[a.bufferView], step = v.byteStride ?? 6, s = node.scale ?? [1, 1, 1], t = node.translation ?? [0, 0, 0], c = Math.cos(home.yaw), n = Math.sin(home.yaw);
  for (let i = 0; i < a.count; i++) {
    const at = 28 + len + (v.byteOffset ?? 0) + (a.byteOffset ?? 0) + i * step, [x, y, z] = [0, 1, 2].map((k) => glb.readInt16LE(at + k * 2) * s[k] + t[k]);
    // Timber near the ground and outside the house is a trunk.
    if (y > .5 || Math.abs(x) < home.w / 2 + 4 && z < home.d / 2 + 9 && z > -home.d / 2 - 3) continue; const u = home.x + c * x + n * z, w = home.z - n * x + c * z; if (!out.some((q) => Math.hypot(q.x - u, q.z - w) < 1.6)) out.push({x: u, z: w, r: 2.3});
  }
  if (out.length < 20) throw Error('The Signature model has lost its grove'); return out;
}

/** Turns every new place to its first path and notes the directions from which paths arrive, so nothing is built in the way. */
export function openGates(places, paths) {
  for (const p of places) {
    const in_ = []; for (const w of paths) for (const [i, q] of w.points.entries()) { const d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < p.r + 7 && d > p.r - 2) { const a = Math.atan2(q[0] - p.x, q[1] - p.z); if (!in_.some((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < .3)) in_.push(a); void i; } }
    if (!in_.length) continue; if (p.kind !== 'signature') p.yaw = r3(in_[0]);
    p.gates = in_.map((a) => r3(Math.atan2(Math.sin(a - p.yaw), Math.cos(a - p.yaw))));
  }
}

/**
 * Street furniture along the named walks: x, z and the turn that faces the path, by kind. The rhythm of each street is written
 * here; a piece is left out where it would stand in a door's way, on another path, on a story spot or on a slope.
 */
const RHYTHM = {
  'arrival-avenue': {every: 11, sides: 'both', set: ['tree', 'tree', 'bench', 'tree', 'tree', 'planter']},
  'plaza-street': {every: 9, sides: 'both', set: ['tree', 'planter', 'bench', 'tree', 'table']},
  'artisan-street': {every: 6.5, sides: 'both', set: ['stall', 'planter', 'table', 'stall', 'bench', 'tree']},
  'garden-walk': {every: 13, sides: 'both', set: ['tree', 'bench', 'planter']},
  'sanctuary-walk': {every: 14, sides: 'both', set: ['tree', 'planter', 'tree', 'bench']},
  'estate-lane': {every: 15, sides: 'both', set: ['tree', 'tree', 'bench']},
  'hill-lane': {every: 24, sides: 'one', set: ['tree', 'bench']},
  'portal-walk': {every: 10, sides: 'both', set: ['tree', 'planter', 'tree', 'bench']},
  'campus-walk': {every: 34, sides: 'one', set: ['tree', 'bench', 'tree']},
};
const WIDE = {tree: 1.6, bench: 1.5, planter: 1.1, stall: 2, table: 1.9};
export function furnish({paths, height, clear}) {
  const out = [];
  for (const p of paths) {
    const q = RHYTHM[p.id]; if (!q) continue; let run = q.every * .4, n = 0;
    for (let i = 1; i + 1 < p.points.length; i++) {
      const [x, z, y, f] = p.points[i], [ax, az] = p.points[i - 1], [bx, bz] = p.points[i + 1]; run += Math.hypot(x - ax, z - az); if (run < q.every || f) continue;
      const l = Math.hypot(bx - ax, bz - az) || 1; let put = false;
      for (const s of q.sides === 'both' ? [1, -1] : [n % 2 ? 1 : -1]) {
        const kind = q.set[(n + (s < 0 && q.sides === 'both' ? 1 : 0)) % q.set.length], o = p.half + .9 + WIDE[kind], u = r1(x + (bz - az) / l * o * s), v = r1(z - (bx - ax) / l * o * s);
        if (Math.abs(height(u, v) - y) > .8 || !clear(u, v, WIDE[kind]) || out.some((e) => Math.hypot(e[1] - u, e[2] - v) < WIDE[kind] + WIDE[e[0]] + .6)) continue;
        out.push([kind, u, v, r2(Math.atan2(x - u, z - v))]); put = true;
      }
      if (put || q.sides === 'both') { run = 0; n++; }
    }
  }
  return out;
}

const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
/** Compass word of a direction given as (east, south). */
export const word = (x, z) => COMPASS[Math.round(Math.atan2(x, -z) / (Math.PI / 4) + 8) % 8];
/** Height above the horizon, in degrees, of the land seen from a point in one direction. */
export function skyline(height, x, z, dx, dz, far = 1500) { const y = height(x, z) + 1.6; let top = -90; for (let d = 25; d <= far; d += d < 200 ? 15 : 40) { const h = height(x + dx * d, z + dz * d); if (Number.isFinite(h)) top = Math.max(top, Math.atan2(h - y, d) * 180 / Math.PI); } return top; }
/** Hours of direct sun on the shortest day that the hills leave, for the latitude of Southern California. Terrain only. */
export function winterSun(height, x, z) {
  const lat = 34.4 * Math.PI / 180, dec = -23.44 * Math.PI / 180; let hours = 0;
  for (let t = -5; t <= 5; t += .25) { const w = t * Math.PI / 12, up = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(w)); if (up <= 0) continue; const east = -Math.cos(dec) * Math.sin(w), north = Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(w), l = Math.hypot(east, north); if (skyline(height, x, z, east / l, -north / l) < up * 180 / Math.PI) hours += .25; }
  return hours;
}
/** What the recorded land says about a point: measured from the elevation data and the mapped lines, nothing guessed. */
export function reading({height, channels, recorded, x, z}) {
  const s = 15, gx = (height(x + s, z) - height(x - s, z)) / (2 * s), gz = (height(x, z + s) - height(x, z - s)) / (2 * s), slope = Math.hypot(gx, gz);
  const sky = COMPASS.map((name, i) => { const a = i * Math.PI / 4; return {name, up: skyline(height, x, z, Math.sin(a), -Math.cos(a))}; }), back = sky.reduce((a, b) => b.up > a.up ? b : a), open = sky.reduce((a, b) => b.up < a.up ? b : a);
  const line = (all, step) => { let best = Infinity; for (const l of all) for (let i = 0; i + 3 < l.length; i += step) { const dx = l[i + 2] - l[i], dz = l[i + 3] - l[i + 1], t = Math.max(0, Math.min(1, ((x - l[i]) * dx + (z - l[i + 1]) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(x - l[i] - dx * t, z - l[i + 1] - dz * t)); } return Math.round(best); };
  return {slope: Math.round(slope * 100), falls: slope < .01 ? 'level' : word(-gx, -gz), backed: back.name, ridge: Math.round(back.up), opens: open.name, winterSun: winterSun(height, x, z), drainage: line(channels, 2), road: line(recorded, 2)};
}
/** Seven questions in the language of feng shui, answered only from the readings and the plan itself. */
export function harmony(r, d) {
  return {backing: r.ridge >= 6, facing: r.backed !== r.opens, sun: r.winterSun >= 6, water: r.drainage >= 15 && r.drainage <= 400, approach: d.gates > 0, gentle: r.slope <= 12, wayOut: d.ways >= 2 || r.road <= 150};
}
