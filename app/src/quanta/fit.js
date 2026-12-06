// Quanta fitting, original to lemuria-worlds. Runs at asset-build time (Node), not in the browser bundle.
import { NP, QMAX, EPS, LA_LO, LA_HI } from './codec.js';
export function makeBand(T, W, H, y0, y1, npxTot) {
  const rows = y1 - y0 + 1, npx = W * rows, Num = new Float32Array(npx * 3), Den = new Float32Array(npx), E = new Float32Array(npx * 3), S = new Float32Array(npx);
  let GC = new Float32Array(1 << 16); // weights cached from the forward pass, read back in the same order
  return function grad(P, N, wantErr) {
    Num.fill(0); Den.fill(0); let gi = 0;
    const G = new Float32Array(N * NP), ext = new Float32Array(N * 4), Err = wantErr ? new Float32Array(npx) : null;
    for (let i = 0; i < N; i++) {
      const o = i * NP, mx = P[o], my = P[o + 1], vx = Math.exp(2 * P[o + 2]), vy = Math.exp(2 * P[o + 3]), c = Math.cos(P[o + 4]), sn = Math.sin(P[o + 4]);
      const ex = Math.sqrt(QMAX * (c * c * vx + sn * sn * vy)), ey = Math.sqrt(QMAX * (sn * sn * vx + c * c * vy));
      ext[i * 4] = Math.max(0, Math.floor(mx - ex)); ext[i * 4 + 1] = Math.min(W - 1, Math.ceil(mx + ex));
      ext[i * 4 + 2] = Math.max(y0, Math.floor(my - ey)); ext[i * 4 + 3] = Math.min(y1, Math.ceil(my + ey));
    }
    for (let i = 0; i < N; i++) {
      const ya = ext[i * 4 + 2], yb = ext[i * 4 + 3]; if (ya > yb) continue;
      const o = i * NP, mx = P[o], my = P[o + 1], isx = Math.exp(-P[o + 2]), isy = Math.exp(-P[o + 3]), c = Math.cos(P[o + 4]), sn = Math.sin(P[o + 4]), a = Math.exp(P[o + 8]), cr = P[o + 5], cg = P[o + 6], cb = P[o + 7], xa = ext[i * 4], xb = ext[i * 4 + 1];
      for (let y = ya; y <= yb; y++) {
        const dy = y + .5 - my, row = (y - y0) * W;
        for (let x = xa; x <= xb; x++) {
          const dx = x + .5 - mx, u = (c * dx + sn * dy) * isx, v = (-sn * dx + c * dy) * isy, q = u * u + v * v;
          if (gi === GC.length) { const ng = new Float32Array(GC.length * 2); ng.set(GC); GC = ng; }
          if (q > QMAX) { GC[gi++] = 0; continue; }
          const g = a * Math.exp(-.5 * q), p = row + x; GC[gi++] = g;
          Den[p] += g; Num[p * 3] += g * cr; Num[p * 3 + 1] += g * cg; Num[p * 3 + 2] += g * cb;
        }
      }
    }
    gi = 0; let sse = 0; const kk = 2 / (npxTot * 3);
    for (let p = 0; p < npx; p++) {
      const inv = 1 / (Den[p] + EPS); let sp = 0, e2 = 0;
      for (let ch = 0; ch < 3; ch++) { const C = Num[p * 3 + ch] * inv, d = C - T[p * 3 + ch]; e2 += d * d; const e = kk * d * inv; E[p * 3 + ch] = e; sp += e * C; }
      S[p] = sp; sse += e2; if (Err) Err[p] = e2;
    }
    for (let i = 0; i < N; i++) {
      const ya = ext[i * 4 + 2], yb = ext[i * 4 + 3]; if (ya > yb) continue;
      const o = i * NP, mx = P[o], my = P[o + 1], isx = Math.exp(-P[o + 2]), isy = Math.exp(-P[o + 3]), c = Math.cos(P[o + 4]), sn = Math.sin(P[o + 4]), a = Math.exp(P[o + 8]), cr = P[o + 5], cg = P[o + 6], cb = P[o + 7], xa = ext[i * 4], xb = ext[i * 4 + 1];
      const isx2 = isx * isx, isy2 = isy * isy;
      let gmx = 0, gmy = 0, gsx = 0, gsy = 0, gth = 0, gr = 0, gg = 0, gb = 0, ga = 0;
      for (let y = ya; y <= yb; y++) {
        const dy = y + .5 - my, row = (y - y0) * W;
        for (let x = xa; x <= xb; x++) {
          const g = GC[gi++]; if (g === 0) continue;
          const dx = x + .5 - mx, u = c * dx + sn * dy, v = -sn * dx + c * dy, us = u * u * isx2, vs = v * v * isy2;
          const p = row + x, e0 = E[p * 3], e1 = E[p * 3 + 1], e2 = E[p * 3 + 2];
          gr += e0 * g; gg += e1 * g; gb += e2 * g;
          const dg = e0 * cr + e1 * cg + e2 * cb - S[p];
          ga += dg * g;
          const dq = -.5 * g * dg, du = 2 * u * isx2, dv = 2 * v * isy2;
          gmx += dq * (-du * c + dv * sn); gmy += dq * (-du * sn - dv * c);
          gsx += dq * (-2 * us); gsy += dq * (-2 * vs); gth += dq * 2 * u * v * (isx2 - isy2);
        }
      }
      G[o] = gmx; G[o + 1] = gmy; G[o + 2] = gsx; G[o + 3] = gsy; G[o + 4] = gth; G[o + 5] = gr; G[o + 6] = gg; G[o + 7] = gb; G[o + 8] = ga;
    }
    return { sse, G, Err };
  };
}

// exec: { setLevel({T,W,H}) -> Promise, grad(P, n, wantErr) -> Promise<{sse, G, Err(full image) }> }
// levels: [{T,W,H}] smallest first; each step doubles the size.
export async function fitQuanta(levels, N, iters, exec, onTick, ctl) {
  ctl = ctl || {};
  let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  const full = levels[levels.length - 1], pixFull = full.W * full.H;
  const P = new Float32Array(N * NP), M = new Float32Array(N * NP), V = new Float32Array(N * NP);
  const LR = [0.18, 0.18, 0.025, 0.025, 0.03, 0.012, 0.012, 0.012, 0.03];
  const share = levels.length === 1 ? [1] : levels.length === 2 ? [.4, .6] : [.3, .3, .4];
  let n = 0, done = 0, mse = 1, t = 0, last = 0;
  const sampler = (w) => { const c = new Float32Array(w.length); let a = 0; for (let i = 0; i < w.length; i++) { a += w[i]; c[i] = a; } return () => { const u = rnd() * a; let lo = 0, hi = c.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (c[m] < u) lo = m + 1; else hi = m; } return lo; }; };
  const place = (i, px, lvl, scale) => {
    const o = i * NP, x = px % lvl.W, y = (px / lvl.W) | 0;
    P[o] = x + rnd(); P[o + 1] = y + rnd(); P[o + 2] = scale + (rnd() - .5) * .3; P[o + 3] = scale + (rnd() - .5) * .3; P[o + 4] = rnd() * Math.PI;
    P[o + 5] = lvl.T[px * 3]; P[o + 6] = lvl.T[px * 3 + 1]; P[o + 7] = lvl.T[px * 3 + 2]; P[o + 8] = 0;
    for (let k = 0; k < NP; k++) { M[o + k] = 0; V[o + k] = 0; }
  };
  const total = iters;
  for (let li = 0; li < levels.length; li++) {
    const lvl = levels[li], W = lvl.W, H = lvl.H, last_ = li === levels.length - 1;
    const nl = last_ ? N : Math.min(N, Math.max(Math.min(N, 64), Math.round(N * W * H / pixFull)));
    await exec.setLevel(lvl);
    if (ctl.stop) return null;
    if (li === 0) {
      const imp = new Float32Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, j = y * W + Math.min(x + 1, W - 1), k = Math.min(y + 1, H - 1) * W + x; let g = 0;
        for (let c = 0; c < 3; c++) g += Math.abs(lvl.T[j * 3 + c] - lvl.T[i * 3 + c]) + Math.abs(lvl.T[k * 3 + c] - lvl.T[i * 3 + c]);
        imp[i] = g + 0.08;
      }
      const pick = sampler(imp), s0 = Math.log(Math.sqrt(W * H / nl) * 0.9);
      for (let i = 0; i < nl; i++) place(i, pick(), lvl, s0);
      n = nl;
    } else {
      const f = W / levels[li - 1].W, lf = Math.log(f);
      for (let i = 0; i < n; i++) { const o = i * NP; P[o] *= f; P[o + 1] *= f; P[o + 2] += lf; P[o + 3] += lf; }
      M.fill(0); V.fill(0); t = 0;
      if (nl > n) { const r = await exec.grad(P, n, true); if (ctl.stop) return null; const pick = sampler(r.Err); for (let i = n; i < nl; i++) place(i, pick(), lvl, Math.log(1.0)); n = nl; }
    }
    const lsMin = Math.log(0.35), lsMax = Math.log(Math.max(W, H) * 0.5), its = Math.max(1, Math.round(iters * share[li]));
    for (let it = 0; it < its; it++) {
      while (ctl.paused) await new Promise(r => setTimeout(r, 100));
      if (ctl.stop) return null;
      const dens = (it + 1) % 100 === 0 && it < its * 0.7;
      const r = await exec.grad(P, n, dens);
      if (ctl.stop) return null;
      mse = r.sse / (W * H * 3); t++; done++;
      const tt = it / its, decay = (last_ ? 0.05 : 0.2) + (1 - (last_ ? 0.05 : 0.2)) * 0.5 * (1 + Math.cos(Math.PI * tt));
      const c1 = 1 - Math.pow(0.9, t), c2 = 1 - Math.pow(0.999, t), G = r.G;
      for (let i = 0; i < n; i++) {
        const o = i * NP;
        for (let k = 0; k < NP; k++) {
          const j = o + k, g = G[j];
          M[j] = 0.9 * M[j] + 0.1 * g; V[j] = 0.999 * V[j] + 0.001 * g * g;
          P[j] -= LR[k] * decay * (M[j] / c1) / (Math.sqrt(V[j] / c2) + 1e-12);
        }
        P[o] = Math.min(W, Math.max(0, P[o])); P[o + 1] = Math.min(H, Math.max(0, P[o + 1]));
        P[o + 2] = Math.min(lsMax, Math.max(lsMin, P[o + 2])); P[o + 3] = Math.min(lsMax, Math.max(lsMin, P[o + 3]));
        for (let k = 5; k < 8; k++) P[o + k] = Math.min(1, Math.max(0, P[o + k]));
        P[o + 8] = Math.min(LA_HI - .01, Math.max(LA_LO + .01, P[o + 8]));
      }
      // C(p) is unchanged if every weight is scaled by one factor, so pin the mean log-weight at 0:
      // otherwise weights drift toward the floor, waste encoding range and underflow GPU half floats.
      let mla = 0; for (let i = 0; i < n; i++) mla += P[i * NP + 8]; mla /= n;
      for (let i = 0; i < n; i++) { const o = i * NP + 8; P[o] = Math.min(LA_HI - .01, Math.max(LA_LO + .01, P[o] - mla)); }
      if (dens) {
        const mass = []; for (let i = 0; i < n; i++) { const o = i * NP; mass.push([P[o + 8] + P[o + 2] + P[o + 3], i]); }
        mass.sort((a, b) => a[0] - b[0]); const pick = sampler(r.Err);
        for (let j = 0; j < Math.max(1, (n * 0.04) | 0); j++) place(mass[j][1], pick(), lvl, Math.log(1.0));
      }
      const now = Date.now();
      if (onTick && (now - last > 150 || (last_ && it === its - 1))) {
        last = now;
        const f = full.W / W, lf = Math.log(f), Q = P.slice(0, n * NP);
        for (let i = 0; i < n; i++) { const o = i * NP; Q[o] *= f; Q[o + 1] *= f; Q[o + 2] += lf; Q[o + 3] += lf; }
        onTick({ P: Q, n, it: done, total, mse, level: li, levels: levels.length, W, H });
      }
    }
  }
  return { P: P.slice(0, n * NP), n, mse };
}

// Splits an image into row bands and runs them in-process (tests, or no Worker support).
export function inlineExec() {
  let bands = [], lvl = null;
  return {
    setLevel(l) { lvl = l; const nb = Math.max(1, Math.min(4, Math.floor(l.H / 16))); bands = []; for (let b = 0; b < nb; b++) { const y0 = Math.floor(b * l.H / nb), y1 = Math.floor((b + 1) * l.H / nb) - 1; bands.push([y0, makeBand(l.T.subarray(y0 * l.W * 3, (y1 + 1) * l.W * 3), l.W, l.H, y0, y1, l.W * l.H)]); } return Promise.resolve(); },
    grad(P, n, wantErr) {
      let sse = 0; const G = new Float32Array(n * NP), Err = wantErr ? new Float32Array(lvl.W * lvl.H) : null;
      for (const [y0, g] of bands) { const r = g(P, n, wantErr); sse += r.sse; for (let i = 0; i < G.length; i++) G[i] += r.G[i]; if (Err) Err.set(r.Err, y0 * lvl.W); }
      return Promise.resolve({ sse, G, Err });
    }
  };
}
