// Walking a house whose floors are not flat rectangles: a round stair, a planted roof, a forecourt with steps. The house
// brings a small walk mesh (node "collider"), and the feet follow it with the same grid the Masterworks use. Pace, input,
// guide, camera and menus stay those of every other house (residence-walk.ts). Pure functions: no React, no three.js.
import {stepLocomotion, type MoveInput} from '../sanctuary/sanctuary-locomotion';
import type {Point, SanctuaryManifest} from '../sanctuary/sanctuary';
import {WalkGrid, type P3} from '../masterworks/walk-grid';
import type {Guide, Leg, Place, ResidenceInteraction, WalkState} from './residence-walk';

export type MeshWalk = {grid: WalkGrid; free: SanctuaryManifest; ix: ResidenceInteraction; /** What a body finds on each cell of the route lattice, remembered between routes. */ cells: Map<string, [y: number, tight: boolean] | null>};
/** Cells of a planned route. */
const CELL = .25;
const LIGHT = {hemisphere: {sky: '#eaf6f1', ground: '#6d5a3f', intensity: 1.1}, sun: {position: [18, 26, 14] as P3, intensity: 2.4}};

export function meshWalk(ix: ResidenceInteraction, triangles: Float32Array): MeshWalk {
  const s = ix.site, all = [s.x0 - 500, s.z0 - 500, s.x1 + 500, s.z1 + 500];
  // Only the mesh carries a body: there is no open ground at 0 around this house, so nobody can walk off its edge.
  return {ix, cells: new Map(), grid: new WalkGrid(triangles, 1e4, [all]), free: {schema: 'lemuria.residence-floor.v1', id: 'mesh', provenance: 'residence walk mesh', spawn: {x: 0, z: 0}, bounds: {minX: s.x0, maxX: s.x1, minZ: s.z0, maxZ: s.z1}, colliders: [], portals: [], gathering: [], lighting: LIGHT}};
}
const levelOf = (ix: ResidenceInteraction, y: number) => ix.levels.reduce((b, l, i) => (y > l.y - .5 && l.y > ix.levels[b].y ? i : b), 0);
/** The floor under a place: the highest one within reach of its level. */
export const footing = (m: MeshWalk, level: number, p: Point) => m.grid.floor(p.x, p.z, m.ix.levels[level].y + (level ? .5 : 1));

export function stepMesh(m: MeshWalk, s: WalkState, input: MoveInput, dt: number): WalkState {
  let left = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 2.5) : 0, y = s.y ?? footing(m, s.level, s.loco.position), loco = s.loco;
  while (left > 1e-9) {
    const t = Math.min(left, 1 / 30), from = loco.position, want = stepLocomotion(m.free, loco, input, t), dx = want.position.x - from.x, dz = want.position.z - from.z, to = m.grid.walk([from.x, y, from.z], dx, dz); let v = want.velocity;
    if (Math.abs(to[0] - from.x) + 1e-6 < Math.abs(dx) * .5) v = {...v, x: 0};
    if (Math.abs(to[2] - from.z) + 1e-6 < Math.abs(dz) * .5) v = {...v, z: 0};
    loco = {...want, velocity: v, position: {x: to[0], z: to[2]}}; y = to[1]; left -= t;
  }
  return {level: levelOf(m.ix, y), loco, y};
}
/** Can a body go straight from a to b, and does it end on b's floor? Returns the height it arrives at. */
function straight(m: MeshWalk, a: P3, b: P3): number | null { const q = m.grid.walk(a, b[0] - a[0], b[2] - a[2]); return Math.hypot(q[0] - b[0], q[2] - b[2]) < .05 && Math.abs(q[1] - b[1]) < .3 ? q[1] : null; }

/** A* over the walk mesh, 25 cm at a time. Heights are part of the search, so a stair that turns over itself stays two places.
 * A body is wider than two cells, so no wall fits between them. */
export function findWay(m: MeshWalk, from: P3, to: P3, most = 60000): P3[] | null {
  const key = (i: number, k: number, y: number) => i + ',' + k + ',' + Math.round(y / .9), look = (i: number, k: number, y: number) => {
    const id = i + ',' + k + ',' + Math.round(y * 10); let c = m.cells.get(id); if (c === undefined) { const x = i * CELL, z = k * CELL, f = m.grid.stand(x, z, y); c = f === null ? null : [f, m.grid.blocked(x, z, f, .42)]; if (m.cells.size > 400000) m.cells.clear(); m.cells.set(id, c); } return c;
  };
  const cost = new Map<string, number>(), back = new Map<string, string>(), at = new Map<string, P3>(), heap: [number, string, number, number][] = [], guess = (x: number, z: number) => Math.hypot(x - to[0], z - to[2]);
  const push = (e: [number, string, number, number]) => { let i = heap.push(e) - 1; while (i) { const u = (i - 1) >> 1; if (heap[u][0] <= e[0]) break; heap[i] = heap[u]; i = u; } heap[i] = e; };
  const pop = () => { const top = heap[0], e = heap.pop()!; if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
  // On to the lattice from where the walker stands.
  const i0 = Math.round(from[0] / CELL), k0 = Math.round(from[2] / CELL);
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const c = look(i0 + a, k0 + b, from[1]); if (!c) continue; const p: P3 = [(i0 + a) * CELL, c[0], (k0 + b) * CELL]; if (straight(m, from, p) === null) continue; const n = key(i0 + a, k0 + b, c[0]), d = Math.hypot(p[0] - from[0], p[2] - from[2]); cost.set(n, d); at.set(n, p); push([d + guess(p[0], p[2]), n, i0 + a, k0 + b]); }
  const done = new Set<string>();
  while (heap.length && done.size < most) {
    const [, id, i, k] = pop(); if (done.has(id)) continue; done.add(id); const p = at.get(id)!, so = cost.get(id)!;
    if (guess(p[0], p[2]) < CELL * 1.5 && Math.abs(p[1] - to[1]) < .6) {
      const way: P3[] = [to]; for (let q: string | undefined = id; q; q = back.get(q)) way.push(at.get(q)!); way.push(from); way.reverse();
      // Pull it straight wherever a body can go straight.
      const out: P3[] = []; let a = 0; while (a < way.length - 1) { let b = Math.min(way.length - 1, a + 40); while (b > a + 1 && (!wide(m, way[a], way[b]) || straight(m, way[a], way[b]) === null)) b--; out.push(way[b]); a = b; } return out;
    }
    for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const f = look(i + di, k + dk, p[1]); if (!f) continue; const n = key(i + di, k + dk, f[0]); if (done.has(n)) continue;
      // Keep a little off the walls where there is room.
      const c = so + Math.hypot(di, dk) * CELL * (f[1] ? 1.6 : 1); if (c >= (cost.get(n) ?? Infinity)) continue; const x = (i + di) * CELL, z = (k + dk) * CELL; cost.set(n, c); back.set(n, id); at.set(n, [x, f[0], z]); push([c + guess(x, z), n, i + di, k + dk]);
    }
  }
  return null;
}
/** Room for the shoulders along a straight line, so a guided walker does not scrape a corner. */
function wide(m: MeshWalk, a: P3, b: P3) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / .3); for (let i = 1; i < n; i++) { const t = i / n, y = a[1] + (b[1] - a[1]) * t, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; if (Math.abs(m.grid.floor(x, z, y + .5) - y) > .35 || m.grid.blocked(x, z, m.grid.floor(x, z, y + .5), .31)) return false; } return true; }

export function meshRoute(m: MeshWalk, state: WalkState, goal: Place): Leg[] | null {
  const a = state.loco.position, from: P3 = [a.x, state.y ?? footing(m, state.level, a), a.z], y = footing(m, goal.level, goal.p); if (!Number.isFinite(y)) return null;
  const way = findWay(m, from, [goal.p.x, y, goal.p.z]); return way ? [{level: goal.level, points: way.map(([x, h, z]) => ({x, z, y: h}))}] : null;
}
/** One frame of guided walking on the mesh. */
export function guideMesh(m: MeshWalk, state: WalkState, guide: Guide, run: boolean, dt: number, step: typeof stepMesh = stepMesh): {state: WalkState; guide: Guide} {
  let left = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 2.5) : 0, s = state, g = guide;
  while (left > 1e-9 && g.legs.length) {
    const t = Math.min(left, 1 / 30), p = s.loco.position, y = s.y ?? 0; let pts = g.legs[0].points as (Point & {y?: number})[];
    while (pts.length > 1 && Math.hypot(pts[0].x - p.x, pts[0].z - p.z) < .16 && Math.abs((pts[0].y ?? y) - y) < .6) pts = pts.slice(1);
    const q = pts[0], d = Math.hypot(q.x - p.x, q.z - p.z); if (pts.length === 1 && d < .3 && Math.abs((q.y ?? y) - y) < .6) { g = {...g, legs: []}; break; }
    // Slow into a turn, so a running walker does not swing wide off a stair.
    const last = pts.length === 1, ease = Math.max(.3, Math.min(1, d / (last ? 1.2 : .7)));
    s = step(m, s, {x: (q.x - p.x) / Math.max(d, 1e-9) * ease, z: (q.z - p.z) / Math.max(d, 1e-9) * ease, run: run && d > 1.4}, t); g = {...g, legs: [{level: g.legs[0].level, points: pts}]};
    const now = s.loco.position; if (Math.hypot(now.x - g.last.x, now.z - g.last.z) > .05) g = {...g, stall: 0, last: now}; else if ((g.stall += t) > 1.5) g = {...g, stall: 0, last: now, legs: meshRoute(m, s, g.goal) ?? []};
    left -= t;
  }
  return {state: s, guide: g};
}
