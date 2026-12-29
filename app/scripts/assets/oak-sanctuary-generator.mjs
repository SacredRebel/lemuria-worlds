// Oak Sanctuary, walkable: the founder's chosen R10 look on the project's own published Oak source (revision V42-A).
// assets/source/oak/build_oak_v34.py is that source, byte for byte; it is run here with numpy, then this file
//   1. simplifies its 1.48 million triangles to a browser size (surfaces move by at most a few millimetres to centimetres),
//   2. gives it the R10 finish: limewashed stone, visible timber grain, lit globes, a teal pond, finer leaves,
//   3. reads walls, furniture, floors and the pond off the same triangles as colliders, on two levels with its curved stair.
// R10's own Blender file is not in any repository, so this is R10's look on V42's geometry, not the R10 file.
// CONCEPT ONLY: a synthetic study; not surveyed, engineered, approved, placed or entitled.
// Usage: node scripts/assets/oak-sanctuary-generator.mjs [--source <folder already built by the Python source>]
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {deflateSync} from 'node:zlib';
import {simplify} from './mesh-simplify.mjs';

export const OAK_ID = 'estate-oak-sanctuary', OAK_COMMIT = '110622d5a1a676a4ed3112254cf9d4239731e698';
const STATUS = 'conceptual design study — not approved drawings; not surveyed, engineered or entitled';
/** The ground floor stands this far above the land, so the pond (0.42 m below the floor) is above it too. */
const LIFT = 0.62, UP = 3.5, CELL = 0.1;
/** Plan of the garden the house stands in, in the source's metres turned to the stair's direction: x, y, corner radius. */
const GARDEN = {x0: -30, x1: 30, y0: -17, y1: 37, r: 9};

// ---- The R10 finish. `from`: names in the source's own material list. tile: metres per texture repeat.
const FINISH = {
  limewash_stone: {name: 'Limewashed limestone', hex: '#c2b196', rough: 0.9, tex: 'limewash', tile: 3.2, from: ['Coursed warm limestone masonry']},
  plaster: {name: 'Lime plaster', hex: '#d8c9b0', rough: 0.92, tex: 'limewash', tile: 4.4, from: ['Natural lime plaster', 'Tadelakt lime plaster | wet areas']},
  render: {name: 'Warm white lime render', hex: '#e4dccb', rough: 0.88, tex: 'limewash', tile: 5, from: ['Exterior lime render | warm white']},
  stacked_stone: {name: 'Stacked limestone', hex: '#c4b293', rough: 0.88, tex: 'courses', tile: 1.6, from: ['Stacked limestone fireplace']},
  travertine: {name: 'Honed travertine', hex: '#c7b496', rough: 0.5, tex: 'travertine', tile: 2.4, from: ['Honed travertine paving', 'Honed travertine interior', 'Quartzite counters', 'Honed limestone | bath floors and walls', 'Sandstone step blocks', 'Decomposed granite path']},
  oak_floor: {name: 'Wide-plank oak', hex: '#b48a5c', rough: 0.55, tex: 'planks', tile: 1.6, from: ['Wide-plank white oak floor']},
  cedar: {name: 'Cedar soffit', hex: '#cf9a66', rough: 0.7, tex: 'planks', tile: 0.9, from: ['Cedar soffit slats', 'Thermo-cedar | sauna and decking']},
  timber: {name: 'Natural oak', hex: '#c09569', rough: 0.6, tex: 'grain', tile: 1.1, from: ['Natural oak joinery', 'Weathered teak | outdoor furniture']},
  smoked_oak: {name: 'Smoked oak', hex: '#7b563a', rough: 0.55, tex: 'grain', tile: 1.1, from: ['Smoked oak joinery', 'Book spines']},
  bronze: {name: 'Dark bronze', hex: '#5a4430', rough: 0.45, metal: 0.35, from: ['Dark bronze', 'Blackened steel firebox', 'Matte black metal', 'Brushed stainless | appliances']},
  glass: {name: 'Low-iron glass', hex: '#cfe3e2', rough: 0.05, alpha: 0.16, from: ['Low-iron architectural glass']},
  water: {name: 'Teal pond water', hex: '#527f7d', rough: 0.12, tex: 'ripples', tile: 6, from: ['Natural swimming pond water', 'Hot pool water | stone basin']},
  meadow: {name: 'Native meadow', hex: '#66733f', rough: 1, tex: 'sedum', tile: 3, from: ['Native meadow ground', 'Pond bed | river stone and silt']},
  sedum: {name: 'Living sedum roof', hex: '#71835a', rough: 1, tex: 'sedum', tile: 2, from: ['Living sedum roof']},
  boulder: {name: 'Granite boulder', hex: '#a39c90', rough: 0.95, tex: 'limewash', tile: 1.5, from: ['Granite boulder', 'Oak bark']},
  linen: {name: 'Ivory bouclé', hex: '#e6dfd1', rough: 1, tex: 'weave', tile: 0.5, from: ['Oat linen upholstery', 'Ivory boucle', 'Hand-loomed wool rug']},
  textile: {name: 'Sage wool', hex: '#87957c', rough: 1, tex: 'weave', tile: 0.5, from: ['Sage wool textile', 'Painted canvas | original artwork']},
  terracotta: {name: 'Terracotta', hex: '#b5714c', rough: 0.9, tex: 'limewash', tile: 1.4, from: ['Terracotta planter', 'Terracotta clay | wine room and oven']},
  ceramic: {name: 'Matte ceramic', hex: '#ece8df', rough: 0.35, from: ['Matte ceramic', 'Silvered mirror']},
  lamp: {name: 'Lit globe', hex: '#ffe2c0', rough: 1, glow: [1, 0.74, 0.5], from: ['Warm pendant source', 'Handwoven rattan shade', 'Linen lamp shade']},
  fire: {name: 'Fire', hex: '#ffb066', rough: 1, glow: [1, 0.42, 0.12], from: ['Fire glow']},
  oak_leaf: {name: 'Olive and oak leaves', hex: '#55694a', rough: 0.9, twoSided: true, from: ['Olive foliage', 'Coast live oak foliage', 'Manzanita and sage shrubs']},
  reeds: {name: 'Reeds and grasses', hex: '#8a9356', rough: 0.95, twoSided: true, from: ['Reeds and rushes | regeneration zone', 'Deer grass blades']},
  lavender: {name: 'Lavender', hex: '#6f6aa6', rough: 0.95, twoSided: true, from: ['Lavender and salvia drifts']},
};
const LEAFY = new Set(['oak_leaf', 'reeds', 'lavender']);
const USE = [[/bed|suite \d$|step-free/i, 'bed'], [/bath|powder|steam|sauna|plunge|spa/i, 'bath'], [/kitchen|scullery|wine/i, 'kitchen'], [/library|studio/i, 'study'], [/entry|coat|vestibule/i, 'entry'], [/gallery|dressing/i, 'link']];

// ---- Small tiling grey pictures (multiplied by the finish colour), written as PNG.
function noise(size, period, seed) { // smooth value noise that repeats every `size` pixels
  const n = Math.round(size / period), g = new Float64Array(n * n); let s = seed >>> 0;
  for (let i = 0; i < g.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; g[i] = s / 4294967296; }
  const f = (t) => t * t * (3 - 2 * t);
  return (x, y) => { const u = ((x / period) % n + n) % n, v = ((y / period) % n + n) % n, i = Math.floor(u), k = Math.floor(v), a = f(u - i), b = f(v - k), at = (p, q) => g[(q % n) * n + (p % n)];
    return (at(i, k) * (1 - a) + at(i + 1, k) * a) * (1 - b) + (at(i, k + 1) * (1 - a) + at(i + 1, k + 1) * a) * b; };
}
const SIZE = 256, TAU = Math.PI * 2;
const PICTURE = {
  limewash: () => { const a = noise(SIZE, 64, 3), b = noise(SIZE, 16, 5), c = noise(SIZE, 4, 7); return (x, y) => 0.70 + 0.2 * a(x, y) + 0.12 * b(x, y) + 0.05 * c(x, y); },
  courses: () => { const a = noise(SIZE, 32, 11), c = noise(SIZE, 4, 13), rows = 10, h = SIZE / rows; return (x, y) => { const r = Math.floor(y / h), w = SIZE / (3 + (r * 7) % 3), q = ((x + r * 47) % SIZE), i = Math.floor(q / w), joint = (y % h) < 2 || (q % w) < 2;
    return joint ? 0.5 : 0.72 + 0.16 * (((r * 31 + i * 17) % 11) / 11) + 0.1 * a(x, y) + 0.06 * c(x, y); }; },
  travertine: () => { const a = noise(SIZE, 64, 17), b = noise(SIZE, 8, 19); return (x, y) => ((x % 128) < 1 || (y % 128) < 1 ? 0.72 : 0.84) + 0.1 * Math.sin((y / SIZE * 4 + a(x, y)) * TAU) * 0.5 + 0.08 * b(x, y); },
  planks: () => { const a = noise(SIZE, 32, 23), n = 8, h = SIZE / n; return (x, y) => { const r = Math.floor(y / h), g = Math.sin((y * 0.55 + 7 * a(x / 4, y * 2 + r * 31)) * 1.6); return (y % h) < 1.6 ? 0.45 : 0.74 + 0.16 * ((r * 5) % 8) / 8 + 0.08 * g; }; },
  grain: () => { const a = noise(SIZE, 32, 29), b = noise(SIZE, 4, 31); return (x, y) => 0.82 + 0.1 * Math.sin((x / SIZE * 9 + 1.6 * a(x, y / 4)) * TAU) + 0.08 * b(x, y / 4); },
  sedum: () => { const a = noise(SIZE, 32, 37), b = noise(SIZE, 4, 41), c = noise(SIZE, 2, 43); return (x, y) => 0.5 + 0.2 * a(x, y) + 0.18 * b(x, y) + 0.14 * c(x, y); },
  weave: () => (x, y) => 0.88 + 0.06 * Math.sin(x / SIZE * TAU * 16) * Math.cos(y / SIZE * TAU * 16),
  ripples: () => { const a = noise(SIZE, 64, 47), b = noise(SIZE, 16, 53); return (x, y) => 0.78 + 0.12 * a(x, y) + 0.08 * Math.sin((y / SIZE * 14 + 2 * b(x, y)) * TAU) * a(y, x); },
};
const CRC = Int32Array.from({length: 256}, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
function greyPng(f) {
  const raw = Buffer.alloc((SIZE + 1) * SIZE);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) raw[y * (SIZE + 1) + 1 + x] = Math.round(255 * Math.min(1, Math.max(0, f(x, y))));
  const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]); let c = -1; for (const q of body) c = CRC[(c ^ q) & 255] ^ (c >>> 8); const out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeInt32BE(~c, body.length + 4); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(SIZE, 0); head.writeUInt32BE(SIZE, 4); head[8] = 8;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, {level: 9})), chunk('IEND', Buffer.alloc(0))]);
}

const r2 = (q) => +q.toFixed(2);

// ---- The source model.
export function readSource(dir) {
  const b = readFileSync(join(dir, 'scene.bin')), nv = b.readInt32LE(4), nt = b.readInt32LE(8), cut = (at, n) => b.buffer.slice(b.byteOffset + at, b.byteOffset + at + n);
  const json = (f) => JSON.parse(readFileSync(join(dir, f), 'utf8')), program = json('program.json'), parts = json('components.json').components; let s = 0;
  for (const c of parts) { c.start = s; s += c.triangles; }
  if (s !== nt) throw Error('Oak source: parts do not add up to the model');
  const P = new Float32Array(cut(16, nv * 12)), N = new Float32Array(cut(16 + nv * 12, nv * 12)), T = new Int32Array(cut(16 + nv * 32, nt * 16));
  // The source's own renderer draws both sides of a face; browsers draw the front only. Turn each face to agree with its normals.
  for (let t = 0; t < nt; t++) { const [a, b, c] = [0, 1, 2].map((j) => T[t * 4 + j] * 3), u = [0, 1, 2].map((q) => P[b + q] - P[a + q]), w = [0, 1, 2].map((q) => P[c + q] - P[a + q]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (n.reduce((q, v, i) => q + v * (N[a + i] + N[b + i] + N[c + i]), 0) < 0) { const v = T[t * 4 + 1]; T[t * 4 + 1] = T[t * 4 + 2]; T[t * 4 + 2] = v; } }
  return {P, T, parts, program, plan: json('plan_data.json')};
}
const finishOf = (names) => names.map((n) => { const k = Object.keys(FINISH).find((q) => FINISH[q].from.includes(n)); return k ?? null; });

/** The plan turned so the stair, which curves by only 13 cm over its run, climbs along x. */
export function frame(program) {
  const {crescent_centre: [cx, cy], r_outer_m: R, stair} = program.parameters, r = R - 1 - stair.width_m / 2, d = stair.going_m / r, p0 = 7 * Math.PI / 180, p1 = p0 + (stair.risers - 1) * d;
  const at = (a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)], a = at(p0), b = at(p1), t = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(t), s = Math.sin(t);
  const turn = (x, y) => [x * c + y * s, -x * s + y * c];
  const A = turn(...a), B = turn(...b), mid = turn(...at((p0 + p1) / 2)), y = (A[1] + mid[1]) / 2; // between the chord and the bow of the arc
  return {turn, angle: t, centre: turn(cx, cy), stair: {x0: A[0], x1: B[0], y, width: stair.width_m, risers: stair.risers, riser: stair.riser_m, going: stair.going_m}};
}
const gardenIn = (x, y) => { const g = GARDEN, qx = Math.min(g.x1 - g.r, Math.max(g.x0 + g.r, x)), qy = Math.min(g.y1 - g.r, Math.max(g.y0 + g.r, y)), d = Math.hypot(x - qx, y - qy); return {d: d - g.r, x: d > g.r ? qx + (x - qx) / d * g.r : x, y: d > g.r ? qy + (y - qy) / d * g.r : y}; };

// Alternate pond panels are lift-and-slide doors in the source; one stands open by the kitchen, so the terrace can be reached.
// Degrees around the crescent, between two mullions.
const SLID = [{id: 'GLZ-G-E', a: 28.83, b: 34.43, name: 'Terrace doors'}];
function slid(src, c, t) {
  const d = SLID.find((q) => q.id === c.id); if (!d) return false;
  const [cx, cy] = src.program.parameters.crescent_centre, v = [0, 1, 2].map((j) => src.T[t * 4 + j] * 3), a = Math.atan2(v.reduce((s, i) => s + src.P[i] - cx, 0), v.reduce((s, i) => s + cy - src.P[i + 1], 0)) * 180 / Math.PI;
  return a > d.a + 0.15 && a < d.b - 0.15;
}

// ---- Shapes.
/** One soup per finish: turned positions (z up, floor 0), smooth normals and uv in metres. */
function shapes(src, fr, lod) {
  const {P, T, parts, program} = src, of = finishOf(program.materials), out = {}, rnd = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  const push = (k, p, n, uv) => { const q = out[k] ??= {p: [], n: [], uv: [], i: []}; q.p.push(p[0], p[1], Math.max(p[2], -LIFT)); q.n.push(...n); q.uv.push(...uv); return q.p.length / 3 - 1; };
  const [cx, cy] = fr.centre;
  // Texture directions follow the crescent: along the arc on walls, floors and ceilings, so planks and courses bend with the house.
  const uvOf = (x, y, z, n, k) => { if (k === 'water' || k === 'meadow') return [x, y]; // the arc's centre lies in the pond
     const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy) || 1, arc = Math.atan2(dx, -dy) * 27; if (Math.abs(n[2]) > 0.7) return [arc, r]; return Math.abs((n[0] * dx + n[1] * dy) / r) > 0.7 ? [arc, z] : [r, z]; };
  const CREASE = Math.cos(38 * Math.PI / 180);
  const emit = (k, {P: V, F}) => {
    const nt = F.length / 3, fn = [], at = new Map();
    for (let t = 0; t < nt; t++) { const [a, b, c] = [F[t * 3], F[t * 3 + 1], F[t * 3 + 2]].map((v) => [V[v * 3], V[v * 3 + 1], V[v * 3 + 2]]), u = b.map((q, i) => q - a[i]), w = c.map((q, i) => q - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); fn.push([...n.map((q) => q / (l || 1)), l]);
      for (let j = 0; j < 3; j++) { const v = F[t * 3 + j]; if (!at.has(v)) at.set(v, []); at.get(v).push(t); } }
    const made = new Map();
    for (let t = 0; t < nt; t++) { const f = fn[t]; if (!(f[3] > 1e-9)) continue; const id = [];
      for (let j = 0; j < 3; j++) { const v = F[t * 3 + j], n = [0, 0, 0]; for (const o of at.get(v)) { const g = fn[o]; if (g[3] > 1e-9 && g[0] * f[0] + g[1] * f[1] + g[2] * f[2] > CREASE) for (let c = 0; c < 3; c++) n[c] += g[c] * g[3]; }
        const l = Math.hypot(...n); const m = (l > 1e-9 ? n.map((q) => q / l) : f.slice(0, 3)), uv = uvOf(V[v * 3], V[v * 3 + 1], V[v * 3 + 2], f, k), key = v + ':' + m.map((q) => Math.round(q * 50)).join() + ':' + uv.map((q) => Math.round(q * 200)).join();
        let i = made.get(key); if (i === undefined) { i = push(k, [V[v * 3], V[v * 3 + 1], V[v * 3 + 2]], m, uv); made.set(key, i); } id.push(i); }
      out[k].i.push(...id); }
  };
  // A coast live oak is kept whole when it is rooted in the garden, and left out whole when it is not.
  const oaks = parts.find((q) => q.id === 'VEG-OAK'), roots = []; for (let t = oaks.start; t < oaks.start + oaks.triangles; t++) { const o = T[t * 4] * 3; if (of[T[t * 4 + 3]] === 'boulder' && P[o + 2] < 0.3) { const [x, y] = fr.turn(P[o], P[o + 1]); if (!roots.some((q) => Math.hypot(q[0] - x, q[1] - y) < 2)) roots.push([x, y]); } }
  const rooted = (x, y) => { let best = null, d = Infinity; for (const q of roots) { const e = Math.hypot(q[0] - x, q[1] - y); if (e < d) { d = e; best = q; } } return !!best && gardenIn(...best).d < -1.5; };
  for (const c of parts) {
    if (c.id === 'VEG-SHRUB' || /^DOOR-/.test(c.id)) continue; // wild scrub beyond the garden; inner doors are hung by the game (PlaceDoors), so no still leaf is drawn
    const leafy = /^VEG-/.test(c.id) || c.id === 'OUT-REGEN';
    if (lod && (c.collection === 'Interiors' || leafy || /^(OUT|LND-BOULDER|POOL-HOT|LND-COPING|BAL|ROOF-POST|STAIR|DOOR)/.test(c.id))) continue;
    const soup = {};
    for (let t = c.start; t < c.start + c.triangles; t++) { const k = of[T[t * 4 + 3]]; if (k && !(k === 'glass' && slid(src, c, t))) (soup[k] ??= []).push(t); }
    for (const [k, list] of Object.entries(soup)) {
      if (LEAFY.has(k)) { // leaf cards: cut to a leaf shape instead of a square, and thinned where there are very many
        const keep = {'VEG-LAV': 0.3, 'OUT-REGEN': 0.45, 'VEG-OAK': 0.5}[c.id] ?? 1, grow = {'VEG-OLIVE': 0.62, 'VEG-POT': 0.62, 'VEG-OAK': 0.85, 'VEG-LAV': 1.3}[c.id] ?? 1;
        if (k === 'reeds') { for (let i = 0; i + 2 < list.length; i += 3) { if (rnd(i + c.start) > keep) continue; for (const t of list.slice(i, i + 3)) { const v = [0, 1, 2].map((j) => T[t * 4 + j]), q = v.map((o) => [...fr.turn(P[o * 3], P[o * 3 + 1]), P[o * 3 + 2]]); if (q.some((o) => gardenIn(o[0], o[1]).d > -0.5)) continue; const id = q.map((o) => push(k, o, [0, 0, 1], [o[0], o[1]])); out[k].i.push(...id); } } continue; }
        for (let i = 0; i + 1 < list.length; i += 2) { if (rnd(i / 2 + c.start) > keep) continue;
          const a = T.subarray(list[i] * 4, list[i] * 4 + 3), b = T.subarray(list[i + 1] * 4, list[i + 1] * 4 + 3), ids = [...new Set([...a, ...b])]; if (ids.length !== 4) continue;
          const odd = [...b].find((o) => !a.includes(o)), lone = [...a].find((o) => !b.includes(o)), side = [...a].filter((o) => o !== lone), ring = [lone, side[0], odd, side[1]].map((o) => [...fr.turn(P[o * 3], P[o * 3 + 1]), P[o * 3 + 2]]);
          const m = [0, 1, 2].map((q) => ring.reduce((s, o) => s + o[q], 0) / 4); if (c.id === 'VEG-OAK' ? !rooted(m[0], m[1]) : gardenIn(m[0], m[1]).d > -0.6) continue;
          const e = [0, 1, 2, 3].map((j) => m.map((q, x) => q + ((ring[j][x] + ring[(j + 1) % 4][x]) / 2 - q) * grow * (j % 2 ? 0.75 : 1.5))), u = e[1].map((q, x) => q - e[0][x]), w = e[3].map((q, x) => q - e[0][x]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); if (!(l > 1e-9)) continue;
          const s = n[2] < 0 ? -1 / l : 1 / l, id = e.map((q) => push(k, q, n.map((o) => o * s), [q[0], q[1]])); out[k].i.push(id[0], id[1], id[2], id[0], id[2], id[3]); }
        continue;
      }
      const V = [], F = []; let n = 0;
      for (const t of list) {
        const v = [0, 1, 2].map((j) => T[t * 4 + j]).map((o) => [...fr.turn(P[o * 3], P[o * 3 + 1]), P[o * 3 + 2]]);
        if (c.id === 'LND-TERRAIN') { // the garden, cut to its edge; what lies under the water is not drawn
          if (v.every((q) => gardenIn(q[0], q[1]).d > 0) || v.every((q) => q[2] < -0.75)) continue;
          for (const q of v) { const g = gardenIn(q[0], q[1]); q[0] = g.x; q[1] = g.y; if (q[2] > -0.2) q[2] = -0.055; }
          if (Math.abs((v[1][0] - v[0][0]) * (v[2][1] - v[0][1]) - (v[1][1] - v[0][1]) * (v[2][0] - v[0][0])) < 1e-4) continue;
        } else if (c.id === 'VEG-OAK') { if (!rooted(v[0][0], v[0][1])) continue; } else if (/^(VEG|LND)/.test(c.id) && v.some((q) => gardenIn(q[0], q[1]).d > -0.3)) continue;
        for (const q of v) V.push(...q); F.push(n, n + 1, n + 2); n += 3;
      }
      if (!n) continue;
      const tol = lod ? 0.09 : c.id === 'LND-BOULDER' || c.id === 'OUT-REGEN' ? 0.13 : /^VEG/.test(c.id) ? 0.03 : c.id === 'LND-TERRAIN' ? 0.02 : /ROOF|VAULT/.test(c.id) ? 0.012 : c.collection === 'Interiors' ? 0.009 : 0.006;
      emit(k, simplify(V, F, tol));
    }
  }
  // One unbroken lawn just under the source's ground, everywhere but the pond: the source stops short of the walls in steps,
  // and cutting it to the garden's edge leaves gaps. `pond` is the source's own outline (f_pond), below zero on land.
  const pond = (x, y) => { const X = x * Math.cos(fr.angle) - y * Math.sin(fr.angle) - 1, Y = x * Math.sin(fr.angle) + y * Math.cos(fr.angle) - 24.5, a = Math.atan2(Y, X), r = 1 + 0.12 * Math.sin(3 * a + 0.7) + 0.07 * Math.sin(5 * a + 2.1); return (1 - Math.hypot(X / (19.5 * r), Y / (8.8 * r))) * 8; };
  for (let y = GARDEN.y0; y < GARDEN.y1; y += 0.5) { let from = null;
    for (let x = GARDEN.x0; x <= GARDEN.x1 + 0.5; x += 0.5) { const ok = x < GARDEN.x1 && [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]].every(([a, b]) => gardenIn(x + a, y + b).d <= 0.02 && pond(x + a, y + b) < -0.6);
      if (ok && from === null) from = x; if (!ok && from !== null) { const id = [[from, y], [x, y], [x, y + 0.5], [from, y + 0.5]].map(([a, b]) => push('meadow', [a, b, -0.066], [0, 0, 1], [a, b])); out.meadow.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); from = null; } } }
  // The garden's bank down to the land.
  const g = GARDEN, N = 24, edge = []; for (const [x, y, a] of [[g.x1 - g.r, g.y1 - g.r, 0], [g.x0 + g.r, g.y1 - g.r, 1], [g.x0 + g.r, g.y0 + g.r, 2], [g.x1 - g.r, g.y0 + g.r, 3]]) for (let i = 0; i <= N; i++) { const t = (a + i / N) * Math.PI / 2; edge.push([x + g.r * Math.cos(t), y + g.r * Math.sin(t), Math.cos(t), Math.sin(t)]); }
  for (let i = 0; i < edge.length; i++) { const a = edge[i], b = edge[(i + 1) % edge.length], id = [[a, 0, -0.055], [b, 0, -0.055], [b, 1.9, -LIFT], [a, 1.9, -LIFT]].map(([q, o, z]) => push('meadow', [q[0] + q[2] * o, q[1] + q[3] * o, z], [q[2] * 0.2836, q[3] * 0.2836, 0.959], [q[0] + q[2] * o, q[1] + q[3] * o])); out.meadow.i.push(id[0], id[3], id[1], id[3], id[2], id[1]); }
  return out;
}

// ---- What stops a body, read off the source triangles on a 10 cm plan grid.
class Plan {
  constructor() { this.x0 = GARDEN.x0 - 1; this.y0 = GARDEN.y0 - 1; this.w = Math.ceil((GARDEN.x1 - GARDEN.x0 + 2) / CELL); this.h = Math.ceil((GARDEN.y1 - GARDEN.y0 + 2) / CELL); }
  grid() { return new Uint8Array(this.w * this.h); }
  cell(x, y) { const i = Math.floor((x - this.x0) / CELL), k = Math.floor((y - this.y0) / CELL); return i < 0 || k < 0 || i >= this.w || k >= this.h ? -1 : k * this.w + i; }
  at(c) { return [this.x0 + (c % this.w + 0.5) * CELL, this.y0 + (Math.floor(c / this.w) + 0.5) * CELL]; }
  /** Marks the part of a triangle between two heights, seen from above. */
  mark(g, v, lo, hi, value = 1) {
    let poly = v;
    for (const [s, z] of [[1, lo], [-1, hi]]) { const next = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], da = s * (a[2] - z), db = s * (b[2] - z); if (da >= 0) next.push(a); if (da >= 0 !== db >= 0) { const t = da / (da - db); next.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), z]); } } poly = next; if (!poly.length) return; }
    for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05)); for (let j = 0; j <= n; j++) { const c = this.cell(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n); if (c >= 0) g[c] = value; } }
    const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
    for (let k = Math.floor((Math.min(...ys) - this.y0) / CELL); k <= (Math.max(...ys) - this.y0) / CELL; k++) for (let i = Math.floor((Math.min(...xs) - this.x0) / CELL); i <= (Math.max(...xs) - this.x0) / CELL; i++) {
      const x = this.x0 + (i + 0.5) * CELL, y = this.y0 + (k + 0.5) * CELL; let inn = false;
      for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) if ((poly[a][1] > y) !== (poly[b][1] > y) && x < (poly[b][0] - poly[a][0]) * (y - poly[a][1]) / (poly[b][1] - poly[a][1]) + poly[a][0]) inn = !inn;
      if (inn && i >= 0 && k >= 0 && i < this.w && k < this.h) g[k * this.w + i] = value;
    }
  }
  each(f) { for (let c = 0; c < this.w * this.h; c++) f(c, ...this.at(c)); }
  /** Covers the marked cells with few rectangles: [x0, x1, y0, y1]. */
  rects(g, want = (q) => q === 1) {
    const left = Uint8Array.from(g, (q) => want(q) ? 1 : 0), out = [];
    for (let k = 0; k < this.h; k++) for (let i = 0; i < this.w; i++) { if (!left[k * this.w + i]) continue;
      const span = (di, dk) => { let a = 1, b = 1; const row = (q) => { for (let j = 0; j < a; j++) if (!left[q * this.w + i + j]) return false; return true; }, col = (q) => { for (let j = 0; j < b; j++) if (!left[(k + j) * this.w + q]) return false; return true; };
        if (di) { while (i + a < this.w && col(i + a)) a++; while (k + b < this.h && row(k + b)) b++; } else { while (k + b < this.h && row(k + b)) b++; while (i + a < this.w && col(i + a)) a++; } return [a, b]; };
      const p = span(1), q = span(0), [a, b] = p[0] * p[1] >= q[0] * q[1] ? p : q;
      for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) left[(k + y) * this.w + i + x] = 0;
      out.push([this.x0 + i * CELL, this.x0 + (i + a) * CELL, this.y0 + k * CELL, this.y0 + (k + b) * CELL]); }
    return out;
  }
  /** Steps outward from `seeds` through cells that `pass`, labelling each with the nearest seed. */
  flood(seeds, pass, limit = Infinity) {
    const label = new Int16Array(this.w * this.h).fill(-1), d = new Float32Array(this.w * this.h).fill(Infinity), q = []; seeds.forEach(([c, l]) => { if (c >= 0) { label[c] = l; d[c] = 0; q.push(c); } });
    for (let at = 0; at < q.length; at++) { const c = q[at], i = c % this.w; if (d[c] >= limit) continue; for (const n of [i ? c - 1 : -1, i + 1 < this.w ? c + 1 : -1, c - this.w, c + this.w]) if (n >= 0 && n < label.length && label[n] < 0 && pass(n)) { label[n] = label[c]; d[n] = d[c] + 1; q.push(n); } }
    return label;
  }
}
/** Doorways get this much clear width in the walk (as in the other drawn homes), so nobody snags on a jamb. */
const DOOR_GAP = 1.25;
/** A cell counts as wall when a wall only touches it, so each box is drawn in by this much, back to about its true face. */
const TRIM = 0.04;
/** Two places the source furnishes too tightly to pass: the primary bedroom's bench and sofa, with the bath and morning
 * room beyond them, and the dining chair by the glass on the way to the terrace doors. Nothing drawn is moved; in these
 * lanes (turned plan metres, from, to, half-width) the furniture does not stop the walk. */
const LANES = [{level: 1, a: [-11.15, 7.2], b: [-10.9, 9.9], half: 0.5}, {level: 0, a: [9.48, 6.57], b: [10.03, 7.32], half: 0.7}];

export function navigation(src, fr) {
  const {P, T, parts, program, plan} = src, G = new Plan(), solid = [G.grid(), G.grid()], other = [G.grid(), G.grid()], floor = G.grid(), of = finishOf(program.materials), st = fr.stair;
  const tris = function* (c) { for (let t = c.start; t < c.start + c.triangles; t++) if (!(of[T[t * 4 + 3]] === 'glass' && slid(src, c, t))) yield [of[T[t * 4 + 3]], [0, 1, 2].map((j) => { const o = T[t * 4 + j]; return [...fr.turn(P[o * 3], P[o * 3 + 1]), P[o * 3 + 2]]; })]; };
  for (const c of parts) {
    if (c.id === 'FLR-U' || c.id === 'SLB-U') for (const [, v] of tris(c)) G.mark(floor, v, 3.45, 3.6);
    if (/^(LND-TERRAIN|LND-PAVE|VEG-SHRUB|VEG-LAV|DOOR|STAIR|FLR|CLG|LND-COPING|OUT-BEACH)/.test(c.id)) continue;
    for (const [k, v] of tris(c)) {
      if (LEAFY.has(k)) continue;
      if (c.id === 'POOL-POND' || (k === 'water' && c.collection === 'Landscape')) { G.mark(other[0], v, -1, 3); continue; }
      const arch = c.collection === 'Architecture' || /partition|fireplace/.test(c.bm_component) || (c.bm_component === 'room' && (k === 'plaster' || k === 'glass'));
      for (const l of [0, 1]) G.mark((arch ? solid : other)[l], v, l * UP + 0.25, l * UP + 1.9);
    }
  }
  const doors = [...plan.doors.ground.map((d) => [d, 0]), ...plan.doors.upper.map((d) => [d, 1])].map(([d, level]) => { const [x, y] = fr.turn(...d.at), n = fr.turn(...d.normal); return {name: `${d.id.replace('DOOR-', 'Door ')}: ${d.between}`, x, y, n, width: d.clear_width_m, height: d.clear_height_m, level, use: 'pass'}; });
  // The oak pivot door stands open 70 degrees about a point 0.45 m from its west jamb: the way in is beside the leaf.
  const wall = parts.find((c) => c.id === 'WAL-G-ARR'), plate = []; for (let t = wall.start; t < wall.start + wall.triangles; t++) for (let j = 0; j < 3; j++) { const o = T[t * 4 + j], x = P[o * 3], y = P[o * 3 + 1], z = P[o * 3 + 2]; if (Math.abs(x) < 1.2 && z > 0.015 && z < 0.025) plate.push(y); }
  const py = (Math.min(...plate) + Math.max(...plate)) / 2, [fx, fy] = fr.turn(0.36, py), fn = fr.turn(0, -1);
  doors.unshift({name: 'Front door', x: fx, y: fy, n: fn, width: 2, height: 3, level: 0, use: 'enter'});
  const [ox, oy] = program.parameters.crescent_centre;
  for (const d of SLID) { const c = parts.find((q) => q.id === d.id), a = (d.a + d.b) / 2 * Math.PI / 180, rs = []; for (let t = c.start; t < c.start + c.triangles; t++) if (slid(src, c, t)) for (let j = 0; j < 3; j++) { const o = T[t * 4 + j] * 3; rs.push(Math.hypot(P[o] - ox, P[o + 1] - oy)); }
    const R = rs.reduce((q, v) => q + v, 0) / rs.length, [x, y] = fr.turn(ox + R * Math.sin(a), oy - R * Math.cos(a)); doors.push({name: d.name, x, y, n: fr.turn(-Math.sin(a), Math.cos(a)), width: r2(R * (d.b - d.a) * Math.PI / 180 - 0.1), height: 3, level: 0, use: 'outside'}); }
  const inDoor = (d, x, y, gap, deep) => Math.abs((x - d.x) * d.n[1] - (y - d.y) * d.n[0]) < gap / 2 && Math.abs((x - d.x) * d.n[0] + (y - d.y) * d.n[1]) < deep;
  const halfW = st.width / 2 + 0.02, inStair = (x, y, a, b) => { const t = (x - st.x0) / (st.x1 - st.x0); return t >= a && t <= b && Math.abs(y - st.y) <= halfW; };
  const closed = solid.map((g) => Uint8Array.from(g)); // walls with every door shut, to tell rooms apart
  G.each((c, x, y) => {
    for (const d of doors) if (inDoor(d, x, y, d.width + 0.3, 0.12)) closed[d.level][c] = 1;
    for (const d of doors) if (inDoor(d, x, y, d.use === 'enter' ? 1.2 : DOOR_GAP, 0.5)) { solid[d.level][c] = 0; if (inDoor(d, x, y, d.use === 'enter' ? 1.2 : 0.95, 0.5)) other[d.level][c] = 0; }
    const t = (x - st.x0) / (st.x1 - st.x0), side = Math.abs(y - st.y);
    // Below: the stair is open at its foot, closed along both sides and at its head. Above: open at its head only.
    if (inStair(x, y, -0.12, 0.97)) { solid[0][c] = 0; other[0][c] = 0; } else if (t > 0.03 && t < 1.03 && side < halfW + 0.12) solid[0][c] = 1;
    if (inStair(x, y, 0.45, 1.12)) { solid[1][c] = 0; other[1][c] = 0; floor[c] = 1; } else if (t > 0.35 && t < 0.9 && side < halfW + 0.12) solid[1][c] = 1;
    if (inStair(x, y, -0.3, 0.45)) solid[1][c] = 1;
    if (t >= 0.9 && t < 1.2 && y > st.y && side < halfW + 0.5) solid[1][c] = 0, floor[c] = 1; // the guard's last hand's breadth, at the landing
    for (const {level, a, b, half} of LANES) { const w = [b[0] - a[0], b[1] - a[1]], q = Math.max(0, Math.min(1, ((x - a[0]) * w[0] + (y - a[1]) * w[1]) / (w[0] ** 2 + w[1] ** 2))); if (Math.hypot(x - a[0] - q * w[0], y - a[1] - q * w[1]) < half) other[level][c] = 0; }
    if (!floor[c] && !solid[1][c]) other[1][c] = 2; // no floor to stand on upstairs
  });
  const shut = (l) => (c) => solid[l][c] || other[l][c];
  // Cells a body can stand on: a round body (residence-walk.ts, `round`), 0.35 m and a 3 cm margin from every box.
  const disc = []; for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) if (Math.hypot(Math.max(0, Math.abs(a) * CELL - 0.05 + TRIM - 0.03), Math.max(0, Math.abs(b) * CELL - 0.05 + TRIM - 0.03)) < 0.35) disc.push([a, b]);
  const stand = [0, 1].map((l) => { const g = G.grid().fill(1), stop = shut(l); for (let k = 0; k < G.h; k++) for (let i = 0; i < G.w; i++) if (stop(k * G.w + i)) for (const [a, b] of disc) if (i + a >= 0 && k + b >= 0 && i + a < G.w && k + b < G.h) g[(k + b) * G.w + i + a] = 0; return g; });
  const outside = [fx + fn[0] * 3, fy + fn[1] * 3], reach0 = G.flood([[G.cell(...outside), 0]], (c) => stand[0][c]), head = G.cell(st.x1 - 0.3, st.y), reach1 = G.flood([[head, 0]], (c) => stand[1][c]), reach = [reach0, reach1];
  // Rooms: the source's own labels, spread through each floor with the doors shut; the great room is its ellipse.
  const rooms = [], area = program.rooms, ell = program.parameters.great_room_ellipse_semi_axes_m, back = (x, y) => { const c = Math.cos(fr.angle), s = Math.sin(fr.angle); return [x * c - y * s, x * s + y * c]; };
  for (const [l, key] of [[0, 'ground'], [1, 'upper']]) {
    const labels = plan.labels[key].filter(([n]) => !/^UP /.test(n)), names = labels.map(([n]) => n), inside = G.grid();
    for (const c of parts) if (c.id === (l ? 'FLR-U' : 'FLR-G')) for (const [, v] of tris(c)) G.mark(inside, v, l * UP - 0.05, l * UP + 0.05);
    const great = names.length; if (!l) names.push('Great room');
    const inGreat = (c) => { if (l) return false; const [X, Y] = back(...G.at(c)); return (X / (ell[0] - 0.3)) ** 2 + ((Y - 5.5) / (ell[1] - 0.3)) ** 2 < 1; };
    const near = (p) => { const c = G.cell(...fr.turn(...p)); if (!closed[l][c]) return c; const f = G.flood([[c, 0]], () => true, 12); let best = c, bd = Infinity; for (let q = 0; q < f.length; q++) if (f[q] === 0 && !closed[l][q]) { const [a, b] = G.at(q), [x, y] = G.at(c), d = Math.hypot(a - x, b - y); if (d < bd) { bd = d; best = q; } } return best; };
    // The gallery is one long walk along the arrival wall: it is seeded all the way along, wherever no door or wall is between.
    const g0 = names.findIndex((n) => /^Entry hall|^Gallery bridge/.test(n)), along = G.flood([[near(labels[g0][1]), 0]], (c) => inside[c] && !closed[l][c]), line = [];
    for (let a = -58; a <= 58; a += 0.5) { const t = a * Math.PI / 180, c = G.cell(...fr.turn(ox + 30 * Math.sin(t), oy - 30 * Math.cos(t))); if (along[c] === 0) line.push([c, g0]); }
    let map = G.flood([...labels.map(([, p], i) => [near(p), i]), ...line], (c) => inside[c] && !closed[l][c] && !inGreat(c));
    if (!l) for (let c = 0; c < map.length; c++) if (inGreat(c) && inside[c]) map[c] = great;
    map = G.flood([...map].flatMap((v, c) => v < 0 ? [] : [[c, v]]), (c) => inside[c], 9); // into wall thickness and doorways
    for (const [i, name] of names.entries()) {
      const cells = []; for (let c = 0; c < map.length; c++) if (map[c] === i) cells.push(c); if (!cells.length) throw Error('Oak: no space found for ' + name);
      let spot = null, best = -Infinity; const [mx, my] = cells.reduce((s, c) => { const [x, y] = G.at(c); return [s[0] + x / cells.length, s[1] + y / cells.length]; }, [0, 0]);
      for (const c of cells) if (reach[l][c] === 0) { let clear = 0; while (clear < 8 && [c - clear - 1, c + clear + 1, c - (clear + 1) * G.w, c + (clear + 1) * G.w].every((q) => stand[l][q] && map[q] === i)) clear++; const [x, y] = G.at(c), score = clear * 0.35 - Math.hypot(x - mx, y - my); if (!inStair(x, y, -0.2, 1.2) && score > best) { best = score; spot = [x, y]; } }
      const one = Uint8Array.from(map, (v) => v === i ? 1 : 0), pieces = G.rects(one).filter(([a, b, c, d]) => (b - a) * (d - c) >= 0.03);
      rooms.push({name, use: name === 'Great room' || /Media|Dining|morning/i.test(name) ? 'living' : USE.find(([re]) => re.test(name))?.[1] ?? 'living', level: l, pieces, spot, area: +(cells.length * CELL * CELL).toFixed(1)});
    }
  }
  // Outdoors, one place to go to: the terrace between the great room and the pond.
  const deck = G.grid(); let spot = null, best = -Infinity; const [tx, ty] = fr.turn(0.5, 13.6);
  G.each((c, x, y) => { const [X, Y] = back(x, y), e = ((X / ell[0]) ** 2 + ((Y - 5.5) / ell[1]) ** 2), r = Math.hypot(X - ox, Y - oy); if (e < 1.02 || r > 17.6 || Math.abs(X) > 13 || Y > 18 || other[0][c]) return; deck[c] = 1; if (reach[0][c] === 0) { const q = -Math.hypot(x - tx, y - ty); if (q > best) { best = q; spot = [x, y]; } } });
  rooms.push({name: 'Pond terrace', use: 'terrace', level: 0, pieces: G.rects(deck).filter(([a, b, c, d]) => (b - a) * (d - c) >= 0.05), spot, area: 0});
  const count = (l) => reach[l].reduce((s, v) => s + (v === 0), 0);
  return {G, solid, other, reach, doors, rooms, stair: st, front: {x: fx, y: fy, n: fn}, area, reached: [count(0), count(1)]};
}

// ---- Into glTF: metres, Y up, the approach at +Z, the origin on the land under the centre of the walls.
function interaction(nav) {
  const {G, solid, other, doors, rooms, stair: s, front} = nav, boxes = (g, l, kind, want) => G.rects(g, want).map(([x0, x1, y0, y1]) => ({x0, x1, y0, y1, y: l * UP + LIFT, kind})), walls = [0, 1].flatMap((l) => boxes(solid[l], l, 'wall'));
  const cx = r2((Math.min(...walls.map((b) => b.x0)) + Math.max(...walls.map((b) => b.x1))) / 2), cz = r2((Math.min(...walls.map((b) => -b.y1)) + Math.max(...walls.map((b) => -b.y0))) / 2);
  const box = (b) => ({min: [r2(b.x0 + TRIM - cx), r2(b.y + 0.05), r2(-b.y1 + TRIM - cz)], max: [r2(b.x1 - TRIM - cx), r2(b.y + 2), r2(-b.y0 - TRIM - cz)], kind: b.kind}), rect = (x0, x1, y0, y1) => ({x0: r2(x0 - cx), x1: r2(x1 - cx), z0: r2(-y1 - cz), z1: r2(-y0 - cz)}), at = (x, y, z) => [r2(x - cx), r2(z), r2(-y - cz)];
  const hull = (list) => rect(Math.min(...list.map((q) => q[0])), Math.max(...list.map((q) => q[1])), Math.min(...list.map((q) => q[2])), Math.max(...list.map((q) => q[3])));
  const g = GARDEN, site = rect(g.x0 + 2.8, g.x1 - 2.8, g.y0 + 1, g.y1 - 1), up = rooms.filter((r) => r.level).flatMap((r) => r.pieces), upper = hull(up), m = 3.6;
  const out = {
    markers: {entry: at(front.x + front.n[0] * 1.6, front.y + front.n[1] * 1.6, LIFT), exit: at(front.x + front.n[0] * 6, front.y + front.n[1] * 6, LIFT), insideSpawn: at(front.x - front.n[0] * 1.4, front.y - front.n[1] * 1.4, LIFT)},
    doors: doors.map((d) => ({name: d.name, position: at(d.x, d.y, d.level * UP + LIFT), normal: [+d.n[0].toFixed(4), +(-d.n[1]).toFixed(4)], width: d.width, height: d.height, interaction: d.use, level: d.level, ...(d.use === 'enter' ? {leaf: 'none'} : {})})),
    colliders: walls.map(box), obstacles: [0, 1].flatMap((l) => [...boxes(other[l], l, 'furniture'), ...boxes(other[l], l, 'open air', (q) => q === 2)]).map(box),
    levels: [{index: 0, y: LIFT, name: 'ground'}, {index: 1, y: r2(UP + LIFT), name: 'upper', floors: [{x0: r2(upper.x0 - m), x1: r2(upper.x1 + m), z0: r2(upper.z0 - m), z1: r2(upper.z1 + m)}]}],
    stairs: [{name: 'Cantilevered oak stair', from: 0, to: 1, bottom: at(s.x0, s.y, LIFT), top: at(s.x1, s.y, UP + LIFT), width: s.width, risers: s.risers, riser: s.riser, going: s.going, rect: rect(s.x0, s.x1, s.y - s.width / 2, s.y + s.width / 2)}],
    rooms: rooms.map((r) => ({name: r.name, use: r.use, level: r.level, rect: hull(r.pieces), parts: r.pieces.map((p) => rect(...p)), spot: r.spot && at(r.spot[0], r.spot[1], r.level * UP + LIFT), area: r.area})),
    round: true, raised: [{...rect(g.x0, g.x1, g.y0, g.y1), y: LIFT}], site,
  };
  // Upstairs is bounded by one rectangle; whatever in it has no floor is an 'open air' box, so drop those beyond it.
  const F = out.levels[1].floors[0]; out.obstacles = out.obstacles.filter((b) => b.kind !== 'open air' || (b.max[0] > F.x0 && b.min[0] < F.x1 && b.max[2] > F.z0 && b.min[2] < F.z1));
  return {ix: out, centre: [cx, cz]};
}

const linear = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return +(c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4).toFixed(4); });
function morton(p) { const q = (v) => Math.max(0, Math.min(1023, Math.floor((v + 40) * 12))); let m = 0; for (let b = 9; b >= 0; b--) for (const v of p) m = m * 2 + ((q(v) >> b) & 1); return m; }

export function compileOak(src, lod = 0) {
  const fr = frame(src.program), nav = navigation(src, fr), {ix, centre: [cx, cz]} = interaction(nav), soup = shapes(src, fr, lod), chunks = []; let size = 0, triangles = 0;
  const j = {asset: {version: '2.0', generator: 'Lemuria Oak Sanctuary v1', extras: {concept: OAK_ID, name: 'Oak Sanctuary', lod, status: STATUS, units: 'metre', up: '+Y', front: '+Z', origin: 'grade, footprint centre', source: {repository: 'SacredRebel/black-mountain-spatial', commit: OAK_COMMIT, revision: src.program.revision}, look: 'R10 finish, recreated; not the R10 Blender file', turnDegrees: +(fr.angle * 180 / Math.PI).toFixed(3)}},
    extensionsUsed: lod ? ['KHR_mesh_quantization'] : ['KHR_mesh_quantization', 'KHR_texture_transform'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{nodes: [0, 1]}], nodes: [{name: OAK_ID, mesh: 0}, {name: 'interaction', extras: ix}], meshes: [{name: OAK_ID, primitives: []}], materials: [], accessors: [], bufferViews: [], buffers: []};
  const view = (data, target) => { const b = Buffer.from(data.buffer, data.byteOffset, data.byteLength), pad = (4 - b.length % 4) % 4; j.bufferViews.push({buffer: 0, byteOffset: size, byteLength: b.length, ...(target ? {target} : {})}); chunks.push(b, Buffer.alloc(pad)); size += b.length + pad; return j.bufferViews.length - 1; };
  const accessor = (data, componentType, type, target, extra = {}) => { const width = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4}[type]; j.accessors.push({bufferView: view(data, target), componentType, count: data.length / width, type, ...extra}); return j.accessors.length - 1; };
  const normals = (data) => { j.accessors.push({bufferView: view(data, 34962), componentType: 5120, normalized: true, count: data.length / 4, type: 'VEC3'}); j.bufferViews.at(-1).byteStride = 4; return j.accessors.length - 1; };
  const pictures = {}, picture = (k) => { if (!(k in pictures)) { j.images ??= []; j.textures ??= []; j.samplers ??= [{magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497}]; j.images.push({mimeType: 'image/png', bufferView: view(greyPng(PICTURE[k]())), name: k}); j.textures.push({sampler: 0, source: j.images.length - 1}); pictures[k] = j.textures.length - 1; } return pictures[k]; };
  const add = (key, q, colour) => {
    const n = q.p.length / 3, p = new Float32Array(n * 3), m = new Int8Array(n * 4), min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
    for (let i = 0; i < n; i++) { const a = [q.p[i * 3] - cx, q.p[i * 3 + 2] + LIFT, -q.p[i * 3 + 1] - cz], b = [q.n[i * 3], q.n[i * 3 + 2], -q.n[i * 3 + 1]]; for (let c = 0; c < 3; c++) { p[i * 3 + c] = a[c]; m[i * 4 + c] = Math.round(b[c] * 127); min[c] = Math.min(min[c], p[i * 3 + c]); max[c] = Math.max(max[c], p[i * 3 + c]); } }
    // Neighbours in space are neighbours in the file, so the camera's line-of-sight test can skip whole blocks.
    const order = Array.from({length: q.i.length / 3}, (_, t) => [morton([0, 1, 2].map((c) => (p[q.i[t * 3] * 3 + c] + p[q.i[t * 3 + 1] * 3 + c] + p[q.i[t * 3 + 2] * 3 + c]) / 3)), t]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), idx = n > 65535 ? new Uint32Array(q.i.length) : new Uint16Array(q.i.length);
    order.forEach(([, t], o) => { for (let c = 0; c < 3; c++) idx[o * 3 + c] = q.i[t * 3 + c]; });
    const attributes = {POSITION: accessor(p, 5126, 'VEC3', 34962, {min, max}), NORMAL: normals(m)};
    if (FINISH[key].tex && !lod) attributes.TEXCOORD_0 = accessor(Float32Array.from(q.uv), 5126, 'VEC2', 34962);
    if (colour) attributes.COLOR_0 = accessor(Float32Array.from(colour), 5126, 'VEC4', 34962);
    const f = FINISH[key], material = {name: colour ? 'massing' : key, pbrMetallicRoughness: {baseColorFactor: colour ? [1, 1, 1, 1] : [...linear(f.hex), f.alpha ?? 1], metallicFactor: f.metal ?? 0, roughnessFactor: colour ? 0.9 : f.rough}};
    if (f.alpha) material.alphaMode = 'BLEND'; if (f.twoSided || f.alpha || key === 'render' || key === 'water') material.doubleSided = true; if (f.glow && !colour) material.emissiveFactor = f.glow;
    if (f.tex && !lod) material.pbrMetallicRoughness.baseColorTexture = {index: picture(f.tex), extensions: {KHR_texture_transform: {scale: [+(1 / f.tile).toFixed(4), +(1 / f.tile).toFixed(4)]}}};
    j.materials.push(material); j.meshes[0].primitives.push({attributes, indices: accessor(idx, n > 65535 ? 5125 : 5123, 'SCALAR', 34963), material: j.materials.length - 1}); triangles += q.i.length / 3;
  };
  const keys = Object.keys(FINISH).filter((k) => soup[k]?.i.length);
  if (lod) { const all = {p: [], n: [], i: []}, colour = []; for (const k of keys) if (k !== 'glass') { const o = all.p.length / 3, q = soup[k], c = [...linear(FINISH[k].hex).map((v) => v * 0.85), 1]; for (const v of q.p) all.p.push(v); for (const v of q.n) all.n.push(v); for (const i of q.i) all.i.push(i + o); for (let i = 0; i < q.p.length / 3; i++) colour.push(...c); } add('render', all, colour); if (soup.glass) add('glass', soup.glass); }
  else for (const k of keys) add(k, soup[k]);
  j.buffers.push({byteLength: size});
  const text = Buffer.from(JSON.stringify(j)), head = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]), out = Buffer.alloc(28 + head.length + size);
  out.writeUInt32LE(0x46546c67, 0); out.writeUInt32LE(2, 4); out.writeUInt32LE(out.length, 8); out.writeUInt32LE(head.length, 12); out.writeUInt32LE(0x4e4f534a, 16); head.copy(out, 20); out.writeUInt32LE(size, 20 + head.length); out.writeUInt32LE(0x004e4942, 24 + head.length); Buffer.concat(chunks).copy(out, 28 + head.length);
  const xs = ix.colliders.flatMap((c) => [c.min[0], c.max[0]]), zs = ix.colliders.flatMap((c) => [c.min[2], c.max[2]]);
  return {bytes: out, triangles, drawCalls: j.meshes[0].primitives.length, ix, keys, reached: nav.reached, footprint: {width: r2(Math.max(...xs) - Math.min(...xs)), depth: r2(Math.max(...zs) - Math.min(...zs)), height: r2(Math.max(...j.accessors.filter((a) => a.type === 'VEC3' && a.max).map((a) => a.max[1])))}};
}

/** The manifest row the estates page reads, in the shape the other estates use. */
export function oakSummary(r, src, lod) {
  const row = {id: OAK_ID + (lod ? '-lod1' : ''), concept: OAK_ID, name: 'Oak Sanctuary', lod, file: OAK_ID + (lod ? '-lod1' : '') + '.glb', triangles: r.triangles, drawCalls: r.drawCalls, bytes: r.bytes.length, colliders: r.ix.colliders.length, doors: r.ix.doors.length, rooms: r.ix.rooms.length, stairs: 1};
  if (lod) return row;
  return {...row, area: src.program.enclosed_area_m2.total, idea: `A crescent of stone and oak around a swimming pond, with a domed great room at its centre. The R10 look on the V42 drawings: ${r.ix.rooms.length} rooms on two floors, ${Math.round(src.program.enclosed_area_m2.total)} m².`,
    drawing: {id: src.program.id, revision: src.program.revision, commit: OAK_COMMIT}, materials: r.keys.filter((k) => !/leaf|reeds|meadow|fire$/.test(k)).slice(0, 12).map((key) => ({key, name: FINISH[key].name, hex: FINISH[key].hex})),
    roomNames: r.ix.rooms.map((q) => q.name), floors: 2, doorways: r.ix.doors.length, stair: 'Cantilevered oak stair', footprint: r.footprint};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const repo = fileURLToPath(new URL('../../../', import.meta.url)), given = process.argv.indexOf('--source'), dir = given > 0 ? process.argv[given + 1] : join(repo, 'app/.cache/oak-sanctuary'), out = join(repo, 'assets/export/worlds/estates');
  if (given < 0) { mkdirSync(dir, {recursive: true}); execFileSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), ['-B', join(repo, 'assets/source/oak/build_oak_v34.py'), dir], {stdio: ['ignore', 'ignore', 'inherit']}); }
  const src = readSource(dir), rows = [0, 1].map((lod) => { const r = compileOak(src, lod); writeFileSync(join(out, OAK_ID + (lod ? '-lod1' : '') + '.glb'), r.bytes); console.log('lod' + lod, r.triangles, r.drawCalls, r.bytes.length, 'colliders', r.ix.colliders.length, 'obstacles', r.ix.obstacles.length, 'reach', r.reached); return oakSummary(r, src, lod); });
  const path = join(out, 'manifest.json'); if (!existsSync(path)) throw Error('Run founding-estate-generator.mjs first'); const m = JSON.parse(readFileSync(path, 'utf8'));
  m.assets = [...rows, ...m.assets.filter((a) => a.concept !== OAK_ID)]; writeFileSync(path, JSON.stringify(m, null, 2) + '\n');
}
