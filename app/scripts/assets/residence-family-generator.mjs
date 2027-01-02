// Founding residence family: ten conceptual houses built from one modular kit.
// Project-original procedural code; deterministic; no third-party assets; no network.
// CONCEPT ONLY: these are design studies for the Black Mountain Ranch proposal, not approved
// drawings. Nothing here is surveyed, engineered or entitled (AGENTS.md hard rule 2).
//
// Conventions (docs/design/asset-canon.md): metres, +Y up, +Z = entry side (approach),
// origin at grade under the centre of the building footprint, finished floor at +0.30 m.
// Every house fits the Black Mountain twin's estate_home envelope (24 m x 15 m footprint)
// so it can replace that box in a later pass. Landscape may extend to 32 m x 26 m.
//
// Output per concept: <id>.glb (LOD0: architecture, interior, landscape) and <id>-lod1.glb
// (massing for distance and phones). One shared palette of 14 materials = at most 14 draw calls.
// Interaction data rides in node extras: entry and exit points, doors, and box colliders.
import {mkdirSync, writeFileSync, readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

import {detailedBox} from './physical-detail-geometry.mjs';

export const FLOOR = 0.3;
export const ENVELOPE = {width: 24, depth: 15, height: 8.5};
export const SITE = {width: 32, depth: 26};
export const BUDGET = {lod0: {triangles: 14000, drawCalls: 14, bytes: 1_400_000}, lod1: {triangles: 1600, drawCalls: 2, bytes: 140_000}};
// The kit is shared by other building families (village-family-generator.mjs): a concept may carry its own
// site, envelope, budget and GLB labels; residences use the defaults above, so their outputs are unchanged.
const siteOf = (c) => c.site ?? SITE, envelopeOf = (c) => c.envelope ?? ENVELOPE, budgetOf = (c) => c.budget ?? BUDGET;

// name: [base colour (linear), metallic, roughness, alpha]
export const PALETTE = {
  rammed_earth: [[0.48, 0.30, 0.17], 0, 0.95],
  limestone: [[0.62, 0.55, 0.43], 0, 0.88],
  fieldstone: [[0.36, 0.32, 0.27], 0, 0.93],
  plaster: [[0.78, 0.71, 0.60], 0, 0.9],
  timber: [[0.30, 0.17, 0.08], 0, 0.75],
  timber_light: [[0.55, 0.38, 0.22], 0, 0.7],
  glass: [[0.10, 0.17, 0.20], 0.1, 0.08, 0.45],
  roof_sod: [[0.22, 0.27, 0.10], 0, 0.97],
  roof_metal: [[0.20, 0.21, 0.20], 0.6, 0.45],
  bronze: [[0.45, 0.28, 0.11], 0.8, 0.35],
  copper: [[0.48, 0.24, 0.13], 0.85, 0.4],
  linen: [[0.74, 0.68, 0.58], 0, 0.95],
  oak_leaf: [[0.09, 0.17, 0.06], 0, 0.9],
  chaparral: [[0.25, 0.27, 0.12], 0, 0.95],
  water: [[0.04, 0.20, 0.22], 0.05, 0.1, 0.8],
};
const MASSING = new Set(['rammed_earth', 'limestone', 'fieldstone', 'timber_light', 'plaster', 'glass', 'roof_sod', 'roof_metal', 'timber', 'oak_leaf']);

// Ten concepts. Volumes: x,z centre; w (x), d (z); h wall height above floor; mat; roof;
// glass: sides that are glazed ('n','s','e','w'; s = +Z entry side). Terraces, courts and trees.
export const CONCEPTS = [
  {id: 'residence-01-oak-court', name: 'Oak Court House', idea: 'U-plan rammed-earth wings wrapped around a shaded oak courtyard; sod roofs; the court opens to the view.',
    volumes: [{x: 0, z: -5.2, w: 22, d: 4.6, h: 3.1, mat: 'rammed_earth', roof: 'sod', glass: ['s'], use: 'living'},
      {x: -8.7, z: 1.9, w: 4.6, d: 9.6, h: 3.1, mat: 'rammed_earth', roof: 'sod', glass: ['e'], use: 'bed'},
      {x: 8.7, z: 1.9, w: 4.6, d: 9.6, h: 3.1, mat: 'rammed_earth', roof: 'sod', glass: ['w'], use: 'kitchen', counter: 'e'}],
    court: {x: 0, z: 1.5, w: 12.6, d: 8.5}, trees: [[0, 1.6, 1.15], [-13.5, 10, 0.9], [13, -10.5, 0.8]], terrace: null, entry: [0, 7.2]},
  {id: 'residence-02-long-bench', name: 'Long Bench House', idea: 'One long bar laid along the contour of a bench, glazed to the south under a deep timber eave.',
    volumes: [{x: 0, z: -1.5, w: 23.5, d: 7, h: 3.2, mat: 'rammed_earth', roof: 'shed', glass: ['s'], use: 'living', overhang: 2.2}],
    terrace: {x: 0, z: 4.6, w: 20, d: 4.4, pergola: false}, trees: [[-13, -8, 1.0], [12.5, 9, 0.85]], entry: [0, 6.8]},
  {id: 'residence-03-twin-pavilions', name: 'Twin Pavilions', idea: 'A day pavilion and a night pavilion in stone, joined by a glazed breezeway that frames the hills.',
    volumes: [{x: -6.8, z: 0, w: 9.6, d: 11, h: 3.4, mat: 'limestone', roof: 'gable', glass: ['s', 'e'], use: 'living'},
      {x: 6.8, z: 0, w: 9.6, d: 11, h: 3.4, mat: 'limestone', roof: 'gable', glass: ['s'], use: 'bed'},
      {x: 0, z: 0, w: 4, d: 3.6, h: 2.8, mat: 'glass', roof: 'sod', glass: ['n', 's'], use: 'link'}],
    terrace: {x: 0, z: 7.2, w: 14, d: 3.2, pergola: true}, trees: [[0, -9.5, 1.1], [-14, 8, 0.8]], entry: [0, 8.8]},
  {id: 'residence-04-hillside-terraces', name: 'Hillside Terraces', idea: 'Two stepped volumes follow the slope; the lower roof becomes the upper terrace garden.',
    volumes: [{x: 0, z: 2.5, w: 20, d: 7, h: 3.1, mat: 'fieldstone', roof: 'sod', glass: ['s'], use: 'living'},
      {x: -2, z: -4, w: 16, d: 6.5, h: 3.0, mat: 'rammed_earth', roof: 'shed', glass: ['s'], use: 'bed', base: 1.6}],
    terrace: {x: 0, z: 7.6, w: 16, d: 3, pergola: true}, trees: [[11.5, -9, 1.0], [-13, 9.5, 0.9]], entry: [6, 9.2],
    // Outdoor limestone stair along the west end climbs to a landing and the upper wing's side door.
    stair: {vol: 1, axis: 'z', dir: -1, at: -10.85, start: 0.62, width: 1.2, from: 0, mat: 'limestone', going: 0.28, solid: true}, extraDoors: [{vol: 1, side: 'w', coord: -3.2}]},
  {id: 'residence-05-butterfly-ridge', name: 'Butterfly Ridge House', idea: 'A butterfly roof gathers winter rain into a cistern at the centre; timber frame on a stone plinth.',
    volumes: [{x: 0, z: 0, w: 22, d: 10, h: 3.3, mat: 'plaster', roof: 'butterfly', glass: ['s', 'n'], use: 'living'}],
    cistern: {x: 0, z: -7.4, r: 1.6}, terrace: {x: -4, z: 6.6, w: 12, d: 3, pergola: false}, trees: [[13, 6, 0.95], [-13, -7, 0.85]], entry: [4, 7.6]},
  {id: 'residence-06-stone-tower', name: 'Stone Tower and Wing', idea: 'A two-storey fieldstone study tower anchors a single-storey timber-and-glass living wing.',
    volumes: [{x: -7.5, z: -2.5, w: 7, d: 7, h: 6.4, mat: 'fieldstone', roof: 'sod', glass: [], use: 'study', storeys: 2, mezzanine: 2.75},
      {x: 3.5, z: 0, w: 15, d: 8, h: 3.2, mat: 'timber_light', roof: 'shed', glass: ['s', 'e'], use: 'living'}],
    terrace: {x: 4, z: 6, w: 13, d: 3.6, pergola: true}, trees: [[-12.5, 8, 1.0], [12.5, -9, 0.8]], entry: [-7.5, 3.2],
    // Interior timber stair along the tower's west wall rises through a stairwell to the upper study.
    stair: {vol: 0, axis: 'z', dir: -1, at: -10.0, start: -0.3, width: 1.1, from: 0.3, mat: 'timber', going: 0.26}},
  {id: 'residence-07-l-pergola', name: 'L-House with Pergola', idea: 'An L of rammed earth holds a west-facing terrace under a vine pergola for golden-hour dining.',
    volumes: [{x: -2, z: -4, w: 20, d: 6, h: 3.1, mat: 'rammed_earth', roof: 'gable', glass: ['s'], use: 'living'},
      {x: 8, z: 3, w: 6, d: 8.5, h: 3.1, mat: 'rammed_earth', roof: 'gable', glass: ['w'], use: 'bed'}],
    terrace: {x: -2.5, z: 3, w: 13, d: 7, pergola: true}, trees: [[-13, 8, 1.05], [0, -10.5, 0.8]], entry: [8, 7.8]},
  {id: 'residence-08-cloister', name: 'Cloister Cluster', idea: 'Three small houses around a cloister walk and a still-water basin; shared roof edge, separate lives.',
    volumes: [{x: -7.5, z: -4, w: 8, d: 6.5, h: 3.0, mat: 'plaster', roof: 'gable', glass: ['s'], use: 'living'},
      {x: 7.5, z: -4, w: 8, d: 6.5, h: 3.0, mat: 'plaster', roof: 'gable', glass: ['s'], use: 'kitchen'},
      {x: 0, z: 4.2, w: 9, d: 6, h: 3.0, mat: 'limestone', roof: 'gable', glass: ['n'], use: 'bed'}],
    basin: {x: 0, z: -2.4, w: 5, d: 2.4}, trees: [[-12.5, 8.5, 0.95], [13, 8, 0.9], [0, -10.5, 0.75]], terrace: null, entry: [-7.5, 0.6]},
  {id: 'residence-09-earth-berm', name: 'Earth-Sheltered House', idea: 'Bermed into the hill to the north; a meadow roof and a single clerestory; cool in summer, quiet in fire season.',
    volumes: [{x: 0, z: -1, w: 23, d: 9, h: 3.0, mat: 'rammed_earth', roof: 'sod', glass: ['s'], use: 'living', berm: true}],
    terrace: {x: 0, z: 5.6, w: 18, d: 2.6, pergola: false}, trees: [[-12.5, 8.5, 0.9], [13, 7.5, 1.0]], entry: [0, 7]},
  {id: 'residence-10-timber-loft', name: 'Timber Loft over Earth', idea: 'A rammed-earth ground floor carries a light timber loft with a wrap-around shaded balcony.',
    volumes: [{x: 0, z: 0, w: 16, d: 9, h: 3.0, mat: 'rammed_earth', roof: 'none', glass: ['s'], use: 'living'},
      {x: 0, z: 0, w: 13, d: 7.5, h: 2.9, mat: 'timber_light', roof: 'gable', glass: ['s', 'e', 'w'], use: 'bed', base: 3.15, balcony: true, fx: -2}],
    terrace: {x: 0, z: 6.4, w: 15, d: 3, pergola: false}, trees: [[-11.5, -6, 1.05], [11.5, 6.5, 0.9]], entry: [-3, 7.8],
    // Interior timber stair along the north side climbs east into the loft; a glazed door opens to the balcony.
    stair: {vol: 1, axis: 'x', dir: 1, at: -2.75, start: 0.8, width: 1.1, from: 0.3, mat: 'timber', going: 0.24}, extraDoors: [{vol: 1, side: 's', coord: 0}]},
];

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export class Mesh {
  constructor() { this.parts = {}; }
  tri(k, a, b, c) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
    if (!(l > 1e-9)) return;
    const q = this.parts[k] ??= {p: [], n: [], uv: [], c: []};
    const nn = n.map((x) => x / l), ax = Math.abs(nn[0]) > Math.abs(nn[1]) && Math.abs(nn[0]) > Math.abs(nn[2]) ? 0 : Math.abs(nn[1]) > Math.abs(nn[2]) ? 1 : 2;
    const shade = 0.9 + 0.1 * Math.sin((a[0] + b[1] * 1.7 + c[2]) * 3.1) ** 2;
    for (const p of [a, b, c]) {
      q.p.push(...p); q.n.push(...nn); q.c.push(shade, shade, shade, 1);
      // World-space planar UVs, 1 UV unit = 1 m, so tiling material maps line up across modules.
      q.uv.push(ax === 0 ? p[2] : p[0], ax === 1 ? p[2] : -p[1]);
    }
  }
  quad(k, a, b, c, d) { this.tri(k, a, b, c); this.tri(k, a, c, d); }
  box(k, x, y0, z, w, h, d, ang = 0) {
    const cs = Math.cos(ang), sn = Math.sin(ang), P = (a, b, c) => [x + a * cs - c * sn, y0 + b, z + a * sn + c * cs];
    const [a, b, c, e, f, g, i, j] = [P(-w / 2, 0, -d / 2), P(w / 2, 0, -d / 2), P(w / 2, h, -d / 2), P(-w / 2, h, -d / 2), P(-w / 2, 0, d / 2), P(w / 2, 0, d / 2), P(w / 2, h, d / 2), P(-w / 2, h, d / 2)];
    this.quad(k, b, a, e, c); this.quad(k, f, g, i, j); this.quad(k, a, f, j, e); this.quad(k, g, b, c, i); this.quad(k, e, j, i, c); this.quad(k, a, b, g, f);
  }
  // A straight square-section bar from a to b (handrails), s wide.
  beam(k, a, b, s) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), u = d.map((q) => q / L);
    const side = Math.abs(u[1]) < 0.9 ? [u[2], 0, -u[0]] : [1, 0, 0], sl = Math.hypot(...side), p = side.map((q) => q / sl * s / 2);
    const up = [u[1] * p[2] - u[2] * p[1], u[2] * p[0] - u[0] * p[2], u[0] * p[1] - u[1] * p[0]];
    const c = (o, i, j) => [o[0] + i * p[0] + j * up[0], o[1] + i * p[1] + j * up[1], o[2] + i * p[2] + j * up[2]];
    const ring = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (let q = 0; q < 4; q++) { const [i0, j0] = ring[q], [i1, j1] = ring[(q + 1) % 4]; this.quad(k, c(a, i0, j0), c(a, i1, j1), c(b, i1, j1), c(b, i0, j0)); }
  }
  lathe(k, x, z, prof, n = 10, sx = 1, sz = 1, rot = 0) {
    for (let i = 0; i < n; i++) {
      const a = rot + i * 2 * Math.PI / n, b = rot + (i + 1) * 2 * Math.PI / n;
      for (let j = 0; j < prof.length - 1; j++) {
        const [r, y] = prof[j], [s, h] = prof[j + 1], p = (R, Y, t) => [x + R * Math.cos(t) * sx, Y, z + R * Math.sin(t) * sz];
        this.quad(k, p(r, y, a), p(s, h, a), p(s, h, b), p(r, y, b));
      }
    }
  }
}

// A wall along one side of a volume, with openings cut as separate pieces (no booleans needed).
function wall(m, mat, x0, z0, x1, z1, y0, h, t, openings, lod) {
  const L = Math.hypot(x1 - x0, z1 - z0), ang = -Math.atan2(z1 - z0, x1 - x0), ux = (x1 - x0) / L, uz = (z1 - z0) / L;
  const at = (s) => [x0 + ux * s, z0 + uz * s];
  const piece = (s0, s1, ya, yb, k = mat, tt = t) => { if (s1 - s0 < 0.01 || yb - ya < 0.01) return; const [cx, cz] = at((s0 + s1) / 2); m.box(k, cx, ya, cz, s1 - s0, yb - ya, tt, ang); };
  // LOD1 keeps door openings (so the massing stays enterable) and fills windows.
  if (lod) openings = openings.filter((o) => o.kind === 'door');
  let s = 0;
  for (const o of openings.sort((a, b) => a.s - b.s)) {
    piece(s, o.s, y0, y0 + h);
    piece(o.s, o.s + o.w, y0, y0 + o.sill);
    piece(o.s, o.s + o.w, y0 + o.head, y0 + h);
    // Doors are drawn open: the opening is left clear and no closed leaf or handle is emitted,
    // so the rendered doorway matches the collider gap. A dynamic door leaf is a later runtime part.
    if (o.kind !== 'door' && !lod && m.craft) m.craft.window(m, mat, at(o.s + o.w / 2), y0, o, t, ang);
    else if (o.kind !== 'door' && !lod) {
      const [cx, cz] = at(o.s + o.w / 2); m.box('glass', cx, y0 + o.sill, cz, o.w, o.head - o.sill, 0.03, ang);
      m.box('timber', cx, y0 + o.sill - 0.06, cz, o.w + 0.1, 0.06, t + 0.08, ang);
      for (let k = 1; k < Math.round(o.w / 1.2); k++) { const [mx, mz] = at(o.s + k * o.w / Math.round(o.w / 1.2)); m.box('timber', mx, y0 + o.sill, mz, 0.06, o.head - o.sill, 0.1, ang); }
    }
    s = o.s + o.w;
  }
  piece(s, L, y0, y0 + h);
}

function glazedWall(m, x0, z0, x1, z1, y0, h, lod, doors = []) {
  const L = Math.hypot(x1 - x0, z1 - z0), ang = -Math.atan2(z1 - z0, x1 - x0), ux = (x1 - x0) / L, uz = (z1 - z0) / L;
  const mid = (s) => [x0 + ux * s, z0 + uz * s];
  const [cx, cz] = mid(L / 2), gt = lod ? 0.2 : 0.03, ds = [...doors].sort((a, b) => a - b);
  const pane = (s0, s1, ya, yb) => { if (s1 - s0 < 0.01 || yb - ya < 0.01) return; const [px, pz] = mid((s0 + s1) / 2); m.box('glass', px, ya, pz, s1 - s0, yb - ya, gt, ang); };
  // Open sliding doors: glass between the openings, a transom above each door head.
  let s = 0;
  for (const door of ds) {
    pane(s, door - DOOR_HALF, y0, y0 + h);
    if (h > DOOR_HEAD) pane(door - DOOR_HALF, door + DOOR_HALF, y0 + DOOR_HEAD, y0 + h);
    s = door + DOOR_HALF;
  }
  pane(s, L, y0, y0 + h);
  if (lod) return;
  const bays = Math.max(2, Math.round(L / 1.8));
  for (let k = 0; k <= bays; k++) {
    const q = Math.min(L - 0.06, Math.max(0.06, k * L / bays));
    if (ds.some((door) => Math.abs(q - door) < MULLION_CLEAR)) continue; // no mullion in a walk-through
    const [px, pz] = mid(q); m.box('timber', px, y0, pz, 0.12, h, 0.14, ang);
  }
  m.box('timber', cx, y0 + h - 0.12, cz, L, 0.12, 0.16, ang);
  for (const door of ds) for (const e of [-0.6, 0.6]) { const [fx, fz] = mid(door + e); m.box('bronze', fx, y0, fz, 0.08, DOOR_HEAD, 0.18, ang); } // bronze jambs
}
const DOOR_HALF = 0.6, DOOR_HEAD = 2.3, MULLION_CLEAR = 0.68;

function roof(m, v, y, lod, hole = null) {
  const o = v.overhang ?? (lod ? 0.6 : 1.1), W = v.w + 2 * o, D = v.d + 2 * o, x = v.x, z = v.z;
  const fascia = v.roof === 'sod' ? 'timber' : 'roof_metal';
  if (v.roof === 'none') { holedSlab(m, 'timber', x, y, z, v.w + 0.4, 0.25, v.d + 0.4, hole, true); return; }
  if (v.roof === 'sod') {
    m.box('timber', x, y, z, W, 0.22, D); m.box('roof_sod', x, y + 0.22, z, W - 0.3, 0.16, D - 0.3);
    if (!lod) for (let i = 0; i < Math.round(W * D / 14); i++) { const r = rng(hash(v.mat) + i), px = x + (r() - 0.5) * (W - 1), pz = z + (r() - 0.5) * (D - 1); m.lathe('chaparral', px, pz, [[0, y + 0.38], [0.35, y + 0.5], [0.2, y + 0.8], [0, y + 0.85]], 5); }
    return;
  }
  // Pitched roofs: the roof surface meets the outside wall plane at the wall top (y); eaves drop below.
  const rise = v.roof === 'shed' ? 1.1 : v.roof === 'butterfly' ? 0.8 : Math.min(2.4, v.d * 0.27), hd = v.d / 2;
  const hz = v.roof === 'gable' ? (zz) => y + rise * (1 - Math.abs(zz - z) / hd)
    : v.roof === 'shed' ? (zz) => y + rise * (zz - (z - hd)) / v.d // high over the glazed front: winter sun in, summer sun shaded
      : (zz) => y + rise * Math.abs(zz - z) / hd;
  const xa = x - W / 2, xb = x + W / 2, za = z - D / 2, zb = z + D / 2, t = 0.18;
  const slab = (z0, z1) => { // one plane of roof from z0 to z1, with thickness and fascia
    const p = [[xa, hz(z0), z0], [xa, hz(z1), z1], [xb, hz(z1), z1], [xb, hz(z0), z0]];
    m.quad('roof_metal', ...p.map((q) => [q[0], q[1] + t, q[2]]));
    for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4]; m.quad(fascia, a, b, [b[0], b[1] + t, b[2]], [a[0], a[1] + t, a[2]]); }
    m.quad(fascia, p[3], p[2], p[1], p[0]);
  };
  const infill = v.mat === 'glass' ? 'timber' : v.mat;
  if (v.roof === 'shed') {
    slab(za, zb);
    for (const px of [x - v.w / 2, x + v.w / 2]) m.tri(infill, [px, y, z - hd], [px, y, z + hd], [px, y + rise, z + hd]), m.tri(infill, [px, y + rise, z + hd], [px, y, z + hd], [px, y, z - hd]);
    m.box('glass', x, y, z + hd - 0.2, v.w - 0.2, rise * 0.92, lod ? 0.2 : 0.04); // clerestory under the high eave
  } else if (v.roof === 'gable') {
    slab(za, z); slab(z, zb);
    for (const px of [x - v.w / 2, x + v.w / 2]) m.tri(infill, [px, y, z - hd], [px, y + rise, z], [px, y, z + hd]), m.tri(infill, [px, y, z + hd], [px, y + rise, z], [px, y, z - hd]);
  } else { // butterfly: valley along x over the centre; clerestory glass under the high edges
    slab(za, z); slab(z, zb);
    for (const px of [x - v.w / 2, x + v.w / 2]) for (const s of [-1, 1]) m.tri(infill, [px, y, z], [px, y, z + s * hd], [px, y + rise, z + s * hd]), m.tri(infill, [px, y + rise, z + s * hd], [px, y, z + s * hd], [px, y, z]);
    for (const s of [-1, 1]) m.box('glass', x, y, z + s * (hd - 0.2), v.w - 0.2, rise, lod ? 0.2 : 0.04);
    if (!lod) for (let k = 0; k <= 8; k++) for (const s of [-1, 1]) m.box('timber', x - v.w / 2 + 0.1 + k * (v.w - 0.2) / 8, y, z + s * (hd - 0.2), 0.12, rise, 0.12);
    if (!lod) m.box('bronze', x, y - 0.3, z - hd - o + 0.15, 0.3, 0.3, 0.3);
  }
}

// Walking obstacles (furniture, trees, stairs, slabs, site features) are recorded whether or not a part is
// drawn at this LOD, so both LODs carry the same navigation data. Boxes: {min: [x, y, z], max: [x, y, z], kind}.
const r2 = (q) => +q.toFixed(2);
function obstacle(list, kind, x, y, z, w, h, d) { list.push({min: [r2(x - w / 2), r2(y), r2(z - d / 2)], max: [r2(x + w / 2), r2(y + h), r2(z + d / 2)], kind}); }
const rectOf = (v) => ({x0: v.x - v.w / 2, x1: v.x + v.w / 2, z0: v.z - v.d / 2, z1: v.z + v.d / 2});
const overlaps = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;
/** A rectangle minus a hole, as up to four rectangles. */
export function minusRect(R, H) {
  if (!H || !overlaps(R, H)) return [R];
  const out = [], hz0 = Math.max(R.z0, H.z0), hz1 = Math.min(R.z1, H.z1);
  if (H.z0 > R.z0) out.push({x0: R.x0, x1: R.x1, z0: R.z0, z1: H.z0});
  if (H.z1 < R.z1) out.push({x0: R.x0, x1: R.x1, z0: H.z1, z1: R.z1});
  if (H.x0 > R.x0) out.push({x0: R.x0, x1: H.x0, z0: hz0, z1: hz1});
  if (H.x1 < R.x1) out.push({x0: H.x1, x1: R.x1, z0: hz0, z1: hz1});
  return out.filter((q) => q.x1 - q.x0 > 0.01 && q.z1 - q.z0 > 0.01);
}
/** A horizontal slab with an optional stairwell cut out. */
function holedSlab(m, k, x, y, z, w, h, d, hole, draw, obstacles, kind) {
  for (const q of minusRect({x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2}, hole)) {
    const cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2;
    if (draw) m.box(k, cx, y, cz, q.x1 - q.x0, h, q.z1 - q.z0);
    if (obstacles) obstacle(obstacles, kind, cx, y, cz, q.x1 - q.x0, h, q.z1 - q.z0);
  }
}

function furnish(m, v, y, lo, obstacles, hole, avoid) {
  const {x, z, w, d} = v, r = rng(hash(v.use + x)), fx = x + (v.fx || 0);
  // A piece that would stand on or beside a stair rising through the room slides along x until it is clear.
  const clear = (bx, bz, bw, bd) => {
    if (!avoid) return bx;
    const away = Math.sign(bx - (avoid.x0 + avoid.x1) / 2) || 1;
    for (let k = 0; k < 16; k++) { const q = bx + away * k * 0.5, R = {x0: q - bw / 2, x1: q + bw / 2, z0: bz - bd / 2, z1: bz + bd / 2}; if (!overlaps(R, avoid)) return q; }
    return bx;
  };
  // Drawn at LOD0; anything taller than a 0.3 m step is also a walking obstacle.
  const f = (k, bx0, by, bz, bw, bh, bd) => { const bx = clear(bx0, bz, bw, bd); if (!lo && !m.craft?.piece(m, k, bx, by, bz, bw, bh, bd)) { if(k==='linen'&&bh>=.15&&Math.min(bw,bd)>=.2){const radius=Math.min(.035,bw*.10,bh*.20,bd*.10);for(const t of detailedBox(bw,bh,bd,radius,true))m.tri(k,...t.map(p=>[p[0]+bx,p[1]+by+bh/2,p[2]+bz]));}else if((k==='timber'||k==='timber_light'||k==='limestone')&&bh>=.25&&Math.min(bw,bd)>=.2){const radius=Math.min(k==='limestone'?.012:.008,bw*.04,bh*.04,bd*.04);for(const t of detailedBox(bw,bh,bd,radius))m.tri(k,...t.map(p=>[p[0]+bx,p[1]+by+bh/2,p[2]+bz]));}else m.box(k, bx, by, bz, bw, bh, bd); } if (bh > 0.3) obstacle(obstacles, 'furniture', bx, by, bz, bw, bh, bd); };
  // finished floor; `floorLift` lifts it clear of a coplanar balcony slab (village studios; residences keep 0)
  holedSlab(m, 'limestone', x, y - 0.06 + (v.floorLift || 0), z, w - 0.5, 0.06, d - 0.5, hole, !lo);
  if (v.use === 'living' || v.use === 'study') {
    const sx = fx - w * 0.15;
    f('linen', sx, y, z + 0.4, Math.min(3, w * 0.3), 0.42, 0.95); f('linen', sx, y, z + 0.82, Math.min(3, w * 0.3), 0.8, 0.22);
    f('timber', sx, y, z - 0.8, 1.4, 0.38, 0.7); f('linen', sx, y - 0.01, z - 0.4, 3.2, 0.015, 2.4);
    f('timber', fx + w * 0.2, y, z, 2.4, 0.75, 1); for (const s of [-1, 1]) for (const t of [-0.8, 0, 0.8]) f('timber_light', fx + w * 0.2 + t, y, z + s * 0.8, 0.45, 0.45, 0.45);
    f('fieldstone', x + w / 2 - 0.9, y, z - d / 2 + 0.9, 1.4, 2.6, 0.7); // hearth
  } else if (v.use === 'bed') {
    f('timber', fx, y, z - d * 0.15, 2, 0.35, 2.2); f('linen', fx, y + 0.35, z - d * 0.15, 1.9, 0.2, 2.1); f('timber', fx, y, z - d * 0.15 - 1.15, 2.1, 1, 0.1);
    for (const s of [-1.3, 1.3]) f('timber_light', fx + s, y, z - d * 0.15 - 0.8, 0.5, 0.5, 0.45);
  } else if (v.use === 'kitchen') {
    f('limestone', fx, y, z, Math.min(3, w - 1.5), 0.92, 1);
    if (v.counter === 'e') f('timber', x + w / 2 - 0.55, y, z, 0.6, 0.92, d - 2.4); // along the outer wall, clear of the hall door
    else f('timber', fx, y, z - d / 2 + 0.55, w - 1, 0.92, 0.6);
    f('timber', fx, y, z + 2, 2.6, 0.76, 1); for (const s of [-0.9, 0, 0.9]) for (const t of [-0.75, 0.75]) f('timber_light', fx + s, y, z + 2 + t, 0.42, 0.45, 0.42);
  } else if (v.use === 'stand') { // produce counter along the back wall, crates at both ends
    f('limestone', x, y, z - d / 2 + 0.75, w - 2.4, 0.9, 0.6);
    for (const s of [-1, 1]) for (const t of [0, 0.55]) f('timber_light', x + s * (w / 2 - 0.75), y, z - d / 2 + 0.8 + t * 1.2, 0.6, 0.4 + t * 0.4, 0.5);
  } else if (v.use === 'commons') { // two long tables with benches, a hearth on the back wall
    for (const s of [-1, 1]) { const tx = x + s * w * 0.22; f('timber', tx, y, z + 0.6, 1.0, 0.75, Math.min(5, d - 4.2)); for (const t of [-1, 1]) f('timber_light', tx + t * 0.8, y, z + 0.6, 0.35, 0.45, Math.min(5, d - 4.2)); }
    f('fieldstone', x, y, z - d / 2 + 0.75, 2.2, 2.8, 0.8);
  } else if (v.use === 'visitor') { // welcome desk, a model table for the proposal, a bench under the window
    f('limestone', x + w * 0.18, y, z - d * 0.18, 2.6, 1.0, 0.8);
    f('timber', x - w * 0.2, y, z - 0.4, 2.0, 0.85, 1.3);
    f('timber_light', x - w * 0.2, y, z + d / 2 - 0.7, 2.8, 0.45, 0.45);
  } else if (v.use === 'shop' || v.use === 'cafe' || v.use === 'gallery') {
    f('timber', x + w * 0.15, y, z - d / 2 + 1.4, 2.2, 0.95, 0.7); // counter
    if (v.use === 'shop') for (const s of [-1, 1]) f('timber_light', x + s * (w / 2 - 0.45), y, z - 0.6, 0.4, 1.8, d * 0.45); // shelves on both side walls
    if (v.use === 'cafe') for (const [dx, dz] of [[-1.6, 1.4], [0.9, 1.9], [-1.4, -0.8]]) { f('timber', x + dx, y, z + dz, 0.8, 0.75, 0.8); for (const t of [-0.7, 0.7]) f('timber_light', x + dx + t, y, z + dz, 0.38, 0.45, 0.38); }
    if (v.use === 'gallery') { for (const [dx, dz] of [[-2, -1], [2, -1], [-2, 1.6], [2, 1.6]]) f('limestone', x + dx, y, z + dz, 0.6, 1.0, 0.6); f('timber_light', x, y, z + 0.3, 2.0, 0.45, 0.45); }
  } else if (v.use === 'studio') { // makers' studios: work tables on linen rugs in the front half, shelves on the back wall
    for (const [k, t] of [-0.36, -0.12, 0.12, 0.36].entries()) {
      const tx = x + t * w, tz = z + (k % 2 ? 1.0 : 2.1);
      f('linen', tx, y - 0.01, tz, 3.2, 0.015, 2.2); f('timber', tx, y, tz, 2.0, 0.8, 0.9); f('timber_light', tx + 1.25, y, tz, 0.42, 0.45, 0.42);
    }
    for (const s of [-1, 1]) f('timber_light', x + s * w * 0.34, y, z - d / 2 + 0.45, 3.2, 1.8, 0.4);
  }
  if (r() > 0.2 && v.use !== 'link') {
    const pz = z + d / 2 - 0.8, px = clear(x - w / 2 + 0.7, pz, 0.6, 0.6);
    if (!lo) m.lathe('fieldstone', px, pz, [[0.2, y], [0.28, y + 0.4], [0.2, y + 0.55]], 8), m.lathe('oak_leaf', px, pz, [[0, y + 0.5], [0.4, y + 0.8], [0.25, y + 1.3], [0, y + 1.4]], 7);
    obstacle(obstacles, 'furniture', px, y, pz, 0.6, 1.4, 0.6);
  }
}

// Coast live oak (Quercus agrifolia) and western sycamore read: wide low crown, leaning trunk.
function oak(m, x, z, s, lod, seed) {
  const r = rng(seed);
  // Trunk flares at the root and forks into two leaning limbs under the crown.
  m.lathe('timber', x, z, [[0.42 * s, 0], [0.3 * s, 0.5 * s], [0.26 * s, 1.9 * s]], lod ? 5 : 8);
  if (!lod) for (let i = 0; i < 2; i++) { const a = r() * 6.28, dx = Math.cos(a) * 0.9 * s, dz = Math.sin(a) * 0.9 * s; const b = [x, 1.8 * s, z], t = [x + dx, 3.3 * s, z + dz], w = 0.14 * s, side = [-Math.sin(a) * w, 0, Math.cos(a) * w];
    m.quad('timber', [b[0] - side[0], b[1], b[2] - side[2]], [b[0] + side[0], b[1], b[2] + side[2]], [t[0] + side[0], t[1], t[2] + side[2]], [t[0] - side[0], t[1], t[2] - side[2]]);
    m.quad('timber', [b[0] + side[0], b[1], b[2] + side[2]], [b[0] - side[0], b[1], b[2] - side[2]], [t[0] - side[0], t[1], t[2] - side[2]], [t[0] + side[0], t[1], t[2] + side[2]]); }
  const lobes = lod ? 1 : 5; // LOD1: one crown lobe keeps the doorways open within a fifth of LOD0
  for (let i = 0; i < lobes; i++) {
    const a = i * 6.28 / lobes + r(), d = i === 0 ? 0 : (1.6 + r() * 1.6) * s, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, R = (2.4 + r() * 1.2) * s, y = (3.2 + r() * 1.2) * s;
    m.lathe('oak_leaf', px, pz, [[0, y - 0.9 * s], [R * (lod ? 0.7 : 0.55), y - 0.5 * s], [R * (lod ? 1.25 : 1), y + 0.2 * s], [R * (lod ? 0.95 : 0.75), y + 1.3 * s], [0, y + 1.9 * s]], lod ? 6 : 9, 1, 0.85 + r() * 0.3, r());
  }
}

// What is planted is also written down (kind, place, size), and which vertices draw it, so a view with its own living
// plants can grow real ones in the same places and leave these simple shapes out (Living Earth does).
const PLANTED = ['timber', 'oak_leaf', 'chaparral'];
function landscape(m, c, lod, obstacles) {
  const r = rng(hash(c.id)), count = (k) => (m.parts[k]?.p.length ?? 0) / 3, from = PLANTED.map(count), plants = [];
  const q = rng(hash(c.id)); // the same drifts for both levels of detail; only the near model draws them
  for (let i = 0; i < 34; i++) {
    const a = q() * 6.28, ring = 0.5 + q() * 0.5, px = Math.cos(a) * siteOf(c).width / 2 * ring, pz = Math.sin(a) * siteOf(c).depth / 2 * ring;
    if (Math.abs(px) < envelopeOf(c).width / 2 + 1 && Math.abs(pz) < envelopeOf(c).depth / 2 + 1) continue;
    const s = 0.5 + q() * 0.6, sage = q() > 0.4; q(); plants.push([sage ? 'sage' : 'shrub', px, pz, s]);
  }
  for (const [x, z, s] of c.trees) plants.push(['oak', x, z, s]);
  // Native planting: chaparral and sage drifts kept 9 m from walls (defensible space zone 1 is conceptual).
  if (!lod) for (let i = 0; i < 34; i++) {
    const a = r() * 6.28, ring = 0.5 + r() * 0.5, px = Math.cos(a) * siteOf(c).width / 2 * ring, pz = Math.sin(a) * siteOf(c).depth / 2 * ring;
    if (Math.abs(px) < envelopeOf(c).width / 2 + 1 && Math.abs(pz) < envelopeOf(c).depth / 2 + 1) continue;
    const s = 0.5 + r() * 0.6; m.lathe(r() > 0.4 ? 'chaparral' : 'oak_leaf', px, pz, [[0, 0], [0.9 * s, 0.35 * s], [0.6 * s, 0.9 * s], [0, 1.1 * s]], 6, 1, 0.8, r());
  }
  for (const [i, [x, z, s]] of c.trees.entries()) {
    oak(m, x, z, s, lod, hash(c.id) + i);
    obstacle(obstacles, 'tree', x, 0, z, 1.0 * s, 2.2 * s, 1.0 * s); // root flare and trunk; the crown starts above 2.6 m
  }
  m.planted = {plants, ranges: Object.fromEntries(PLANTED.map((k, i) => [k, [from[i], count(k) - from[i]]]))};
  // Arrival path to the entry: stepping stones of local limestone.
  if (!lod) { const [ex, ez] = c.entry; for (let k = 0; k < 6; k++) { const t = k / 6; m.box('limestone', ex * (1 - t * 0.2), 0, ez + 0.9 + k * 0.8 * ((siteOf(c).depth / 2 - ez) / 4.8), 1.2, 0.08, 0.6); } }
  // A tree standing on the walk from the arrival point to the front door is kept: the stone path
  // parts and passes it on both sides at a 2 m radius, then rejoins in front of the door (Oak Court).
  const door = [c.entry[0], 0, entryVolumeOf(c).z + entryVolumeOf(c).d / 2];
  for (const [x, z, s] of c.trees) {
    const t = (z - c.entry[1]) / (door[2] - c.entry[1]);
    if (t <= 0 || t >= 1 || Math.abs(x - c.entry[0]) > 1.2) continue;
    const R = 2.0 * Math.max(1, s);
    if (!lod) for (const side of [-1, 1]) for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI; m.box('limestone', x + side * R * Math.sin(a), 0, z + R * Math.cos(a), 0.7, 0.07, 0.5); }
    if (!lod) m.box('limestone', c.entry[0], 0, door[2] + 0.9, 1.2, 0.07, 0.6);
  }
}

// Fixed site features that block walking: court planters, basin, cistern, pergola posts and planters, terrace table.
// Where the arrival walk from the entry marker to the front door crosses a terrace, the pergola leaves out the post
// on that line and the dining table stands to one side, so the way in is clear (architectural adjustment, V29).
function crossesArrival(c, T) { const front = entryVolumeOf(c), doorZ = front.z + front.d / 2; return T.z + T.d / 2 > doorZ && T.z - T.d / 2 < c.entry[1] && Math.abs(T.x - c.entry[0]) < T.w / 2; }
const tableOff = (c, T) => crossesArrival(c, T) && Math.abs(T.x - c.entry[0]) < 2.5;
const tableX = (c, T) => (tableOff(c, T) ? T.x - T.w * 0.3 : T.x), tableZ = (c, T) => (tableOff(c, T) ? T.z + T.d / 2 - 0.9 : T.z);
const postGap = (c, T, px) => crossesArrival(c, T) && Math.abs(px - c.entry[0]) < 1.0;
function siteObstacles(c, obstacles) {
  if (c.court) for (const [dx, dz] of [[-4, -2.5], [4, -2.5], [-4, 2.5], [4, 2.5]]) obstacle(obstacles, 'planter', c.court.x + dx, 0, c.court.z + dz, 1.0, 0.5, 1.0);
  if (c.basin) obstacle(obstacles, 'water', c.basin.x, 0, c.basin.z, c.basin.w, 0.45, c.basin.d);
  if (c.cistern) obstacle(obstacles, 'cistern', c.cistern.x, 0, c.cistern.z, 2 * c.cistern.r, 2.5, 2 * c.cistern.r);
  const T = c.terrace;
  if (T) {
    if (T.pergola) {
      for (const sx of [-1, 1]) for (let k = 0; k <= Math.round(T.w / 3.5); k++) { const px = T.x - T.w / 2 + 0.2 + k * (T.w - 0.4) / Math.round(T.w / 3.5); if (!postGap(c, T, px)) obstacle(obstacles, 'post', px, FLOOR, T.z + sx * (T.d / 2 - 0.2), 0.18, 2.7, 0.18); }
      for (let k = 0; k < 4; k++) obstacle(obstacles, 'planter', T.x - T.w / 2 + 0.6 + k * (T.w - 1.2) / 3, 0, T.z + T.d / 2 - 0.2, 0.7, FLOOR + 0.25, 0.7);
    }
    const tx = tableX(c, T), tz = tableZ(c, T); obstacle(obstacles, 'furniture', tx, FLOOR, tz, 2.8, 0.75, 1); for (const s of [-1, 1]) obstacle(obstacles, 'furniture', tx + s * 1.9, FLOOR, tz, 0.5, 0.45, 0.5);
  }
}

// ---- Doors, stairs, floors and rooms: continuous navigation through every house ----
const DOOR_W = 1.2, NORMAL = {s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0]}, OPP = {s: 'n', n: 's', e: 'w', w: 'e'};
const ROOM = {living: 'Living hall', bed: 'Bedroom wing', kitchen: 'Kitchen and table', study: 'Study', link: 'Glazed breezeway',
  stand: 'Farm stand', commons: 'Commons hall', visitor: 'Visitor centre', shop: 'Village shop', cafe: 'Café and bakery', gallery: 'Makers gallery', studio: 'Upper studios'};
function entryVolumeOf(c) {
  const front = c.volumes.filter((v) => !v.base && Math.abs(c.entry[0] - v.x) <= v.w / 2 - 0.8).sort((a, b) => (b.z + b.d / 2) - (a.z + a.d / 2))[0];
  if (!front) throw Error(`${c.id}: no ground-floor volume in line with the entry`);
  return front;
}
/** The face of a volume on one side: the line it lies on (`at`), its extent (`a`..`b`) and the axis it runs along. */
function face(v, side) {
  const r = rectOf(v);
  return side === 's' ? {at: r.z1, a: r.x0, b: r.x1} : side === 'n' ? {at: r.z0, a: r.x0, b: r.x1} : side === 'e' ? {at: r.x1, a: r.z0, b: r.z1} : {at: r.x0, a: r.z0, b: r.z1};
}
/** Distance along a wall from its start vertex (see `sides` in buildResidence) to a coordinate on the face. */
function sOf(v, side, coord) { const r = rectOf(v); return side === 's' ? coord - r.x0 : side === 'n' ? r.x1 - coord : side === 'e' ? r.z1 - coord : coord - r.z0; }
const floorOf = (v) => FLOOR + (v.base || 0);
// Height of a two-storey volume's upper floor above its ground floor (V29: the tower's study floor sits at
// 2.75 m so its stair has a clear foot and a full landing inside the 7 m tower; 2.45 m clear below the slab).
const upperOf = (v) => v.mezzanine ?? v.h / 2 + 0.15;

/** Resolves a concept's stair into world coordinates: run, risers, its rectangle and both ends. */
export function stairOf(c) {
  const S = c.stair; if (!S) return null;
  const v = c.volumes[S.vol], toY = v.storeys === 2 ? floorOf(v) + upperOf(v) : floorOf(v);
  const rise = toY - S.from, n = Math.ceil(rise / 0.18 - 1e-9), riser = rise / n, run = n * S.going, end = S.start + S.dir * run;
  const a0 = Math.min(S.start, end), a1 = Math.max(S.start, end), hw = S.width / 2;
  const rect = S.axis === 'z' ? {x0: S.at - hw, x1: S.at + hw, z0: a0, z1: a1} : {x0: a0, x1: a1, z0: S.at - hw, z1: S.at + hw};
  const P = (along, y, across = 0) => S.axis === 'z' ? [S.at + across, y, along] : [along, y, S.at + across];
  return {...S, v, toY, n, riser, run, end, rect, P, bottom: P(S.start, S.from), top: P(end, toY)};
}

function drawStair(m, st, lo, obstacles) {
  const {n, riser, going, P, width, axis, dir, from, toY, start, end} = st, mat = st.mat;
  const box = (k, along, y, across, len, h, wid) => axis === 'z' ? m.box(k, st.at + across, y, along, wid, h, len) : m.box(k, along, y, st.at + across, len, h, wid);
  if (lo) { // LOD1: one stepped ramp of three blocks
    for (let i = 0; i < 3; i++) box(mat, start + dir * (i + 0.5) * st.run / 3, from, 0, st.run / 3, (i + 1) * (toY - from) / 3, width);
  } else {
    for (let i = 0; i < n; i++) box(mat, start + dir * (i + 0.5) * going, from, 0, going, (i + 1) * riser, width);
    for (const side of [-1, 1]) { // bronze handrails on timber posts, 0.9 m above the nosings
      const off = side * (width / 2 + 0.04);
      m.beam('bronze', P(start, from + 0.9, off), P(end, toY + 0.9, off), 0.05);
      for (let k = 0; k <= 4; k++) { const a = start + dir * k * st.run / 4, y = from + k * (toY - from) / 4; box('timber', a, y, off, 0.05, 0.9, 0.05); }
    }
  }
  // Rails close the sides above the first step (no stepping on mid-flight); a cap closes the high end below.
  const t0 = Math.min(0.3, 0.25 / (toY - from));
  for (const side of [-1, 1]) {
    const off = side * (width / 2 + 0.04), a = start + dir * t0 * st.run, len = (1 - t0) * st.run;
    const [cx, , cz] = P(a + dir * len / 2, 0, off);
    obstacle(obstacles, 'rail', cx, from, cz, axis === 'z' ? 0.06 : len, toY + 1.0 - from, axis === 'z' ? len : 0.06);
  }
  const [ex, , ez] = P(end + dir * 0.05, 0);
  obstacle(obstacles, 'stair-end', ex, from, ez, axis === 'z' ? width : 0.1, toY - 0.3 - from, axis === 'z' ? 0.1 : width);
  if (st.solid) { // an outdoor landing block at the head of the stair
    const [lx, , lz] = P(end + dir * 0.7, 0), lw = width + 0.3;
    m.box(mat, lx, 0, lz, axis === 'z' ? lw : 1.4, toY, axis === 'z' ? 1.4 : lw);
    obstacle(obstacles, 'landing', lx, 0, lz, axis === 'z' ? lw : 1.4, toY, axis === 'z' ? 1.4 : lw);
  }
}

/** Plans every doorway: the front door, doors through shared walls, court and terrace doors, a door for
 * any house of a cluster that would otherwise be sealed, and doors named in the concept. */
export function planDoors(c, obstacles = []) {
  const vols = c.volumes, front = entryVolumeOf(c), doors = [];
  const at = (vi, side, coord) => { const v = vols[vi], f = face(v, side), y = floorOf(v), nn = NORMAL[side];
    return side === 's' || side === 'n' ? [coord, y, f.at] : [f.at, y, coord]; };
  const add = (vi, side, coord, interaction, walls = [[vi, side]]) => {
    const d = {name: `${c.id}-door-${doors.length}`, vol: vi, side, coord, walls, interaction, normal: NORMAL[side], position: at(vi, side, coord)};
    doors.push(d); return d;
  };
  const sameSide = (vi, side, coord, gap) => doors.some((d) => d.walls.some(([a, s]) => a === vi && s === side) && Math.abs(d.coord - coord) < gap);
  // A door spot is clear when 0.9 m and 1.3 m in front of it and behind it no obstacle stands within a body width.
  const clearAt = (p, nn) => [0.9, -0.9, 1.3, -1.3].every((k) => { const q = [p[0] + nn[0] * k, p[2] + nn[1] * k];
    return !obstacles.some((b) => b.max[1] > p[1] + 0.25 && b.min[1] < p[1] + 1.9 && q[0] > b.min[0] - 0.45 && q[0] < b.max[0] + 0.45 && q[1] > b.min[2] - 0.45 && q[1] < b.max[2] + 0.45); });
  const place = (vi, side, want, lo, hi) => {
    for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6]) {
      const coord = want + k * 0.5;
      if (coord < lo || coord > hi) continue;
      if (clearAt(at(vi, side, coord), NORMAL[side])) return coord;
    }
    return want;
  };
  const fi = vols.indexOf(front);
  const entry = add(fi, 's', c.entry[0], 'enter');
  entry.name = `${c.id}-door`;
  // Shared walls between volumes on the same floor: one opening through both walls.
  for (let i = 0; i < vols.length; i++) for (let j = 0; j < vols.length; j++) {
    if (i === j || (vols[i].base || 0) !== (vols[j].base || 0)) continue;
    for (const side of ['s', 'e']) {
      const A = face(vols[i], side), B = face(vols[j], OPP[side]);
      if (Math.abs(A.at - B.at) > 0.5) continue;
      const lo = Math.max(A.a, B.a), hi = Math.min(A.b, B.b);
      if (hi - lo < DOOR_W + 0.8) continue;
      const coord = place(i, side, (lo + hi) / 2, lo + 0.9, hi - 0.9);
      add(i, side, coord, 'pass', [[i, side], [j, OPP[side]]]);
    }
  }
  // Courts and terraces: a door from every ground room whose face borders the outdoor room.
  for (const area of [c.court, c.terrace].filter(Boolean)) {
    const A = {x0: area.x - area.w / 2, x1: area.x + area.w / 2, z0: area.z - area.d / 2, z1: area.z + area.d / 2};
    vols.forEach((v, vi) => {
      if (v.base) return;
      for (const side of ['s', 'n', 'e', 'w']) {
        const f = face(v, side), edge = {s: A.z0, n: A.z1, e: A.x0, w: A.x1}[side];
        const beyond = side === 's' ? area.z > f.at : side === 'n' ? area.z < f.at : side === 'e' ? area.x > f.at : area.x < f.at;
        if (!beyond || Math.abs(edge - f.at) > 0.6) continue;
        const [aa, ab] = side === 's' || side === 'n' ? [A.x0, A.x1] : [A.z0, A.z1], lo = Math.max(f.a, aa) + 0.9, hi = Math.min(f.b, ab) - 0.9;
        if (hi - lo < 0.2) continue;
        const coord = place(vi, side, (lo + hi) / 2, lo, hi);
        if (!sameSide(vi, side, coord, 3)) add(vi, side, coord, 'outside');
      }
    });
  }
  for (const e of c.extraDoors || []) add(e.vol, e.side, e.coord, e.interaction ?? 'pass');
  // Any ground room still unconnected (a cluster of separate houses) gets its own outside door.
  const group = new Set([fi]);
  for (let grew = true; grew;) { grew = false; for (const d of doors) if (d.walls.length === 2) { const [a, b] = d.walls.map((w) => w[0]); if (group.has(a) !== group.has(b)) { group.add(a); group.add(b); grew = true; } } }
  vols.forEach((v, vi) => {
    if (v.base || group.has(vi) || doors.some((d) => d.vol === vi)) return;
    const side = (v.glass || []).find((s) => ['s', 'n', 'e', 'w'].includes(s)) || 's', f = face(v, side);
    add(vi, side, place(vi, side, (f.a + f.b) / 2, f.a + 0.9, f.b - 0.9), 'outside');
  });
  return doors;
}

/** A standing spot for the body (0.35 m radius) inside `rect` at floor `y`, as near `want` as possible. */
function freeSpot(rect, y, want, blockers) {
  const ok = (x, z) => x > rect.x0 + 0.5 && x < rect.x1 - 0.5 && z > rect.z0 + 0.5 && z < rect.z1 - 0.5 &&
    !blockers.some((b) => b.max[1] > y + 0.25 && b.min[1] < y + 1.9 && x > b.min[0] - 0.4 && x < b.max[0] + 0.4 && z > b.min[2] - 0.4 && z < b.max[2] + 0.4);
  for (let r = 0; r < 8; r += 0.25) for (let k = 0; k < Math.max(1, Math.round(r * 8)); k++) {
    const a = k / Math.max(1, Math.round(r * 8)) * 2 * Math.PI, x = want[0] + r * Math.cos(a), z = want[1] + r * Math.sin(a);
    if (ok(x, z)) return [r2(x), y, r2(z)];
  }
  return null;
}

export function buildResidence(c, lod = 0) {
  const m = new Mesh(), lo = lod > 0; m.craft = lo ? undefined : c.craft; // a family may bring its own way of building, for the near model only
  const colliders = [], obstacles = [];
  const st = stairOf(c), hole = st ? st.rect : null;
  // Furniture and site features first: doors are placed where their approach is clear of them.
  // The ground room a stair rises through keeps its furniture 0.8 m clear of the stair.
  const stairRoom = st && c.volumes.find((v) => !v.base && overlaps(rectOf(v), st.rect)), avoid = st && {x0: st.rect.x0 - 0.8, x1: st.rect.x1 + 0.8, z0: st.rect.z0 - 0.8, z1: st.rect.z1 + 0.8};
  for (const v of c.volumes) if (v.use !== 'link') furnish(m, v, floorOf(v), lo, obstacles, st && v === st.v && v.base ? hole : null, v === stairRoom ? avoid : null);
  siteObstacles(c, obstacles);
  const doors = planDoors(c, obstacles);
  if (st) drawStair(m, st, lo, obstacles);
  c.volumes.forEach((v, vi) => {
    const base = floorOf(v), H = v.h;
    // Plinth / foundation of fieldstone, with a step-free threshold at the entry.
    if (!v.base) m.box(v.mat === 'limestone' ? 'limestone' : 'fieldstone', v.x, 0, v.z, v.w + 0.3, FLOOR, v.d + 0.3);
    else if (!v.balcony) { // a raised wing stands on a fieldstone terrace wall, not on air
      m.box('fieldstone', v.x, 0, v.z, v.w + 0.3, base, v.d + 0.3);
      obstacle(obstacles, 'plinth', v.x, 0, v.z, v.w + 0.3, base, v.d + 0.3);
    }
    if (v.berm) { // earth banked against the north wall and both ends, meeting the meadow roof
      const top = base + H, xa = v.x - v.w / 2 - 0.2, xb = v.x + v.w / 2 + 0.2, za = v.z - v.d / 2 - 0.2, zf = v.z + v.d / 2 - 1.5;
      m.quad('roof_sod', [xa, top, za], [xb, top, za], [xb + 3, 0, za - 3.5], [xa - 3, 0, za - 3.5]);
      for (const [x0, s] of [[xa, -1], [xb, 1]]) { m.quad('roof_sod', [x0, top, zf], [x0, top, za], [x0 + s * 3, 0, za - 3.5], [x0 + s * 3.5, 0, zf]); m.tri('roof_sod', [xa === x0 ? xa - 3 : xb + 3, 0, za - 3.5], [x0, top, za], [x0 + s * 3, 0, za - 3.5]); }
    }
    const xa = v.x - v.w / 2, xb = v.x + v.w / 2, za = v.z - v.d / 2, zb = v.z + v.d / 2, t = v.mat === 'glass' ? 0.12 : 0.45;
    const sides = {s: [xa, zb, xb, zb], n: [xb, za, xa, za], e: [xb, zb, xb, za], w: [xa, za, xa, zb]};
    for (const [side, [x0, z0, x1, z1]] of Object.entries(sides)) {
      const len = Math.hypot(x1 - x0, z1 - z0), glazed = (v.glass || []).includes(side);
      const inset = t / 2, nx = side === 'e' ? -inset : side === 'w' ? inset : 0, nz = side === 's' ? -inset : side === 'n' ? inset : 0;
      const here = doors.filter((d) => d.walls.some(([a, s]) => a === vi && s === side)).map((d) => d.coord);
      if (glazed) glazedWall(m, x0 + nx, z0 + nz, x1 + nx, z1 + nz, base, H, lo, here.map((q) => sOf(v, side, q)));
      else if (v.berm && side !== 's') m.box('rammed_earth', (x0 + x1) / 2 + nx, base, (z0 + z1) / 2 + nz, side === 'n' ? len : t, H, side === 'n' ? t : len);
      else {
        const ops = here.map((q) => ({s: sOf(v, side, q) - DOOR_W / 2, w: DOOR_W, sill: 0, head: 2.3, kind: 'door'}));
        const nWin = Math.floor(len / 4.2);
        for (let k = 0; k < nWin; k++) { const s = (k + 0.5) * len / nWin - 0.7; if (ops.some((o) => Math.abs(o.s - s) < 2)) continue; ops.push({s, w: 1.4, sill: 0.9, head: 2.4, kind: 'window'}); }
        wall(m, v.mat === 'glass' ? 'timber' : v.mat, x0 + nx, z0 + nz, x1 + nx, z1 + nz, base, H, t, ops.filter((o) => o.kind === 'door' || (o.s > 0.3 && o.s + o.w < len - 0.3)), lo);
      }
      { // collider = the wall's own box: walls sit inside the footprint edge, t thick; each doorway stays open
        const lw = [Math.min(x0, x1), v.base ? base : 0, Math.min(z0, z1)], hi = [Math.max(x0, x1), base + H, Math.max(z0, z1)], tt = glazed ? 0.15 : t;
        if (side === 's') lw[2] -= tt; else if (side === 'n') hi[2] += tt; else if (side === 'e') lw[0] -= tt; else hi[0] += tt;
        const kind = glazed ? 'glass' : 'wall', ax = side === 's' || side === 'n' ? 0 : 2;
        let from = lw[ax];
        for (const q of [...here].sort((a, b) => a - b)) {
          const a = lw.slice(), b = hi.slice(); a[ax] = from; b[ax] = q - DOOR_W / 2;
          if (b[ax] - a[ax] > 0.01) colliders.push({min: a.map(r2), max: b.map(r2), kind});
          from = q + DOOR_W / 2;
        }
        const a = lw.slice(); a[ax] = from;
        if (hi[ax] - a[ax] > 0.01) colliders.push({min: a.map(r2), max: hi.map(r2), kind});
      }
    }
    if (v.storeys === 2) holedSlab(m, 'timber', v.x, base + upperOf(v) - 0.3, v.z, v.w - 0.9, 0.3, v.d - 0.9, v === st?.v ? hole : null, !lo, obstacles, 'slab');
    if (v.balcony) {
      holedSlab(m, 'timber', v.x, base - 0.25, v.z, v.w + 3, 0.25, v.d + 3, hole, true, obstacles, 'slab');
      if (!lo) for (let k = 0; k < 16; k++) { const a = k / 16 * 6.28; const px = v.x + Math.max(-1, Math.min(1, Math.cos(a) * 1.5)) * (v.w + 2.8) / 2, pz = v.z + Math.max(-1, Math.min(1, Math.sin(a) * 1.5)) * (v.d + 2.8) / 2; m.box('timber', px, base, pz, 0.1, 1.05, 0.1); }
      for (const [px, pz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        if (!lo) m.box('timber', v.x + px * (v.w + 2.8) / 2, FLOOR, v.z + pz * (v.d + 2.8) / 2, 0.22, base - FLOOR - 0.25, 0.22);
        obstacle(obstacles, 'post', v.x + px * (v.w + 2.8) / 2, FLOOR, v.z + pz * (v.d + 2.8) / 2, 0.22, base - FLOOR - 0.25, 0.22);
      }
    }
    roof(m, v, base + H, lo, st && st.v.base && st.v.balcony ? hole : null); m.craft?.volume(m, v, base, base + H);
  });
  if (c.terrace) {
    const T = c.terrace; m.box('limestone', T.x, 0, T.z, T.w, FLOOR - 0.02, T.d);
    if (T.pergola) {
      for (const sx of [-1, 1]) for (let k = 0; k <= Math.round(T.w / 3.5); k++) { const px = T.x - T.w / 2 + 0.2 + k * (T.w - 0.4) / Math.round(T.w / 3.5); if (!postGap(c, T, px)) m.box('timber', px, FLOOR, T.z + sx * (T.d / 2 - 0.2), 0.18, 2.7, 0.18); }
      for (const sx of [-1, 1]) m.box('timber', T.x, FLOOR + 2.7, T.z + sx * (T.d / 2 - 0.2), T.w, 0.22, 0.2);
      if (!lo) for (let k = 0; k < Math.round(T.w / 0.6); k++) m.box('timber_light', T.x - T.w / 2 + 0.3 + k * 0.6, FLOOR + 2.92, T.z, 0.07, 0.12, T.d + 0.4);
      // Grape and native wild-grape (Vitis californica) canopy draped along the beams, rooted in planters.
      if (!lo) for (let k = 0; k < 4; k++) { const px = T.x - T.w / 2 + 0.6 + k * (T.w - 1.2) / 3, pz = T.z + T.d / 2 - 0.2; m.box('fieldstone', px, 0, pz, 0.7, FLOOR + 0.25, 0.7); m.box('timber', px, FLOOR + 0.25, pz, 0.07, 2.5, 0.07); m.lathe('oak_leaf', px, T.z, [[0, FLOOR + 2.75], [1.3, FLOOR + 2.85], [0.9, FLOOR + 3.25], [0, FLOOR + 3.35]], 6, 1, T.d / 2.2); }
    }
    if (!lo) { const tx = tableX(c, T), tz = tableZ(c, T); m.box('timber', tx, FLOOR, tz, 2.8, 0.75, 1); for (const s of [-1, 1]) m.box('timber_light', tx + s * 1.9, FLOOR, tz, 0.5, 0.45, 0.5); }
  }
  if (c.court) { const C = c.court; m.box('fieldstone', C.x, 0, C.z, C.w, 0.12, C.d); if (!lo) for (const [dx, dz] of [[-4, -2.5], [4, -2.5], [-4, 2.5], [4, 2.5]]) m.lathe('fieldstone', C.x + dx, C.z + dz, [[0.5, 0.12], [0.5, 0.5], [0.3, 0.5]], 8); }
  if (c.basin) { const B = c.basin; m.box('limestone', B.x, 0, B.z, B.w, 0.45, B.d); m.box('water', B.x, 0.3, B.z, B.w - 0.4, 0.12, B.d - 0.4); }
  if (c.cistern) { const C = c.cistern; m.lathe('fieldstone', C.x, C.z, [[C.r, 0], [C.r, 2.4], [C.r - 0.2, 2.4], [0, 2.5]], lo ? 8 : 16); }
  landscape(m, c, lo, obstacles);

  // Levels: ground (grade) and, where a stair climbs, the upper floor with its walkable rectangles.
  const blockers = [...colliders, ...obstacles], levels = [{index: 0, y: 0, name: 'ground'}];
  if (st) {
    const v = st.v, y = st.toY, baseRect = v.balcony ? {x0: v.x - (v.w + 3) / 2, x1: v.x + (v.w + 3) / 2, z0: v.z - (v.d + 3) / 2, z1: v.z + (v.d + 3) / 2} : rectOf(v);
    const floors = minusRect(baseRect, hole);
    if (st.solid) { const [lx, , lz] = st.P(st.end + st.dir * 0.7, 0), lw = st.width + 0.3; floors.push(st.axis === 'z' ? {x0: lx - lw / 2, x1: lx + lw / 2, z0: lz - 0.7, z1: lz + 0.7} : {x0: lx - 0.7, x1: lx + 0.7, z0: lz - lw / 2, z1: lz + lw / 2}); }
    for (const d of doors) if (Math.abs(d.position[1] - y) < 0.05) { // a threshold across the wall of every door on this floor
      const [px, , pz] = d.position, [nx, nz] = d.normal;
      floors.push(nx ? {x0: px - 0.9, x1: px + 0.9, z0: pz - 0.6, z1: pz + 0.6} : {x0: px - 0.6, x1: px + 0.6, z0: pz - 0.9, z1: pz + 0.9});
    }
    levels.push({index: 1, y: r2(y), name: v.levelName ?? (v.storeys === 2 ? 'upper storey' : v.balcony ? 'loft and balcony' : 'upper wing'), floors: floors.map((q) => ({x0: r2(q.x0), x1: r2(q.x1), z0: r2(q.z0), z1: r2(q.z1)}))});
  }
  const levelOfY = (y) => (levels[1] && Math.abs(y - levels[1].y) < 0.05 ? 1 : 0);
  const rooms = [];
  c.volumes.forEach((v) => {
    const level = v.base ? 1 : 0, y = level ? levels[1].y : floorOf(v), inner = {x0: v.x - v.w / 2 + 0.45, x1: v.x + v.w / 2 - 0.45, z0: v.z - v.d / 2 + 0.45, z1: v.z + v.d / 2 - 0.45};
    rooms.push({name: ROOM[v.use] || v.use, use: v.use, level, rect: inner, spot: freeSpot(inner, y, [v.x, v.z], blockers)});
    if (v.storeys === 2 && st && st.v === v) rooms.push({name: 'Upper study', use: 'study', level: 1, rect: inner, spot: freeSpot(minusRect(inner, hole).sort((a, b) => (b.x1 - b.x0) * (b.z1 - b.z0) - (a.x1 - a.x0) * (a.z1 - a.z0))[0], st.toY, [v.x, v.z], blockers.filter((b) => !(b.kind === 'slab')))});
  });
  if (c.court) rooms.push({name: 'Oak courtyard', use: 'court', level: 0, rect: {x0: c.court.x - c.court.w / 2, x1: c.court.x + c.court.w / 2, z0: c.court.z - c.court.d / 2, z1: c.court.z + c.court.d / 2}, spot: freeSpot({x0: c.court.x - c.court.w / 2, x1: c.court.x + c.court.w / 2, z0: c.court.z - c.court.d / 2, z1: c.court.z + c.court.d / 2}, 0, [c.court.x + 2.5, c.court.z], blockers)});
  if (c.basin) rooms.push({name: 'Cloister walk', use: 'court', level: 0, rect: {x0: -6, x1: 6, z0: -3.8, z1: 0.8}, spot: freeSpot({x0: -6, x1: 6, z0: -3.8, z1: 0.8}, 0, [c.basin.x, c.basin.z + 1.8], blockers)});
  if (c.terrace) { const T = c.terrace, R = {x0: T.x - T.w / 2, x1: T.x + T.w / 2, z0: T.z - T.d / 2, z1: T.z + T.d / 2}; rooms.push({name: T.pergola ? 'Pergola terrace' : 'Terrace', use: 'terrace', level: 0, rect: R, spot: freeSpot(R, 0, [T.x - T.w / 4, T.z], blockers)}); }
  for (const rm of rooms) rm.rect = {x0: r2(rm.rect.x0), x1: r2(rm.rect.x1), z0: r2(rm.rect.z0), z1: r2(rm.rect.z1)};
  const stairs = st ? [{name: `${c.id}-stair`, from: 0, to: 1, bottom: st.bottom.map(r2), top: st.top.map(r2), width: st.width, risers: st.n, riser: r2(st.riser), going: st.going,
    rect: {x0: r2(st.rect.x0), x1: r2(st.rect.x1), z0: r2(st.rect.z0), z1: r2(st.rect.z1)}}] : [];
  // Raised floors at +0.30 m (plinths and terraces) for the walker's height outside the stair.
  const raised = [...c.volumes.filter((v) => !v.base).map((v) => ({x0: v.x - v.w / 2 - 0.15, x1: v.x + v.w / 2 + 0.15, z0: v.z - v.d / 2 - 0.15, z1: v.z + v.d / 2 + 0.15})),
    ...(c.terrace ? [{x0: c.terrace.x - c.terrace.w / 2, x1: c.terrace.x + c.terrace.w / 2, z0: c.terrace.z - c.terrace.d / 2, z1: c.terrace.z + c.terrace.d / 2}] : [])].map((q) => ({x0: r2(q.x0), x1: r2(q.x1), z0: r2(q.z0), z1: r2(q.z1), y: FLOOR}));
  const doorOut = doors.map((d) => ({name: d.name, position: d.position.map(r2), normal: d.normal, width: DOOR_W, height: 2.3, opens: 'inward', interaction: d.interaction, level: levelOfY(d.position[1])}));
  // Entry and exit markers: where a traveller appears on arrival and where the exit portal sits.
  const markers = {entry: [c.entry[0], FLOOR, c.entry[1]], exit: [c.entry[0], 0, Math.min(siteOf(c).depth / 2 - 0.5, c.entry[1] + 3.5)], insideSpawn: rooms[0].spot || [c.volumes[0].x, floorOf(c.volumes[0]), c.volumes[0].z]};
  const site = {x0: -siteOf(c).width / 2, x1: siteOf(c).width / 2, z0: -siteOf(c).depth / 2, z1: siteOf(c).depth / 2};
  return {mesh: m, colliders, obstacles, doors: doorOut, markers, levels, stairs, rooms, raised, site};
}

// ---- Identity for the Founders Collection page: the materials a concept uses, as named swatches ----
export const MATERIAL_NAMES = {rammed_earth: 'Rammed earth', limestone: 'Local limestone', fieldstone: 'Fieldstone', plaster: 'Lime plaster', timber: 'Dark timber', timber_light: 'Light timber', glass: 'Low-iron glass', roof_sod: 'Living sod roof', roof_metal: 'Standing-seam metal roof', bronze: 'Bronze hardware', linen: 'Linen', oak_leaf: 'Coast live oak', chaparral: 'Chaparral and sage', water: 'Still water'};
const srgb = (q) => Math.round(255 * Math.min(1, q <= 0.0031308 ? 12.92 * q : 1.055 * q ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0');
export function identity(c) {
  const used = new Set();
  for (const v of c.volumes) { used.add(v.mat === 'glass' ? 'timber' : v.mat); if ((v.glass || []).length || v.mat === 'glass') used.add('glass'); used.add(v.roof === 'sod' ? 'roof_sod' : v.roof === 'none' ? 'timber' : 'roof_metal'); }
  used.add('limestone'); used.add('timber'); used.add('bronze');
  if (c.court) used.add('fieldstone');
  if (c.basin || c.cistern) { used.add(c.basin ? 'water' : 'fieldstone'); }
  if (c.stair) used.add(c.stair.mat);
  const {rooms, levels, doors, stairs} = buildResidence(c, 0), f = footprint(c);
  return {
    materials: Object.keys(PALETTE).filter((k) => used.has(k)).map((k) => ({key: k, name: MATERIAL_NAMES[k], hex: '#' + PALETTE[k][0].map(srgb).join('')})),
    roomNames: rooms.map((r) => r.name), floors: levels.length, doorways: doors.length, stair: stairs.length ? `${stairs[0].risers} risers of ${Math.round(stairs[0].riser * 1000)} mm` : null,
    footprint: {width: +f.width.toFixed(1), depth: +f.depth.toFixed(1), height: +f.height.toFixed(1)},
  };
}

/** Packs one building as a GLB. Other families may pass their own built parts and footprint (drawn-building-generator.mjs). */
function weld(q) {
  const at = new Map(), o = {p: [], n: [], uv: [], i: []};
  for (let i = 0; i < q.p.length / 3; i++) {
    const P = q.p.slice(i * 3, i * 3 + 3), N = q.n.slice(i * 3, i * 3 + 3), U = q.uv.slice(i * 2, i * 2 + 2), key = [...P.map((v) => Math.round(v * 2000)), ...N.map((v) => Math.round(v * 100)), ...U.map((v) => Math.round(v * 2000))].join();
    let k = at.get(key); if (k === undefined) { at.set(key, k = at.size); o.p.push(...P); o.n.push(...N); o.uv.push(...U); } o.i.push(k);
  }
  return o;
}
export function writeGlb(c, lod, built = buildResidence(c, lod), fp = footprint(c)) {
  const {mesh, colliders, obstacles, doors, markers, levels, stairs, rooms, raised, site} = built;
  // Re-centre so the origin sits under the centre of the architecture's footprint (canon rule).
  const [cx, cz] = fp.centre, shift = (p) => [+(p[0] - cx).toFixed(3), p[1], +(p[2] - cz).toFixed(3)];
  const shiftRect = (q) => Object.assign(q, {x0: +(q.x0 - cx).toFixed(3), x1: +(q.x1 - cx).toFixed(3), z0: +(q.z0 - cz).toFixed(3), z1: +(q.z1 - cz).toFixed(3)});
  for (const q of Object.values(mesh.parts)) for (let i = 0; i < q.p.length; i += 3) { q.p[i] -= cx; q.p[i + 2] -= cz; }
  for (const k of Object.keys(markers)) markers[k] = shift(markers[k]);
  for (const d of doors) d.position = shift(d.position);
  for (const b of [...colliders, ...obstacles]) { b.min = shift(b.min); b.max = shift(b.max); }
  for (const l of levels) for (const q of l.floors || []) shiftRect(q);
  for (const s of stairs) { s.bottom = shift(s.bottom); s.top = shift(s.top); shiftRect(s.rect); }
  for (const r of rooms) { shiftRect(r.rect); if (r.spot) r.spot = shift(r.spot); }
  for (const q of raised) shiftRect(q);
  shiftRect(site);
  const planted = mesh.planted, plants = planted?.plants.map(([kind, x, z, s]) => [kind, +(x - cx).toFixed(2), +(z - cz).toFixed(2), +s.toFixed(2)]), drawn = {};
  for (const [k, [first, n]] of Object.entries(planted?.ranges ?? {})) if (n) drawn[k] = [[first, n]];
  const j = {asset: {version: '2.0', generator: c.family?.generator ?? 'Lemuria founding residence family v1', extras: {concept: c.id, name: c.name, lod, status: 'conceptual design study — not approved drawings; not surveyed, engineered or entitled',
    units: 'metre', up: '+Y', front: '+Z', origin: 'grade, footprint centre', finishedFloor: FLOOR, envelope: envelopeOf(c), footprint: {width: fp.width, depth: fp.depth, height: +fp.height.toFixed(2)}, provenance: c.family?.provenance ?? 'project-original procedural geometry (residence-family-generator.mjs)', ...(c.twin ? {twin: c.twin} : {})}},
  scene: 0, scenes: [{nodes: [0]}], nodes: [{name: c.id + (lod ? '-lod1' : ''), mesh: 0, children: [1], extras: {lod}}, {name: 'interaction', extras: {markers, doors, colliders, obstacles, levels, stairs, rooms, raised, site, ...(plants ? {plants} : {})}}],
  meshes: [{name: c.id, primitives: []}], materials: [], accessors: [], bufferViews: [], buffers: [{byteLength: 0}]};
  const chunks = []; let length = 0, triangles = 0;
  const acc = (arr, type, comps, bounds) => {
    const f = new Float32Array(arr), b = new Uint8Array(f.buffer), view = j.bufferViews.push({buffer: 0, byteOffset: length, byteLength: b.length, target: 34962}) - 1;
    length += b.length; chunks.push(b);
    const a = {bufferView: view, componentType: 5126, count: arr.length / comps, type};
    if (bounds) { a.min = [Infinity, Infinity, Infinity]; a.max = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < f.length; i++) { a.min[i % 3] = Math.min(a.min[i % 3], f[i]); a.max[i % 3] = Math.max(a.max[i % 3], f[i]); } }
    return j.accessors.push(a) - 1;
  };
  const index = (list) => {
    const wide = list.reduce((t, q) => Math.max(t, q), 0) > 65535, f = wide ? new Uint32Array(list) : new Uint16Array(list), b = new Uint8Array((f.byteLength + 3) & ~3); b.set(new Uint8Array(f.buffer));
    const view = j.bufferViews.push({buffer: 0, byteOffset: length, byteLength: f.byteLength, target: 34963}) - 1; length += b.length; chunks.push(b);
    return j.accessors.push({bufferView: view, componentType: wide ? 5125 : 5123, count: list.length, type: 'SCALAR'}) - 1;
  };
  // LOD1 merges every opaque part into one vertex-coloured 'massing' material (one draw call),
  // keeps glass as the only blended draw, and drops small parts (furniture, shrubs, hardware).
  let groups = Object.keys(PALETTE).filter((k) => mesh.parts[k]).map((k) => [k, mesh.parts[k], PALETTE[k]]);
  if (lod) {
    const massing = {p: [], n: [], uv: [], c: []};
    for (const [k, q] of groups) {
      if (k === 'glass' || !MASSING.has(k)) continue;
      const col = PALETTE[k][0], at = massing.p.length / 3;
      for (const [first, n] of drawn[k] ?? []) (drawn.massing ??= []).push([at + first, n]);
      massing.p.push(...q.p); massing.n.push(...q.n); massing.uv.push(...q.uv);
      for (let i = 0; i < q.c.length; i += 4) massing.c.push(q.c[i] * col[0], q.c[i + 1] * col[1], q.c[i + 2] * col[2], 1);
    }
    groups = [['massing', massing, [[1, 1, 1], 0, 0.9]], ...groups.filter(([k]) => k === 'glass')];
  }
  for (const [k, q, [col, metal, rough, alpha = 1]] of groups) {
    const mi = j.materials.push({name: k, pbrMetallicRoughness: {baseColorFactor: [...col, alpha], metallicFactor: metal, roughnessFactor: rough}, ...(alpha < 1 ? {alphaMode: 'BLEND'} : {}), doubleSided: k === 'oak_leaf' || k === 'chaparral' || k === 'glass' || k === 'massing'}) - 1;
    // A mesh with craft has many small faces: corners that agree are written once, and the kit's shade for each triangle is left out (the game's own wear does that work). Planted parts keep their order, which the game reads.
    const w = mesh.craft && !drawn[k] ? weld(q) : q;
    j.meshes[0].primitives.push({attributes: {POSITION: acc(w.p, 'VEC3', 3, true), NORMAL: acc(w.n, 'VEC3', 3), TEXCOORD_0: acc(w.uv, 'VEC2', 2), ...(w.i ? {} : {COLOR_0: acc(w.c, 'VEC4', 4)})}, ...(w.i ? {indices: index(w.i)} : {}), material: mi, ...(drawn[k] ? {extras: {planted: drawn[k]}} : {})});
    triangles += q.p.length / 9;
  }
  j.buffers[0].byteLength = length;
  const json = new TextEncoder().encode(JSON.stringify(j)), n = (json.length + 3) & ~3, out = new Uint8Array(28 + n + length), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true); dv.setUint32(12, n, true); dv.setUint32(16, 0x4e4f534a, true);
  out.fill(32, 20, 20 + n); out.set(json, 20); // UTF-8, space-padded (glTF 2.0 GLB spec)
  dv.setUint32(20 + n, length, true); dv.setUint32(24 + n, 0x004e4942, true);
  let at = 28 + n; for (const ch of chunks) { out.set(ch, at); at += ch.length; }
  const b = lod ? budgetOf(c).lod1 : budgetOf(c).lod0;
  if (triangles > b.triangles || j.materials.length > b.drawCalls || out.length > b.bytes) throw Error(`${c.id} lod${lod} over budget: ${triangles} tris, ${j.materials.length} draws, ${out.length} B`);
  return {bytes: out, triangles, drawCalls: j.materials.length, colliders: colliders.length, doors: doors.length, rooms: rooms.length, stairs: stairs.length};
}

/** Footprint of the architecture only (no landscape), for the twin envelope check. */
export function footprint(c) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, top = 0;
  for (const v of c.volumes) { x0 = Math.min(x0, v.x - v.w / 2); x1 = Math.max(x1, v.x + v.w / 2); z0 = Math.min(z0, v.z - v.d / 2); z1 = Math.max(z1, v.z + v.d / 2); top = Math.max(top, FLOOR + (v.base || 0) + v.h + (v.roof === 'gable' ? Math.min(2.4, v.d * 0.27) : v.roof === 'shed' ? 1.1 : v.roof === 'butterfly' ? 0.9 : 0.4)); }
  return {width: x1 - x0, depth: z1 - z0, height: top, centre: [(x0 + x1) / 2, (z0 + z1) / 2]};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = new URL('../../../assets/export/worlds/residences/', import.meta.url);
  mkdirSync(root, {recursive: true});
  const manifest = {generator: 'residence-family-generator.mjs', status: 'conceptual', envelope: ENVELOPE, budget: BUDGET, assets: []};
  for (const c of CONCEPTS) for (const lod of [0, 1]) {
    const r = writeGlb(c, lod), file = c.id + (lod ? '-lod1' : '') + '.glb', path = new URL(file, root);
    if (process.argv.includes('--check')) { if (!Buffer.from(r.bytes).equals(readFileSync(path))) throw Error('Non-reproducible residence: ' + file); }
    else writeFileSync(path, r.bytes);
    manifest.assets.push({id: c.id + (lod ? '-lod1' : ''), concept: c.id, name: c.name, lod, file, triangles: r.triangles, drawCalls: r.drawCalls, bytes: r.bytes.length, colliders: r.colliders, doors: r.doors, rooms: r.rooms, stairs: r.stairs, idea: lod ? undefined : c.idea, ...(lod ? {} : identity(c))});
    console.log(file, r.triangles, r.drawCalls, r.bytes.length);
  }
  if (!process.argv.includes('--check')) writeFileSync(new URL('manifest.json', root), JSON.stringify(manifest, null, 2) + '\n');
}
