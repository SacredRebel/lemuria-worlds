// How the resort's furniture is made (L88-02): sewn cushions, draped bedding, framed cabinet leaves with their hinges, glazed
// tiles laid one by one, bent and turned metal. resort-fittings.mjs holds the plain shapes; this file replaces them wherever a
// building has triangles to spare. Every piece keeps the width, depth and place of the plain one, so walks stay as they were.
// Sizes, in metres: seat cushion 0.145 thick, crown 0.035, dent of a sitter 0.018 to 0.030, cord 0.006, cabinet frame 0.062 with
// its panel sunk 0.009, gaps 0.005, stone edge 0.008, tiles set 0.001 uneven with a 0.003 joint.
// Project-original procedural geometry; no third-party assets.

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Writes joined triangles with one normal a corner, so a curve of few faces is lit as a curve. `open`: a sheet, not a body. */
export function emit(p, k, V, T, open = false) {
  const W = V.map((v) => p.at(...v)), N = W.map(() => [0, 0, 0]), face = (t) => { const [a, b, c] = t.map((i) => W[i]), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; };
  if (!open) { const c = [0, 1, 2].map((q) => W.reduce((s, v) => s + v[q], 0) / W.length); let vol = 0; for (const t of T) { const n = face(t), a = W[t[0]]; vol += (a[0] - c[0]) * n[0] + (a[1] - c[1]) * n[1] + (a[2] - c[2]) * n[2]; } if (vol < 0) T = T.map(([a, b, c]) => [a, c, b]); }
  // Corners in one place share a normal even where two rings meet.
  const same = new Map(), id = W.map((v) => { const key = v.map((x) => Math.round(x * 5000)).join(); return same.get(key) ?? (same.set(key, same.size), same.size - 1); }), sum = Array.from({length: same.size}, () => [0, 0, 0]);
  const faces = T.map((t) => [t, face(t)]).filter(([, n]) => Math.hypot(...n) > 1e-10); for (const [t, n] of faces) for (const i of t) for (let q = 0; q < 3; q++) sum[id[i]][q] += n[q];
  W.forEach((_, i) => { const s = sum[id[i]], l = Math.hypot(...s) || 1; N[i] = s.map((x) => x / l); });
  const q = p.m.parts[k] ??= {p: [], n: [], uv: [], c: []};
  for (const [t, n] of faces) { const a = n.map(Math.abs), ax = a[0] > a[1] && a[0] > a[2] ? 0 : a[1] > a[2] ? 1 : 2; for (const i of t) { const v = W[i], m = Math.hypot(...N[i]) > 0.5 ? N[i] : n.map((x) => x / Math.hypot(...n)); q.p.push(...v); q.n.push(...m); q.c.push(1, 1, 1, 1); q.uv.push(ax === 0 ? v[2] : v[0], ax === 1 ? v[2] : -v[1]); } }
}
/** Closed rings of equally many points, joined; `end`: a middle point that closes the last ring, `start` the first. */
export function skin(p, k, rings, {start, end, open = false} = {}) {
  const M = rings[0].length, V = rings.flat(), T = [];
  for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < M; i++) { const j = (i + 1) % M, a = r * M + i, b = r * M + j; T.push([a, a + M, b + M], [a, b + M, b]); }
  if (end) { V.push(end); const o = (rings.length - 1) * M; for (let i = 0; i < M; i++) T.push([o + i, V.length - 1, o + (i + 1) % M]); }
  if (start) { V.push(start); for (let i = 0; i < M; i++) T.push([i, (i + 1) % M, V.length - 1]); }
  emit(p, k, V, T, open);
}
/** Turned piece with smooth sides; a step sharper than 45 degrees stays an edge. Profile [[radius, height], ...]. */
export function spin(p, k, x, z, prof, n = 16, sx = 1, sz = 1) {
  const run = []; let cur = [prof[0]];
  for (let i = 1; i < prof.length; i++) { cur.push(prof[i]); const a = [prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]], b = prof[i + 1] && [prof[i + 1][0] - prof[i][0], prof[i + 1][1] - prof[i][1]]; if (b && (a[0] * b[0] + a[1] * b[1]) / ((Math.hypot(...a) || 1) * (Math.hypot(...b) || 1)) < 0.707) { run.push(cur); cur = [prof[i]]; } }
  run.push(cur); const ring = ([r, y]) => Array.from({length: n}, (_, i) => [x + r * sx * Math.cos(i * TAU / n), y, z + r * sz * Math.sin(i * TAU / n)]);
  // Walked upward along its profile, the outside lies on the same hand all the way, whatever the run alone looks like.
  for (const r of run) { const V = r.flatMap(ring), T = []; for (let q = 0; q + 1 < r.length; q++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = q * n + i, b = q * n + j; T.push([a, a + n, b + n], [a, b + n, b]); } emit(p, k, V, T, true); }
}
/** A bent rod or hose along points, round, r thick. */
export function tube(p, k, pts, r, n = 6, closed = false) {
  const L = pts.length, rings = pts.map((c, i) => { const a = pts[closed ? (i + L - 1) % L : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % L : Math.min(L - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...t) || 1, u = t.map((v) => v / l), h = Math.abs(u[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0], s = [u[1] * h[2] - u[2] * h[1], u[2] * h[0] - u[0] * h[2], u[0] * h[1] - u[1] * h[0]], sl = Math.hypot(...s), S = s.map((v) => v / sl), N = [S[1] * u[2] - S[2] * u[1], S[2] * u[0] - S[0] * u[2], S[0] * u[1] - S[1] * u[0]]; return Array.from({length: n}, (_, j) => { const q = j * TAU / n, e = Math.cos(q) * r, f = Math.sin(q) * r; return [0, 1, 2].map((v) => c[v] + S[v] * e + N[v] * f); }); });
  if (closed) { const V = rings.flat(), T = []; for (let q = 0; q < L; q++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = q * n, b = (q + 1) % L * n; T.push([a + i, b + i, b + j], [a + i, b + j, a + j]); } emit(p, k, V, T); } else skin(p, k, rings, {start: pts[0], end: pts[L - 1]});
}
/** Points round a rectangle with round corners: `c` faces a corner, `s` points along each side. */
export function outline(w, d, r, c, s = 0) {
  const X = w / 2, Z = d / 2, out = []; r = Math.min(r, X * 0.98, Z * 0.98);
  for (let q = 0; q < 4; q++) { const sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1; for (let i = 0; i <= c; i++) { const t = (q + i / c) * Math.PI / 2; out.push([sx * (X - r) + r * Math.cos(t), sz * (Z - r) + r * Math.sin(t)]); }
    const a = out.at(-1), nx = [-1, -1, 1, 1][q], nz = [1, -1, -1, 1][q], t = (q + 1) * Math.PI / 2, b = [nx * (X - r) + r * Math.cos(t), nz * (Z - r) + r * Math.sin(t)]; for (let i = 1; i <= s; i++) out.push([a[0] + (b[0] - a[0]) * i / (s + 1), a[1] + (b[1] - a[1]) * i / (s + 1)]); }
  return out;
}
/** A filled, sewn body: sides that belly out, a crown, and the dent its weight of use has pressed in. `cord`: the piped seam.
 * dent: [depth, x, z, radius]. tilt: leaned back about x, in radians. */
export function body(p, k, x, y, z, w, h, d, {r = 0.05, crown = 0.02, dent = null, cord = null, belly = 0.01, tilt = 0, low = false} = {}) {
  const q = p.tier, c = q > 2 ? 3 : q > 1 ? 2 : 1, s = q > 2 ? 1 : 0, O = outline(w, d, r, c, s), ct = Math.cos(tilt), st = Math.sin(tilt); r = Math.min(r, h * 0.45);
  const put = (X, Y, Z) => [x + X, y + Y * ct - Z * st, z + Y * st * -1 + Z * ct], rise = (X, Z) => { const a = clamp(1 - (2 * X / w) ** 2), b = clamp(1 - (2 * Z / d) ** 2); let v = crown * Math.sqrt(a * b); if (dent) v -= dent[0] * Math.exp(-((X - dent[1]) ** 2 + (Z - dent[2]) ** 2) / (dent[3] * dent[3])) * Math.min(1, 3 * a * b + 0.15); return v; };
  const ring = (f, Y, out) => O.map(([a, b]) => { const X = a * f * (1 + out / (w / 2)), Z = b * f * (1 + out / (d / 2)); return put(X, Y, Z); }), top = (f) => O.map(([a, b]) => put(a * f, h + rise(a * f, b * f), b * f)), e = 1 - Math.min(0.5, r * 0.7 / (Math.min(w, d) / 2));
  const rings = q > 1 ? [ring(1 - (1 - e) * 0.5, 0, 0), ring(1, r * 0.7, 0), ...(q > 2 && !low ? [ring(1, h * 0.5, belly)] : []), ring(1, h - r * 0.6, belly * 0.4), ring(1 - (1 - e) * 0.35, h - r * 0.12, 0), ring(e, h + crown * 0.12, 0), top(e * 0.62), ...(q > 2 ? [top(e * 0.3)] : [])] : [ring(1 - (1 - e) * 0.5, 0, 0), ring(1, h * 0.72, belly), top(e * 0.9)];
  skin(p, k, rings, {end: put(0, h + rise(0, 0), 0)});
  if (cord && q > 2) tube(p, cord, ring(1 - (1 - e) * 0.14, h - r * 0.3, 0.001), 0.004, 4, true);
}
/** A feather pillow: two cloths sewn at the edge, corners left standing out, lying or leaned (tilt 0 lies flat). */
export function pillow(p, k, x, y, z, w, t, d, tilt = 0, turn = 0) {
  const n = p.tier > 2 ? 7 : p.tier > 1 ? 5 : 3, V = [], T = [], ct = Math.cos(tilt), st = Math.sin(tilt), cy = Math.cos(turn), sy = Math.sin(turn);
  for (const side of [1, -1]) for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const e = (v) => Math.sin((v * 2 / n - 1) * Math.PI / 2), u = e(i), v = e(j), X = w / 2 * u * (1 - 0.075 * (1 - v * v)), Z = d / 2 * v * (1 - 0.075 * (1 - u * u)), full = Math.pow(Math.max(0, (1 - u ** 4) * (1 - v ** 4)), 0.55), slack = 1 + 0.07 * Math.sin(u * 5 + v * 3 + x * 7) * (1 - u * u), Y = side * t / 2 * full * slack; const a = X, b = Y * ct + Z * st, c = Z * ct - Y * st; V.push([x + a * cy - c * sy, y + b, z + a * sy + c * cy]); }
  const M = (n + 1) * (n + 1); for (let s = 0; s < 2; s++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = s * M + j * (n + 1) + i, b = a + 1, c = a + n + 1, e = c + 1; s ? T.push([a, b, e], [a, e, c]) : T.push([a, e, b], [a, c, e]); }
  emit(p, k, V, T);
}
/** Cloth over a bed: flat on top, a soft turn at the edge, then hanging in folds to `hang` below. Covers z0 to z1 and falls over the foot if `foot`. */
export function drape(p, k, w, y, z0, z1, hang, {foot = false, puff = 0.02, fold = 0.014} = {}) {
  const q = p.tier, side = q > 2 ? [0, 0.3, 0.7, 1] : [0, 0.5, 1], tops = q > 2 ? 6 : 4, R = 0.05, us = [], X = w / 2;
  for (const s of [...side].reverse()) us.push([-X, -s * hang, s]); for (let i = 1; i < tops; i++) us.push([-X + 2 * X * i / tops, 0, 0]); for (const s of side) us.push([X, -s * hang, s]);
  const rows = Math.max(q > 2 ? 6 : 4, Math.round((z1 - z0) / (q > 2 ? 0.16 : 0.3))), vs = Array.from({length: rows + 1}, (_, i) => [z0 + (z1 - z0) * i / rows, 0, 0]); if (foot) for (const s of side.slice(1)) vs.push([z1, -s * hang, s]);
  const V = [], T = [], n = us.length;
  for (const [vz, vy, vs1] of vs) for (const [ux, uy, us1] of us) { const edge = Math.min(1, (X - Math.abs(ux)) / 0.18), long = foot ? Math.min(1, (z1 - vz) / 0.18) : 1, lift = us1 || vs1 ? 0 : puff * Math.sqrt(clamp(edge) * clamp(long)) * (1 + 0.35 * Math.sin(ux * 9 + vz * 4) * Math.sin(vz * 11)); const down = us1 && vs1 ? Math.min(uy, vy) : uy + vy, wave = Math.sin(vz * 23 + (ux > 0 ? 1.3 : 0)) * 0.6 + Math.sin(vz * 41) * 0.4, wave2 = Math.sin(ux * 21 + 0.7) * 0.6 + Math.sin(ux * 37) * 0.4, out = us1 ? R * Math.min(1, us1 * 1.6) + fold * us1 * wave : 0, out2 = vs1 ? R * Math.min(1, vs1 * 1.6) + fold * vs1 * wave2 : 0; V.push([ux + Math.sign(ux) * out, y + down + lift, vz + out2]); }
  for (let j = 0; j + 1 < vs.length; j++) for (let i = 0; i + 1 < n; i++) { const a = j * n + i, b = a + 1, c = a + n, e = c + 1; T.push([a, e, b], [a, c, e]); }
  emit(p, k, V, T, true);
}
/** A board seen from the front: five sides, its back against something. */
const slab = (p, k, x, y, z, w, h, d) => { const X = w / 2, Z = d, q = (i, j, l) => p.at(x + i * X, y + j * h, z + l * Z), f = (a, b, c, e) => p.m.quad(k, a, b, c, e); f(q(-1, 0, 1), q(1, 0, 1), q(1, 1, 1), q(-1, 1, 1)); f(q(1, 0, 1), q(1, 0, 0), q(1, 1, 0), q(1, 1, 1)); f(q(-1, 0, 0), q(-1, 0, 1), q(-1, 1, 1), q(-1, 1, 0)); f(q(-1, 1, 1), q(1, 1, 1), q(1, 1, 0), q(-1, 1, 0)); f(q(-1, 0, 0), q(1, 0, 0), q(1, 0, 1), q(-1, 0, 1)); };
/** A cabinet leaf: stiles and rails 62 mm wide, 20 mm thick, the panel sunk 9 mm, two butt hinges and a bar to pull. z is the face of the carcass. */
export function leaf(p, k, x, y, z, w, h, {hinge = 0, pull = 'bar', metal = 'bronze', panel = k} = {}) {
  const g = 0.0025, W = w - 2 * g, H = h - 2 * g, f = Math.min(0.062, W * 0.24, H * 0.3); y += g;
  for (const i of [-1, 1]) slab(p, k, x + i * (W / 2 - f / 2), y, z, f, H, 0.02); slab(p, k, x, y, z, W - 2 * f, f, 0.02); slab(p, k, x, y + H - f, z, W - 2 * f, f, 0.02);
  { const X = W / 2 - f, q = (i, j) => p.at(x + i * X, y + (j ? H - f : f), z + 0.011); p.m.quad(panel, q(-1, 0), q(1, 0), q(1, 1), q(-1, 1)); }
  if (hinge) for (const t of [0.14, 0.86]) slab(p, metal, x + hinge * (W / 2 + 0.001), y + H * t - 0.035, z + 0.014, 0.011, 0.07, 0.012);
  if (pull === 'bar') { const at = hinge ? x - hinge * (W / 2 - f / 2) : x, L = hinge ? Math.min(0.22, H * 0.4) : Math.min(0.24, W * 0.5); if (hinge) { const y0 = y + H * 0.5 - L / 2; slab(p, metal, at, y0, z + 0.043, 0.011, L, 0.011); for (const t of [0.12, 0.88]) slab(p, metal, at, y0 + L * t - 0.005, z + 0.02, 0.01, 0.01, 0.023); } else { slab(p, metal, x, y + H / 2 - 0.006, z + 0.043, L, 0.011, 0.011); for (const t of [-0.4, 0.4]) slab(p, metal, x + t * L, y + H / 2 - 0.005, z + 0.02, 0.01, 0.01, 0.023); } }
}
/** Glazed tiles in courses, each set a millimetre out of true so each mirrors its own piece of the room; the joint is 3 mm of lime behind them. Upright at z, or lying at height y if `flat`. */
export function tiles(p, k, x, y, z, w, h, tw, th, flat = false) {
  const nx = Math.max(1, Math.round(w / tw)), ny = Math.max(1, Math.round(h / th)), a = w / nx, b = h / ny, g = 0.0015, P = (u, v, o) => (flat ? p.at(x + u, y + o, z - v) : p.at(x + u, y + v, z + o));
  p.m.quad('plaster', P(-w / 2, flat ? -h / 2 : 0, 0), P(w / 2, flat ? -h / 2 : 0, 0), P(w / 2, flat ? h / 2 : h, 0), P(-w / 2, flat ? h / 2 : h, 0));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = -w / 2 + i * a, v = (flat ? -h / 2 : 0) + j * b, o = () => 0.003 + (p.r() - 0.5) * 0.002; p.m.quad(k, P(u + g, v + g, o()), P(u + a - g, v + g, o()), P(u + a - g, v + b - g, o()), P(u + g, v + b - g, o())); }
}
const stone = (p, k, x, y, z, w, h, d) => p.soft(k, x, y, z, w, h, d, 0.008);
const taper = (p, k, x, z, h, a, b, y0 = 0) => { const r = (s, y) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => [x + i * s / 2, y, z + j * s / 2]), A = r(b, y0), B = r(a, h); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; p.m.quad(k, p.at(...A[i]), p.at(...B[i]), p.at(...B[j]), p.at(...A[j])); } p.m.quad(k, p.at(...B[3]), p.at(...B[2]), p.at(...B[1]), p.at(...B[0])); };
/** A swan-neck tap: foot, neck, lever. Water falls at z + reach. */
const tap = (p, x, y, z, high, reach, k = 'bronze') => { spin(p, k, x, z, [[0.026, y], [0.026, y + 0.012], [0.013, y + 0.02]], 10); const R = reach / 2, pts = [[x, y, z], [x, y + high - R, z]]; for (let i = 1; i <= (p.tier > 2 ? 6 : 4); i++) { const t = Math.PI * i / (p.tier > 2 ? 6 : 4); pts.push([x, y + high - R + R * Math.sin(t), z + R - R * Math.cos(t)]); } pts.push([x, y + high - R - 0.03, z + reach]); tube(p, k, pts, 0.0105, 7); tube(p, k, [[x + 0.02, y + 0.05, z], [x + 0.075, y + 0.065, z]], 0.006, 5); };
const shade = (p, x, y, z, r, h) => { const n = p.tier > 2 ? 18 : 12, prof = [[0.72, 0], [0.9, 0.18], [1, 0.5], [0.9, 0.82], [0.72, 1]].map(([a, b]) => [r * a, y + h * b]); spin(p, 'lamp', x, z, prof, n); for (const t of [0, 1]) spin(p, 'bronze', x, z, [[r * 0.715, y + h * t - 0.004], [r * 0.735, y + h * t], [r * 0.715, y + h * t + 0.004]], n); };
const foot = (p, x, y, z, h) => spin(p, 'bronze', x, z, [[0.0, y], [0.062, y], [0.06, y + 0.012], [0.014, y + 0.02], [0.009, y + 0.05], [0.009, y + h]], 10);

/** A dining chair: tapered legs, rails let into them, a back rail bent in five, a sewn seat a little pressed in. */
const chair = (p, x, z, turn = 0, cloth = 'white_linen') => {
  const c = Math.cos(turn), s = Math.sin(turn), was = p.at, here = {m: p.m, r: p.r, tier: Math.min(p.tier, 2), soft: p.soft, at: (a, y, b) => was.call(p, x + a * c - b * s, y, z + a * s + b * c)};
  for (const i of [-1, 1]) { taper(here, 'timber', i * 0.2, 0.19, 0.43, 0.036, 0.026); taper(here, 'timber', i * 0.2, -0.2, 0.8, 0.03, 0.032); slab(here, 'timber', i * 0.2 - 0.0, 0.34, -0.18, 0.02, 0.055, 0.355); }
  slab(here, 'timber', 0, 0.35, 0.178, 0.37, 0.05, 0.02); slab(here, 'timber', 0, 0.35, -0.21, 0.37, 0.05, 0.02);
  body(here, cloth, 0, 0.4, 0, 0.45, 0.06, 0.42, {r: 0.05, crown: 0.018, dent: [0.014, 0, -0.01, 0.13], low: true});
  const B = 4, line = Array.from({length: B + 1}, (_, i) => { const u = i / B * 2 - 1; return [u * 0.215, -0.2 - 0.035 * (1 - u * u)]; });
  for (let i = 0; i < B; i++) { const [a, b] = [line[i], line[i + 1]], q = (e, y, o) => here.at(e[0], y, e[1] + o); for (const o of [0.011, -0.011]) { const Q = [q(a, 0.64, o), q(b, 0.64, o), q(b, 0.8, o), q(a, 0.8, o)]; o > 0 ? p.m.quad('timber', ...Q) : p.m.quad('timber', ...Q.reverse()); } p.m.quad('timber', q(a, 0.8, 0.011), q(b, 0.8, 0.011), q(b, 0.8, -0.011), q(a, 0.8, -0.011)); p.m.quad('timber', q(a, 0.64, -0.011), q(b, 0.64, -0.011), q(b, 0.64, 0.011), q(a, 0.64, 0.011)); }
};
/** Folded towels or blankets in a pile: each fold shows as a round edge. */
const folded = (p, k, x, y, z, w, d, n, t = 0.035) => { for (let i = 0; i < n; i++) body({...low(p), at: p.at.bind(p)}, Array.isArray(k) ? k[i % k.length] : k, x + (i % 2 ? 0.006 : -0.004), y + i * t, z, w - i * 0.006, t * 1.04, d - i * 0.004, {r: t * 0.48, crown: 0.003, belly: 0.002, low: true}); };
const low = (p) => ({m: p.m, r: p.r, tier: Math.min(2, p.tier)});

export const CRAFT = {
  bed(p, w, d) {
    const H = -d / 2 + 0.03, n = w > 1.3 ? 2 : 1, parts = w > 1.3 ? 4 : 2, L = w + 0.5;
    // Frame: side rails on a set-back foot, and a headboard of framed panels.
    p.box('timber', 0, 0, 0.04, w - 0.24, 0.1, d - 0.3); for (const i of [-1, 1]) p.box('timber', i * (w / 2 - 0.02), 0.1, 0, 0.04, 0.17, d); p.box('timber', 0, 0.1, d / 2 - 0.02, w - 0.08, 0.17, 0.04); p.box('timber', 0, 0.1, 0, w - 0.08, 0.1, d - 0.08);
    p.box('cedar', 0, 0, H - 0.01, L, 1.1, 0.03); for (let i = 0; i < parts; i++) leaf(p, 'cedar', (i - (parts - 1) / 2) * L / parts, 0.24, H + 0.005, L / parts, 0.86, {pull: null}); stone(p, 'cedar', 0, 1.1, H + 0.002, L + 0.03, 0.028, 0.075);
    body(p, 'white_linen', 0, 0.22, 0.01, w - 0.06, 0.27, d - 0.09, {r: 0.06, crown: 0.012, belly: 0.008, cord: 'sand_wool'});
    drape(p, 'white_linen', w - 0.04, 0.515, -d * 0.16, d / 2 - 0.06, 0.25, {foot: true, puff: 0.045});
    body(p, 'white_linen', 0, 0.5, -d * 0.16, w + 0.01, 0.075, 0.3, {r: 0.036, crown: 0.012, belly: 0.004});      // the top edge, turned back
    drape(p, 'clay_cloth', w - 0.02, 0.545, d * 0.2, d * 0.43, 0.2, {puff: 0.03, fold: 0.01});
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w * 0.48; pillow(p, 'white_linen', x, 0.69, -d / 2 + 0.2, w / n * 0.9, 0.17, 0.46, 1.05); pillow(p, 'white_linen', x + 0.01, 0.62, -d / 2 + 0.4, w / n * 0.88, 0.17, 0.46, 0.5); pillow(p, 'sage_cloth', x * 0.72, 0.68, -d / 2 + 0.56, 0.42, 0.13, 0.36, 0.95, x * 0.1); }
  },
  sofa(p, w, d, f) {
    const c = f.cloth ?? 'white_linen', n = Math.max(1, Math.round((w - 0.36) / 0.72)), W = (w - 0.36) / n;
    for (const i of [-1, 1]) for (const j of [-1, 1]) taper(p, 'timber', i * (w / 2 - 0.09), j * (d / 2 - 0.09), 0.12, 0.05, 0.036); p.box('timber', 0, 0.12, 0, w - 0.02, 0.07, d - 0.02); p.box(c, 0, 0.19, -0.02, w - 0.34, 0.1, d - 0.16);
    body(p, c, 0, 0.19, -d / 2 + 0.09, w - 0.02, 0.5, 0.17, {r: 0.06, crown: 0.012, cord: c}); for (const i of [-1, 1]) body(p, c, i * (w / 2 - 0.09), 0.19, 0.02, 0.17, 0.42, d - 0.05, {r: 0.06, crown: 0.014, cord: c});
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * W; body(p, c, x, 0.29, 0.07, W - 0.008, 0.145, d - 0.25, {r: 0.05, crown: 0.035, dent: [0.022 + 0.006 * Math.sin(i * 2.3 + w), 0.02 * Math.sin(i * 4), -0.02, 0.2], cord: c}); pillow(p, c, x, 0.64, -d / 2 + 0.27, W * 0.98, 0.17, 0.46, 1.33); }
    pillow(p, 'clay_cloth', -w / 2 + 0.38, 0.62, -d / 2 + 0.44, 0.42, 0.14, 0.4, 1.12, -0.25); if (w > 1.6) pillow(p, 'sage_cloth', w / 2 - 0.38, 0.62, -d / 2 + 0.44, 0.42, 0.14, 0.4, 1.12, 0.3);
  },
  armchair(p, w, d, f) {
    const c = f.cloth ?? 'sage_cloth', X = w / 2 - 0.025;
    for (const i of [-1, 1]) { taper(p, 'timber', i * X, d * 0.36, 0.53, 0.042, 0.03); taper(p, 'timber', i * X, -d * 0.36, 0.53, 0.042, 0.03); stone(p, 'timber', i * X, 0.53, 0, 0.066, 0.028, d * 0.84); p.box('timber', i * X, 0.2, 0, 0.026, 0.07, d * 0.7); }
    p.box('timber', 0, 0.2, d * 0.36 - 0.01, w - 0.09, 0.07, 0.026); p.box('timber', 0, 0.2, -d * 0.36 + 0.01, w - 0.09, 0.07, 0.026); for (let i = 0; i < 5; i++) p.box('timber', 0, 0.245, (i / 4 - 0.5) * d * 0.6, w - 0.08, 0.016, 0.05);
    body(p, c, 0, 0.262, 0.03, w - 0.125, 0.145, d - 0.12, {r: 0.05, crown: 0.035, dent: [0.026, 0, -0.02, 0.2], cord: c}); body(p, c, 0, 0.38, -d / 2 + 0.13, w - 0.13, 0.47, 0.15, {r: 0.055, crown: 0.015, cord: c, tilt: 0.16});
  },
  nightstand(p, w, d) {
    for (const i of [-1, 1]) for (const j of [-1, 1]) taper(p, 'timber', i * (w / 2 - 0.03), j * (d / 2 - 0.03), 0.24, 0.034, 0.024); p.box('timber', 0, 0.24, -0.01, w, 0.2, d - 0.02); stone(p, 'timber', 0, 0.44, 0, w + 0.02, 0.026, d + 0.015); leaf(p, 'timber', 0, 0.245, d / 2 - 0.02, w - 0.01, 0.19, {}); p.box('timber', 0, 0.1, 0, w - 0.05, 0.016, d - 0.05);
    folded(p, ['paper', 'clay_cloth'], -w * 0.1, 0.116, 0, w * 0.5, d * 0.55, 2, 0.028); foot(p, 0, 0.466, 0, 0.17); shade(p, 0, 0.62, 0, 0.13, 0.2);
  },
  wardrobe(p, w, d) { p.box('charcoal', 0, 0, -0.03, w - 0.04, 0.07, d - 0.08); p.box('cedar', 0, 0.07, -0.01, w, 2.05, d - 0.02); stone(p, 'cedar', 0, 2.12, 0.005, w + 0.03, 0.03, d + 0.03); const n = Math.max(2, Math.round(w / 0.55)), W = (w - 0.03) / n; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * W, h = i % 2 ? 1 : -1; leaf(p, 'timber_light', x, 0.09, d / 2 - 0.02, W, 1.5, {hinge: h}); leaf(p, 'timber_light', x, 1.6, d / 2 - 0.02, W, 0.5, {hinge: h, pull: null}); } },
  desk(p, w, d) {
    stone(p, 'timber', 0, 0.71, 0, w, 0.032, d); for (const i of [-1, 1]) for (const j of [-1, 1]) taper(p, 'timber', i * (w / 2 - 0.05), j * (d / 2 - 0.05), 0.71, 0.05, 0.03); for (const j of [-1, 1]) p.box('timber', 0, 0.6, j * (d / 2 - 0.05) - (j > 0 ? 0.03 : 0), w - 0.13, 0.11, 0.02); for (const i of [-1, 1]) p.box('timber', i * (w / 2 - 0.05), 0.62, 0, 0.02, 0.09, d - 0.14);
    leaf(p, 'timber_light', 0, 0.605, d / 2 - 0.07, Math.min(0.7, w * 0.5), 0.1, {}); folded(p, ['paper', 'sage_cloth'], -w * 0.22, 0.742, 0, 0.24, 0.17, 2, 0.02); foot(p, w * 0.36, 0.742, -d * 0.2, 0.25); shade(p, w * 0.36, 0.98, -d * 0.2, 0.12, 0.17);
  },
  table6(p, w, d, f) {
    const long = w >= d, L = long ? w : d, S = long ? d : w, P = (k, u, y, v, a, h, b, r) => (r ? stone(p, k, long ? u : v, y, long ? v : u, long ? a : b, h, long ? b : a) : p.box(k, long ? u : v, y, long ? v : u, long ? a : b, h, long ? b : a));
    // Top of boards held flat by a cross board at each end; a beam runs through both trestles and is pegged.
    const end = 0.11, n = Math.max(3, Math.round(S / 0.2)), bw = S / n; for (let i = 0; i < n; i++) P('timber', 0, 0.7, (i - (n - 1) / 2) * bw, L - 2 * end - 0.004, 0.044, bw - 0.003, 1); for (const i of [-1, 1]) P('timber', i * (L / 2 - end / 2), 0.699, 0, end, 0.046, S, 1);
    for (const i of [-1, 1]) { const u = i * (L / 2 - 0.34); P('timber', u, 0, 0, 0.09, 0.07, S * 0.72, 1); P('timber', u, 0.07, 0, 0.07, 0.56, 0.16); P('timber', u, 0.63, 0, 0.08, 0.07, S * 0.66); P('timber_light', u + i * 0.075, 0.33, 0, 0.022, 0.13, 0.03); } P('timber', 0, 0.35, 0, L - 0.5, 0.09, 0.04);
    P('sand_wool', 0, 0.746, 0, L * 0.8, 0.005, 0.3); if (f.chairs === false) return;
    const m = Math.max(1, Math.floor(L / 0.62)), off = S / 2 + 0.22; for (let i = 0; i < m; i++) for (const s of [-1, 1]) { const u = (i - (m - 1) / 2) * L / m, v = s * (S / 2 - 0.19); long ? chair(p, u, s * off, s > 0 ? Math.PI : 0) : chair(p, s * off, u, s > 0 ? Math.PI / 2 : -Math.PI / 2); spin(p, 'white_linen', long ? u : v, long ? v : u, [[0, 0.752], [0.085, 0.753], [0.128, 0.768], [0.133, 0.767], [0.09, 0.746]], p.tier > 2 ? 18 : 12); spin(p, 'glass', long ? u + 0.17 : v - s * 0.06, long ? v - s * 0.06 : u + 0.17, [[0.03, 0.747], [0.034, 0.8], [0.032, 0.845]], 8); }
    spin(p, 'lamp', 0, 0, [[0.035, 0.751], [0.042, 0.79], [0.03, 0.84], [0, 0.85]], 10); spin(p, 'bronze', long ? 0.18 : 0, long ? 0 : 0.18, [[0.04, 0.751], [0.066, 0.8], [0.07, 0.86], [0.045, 0.93], [0.05, 0.95]], 12); p.leaves('leaf_silver', long ? 0.18 : 0, 0.93, long ? 0 : 0.18, 0.1, 14, 0.14, 1);
  },
  roundtable(p, w) { const r = w / 2; spin(p, 'timber', 0, 0, [[0.27, 0], [0.26, 0.03], [0.12, 0.07], [0.05, 0.16], [0.045, 0.45], [0.09, 0.64], [0.2, 0.7]], 14); spin(p, 'travertine', 0, 0, [[0, 0.7], [r - 0.01, 0.7], [r, 0.71], [r, 0.732], [r - 0.008, 0.74], [0, 0.74]], p.tier > 2 ? 32 : 22); for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2 + 0.4; chair(p, (r + 0.2) * Math.sin(t), (r + 0.2) * Math.cos(t), Math.PI - t, 'sage_cloth'); } spin(p, 'lamp', 0, 0, [[0.035, 0.74], [0.042, 0.78], [0.03, 0.83], [0, 0.84]], 10); },
  lowtable(p, w, d) {
    const n = Math.max(3, Math.round(d / 0.14)), b = d / n; for (let i = 0; i < n; i++) stone(p, 'timber', 0, 0.305, (i - (n - 1) / 2) * b, w, 0.04, b - 0.004); for (const i of [-1, 1]) { for (const j of [-1, 1]) taper(p, 'timber', i * (w / 2 - 0.09), j * (d / 2 - 0.07), 0.305, 0.055, 0.036); p.box('timber', i * (w / 2 - 0.09), 0.25, 0, 0.04, 0.055, d - 0.16); } const s = 5; for (let i = 0; i < s; i++) p.box('timber', 0, 0.11, (i / (s - 1) - 0.5) * (d - 0.2), w - 0.22, 0.014, 0.05);
    for (const i of [-1, 1]) p.box('timber', i * (w / 2 - 0.13), 0.09, 0, 0.03, 0.02, d - 0.1); folded(p, ['paper', 'sage_cloth', 'paper'], -w * 0.2, 0.345, 0, 0.26, 0.2, 2, 0.022); spin(p, 'bronze', w * 0.22, 0, [[0.05, 0.345], [0.095, 0.38], [0.11, 0.42], [0.1, 0.46], [0.093, 0.455], [0.1, 0.42]], 14); p.leaves('leaf', w * 0.22, 0.45, 0, 0.1, 16, 0.12, 0.9);
  },
  island(p, w, d) {
    p.box('charcoal', 0, 0, 0, w - 0.22, 0.08, d - 0.22); p.box('cedar', 0, 0.08, 0, w - 0.1, 0.78, d - 0.1); stone(p, 'travertine', 0, 0.86, 0, w, 0.05, d); const n = Math.max(1, Math.round(w / 0.6)), W = (w - 0.1) / n;
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * W; leaf(p, 'cedar', x, 0.66, d / 2 - 0.05, W, 0.195, {}); leaf(p, 'cedar', x, 0.085, d / 2 - 0.05, W, 0.57, {hinge: i % 2 ? 1 : -1}); }
    const back = {m: p.m, r: p.r, tier: p.tier, at: (a, y, b) => p.at(-a, y, -b)}; for (let i = 0; i < n; i++) leaf(back, 'cedar', (i - (n - 1) / 2) * W, 0.085, d / 2 - 0.05, W, 0.77, {pull: null});
    spin(p, 'copper', w * 0.3, 0, [[0.06, 0.91], [0.08, 0.915], [0.17, 0.965], [0.205, 1.02], [0.2, 1.022], [0.16, 0.97], [0, 0.93]], 18); for (let i = 0; i < 6; i++) { const t = i * 1.05, r = i ? 0.085 : 0; spin(p, i % 2 ? 'clay_cloth' : 'reed', w * 0.3 + r * Math.cos(t * 1.25), r * Math.sin(t * 1.25), [[0, 0.965], [0.03, 0.975], [0.042, 1.005], [0.03, 1.035], [0, 1.04]].map(([a, b]) => [a, b + (i ? 0 : 0.015)]), 8); }
  },
  counter(p, w, d) {
    const n = Math.max(1, Math.round(w / 0.6)), W = w / n, F = d / 2 - 0.03, sink = w >= 1.7, sx = (Math.floor(n / 2) - (n - 1) / 2) * W, a = Math.min(0.5, W - 0.06), b = Math.min(0.36, d - 0.24);
    p.box('charcoal', 0, 0, -0.035, w - 0.04, 0.09, d - 0.11); p.box('cedar', 0, 0.09, -0.015, w, 0.77, d - 0.03);
    if (!sink) stone(p, 'travertine', 0, 0.86, 0.005, w, 0.04, d + 0.01); else { // the slab is cut round the basin
      const L = sx - a / 2 + w / 2, R = w / 2 - sx - a / 2, Y = 0.86, h = 0.04; stone(p, 'travertine', -w / 2 + L / 2, Y, 0.005, L, h, d + 0.01); stone(p, 'travertine', w / 2 - R / 2, Y, 0.005, R, h, d + 0.01); const z0 = 0.02 - b / 2, z1 = 0.02 + b / 2, B = z0 + d / 2, E = d / 2 + 0.01 - z1; stone(p, 'travertine', sx, Y, -d / 2 + B / 2, a, h, B); stone(p, 'travertine', sx, Y, z1 + E / 2, a, h, E);
      const q = (i, y, j, t) => p.at(sx + i * (a / 2 - t), y, 0.02 + j * (b / 2 - t)), y0 = 0.72, t = 0.02; p.m.quad('copper', q(-1, y0, 1, t), q(1, y0, 1, t), q(1, y0, -1, t), q(-1, y0, -1, t)); for (const [i, j, u, v] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) p.m.quad('copper', q(i, y0, j, t), q(u, y0, v, t), q(u, 0.9, v, 0), q(i, 0.9, j, 0)); spin(p, 'bronze', sx, 0.02, [[0.03, 0.7215], [0.022, 0.7225], [0, 0.7215]], 10); tap(p, sx, 0.9, -d / 2 + B * 0.5 + 0.02, 0.3, 0.17);
    }
    tiles(p, 'tile_teal', 0, 0.9, -d / 2 + 0.006, w, 0.3, p.tier > 2 ? 0.1 : 0.15, p.tier > 2 ? 0.1 : 0.15);
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * W; leaf(p, 'timber_light', x, 0.68, F, W, 0.17, {}); leaf(p, 'timber_light', x, 0.095, F, W, 0.58, {hinge: i % 2 ? 1 : -1}); }
    stone(p, 'timber', 0, 1.5, -d / 2 + 0.14, w, 0.032, 0.26); for (let i = 0; i < Math.max(2, n - 1); i++) p.box('bronze', (i / (Math.max(2, n - 1) - 1) - 0.5) * (w - 0.3), 1.38, -d / 2 + 0.03, 0.02, 0.12, 0.05);
    for (let i = 0; i < n * 2; i++) { const x = (i - n + 0.5) * w / (n * 2), z = -d / 2 + 0.14, tall = i % 4 === 2; spin(p, i % 3 ? 'white_linen' : 'copper', x, z, tall ? [[0.04, 1.532], [0.06, 1.57], [0.058, 1.64], [0.03, 1.69], [0.034, 1.71]] : [[0.035, 1.532], [0.05, 1.545], [0.066, 1.6], [0.07, 1.64], [0.065, 1.638], [0.05, 1.56]], p.tier > 2 ? 14 : 10); }
  },
  range(p, w, d) {
    p.box('charcoal', 0, 0, -0.01, w, 0.89, d - 0.02); stone(p, 'charcoal', 0, 0.89, 0, w + 0.01, 0.02, d + 0.01); leaf(p, 'charcoal', 0, 0.12, d / 2 - 0.02, w * 0.94, 0.56, {pull: null, panel: 'charcoal'}); p.box('ember', 0, 0.3, d / 2 - 0.004, w * 0.5, 0.18, 0.004); tube(p, 'bronze', [[-w * 0.4, 0.64, d / 2 + 0.045], [w * 0.4, 0.64, d / 2 + 0.045]], 0.011, 8); for (const i of [-1, 1]) p.box('bronze', i * w * 0.36, 0.632, d / 2 + 0.02, 0.014, 0.016, 0.05);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * w * 0.2, knob = [[0.022, 0], [0.02, 0.028], [0, 0.03]]; tube(p, 'bronze', [[x, 0.79, d / 2 - 0.01], [x, 0.79, d / 2 + 0.03]], knob[0][0], 10); } for (const i of [-1, 1]) for (const r of [0.14, 0.09]) spin(p, 'charcoal', i * w * 0.25, 0, [[r, 0.91], [r, 0.922], [r - 0.014, 0.922], [r - 0.014, 0.91]], 14);
    // Hood: a folded copper skirt with a rolled lip, riveted to its flue.
    const q = (X, y, Z) => [[-X, y, Z], [X, y, Z], [X, y, -Z], [-X, y, -Z]].map(([a, b, c]) => p.at(a, b, c - d * 0.1)), R = [q(w / 2, 1.72, d * 0.4), q(w / 2, 1.8, d * 0.4), q(w * 0.2, 2.12, d * 0.2), q(w * 0.2, 3.2, d * 0.2)]; for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) p.m.quad('copper', R[k][i], R[k][(i + 1) % 4], R[k + 1][(i + 1) % 4], R[k + 1][i]); tube(p, 'copper', [[-w / 2, 1.72, d * 0.3], [w / 2, 1.72, d * 0.3]], 0.012, 6); for (let i = 0; i < 7; i++) p.box('bronze', (i - 3) * w * 0.14, 1.765, d * 0.302, 0.012, 0.012, 0.006);
    for (const i of [-1, 1]) { const x = i * w * 0.25, y = 0.922; spin(p, 'copper', x, 0, [[0.11, y], [0.125, y + 0.015], [0.125, y + 0.13], [0.131, y + 0.134], [0.118, y + 0.14], [0.06, y + 0.155], [0.0, y + 0.158]], 16); tube(p, 'bronze', [[x + 0.12, y + 0.1, 0], [x + 0.32, y + 0.13, 0.02]], 0.009, 6); spin(p, 'bronze', x, 0, [[0.01, y + 0.157], [0.02, y + 0.175], [0, y + 0.185]], 8); }
  },
  bench(p, w, d) { const long = w >= d, L = long ? w : d, S = long ? d : w, P = (k, u, y, v, a, h, b, r) => (r ? stone : (q, ...z) => p.box(...z))(p, k, long ? u : v, y, long ? v : u, long ? a : b, h, long ? b : a), n = S > 0.3 ? 3 : 2; for (let i = 0; i < n; i++) P('timber', 0, 0.41, (i - (n - 1) / 2) * S / n, L, 0.045, S / n - 0.008, 1); for (const i of [-1, 1]) { const u = i * (L / 2 - 0.18); P('timber', u, 0, 0, 0.06, 0.37, S * 0.78); P('timber', u, 0.37, 0, 0.07, 0.04, S * 0.94); for (const v of [-0.28, 0.28]) P('timber_light', u, 0.4555, v * S, 0.05, 0.0015, 0.03); } P('timber', 0, 0.2, 0, L - 0.36, 0.07, 0.03); },
  rug(p, w, d) { // a woven field, two borders, a bound edge, and the warp knotted into a fringe at both ends
    p.soft('sand_wool', 0, 0, 0, w, 0.013, d - 0.1, 0.005); for (const s of [-1, 1]) { const z = s * (d / 2 - 0.16); p.box('clay_cloth', 0, 0.0125, z, w - 0.06, 0.0015, 0.06); p.box('clay_cloth', 0, 0.0125, z - s * 0.09, w - 0.06, 0.0015, 0.016); const n = Math.min(70, Math.round(w / 0.045)); for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * w - w / 2, e = (p.r() - 0.5) * 0.02, z0 = s * (d / 2 - 0.052), z1 = s * d / 2, Q = [p.at(x - 0.009, 0.009, z0), p.at(x + 0.009, 0.009, z0), p.at(x + e + 0.014, 0.003, z1), p.at(x + e - 0.014, 0.003, z1)]; s > 0 ? p.m.quad('sand_wool', ...Q.reverse()) : p.m.quad('sand_wool', ...Q); } } },
  mat(p, w, d) { p.soft('sage_cloth', 0, 0, 0, w, 0.018, d, 0.006); const n = Math.round(d / 0.3); for (let i = 1; i < n; i++) p.box('clay_cloth', 0, 0.0178, -d / 2 + i * d / n, w - 0.03, 0.0008, 0.004); tube(p, 'white_linen', [[-w * 0.36, 0.088, -d / 2 + 0.13], [-w * 0.34, 0.088, -d / 2 + 0.13], [0, 0.086, -d / 2 + 0.13], [w * 0.34, 0.088, -d / 2 + 0.13], [w * 0.36, 0.088, -d / 2 + 0.13]], 0.075, p.tier > 2 ? 14 : 10); for (const i of [-1, 1]) spin(p, 'clay_cloth', i * w * 0.3, -d / 2 + 0.13, [[0, 0.1615], [0.008, 0.164], [0, 0.166]], 6); },
  /** A round cushion for sitting on the floor: two cloths and a gathered side band, filled with hulls. Under its own weight the foot spreads
   * 12 mm; where people sit the crown is pressed 38 mm below its highest ring and the cloth draws toward the dent in folds. */
  cushion(p, w) {
    // Gathers: one every four points round, 9 mm deep at the fullest part of the band. Folds: one every five points, deepest half way to the dent.
    const R = w * 0.47, H = 0.125, n = p.tier > 2 ? 40 : p.tier > 1 ? 24 : 18, ring = (f, y, wave = 0, fold = 0) => Array.from({length: n}, (_, i) => { const t = i * TAU / n, r = R * f - wave * (i % 4 === 0 ? 1 : i % 2 ? 0.25 : 0); return [r * Math.cos(t), y + fold * (Math.cos(t * Math.round(n / 5) + 1.3 * Math.sin(t * 2 + p.f.x)) - 0.4), r * Math.sin(t)]; });
    skin(p, 'clay_cloth', [ring(0.93, 0), ring(1.015, 0.012, 0.004), ring(1.045, 0.042, 0.009), ring(1.035, 0.08, 0.009), ring(0.985, H - 0.008, 0.004), ring(0.95, H + 0.004)]);
    skin(p, 'clay_cloth', [ring(0.95, H + 0.004), ring(0.87, H + 0.022, 0, 0.002), ring(0.72, H + 0.019, 0, 0.006), ring(0.5, H - 0.002, 0, 0.009), ring(0.24, H - 0.013, 0, 0.004)], {end: [0, H - 0.016, 0]});
    /* The upper seam is what the eye finds first: even the lightest cushion has its cord there. */ for (const [f, y] of p.tier > 1 ? [[0.968, H + 0.001], [0.985, 0.008]] : [[0.968, H + 0.001]]) tube(p, 'sand_wool', ring(f, y), 0.006, p.tier > 2 ? 5 : p.tier > 1 ? 4 : 3, true); spin(p, 'sand_wool', 0, 0, [[0.014, H - 0.014], [0.011, H - 0.009], [0, H - 0.008]], 8);
    const a = 0.9, at = (t, out, y) => [(R * 1.035 + out) * Math.cos(t), y, (R * 1.035 + out) * Math.sin(t)]; tube(p, 'clay_cloth', [at(a - 0.2, 0.002, 0.066), at(a - 0.12, 0.014, 0.06), at(a, 0.02, 0.056), at(a + 0.12, 0.014, 0.06), at(a + 0.2, 0.002, 0.066)], 0.008, 5);
  },
  pendant(p, w) { const n = p.tier > 2 ? 24 : 16; p.box('charcoal', 0, 0.3, 0, 0.008, 1.6, 0.008); spin(p, 'lamp', 0, 0, [[w * 0.2, -0.18], [w * 0.36, -0.12], [w * 0.47, -0.04], [w * 0.5, 0.05], [w * 0.47, 0.14], [w * 0.34, 0.24], [w * 0.1, 0.32]], n); for (const [r, y] of [[0.2, -0.18], [0.47, -0.04], [0.47, 0.14], [0.1, 0.32]]) spin(p, 'bronze', 0, 0, [[w * r, y - 0.004], [w * r + 0.005, y], [w * r, y + 0.004]], n); },
  lantern(p) { p.soft('charcoal', 0, 0, 0, 0.2, 0.025, 0.2, 0.006); spin(p, 'lamp', 0, 0, [[0.05, 0.03], [0.062, 0.08], [0.062, 0.25], [0.05, 0.3]], 12); for (const i of [-1, 1]) for (const j of [-1, 1]) p.box('charcoal', i * 0.085, 0.025, j * 0.085, 0.012, 0.33, 0.012); for (const y of [0.13, 0.23]) for (const i of [-1, 1]) { p.box('charcoal', i * 0.085, y, 0, 0.006, 0.008, 0.16); p.box('charcoal', 0, y, i * 0.085, 0.16, 0.008, 0.006); } const e = (s, y) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => p.at(i * s, y, j * s)), A = e(0.125, 0.352), B = e(0.03, 0.41); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; p.m.quad('charcoal', A[i], B[i], B[j], A[j]); } p.m.quad('charcoal', ...e(0.125, 0.352)); tube(p, 'bronze', [[-0.04, 0.41, 0], [-0.035, 0.46, 0], [0, 0.48, 0], [0.035, 0.46, 0], [0.04, 0.41, 0]], 0.004, 5); },
  sconce(p) { p.soft('bronze', 0, 0, 0.012, 0.09, 0.34, 0.022, 0.005); const n = 8, R = 0.055, V = [], T = []; for (const [y, r] of [[0.03, 0.8], [0.08, 1], [0.26, 1], [0.31, 0.8]]) for (let i = 0; i <= n; i++) { const t = i / n * Math.PI; V.push([R * r * Math.cos(t), y, 0.03 + R * r * Math.sin(t)]); } for (let q = 0; q < 3; q++) for (let i = 0; i < n; i++) { const a = q * (n + 1) + i; T.push([a, a + n + 2, a + 1], [a, a + n + 1, a + n + 2]); } emit(p, 'lamp', V, T, true); for (const y of [0.024, 0.306]) p.box('bronze', 0, y, 0.05, 0.1, 0.008, 0.055); },
  wc(p, w, d) { const n = p.tier > 2 ? 20 : 14, egg = (a, b, z, y) => Array.from({length: n}, (_, i) => { const t = i * TAU / n; return [a * Math.cos(t), y, z + b * (Math.sin(t) > 0 ? 1.18 : 0.9) * Math.sin(t)]; }), z = 0.06; skin(p, 'white_linen', [egg(0.11, 0.2, z - 0.04, 0.02), egg(0.13, 0.21, z - 0.03, 0.14), egg(0.175, 0.24, z, 0.32), egg(0.183, 0.25, z, 0.385), egg(0.178, 0.245, z, 0.395)]); skin(p, 'white_linen', [egg(0.186, 0.252, z, 0.398), egg(0.19, 0.256, z, 0.41), egg(0.182, 0.248, z, 0.424)], {end: [0, 0.428, z]}); stone(p, 'plaster', 0, 0, -d / 2 + 0.06, 0.5, 1.05, 0.12); stone(p, 'travertine', 0, 1.05, -d / 2 + 0.065, 0.53, 0.025, 0.14); p.box('bronze', 0, 0.84, -d / 2 + 0.122, 0.2, 0.13, 0.006); for (const i of [-1, 1]) p.box('bronze', i * 0.045, 0.86, -d / 2 + 0.127, 0.075, 0.09, 0.005); },
  lavatory(p, w, d) {
    const B = -d / 2, g = Math.max(0.5, w * 0.8); stone(p, 'travertine', 0, 0.74, 0, w, 0.04, d); p.box('timber', 0, 0.5, -0.02, w - 0.04, 0.24, d - 0.07); const n = w > 0.75 ? 2 : 1, W = (w - 0.04) / n; for (let i = 0; i < n; i++) leaf(p, 'timber_light', (i - (n - 1) / 2) * W, 0.505, d / 2 - 0.055, W, 0.23, {}); for (let i = 0; i < 4; i++) p.box('timber', 0, 0.2, (i / 3 - 0.5) * (d - 0.14), w - 0.1, 0.02, 0.07); for (const i of [-1, 1]) for (const j of [-1, 1]) p.box('bronze', i * (w / 2 - 0.05), 0, j * (d / 2 - 0.07), 0.022, 0.5, 0.022); folded(p, 'white_linen', w * 0.2, 0.22, 0, 0.3, d * 0.6, 3, 0.045);
    spin(p, 'travertine', 0, 0.03, [[0.1, 0.78], [0.15, 0.79], [0.2, 0.84], [0.215, 0.9], [0.208, 0.908], [0.198, 0.902], [0.18, 0.85], [0.12, 0.805], [0.02, 0.798]], p.tier > 2 ? 28 : 18); spin(p, 'bronze', 0, 0.03, [[0.024, 0.799], [0.018, 0.803], [0, 0.802]], 8); tap(p, 0, 0.78, B + 0.06, 0.3, 0.15);
    p.box('glass', 0, 1.2, B + 0.035, g, 0.85, 0.008); p.box('bronze', 0, 1.2, B + 0.02, g, 0.85, 0.012); for (const i of [-1, 1]) { p.box('timber', i * (g / 2 + 0.012), 1.175, B + 0.025, 0.026, 0.9, 0.05); p.box('timber', 0, i > 0 ? 2.05 : 1.175, B + 0.025, g, 0.026, 0.05); const s = {m: p.m, r: p.r, tier: p.tier, soft: p.soft, box: (k, x, y, z, a, h, b) => p.box(k, x + i * (g / 2 + 0.085), y + 1.42, z + B + 0.005, a, h, b), at: (x, y, z) => p.at(x + i * (g / 2 + 0.085), y + 1.42, z + B + 0.005)}; CRAFT.sconce(s); }
    spin(p, 'white_linen', w * 0.36, B + 0.14, [[0.03, 0.78], [0.032, 0.86], [0.012, 0.885], [0.012, 0.91]], 10);
  },
  shower(p, w, d) {
    const B = -d / 2 + 0.06; // the lining stands clear of the wall behind it
    tiles(p, 'tile_teal', 0, 0.006, 0, w, d, 0.1, 0.1, true); tiles(p, 'tile_teal', 0, 0.01, B + 0.008, w, 2.29, p.tier > 2 ? 0.1 : 0.15, p.tier > 2 ? 0.2 : 0.3);
    p.box('bronze', 0, 0.011, B + 0.09, w * 0.6, 0.003, 0.06); for (let i = 0; i < 14; i++) p.box('charcoal', (i - 6.5) * w * 0.04, 0.0141, B + 0.09, 0.008, 0.0006, 0.044); // linear drain
    const z = B + 0.055; tube(p, 'bronze', [[0, 1.08, z], [0, 2.12, z], [0, 2.18, z + 0.02], [0, 2.215, z + 0.07], [0, 2.22, z + 0.16], [0, 2.22, B + 0.38]], 0.0105, 8); tube(p, 'bronze', [[-0.15, 1.08, z], [0.15, 1.08, z]], 0.021, 12); for (const i of [-1, 1]) { tube(p, 'bronze', [[i * 0.15, 1.08, z], [i * 0.2, 1.08, z]], 0.026, 12); spin(p, 'bronze', i * 0.075, z - 0.03, [[0.02, 1.06], [0.02, 1.1]], 8); } for (const y of [1.5, 2.02]) p.box('bronze', 0, y, B + 0.03, 0.02, 0.02, 0.05);
    spin(p, 'bronze', 0, B + 0.38, [[0, 2.168], [0.128, 2.17], [0.134, 2.176], [0.128, 2.184], [0.03, 2.19], [0.016, 2.215]], p.tier > 2 ? 28 : 18); tube(p, 'bronze', [[0.1, 1.06, z + 0.01], [0.13, 0.86, z + 0.05], [0.19, 0.78, z + 0.06], [0.25, 0.9, z + 0.04], [0.26, 1.2, z], [0.26, 1.34, z]], 0.006, 5); tube(p, 'bronze', [[0.26, 1.34, z], [0.26, 1.5, z + 0.01], [0.26, 1.55, z + 0.05]], 0.012, 8);
    // Glass 10 mm thick, held by two clips and a rail across the head.
    const X = w / 2 - 0.006, G = d * 0.72, gz = B + 0.02 + G / 2; p.box('glass', X, 0.014, gz, 0.01, 2.0, G); for (const y of [0.35, 1.7]) p.box('bronze', X, y, B + 0.035, 0.03, 0.05, 0.05); p.box('bronze', X, 2.014, gz, 0.022, 0.014, G); p.box('bronze', X, 0.006, gz, 0.02, 0.012, G); tube(p, 'bronze', [[X, 1.02, gz + G * 0.36], [X - 0.05, 1.02, gz + G * 0.36], [X - 0.05, 1.3, gz + G * 0.36], [X, 1.3, gz + G * 0.36]], 0.008, 6);
    stone(p, 'travertine', -w * 0.32, 1.12, B + 0.065, 0.3, 0.02, 0.11); for (let i = 0; i < 3; i++) spin(p, ['clay_cloth', 'white_linen', 'sage_cloth'][i], -w * 0.32 + (i - 1) * 0.085, B + 0.065, [[0.026, 1.14], [0.028, 1.15], [0.028, 1.25], [0.012, 1.27], [0.012, 1.3], [0, 1.302]], 10);
  },
  tub(p, w, d) { const n = p.tier > 2 ? 36 : 24, ring = (r, y, o = 0) => Array.from({length: n}, (_, i) => { const t = i * TAU / n; return [(w / 2 * r + o) * Math.cos(t), y, (d / 2 * r + o) * Math.sin(t)]; }); skin(p, 'white_linen', [ring(0.74, 0), ring(0.8, 0.015), ring(0.88, 0.16), ring(0.945, 0.36), ring(0.985, 0.53), ring(1, 0.56), ring(1, 0.575), ring(0.985, 0.585), ring(1, 0.583, -0.045), ring(1, 0.57, -0.056), ring(0.9, 0.44, -0.03)], {open: true}); skin(p, 'water', [ring(0.95, 0.455, -0.03)].concat([ring(0.5, 0.455)]), {end: [0, 0.455, 0], open: true});
    const z = -d / 2 - 0.1; spin(p, 'bronze', 0, z, [[0.045, 0], [0.045, 0.01], [0.018, 0.016], [0.018, 0.8]], 12); tube(p, 'bronze', [[0, 0.8, z], [0, 0.9, z], [0, 0.945, z + 0.03], [0, 0.955, z + 0.08], [0, 0.95, z + 0.2], [0, 0.92, z + 0.24]], 0.014, 8); for (const i of [-1, 1]) tube(p, 'bronze', [[0, 0.72, z], [i * 0.07, 0.72, z]], 0.013, 8); tube(p, 'bronze', [[0.06, 0.72, z], [0.1, 0.6, z + 0.03], [0.12, 0.66, z + 0.02], [0.1, 0.82, z]], 0.005, 5); },
  'treatment-table'(p, w, d) { const long = w > d, L = long ? w : d, S = long ? d : w, at = long ? (a, y, b) => p.at(-b, y, a) : (a, y, b) => p.at(a, y, b), t = {m: p.m, r: p.r, tier: p.tier, f: p.f, soft: p.soft, at, box: (k, x, y, z, a, h, b) => (long ? p.box(k, -z, y, x, b, h, a) : p.box(k, x, y, z, a, h, b))};
    for (const i of [-1, 1]) for (const j of [-1, 1]) taper(t, 'timber', i * (S * 0.4), j * (L * 0.38), 0.44, 0.07, 0.05); for (const i of [-1, 1]) { t.box('timber', i * S * 0.4, 0.36, 0, 0.04, 0.1, L * 0.76); t.box('timber', 0, 0.36, i * L * 0.38, S * 0.78, 0.1, 0.04); } t.box('timber', 0, 0.46, 0, S * 0.94, 0.03, L * 0.96); t.box('timber', 0, 0.14, 0, S * 0.74, 0.02, L * 0.72); folded(t, ['white_linen', 'sage_cloth'], 0, 0.16, L * 0.16, S * 0.5, 0.32, 3, 0.045);
    body(t, 'white_linen', 0, 0.49, 0, S, 0.13, L, {r: 0.045, crown: 0.012, cord: 'sand_wool'}); drape(t, 'sage_cloth', S + 0.01, 0.64, L * 0.02, L * 0.44, 0.17, {puff: 0.012, fold: 0.008}); pillow(t, 'white_linen', 0, 0.695, -L / 2 + 0.2, S * 0.74, 0.11, 0.28, 0); },
  'rest-lounger'(p, w, d) { for (const i of [-1, 1]) { p.box('timber', i * (w / 2 - 0.025), 0.15, 0, 0.045, 0.06, d); for (const j of [-1, 1]) taper(p, 'timber', i * (w / 2 - 0.03), j * (d / 2 - 0.14), 0.16, 0.05, 0.034); } for (let i = 0; i < 9; i++) p.box('timber', 0, 0.185, (i / 8 - 0.5) * (d - 0.14), w - 0.09, 0.018, 0.07); body(p, 'white_linen', 0, 0.205, d * 0.14, w - 0.06, 0.1, d * 0.7, {r: 0.04, crown: 0.02, dent: [0.018, 0, -d * 0.16, 0.24], cord: 'sand_wool'});
    const t = {m: p.m, r: p.r, tier: p.tier, at: (a, y, b) => { const c = Math.cos(0.62), s = Math.sin(0.62); return p.at(a, 0.215 + y * c + b * s, -d * 0.2 - b * c + y * s); }}; body(t, 'white_linen', 0, 0.0, 0.27, w - 0.06, 0.1, 0.56, {r: 0.04, crown: 0.02, cord: 'sand_wool'}); for (const i of [-1, 1]) tube(p, 'bronze', [[i * (w / 2 - 0.05), 0.2, -d / 2 + 0.06], [i * (w / 2 - 0.05), 0.48, -d / 2 + 0.06]], 0.009, 6); pillow(p, 'clay_cloth', 0, 0.56, -d / 2 + 0.24, w * 0.62, 0.11, 0.26, 0.62); },
  pot(p, w) { const n = p.tier > 2 ? 24 : 16; spin(p, 'clay_cloth', 0, 0, [[w * 0.28, 0], [w * 0.3, 0.01], [w * 0.42, w * 0.28], [w * 0.495, w * 0.55], [w * 0.47, w * 0.7], [w * 0.43, w * 0.76], [w * 0.455, w * 0.785], [w * 0.455, w * 0.82], [w * 0.425, w * 0.825], [w * 0.4, w * 0.76]], n); spin(p, 'soil', 0, 0, [[w * 0.41, w * 0.75], [w * 0.2, w * 0.77], [0, w * 0.76]], 12); tube(p, 'timber', [[0, w * 0.7, 0], [0.015, w * 1.1, 0.01], [-0.01, w * 1.6, -0.005]], 0.02, 7); for (const t of [0.4, 2.5, 4.6]) tube(p, 'timber', [[0, w * 1.35, 0], [0.1 * Math.cos(t), w * 1.6, 0.1 * Math.sin(t)], [0.2 * Math.cos(t), w * 1.95, 0.2 * Math.sin(t)]], 0.009, 5); p.leaves('leaf_silver', 0, w * 1.4, 0, 0.42, 120, 0.17, 0.7, 1.3); },
  column(p, w, d, f) { stone(p, 'limestone', 0, 0, 0, w + 0.14, 0.14, d + 0.14); stone(p, 'limestone', 0, 0.14, 0, w + 0.07, 0.04, d + 0.07); const h = (f.h ?? 3) - 0.18; p.box(f.mat ?? 'timber', 0, 0.18, 0, w, h, d); p.box('bronze', 0, 0.18, 0, w + 0.008, 0.05, d + 0.008); stone(p, f.mat ?? 'timber', 0, 0.18 + h - 0.12, 0, w + 0.07, 0.1, d + 0.07); },
};
CRAFT.seat = (p) => chair(p, 0, 0); CRAFT['treatment-bath'] = CRAFT.tub;

/** Where people sit on each piece: [x, height of the pressed surface, z, turn] in the piece's own frame; the sitter looks along +z. */
export const SEATS = {
  cushion: () => [[0, 0.109, 0, 0]], armchair: () => [[0, 0.416, 0.01, 0]], seat: () => [[0, 0.464, 0, 0]], 'rest-lounger': (w, d) => [[0, 0.307, -d * 0.02, 0]], bed: (w, d) => [[0, 0.56, d / 2 - 0.16, 0]],
  sofa: (w) => { const n = Math.max(1, Math.round((w - 0.36) / 0.72)); return Array.from({length: n}, (_, i) => [(i - (n - 1) / 2) * (w - 0.36) / n, 0.446, 0.05, 0]); },
  bench: (w, d) => { const long = w >= d, n = Math.max(1, Math.floor(Math.max(w, d) / 0.6)); return Array.from({length: n}, (_, i) => { const u = (i - (n - 1) / 2) * Math.max(w, d) / n; return long ? [u, 0.455, 0, 0] : [0, 0.455, u, -Math.PI / 2]; }); },
};
/** In the building's frame: [x, height, z, the way the sitter looks as dx, dz]. */
export function seatsOf(f) { const c = Math.cos(f.a ?? 0), s = Math.sin(f.a ?? 0); return (SEATS[f.kind]?.(f.w, f.d) ?? []).map(([x, y, z, t]) => { const u = -Math.sin(t), v = Math.cos(t); return [f.x + x * c - z * s, (f.y ?? 0) + y, f.z + x * s + z * c, u * c - v * s, u * s + v * c]; }); }
