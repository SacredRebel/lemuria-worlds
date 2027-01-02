// Lemuria World Resort and International Healing Center (L66): turns the design into walkable models.
//   resort-design.mjs                       eight new L66 concepts (the editable master)
//   assets/source/l66/lodge-r1.json         the original two-storey lodge, from the L59 drawings
//   assets/source/l66/l63-wellness.json     four recorded L63 concepts
// Walls, doors, windows, roofs and the walk come from the same compilers as the drawn buildings and the Sacred
// Collection, so the existing explorer opens every building unchanged. This file adds the floors, the furniture and the lamps.
// CONCEPT ONLY: not surveyed, engineered, approved, placed or entitled.
// Usage: node scripts/assets/resort-generator.mjs [--check]
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {buildDrawn, PIECES, roofAt} from './drawn-building-generator.mjs';
import {FLOOR} from './residence-family-generator.mjs';
import {buildSacred, footprintOf} from './sacred-collection-generator.mjs';
import {ENTRY, FACE, FITTED, KEYS, NEW, piece} from './resort-design.mjs';
import {seatsOf} from './resort-craft.mjs';
import {fit, KINDS, lampAt, MATERIAL_NAMES, Mesh, NAV, PALETTE} from './resort-fittings.mjs';

const read = (f) => JSON.parse(readFileSync(new URL('../../../assets/source/l66/' + f, import.meta.url), 'utf8'));
export const LODGE = read('lodge-r1.json'), RECORDED = read('l63-wellness.json').buildings, STATUS = 'Concept design for a proposal: not surveyed, engineered, approved, placed or entitled. Rest and pleasure; no medical claim';
export const BUDGET = {lod0: {triangles: 62000, drawCalls: 34, bytes: 6_500_000}, lod1: {triangles: 3200, drawCalls: 2, bytes: 260_000}};
for (const k of KINDS) PIECES[k] ??= ['timber', Math.max(0.01, NAV[k] ?? 0.5)];
/** How finely each piece of furniture is made, 0 to 3, in the order the pieces are placed; compile() fills it so that the building
 * stays inside BUDGET. Floors, walls and walks do not depend on it. */
let plan = [], placed = [];
const place = (m, f, lamps) => { fit(m, f, plan[placed.length] ?? 0); placed.push(f); lamps.push(...lampAt(f)); (m.seats ??= []).push(...seatsOf(f)); };
/** What is looked at from nearest is made first; what is small, high up or many comes last. */
const RANK = ['cushion', 'bed', 'sofa', 'armchair', 'treatment-table', 'rest-lounger', 'counter', 'shower', 'tub', 'treatment-bath', 'lavatory', 'island', 'table6', 'roundtable', 'lowtable', 'range', 'wardrobe', 'desk', 'mat', 'nightstand', 'bench', 'seat', 'rug', 'wc', 'lantern', 'sconce', 'pot', 'pendant', 'column'];
function grades(free) {
  const cost = placed.map((f) => [0, 1, 2, 3].map((g) => { const m = new Mesh(); fit(m, f, g); return faces(m); })), at = placed.map(() => 0), order = placed.map((f, i) => [RANK.indexOf(f.kind), i]).filter(([k]) => k >= 0).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  // First what a room is known by: its cushions on the floor and its kitchen and washing places. Then the cushions, seen from above and from close by, get their cords and gathers, and the rest follows.
  const fixed = ['counter', 'shower', 'tub', 'treatment-bath', 'lavatory'];
  for (const [g, only] of [[1, ['cushion']], [1, fixed], [2, ['cushion']], [1], [2], [3]]) for (const [, i] of order) { if (only && !only.includes(placed[i].kind)) continue; const more = cost[i][g] - cost[i][at[i]]; if (at[i] === g - 1 && more <= free) { at[i] = g; free -= more; } }
  return at;
}
const faces = (m) => Object.values(m.parts).reduce((t, q) => t + q.p.length / 9, 0);
const r2 = (q) => +q.toFixed(2), r3 = (q) => +q.toFixed(3);
const ROOM_FLOOR = {room: 'oak_floor', circulation: 'oak_floor', wet: 'travertine', service: 'travertine', open: 'travertine', lift: 'travertine', stair: 'oak_floor'};

/** A drawn piece (plan x, y) as a fitting (world x, z). Drawings give only a box, so its back goes to the nearest wall. */
function fitting(f, rooms, y0 = FLOOR) {
  let {at, w, d, face} = f;
  if (!at) {
    const [x0, y0, x1, y1] = f.bb, room = rooms.find((r) => { const c = [(x0 + x1) / 2, (y0 + y1) / 2]; const xs = r.poly.map((p) => p[0]), ys = r.poly.map((p) => p[1]); return c[0] > Math.min(...xs) && c[0] < Math.max(...xs) && c[1] > Math.min(...ys) && c[1] < Math.max(...ys); });
    at = [(x0 + x1) / 2, (y0 + y1) / 2]; face = 'S';
    if (room) { const xs = room.poly.map((p) => p[0]), ys = room.poly.map((p) => p[1]), gap = {E: x0 - Math.min(...xs), W: Math.max(...xs) - x1, N: y0 - Math.min(...ys), S: Math.max(...ys) - y1}; let list = Object.entries(gap); if (f.kind === 'bed') list = list.filter(([k]) => (x1 - x0 > y1 - y0 ? 'EW' : 'NS').includes(k)); else if (['sofa', 'wardrobe', 'counter', 'desk', 'shelving'].includes(f.kind)) list = list.filter(([k]) => (x1 - x0 > y1 - y0 ? 'NS' : 'EW').includes(k)); face = list.sort((a, b) => a[1] - b[1])[0][0]; }
    const turn = face === 'E' || face === 'W'; w = turn ? y1 - y0 : x1 - x0; d = turn ? x1 - x0 : y1 - y0;
  }
  return {...f, x: at[0], z: -at[1], y: y0 + (f.z ?? 0), w, d, a: FACE[face]};
}
const L59_FIT = {steam: 'steam'};   // same names, better shapes
function dress(m, rooms, furniture, lod, y0 = FLOOR) {
  const lamps = [];
  if (lod) return lamps;
  for (const r of rooms) { const xs = r.poly.map((p) => p[0]), ys = r.poly.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), a = Math.min(...ys), b = Math.max(...ys); if (r.kind === 'stair' || r.poly.length !== 4) continue; m.box(r.floor ?? ROOM_FLOOR[r.kind] ?? 'oak_floor', (x0 + x1) / 2, y0, -(a + b) / 2, x1 - x0, 0.004, b - a); }
  for (const q of furniture) { const f = fitting({...q, kind: L59_FIT[q.kind] ?? q.kind}, rooms, y0); place(m, f, lamps); }
  return lamps;
}
const absorb = (to, from, dy = 0, skip = []) => { for (const [k, q] of Object.entries(from.parts)) { if (skip.includes(k)) continue; const t = to.parts[k] ??= {p: [], n: [], uv: [], c: []}; for (let i = 0; i < q.p.length; i += 3) t.p.push(q.p[i], q.p[i + 1] + dy, q.p[i + 2]); for (const a of ['n', 'uv', 'c']) for (const v of q[a]) t[a].push(v); } return to; };
const steps = (kind) => (NAV[kind] ?? 0.5) > 0.2 || NAV[kind] === -1;

/** Living roofs rise above their planes, and a pergola is a frame of cedar over a terrace. */
function pergola(m, [x0, y0, x1, y1, z]) { for (let x = x0 + 0.3; x < x1; x += 0.6) m.box('cedar', x, z + FLOOR + 0.16, -(y0 + y1) / 2, 0.07, 0.16, y1 - y0 + 0.6); for (const y of [y0 + 0.4, y1 - 0.3]) m.box('cedar', (x0 + x1) / 2, z + FLOOR, -y, x1 - x0, 0.18, 0.12); }

/** Partitions run up to the roof they stand under, so rooms side by side below one ridge are closed from each other. */
function partitions(m, b) {
  for (const w of b.walls) { if (w.type !== 'interior') continue;
    const k = Math.abs(w.a[1] - w.b[1]) < 1e-6 ? 0 : 1, o = 1 - k, lo = Math.min(w.a[k], w.b[k]), hi = Math.max(w.a[k], w.b[k]), marks = [...new Set([lo, hi, ...b.roof.flatMap((f) => f.pts.map((p) => p[k])).filter((v) => v > lo + 0.02 && v < hi - 0.02)])].sort((p, q) => p - q);
    for (let i = 0; i + 1 < marks.length; i++) for (const side of [-0.06, 0.06]) {
      const at = (v, e) => { const p = k ? [w.a[o], v + e] : [v + e, w.a[o]]; return Math.max(...[-0.08, 0.08].map((s) => roofAt(b, k ? p[0] + s : p[0], k ? p[1] : p[1] + s) ?? 0)); }, P = (v, h) => (k ? [w.a[o] + side, h + FLOOR, -v] : [v, h + FLOOR, -(w.a[o] + side)]), a = marks[i], c = marks[i + 1], ha = at(a, 0.01), hb = at(c, -0.01);
      if (Math.max(ha, hb) < w.z1 + 0.04) continue; const q = [P(a, w.z1), P(c, w.z1), P(c, Math.max(hb, w.z1)), P(a, Math.max(ha, w.z1))]; m.quad('plaster', ...q); m.quad('plaster', q[3], q[2], q[1], q[0]);
    }
  }
}
export function buildNew(b, lod) {
  const nav = buildDrawn({...b, furniture: b.furniture.filter((f) => steps(f.kind)).map((f) => ({...f, kind: f.kind === 'plunge' ? 'pool' : f.kind}))}, lod), m = absorb(new Mesh(), buildDrawn({...b, furniture: []}, lod).mesh);
  const lamps = dress(m, b.floor.rooms, b.furniture, lod); if (b.pergola && !lod) pergola(m, b.pergola); if (!lod) partitions(m, b);
  return {...nav, mesh: m, lamps, footprint: {width: b.envelope.W, depth: b.envelope.D, height: r2(b.envelope.top + FLOOR + 0.2)}};
}

// ---- The lodge: two floors joined by a straight flight in the drawn stair room ------------------------------------
export function buildLodge(lod) {
  const L = LODGE, up = L.envelope.storey, part = (level) => {
    const dz = level * up, floor = L.floors[level];
    return {id: L.id, as: 'resort-retreat-lodge', name: L.name, gap: 1.1, envelope: {W: L.envelope.W, D: L.envelope.D, eave: L.envelope.eave - dz, top: L.envelope.top - dz}, floor: {rooms: floor.rooms.map((r) => ({...r}))}, skylights: [], materials: L.materials, source: {production: L.source.production},
      walls: L.walls.filter((w) => w.level === level).map((w) => ({...w, z0: w.z0 - dz, z1: w.z1 - dz})), openings: L.openings.filter((o) => o.level === level).map((o) => ({...o, z0: o.z0 - dz, z1: o.z1 - dz})),
      roof: level ? L.roof.map((f) => ({...f, pts: f.pts.map(([x, y, z]) => [x, y, z - dz])})) : [], entrances: level ? [] : L.entrances, furniture: []};
  };
  const nav = (level) => { const b = part(level), list = L.furniture.filter((f) => f.level === level && steps(f.kind)); if (level) b.openings.push({id: 'none', type: 'door', at: [0, 99], n: [0, 1], w: 1, z0: 0, z1: 2, between: ['x', 'ext:x']}); return buildDrawn({...b, furniture: list}, lod); };
  const g = nav(0), u = nav(1), m = new Mesh(), lamps = [];
  const upper = part(1); upper.openings.push({id: 'none', type: 'door', at: [0, 99], n: [0, 1], w: 1, z0: 0, z1: 2, between: ['x', 'ext:x']}); upper.floor.rooms = upper.floor.rooms.filter((r) => r.kind !== 'stair');
  absorb(m, buildDrawn(part(0), lod).mesh); absorb(m, buildDrawn(upper, lod).mesh, up, ['fieldstone']);
  lamps.push(...dress(m, L.floors[0].rooms, L.furniture.filter((f) => f.level === 0), lod), ...dress(m, L.floors[1].rooms, L.furniture.filter((f) => f.level === 1), lod, FLOOR + up));
  if (!lod) m.box('plaster', 0, FLOOR + 6.45, 0, L.envelope.W - 0.36, 0.03, L.envelope.D - 0.36);   // the drawn upper ceiling
  // The drawings give the stair room and its two doors; the flight inside it is set out here (20 risers of 170 mm).
  const n = 20, going = 0.28, w = 1.5, sx = -2.2, y0 = -1.8, y1 = y0 - going * (n - 1), F = FLOOR, T = F + up, stairs = [];
  for (const [i, ox] of [[1, 0], [2, 25.5]]) {
    const x = sx + ox, X = [x - w / 2, x + w / 2], room = i === 1 ? [-3, 1.5] : [22.5, 27];
    if (!lod) {
      for (let k = 0; k < n; k++) { const top = F + up * (k + 1) / n, y = y0 - going * (k + 0.5); m.box('oak_floor', x, top - 0.05, -y, w, 0.05, going + 0.03); m.box('timber', x, top - up / n, -(y + going / 2), w, up / n - 0.05, 0.02); }
      m.box('timber', (X[1] + room[1]) / 2, T - 0.3, -(-4.5), room[1] - X[1], 0.3, 7); m.box('oak_floor', (X[1] + room[1]) / 2, T, 4.5, room[1] - X[1], 0.004, 7); m.box('timber', x, T - 0.3, -(y1 - 8) / 2, w, 0.3, y1 + 8); m.box('oak_floor', x, T, -(y1 - 8) / 2, w, 0.004, y1 + 8);
      for (let k = 0; k <= 12; k++) { const y = y0 + (y1 + 0.55 - y0) * k / 12; m.box('bronze', X[1] + 0.04, T, -y, 0.02, 0.95, 0.02); } m.box('timber', X[1] + 0.04, T + 0.95, -(y0 + y1 + 0.55) / 2, 0.06, 0.05, y0 - y1 - 0.55); m.box('timber', x, T + 0.95, -y0 - 0.03, w, 0.05, 0.06); for (let k = 0; k <= 6; k++) m.box('bronze', X[0] + w * k / 6, T, -y0 - 0.03, 0.02, 0.95, 0.02);
    }
    const rail = (a, b, c, d, z) => ({min: [r2(a), r2(z), r2(b)], max: [r2(c), r2(z + 1), r2(d)], kind: 'rail'});
    g.obstacles.push(rail(X[1], -y0 + 0.3, X[1] + 0.08, -y1, F)); u.obstacles.push(rail(X[1], -y0, X[1] + 0.08, -y1 - 0.55, F), rail(X[0], -y0 - 0.06, X[1], -y0, F));
    stairs.push({name: `resort-retreat-lodge-stair-${i}`, from: 0, to: 1, bottom: [r3(x), F, r3(-y0)], top: [r3(x), r3(T), r3(-y1)], width: w, risers: n, riser: up / n, going, rect: {x0: r2(X[0]), x1: r2(X[1]), z0: r2(-y0), z1: r2(-y1)}});
  }
  const lift = (list) => list.map((c) => ({...c, min: [c.min[0], r2(c.min[1] + up), c.min[2]], max: [c.max[0], r2(c.max[1] + up), c.max[2]]}));
  const W = L.envelope.W / 2, D = L.envelope.D / 2, holes = stairs.map((s) => s.rect), xs = [-W, ...holes.flatMap((h) => [h.x0, h.x1]), W].sort((a, b) => a - b), floors = [];
  for (let i = 0; i + 1 < xs.length; i++) { const c = (xs[i] + xs[i + 1]) / 2, h = holes.find((q) => c > q.x0 && c < q.x1); if (h) floors.push({x0: xs[i], x1: xs[i + 1], z0: -D, z1: h.z0}, {x0: xs[i], x1: xs[i + 1], z0: h.z1, z1: D}); else floors.push({x0: xs[i], x1: xs[i + 1], z0: -D, z1: D}); }
  const colliders = [...g.colliders, ...lift(u.colliders)], obstacles = [...g.obstacles, ...lift(u.obstacles)], doors = [...g.doors, ...u.doors.filter((d) => d.interaction === 'pass').map((d) => ({...d, name: d.name + '-up', position: [d.position[0], r3(d.position[1] + up), d.position[2]], level: 1}))].map(({leaf, ...d}) => ({...d, ...(leaf === 'none' ? {leaf} : {})}));
  // Standing places, flooded out from the front door and, upstairs, from the head of the stair.
  const rooms = [0, 1].flatMap((level) => {
    const y = F + level * up, solid = [...colliders, ...obstacles].filter((s) => s.max[1] > y + 0.25 && s.min[1] < y + 1.9), voids = level ? holes : [], G = 8;
    const free = (x, z, m = 0.385) => Math.abs(x) < W + 6 && Math.abs(z) < D + 6 && solid.every((s) => Math.hypot(Math.max(s.min[0] - x, 0, x - s.max[0]), Math.max(s.min[2] - z, 0, z - s.max[2])) > m) && voids.every((h) => x < h.x0 - 0.35 || x > h.x1 + 0.35 || z < h.z0 - 0.35 || z > h.z1 + 0.35);
    const from = level ? [stairs[0].rect.x1 + 0.9, stairs[0].rect.z1 - 0.4] : [g.doors[0].position[0], g.doors[0].position[2] + 2.5], q = [[Math.round(from[0] * G), Math.round(from[1] * G)]], seen = new Set([q[0].join()]);
    for (let i = 0; i < q.length; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [q[i][0] + a, q[i][1] + b], id = n.join(); if (!seen.has(id) && free(n[0] / G, n[1] / G)) { seen.add(id); q.push(n); } }
    const names = {};
    return L.floors[level].rooms.map((r) => {
      const X = r.poly.map((p) => p[0]), Z = r.poly.map((p) => -p[1]), rect = {x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z)}, c = [(rect.x0 + rect.x1) / 2, (rect.z0 + rect.z1) / 2]; let spot = null, best = 1e9;
      for (let i = Math.ceil((rect.x0 + 0.3) * 4); i <= (rect.x1 - 0.3) * 4; i++) for (let k = Math.ceil((rect.z0 + 0.3) * 4); k <= (rect.z1 - 0.3) * 4; k++) { const d = Math.hypot(i / 4 - c[0], k / 4 - c[1]); if (d < best && seen.has(i * 2 + ',' + k * 2) && free(i / 4, k / 4, 0.42) && !holes.some((h) => i / 4 > h.x0 - 0.4 && i / 4 < h.x1 + 0.4 && k / 4 > h.z0 - 0.4 && k / 4 < h.z1 + 0.4)) { best = d; spot = [i / 4, r3(y), k / 4]; } }
      const key = r.id.match(/^LG-(G|U)K(\d\d)(?:-(E|B))?$/), num = key && (key[1] === 'G' ? +key[2] : 8 + +key[2]);
      const base = key ? `Key ${num}${key[3] === 'E' ? ', entry' : key[3] === 'B' ? ', shower room' : ', bedroom'}` : (level && !/^Upper|Terrace/.test(r.name) ? 'Upper ' + r.name[0].toLowerCase() + r.name.slice(1) : r.name).replace(' (accessory to the retreat)', '');
      names[base] = (names[base] ?? 0) + 1; return {name: names[base] > 1 ? `${base} ${names[base]}` : base, use: key ? (key[3] === 'B' ? 'bath' : key[3] ? 'circulation' : 'bed') : /Dining|Kitchen/.test(r.name) ? 'kitchen' : /lounge|lobby/i.test(r.name) ? 'living' : r.kind, level, rect: Object.fromEntries(Object.entries(rect).map(([k, v]) => [k, r2(v)])), spot, code: r.id, area: r.area};
    });
  }).filter((r) => r.spot);   // a lift car and a linen cupboard have no standing place: they are drawn, not visited
  return {...g, mesh: m, lamps, colliders, obstacles, doors, rooms, stairs, levels: [{index: 0, y: 0, name: 'ground'}, {index: 1, y: r3(T), name: 'upper', floors: floors.map((q) => Object.fromEntries(Object.entries(q).map(([k, v]) => [k, r2(v)])))}], footprint: {width: L.envelope.W, depth: L.envelope.D, height: r2(L.envelope.top + 0.5)}};
}

// ---- The recorded L63 concepts --------------------------------------------------------------------------------------
const hull = (pts) => { const P = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list) => { const h = []; for (const p of list) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 1e-9) h.pop(); h.push(p); } h.pop(); return h; }; return [...half(P), ...half([...P].reverse())]; };
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
export function buildRecorded(b, lod) {
  const F = b.finishedFloor, wallPts = b.walls.flatMap((w) => [w.p, w.q]), foot = hull(wallPts), plinth = hull(foot.flatMap(([x, z]) => Array.from({length: 8}, (_, i) => [r3(x + 0.95 * Math.cos(i * Math.PI / 4)), r3(z + 0.95 * Math.sin(i * Math.PI / 4))])));
  const indoor = b.pools.filter((p) => inside(foot, (p.poly[0][0] + p.poly[2][0]) / 2, (p.poly[0][1] + p.poly[2][1]) / 2) && b.rooms.some((r) => inside(r.poly, (p.poly[0][0] + p.poly[2][0]) / 2, (p.poly[0][1] + p.poly[2][1]) / 2))), rect = (p) => { const X = p.poly.map((q) => q[0]), Z = p.poly.map((q) => q[1]); return {x: (Math.min(...X) + Math.max(...X)) / 2, z: (Math.min(...Z) + Math.max(...Z)) / 2, w: Math.max(...X) - Math.min(...X), d: Math.max(...Z) - Math.min(...Z)}; };
  const fittings = (FITTED[b.id] ?? []).map((f) => ({...f, y: F + (f.y ?? 0)})), entry = ENTRY[b.id], ent = (id) => (id === entry ? 'ENT' : id);
  const walls = b.walls.map((w) => ({...w, openings: w.openings.map((o) => ({...o, ...(o.link ? {link: o.link.map(ent)} : {})}))})), front = walls.flatMap((w) => w.openings.filter((o) => o.link?.[0] === 'ENT' && o.link[1] === 'out').map((o) => ({w, o})))[0];
  const L = Math.hypot(front.w.q[0] - front.w.p[0], front.w.q[1] - front.w.p[1]), d = [(front.w.q[0] - front.w.p[0]) / L, (front.w.q[1] - front.w.p[1]) / L], s = (front.o.s0 + front.o.s1) / 2, at = [front.w.p[0] + d[0] * s, front.w.p[1] + d[1] * s], room = b.rooms.find((r) => r.id === entry), mid = [0, 1].map((i) => room.poly.reduce((a, p) => a + p[i], 0) / room.poly.length); let n = [-d[1], d[0]]; if ((mid[0] - at[0]) * n[0] + (mid[1] - at[1]) * n[1] > 0) n = n.map((v) => -v);
  const src = {...b, plinth, walls, entry: [r2(at[0] + n[0] * 4), r2(at[1] + n[1] * 4)], pools: b.pools.filter((p) => !indoor.includes(p)), rooms: [...b.rooms].sort((p, q) => (q.id === entry) - (p.id === entry)).map((r) => ({...r, id: ent(r.id), spot: [r2((r.rect.x0 + r.rect.x1) / 2), F, r2((r.rect.z0 + r.rect.z1) / 2)]})),
    furniture: [...fittings.filter((f) => steps(f.kind)).map((f) => ({name: f.kind, kind: 'box', c: [f.x, F, f.z], w: f.w, d: f.d, h: Math.max(0.4, NAV[f.kind] ?? 0.5), rot: f.a, mat: 'timber'})), ...indoor.map(rect).map((p) => ({name: 'pool', kind: 'box', c: [p.x, F, p.z], w: p.w, d: p.d, h: 0.4, rot: 0, mat: 'timber'}))]};
  const nav = buildSacred(src, 0), m = new Mesh(), shell = buildSacred({...src, furniture: []}, lod).mesh, lamps = [];
  for (const [k, q] of Object.entries(shell.parts)) absorb(m, {parts: {[k]: q}});
  if (!lod) {
    const fan = (k, P) => { for (let i = 1; i + 1 < P.length; i++) { m.tri(k, P[0], P[i], P[i + 1]); m.tri(k, P[i + 1], P[i], P[0]); } };
    for (const q of b.sheets) fan(q.mat, q.pts); for (const c of b.columns) m.lathe(c.mat, c.x, c.z, [[c.r, c.y0], [c.r, c.y1]], 8);
    for (const p of indoor.map(rect)) fit(m, {kind: 'pool', ...p, w: p.w + 0.6, d: p.d + 0.6, y: F, a: 0});
    for (const r of b.rooms) { const P = [...r.poly], a = P.reduce((t, p, i) => { const q = P[(i + 1) % P.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0), O = a > 0 ? P.reverse() : P; for (let i = 1; i + 1 < O.length; i++) m.tri(r.use === 'court' ? 'gravel' : r.use === 'bath' ? 'travertine' : 'oak_floor', ...[O[0], O[i], O[i + 1]].map(([x, z]) => [x, F + 0.004, z])); if (r.use === 'court') { const c = [0, 1].map((k) => r.poly.reduce((t, p) => t + p[k], 0) / r.poly.length); for (let i = 0; i < 3; i++) { const t = i * 2.1 + 0.5; fit(m, {kind: 'herbs', x: c[0] + 1.9 * Math.cos(t), z: c[1] + 1.9 * Math.sin(t), y: F, w: 1.5, d: 1.5, a: t, dense: 7}); } } }
    for (const f of fittings) { place(m, f, lamps); }
  }
  // The plinth is not a rectangle: the walker's floor follows it in one-metre strips.
  const X = plinth.map((p) => p[0]), Z = plinth.map((p) => p[1]), raised = []; for (let z = Math.min(...Z); z < Math.max(...Z) - 0.05; z += 1) { const zz = Math.min(z + 0.5, Math.max(...Z) - 0.03), hit = []; for (let x = Math.min(...X); x <= Math.max(...X); x += 0.1) if (inside(plinth, x, zz)) hit.push(x); if (hit.length) raised.push({x0: r2(hit[0]), x1: r2(hit.at(-1)), z0: r2(z), z1: r2(Math.min(z + 1, Math.max(...Z))), y: F}); }
  // Rooms off the axes carry their true outline as half-metre strips, so the game knows which room a visitor stands in.
  const strips = (P) => { const out = [], a = Math.min(...P.map((p) => p[1])), b = Math.max(...P.map((p) => p[1])), l = Math.min(...P.map((p) => p[0])), h = Math.max(...P.map((p) => p[0])); for (let z = a; z < b - 0.02; z += 0.5) { const hit = []; for (let x = l; x <= h; x += 0.05) if (inside(P, x, Math.min(z + 0.25, b - 0.02))) hit.push(x); if (hit.length) out.push({x0: r2(hit[0]), x1: r2(hit.at(-1)), z0: r2(z), z1: r2(Math.min(z + 0.5, b))}); } return out; };
  const rooms = nav.rooms.map((q, i) => { const P = src.rooms[i].poly; if (P.length === 4 && P.every((p, k) => { const n = P[(k + 1) % 4]; return Math.abs(p[0] - n[0]) < 1e-6 || Math.abs(p[1] - n[1]) < 1e-6; })) return q; const parts = strips(P); return {...q, parts, rect: {x0: Math.min(...parts.map((v) => v.x0)), x1: Math.max(...parts.map((v) => v.x1)), z0: Math.min(...parts.map((v) => v.z0)), z1: Math.max(...parts.map((v) => v.z1))}}; });
  const f = footprintOf(src); return {...nav, rooms, mesh: m, lamps, raised, round: false, footprint: f};
}

// ---- One file format for all -----------------------------------------------------------------------------------------
export function pack(id, name, lod, built, extras) {
  const {mesh, colliders, obstacles, doors, markers, levels, stairs, rooms, raised, site, lamps} = built;
  const interaction = {markers, doors, colliders, obstacles, levels, stairs, rooms, raised, site, lamps: lamps.map((l) => l.map(r2)), ...(mesh.seats ? {seats: mesh.seats.map((s) => s.map(r3))} : {})};
  const j = {asset: {version: '2.0', generator: 'Lemuria World Resort L66', extras: {concept: id, name, lod, status: STATUS, units: 'metre', up: '+Y', front: '+Z', finishedFloor: FLOOR, footprint: built.footprint, ...extras}}, scene: 0, scenes: [{nodes: [0]}], nodes: [{name: id + (lod ? '-lod1' : ''), mesh: 0, children: [1], extras: {lod}}, {name: 'interaction', extras: interaction}], meshes: [{name: id, primitives: []}], materials: [], accessors: [], bufferViews: [], buffers: [{byteLength: 0}]};
  const chunks = []; let length = 0, triangles = 0;
  const push = (typed, target) => { const b = new Uint8Array(typed.buffer, typed.byteOffset, typed.byteLength), pad = (4 - b.length % 4) % 4, view = j.bufferViews.push({buffer: 0, byteOffset: length, byteLength: b.length, target}) - 1; chunks.push(b); if (pad) chunks.push(new Uint8Array(pad)); length += b.length + pad; return view; };
  let groups = Object.keys(PALETTE).filter((k) => mesh.parts[k]?.p.length).map((k) => [k, mesh.parts[k], PALETTE[k]]);
  if (lod) {
    const all = {p: [], n: [], uv: [], c: []}; for (const [k, q] of Object.entries(mesh.parts)) { if (k === 'glass') continue; const key = k.replace(/^massing_/, ''), col = (PALETTE[key] ?? PALETTE.limestone)[0]; for (const v of q.p) all.p.push(v); for (const v of q.n) all.n.push(v); for (let i = 0; i < q.p.length / 3; i++) all.c.push(...col, 1); }
    groups = [['massing', all, [[1, 1, 1], 0, 0.9]], ...groups.filter(([k]) => k === 'glass')];
  }
  for (const [k, q, [col, metal, rough, alpha = 1, glow]] of groups) {
    // Shared corners are stored once, which halves the file.
    const map = new Map(), idx = [], P = [], N = [], U = [], C = [], count = q.p.length / 3;
    for (let i = 0; i < count; i++) { const v = [q.p[i * 3], q.p[i * 3 + 1], q.p[i * 3 + 2]].map(r3), n = [q.n[i * 3], q.n[i * 3 + 1], q.n[i * 3 + 2]].map((x) => +x.toFixed(2)), key = v.join() + '|' + n.join(); let at = map.get(key); if (at === undefined) { at = P.length / 3; map.set(key, at); P.push(...v); N.push(...n); if (!lod) U.push(r3(q.uv[i * 2]), r3(q.uv[i * 2 + 1])); else C.push(...[0, 1, 2].map((c) => Math.round(255 * q.c[i * 4 + c])), 255); } idx.push(at); }
    const lo = [0, 1, 2].map((a) => { let m = Infinity; for (let i = a; i < P.length; i += 3) m = Math.min(m, P[i]); return Math.fround(m); }), hi = [0, 1, 2].map((a) => { let m = -Infinity; for (let i = a; i < P.length; i += 3) m = Math.max(m, P[i]); return Math.fround(m); }), acc = (view, componentType, type, count, more = {}) => j.accessors.push({bufferView: view, componentType, count, type, ...more}) - 1, V = P.length / 3;
    const attributes = {POSITION: acc(push(new Float32Array(P), 34962), 5126, 'VEC3', V, {min: lo, max: hi}), NORMAL: acc(push(new Float32Array(N), 34962), 5126, 'VEC3', V), ...(lod ? (k === 'glass' ? {} : {COLOR_0: acc(push(new Uint8Array(C), 34962), 5121, 'VEC4', V, {normalized: true})}) : {TEXCOORD_0: acc(push(new Float32Array(U), 34962), 5126, 'VEC2', V)})};
    const indices = acc(push(V > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 34963), V > 65535 ? 5125 : 5123, 'SCALAR', idx.length);
    const mat = j.materials.push({name: k, pbrMetallicRoughness: {baseColorFactor: [...col, alpha], metallicFactor: metal, roughnessFactor: rough}, ...(alpha < 1 ? {alphaMode: 'BLEND'} : {}), ...(glow ? {emissiveFactor: glow} : {}), doubleSided: ['oak_leaf', 'chaparral', 'glass', 'massing', 'leaf', 'leaf_silver', 'lavender', 'bloom', 'reed'].includes(k)}) - 1;
    j.meshes[0].primitives.push({attributes, indices, material: mat}); triangles += idx.length / 3;
  }
  j.buffers[0].byteLength = length;
  const json = new TextEncoder().encode(JSON.stringify(j)), n = (json.length + 3) & ~3, out = new Uint8Array(28 + n + length), dv = new DataView(out.buffer); dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true); dv.setUint32(12, n, true); dv.setUint32(16, 0x4e4f534a, true); out.fill(32, 20, 20 + n); out.set(json, 20); dv.setUint32(20 + n, length, true); dv.setUint32(24 + n, 0x004e4942, true); let at = 28 + n; for (const c of chunks) { out.set(c, at); at += c.length; }
  const b = lod ? BUDGET.lod1 : BUDGET.lod0; if (triangles > b.triangles || j.materials.length > b.drawCalls || out.length > b.bytes) throw Error(`${id} lod${lod} over budget: ${triangles} tris, ${j.materials.length} draws, ${out.length} B`);
  return {bytes: out, triangles, drawCalls: j.materials.length};
}
const srgb = (q) => Math.round(255 * Math.min(1, q <= 0.0031308 ? 12.92 * q : 1.055 * q ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0');
export const COLLECTION = [
  {id: 'resort-arrival-house', group: 'Arrival', origin: 'new', src: NEW[0]}, {id: 'resort-retreat-lodge', group: 'Stay', origin: 'original', idea: 'The original 24-key lodge, two floors with every key and its own bathroom. Built from the L59 drawings.', name: 'Retreat Lodge', build: buildLodge, record: 'L59 LG-R1'},
  {id: 'resort-garden-suites', group: 'Stay', origin: 'new', src: NEW[2]}, {id: 'resort-retreat-villa', group: 'Stay', origin: 'new', src: NEW[3]}, {id: RECORDED[2].id, group: 'Stay', origin: 'original', rec: RECORDED[2]},
  {id: 'resort-international-healing-center', group: 'International Healing Center', origin: 'new', src: NEW[1]},
  {id: 'resort-water-court', group: 'Bathing', origin: 'new', src: NEW[4]}, {id: RECORDED[0].id, group: 'Bathing', origin: 'original', rec: RECORDED[0]}, {id: RECORDED[3].id, group: 'Bathing', origin: 'original', rec: RECORDED[3]},
  {id: RECORDED[1].id, group: 'Movement and quiet', origin: 'original', rec: RECORDED[1]}, {id: 'resort-meadow-yoga-pavilion', group: 'Movement and quiet', origin: 'new', src: NEW[6]}, {id: 'resort-still-water-pavilion', group: 'Movement and quiet', origin: 'new', src: NEW[7]},
  {id: 'resort-orchard-table', group: 'Dining', origin: 'new', src: NEW[5]}];
export function compile(c, lod) {
  const make = () => { placed = []; return c.build ? c.build(lod) : c.rec ? buildRecorded(c.rec, lod) : buildNew(c.src, lod); };
  plan = []; let built = make();
  // First with plain furniture, to learn what the shell leaves over. Two parts in a hundred stay free. Far models have no furniture.
  if (!lod) { plan = grades(BUDGET.lod0.triangles * 0.98 - faces(built.mesh)); built = make(); }
  const made = lod ? undefined : [0, 1, 2, 3].map((g) => plan.filter((q) => q === g).length).join('/'), name = c.name ?? c.src?.name ?? c.rec.name, keys = KEYS.find((k) => k.model === c.id), record = c.record ?? c.rec?.concept ?? 'L66';
  const idea = c.idea ?? (c.src ? c.src.use[0].toUpperCase() + c.src.use.slice(1) + '. New L66 concept.' : c.rec.idea + ' Built from the recorded L63 concept; the furniture is new.'), used = Object.keys(built.mesh.parts);
  const r = pack(c.id, name, lod, built, {origin: c.origin, record});
  return {...r, built, grade: made, summary: {idea, group: c.group, origin: c.origin, record, keys: keys ? keys.keys / keys.buildings : 0, materials: Object.keys(PALETTE).filter((k) => used.includes(k)).map((k) => ({key: k, name: MATERIAL_NAMES[k], hex: '#' + PALETTE[k][0].map(srgb).join('')})), roomNames: built.rooms.map((q) => q.name), floors: built.levels.length, doorways: built.doors.length, stair: built.stairs.length ? '20 risers of 170 mm' : null, footprint: {width: r2(built.footprint.width), depth: r2(built.footprint.depth), height: +built.footprint.height.toFixed(1)}}, name};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = new URL('../../../assets/export/worlds/resort/', import.meta.url), check = process.argv.includes('--check'); mkdirSync(root, {recursive: true});
  const manifest = {generator: 'resort-generator.mjs', status: STATUS, keys: KEYS, assets: []};
  for (const c of COLLECTION) for (const lod of [0, 1]) {
    const r = compile(c, lod), id = c.id + (lod ? '-lod1' : ''), file = id + '.glb', path = new URL(file, root);
    if (check) { if (!Buffer.from(r.bytes).equals(readFileSync(path))) throw Error('Non-reproducible resort building: ' + file); } else writeFileSync(path, r.bytes);
    manifest.assets.push({id, concept: c.id, name: r.name, lod, file, triangles: r.triangles, drawCalls: r.drawCalls, bytes: r.bytes.length, colliders: r.built.colliders.length, doors: r.built.doors.length, rooms: r.built.rooms.length, stairs: r.built.stairs.length, ...(lod ? {} : r.summary)});
    console.log(file, r.triangles, r.drawCalls, r.bytes.length, lod ? '' : 'pieces by grade ' + r.grade);
  }
  if (!check) writeFileSync(new URL('manifest.json', root), JSON.stringify(manifest, null, 2) + '\n');
}
