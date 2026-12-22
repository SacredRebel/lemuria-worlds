// Quadric edge-collapse simplification (Garland and Heckbert 1997) for the project's own dense source meshes.
// Every collapse lands on an existing vertex and is refused when it would move the surface more than `tol` metres,
// turn a face over or pinch the surface, so flat walls lose their inner triangles and curves keep their shape.

/** Joins vertices closer than `eps`. P: flat xyz; F: flat vertex indices. */
export function weld(P, F, eps = 5e-4) {
  const at = new Map(), out = [], map = new Int32Array(P.length / 3).fill(-1), T = [];
  const id = (v) => {
    if (map[v] >= 0) return map[v];
    const k = Math.round(P[v * 3] / eps) + ',' + Math.round(P[v * 3 + 1] / eps) + ',' + Math.round(P[v * 3 + 2] / eps);
    let i = at.get(k); if (i === undefined) { i = out.length / 3; at.set(k, i); out.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); }
    return map[v] = i;
  };
  for (let t = 0; t < F.length; t += 3) { const a = id(F[t]), b = id(F[t + 1]), c = id(F[t + 2]); if (a !== b && b !== c && a !== c) T.push(a, b, c); }
  return {P: Float64Array.from(out), F: Int32Array.from(T)};
}

export function simplify(P0, F0, tol) {
  const {P, F} = weld(P0, F0), nv = P.length / 3, nt = F.length / 3, faces = Array.from({length: nv}, () => []), Q = new Float64Array(nv * 10), dead = new Uint8Array(nt), gone = new Uint8Array(nv), stamp = new Int32Array(nv);
  const normal = (a, b, c) => { const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z); return [x, y, z, l]; };
  const plane = (v, x, y, z, d) => { const o = v * 10; Q[o] += x * x; Q[o + 1] += x * y; Q[o + 2] += x * z; Q[o + 3] += x * d; Q[o + 4] += y * y; Q[o + 5] += y * z; Q[o + 6] += y * d; Q[o + 7] += z * z; Q[o + 8] += z * d; Q[o + 9] += d * d; };
  const edges = new Map(), ek = (a, b) => a < b ? a * nv + b : b * nv + a;
  for (let t = 0; t < nt; t++) {
    const v = [F[t * 3], F[t * 3 + 1], F[t * 3 + 2]], [x, y, z, l] = normal(...v);
    for (const q of v) faces[q].push(t);
    if (l > 1e-12) { const d = -(x * P[v[0] * 3] + y * P[v[0] * 3 + 1] + z * P[v[0] * 3 + 2]) / l; for (const q of v) plane(q, x / l, y / l, z / l, d); }
    for (let k = 0; k < 3; k++) { const e = ek(v[k], v[(k + 1) % 3]), q = edges.get(e); if (q) q[1]++; else edges.set(e, [t, 1]); }
  }
  // An open edge is held in place by a plane standing on it.
  for (const [e, [t, n]] of edges) if (n === 1) {
    const a = Math.floor(e / nv), b = e % nv, [x, y, z, l] = normal(F[t * 3], F[t * 3 + 1], F[t * 3 + 2]); if (!(l > 1e-12)) continue;
    const ex = P[b * 3] - P[a * 3], ey = P[b * 3 + 1] - P[a * 3 + 1], ez = P[b * 3 + 2] - P[a * 3 + 2], px = ey * z - ez * y, py = ez * x - ex * z, pz = ex * y - ey * x, m = Math.hypot(px, py, pz); if (!(m > 1e-12)) continue;
    const d = -(px * P[a * 3] + py * P[a * 3 + 1] + pz * P[a * 3 + 2]) / m; for (const q of [a, b]) plane(q, px / m, py / m, pz / m, d);
  }
  const cost = (u, v) => { // both surfaces' squared distances at v's place
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; let s = 0;
    for (const o of [u * 10, v * 10]) s += Q[o] * x * x + 2 * Q[o + 1] * x * y + 2 * Q[o + 2] * x * z + 2 * Q[o + 3] * x + Q[o + 4] * y * y + 2 * Q[o + 5] * y * z + 2 * Q[o + 6] * y + Q[o + 7] * z * z + 2 * Q[o + 8] * z + Q[o + 9];
    return Math.max(0, s);
  };
  const max = tol * tol, heap = [];
  const up = (q) => { let i = heap.push(q) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= q[0]) break; heap[i] = heap[p]; i = p; } heap[i] = q; };
  const pop = () => { const top = heap[0], q = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= q[0]) break; heap[i] = heap[c]; i = c; } heap[i] = q; } return top; };
  const offer = (a, b) => { for (const [u, v] of [[a, b], [b, a]]) { const c = cost(u, v); if (c <= max) up([c + 1e-9 * ((P[u * 3] - P[v * 3]) ** 2 + (P[u * 3 + 1] - P[v * 3 + 1]) ** 2 + (P[u * 3 + 2] - P[v * 3 + 2]) ** 2), u, v, stamp[u], stamp[v]]); } };
  for (const e of edges.keys()) offer(Math.floor(e / nv), e % nv);
  const live = (v) => faces[v] = faces[v].filter((t) => !dead[t]);
  const ring = (v) => { const s = new Set(); for (const t of faces[v]) for (let k = 0; k < 3; k++) { const q = F[t * 3 + k]; if (q !== v) s.add(q); } return s; };
  while (heap.length) {
    const [, u, v, su, sv] = pop();
    if (gone[u] || gone[v] || stamp[u] !== su || stamp[v] !== sv) continue;
    live(u); live(v);
    const shared = faces[u].filter((t) => F[t * 3] === v || F[t * 3 + 1] === v || F[t * 3 + 2] === v); if (!shared.length) continue;
    const ru = ring(u), rv = ring(v); let common = 0; for (const q of ru) if (rv.has(q)) common++; if (common > shared.length) continue;
    let ok = true;
    for (const t of faces[u]) {
      if (shared.includes(t)) continue;
      const a = [F[t * 3], F[t * 3 + 1], F[t * 3 + 2]], b = a.map((q) => q === u ? v : q), n = normal(...a), m = normal(...b);
      if (!(m[3] > 1e-9)) { ok = false; break; }
      if (n[3] > 1e-12 && n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0.5 * n[3] * m[3]) { ok = false; break; }
    }
    if (!ok) continue;
    for (const t of shared) dead[t] = 1;
    for (const t of faces[u]) if (!dead[t]) { for (let k = 0; k < 3; k++) if (F[t * 3 + k] === u) F[t * 3 + k] = v; faces[v].push(t); }
    for (let k = 0; k < 10; k++) Q[v * 10 + k] += Q[u * 10 + k];
    gone[u] = 1; faces[u] = []; stamp[v]++; live(v);
    for (const q of ring(v)) offer(v, q);
  }
  const out = []; for (let t = 0; t < nt; t++) if (!dead[t]) out.push(F[t * 3], F[t * 3 + 1], F[t * 3 + 2]);
  return {P, F: Int32Array.from(out)};
}
