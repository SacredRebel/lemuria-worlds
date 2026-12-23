// Founding estates with two levels or a curved plan, compiled from the project's own L61 drawings.
// Same materials, GLB writer and `interaction` node as every other Lemuria house. What this adds to the one-level
// compiler: walls at any angle, upper floors, stairs in flights with landings and rails, floors as true outlines, the
// near garden, and furniture that turns its back to the wall. Source: assets/source/l61/storeyed-estates.json
// (import-l61-storeyed.mjs, pinned by commit and hash). Floors, flights, colliders and standing spots for walking are
// the drawings' own interaction file, lifted onto the +0.30 m plinth.
// Interpretation, not drawing: furniture shapes, stair section, rail section, door frames and glazing bars.
// DESIGN DRAWINGS ONLY: not surveyed, engineered, approved, placed or entitled.
import {readFileSync} from 'node:fs';
import {FLOOR, MATERIAL_NAMES, Mesh, PALETTE, writeGlb} from './residence-family-generator.mjs';
import {outline, surface} from './drawn-building-generator.mjs';

const SOURCE = JSON.parse(readFileSync(new URL('../../../assets/source/l61/storeyed-estates.json', import.meta.url), 'utf8'));
/** Rooms the drawings name but leave empty (new L66 design, not in the L60 or L61 drawings): [kind, room, level, x, y, w, d]. */
const ADDED = {'estate-crystal-light-residence': [['table10', 'CL-DIN', 0, -7.9, 7.4, 2.8, 1.05], ['island', 'CL-KIT', 0, -8.0, 0.5, 1.0, 2.6]], 'estate-forest-sanctuary': [['table10', 'FS-DIN', 0, 0, 1.75, 2.8, 1.05]]};
for (const b of SOURCE.buildings) b.furniture.push(...(ADDED[b.as] ?? []).map(([kind, room, level, x, y, w, d]) => ({kind, room, level, z0: 0, added: 'L66', poly: [[x - w / 2, y - d / 2], [x + w / 2, y - d / 2], [x + w / 2, y + d / 2], [x - w / 2, y + d / 2]]})));
export const STOREYED = SOURCE.buildings, STOREYED_SOURCE = SOURCE.source;
export const STOREYED_BUDGET = {lod0: {triangles: 18000, drawCalls: 14, bytes: 2_800_000}, lod1: {triangles: 1600, drawCalls: 2, bytes: 380_000}};
const r2 = (q) => +q.toFixed(2) || 0, r3 = (q) => +q.toFixed(3) || 0;
const skin = (name) => (/slate/i.test(name) ? 'fieldstone' : surface(name));
const roofSkin = (name) => (/bronze/i.test(name) ? 'bronze' : 'roof_metal');
const mid = (p) => p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]);
const toSegment = ([x, y], a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
const within = (poly, x, y) => { let hit = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit; } return hit; };
/** Height of the highest roof plane over a plan point, or null where there is none. */
function roofOver(b, x, y) {
  let top = null;
  for (const f of b.roof) {
    const [p, q, s] = f.pts, u = q.map((v, i) => v - p[i]), v = s.map((w, i) => w - p[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (Math.abs(n[2]) < 1e-6 || !within(f.pts, x, y)) continue;
    const z = p[2] - (n[0] * (x - p[0]) + n[1] * (y - p[1])) / n[2]; if (top === null || z > top) top = z;
  }
  return top;
}

/** A piece of furniture's own frame: u along its back, v from the back into the room, both from its centre. */
function frame(b, f) {
  const p = f.poly, sides = p.map((a, i) => { const c = p[(i + 1) % 4]; return {m: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], len: Math.hypot(c[0] - a[0], c[1] - a[1]), dir: [c[0] - a[0], c[1] - a[1]]}; });
  const short = Math.min(...sides.map((s) => s.len)), long = Math.max(...sides.map((s) => s.len)), c = mid(p), square = long - short < 0.05;
  const may = square ? sides : sides.filter((s) => (f.kind === 'bed' || f.kind === 'rest-lounger' ? s.len < short + 0.05 : s.len > long - 0.05));
  let score = (s) => Math.min(...b.walls.filter((w) => w.level === f.level).map((w) => toSegment(s.m, w.a, w.b)));
  if (f.kind === 'armchair') { const sofa = b.furniture.find((q) => q.kind === 'sofa' && q.room === f.room); if (sofa) { const t = mid(sofa.poly); score = (s) => -Math.hypot(s.m[0] - t[0], s.m[1] - t[1]); } }
  const back = may.reduce((a, s) => (score(s) < score(a) - 1e-6 ? s : a)), v = [c[0] - back.m[0], c[1] - back.m[1]], L = Math.hypot(...v), V = [v[0] / L, v[1] / L];
  return {c, U: [V[1], -V[0]], V, w: back.len, d: 2 * L};
}

function furnish(m, b, f) {
  const {c, U, V, w, d} = frame(b, f), z = b.levels[f.level].ffl + FLOOR, // a pool's drawn z0 is its depth: its rim stands on the floor
    ang = Math.atan2(-U[1], U[0]);
  // u, v: centre in the piece's frame (v = -d/2 is the back); h0: height above the floor.
  const at = (u, v) => [c[0] + U[0] * u + V[0] * v, -(c[1] + U[1] * u + V[1] * v)];
  const put = (k, u, v, h0, pw, h, pd) => { const [x, y] = at(u, v); m.box(k, x, z + h0, y, pw, h, pd, ang); };
  const legs = (k, h, s = 0.05) => { for (const i of [-1, 1]) for (const j of [-1, 1]) put(k, i * (w / 2 - s), j * (d / 2 - s), 0, s, h, s); };
  const seat = (arm) => {
    legs('timber', 0.12); put('timber', 0, 0, 0.12, w, 0.08, d); put('linen', 0, 0.08, 0.2, w - arm * 2, 0.22, d - 0.18);
    put('linen', 0, -d / 2 + 0.11, 0.2, w, 0.6, 0.2); for (const i of [-1, 1]) put('linen', i * (w / 2 - arm / 2), 0.05, 0.2, arm, 0.4, d - 0.12);
  };
  switch (f.kind) {
    case 'bed':
      put('timber', 0, 0, 0.08, w, 0.22, d); put('linen', 0, 0.03, 0.3, w - 0.06, 0.24, d - 0.08); put('timber', 0, -d / 2 + 0.03, 0, w + 0.1, 1.15, 0.06);
      for (const i of [-1, 1]) put('plaster', i * w / 4, -d / 2 + 0.32, 0.54, w / 2 - 0.16, 0.13, 0.4);
      put('chaparral', 0, d / 2 - 0.42, 0.535, w - 0.02, 0.025, 0.55); break;
    case 'sofa': seat(0.18); for (const i of [-1, 1]) put('rammed_earth', i * (w / 2 - 0.42), -d / 2 + 0.3, 0.44, 0.42, 0.36, 0.13); break;
    case 'armchair': seat(0.12); break;
    case 'nightstand': put('timber', 0, 0, 0, w, 0.5, d); put('bronze', 0, 0, 0.5, 0.03, 0.24, 0.03); put('linen', 0, 0, 0.7, 0.2, 0.2, 0.2); break;
    case 'desk': put('timber', 0, 0, 0.71, w, 0.04, d); legs('timber', 0.71); break;
    case 'table6': case 'table10': { put('timber', 0, 0, 0.7, w, 0.05, d); legs('timber', 0.7, 0.08); put('bronze', 0, 0, 0.75, 0.5, 0.06, 0.22);
      const n = f.kind === 'table10' ? 4 : 2; for (const j of [-1, 1]) for (let i = 0; i < n; i++) { const u = (i + 0.5) * w / n - w / 2, e = j * (d / 2); put('linen', u, e, 0.42, 0.44, 0.05, 0.42); put('timber', u, e + j * 0.2, 0.42, 0.44, 0.42, 0.03); for (const a of [-1, 1]) for (const c2 of [-1, 1]) put('timber', u + a * 0.19, e + c2 * 0.18, 0, 0.03, 0.42, 0.03); }
      for (let i = 0; i < n / 2; i++) { const u = (i + 0.5) * w / (n / 2) - w / 2; put('bronze', u, 0, 1.75, 0.34, 0.16, 0.34); put('bronze', u, 0, 1.91, 0.012, 0.9, 0.012); } break; }
    case 'counter': put('timber_light', 0, 0, 0.08, w, 0.78, d); put('limestone', 0, 0.01, 0.86, w, 0.04, d + 0.02); put('limestone', 0, -d / 2 + 0.02, 0.9, w, 0.45, 0.04);
      for (let i = 1; i < Math.round(w / 0.6); i++) put('timber', -w / 2 + i * w / Math.round(w / 0.6), d / 2, 0.1, 0.012, 0.74, 0.012);
      if (w > 2.4) { put('bronze', w / 5, -d / 2 + 0.12, 0.9, 0.03, 0.32, 0.03); put('roof_metal', w / 5, 0.03, 0.895, 0.6, 0.012, 0.4); } break;
    case 'island': put('limestone', 0, 0, 0, w - 0.16, 0.88, d - 0.24); put('timber', 0, 0, 0.88, w, 0.05, d); break;
    case 'wardrobe': put('timber_light', 0, 0, 0, w, 2.1, d); for (let i = 1; i < Math.round(w / 0.6); i++) put('timber', -w / 2 + i * w / Math.round(w / 0.6), d / 2, 0.05, 0.014, 2, 0.014); break;
    case 'shelving': { const bay = Math.max(1, Math.round(w / 0.9)), K = ['rammed_earth', 'linen', 'chaparral', 'plaster', 'timber'];
      for (let i = 0; i <= bay; i++) put('timber', -w / 2 + 0.015 + i * (w - 0.03) / bay, 0, 0, 0.03, 2, d); put('timber', 0, -d / 2 + 0.01, 0, w, 2, 0.02);
      for (let j = 0; j < 6; j++) put('timber', 0, 0, j * 0.394, w, 0.03, d);
      for (let j = 0; j < 5; j++) for (let i = 0; i < bay; i++) put(K[(i * 2 + j * 3) % 5], -w / 2 + (i + 0.45) * w / bay, -0.02, j * 0.394 + 0.03, w / bay * (0.5 + 0.1 * ((i + j) % 4)), 0.2 + 0.03 * ((i + j * 2) % 3), d * 0.55); break; }
    case 'wc': put('plaster', 0, 0.08, 0, w * 0.8, 0.4, d - 0.2); put('plaster', 0, -d / 2 + 0.09, 0, w, 0.8, 0.18); break;
    case 'lavatory': put('timber', 0, 0, 0.35, w, 0.43, d); put('limestone', 0, 0, 0.78, w + 0.02, 0.06, d + 0.02); put('bronze', 0, -d / 2 + 0.07, 0.84, 0.025, 0.2, 0.025); break;
    case 'shower': put('limestone', 0, 0, 0.004, w, 0.02, d); put('glass', 0, d / 2 - 0.02, 0.02, w * 0.55, 2, 0.015); put('bronze', w / 3, -d / 2 + 0.05, 0.9, 0.03, 1.2, 0.03); break;
    case 'bench': put('timber', 0, 0, 0.4, w, 0.05, d); for (const i of [-1, 1]) put('timber', i * (w / 2 - 0.15), 0, 0, 0.06, 0.4, d - 0.06); break;
    case 'sauna-bench': put('timber_light', 0, 0, 0, w, 0.45, d); put('timber_light', 0, -d / 4, 0.45, w, 0.45, d / 2); break;
    case 'rest-lounger': put('timber', 0, 0, 0.1, w, 0.2, d); put('linen', 0, 0, 0.3, w - 0.04, 0.1, d - 0.04); put('linen', 0, -d / 2 + 0.25, 0.4, w - 0.04, 0.14, 0.42); break;
    case 'rug': put('linen', 0, 0, 0.004, w, 0.012, d); break;
    case 'plunge': { const e = 0.25; put('water', 0, 0, 0.3, w - 2 * e, 0.12, d - 2 * e); for (const i of [-1, 1]) { put('limestone', 0, i * (d - e) / 2, 0, w, 0.5, e); put('limestone', i * (w - e) / 2, 0, 0, e, 0.5, d - 2 * e); } break; }
    default: throw Error('No shape for furniture kind ' + f.kind);
  }
}

export function buildStoreyed(b, lod) {
  const m = new Mesh(), lo = !!lod, {W, D} = b.envelope, ix = b.walk, shell = b.walls.filter((w) => w.type === 'exterior');
  const flat = (k, poly, z, up = true) => { for (const t of outline(poly.map(([x, y]) => [x, y, 0]))) { const q = t.map(([x, y]) => [x, z, -y]), s = (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) - (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]); (s < 0) === up ? m.tri(k, ...q) : m.tri(k, q[0], q[2], q[1]); } };
  const prism = (k, poly, z0, z1, top = k) => { flat(top, poly, z1); const area = poly.reduce((a, p, i) => { const n = poly[(i + 1) % poly.length]; return a + p[0] * n[1] - n[0] * p[1]; }, 0), q = area > 0 ? poly : [...poly].reverse(); q.forEach((p, i) => { const n = q[(i + 1) % q.length]; m.quad(k, [p[0], z0, -p[1]], [n[0], z0, -n[1]], [n[0], z1, -n[1]], [p[0], z1, -p[1]]); }); };

  // Floors. The plinth is the +0.30 m base every Lemuria building shares.
  m.box('fieldstone', 0, 0, 0, W + 0.5, lo ? FLOOR : FLOOR - 0.06, D + 0.5);
  const finish = (r) => (['room', 'circulation', 'stair'].includes(r.kind) ? 'timber_light' : 'limestone');
  if (!lo) for (const r of b.rooms.filter((q) => q.level === 0)) flat(finish(r), r.poly, FLOOR);
  for (const l of ix.levels.filter((q) => q.index === 1)) {
    const slab = b.levels.find((q) => q.level === 1).slab;
    for (const f of l.floors) m.box('timber_light', (f.x0 + f.x1) / 2, l.y + FLOOR - slab, (f.z0 + f.z1) / 2, f.x1 - f.x0, slab, f.z1 - f.z0);
    if (!lo) for (const r of b.rooms.filter((q) => q.level === 1 && finish(q) === 'limestone' && !/VOID|STAIR/.test(q.id))) flat('limestone', r.poly, l.y + FLOOR + 0.004);
  }

  for (const w of b.walls) {
    if (lo && w.type !== 'exterior') continue;
    const dx = w.b[0] - w.a[0], dy = w.b[1] - w.a[1], L = Math.hypot(dx, dy), u = [dx / L, dy / L], ang = Math.atan2(-u[1], u[0]), k = w.type === 'exterior' ? skin(w.material) : surface(w.material), z0 = w.z0 + FLOOR, z1 = w.z1 + FLOOR;
    // Close the notch between two exterior centrelines: half the thickness times the tangent of half the turn.
    const pad = [w.a, w.b].map((p, i) => { if (w.type !== 'exterior') return 0; const out = i ? u : [-u[0], -u[1]]; let best = 0;
      for (const e of shell) { if (e === w || e.level !== w.level) continue; for (const [s, t] of [[e.a, e.b], [e.b, e.a]]) if (Math.hypot(s[0] - p[0], s[1] - p[1]) < 0.02) { const l = Math.hypot(t[0] - s[0], t[1] - s[1]), c = Math.max(-1, Math.min(1, (out[0] * (t[0] - s[0]) + out[1] * (t[1] - s[1])) / l)); best = Math.max(best, w.t / 2 * Math.min(1, Math.tan(Math.acos(c) / 2))); } }
      return best; });
    const cuts = [];
    for (const o of b.openings) {
      if (o.level !== w.level || (lo && o.type !== 'door')) continue;
      const px = o.at[0] - w.a[0], py = o.at[1] - w.a[1], s = px * u[0] + py * u[1];
      if (Math.abs(py * u[0] - px * u[1]) > 0.2 || Math.abs(o.n[0] * u[0] + o.n[1] * u[1]) > 0.1) continue;
      const s0 = Math.max(0, s - o.w / 2), s1 = Math.min(L, s + o.w / 2); if (s1 - s0 > 0.02) cuts.push({o, s0, s1});
    }
    const piece = (s0, s1, a, c, kk = k, t = w.t) => { if (s1 - s0 < 0.005 || c - a < 0.005) return; const s = (s0 + s1) / 2; m.box(kk, w.a[0] + u[0] * s, a, -(w.a[1] + u[1] * s), s1 - s0, c - a, t, ang); };
    const stops = [...new Set([-pad[0], L + pad[1], ...cuts.flatMap((c) => [c.s0, c.s1])])].sort((p, q) => p - q);
    for (let i = 0; i + 1 < stops.length; i++) {
      const s0 = stops[i], s1 = stops[i + 1], half = (s0 + s1) / 2; let z = z0;
      for (const {o} of cuts.filter((c) => c.s0 < half && c.s1 > half).sort((p, q) => p.o.z0 - q.o.z0)) { if (o.z0 + FLOOR > z) piece(s0, s1, z, o.z0 + FLOOR); z = Math.max(z, Math.min(z1, o.z1 + FLOOR)); }
      piece(s0, s1, z, z1);
    }
    if (lo) continue;
    for (const {o, s0, s1} of cuts) {
      const a = o.z0 + FLOOR, c = Math.min(z1, o.z1 + FLOOR), n = Math.max(1, Math.round((s1 - s0) / 1.4));
      if (o.type === 'window') { piece(s0, s1, a, c, 'glass', 0.03); piece(s0 - 0.04, s1 + 0.04, a - 0.05, a, 'timber', w.t + 0.08); piece(s0, s1, c - 0.05, c, 'timber', 0.12); for (let q = 0; q <= n; q++) { const s = s0 + 0.03 + q * (s1 - s0 - 0.06) / n; piece(s - 0.03, s + 0.03, a, c, 'timber', 0.1); } }
      else { piece(s0 - 0.06, s0, a, c + 0.06, 'timber', w.t + 0.04); piece(s1, s1 + 0.06, a, c + 0.06, 'timber', w.t + 0.04); piece(s0, s1, c, c + 0.06, 'timber', w.t + 0.04); }
    }
  }

  // Above the walls: the drawings' own closing faces.
  const sheet = (k, pts, ox = 0, oy = 0) => { for (const t of outline(pts)) { const [p, q, s] = t.map(([x, y, z]) => [x + ox, z + FLOOR, -(y + oy)]); m.tri(k, p, q, s); if (!lo) m.tri(k, s, q, p); } };
  for (const c of b.closures) { if (lo && c.type !== 'exterior') continue; const w = b.walls[c.wall], L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), n = [-(w.b[1] - w.a[1]) / L, (w.b[0] - w.a[0]) / L], h = c.t / 2 - 0.004; for (const o of lo ? [0] : [-h, h]) sheet(c.type === 'exterior' ? skin(w.material) : surface(w.material), c.pts, n[0] * o, n[1] * o); }
  for (const f of b.faces) sheet(f.kind === 'glass' ? 'glass' : f.kind === 'post' ? 'timber' : f.role === 'fascia' ? roofSkin(b.materials.roof) : skin(b.materials.wall), f.pts);

  const T = 0.2, metal = roofSkin(b.materials.roof);
  for (const f of b.roof) {
    const p = f.pts.map(([x, y, z]) => [x, z + FLOOR, -y]), up = p.map((q) => [q[0], q[1] + T, q[2]]), area = f.pts.reduce((a, q, i) => { const n = f.pts[(i + 1) % f.pts.length]; return a + q[0] * n[1] - n[0] * q[1]; }, 0);
    const top = area > 0 ? up : [...up].reverse(), under = area > 0 ? [...p].reverse() : p;
    for (let i = 1; i + 1 < p.length; i++) { m.tri(f.sod ? 'roof_sod' : metal, top[0], top[i], top[i + 1]); if (!lo) m.tri('timber_light', under[0], under[i], under[i + 1]); }
    if (!lo) for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; area > 0 ? m.quad('timber', p[i], p[j], up[j], up[i]) : m.quad('timber', p[j], p[i], up[i], up[j]); }
  }
  if (!lo) for (const s of b.skylights) { const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const x = s.at[0] + i * s.size[0] / 2, y = s.at[1] + j * s.size[1] / 2, z = roofOver(b, x, y); return z === null ? null : [x, z + FLOOR + T + 0.03, -y]; }); if (!c.includes(null)) m.quad('glass', ...c); }

  // Stairs: every drawn riser and going, closed risers, a stringer each side and a rail over the nosings.
  if (!lo) for (const st of b.stairs.filter((q) => !(b.waits?.stairs ?? []).includes(q.room))) {
    for (const f of st.flights) {
      const dx = f.to[0] - f.from[0], dy = f.to[1] - f.from[1], L = Math.hypot(dx, dy), u = [dx / L, dy / L], ang = Math.atan2(-u[1], u[0]), n = f.risers, rise = (f.z1 - f.z0) / n, go = L / (n - 1);
      const P = (s, side, z) => [f.from[0] + u[0] * s - u[1] * side, z + FLOOR, -(f.from[1] + u[1] * s + u[0] * side)];
      for (let i = 0; i < n - 1; i++) { const z = f.z0 + (i + 1) * rise, [x, y, q] = P((i + 0.5) * go, 0, z - 0.045); m.box('timber', x, y, q, go + 0.025, 0.045, f.width, ang); const [a, , c] = P(i * go + 0.01, 0, 0); m.box('plaster', a, z - rise + FLOOR, c, 0.02, rise - 0.045, f.width - 0.04, ang); }
      for (const side of [-f.width / 2 + 0.03, f.width / 2 - 0.03]) {
        m.beam('timber', P(0, side, f.z0 + rise * 0.2), P(L, side, f.z1 - rise * 0.8), 0.06); m.beam('timber', P(0, side, f.z0 + rise + 0.9), P(L, side, f.z1 + 0.9), 0.05);
        for (let i = 0; i <= n - 1; i += 1) { const q = i * go, z = f.z0 + rise + i * rise; m.beam('bronze', P(q, side, z - rise), P(q, side, z + 0.9), 0.016); }
      }
    }
    for (const l of st.landings) prism('timber_light', l.outline, l.z + FLOOR - 0.18, l.z + FLOOR);
  }

  if (!lo) for (const f of b.furniture) furnish(m, b, f);

  // The near garden, at the drawings' coordinates: on the plinth if wholly on it, otherwise at grade.
  const obstacles = ix.obstacles.map(([kind, x0, y0, z0, x1, y1, z1]) => ({min: [r3(x0), r2(y0 + FLOOR), r3(z0)], max: [r3(x1), r2(y1 + FLOOR), r3(z1)], kind}));
  for (const f of b.furniture.filter((q) => q.added)) { const xs = f.poly.map((p) => p[0]), ys = f.poly.map((p) => p[1]); obstacles.push({min: [r3(Math.min(...xs)), FLOOR, r3(-Math.max(...ys))], max: [r3(Math.max(...xs)), r2(FLOOR + 0.93), r3(-Math.min(...ys))], kind: f.kind}); }
  for (const g of b.garden) {
    const xs = g.poly.map((p) => p[0]), ys = g.poly.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), c = mid(g.poly);
    const base = g.poly.every(([x, y]) => Math.abs(x) <= W / 2 + 0.26 && Math.abs(y) <= D / 2 + 0.26) ? FLOOR : 0, block = (kind, h) => obstacles.push({min: [r3(x0), r2(base), r3(-y1)], max: [r3(x1), r2(base + h), r3(-y0)], kind});
    if (g.kind === 'water') { if (!lo) flat('water', g.poly, base + 0.03); block('water', 0.4); continue; }
    if (g.kind === 'tree') { block('tree', 2.4); const o = obstacles.at(-1); o.min[0] = r3(c[0] - 0.25); o.max[0] = r3(c[0] + 0.25); o.min[2] = r3(-c[1] - 0.25); o.max[2] = r3(-c[1] + 0.25); const R = (x1 - x0) / 2, H = Math.max(4, g.z1);
      if (!lo) { m.lathe('timber', c[0], -c[1], [[0.24, base], [0.16, base + H * 0.35], [0.1, base + H * 0.7]], 7); for (const [a, q, s] of [[0, 0, 1], [0.5, 0.2, 0.7], [-0.45, 0.35, 0.65], [0.1, -0.5, 0.7]]) m.lathe('oak_leaf', c[0] + a * R, -c[1] + q * R, [[0.02, base + H * (0.42 + 0.1 * s)], [R * 0.62 * s, base + H * 0.55], [R * 0.7 * s, base + H * 0.72], [R * 0.4 * s, base + H * 0.92], [0.02, base + H]], 8); } continue; }
    if (lo) continue;
    if (g.kind === 'paving') { flat(/dg/.test(g.material) ? 'rammed_earth' : 'limestone', g.poly, base + 0.012); continue; }
    if (g.kind === 'pergola') { for (const p of g.posts) { m.box('timber', p[0], base, -p[1], 0.15, g.z0, 0.15); obstacles.push({min: [r3(p[0] - 0.075), r2(base), r3(-p[1] - 0.075)], max: [r3(p[0] + 0.075), r2(base + g.z0), r3(-p[1] + 0.075)], kind: 'post'}); }
      const long = x1 - x0 > y1 - y0, n = Math.round((long ? x1 - x0 : y1 - y0) / 0.6); for (const e of [0, 1]) long ? m.box('timber', c[0], base + g.z0, -(e ? y1 : y0), x1 - x0 + 0.4, 0.15, 0.1) : m.box('timber', e ? x1 : x0, base + g.z0, -c[1], 0.1, 0.15, y1 - y0 + 0.4);
      for (let i = 0; i <= n; i++) long ? m.box('timber_light', x0 + i * (x1 - x0) / n, base + g.z0 + 0.15, -c[1], 0.05, 0.1, y1 - y0 + 0.6) : m.box('timber_light', c[0], base + g.z0 + 0.15, -(y0 + i * (y1 - y0) / n), x1 - x0 + 0.6, 0.1, 0.05); continue; }
    if (g.kind === 'bed') { prism('rammed_earth', g.poly, base, base + 0.1, 'chaparral'); const n = Math.min(14, Math.round((x1 - x0) * (y1 - y0) / 1.2)); for (let i = 0; i < n * 3; i++) { const x = x0 + (x1 - x0) * ((i * 0.618034) % 1), y = y0 + (y1 - y0) * ((i * 0.754878) % 1), r = 0.22 + 0.12 * ((i * 0.3819) % 1); if (within(g.poly, x, y)) m.lathe('chaparral', x, -y, [[r * 0.6, base + 0.08], [r, base + r], [0.02, base + r * 1.9]], 6); } continue; }
    const h = Math.max(0.3, g.z1 - Math.min(0, g.z0)), k = {seat: 'limestone', wall: 'fieldstone', fire: 'fieldstone', compost: 'timber', 'raised-bed': 'bronze'}[g.kind];
    prism(k, g.poly, base, base + h, g.kind === 'raised-bed' ? 'chaparral' : k); block(g.kind, h);
  }

  // Walking: the drawings' interaction file, lifted to the plinth. Lofts whose stair is an open decision are not offered.
  const lift = (p) => [r3(p[0]), r3(p[1] + FLOOR), r3(p[2])];
  // A flight whose stair is an open decision is left out: as drawn it also bars the way to the rooms behind it.
  const stairs = ix.stairs.filter((s) => !(b.waits?.stairs ?? []).includes(s.name.split(':')[0])).map((s) => ({...s, bottom: lift(s.bottom), top: lift(s.top), rect: {...s.rect}}));
  // Rails are solid from the second tread: nobody steps on or off a flight sideways.
  for (const s of stairs) { const x = Math.abs(s.top[0] - s.bottom[0]) > 1e-6, a = x ? 0 : 2, up = Math.sign(s.top[a] - s.bottom[a]), g0 = Math.min(s.bottom[a] + up * s.going, s.top[a]), g1 = Math.max(s.bottom[a] + up * s.going, s.top[a]);
    for (const [e0, e1] of x ? [[s.rect.z0 - 0.04, s.rect.z0], [s.rect.z1, s.rect.z1 + 0.04]] : [[s.rect.x0 - 0.04, s.rect.x0], [s.rect.x1, s.rect.x1 + 0.04]]) obstacles.push({min: x ? [r3(g0), r2(s.bottom[1]), r3(e0)] : [r3(e0), r2(s.bottom[1]), r3(g0)], max: x ? [r3(g1), r2(s.top[1] + 0.9), r3(e1)] : [r3(e1), r2(s.top[1] + 0.9), r3(g1)], kind: 'rail'}); }
  const colliders = ix.colliders.map(([x0, y0, z0, x1, y1, z1]) => ({min: [r3(x0), r2(y0 + FLOOR), r3(z0)], max: [r3(x1), r2(y1 + FLOOR), r3(z1)], kind: 'wall'}));
  const doors = ix.doors.map((d) => ({name: `${b.as}-${d.name}`.toLowerCase(), position: lift(d.position), normal: d.normal.map((q) => +q.toFixed(3) || 0), width: d.width, height: d.height, opens: 'inward', leaf: d.leaf === 'none' || d.width > 2.6 ? 'none' : ['sliding', 'pocket'].includes(d.leaf) ? d.leaf : 'hinged', interaction: d.interaction, level: d.level}))
    .sort((p, q) => (q.interaction === 'enter') - (p.interaction === 'enter'));
  const raised = [{x0: r2(-W / 2 - 0.25), x1: r2(W / 2 + 0.25), z0: r2(-D / 2 - 0.25), z1: r2(D / 2 + 0.25), y: FLOOR}];
  for (const e of b.entrances) {
    const d = doors.find((q) => q.name === `${b.as}-${e.door}`.toLowerCase()); if (!d || d.level) continue;
    const [nx, nz] = d.normal, [px, , pz] = d.position, reach = 1.7, lw = Math.max(1.5, d.width + 0.4), lx = px + nx * reach / 2, lz = pz + nz * reach / 2, ang = Math.atan2(-nx, nz);
    if (!lo) m.box('limestone', lx, 0, lz, lw, FLOOR - 0.01, reach, ang);
    const hx = Math.abs(nx) * reach / 2 + Math.abs(nz) * lw / 2, hz = Math.abs(nz) * reach / 2 + Math.abs(nx) * lw / 2; raised.push({x0: r2(lx - hx), x1: r2(lx + hx), z0: r2(lz - hz), z1: r2(lz + hz), y: FLOOR});
    if (!e.canopy) continue;
    const {w: cw, d: cd, z} = e.canopy;
    if (!lo) m.box(metal, px + nx * (cd / 2 + 0.17), z + FLOOR, pz + nz * (cd / 2 + 0.17), cw, 0.12, cd, ang);
    for (const s of [-1, 1]) { const x = px + nx * cd + nz * s * (cw / 2 - 0.09), q = pz + nz * cd - nx * s * (cw / 2 - 0.09); if (!lo) m.box('timber', x, 0, q, 0.14, z + FLOOR, 0.14, ang); obstacles.push({min: [r3(x - 0.07), 0, r3(q - 0.07)], max: [r3(x + 0.07), r2(z + FLOOR), r3(q + 0.07)], kind: 'post'}); }
  }
  // An upper floor is open to a room only by a working stair: rooms whose way up waits are left out of the list.
  const ways = new Set(closed(b)), rooms = ix.rooms.filter((r) => !ways.has(r.id)).map((r) => ({name: r.name, use: r.use, level: r.level, ...plan(b.rooms.find((q) => q.id === r.id)?.poly, r.rect), spot: r.spot && lift(r.spot), code: r.id, area: b.rooms.find((q) => q.id === r.id)?.area ?? 0}));
  // Added furniture may stand where the drawings had you stand: move that spot to the nearest clear one in the room.
  const far = (o, x, z) => Math.hypot(Math.max(o.min[0] - x, 0, x - o.max[0]), Math.max(o.min[2] - z, 0, z - o.max[2]));
  for (const f of b.furniture.filter((q) => q.added)) { const r = rooms.find((q) => q.code === f.room), y = r.spot[1], solid = [...colliders, ...obstacles].filter((o) => o.max[1] > y + 0.25 && o.min[1] < y + 1.9), [sx, , sz] = r.spot; if (solid.every((o) => far(o, sx, sz) > 0.42)) continue;
    let best = Infinity; for (let i = Math.ceil((r.rect.x0 + 0.4) * 4); i <= (r.rect.x1 - 0.4) * 4; i++) for (let k = Math.ceil((r.rect.z0 + 0.4) * 4); k <= (r.rect.z1 - 0.4) * 4; k++) { const d = Math.hypot(i / 4 - sx, k / 4 - sz); if (d < best && solid.every((o) => far(o, i / 4, k / 4) > 0.5)) { best = d; r.spot = [i / 4, y, k / 4]; } } }
  const count = {}; for (const r of rooms) count[r.name] = (count[r.name] ?? 0) + 1;
  const nth = {}; for (const r of rooms) if (count[r.name] > 1) { const base = r.name; nth[base] = (nth[base] ?? 0) + 1; r.name = `${base} ${nth[base]}`; }
  const levels = ix.levels.map((l) => ({index: l.index, y: l.index ? r3(l.y + FLOOR) : 0, name: ['ground', 'upper level', 'stair landing'][l.index], ...(l.floors ? {floors: l.floors.map((f) => ({...f}))} : {})}));
  const {entry, exit, insideSpawn} = ix.markers;
  return {mesh: m, colliders, obstacles, doors, rooms, stairs, raised, site: {...ix.site}, levels, markers: {entry: lift(entry), exit: [r2(exit[0]), 0, r2(exit[2])], insideSpawn: lift(insideSpawn)}};
}

/** Where a room is, for telling which one you stand in: its rectangle, or, off the axes, its box and its outline in 0.2 m strips. */
function plan(poly, rect) {
  if (!poly || poly.every((p, i) => { const n = poly[(i + 1) % poly.length]; return Math.abs(p[0] - n[0]) < 0.01 || Math.abs(p[1] - n[1]) < 0.01; })) return {rect: {...rect}};
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), n = Math.ceil((y1 - y0) / 0.2), h = (y1 - y0) / n, parts = [];
  for (let i = 0; i < n; i++) { const y = y0 + (i + 0.5) * h, hits = poly.flatMap((p, j) => { const q = poly[(j + 1) % poly.length]; return p[1] > y !== q[1] > y ? [p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1])] : []; }).sort((a, c) => a - c);
    for (let j = 0; j + 1 < hits.length; j += 2) parts.push({x0: r2(hits[j]), x1: r2(hits[j + 1]), z0: r2(-y - h / 2), z1: r2(-y + h / 2)}); }
  return {rect: {x0: r2(Math.min(...xs)), x1: r2(Math.max(...xs)), z0: r2(-y1), z1: r2(-y0)}, parts};
}

/** Upper rooms that no working stair reaches, by the drawings' doors: nothing upstairs connects them to one that does. */
export function closed(b) {
  const waits = new Set(b.waits?.stairs ?? []), up = b.rooms.filter((r) => r.level === 1), near = (d, r) => { const e = 0.35; return [[1, 0], [-1, 0]].some(([s]) => within(r.poly, d.at[0] + d.n[0] * e * s, d.at[1] + d.n[1] * e * s)); };
  const open = new Set(b.stairs.filter((s) => !waits.has(s.room)).map((s) => s.room + '-U')), doors = b.openings.filter((o) => o.type === 'door' && o.level === 1);
  for (let more = true; more;) { more = false; for (const d of doors) { const both = up.filter((r) => near(d, r)); if (both.some((r) => open.has(r.id))) for (const r of both) if (!open.has(r.id)) { open.add(r.id); more = true; } } }
  return up.filter((r) => !open.has(r.id)).map((r) => r.id);
}

const srgb = (q) => Math.round(255 * Math.min(1, q <= 0.0031308 ? 12.92 * q : 1.055 * q ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0');
export function compileStoreyed(b, lod) {
  const {W, D, top} = b.envelope, height = r2(top + FLOOR + 0.2), built = buildStoreyed(b, lod), used = Object.keys(built.mesh.parts), waiting = closed(b);
  const c = {id: b.as, name: b.name, budget: STOREYED_BUDGET, envelope: {width: W, depth: D, height}, family: {generator: 'Lemuria founding estates, storeyed v1', provenance: 'compiled from the project\'s own L61 drawings (storeyed-estate-generator.mjs)'}};
  const flight = b.stairs.find((s) => !(b.waits?.stairs ?? []).includes(s.room)), r = writeGlb(c, lod, built, {width: W, depth: D, height, centre: [0, 0]});
  return {...r, id: b.as, summary: {idea: `${b.tagline} Built from the L61 drawings: ${b.rooms.length} rooms, ${Math.round(b.area)} m².` + (waiting.length ? ` ${waiting.filter((r) => !r.includes('VOID')).length} loft rooms stay closed: their stairs do not work as drawn (decision ${b.waits.decision}).` : ''),
    drawing: {id: b.id, revision: 'L61', sha256: b.source.production, twinCandidates: []}, materials: Object.keys(PALETTE).filter((k) => used.includes(k)).map((k) => ({key: k, name: MATERIAL_NAMES[k], hex: '#' + PALETTE[k][0].map(srgb).join('')})),
    roomNames: built.rooms.map((q) => q.name), floors: b.levels.length, doorways: built.doors.length, stair: flight ? `${flight.flights.reduce((a, f) => a + f.risers, 0)} risers of ${Math.round(flight.riser * 1000)} mm` : null, footprint: {width: r2(W), depth: r2(D), height: +height.toFixed(1)}, ...(waiting.length ? {closedRooms: waiting} : {})}};
}
