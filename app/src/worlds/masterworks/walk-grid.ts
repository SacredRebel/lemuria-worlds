// Walking inside a masterwork, on the walk mesh its GLB carries (node "collider"). Pure geometry: no three.js, no React,
// so tests/masterworks.test.ts walks every building without a browser.
export type P3 = [number, number, number];
export const EYE = 1.62, RADIUS = .26, STEP_UP = .46, STEP_DOWN = .6;
const SLICES = [.55, 1, 1.4, 1.75];

/** Triangles filed under 1 m squares of ground. */
export class WalkGrid {
  private cells = new Map<number, number[]>();
  constructor(readonly tri: Float32Array, readonly reach: number, /** Sunken courts, [x0, z0, x1, z1]: only the walk mesh carries a body there. */ private pits: readonly (readonly number[])[] = []) {
    for (let t = 0; t < tri.length; t += 9) {
      const x0 = Math.floor(Math.min(tri[t], tri[t + 3], tri[t + 6]) - RADIUS), x1 = Math.floor(Math.max(tri[t], tri[t + 3], tri[t + 6]) + RADIUS);
      const z0 = Math.floor(Math.min(tri[t + 2], tri[t + 5], tri[t + 8]) - RADIUS), z1 = Math.floor(Math.max(tri[t + 2], tri[t + 5], tri[t + 8]) + RADIUS);
      for (let i = x0; i <= x1; i++) for (let k = z0; k <= z1; k++) { const c = i * 4096 + k, list = this.cells.get(c); if (list) list.push(t); else this.cells.set(c, [t]); }
    }
  }
  private near(x: number, z: number) { return this.cells.get(Math.floor(x) * 4096 + Math.floor(z)) ?? []; }
  /** Highest walkable surface at (x, z) that is not above `top`; open ground is 0, except over a sunken court. */
  floor(x: number, z: number, top: number): number {
    let best = top >= 0 && !this.pits.some((q) => x > q[0] && z > q[1] && x < q[2] && z < q[3]) ? 0 : -Infinity; const T = this.tri;
    for (const t of this.near(x, z)) {
      const ax = T[t], az = T[t + 2], bx = T[t + 3] - ax, bz = T[t + 5] - az, cx = T[t + 6] - ax, cz = T[t + 8] - az, d = bx * cz - bz * cx;
      if (Math.abs(d) < 1e-9) continue;
      const u = ((x - ax) * cz - (z - az) * cx) / d, v = (bx * (z - az) - bz * (x - ax)) / d;
      if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
      const by = T[t + 4] - T[t + 1], cy = T[t + 7] - T[t + 1], y = T[t + 1] + u * by + v * cy;
      // slope limit: 45 degrees, from the two ground axes of the plane
      const gx = (by * cz - cy * bz) / d, gz = (cy * bx - by * cx) / d;
      if (gx * gx + gz * gz > 1 || y > top) continue;
      if (y > best) best = y;
    }
    return best;
  }
  /** Is a standing body at (x, z), feet at y, touching a wall? */
  blocked(x: number, z: number, y: number, r = RADIUS): boolean {
    const T = this.tri;
    for (const t of this.near(x, z)) for (const s of SLICES) {
      const h = y + s, p: number[] = [];
      for (let e = 0; e < 3; e++) { const a = t + e * 3, b = t + ((e + 1) % 3) * 3, ya = T[a + 1] - h, yb = T[b + 1] - h; if (ya > 0 !== yb > 0) { const k = ya / (ya - yb); p.push(T[a] + (T[b] - T[a]) * k, T[a + 2] + (T[b + 2] - T[a + 2]) * k); } }
      if (p.length < 4) continue;
      const dx = p[2] - p[0], dz = p[3] - p[1], L = dx * dx + dz * dz, k = L ? Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / L)) : 0;
      if (Math.hypot(x - p[0] - dx * k, z - p[1] - dz * k) < r) return true;
    }
    return false;
  }
  /** One try at a new spot: the feet height there, or null when a wall, a drop or the edge of the place stops it. */
  stand(x: number, z: number, y: number): number | null {
    if (Math.hypot(x, z) > this.reach) return null;
    const f = this.floor(x, z, y + STEP_UP);
    return f < y - STEP_DOWN || !Number.isFinite(f) || this.blocked(x, z, f) ? null : f;
  }
  /** Walks (dx, dz) from p, sliding along walls. */
  walk(p: P3, dx: number, dz: number): P3 {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .15)); let [x, y, z] = p;
    for (let i = 0; i < n; i++) {
      const tries: [number, number][] = [[dx / n, dz / n], [dx / n, 0], [0, dz / n]];
      const hit = tries.map(([a, b]) => (a || b ? { a, b, f: this.stand(x + a, z + b, y) } : null)).find((q) => q && q.f !== null);
      if (!hit) break; x += hit.a; z += hit.b; y = hit.f as number;
    }
    return [x, y, z];
  }
  /** A walk from `from` that ends within `near` of `to` (or where `near` says so), as points 0.3 m apart, or null. Breadth first, so it is the shortest on the lattice. */
  route(from: P3, to: readonly [number, number, number], near: number | ((p: P3) => boolean) = .4, step = .3): P3[] | null {
    type Node = {i: number; k: number; p: P3; via: number}; const seen = new Set(['0,0']), q: Node[] = [{i: 0, k: 0, p: from, via: -1}];
    for (let h = 0; h < q.length; h++) {
      const {i, k, p} = q[h];
      if ((typeof near === 'number' ? Math.hypot(p[0] - to[0], p[2] - to[2]) <= near : near(p)) && Math.abs(p[1] - to[1]) < 2.6) { const path: P3[] = []; for (let n = h; n >= 0; n = q[n].via) path.push(q[n].p); return path.reverse(); }
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const id = (i + a) + ',' + (k + b); if (seen.has(id)) continue; const x = from[0] + (i + a) * step, z = from[2] + (k + b) * step;
        const mid = this.stand(from[0] + (i + a / 2) * step, from[2] + (k + b / 2) * step, p[1]); if (mid === null) continue;
        const f = this.stand(x, z, mid); if (f === null) continue; seen.add(id); q.push({i: i + a, k: k + b, p: [x, f, z], via: h});
      }
    }
    return null;
  }
  /** Everywhere a walker can get to from `from`, on a 0.3 m lattice: "i,k" -> feet height. For tests and for safe arrivals. */
  reachable(from: P3, step = .3): Map<string, number> {
    const seen = new Map<string, number>([['0,0', from[1]]]), q: [number, number, number][] = [[0, 0, from[1]]];
    for (let h = 0; h < q.length; h++) { const [i, k, y] = q[h]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const id = (i + a) + ',' + (k + b); if (seen.has(id)) continue;
      const mx = this.stand(from[0] + (i + a / 2) * step, from[2] + (k + b / 2) * step, y); if (mx === null) continue;
      const f = this.stand(from[0] + (i + a) * step, from[2] + (k + b) * step, mx); if (f === null) continue; seen.set(id, f); q.push([i + a, k + b, f]); } }
    return seen;
  }
}
