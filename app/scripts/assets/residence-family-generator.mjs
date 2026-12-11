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

export const FLOOR = 0.3;
export const ENVELOPE = {width: 24, depth: 15, height: 8.5};
export const SITE = {width: 32, depth: 26};
export const BUDGET = {lod0: {triangles: 14000, drawCalls: 14, bytes: 1_400_000}, lod1: {triangles: 1600, drawCalls: 2, bytes: 140_000}};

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
      {x: 8.7, z: 1.9, w: 4.6, d: 9.6, h: 3.1, mat: 'rammed_earth', roof: 'sod', glass: ['w'], use: 'kitchen'}],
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
    terrace: {x: 0, z: 7.6, w: 16, d: 3, pergola: true}, trees: [[11.5, -9, 1.0], [-13, 9.5, 0.9]], entry: [6, 9.2]},
  {id: 'residence-05-butterfly-ridge', name: 'Butterfly Ridge House', idea: 'A butterfly roof gathers winter rain into a cistern at the centre; timber frame on a stone plinth.',
    volumes: [{x: 0, z: 0, w: 22, d: 10, h: 3.3, mat: 'plaster', roof: 'butterfly', glass: ['s', 'n'], use: 'living'}],
    cistern: {x: 0, z: -7.4, r: 1.6}, terrace: {x: -4, z: 6.6, w: 12, d: 3, pergola: false}, trees: [[13, 6, 0.95], [-13, -7, 0.85]], entry: [4, 7.6]},
  {id: 'residence-06-stone-tower', name: 'Stone Tower and Wing', idea: 'A two-storey fieldstone study tower anchors a single-storey timber-and-glass living wing.',
    volumes: [{x: -7.5, z: -2.5, w: 7, d: 7, h: 6.4, mat: 'fieldstone', roof: 'sod', glass: [], use: 'study', storeys: 2},
      {x: 3.5, z: 0, w: 15, d: 8, h: 3.2, mat: 'timber_light', roof: 'shed', glass: ['s', 'e'], use: 'living'}],
    terrace: {x: 4, z: 6, w: 13, d: 3.6, pergola: true}, trees: [[-12.5, 8, 1.0], [12.5, -9, 0.8]], entry: [-7.5, 3.2]},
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
      {x: 0, z: 0, w: 13, d: 7.5, h: 2.9, mat: 'timber_light', roof: 'gable', glass: ['s', 'e', 'w'], use: 'bed', base: 3.15, balcony: true}],
    terrace: {x: 0, z: 6.4, w: 15, d: 3, pergola: false}, trees: [[-11.5, -6, 1.05], [11.5, 6.5, 0.9]], entry: [-3, 7.8]},
];

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

class Mesh {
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
    if (o.kind !== 'door' && !lod) {
      const [cx, cz] = at(o.s + o.w / 2); m.box('glass', cx, y0 + o.sill, cz, o.w, o.head - o.sill, 0.03, ang);
      m.box('timber', cx, y0 + o.sill - 0.06, cz, o.w + 0.1, 0.06, t + 0.08, ang);
      for (let k = 1; k < Math.round(o.w / 1.2); k++) { const [mx, mz] = at(o.s + k * o.w / Math.round(o.w / 1.2)); m.box('timber', mx, y0 + o.sill, mz, 0.06, o.head - o.sill, 0.1, ang); }
    }
    s = o.s + o.w;
  }
  piece(s, L, y0, y0 + h);
}

function glazedWall(m, x0, z0, x1, z1, y0, h, lod, door = null) {
  const L = Math.hypot(x1 - x0, z1 - z0), ang = -Math.atan2(z1 - z0, x1 - x0), ux = (x1 - x0) / L, uz = (z1 - z0) / L;
  const mid = (s) => [x0 + ux * s, z0 + uz * s];
  const [cx, cz] = mid(L / 2), gt = lod ? 0.2 : 0.03, hasDoor = door !== null && door !== undefined;
  const pane = (s0, s1, ya, yb) => { if (s1 - s0 < 0.01 || yb - ya < 0.01) return; const [px, pz] = mid((s0 + s1) / 2); m.box('glass', px, ya, pz, s1 - s0, yb - ya, gt, ang); };
  if (hasDoor) { // an open sliding door: glass left and right of the opening, a transom above the head
    pane(0, door - DOOR_HALF, y0, y0 + h); pane(door + DOOR_HALF, L, y0, y0 + h);
    if (h > DOOR_HEAD) pane(door - DOOR_HALF, door + DOOR_HALF, y0 + DOOR_HEAD, y0 + h);
  } else pane(0, L, y0, y0 + h);
  if (lod) return;
  const bays = Math.max(2, Math.round(L / 1.8));
  for (let k = 0; k <= bays; k++) {
    const s = Math.min(L - 0.06, Math.max(0.06, k * L / bays));
    if (hasDoor && Math.abs(s - door) < MULLION_CLEAR) continue; // no mullion in the walk-through
    const [px, pz] = mid(s); m.box('timber', px, y0, pz, 0.12, h, 0.14, ang);
  }
  m.box('timber', cx, y0 + h - 0.12, cz, L, 0.12, 0.16, ang);
  if (hasDoor) for (const e of [-0.6, 0.6]) { const [fx, fz] = mid(door + e); m.box('bronze', fx, y0, fz, 0.08, DOOR_HEAD, 0.18, ang); } // bronze jambs
}
const DOOR_HALF = 0.6, DOOR_HEAD = 2.3, MULLION_CLEAR = 0.68;

function roof(m, v, y, lod) {
  const o = v.overhang ?? (lod ? 0.6 : 1.1), W = v.w + 2 * o, D = v.d + 2 * o, x = v.x, z = v.z;
  const fascia = v.roof === 'sod' ? 'timber' : 'roof_metal';
  if (v.roof === 'none') { m.box('timber', x, y, z, v.w + 0.4, 0.25, v.d + 0.4); return; }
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

function furnish(m, v, y) {
  const {x, z, w, d} = v, r = rng(hash(v.use + x));
  m.box('limestone', x, y - 0.06, z, w - 0.5, 0.06, d - 0.5); // finished floor
  if (v.use === 'living' || v.use === 'study') {
    m.box('linen', x - w * 0.15, y, z + 0.4, Math.min(3, w * 0.3), 0.42, 0.95); m.box('linen', x - w * 0.15, y, z + 0.82, Math.min(3, w * 0.3), 0.8, 0.22);
    m.box('timber', x - w * 0.15, y, z - 0.8, 1.4, 0.38, 0.7); m.box('linen', x - w * 0.15, y - 0.01, z - 0.4, 3.2, 0.015, 2.4);
    m.box('timber', x + w * 0.2, y, z, 2.4, 0.75, 1, 0); for (const s of [-1, 1]) for (const t of [-0.8, 0, 0.8]) m.box('timber_light', x + w * 0.2 + t, y, z + s * 0.8, 0.45, 0.45, 0.45);
    m.box('fieldstone', x + w / 2 - 0.9, y, z - d / 2 + 0.9, 1.4, 2.6, 0.7); // hearth
  } else if (v.use === 'bed') {
    m.box('timber', x, y, z - d * 0.15, 2, 0.35, 2.2); m.box('linen', x, y + 0.35, z - d * 0.15, 1.9, 0.2, 2.1); m.box('timber', x, y, z - d * 0.15 - 1.15, 2.1, 1, 0.1);
    for (const s of [-1.3, 1.3]) m.box('timber_light', x + s, y, z - d * 0.15 - 0.8, 0.5, 0.5, 0.45);
  } else if (v.use === 'kitchen') {
    m.box('limestone', x, y, z, Math.min(3, w - 1.5), 0.92, 1); m.box('timber', x, y, z - d / 2 + 0.55, w - 1, 0.92, 0.6);
    m.box('timber', x, y, z + 2, 2.6, 0.76, 1); for (const s of [-0.9, 0, 0.9]) for (const t of [-0.75, 0.75]) m.box('timber_light', x + s, y, z + 2 + t, 0.42, 0.45, 0.42);
  }
  if (r() > 0.2 && v.use !== 'link') m.lathe('fieldstone', x - w / 2 + 0.7, z + d / 2 - 0.8, [[0.2, y], [0.28, y + 0.4], [0.2, y + 0.55]], 8), m.lathe('oak_leaf', x - w / 2 + 0.7, z + d / 2 - 0.8, [[0, y + 0.5], [0.4, y + 0.8], [0.25, y + 1.3], [0, y + 1.4]], 7);
}

// Coast live oak (Quercus agrifolia) and western sycamore read: wide low crown, leaning trunk.
function oak(m, x, z, s, lod, seed) {
  const r = rng(seed);
  // Trunk flares at the root and forks into two leaning limbs under the crown.
  m.lathe('timber', x, z, [[0.42 * s, 0], [0.3 * s, 0.5 * s], [0.26 * s, 1.9 * s]], lod ? 5 : 8);
  if (!lod) for (let i = 0; i < 2; i++) { const a = r() * 6.28, dx = Math.cos(a) * 0.9 * s, dz = Math.sin(a) * 0.9 * s; const b = [x, 1.8 * s, z], t = [x + dx, 3.3 * s, z + dz], w = 0.14 * s, side = [-Math.sin(a) * w, 0, Math.cos(a) * w];
    m.quad('timber', [b[0] - side[0], b[1], b[2] - side[2]], [b[0] + side[0], b[1], b[2] + side[2]], [t[0] + side[0], t[1], t[2] + side[2]], [t[0] - side[0], t[1], t[2] - side[2]]);
    m.quad('timber', [b[0] + side[0], b[1], b[2] + side[2]], [b[0] - side[0], b[1], b[2] - side[2]], [t[0] - side[0], t[1], t[2] - side[2]], [t[0] + side[0], t[1], t[2] + side[2]]); }
  const lobes = lod ? 2 : 5;
  for (let i = 0; i < lobes; i++) {
    const a = i * 6.28 / lobes + r(), d = i === 0 ? 0 : (1.6 + r() * 1.6) * s, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, R = (2.4 + r() * 1.2) * s, y = (3.2 + r() * 1.2) * s;
    m.lathe('oak_leaf', px, pz, [[0, y - 0.9 * s], [R * 0.55, y - 0.5 * s], [R, y + 0.2 * s], [R * 0.75, y + 1.3 * s], [0, y + 1.9 * s]], lod ? 6 : 9, 1, 0.85 + r() * 0.3, r());
  }
}

function landscape(m, c, lod) {
  const r = rng(hash(c.id));
  // Native planting: chaparral and sage drifts kept 9 m from walls (defensible space zone 1 is conceptual).
  if (!lod) for (let i = 0; i < 34; i++) {
    const a = r() * 6.28, ring = 0.5 + r() * 0.5, px = Math.cos(a) * SITE.width / 2 * ring, pz = Math.sin(a) * SITE.depth / 2 * ring;
    if (Math.abs(px) < ENVELOPE.width / 2 + 1 && Math.abs(pz) < ENVELOPE.depth / 2 + 1) continue;
    const s = 0.5 + r() * 0.6; m.lathe(r() > 0.4 ? 'chaparral' : 'oak_leaf', px, pz, [[0, 0], [0.9 * s, 0.35 * s], [0.6 * s, 0.9 * s], [0, 1.1 * s]], 6, 1, 0.8, r());
  }
  for (const [i, [x, z, s]] of c.trees.entries()) oak(m, x, z, s, lod, hash(c.id) + i);
  // Arrival path to the entry: stepping stones of local limestone.
  if (!lod) { const [ex, ez] = c.entry; for (let k = 0; k < 6; k++) { const t = k / 6; m.box('limestone', ex * (1 - t * 0.2), 0, ez + 0.9 + k * 0.8 * ((SITE.depth / 2 - ez) / 4.8), 1.2, 0.08, 0.6); } }
}

export function buildResidence(c, lod = 0) {
  const m = new Mesh(), lo = lod > 0, colliders = [], doors = [];
  // The entry door goes in the front wall of the frontmost ground-floor volume in line with the entry point.
  const front = c.volumes.filter((v) => !v.base && Math.abs(c.entry[0] - v.x) <= v.w / 2 - 0.8).sort((a, b) => (b.z + b.d / 2) - (a.z + a.d / 2))[0];
  if (!front) throw Error(`${c.id}: no ground-floor volume in line with the entry`);
  const doorX = c.entry[0], DOOR_W = 1.2;
  for (const v of c.volumes) {
    const base = FLOOR + (v.base || 0), H = v.h;
    // Plinth / foundation of fieldstone, with a step-free threshold at the entry.
    if (!v.base) m.box(v.mat === 'limestone' ? 'limestone' : 'fieldstone', v.x, 0, v.z, v.w + 0.3, FLOOR, v.d + 0.3);
    if (v.berm) { // earth banked against the north wall and both ends, meeting the meadow roof
      const top = base + H, xa = v.x - v.w / 2 - 0.2, xb = v.x + v.w / 2 + 0.2, za = v.z - v.d / 2 - 0.2, zf = v.z + v.d / 2 - 1.5;
      m.quad('roof_sod', [xa, top, za], [xb, top, za], [xb + 3, 0, za - 3.5], [xa - 3, 0, za - 3.5]);
      for (const [x0, s] of [[xa, -1], [xb, 1]]) { m.quad('roof_sod', [x0, top, zf], [x0, top, za], [x0 + s * 3, 0, za - 3.5], [x0 + s * 3.5, 0, zf]); m.tri('roof_sod', [xa === x0 ? xa - 3 : xb + 3, 0, za - 3.5], [x0, top, za], [x0 + s * 3, 0, za - 3.5]); }
    }
    const xa = v.x - v.w / 2, xb = v.x + v.w / 2, za = v.z - v.d / 2, zb = v.z + v.d / 2, t = v.mat === 'glass' ? 0.12 : 0.45;
    const sides = {s: [xa, zb, xb, zb], n: [xb, za, xa, za], e: [xb, zb, xb, za], w: [xa, za, xa, zb]};
    const isEntryVol = v === front;
    for (const [side, [x0, z0, x1, z1]] of Object.entries(sides)) {
      const len = Math.hypot(x1 - x0, z1 - z0), glazed = (v.glass || []).includes(side);
      const inset = t / 2, nx = side === 'e' ? -inset : side === 'w' ? inset : 0, nz = side === 's' ? -inset : side === 'n' ? inset : 0;
      const entryHere = side === 's' && isEntryVol;
      if (glazed) glazedWall(m, x0 + nx, z0 + nz, x1 + nx, z1 + nz, base, H, lo, entryHere ? doorX - x0 : null);
      else if (v.berm && side !== 's') m.box('rammed_earth', (x0 + x1) / 2 + nx, base, (z0 + z1) / 2 + nz, side === 'n' ? len : t, H, side === 'n' ? t : len);
      else {
        const ops = [];
        if (entryHere) ops.push({s: doorX - xa - DOOR_W / 2, w: DOOR_W, sill: 0, head: 2.3, kind: 'door'});
        const nWin = Math.floor(len / 4.2);
        for (let k = 0; k < nWin; k++) { const s = (k + 0.5) * len / nWin - 0.7; if (ops.some((o) => Math.abs(o.s - s) < 2)) continue; ops.push({s, w: 1.4, sill: 0.9, head: 2.4, kind: 'window'}); }
        wall(m, v.mat === 'glass' ? 'timber' : v.mat, x0 + nx, z0 + nz, x1 + nx, z1 + nz, base, H, t, ops.filter((o) => o.s > 0.3 && o.s + o.w < len - 0.3), lo);
      }
      if (entryHere) doors.push({name: `${c.id}-door`, position: [doorX, FLOOR, zb], width: DOOR_W, height: 2.3, opens: 'inward', interaction: 'enter'});
      { // collider = the wall's own box: walls sit inside the footprint edge, t thick
        const lo = [Math.min(x0, x1), v.base ? base : 0, Math.min(z0, z1)], hi = [Math.max(x0, x1), base + H, Math.max(z0, z1)], tt = glazed ? 0.15 : t;
        if (side === 's') lo[2] -= tt; else if (side === 'n') hi[2] += tt; else if (side === 'e') lo[0] -= tt; else hi[0] += tt;
        const kind = glazed ? 'glass' : 'wall', push = (a, b) => colliders.push({min: a.map((q) => +q.toFixed(2)), max: b.map((q) => +q.toFixed(2)), kind});
        if (entryHere) { push(lo, [doorX - DOOR_W / 2, hi[1], hi[2]]); push([doorX + DOOR_W / 2, lo[1], lo[2]], hi); } // the doorway stays open
        else push(lo, hi);
      }
    }
    if (v.storeys === 2 && !lo) m.box('timber', v.x, base + H / 2 - 0.15, v.z, v.w - 0.9, 0.3, v.d - 0.9);
    if (v.balcony) {
      m.box('timber', v.x, base - 0.25, v.z, v.w + 3, 0.25, v.d + 3);
      if (!lo) for (let k = 0; k < 16; k++) { const a = k / 16 * 6.28; const px = v.x + Math.max(-1, Math.min(1, Math.cos(a) * 1.5)) * (v.w + 2.8) / 2, pz = v.z + Math.max(-1, Math.min(1, Math.sin(a) * 1.5)) * (v.d + 2.8) / 2; m.box('timber', px, base, pz, 0.1, 1.05, 0.1); }
      if (!lo) for (const [px, pz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.box('timber', v.x + px * (v.w + 2.8) / 2, FLOOR, v.z + pz * (v.d + 2.8) / 2, 0.22, base - FLOOR - 0.25, 0.22);
    }
    roof(m, v, base + H, lo);
    if (!lo && v.use !== 'link') furnish(m, v, base);
  }
  if (c.terrace) {
    const T = c.terrace; m.box('limestone', T.x, 0, T.z, T.w, FLOOR - 0.02, T.d);
    if (T.pergola) {
      for (const sx of [-1, 1]) for (let k = 0; k <= Math.round(T.w / 3.5); k++) m.box('timber', T.x - T.w / 2 + 0.2 + k * (T.w - 0.4) / Math.round(T.w / 3.5), FLOOR, T.z + sx * (T.d / 2 - 0.2), 0.18, 2.7, 0.18);
      for (const sx of [-1, 1]) m.box('timber', T.x, FLOOR + 2.7, T.z + sx * (T.d / 2 - 0.2), T.w, 0.22, 0.2);
      if (!lo) for (let k = 0; k < Math.round(T.w / 0.6); k++) m.box('timber_light', T.x - T.w / 2 + 0.3 + k * 0.6, FLOOR + 2.92, T.z, 0.07, 0.12, T.d + 0.4);
      // Grape and native wild-grape (Vitis californica) canopy draped along the beams, rooted in planters.
      if (!lo) for (let k = 0; k < 4; k++) { const px = T.x - T.w / 2 + 0.6 + k * (T.w - 1.2) / 3, pz = T.z + T.d / 2 - 0.2; m.box('fieldstone', px, 0, pz, 0.7, FLOOR + 0.25, 0.7); m.box('timber', px, FLOOR + 0.25, pz, 0.07, 2.5, 0.07); m.lathe('oak_leaf', px, T.z, [[0, FLOOR + 2.75], [1.3, FLOOR + 2.85], [0.9, FLOOR + 3.25], [0, FLOOR + 3.35]], 6, 1, T.d / 2.2); }
    }
    if (!lo) { m.box('timber', T.x, FLOOR, T.z, 2.8, 0.75, 1); for (const s of [-1, 1]) m.box('timber_light', T.x + s * 1.9, FLOOR, T.z, 0.5, 0.45, 0.5); }
  }
  if (c.court) { const C = c.court; m.box('fieldstone', C.x, 0, C.z, C.w, 0.12, C.d); if (!lo) for (const [dx, dz] of [[-4, -2.5], [4, -2.5], [-4, 2.5], [4, 2.5]]) m.lathe('fieldstone', C.x + dx, C.z + dz, [[0.5, 0.12], [0.5, 0.5], [0.3, 0.5]], 8); }
  if (c.basin) { const B = c.basin; m.box('limestone', B.x, 0, B.z, B.w, 0.45, B.d); m.box('water', B.x, 0.3, B.z, B.w - 0.4, 0.12, B.d - 0.4); }
  if (c.cistern) { const C = c.cistern; m.lathe('fieldstone', C.x, C.z, [[C.r, 0], [C.r, 2.4], [C.r - 0.2, 2.4], [0, 2.5]], lo ? 8 : 16); }
  landscape(m, c, lo);
  // Entry and exit markers: where a traveller appears on arrival and where the exit portal sits.
  const markers = {entry: [c.entry[0], FLOOR, c.entry[1]], exit: [c.entry[0], 0, Math.min(SITE.depth / 2 - 0.5, c.entry[1] + 3.5)], insideSpawn: [c.volumes[0].x, FLOOR + (c.volumes[0].base || 0), c.volumes[0].z]};
  return {mesh: m, colliders, doors, markers};
}

export function writeGlb(c, lod) {
  const {mesh, colliders, doors, markers} = buildResidence(c, lod);
  // Re-centre so the origin sits under the centre of the architecture's footprint (canon rule).
  const fp = footprint(c), [cx, cz] = fp.centre, shift = (p) => [+(p[0] - cx).toFixed(3), p[1], +(p[2] - cz).toFixed(3)];
  for (const q of Object.values(mesh.parts)) for (let i = 0; i < q.p.length; i += 3) { q.p[i] -= cx; q.p[i + 2] -= cz; }
  for (const k of Object.keys(markers)) markers[k] = shift(markers[k]);
  for (const d of doors) d.position = shift(d.position);
  for (const b of colliders) { b.min = shift(b.min); b.max = shift(b.max); }
  const j = {asset: {version: '2.0', generator: 'Lemuria founding residence family v1', extras: {concept: c.id, name: c.name, lod, status: 'conceptual design study — not approved drawings; not surveyed, engineered or entitled',
    units: 'metre', up: '+Y', front: '+Z', origin: 'grade, footprint centre', finishedFloor: FLOOR, envelope: ENVELOPE, footprint: {width: fp.width, depth: fp.depth, height: +fp.height.toFixed(2)}, provenance: 'project-original procedural geometry (residence-family-generator.mjs)'}},
  scene: 0, scenes: [{nodes: [0]}], nodes: [{name: c.id + (lod ? '-lod1' : ''), mesh: 0, children: [1], extras: {lod}}, {name: 'interaction', extras: {markers, doors, colliders}}],
  meshes: [{name: c.id, primitives: []}], materials: [], accessors: [], bufferViews: [], buffers: [{byteLength: 0}]};
  const chunks = []; let length = 0, triangles = 0;
  const acc = (arr, type, comps, bounds) => {
    const f = new Float32Array(arr), b = new Uint8Array(f.buffer), view = j.bufferViews.push({buffer: 0, byteOffset: length, byteLength: b.length, target: 34962}) - 1;
    length += b.length; chunks.push(b);
    const a = {bufferView: view, componentType: 5126, count: arr.length / comps, type};
    if (bounds) { a.min = [Infinity, Infinity, Infinity]; a.max = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < f.length; i++) { a.min[i % 3] = Math.min(a.min[i % 3], f[i]); a.max[i % 3] = Math.max(a.max[i % 3], f[i]); } }
    return j.accessors.push(a) - 1;
  };
  // LOD1 merges every opaque part into one vertex-coloured 'massing' material (one draw call),
  // keeps glass as the only blended draw, and drops small parts (furniture, shrubs, hardware).
  let groups = Object.keys(PALETTE).filter((k) => mesh.parts[k]).map((k) => [k, mesh.parts[k], PALETTE[k]]);
  if (lod) {
    const massing = {p: [], n: [], uv: [], c: []};
    for (const [k, q] of groups) {
      if (k === 'glass' || !MASSING.has(k)) continue;
      const col = PALETTE[k][0];
      massing.p.push(...q.p); massing.n.push(...q.n); massing.uv.push(...q.uv);
      for (let i = 0; i < q.c.length; i += 4) massing.c.push(q.c[i] * col[0], q.c[i + 1] * col[1], q.c[i + 2] * col[2], 1);
    }
    groups = [['massing', massing, [[1, 1, 1], 0, 0.9]], ...groups.filter(([k]) => k === 'glass')];
  }
  for (const [k, q, [col, metal, rough, alpha = 1]] of groups) {
    const mi = j.materials.push({name: k, pbrMetallicRoughness: {baseColorFactor: [...col, alpha], metallicFactor: metal, roughnessFactor: rough}, ...(alpha < 1 ? {alphaMode: 'BLEND'} : {}), doubleSided: k === 'oak_leaf' || k === 'chaparral' || k === 'glass' || k === 'massing'}) - 1;
    j.meshes[0].primitives.push({attributes: {POSITION: acc(q.p, 'VEC3', 3, true), NORMAL: acc(q.n, 'VEC3', 3), TEXCOORD_0: acc(q.uv, 'VEC2', 2), COLOR_0: acc(q.c, 'VEC4', 4)}, material: mi});
    triangles += q.p.length / 9;
  }
  j.buffers[0].byteLength = length;
  const json = new TextEncoder().encode(JSON.stringify(j)), n = (json.length + 3) & ~3, out = new Uint8Array(28 + n + length), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true); dv.setUint32(12, n, true); dv.setUint32(16, 0x4e4f534a, true);
  out.fill(32, 20, 20 + n); out.set(json, 20); // UTF-8, space-padded (glTF 2.0 GLB spec)
  dv.setUint32(20 + n, length, true); dv.setUint32(24 + n, 0x004e4942, true);
  let at = 28 + n; for (const ch of chunks) { out.set(ch, at); at += ch.length; }
  const b = lod ? BUDGET.lod1 : BUDGET.lod0;
  if (triangles > b.triangles || j.materials.length > b.drawCalls || out.length > b.bytes) throw Error(`${c.id} lod${lod} over budget: ${triangles} tris, ${j.materials.length} draws, ${out.length} B`);
  return {bytes: out, triangles, drawCalls: j.materials.length, colliders: colliders.length, doors: doors.length};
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
    manifest.assets.push({id: c.id + (lod ? '-lod1' : ''), concept: c.id, name: c.name, lod, file, triangles: r.triangles, drawCalls: r.drawCalls, bytes: r.bytes.length, colliders: r.colliders, doors: r.doors, idea: lod ? undefined : c.idea});
    console.log(file, r.triangles, r.drawCalls, r.bytes.length);
  }
  if (!process.argv.includes('--check')) writeFileSync(new URL('manifest.json', root), JSON.stringify(manifest, null, 2) + '\n');
}
