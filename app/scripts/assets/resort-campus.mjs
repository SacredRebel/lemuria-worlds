// The resort campus (L66): where the buildings, water, paths and planting stand in relation to each other.
// A PACKAGE LAYOUT, NOT A SITE PLAN. It has its own flat-to-rolling ground and its own origin; no parcel, survey or map
// position is implied. The project's own land checks find no approved spot for a resort of this size (see docs).
// Metres; x east, z south (arrival side), y up. A building's front faces its yaw: 0 = south, PI/2 = east.
import {rng} from './resort-fittings.mjs';
const Q = Math.PI / 2;
export const PLACES = [
  ['resort-arrival-house', 0, 110, 0], ['resort-retreat-lodge', -72, 40, Q], ['resort-orchard-table', 64, 46, -Q], ['resort-international-healing-center', 0, -100, 0],
  ['resort-water-court', -68, -36, Q], ['drawn-c-retreat-spa', -116, -30, Q], ['l63-wr-01-thermal-bath-house', -112, -85, 0], ['l63-wr-06-sauna-and-plunge-pavilion', -40, -34, 0.9],
  ['l63-wr-02-movement-hall', 60, -52, -0.5], ['resort-meadow-yoga-pavilion', 88, -78, -0.6], ['resort-still-water-pavilion', 34, -21, -2.2], ['l63-wr-05-guest-lodge-of-three-courts', -142, 44, 0],
  ['drawn-d-healing-kitchen-hall', 47, -96, -Q], ['drawn-d-healing-pav1', -44, -124, 0.35], ['drawn-d-healing-pav1', 40, -132, -0.35], ['drawn-d-healing-pav1', -2, -142, 0], ['drawn-p-gardens-gh1', 105, 100, 0],
  ...[[122, 34], [122, 4], [122, -26], [164, 20], [164, -10]].map(([x, z]) => ['resort-garden-suites', x, z, 0]),
  ...Array.from({length: 12}, (_, i) => ['drawn-c-retreat-cabin01', -176 + (i % 6) * 17, i < 6 ? 92 : 114, 0]),
  ...Array.from({length: 12}, (_, i) => { const t = (-64 + i * 128 / 11) * Math.PI / 180; return ['resort-retreat-villa', +(172 * Math.sin(t)).toFixed(2), +(-24 - 172 * Math.cos(t)).toFixed(2), +(-t).toFixed(4)]; })];

// ---- Water ---------------------------------------------------------------------------------------------------------
/** The natural swimming pond: a swim zone and a shallow planted regeneration shelf (reeds) on its west and north. */
export const POND = Array.from({length: 48}, (_, i) => { const t = i * Math.PI / 24, r = 1 + 0.10 * Math.sin(2 * t + 0.6) + 0.07 * Math.sin(3 * t + 1.9) + 0.03 * Math.sin(5 * t); return [+(34 * r * Math.cos(t)).toFixed(2), +(2 + 23 * r * Math.sin(t)).toFixed(2)]; });
export const WATER_Y = -0.28;
/** The water garden: a stepped rill from the arrival court to the pond, with lily basins. */
export const BASINS = [[0, 86, 3.2, 12], [0, 70, 6.4, 6.4], [0, 54, 3.2, 12], [0, 38.5, 6.4, 6.4]].map(([x, z, w, d]) => ({x, z, w, d}));

// ---- Paths: a level guest loop and its branches ---------------------------------------------------------------------
export const PATHS = [
  {name: 'Arrival drive', w: 6.5, pts: [[-6, 260], [-10, 210], [-13, 168], [-13, 138], [-4, 130.5], [4, 130.5], [13, 138], [13, 168], [10, 210], [8, 262]]},
  {name: 'Water garden walk, west', w: 2.6, pts: [[-6.2, 95.4], [-6.2, 80], [-6.2, 60], [-6.2, 38], [-10, 31]]}, {name: 'Water garden walk, east', w: 2.6, pts: [[6.2, 95.4], [6.2, 80], [6.2, 60], [6.2, 38], [10, 31]]},
  {name: 'Pond loop', w: 2.8, closed: true, pts: Array.from({length: 24}, (_, i) => { const p = POND[i * 2], l = Math.hypot(p[0], p[1] - 2), k = (l + 5.2) / l; return [p[0] * k, 2 + (p[1] - 2) * k]; })},
  {name: 'To the lodge', w: 2.4, pts: [[-36, 20], [-47, 30], [-58.4, 40]]}, {name: 'To Orchard Table', w: 2.4, pts: [[37, 18], [44, 24], [48, 35], [50.5, 35]]},
  {name: 'To the Water Court', w: 2.4, pts: [[-37, -8], [-44, -20], [-50.5, -36]]}, {name: 'To the healing center', w: 3.2, pts: [[0, -27], [0, -50], [0, -78.5]]},
  {name: 'To the movement hall', w: 2.2, pts: [[43, -8], [49, -23], [53.4, -39.6]]}, {name: 'To the meadow', w: 2.0, pts: [[49, -23], [66, -33], [76.5, -46], [81.6, -68.4]]}, {name: 'To the sauna', w: 1.8, pts: [[-34, -12], [-31.5, -20], [-30, -27]]},
  {name: 'Lodge front walk', w: 2.4, pts: [[-6.2, 94.6], [-18, 91.6], [-31, 85], [-46, 75], [-56.5, 62], [-58.4, 40]]}, {name: 'To Three Courts', w: 2.0, pts: [[-58, 72], [-90, 74], [-112, 64], [-126, 57.5]]},
  {name: 'Cabin lane, south', w: 2.0, pts: [[-26, 90], [-58, 88], [-84, 104], [-110, 103], [-140, 103], [-184, 103]]}, {name: 'Suites lane', w: 2.4, pts: [[6.2, 94.6], [18, 91.6], [38, 78], [70, 76], [104, 77], [136, 68], [143, 48], [143, 18], [143, -14], [143, -44], [104, -44], [78, -47]]},
  {name: 'Suites court 1', w: 1.6, pts: [[143, 34], [139.8, 34]]}, {name: 'Suites court 2', w: 1.6, pts: [[143, 4], [139.8, 4]]}, {name: 'Suites court 3', w: 1.6, pts: [[143, -26], [139.8, -26]]}, {name: 'Suites court 4', w: 1.6, pts: [[143, 20], [146.4, 20]]}, {name: 'Suites court 5', w: 1.6, pts: [[143, -10], [146.4, -10]]},
  {name: 'Bathing walk', w: 2.2, pts: [[-50, -59.5], [-74, -59.5], [-98, -54.5], [-102, -44], [-103.6, -30]]}, {name: 'To the thermal house', w: 2.0, pts: [[-98, -54.5], [-114, -54], [-130, -54], [-133, -66], [-128, -75]]},
  {name: 'Healing gardens walk', w: 2.0, pts: [[-3, -66], [-24, -64], [-46, -66], [-50, -59.5]]}, {name: 'Healing campus walk', w: 2.0, pts: [[3, -66], [26, -72], [35, -80], [35.6, -95]]},
  {name: 'Villa lane', w: 2.6, pts: [...Array.from({length: 12}, (_, i) => { const t = (-68 + i * 136 / 11) * Math.PI / 180; return [156 * Math.sin(t), -24 - 156 * Math.cos(t)]; }), [150, 0]].slice(0, 12)}, {name: 'Villa lane, west link', w: 2.2, pts: [[156 * Math.sin(-68 * Math.PI / 180), -24 - 156 * Math.cos(68 * Math.PI / 180)], [-139, -62], [-130, -54]]}, {name: 'Villa lane, east link', w: 2.2, pts: [[156 * Math.sin(68 * Math.PI / 180), -24 - 156 * Math.cos(68 * Math.PI / 180)], [146, -58], [143, -44]]},
  {name: 'Contemplation garden walk', w: 1.8, pts: [[-44, 76], [-50, 84], [-50, 92]]}, {name: 'Botanic garden walk', w: 2.0, pts: [[30, 82], [40, 90], [46, 96]]}];
const curve = (pts, closed, step = 1.5) => {
  const n = pts.length, at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]), out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], k = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step)); for (let j = 0; j < k; j++) { const t = j / k, f = (u) => 0.5 * (2 * b[u] + (c[u] - a[u]) * t + (2 * a[u] - 5 * b[u] + 4 * c[u] - d[u]) * t * t + (3 * b[u] - a[u] - 3 * c[u] + d[u]) * t * t * t); out.push([f(0), f(1)]); } }
  out.push(closed ? out[0] : pts[n - 1]); return out;
};
export const LINES = PATHS.map((p) => ({...p, line: curve(p.pts, p.closed)}));
export const GARDENS = {botanic: {x: 62, z: 100, r: 21}, contemplation: {x: -50, z: 108, r: 16}, sensory: {x: -48, z: -84, w: 34, d: 21}, orchard: {x0: 82, x1: 99, z0: 26, z1: 70}};

// ---- Ground ----------------------------------------------------------------------------------------------------------
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const base = (x, z) => {
  const zz = z < 0 ? z : z * 0.62, d = Math.hypot(x * 0.86, zz), north = 0.5 - 0.5 * z / (Math.hypot(x, z) + 1), s = smooth(138, 330, d), far = smooth(300, 1100, d);
  const roll = Math.sin(x * 0.011 + 1.3) * Math.cos(z * 0.013 - 0.4) + 0.5 * Math.sin(x * 0.027 - z * 0.019), ridge = 1 - Math.abs(Math.sin(Math.atan2(z, x) * 4 + 0.9 + 0.7 * Math.sin(d * 0.006)));
  return s * (4 + 15 * north + 3.4 * roll) + far * (22 + 190 * north * (0.45 + 0.75 * ridge) + 26 * roll) * (z > 0 ? 0.35 + 0.65 * north : 1);
};
const inPond = (x, z) => { let c = false; for (let i = 0, j = POND.length - 1; i < POND.length; j = i++) if ((POND[i][1] > z) !== (POND[j][1] > z) && x < (POND[j][0] - POND[i][0]) * (z - POND[i][1]) / (POND[j][1] - POND[i][1]) + POND[i][0]) c = !c; return c; };
export const shore = (x, z) => { let d = Infinity; for (let i = 0, j = POND.length - 1; i < POND.length; j = i++) { const a = POND[j], b = POND[i], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))); d = Math.min(d, Math.hypot(x - a[0] - u * t, z - a[1] - v * t)); } return inPond(x, z) ? -d : d; };
let pads = null;
/** Every building stands on its own level pad; `box` is its footprint in its own frame. */
export function setPads(boxes) { pads = PLACES.map(([id, x, z, yaw]) => { const b = boxes[id]; if (!b) throw Error('No footprint for ' + id); return {x, z, c: Math.cos(yaw), s: Math.sin(yaw), ...b, y: +base(x, z).toFixed(3)}; }); return pads; }
const boxGap = (p, x, z) => { const dx = x - p.x, dz = z - p.z, u = dx * p.c - dz * p.s, v = dx * p.s + dz * p.c; return Math.hypot(Math.max(p.x0 - u, 0, u - p.x1), Math.max(p.z0 - v, 0, v - p.z1)); };
export const nearest = (x, z) => { let g = Infinity; for (const p of pads) g = Math.min(g, boxGap(p, x, z)); return g; };
export function ground(x, z) {
  let h = base(x, z), sum = 0, w = 0; for (const p of pads) { const g = boxGap(p, x, z); if (g < 14) { const k = 1 - smooth(1.5, 14, g); if (k > 0.9999) return p.y; w += k * k; sum += k * k * p.y; } }
  if (w) { const k = Math.min(1, Math.sqrt(w)); h = h * (1 - k) + sum / w * k; }
  if (Math.abs(x) < 46 && Math.abs(z - 2) < 34) { const s = shore(x, z); if (s < 1.2) h = Math.min(h, s > 0 ? -0.05 * (1.2 - s) : s > -1.2 ? -0.06 + s * 0.5 : -0.66 - Math.min(1.5, (-s - 1.2) * (x < -12 || z < -10 ? 0.10 : 0.30))); }
  return h;
}
export const pathGap = (x, z) => { let g = Infinity; for (const p of LINES) for (let i = 0; i + 1 < p.line.length; i++) { const [a, b] = [p.line[i], p.line[i + 1]]; if (Math.abs(a[0] - x) > 14 || Math.abs(a[1] - z) > 14) continue; const u = b[0] - a[0], v = b[1] - a[1], l = u * u + v * v || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / l)); g = Math.min(g, Math.hypot(x - a[0] - u * t, z - a[1] - v * t) - p.w / 2); } return g; };

// ---- Planting --------------------------------------------------------------------------------------------------------
/** [kind, x, z, turn, scale]. Native oak, sycamore and grasses, with olives and orchard trees by the kitchens. */
export function planting() {
  const r = rng(66), out = [], trees = [], B = GARDENS, inBasin = (x, z, m) => Math.abs(x) < 10 + m && z > 30 && z < 97;
  const free = (x, z, m) => nearest(x, z) > m && pathGap(x, z) > Math.min(m * 0.55, 2.6) && shore(x, z) > 2.5 && !inBasin(x, z, 0) && Math.hypot(x - B.botanic.x, z - B.botanic.z) > B.botanic.r + 1 && Math.hypot(x - B.contemplation.x, z - B.contemplation.z) > B.contemplation.r + 1 && !(Math.abs(x - B.sensory.x) < 19 && Math.abs(z - B.sensory.z) < 12.5) && !(x > B.orchard.x0 - 3 && x < B.orchard.x1 + 3 && z > B.orchard.z0 - 3 && z < B.orchard.z1 + 3);
  const tree = (k, x, z, s) => { trees.push([x, z]); out.push([k, +x.toFixed(2), +z.toFixed(2), +(r() * 6.283).toFixed(3), +s.toFixed(3)]); };
  // Set pieces: sycamores by the pond, olives at the arrival, oaks framing the healing center.
  for (const [x, z, s] of [[-49, 12, 1.15], [-31, 40, 1.0], [48.5, 6, 1.1], [27, 42, 0.95], [16, -40, 1.0], [-17, -44, 1.1]]) tree('sycamore', x, z, s);
  for (const x of [-22.8, 22.8]) for (const z of [101, 109, 117, 128]) tree('olive', x * (z > 120 ? 1.05 : 1), z, 0.95 + 0.2 * r()); for (const s of [-1, 1]) for (const z of [142, 153, 164, 175]) tree('olive', s * 20.5, z, 1.1);
  for (const [x, z, s] of [[-29, -92, 1.0], [27, -110, 1.0], [-14, -72, 0.85], [15, -71, 0.85]]) tree('oak', x, z, s);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 9; k++) tree(i % 2 ? 'citrus' : 'olive', B.orchard.x0 + 1.5 + i * 4.8, B.orchard.z0 + 1 + k * 5.3, 0.72 + 0.12 * r());
  for (let n = 0; n < 9000 && trees.length < 620; n++) { const a = r() * 6.283, d = 30 + 330 * Math.sqrt(r()), x = d * Math.cos(a), z = d * Math.sin(a) + (d > 120 ? 0 : 0), core = d < 175; if (!free(x, z, core ? 6.5 : 7) || trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < (core ? 11 : 8.5)) || (core && r() < 0.35)) continue; const g = r(); tree(core ? (g < 0.5 ? 'oak' : g < 0.72 ? 'sycamore' : 'olive') : g < 0.86 ? 'oak' : 'sycamore', x, z, (core ? 0.72 : 0.85) + 0.5 * r()); }
  // Shrubs and grasses gather along walls and paths; reeds stand on the regeneration shelf.
  for (let n = 0; n < 60000 && out.length < 5200; n++) { const a = r() * 6.283, d = 215 * Math.sqrt(r()), x = d * Math.cos(a), z = d * Math.sin(a) * 1.0 - 12; const p = pathGap(x, z), b = nearest(x, z); if (p < 0.45 || b < 1.0 || shore(x, z) < 0.8 || inBasin(x, z, -3.4)) continue; const edge = Math.min(p, b - 0.6); if (edge > 2.6 && r() > 0.05) continue; const g = r(); out.push([g < 0.34 ? 'sage' : g < 0.62 ? 'grass' : g < 0.82 ? 'lavender' : g < 0.93 ? 'toyon' : 'yarrow', +x.toFixed(2), +z.toFixed(2), +(r() * 6.283).toFixed(2), +(0.75 + 0.6 * r()).toFixed(2)]); }
  for (let n = 0, c = 0; n < 9000 && c < 520; n++) { const x = -44 + 90 * r(), z = -30 + 64 * r(), s = shore(x, z); if (s > 0.1 || s < -3.2 || !(x < -10 || z < -9)) continue; c++; out.push(['reeds', +x.toFixed(2), +z.toFixed(2), +(r() * 6.283).toFixed(2), +(0.8 + 0.5 * r()).toFixed(2)]); }
  for (const q of BASINS) if (q.w > 5) for (let i = 0; i < 9; i++) out.push(['lily', +(q.x + (r() - 0.5) * 4.6).toFixed(2), +(q.z + (r() - 0.5) * 4.6).toFixed(2), +(r() * 6.283).toFixed(2), +(0.8 + 0.5 * r()).toFixed(2)]);
  for (let n = 0, c = 0; n < 900 && c < 60; n++) { const x = -40 + 80 * r(), z = -26 + 56 * r(), s = shore(x, z); if (s > -2 || s < -6 || (x > -6 && z > -4)) continue; c++; out.push(['lily', +x.toFixed(2), +z.toFixed(2), +(r() * 6.283).toFixed(2), +(0.8 + 0.6 * r()).toFixed(2)]); }
  return out;
}
/** Where the guest journey stops, in order. */
export const JOURNEY = [
  {id: 'arrive', title: 'Arrive', place: 'resort-arrival-house', text: 'Step down under the covered drop-off. The hall ahead is open from front to back, so the first thing you see is water.'},
  {id: 'garden', title: 'Water garden', at: [6.2, 66], look: [0, 50], text: 'A stepped rill leads from the arrival court to the pond, basin by basin.'},
  {id: 'room', title: 'Your villa', place: 'resort-retreat-villa', nth: 5, text: 'One of twelve villas for two: living pavilion, bedroom, bathing room, garden shower and plunge terrace.'},
  {id: 'bathe', title: 'Water Court', place: 'resort-water-court', text: 'Warm, cool and foot-bathing pools around an open court. For rest and pleasure only.'},
  {id: 'heal', title: 'International Healing Center', place: 'resort-international-healing-center', text: 'A cloister around a herb garden: tea, books, conversation, quiet rooms and a gathering hall. No medical use or claim.'},
  {id: 'move', title: 'Meadow Yoga Pavilion', place: 'resort-meadow-yoga-pavilion', text: 'An open cedar deck under one roof.'},
  {id: 'dine', title: 'Orchard Table', place: 'resort-orchard-table', text: 'The hearth kitchen opens to the dining hall, and the terrace to the kitchen garden.'},
  {id: 'pond', title: 'Swimming pond', at: [8, 32.5], look: [0, 0], text: 'Swim in the open half; reeds on the far shelf are drawn to clean the water. End the day at Still Water Pavilion.'}];
