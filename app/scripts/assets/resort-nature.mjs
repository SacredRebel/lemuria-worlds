// Trees, shrubs, reeds and turf for the resort campus (L66). Grown from code: project-original, no third-party assets.
import {Mesh, rng} from './resort-fittings.mjs';
const T = Math.PI * 2;
const limb = (m, k, a, b, ra, rb, n = 6) => { // a tapered branch from a to b
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, u = d.map((v) => v / L), s = Math.abs(u[1]) < 0.9 ? [u[2], 0, -u[0]] : [1, 0, 0], sl = Math.hypot(...s), p = s.map((v) => v / sl), q = [u[1] * p[2] - u[2] * p[1], u[2] * p[0] - u[0] * p[2], u[0] * p[1] - u[1] * p[0]];
  const at = (o, r, t) => [0, 1, 2].map((i) => o[i] + r * (Math.cos(t) * p[i] + Math.sin(t) * q[i])); for (let i = 0; i < n; i++) { const t = i * T / n, v = (i + 1) * T / n; m.quad(k, at(a, ra, t), at(a, ra, v), at(b, rb, v), at(b, rb, t)); }
};
function leafCloud(m, k, r, c, R, n, size, flat = 0.75) {
  for (let i = 0; i < n; i++) {
    const t = T * r(), y = 2 * r() - 1, g = Math.sqrt(1 - y * y), rr = R * Math.cbrt(0.25 + 0.75 * r()), p = [c[0] + rr * g * Math.cos(t), c[1] + rr * y * flat, c[2] + rr * g * Math.sin(t)], b = T * r(), e = (r() - 0.35) * 1.5, l = size * (0.7 + 0.6 * r()), w = l * 0.5;
    const d = [Math.cos(b) * Math.cos(e), Math.sin(e), Math.sin(b) * Math.cos(e)], s = [-Math.sin(b), 0.35 * (r() - 0.5), Math.cos(b)];
    const at = (u, v) => [0, 1, 2].map((j) => p[j] + d[j] * u * l + s[j] * v * w); m.quad(k, at(0, 0), at(0.5, -0.5), at(1, 0), at(0.5, 0.5));
  }
}
/** kind: [height, crown radius, crown squash, trunk height, trunk radius, clusters, leaf size, leaf material] */
const TREES = {oak: [8.6, 5.4, 0.62, 2.1, 0.42, 84, 0.40, 'oak_leaf'], sycamore: [11.5, 4.4, 0.95, 3.2, 0.32, 78, 0.44, 'leaf'], olive: [4.8, 2.4, 0.78, 1.3, 0.19, 44, 0.25, 'leaf_silver'], citrus: [3.6, 1.7, 0.95, 0.9, 0.10, 30, 0.24, 'leaf']};
export function tree(kind, seed, leaves = 120) {
  const [H, R, sq, th, tr, N, size, mat] = TREES[kind], m = new Mesh(), r = rng(seed * 131 + kind.length * 17), cy = H - R * sq, bend = [(r() - 0.5) * 0.6, (r() - 0.5) * 0.6], top = [bend[0], th, bend[1]], bark = kind === 'sycamore' ? 'plaster' : 'bark';
  limb(m, bark, [0, -0.4, 0], [bend[0] * 0.4, th * 0.5, bend[1] * 0.4], tr * 1.35, tr, 9); limb(m, bark, [bend[0] * 0.4, th * 0.5, bend[1] * 0.4], top, tr, tr * 0.86, 9);
  const mains = Array.from({length: kind === 'citrus' ? 3 : 5}, (_, i, a) => { const t = (i + r() * 0.6) * T / 5, k = 0.42 + 0.16 * r(), p = [top[0] + R * k * Math.cos(t), th + (cy - th) * (0.55 + 0.5 * r()), top[2] + R * k * Math.sin(t)]; limb(m, bark, top, p, tr * 0.6, tr * 0.34, 7); return p; }); mains.push([top[0], cy, top[2]]); limb(m, bark, top, mains.at(-1), tr * 0.6, tr * 0.3, 7);
  for (let i = 0; i < N; i++) {
    const y = 1 - 1.55 * (i + 0.5) / N, g = Math.sqrt(Math.max(0, 1 - y * y)), t = i * 2.39996 + r() * 0.5, k = 0.72 + 0.26 * r(), c = [top[0] + R * k * g * Math.cos(t), cy + R * sq * k * y, top[2] + R * k * g * Math.sin(t)];
    const from = mains.reduce((a, b) => (Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]) < Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) ? b : a)); limb(m, bark, from, c, tr * 0.16, tr * 0.05, 4); leafCloud(m, mat, r, c, R * (0.24 + 0.1 * r()), leaves, size, 0.7);
  }
  return m;
}
export const HARVEST = (m, seed) => { const r = rng(seed); for (let i = 0; i < 26; i++) { const t = T * r(), y = 1.3 + 1.7 * r(), R = 1.55 * Math.sqrt(1 - ((y - 2.0) / 1.7) ** 2); m.lathe('citrus_fruit', R * Math.cos(t), R * Math.sin(t), [[0, y], [0.05, y + 0.03], [0.05, y + 0.07], [0, y + 0.1]], 6); } return m; };
const blade = (m, k, r, x, z, h, w, lean) => { const t = T * r(), dx = Math.cos(t) * lean * h, dz = Math.sin(t) * lean * h, a = T * r(), sx = Math.cos(a) * w / 2, sz = Math.sin(a) * w / 2; m.tri(k, [x - sx, 0, z - sz], [x + sx, 0, z + sz], [x + dx * 0.35 + sx * 0.7, h * 0.6, z + dz * 0.35 + sz * 0.7]); m.tri(k, [x - sx, 0, z - sz], [x + dx * 0.35 + sx * 0.7, h * 0.6, z + dz * 0.35 + sz * 0.7], [x + dx, h, z + dz]); };
export function shrub(kind, seed, q = 1) {
  const m = new Mesh(), r = rng(seed * 77 + kind.length);
  if (kind === 'sage') { for (let i = 0; i < 7; i++) limb(m, 'bark', [0, 0, 0], [0.3 * Math.cos(i), 0.35, 0.3 * Math.sin(i)], 0.014, 0.006, 3); leafCloud(m, 'leaf_silver', r, [0, 0.36, 0], 0.46, 220 * q, 0.13, 0.75); }
  if (kind === 'toyon') { leafCloud(m, 'leaf', r, [0, 0.6, 0], 0.72, 300 * q, 0.15, 0.85); leafCloud(m, 'berry', r, [0, 0.75, 0], 0.68, 26 * q, 0.07, 0.8); }
  if (kind === 'grass') for (let i = 0; i < 90 * q; i++) { const t = T * r(), d = 0.12 * Math.sqrt(r()); blade(m, i % 3 ? 'reed' : 'dry_grass', r, d * Math.cos(t), d * Math.sin(t), 0.5 + 0.4 * r(), 0.013, 0.25 + 0.45 * r()); }
  if (kind === 'lavender') { for (let i = 0; i < 60 * q; i++) { const t = T * r(), d = 0.09 * Math.sqrt(r()); blade(m, 'leaf_silver', r, d * Math.cos(t), d * Math.sin(t), 0.28 + 0.12 * r(), 0.02, 0.8); } for (let i = 0; i < 42 * q; i++) { const t = T * r(), l = 0.1 + 0.22 * r(), h = 0.5 + 0.14 * r(), p = [l * Math.cos(t), h, l * Math.sin(t)]; limb(m, 'leaf_silver', [0, 0.1, 0], p, 0.004, 0.003, 3); limb(m, 'lavender', p, [p[0] * 1.12, h + 0.11, p[2] * 1.12], 0.015, 0.006, 4); } }
  if (kind === 'yarrow') { leafCloud(m, 'leaf', r, [0, 0.16, 0], 0.26, 80 * q, 0.1, 0.6); for (let i = 0; i < 12; i++) { const t = T * r(), l = 0.24 * Math.sqrt(r()), h = 0.38 + 0.16 * r(), x = l * Math.cos(t), z = l * Math.sin(t); limb(m, 'leaf', [x * 0.4, 0, z * 0.4], [x, h, z], 0.004, 0.004, 3); m.lathe('bloom', x, z, [[0, h - 0.01], [0.055, h + 0.008], [0, h + 0.025]], 7); } }
  if (kind === 'reeds') { for (let i = 0; i < 46 * q; i++) { const t = T * r(), d = 0.4 * Math.sqrt(r()); blade(m, 'reed', r, d * Math.cos(t), d * Math.sin(t), 1.2 + 0.8 * r(), 0.028, 0.2 + 0.2 * r()); } for (let i = 0; i < 6; i++) { const t = T * r(), d = 0.3 * r(), x = d * Math.cos(t), z = d * Math.sin(t); limb(m, 'reed', [x, 0, z], [x, 1.7, z], 0.006, 0.005, 3); limb(m, 'bark', [x, 1.55, z], [x, 1.8, z], 0.022, 0.018, 5); } }
  if (kind === 'lily') { for (let i = 0; i < 5; i++) { const t = T * r(), d = 0.42 * r(), R = 0.13 + 0.12 * r(), x = d * Math.cos(t), z = d * Math.sin(t), a = T * r(); for (let j = 0; j < 9; j++) { const u = a + j * 0.62, w = u + 0.62; m.tri('leaf', [x, 0.012, z], [x + R * Math.cos(w), 0.014, z + R * Math.sin(w)], [x + R * Math.cos(u), 0.014, z + R * Math.sin(u)]); } } if (seed % 2) for (let k = 0; k < 2; k++) for (let j = 0; j < 8; j++) { const u = j * T / 8 + k * 0.4, R = 0.09 - 0.03 * k; m.tri('bloom', [0, 0.02, 0], [R * Math.cos(u - 0.3), 0.06 + 0.03 * k, R * Math.sin(u - 0.3)], [R * 1.3 * Math.cos(u), 0.09 + 0.04 * k, R * 1.3 * Math.sin(u)]); } }
  if (kind === 'turf') for (let i = 0; i < 620 * q; i++) blade(m, r() < 0.55 ? 'turf' : 'dry_grass', r, 2.4 * r() - 1.2, 2.4 * r() - 1.2, 0.05 + 0.13 * r() * r() * 1.6, 0.011, 0.7 * r());
  return m;
}
export const VARIANTS = {oak: 3, sycamore: 2, olive: 2, citrus: 1, sage: 2, grass: 2, lavender: 2, toyon: 2, yarrow: 1, reeds: 2, lily: 2, turf: 3};
export const isTree = (k) => k in TREES;
