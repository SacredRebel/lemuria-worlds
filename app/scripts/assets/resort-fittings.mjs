// Furniture, bathing fixtures, lamps and planting for the Lemuria World Resort (L66). Project-original procedural
// geometry; no third-party assets. Every piece is drawn in its own frame (x right, +z towards the person using it, y up)
// and turned by `a`. NAV says how high each piece blocks a walker (0: walk over it).
import {Mesh, PALETTE as BASE, MATERIAL_NAMES as BASE_NAMES} from './residence-family-generator.mjs';
import {rng} from './resort-rng.mjs';
import {CRAFT} from './resort-craft.mjs';
export {Mesh};
// [linear base colour, metallic, roughness, alpha, emissive]
export const PALETTE = {...BASE,
  timber: [[0.27, 0.175, 0.10], 0, 0.7], timber_light: [[0.56, 0.44, 0.31], 0, 0.7], limestone: [[0.64, 0.585, 0.49], 0, 0.82], rammed_earth: [[0.46, 0.29, 0.17], 0, 0.93], plaster: [[0.80, 0.74, 0.64], 0, 0.9], roof_metal: [[0.16, 0.155, 0.145], 0.55, 0.5],
  travertine: [[0.66, 0.58, 0.46], 0, 0.45], oak_floor: [[0.46, 0.34, 0.22], 0, 0.5], cedar: [[0.38, 0.24, 0.145], 0, 0.7], white_linen: [[0.82, 0.79, 0.73], 0, 0.95], sage_cloth: [[0.27, 0.32, 0.22], 0, 0.95],
  clay_cloth: [[0.45, 0.20, 0.11], 0, 0.95], sand_wool: [[0.60, 0.49, 0.35], 0, 1], charcoal: [[0.045, 0.043, 0.04], 0, 0.7], tile_teal: [[0.13, 0.42, 0.41], 0, 0.25], lamp: [[1, 0.78, 0.5], 0, 0.6, 1, [1, 0.62, 0.3]],
  ember: [[1, 0.35, 0.08], 0, 1, 1, [1, 0.32, 0.06]], leaf: [[0.075, 0.15, 0.045], 0, 0.8], leaf_silver: [[0.24, 0.29, 0.19], 0, 0.85], lavender: [[0.22, 0.13, 0.42], 0, 0.9], bloom: [[0.80, 0.70, 0.55], 0, 0.9], reed: [[0.28, 0.30, 0.11], 0, 0.9],
  soil: [[0.12, 0.075, 0.045], 0, 1], gravel: [[0.47, 0.40, 0.30], 0, 1], paper: [[0.55, 0.42, 0.30], 0, 0.9], copper: [[0.62, 0.30, 0.17], 0.85, 0.35]};
export const MATERIAL_NAMES = {...BASE_NAMES, travertine: 'Honed travertine', oak_floor: 'Oiled oak floor', cedar: 'Red cedar', white_linen: 'Undyed linen', sage_cloth: 'Sage wool', clay_cloth: 'Clay-dyed cloth', sand_wool: 'Undyed wool rug', charcoal: 'Dark steel', tile_teal: 'Glazed tile', lamp: 'Paper and brass lamps', ember: 'Hearth fire', leaf: 'Garden planting', leaf_silver: 'Olive and sage', lavender: 'Lavender', bloom: 'Seasonal flowers', reed: 'Reeds', soil: 'Garden soil', gravel: 'Decomposed granite', paper: 'Books and paper', copper: 'Copper'};

export {rng};

/** A turtle that draws in the piece's own frame. */
class Pen {
  constructor(m, f, tier = 0) { this.m = m; this.f = f; this.tier = tier; this.c = Math.cos(f.a ?? 0); this.s = Math.sin(f.a ?? 0); this.r = rng(Math.round((f.x + 100) * 97 + (f.z + 100) * 31) + 7); }
  at(x, y, z) { return [this.f.x + x * this.c - z * this.s, (this.f.y ?? 0) + y, this.f.z + x * this.s + z * this.c]; }
  box(k, x, y, z, w, h, d, a = 0) { const p = this.at(x, y, z); this.m.box(k, p[0], p[1], p[2], w, h, d, (this.f.a ?? 0) + a); }
  /** Soft block: a box with its edges taken off, for cushions, mattresses and stone tubs. */
  soft(k, x, y, z, w, h, d, r = 0.06) {
    r = Math.min(r, w / 2 - 0.004, h / 2 - 0.004, d / 2 - 0.004); const X = w / 2, Z = d / 2, q = (i, j, l, e) => this.at(x + i * (X - (e === 0 ? 0 : r)), y + h / 2 + j * (h / 2 - (e === 1 ? 0 : r)), z + l * (Z - (e === 2 ? 0 : r)));
    const m = this.m, face = (a, b, c, d) => m.quad(k, a, b, c, d), S = [-1, 1];
    for (const s of S) { const o = (a, b, c, d) => (s > 0 ? face(a, b, c, d) : face(d, c, b, a)); o(q(s, -1, 1, 0), q(s, -1, -1, 0), q(s, 1, -1, 0), q(s, 1, 1, 0)); o(q(-1, s, 1, 1), q(1, s, 1, 1), q(1, s, -1, 1), q(-1, s, -1, 1)); o(q(-1, -1, s, 2), q(1, -1, s, 2), q(1, 1, s, 2), q(-1, 1, s, 2)); }
    const e = (a, b, c, d, flip) => (flip ? face(d, c, b, a) : face(a, b, c, d));
    for (const i of S) for (const j of S) { e(q(i, j, -1, 0), q(i, j, -1, 1), q(i, j, 1, 1), q(i, j, 1, 0), i * j < 0); e(q(-1, i, j, 1), q(-1, i, j, 2), q(1, i, j, 2), q(1, i, j, 1), i * j < 0); e(q(i, -1, j, 0), q(i, 1, j, 0), q(i, 1, j, 2), q(i, -1, j, 2), i * j < 0); }
    for (const i of S) for (const j of S) for (const l of S) { const a = q(i, j, l, 0), b = q(i, j, l, 1), c = q(i, j, l, 2); i * j * l > 0 ? m.tri(k, a, b, c) : m.tri(k, c, b, a); }
  }
  /** Turned piece: [[radius, height], ...]. */
  turn(k, x, z, prof, n = 10) { const p = this.at(x, 0, z), y = this.f.y ?? 0; this.m.lathe(k, p[0], p[2], prof.map(([r, h]) => [r, h + y]), n); }
  leg(k, x, z, h, t = 0.045) { this.box(k, x, 0, z, t, h, t); }
  /** Loose leaves: small two-sided blades on a dome or a spray. */
  leaves(k, x, y, z, R, n, size, up = 0.5, tall = 1) {
    for (let i = 0; i < n; i++) {
      const t = this.r() * 6.283, v = this.r(), rr = R * Math.sqrt(this.r()), h = tall * R * v, cx = x + rr * Math.cos(t) * Math.sqrt(1 - v * v * 0.6), cz = z + rr * Math.sin(t) * Math.sqrt(1 - v * v * 0.6);
      const b = this.r() * 6.283, l = size * (0.7 + 0.6 * this.r()), w = l * 0.42, dy = l * up * (0.4 + this.r()), dx = l * Math.cos(b), dz = l * Math.sin(b), nx = -Math.sin(b) * w / 2, nz = Math.cos(b) * w / 2, y0 = y + h;
      this.m.quad(k, this.at(cx - nx * 0.2, y0, cz - nz * 0.2), this.at(cx + dx * 0.55 - nx, y0 + dy * 0.7, cz + dz * 0.55 - nz), this.at(cx + dx, y0 + dy, cz + dz), this.at(cx + dx * 0.55 + nx, y0 + dy * 0.7, cz + dz * 0.55 + nz));
    }
  }
}
const chair = (p, x, z, turn = 0, cloth = 'white_linen') => {
  const c = Math.cos(turn), s = Math.sin(turn), b = (k, lx, y, lz, w, h, d) => p.box(k, x + lx * c - lz * s, y, z + lx * s + lz * c, w, h, d, turn);
  for (const i of [-1, 1]) { b('timber', i * 0.2, 0, 0.19, 0.035, 0.44, 0.035); b('timber', i * 0.2, 0, -0.2, 0.035, 0.8, 0.035); }
  b(cloth, 0, 0.42, 0, 0.44, 0.055, 0.42); b('timber', 0, 0.62, -0.2, 0.42, 0.17, 0.025);
};
const lampShade = (p, x, y, z, r, h) => p.turn('lamp', x, z, [[r * 0.72, y], [r, y + h * 0.5], [r * 0.72, y + h]], 10);
export const lampAt = (f) => { const p = LAMPS[f.kind]; return p ? p(f) : []; };

const D = {
  bed(p, w, d) {
    p.box('timber', 0, 0.1, 0, w, 0.16, d); p.soft('white_linen', 0, 0.26, 0.02, w - 0.05, 0.3, d - 0.08, 0.09); p.box('cedar', 0, 0, -d / 2 + 0.03, w + 0.5, 1.12, 0.06);
    p.soft('white_linen', 0, 0.45, d * 0.14, w + 0.03, 0.15, d * 0.66, 0.06); p.soft('clay_cloth', 0, 0.55, d * 0.34, w + 0.05, 0.07, d * 0.24, 0.03);
    const n = w > 1.3 ? 2 : 1; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w * 0.47; p.soft('white_linen', x, 0.56, -d / 2 + 0.3, w / n * 0.86, 0.2, 0.42, 0.09); p.soft('sage_cloth', x * 0.8, 0.58, -d / 2 + 0.55, w / n * 0.55, 0.28, 0.16, 0.07); }
  },
  sofa(p, w, d, f) {
    const c = f.cloth ?? 'white_linen', n = Math.max(1, Math.round(w / 0.8)); p.box('timber', 0, 0.08, 0, w, 0.1, d); p.soft(c, 0, 0.36, -d / 2 + 0.12, w, 0.42, 0.24, 0.08);
    for (const i of [-1, 1]) p.soft(c, i * (w / 2 - 0.09), 0.18, 0.02, 0.18, 0.42, d - 0.06, 0.06);
    for (let i = 0; i < n; i++) p.soft(c, (i - (n - 1) / 2) * (w - 0.36) / n, 0.18, 0.08, (w - 0.38) / n, 0.25, d - 0.24, 0.07);
    p.soft('clay_cloth', -w / 2 + 0.42, 0.42, -0.06, 0.42, 0.34, 0.14, 0.06); if (w > 1.6) p.soft('sage_cloth', w / 2 - 0.42, 0.42, -0.06, 0.42, 0.34, 0.14, 0.06);
  },
  armchair(p, w, d, f) { const c = f.cloth ?? 'sage_cloth'; for (const i of [-1, 1]) { p.box('timber', i * (w / 2 - 0.03), 0, 0, 0.05, 0.56, d * 0.8); } p.soft(c, 0, 0.22, 0.03, w - 0.14, 0.22, d - 0.1, 0.07); p.soft(c, 0, 0.36, -d / 2 + 0.12, w - 0.14, 0.48, 0.18, 0.07); },
  nightstand(p, w, d) { p.box('timber', 0, 0.05, 0, w, 0.42, d); p.box('brass' in PALETTE ? 'brass' : 'bronze', 0, 0.27, d / 2 + 0.005, w * 0.3, 0.015, 0.02); p.turn('bronze', 0, 0, [[0.06, 0.47], [0.012, 0.49], [0.012, 0.62]], 8); lampShade(p, 0, 0.62, 0, 0.13, 0.2); },
  wardrobe(p, w, d) { p.box('cedar', 0, 0, 0, w, 2.15, d); const n = Math.max(2, Math.round(w / 0.55)); for (let i = 0; i < n; i++) { p.box('timber_light', (i - (n - 1) / 2) * w / n, 0.06, d / 2 + 0.008, w / n - 0.025, 2.03, 0.02); p.box('bronze', (i - (n - 1) / 2) * w / n + (i % 2 ? -1 : 1) * (w / n / 2 - 0.05), 0.95, d / 2 + 0.03, 0.015, 0.28, 0.02); } },
  desk(p, w, d) { p.box('timber', 0, 0.71, 0, w, 0.04, d); for (const i of [-1, 1]) for (const j of [-1, 1]) p.leg('timber', i * (w / 2 - 0.05), j * (d / 2 - 0.05), 0.71); p.box('paper', -w * 0.2, 0.75, 0, 0.24, 0.03, 0.17); p.turn('bronze', w * 0.36, -d * 0.2, [[0.07, 0.75], [0.012, 0.77], [0.012, 0.98]], 8); lampShade(p, w * 0.36, 0.98, -d * 0.2, 0.12, 0.17); },
  /** Reception counter in stone and oak. */
  reception(p, w, d) { p.box('travertine', 0, 0, d / 2 - 0.09, w, 1.02, 0.18); p.box('timber', 0, 1.02, d / 2 - 0.12, w + 0.06, 0.045, 0.34); p.box('timber', 0, 0.72, -d / 2 + 0.3, w - 0.1, 0.04, 0.6); for (const i of [-1, 1]) p.box('travertine', i * (w / 2 - 0.09), 0, 0, 0.18, 1.02, d); for (let i = -1; i <= 1; i += 2) { p.turn('bronze', i * w * 0.32, d / 2 - 0.12, [[0.08, 1.065], [0.014, 1.09], [0.014, 1.3]], 8); lampShade(p, i * w * 0.32, 1.3, d / 2 - 0.12, 0.15, 0.22); } },
  table6(p, w, d, f) {
    const long = w >= d; p.box('timber', 0, 0.7, 0, w, 0.045, d); for (const i of [-1, 1]) p.box('timber', long ? i * (w / 2 - 0.3) : 0, 0, long ? 0 : i * (d / 2 - 0.3), long ? 0.08 : d * 0.1 + w * 0.5, 0.7, long ? d * 0.62 : 0.08);
    p.box('sand_wool', 0, 0.746, 0, long ? w * 0.86 : 0.3, 0.006, long ? 0.3 : d * 0.86); if (f.chairs === false) return;
    const L = long ? w : d, n = Math.max(1, Math.floor(L / 0.62)), off = (long ? d : w) / 2 + 0.22;
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const u = (i - (n - 1) / 2) * L / n; long ? chair(p, u, s * off, s > 0 ? Math.PI : 0) : chair(p, s * off, u, s > 0 ? Math.PI / 2 : -Math.PI / 2); }
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const u = (i - (n - 1) / 2) * L / n, v = s * ((long ? d : w) / 2 - 0.19); p.turn('white_linen', long ? u : v, long ? v : u, [[0.13, 0.768], [0.115, 0.754], [0, 0.752]], 10); }
    p.turn('lamp', 0, 0, [[0.035, 0.75], [0.04, 0.8], [0, 0.86]], 8); p.turn('bronze', long ? 0.18 : 0, long ? 0 : 0.18, [[0.05, 0.75], [0.07, 0.85], [0.04, 0.95]], 8); p.leaves('leaf_silver', long ? 0.18 : 0, 0.93, long ? 0 : 0.18, 0.1, 14, 0.14, 1);
  },
  roundtable(p, w) { const r = w / 2; p.turn('timber', 0, 0, [[0.26, 0], [0.24, 0.03], [0.05, 0.08], [0.05, 0.7]], 10); p.turn('travertine', 0, 0, [[0, 0.7], [r, 0.7], [r, 0.74], [0, 0.74]], 18); for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2 + 0.4; chair(p, (r + 0.2) * Math.sin(t), (r + 0.2) * Math.cos(t), Math.PI - t, 'sage_cloth'); } p.turn('lamp', 0, 0, [[0.035, 0.74], [0.04, 0.79], [0, 0.85]], 8); },
  lowtable(p, w, d) { p.box('timber', 0, 0.3, 0, w, 0.05, d); p.box('timber', 0, 0, 0, w * 0.7, 0.3, d * 0.6); p.box('paper', -w * 0.2, 0.35, 0, 0.26, 0.04, 0.2); p.turn('bronze', w * 0.22, 0, [[0.09, 0.35], [0.11, 0.42], [0.1, 0.46]], 10); p.leaves('leaf', w * 0.22, 0.45, 0, 0.1, 12, 0.12, 0.9); },
  island(p, w, d) { p.box('cedar', 0, 0, 0, w - 0.1, 0.86, d - 0.1); p.box('travertine', 0, 0.86, 0, w, 0.06, d); p.turn('copper', w * 0.3, 0, [[0.14, 0.92], [0.2, 1.02], [0.2, 1.04]], 12); for (let i = 0; i < 5; i++) p.turn(i % 2 ? 'clay_cloth' : 'reed', w * 0.3 + 0.1 * Math.cos(i * 1.3), 0.1 * Math.sin(i * 1.3), [[0, 1.0], [0.05, 1.04], [0, 1.1]], 6); },
  counter(p, w, d) { p.box('cedar', 0, 0.08, 0, w, 0.78, d - 0.04); p.box('travertine', 0, 0.86, 0, w, 0.05, d); const n = Math.max(1, Math.round(w / 0.7)); for (let i = 0; i < n; i++) p.box('timber_light', (i - (n - 1) / 2) * w / n, 0.12, d / 2 - 0.01, w / n - 0.03, 0.7, 0.02); p.box('timber', 0, 1.5, -d / 2 + 0.14, w, 0.035, 0.26); for (let i = 0; i < n * 2; i++) p.turn(i % 3 ? 'white_linen' : 'copper', (i - n + 0.5) * w / (n * 2), -d / 2 + 0.14, [[0.05, 1.535], [0.07, 1.6], [0.06, 1.66]], 8); },
  range(p, w, d) { p.box('charcoal', 0, 0, 0, w, 0.9, d); p.box('ember', 0, 0.35, d / 2 + 0.004, w * 0.5, 0.18, 0.01); p.box('bronze', 0, 0.62, d / 2 + 0.03, w * 0.8, 0.025, 0.03); p.box('copper', 0, 1.75, -d * 0.1, w, 0.35, d * 0.8); p.box('copper', 0, 2.1, -d * 0.2, w * 0.4, 1.1, d * 0.4); for (const i of [-1, 1]) p.turn('copper', i * w * 0.25, 0, [[0.13, 0.9], [0.13, 1.06]], 12); },
  shelving(p, w, d, f) {
    const n = 5; for (const i of [-1, 1]) p.box('timber', i * (w / 2 - 0.02), 0, 0, 0.04, 2.1, d); p.box('timber', 0, 0, -d / 2 + 0.01, w, 2.1, 0.02);
    for (let k = 0; k <= n; k++) { const y = 0.05 + k * 0.4; p.box('timber', 0, y, 0, w - 0.05, 0.03, d); if (k === n) continue; let x = -w / 2 + 0.06; while (x < w / 2 - 0.12) { const g = p.r(), t = 0.03 + 0.03 * p.r(), h = 0.2 + 0.12 * p.r(); if (g < 0.14) { x += 0.16; continue; } if (g < 0.24 && x < w / 2 - 0.3) { p.turn(g < 0.19 ? 'travertine' : 'copper', x + 0.1, 0, [[0.05, y + 0.03], [0.08, y + 0.12], [0.03, y + 0.22]], 8); x += 0.24; continue; } p.box(['paper', 'clay_cloth', 'sage_cloth', 'white_linen', 'charcoal'][Math.floor(p.r() * 5)], x, y + 0.03, 0.02, t, h, d * 0.7); x += t + 0.004; } }
  },
  bench(p, w, d) { p.box('timber', 0, 0.4, 0, w, 0.06, d); const long = w >= d; for (const i of [-1, 1]) p.box('timber', long ? i * (w / 2 - 0.15) : 0, 0, long ? 0 : i * (d / 2 - 0.15), long ? 0.07 : w * 0.8, 0.4, long ? d * 0.8 : 0.07); },
  stonebench(p, w, d) { p.soft('limestone', 0, 0, 0, w, 0.44, d, 0.03); },
  rug(p, w, d) { p.box('sand_wool', 0, 0, 0, w, 0.014, d); p.box('clay_cloth', 0, 0.014, d / 2 - 0.12, w - 0.1, 0.002, 0.05); p.box('clay_cloth', 0, 0.014, -d / 2 + 0.12, w - 0.1, 0.002, 0.05); },
  mat(p, w, d) { p.box('sage_cloth', 0, 0, 0, w, 0.012, d); p.soft('white_linen', 0, 0.012, -d / 2 + 0.12, w * 0.7, 0.09, 0.2, 0.04); },
  cushion(p, w) { p.turn('clay_cloth', 0, 0, [[0, 0], [w * 0.48, 0.01], [w * 0.5, 0.08], [w * 0.46, 0.15], [0, 0.17]], 14); },
  hearth(p, w, d) { p.box('limestone', 0, 0, 0, w, 0.42, d); p.box('charcoal', 0, 0.42, 0, w * 0.6, 0.03, d * 0.7); for (let i = 0; i < 4; i++) p.box('timber', (i - 1.5) * w * 0.1, 0.45, 0, 0.07, 0.07, d * 0.5, 0.5 - i * 0.3); p.turn('ember', 0, 0, [[w * 0.16, 0.5], [w * 0.1, 0.64], [0, 0.86]], 7); if (f_h(p)) { p.box('rammed_earth', 0, 1.7, 0, w, 2.6, d); for (const i of [-1, 1]) p.box('rammed_earth', i * (w / 2 - 0.12), 0.42, 0, 0.24, 1.3, d); p.box('rammed_earth', 0, 0.42, -d / 2 + 0.06, w, 1.3, 0.12); } },
  pendant(p, w) { p.box('charcoal', 0, 0.3, 0, 0.012, 1.6, 0.012); p.turn('lamp', 0, 0, [[w * 0.2, -0.18], [w * 0.5, 0], [w * 0.42, 0.2], [w * 0.1, 0.32]], 14); },
  lantern(p) { p.box('charcoal', 0, 0, 0, 0.2, 0.03, 0.2); p.box('lamp', 0, 0.05, 0, 0.12, 0.26, 0.12); for (const i of [-1, 1]) for (const j of [-1, 1]) p.box('charcoal', i * 0.09, 0.03, j * 0.09, 0.015, 0.34, 0.015); p.box('charcoal', 0, 0.37, 0, 0.22, 0.025, 0.22); },
  sconce(p) { p.box('bronze', 0, 0, 0.02, 0.09, 0.34, 0.03); p.box('lamp', 0, 0.04, 0.07, 0.07, 0.26, 0.05); },
  wc(p, w, d) { p.soft('white_linen', 0, 0.02, 0.06, 0.37, 0.4, 0.52, 0.09); p.box('plaster', 0, 0, -d / 2 + 0.06, 0.5, 1.05, 0.12); },
  lavatory(p, w, d) { p.box('timber', 0, 0.7, 0, w, 0.08, d); p.turn('travertine', 0, 0.02, [[0.1, 0.78], [0.21, 0.86], [0.22, 0.92], [0.19, 0.92], [0.12, 0.83], [0, 0.82]], 14); p.box('bronze', 0, 0.78, -d / 2 + 0.06, 0.03, 0.28, 0.03); p.box('bronze', 0, 1.04, -d / 2 + 0.13, 0.025, 0.02, 0.15); p.turn('bronze', 0, -d / 2 + 0.02, [[0, 0], [0, 0]], 3); p.box('glass', 0, 1.2, -d / 2 + 0.03, Math.max(0.5, w * 0.8), 0.85, 0.02); p.box('bronze', 0, 1.18, -d / 2 + 0.015, Math.max(0.53, w * 0.8 + 0.03), 0.89, 0.015); for (const i of [-1, 1]) p.box('lamp', i * (Math.max(0.5, w * 0.8) / 2 + 0.07), 1.35, -d / 2 + 0.05, 0.05, 0.45, 0.05); },
  shower(p, w, d) { p.box('tile_teal', 0, 0, 0, w, 0.02, d); p.box('tile_teal', 0, 0, -d / 2 + 0.015, w, 2.3, 0.02); p.box('bronze', 0, 1.0, -d / 2 + 0.05, 0.025, 1.2, 0.025); p.box('bronze', 0, 2.2, -d / 2 + 0.22, 0.02, 0.02, 0.36); p.turn('bronze', 0, -d / 2 + 0.38, [[0, 2.16], [0.13, 2.165], [0.13, 2.18], [0, 2.19]], 12); p.box('glass', w / 2 - 0.01, 0.02, 0, 0.012, 2.0, d * 0.7); },
  tub(p, w, d) { const n = 20; const ring = (r, y) => Array.from({length: n}, (_, i) => { const t = i * 2 * Math.PI / n; return p.at(w / 2 * r * Math.cos(t), y, d / 2 * r * Math.sin(t)); }); const R = [ring(0.8, 0), ring(0.98, 0.35), ring(1, 0.58), ring(0.9, 0.58), ring(0.82, 0.46)]; for (let q = 0; q + 1 < R.length; q++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; p.m.quad('white_linen', R[q][i], R[q + 1][i], R[q + 1][j], R[q][j]); } for (let i = 1; i + 1 < n; i++) p.m.tri('water', R[4][0], R[4][i + 1], R[4][i]); p.box('bronze', 0, 0, -d / 2 - 0.12, 0.035, 0.95, 0.035); p.box('bronze', 0, 0.93, -d / 2, 0.025, 0.025, 0.26); },
  'treatment-table'(p, w, d) { const long = w > d; p.box('timber', 0, 0, 0, w * 0.86, 0.5, d * 0.86); p.soft('white_linen', 0, 0.5, 0, w, 0.16, d, 0.05); long ? p.soft('sage_cloth', w * 0.18, 0.64, 0, w * 0.5, 0.05, d + 0.03, 0.02) : p.soft('sage_cloth', 0, 0.64, d * 0.18, w + 0.03, 0.05, d * 0.5, 0.02); long ? p.soft('white_linen', -w / 2 + 0.2, 0.66, 0, 0.26, 0.09, d * 0.7, 0.04) : p.soft('white_linen', 0, 0.66, -d / 2 + 0.2, w * 0.7, 0.09, 0.26, 0.04); },
  'rest-lounger'(p, w, d) { p.box('timber', 0, 0.16, 0, w, 0.05, d); for (const i of [-1, 1]) for (const j of [-1, 1]) p.leg('timber', i * (w / 2 - 0.05), j * (d / 2 - 0.12), 0.16, 0.05); p.soft('white_linen', 0, 0.21, d * 0.13, w - 0.05, 0.11, d * 0.7, 0.04); for (let i = 0; i < 3; i++) p.soft('white_linen', 0, 0.23 + i * 0.1, -d / 2 + 0.42 - i * 0.12, w - 0.06, 0.13, 0.2, 0.05); p.soft('clay_cloth', 0, 0.56, -d / 2 + 0.16, w * 0.6, 0.12, 0.14, 0.05); },
  steam(p, w, d) { const long = w >= d; for (let i = 0; i < 2; i++) p.box(i ? 'cedar' : 'cedar', long ? 0 : -w / 4 + 0, i * 0.42, long ? -d / 4 * i : 0, long ? w : w / (i + 1), 0.42, long ? d / (i + 1) : d); },
  stove(p, w, d) { p.box('charcoal', 0, 0, 0, w, 0.7, d); p.box('ember', 0, 0.18, d / 2 + 0.004, w * 0.5, 0.2, 0.01); for (let i = 0; i < 14; i++) p.soft('fieldstone', (p.r() - 0.5) * w * 0.7, 0.68 + p.r() * 0.08, (p.r() - 0.5) * d * 0.7, 0.14, 0.12, 0.13, 0.04); p.box('charcoal', 0, 0.7, -d * 0.3, 0.12, 2.6, 0.12); },
  column(p, w, d, f) { p.box('limestone', 0, 0, 0, w + 0.14, 0.18, d + 0.14); p.box(f.mat ?? 'timber', 0, 0.18, 0, w, (f.h ?? 3) - 0.18, d); },
  screen(p, w, d, f) { const long = w >= d, L = Math.max(w, d), n = Math.round(L / 0.12), h = f.h ?? 2.2; for (let i = 0; i <= n; i++) { const u = (i / n - 0.5) * (L - 0.04); p.box('cedar', long ? u : 0, 0, long ? 0 : u, long ? 0.035 : 0.08, h, long ? 0.08 : 0.035); } p.box('cedar', 0, h, 0, long ? L : 0.1, 0.05, long ? 0.1 : L); },
  planter(p, w, d, f) { const h = f.h ?? 0.45; p.soft('limestone', 0, 0, 0, w, h, d, 0.03); p.box('soil', 0, h, 0, w - 0.14, 0.02, d - 0.14); const n = Math.max(1, Math.round(Math.max(w, d) / 0.5)), long = w >= d; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * Math.max(w, d) / n; p.leaves(['leaf', 'leaf_silver', 'lavender'][(i + n) % 3], long ? u : 0, h, long ? 0 : u, 0.24, 26, 0.24, 1); } },
  pot(p, w) { p.turn('clay_cloth', 0, 0, [[w * 0.3, 0], [w * 0.5, w * 0.55], [w * 0.42, w * 0.8], [w * 0.36, w * 0.78]], 14); p.turn('soil', 0, 0, [[w * 0.38, w * 0.74], [0, w * 0.75]], 10); p.turn('timber', 0, 0, [[0.03, w * 0.7], [0.022, w * 1.6]], 6); p.leaves('leaf_silver', 0, w * 1.4, 0, 0.42, 90, 0.2, 0.7, 1.3); },
  herbs(p, w, d, f) { p.box('soil', 0, 0, 0, w, 0.06, d); const n = Math.min(60, Math.round(w * d * (f.dense ?? 4))); for (let i = 0; i < n; i++) { const x = (p.r() - 0.5) * (w - 0.3), z = (p.r() - 0.5) * (d - 0.3), g = p.r(); p.leaves(g < 0.35 ? 'leaf' : g < 0.62 ? 'leaf_silver' : g < 0.85 ? 'lavender' : 'bloom', x, 0.05, z, 0.16, 9, 0.26, 1.1); } },
  /** Water set into the floor with a stone kerb; the water stands just below it. */
  pool(p, w, d) { const k = 0.32; for (const i of [-1, 1]) { p.box('travertine', 0, 0, i * (d - k) / 2, w, 0.06, k); p.box('travertine', i * (w - k) / 2, 0, 0, k, 0.06, d - 2 * k); } p.box('tile_teal', 0, 0.002, 0, w - 2 * k, 0.012, d - 2 * k); p.box('water', 0, 0.03, 0, w - 2 * k, 0.006, d - 2 * k); },
};
D.seat = (p) => chair(p, 0, 0); D.plunge = D.pool; D['treatment-bath'] = D.tub;
const f_h = (p) => p.f.chimney !== false;
const LAMPS = {
  nightstand: (f) => [[f.x, (f.y ?? 0) + 0.72, f.z, 0.5]], desk: (f) => [[f.x, (f.y ?? 0) + 1.1, f.z, 0.5]], reception: (f) => [[f.x, (f.y ?? 0) + 1.45, f.z, 1.2]], pendant: (f) => [[f.x, (f.y ?? 0), f.z, 1.6]], lantern: (f) => [[f.x, (f.y ?? 0) + 0.2, f.z, 0.7]],
  sconce: (f) => [[f.x - 0.15 * Math.sin(f.a ?? 0), (f.y ?? 0) + 0.2, f.z + 0.15 * Math.cos(f.a ?? 0), 0.6]], hearth: (f) => [[f.x, (f.y ?? 0) + 0.8, f.z, 2.2]], lavatory: (f) => [[f.x - 0.1 * Math.sin(f.a ?? 0), (f.y ?? 0) + 1.6, f.z + 0.1 * Math.cos(f.a ?? 0), 0.8]], table6: (f) => [[f.x, (f.y ?? 0) + 0.9, f.z, 0.25]], stove: (f) => [[f.x, (f.y ?? 0) + 0.4, f.z, 0.8]], range: (f) => [[f.x, (f.y ?? 0) + 1.7, f.z, 1]],
};
/** How high a piece blocks a walker, in metres; pieces not listed block at 0.5 m. */
export const NAV = {rug: 0, mat: 0, pendant: 0, sconce: 0, shower: 0, cushion: 0.16, wardrobe: 2.1, shelving: 2.1, column: 3, screen: 2.2, reception: 1.05, table6: 0.75, roundtable: 0.75, desk: 0.75, counter: 0.9, island: 0.9, range: 1.9, stove: 1.6, hearth: 1.5, lantern: 0.4, pool: -1, plunge: -1, herbs: 0.5};
export const KINDS = Object.keys(D);
/** `tier`: 0 the plain shapes, 1 to 3 the made ones (resort-craft.mjs) with more and more faces. */
export function fit(m, f, tier = 0) { const draw = (tier && CRAFT[f.kind]) || D[f.kind]; if (!draw) throw Error('No shape for ' + f.kind); draw(new Pen(m, f, tier), f.w, f.d, f); }
