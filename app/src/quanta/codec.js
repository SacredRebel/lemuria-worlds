// Quanta codec (format Q2), original to lemuria-worlds. An image is N soft ellipses ("quanta"), 10 bytes each,
// stored largest first so any prefix of a file is already a coarse picture. The CPU renderer below needs no GPU:
// exp() is a lookup table, each row's span inside an ellipse is solved exactly, and the frame is built in strips.
export const NP = 9, QB = 10, HB = 8, LS_LO = Math.log(0.0008), LS_HI = Math.log(0.6), LA_LO = -6, LA_HI = 3, EPS = 1e-6, QMAX = 12.25;

export function encode(P, N, W, H) {
  const b = new Uint8Array(HB + N * QB), L = Math.max(W, H), q8 = (v, lo, hi) => Math.max(0, Math.min(255, Math.round((v - lo) / (hi - lo) * 255)));
  const ord = [...Array(N).keys()].sort((i, j) => (P[j * NP + 8] + P[j * NP + 2] + P[j * NP + 3]) - (P[i * NP + 8] + P[i * NP + 2] + P[i * NP + 3]));
  b[0] = 81; b[1] = 50; b[2] = W >> 8; b[3] = W & 255; b[4] = H >> 8; b[5] = H & 255; b[6] = N >> 8; b[7] = N & 255;
  ord.forEach((i, n) => {
    const o = i * NP, d = HB + n * QB;
    const x = Math.min(4095, Math.round(P[o] / W * 4095)), y = Math.min(4095, Math.round(P[o + 1] / H * 4095));
    b[d] = x >> 4; b[d + 1] = ((x & 15) << 4) | (y >> 8); b[d + 2] = y & 255;
    b[d + 3] = q8(P[o + 2] - Math.log(L), LS_LO, LS_HI); b[d + 4] = q8(P[o + 3] - Math.log(L), LS_LO, LS_HI);
    let th = P[o + 4] % Math.PI; if (th < 0) th += Math.PI; b[d + 5] = Math.round(th / Math.PI * 256) & 255;
    b[d + 6] = Math.round(P[o + 5] * 255); b[d + 7] = Math.round(P[o + 6] * 255); b[d + 8] = Math.round(P[o + 7] * 255);
    b[d + 9] = q8(P[o + 8], LA_LO, LA_HI);
  });
  return b;
}

export function decode(b) {
  const W = b[2] << 8 | b[3], H = b[4] << 8 | b[5], N = Math.min(b[6] << 8 | b[7], Math.floor((b.length - HB) / QB)), L = Math.max(W, H), P = new Float32Array(N * NP), f = (v, lo, hi) => lo + v / 255 * (hi - lo);
  for (let i = 0; i < N; i++) {
    const o = i * NP, d = HB + i * QB;
    P[o] = (b[d] << 4 | b[d + 1] >> 4) / 4095 * W; P[o + 1] = ((b[d + 1] & 15) << 8 | b[d + 2]) / 4095 * H;
    P[o + 2] = f(b[d + 3], LS_LO, LS_HI) + Math.log(L); P[o + 3] = f(b[d + 4], LS_LO, LS_HI) + Math.log(L);
    P[o + 4] = b[d + 5] / 256 * Math.PI; P[o + 5] = b[d + 6] / 255; P[o + 6] = b[d + 7] / 255; P[o + 7] = b[d + 8] / 255; P[o + 8] = f(b[d + 9], LA_LO, LA_HI);
  }
  return { P, N, W, H };
}

// Rendering below fit resolution: widen each quantum by the pixel footprint (variance added on both axes),
// scaling its weight so its total mass is unchanged. At or above fit resolution nothing changes.
export function aaVar(k) { return k >= 1 ? 0 : 0.25 * (1 / (k * k) - 1); }

export const LUT = new Float32Array(1025); for (let i = 0; i <= 1024; i++) LUT[i] = Math.exp(-.5 * i / 1024 * QMAX);
// view: screen px (sx,sy) -> fit coords (ox + (sx+.5)/k, oy + (sy+.5)/k)
export function render(P, N, OW, OH, view, out, stripH, plain) {
  stripH = stripH || 32;
  const { ox, oy, k } = view, av = aaVar(k), lutK = 1024 / QMAX;
  const gx = new Float32Array(N), gy = new Float32Array(N), qa = new Float32Array(N), qb = new Float32Array(N), qc = new Float32Array(N), amp = new Float32Array(N), x0s = new Int32Array(N), x1s = new Int32Array(N), y0s = new Int32Array(N), y1s = new Int32Array(N);
  for (let i = 0; i < N; i++) {
    const o = i * NP, c = Math.cos(P[o + 4]), s = Math.sin(P[o + 4]), v0x = Math.exp(2 * P[o + 2]), v0y = Math.exp(2 * P[o + 3]), vx = v0x + av, vy = v0y + av;
    const ix = 1 / (vx * k * k), iy = 1 / (vy * k * k);
    gx[i] = (P[o] - ox) * k - .5; gy[i] = (P[o + 1] - oy) * k - .5;
    qa[i] = (c * c * ix + s * s * iy) * lutK; qb[i] = 2 * c * s * (ix - iy) * lutK; qc[i] = (s * s * ix + c * c * iy) * lutK;
    const rx = Math.sqrt(QMAX * (c * c * vx + s * s * vy)) * k, ry = Math.sqrt(QMAX * (s * s * vx + c * c * vy)) * k;
    x0s[i] = Math.max(0, Math.floor(gx[i] - rx)); x1s[i] = Math.min(OW - 1, Math.ceil(gx[i] + rx));
    y0s[i] = Math.max(0, Math.floor(gy[i] - ry)); y1s[i] = Math.min(OH - 1, Math.ceil(gy[i] + ry));
    amp[i] = Math.exp(P[o + 8]) * Math.sqrt(v0x * v0y / (vx * vy));
  }
  const num = new Float32Array(OW * stripH * 3), den = new Float32Array(OW * stripH);
  let evals = 0;
  for (let sy0 = 0; sy0 < OH; sy0 += stripH) {
    const sy1 = Math.min(OH, sy0 + stripH) - 1; num.fill(0); den.fill(0);
    for (let i = 0; i < N; i++) {
      if (y1s[i] < sy0 || y0s[i] > sy1 || x0s[i] > x1s[i]) continue;
      const ya = Math.max(sy0, y0s[i]), yb = Math.min(sy1, y1s[i]), A = qa[i], B = qb[i], C = qc[i], a = amp[i], o = i * NP, cr = P[o + 5], cg = P[o + 6], cb = P[o + 7];
      for (let y = ya; y <= yb; y++) {
        const dy = y - gy[i], row = (y - sy0) * OW, by = B * dy, cy = C * dy * dy, disc = by * by - 4 * A * (cy - 1024);
        if (disc <= 0) continue;
        const sq = Math.sqrt(disc), cx = gx[i] - by / (2 * A), xs = Math.max(x0s[i], Math.ceil(cx - sq / (2 * A))), xe = Math.min(x1s[i], Math.floor(cx + sq / (2 * A)));
        for (let x = xs; x <= xe; x++) {
          const dx = x - gx[i], q = (A * dx + by) * dx + cy;
          if (q >= 1024) continue;
          const g = a * LUT[q | 0], p = row + x;
          den[p] += g; num[p * 3] += g * cr; num[p * 3 + 1] += g * cg; num[p * 3 + 2] += g * cb;
        }
        if (xe >= xs) evals += xe - xs + 1;
      }
    }
    // interleaved-gradient-noise dither (half a level) so smooth gradients never show 8-bit bands
    if (out) for (let y = sy0; y <= sy1; y++) for (let x = 0; x < OW; x++) {
      const p = (y - sy0) * OW + x, inv = 255 / (den[p] + EPS), d = (y * OW + x) * 4, t = .06711056 * x + .00583715 * y, n = plain ? 0 : (52.9829189 * (t - Math.floor(t))) % 1 - .5;
      out[d] = num[p * 3] * inv + n; out[d + 1] = num[p * 3 + 1] * inv + n; out[d + 2] = num[p * 3 + 2] * inv + n; out[d + 3] = 255;
    }
  }
  return { evals, stripBytes: (num.length + den.length) * 4 };
}
