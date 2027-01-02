import {canWalk,walk,type Point,type SanctuaryManifest} from './sanctuary';
import type {Mover} from '../../movement/index.mjs';

// Third-person locomotion for the Sanctuary: frame-rate independent acceleration, walk and run
// gaits, and collision through the existing `walk` (axis-separated sliding), so keyboard, touch
// and guided movement all share one rule set. Pure functions: no React, no three.js. The gait maps
// onto the character kit's standard Idle / Walk / Run clips via the existing `sprint` prop.
export const WALK_SPEED = 2.2;   // m/s, an unhurried human walk
export const RUN_SPEED = 4.6;    // m/s, a light jog
export const ACCELERATION = 9;   // m/s^2 when speeding up or turning
export const DECELERATION = 14;  // m/s^2 when releasing input: stops within ~0.2 m from a walk
/** Out of doors a body starts and stops faster than among furniture: it stands within 0.07 m of a walk, 0.3 m of a run. */
export const OUTDOORS: Pace = {accelerate: 14, brake: 36};
const INDOORS: Pace = {accelerate: ACCELERATION, brake: DECELERATION};
export const MAX_STEP = 0.1;     // s; a stall longer than MAX_FRAME (tab switch, GC pause) advances only this much, never teleports
export const MAX_FRAME = 2.5;    // s; longer frames are a stall and advance only MAX_STEP (the scene also resets its clock when the tab hides or loses focus)
export const SLICE = 1 / 30;     // s; slow frames (3-5 fps phones, software rendering) are integrated in slices this long

export type Pace = {accelerate: number; brake: number};
export type Gait = 'idle' | 'walk' | 'run';
export type MoveInput = {x: number; z: number; run: boolean};
export type Locomotion = {position: Point; velocity: Point; gait: Gait; /** The movement kit's own state of this body (game/kit-walk.ts). */ mover?: Mover};

export const restingLocomotion = (position: Point): Locomotion => ({position, velocity: {x: 0, z: 0}, gait: 'idle'});

/** The body as it is drawn: exactly where the player stands, plus a gap that closes when they were sent somewhere (a seat, a return). */
export type VillageBody = {x: number; y: number; z: number; yaw: number; speed: number; gapX: number; gapZ: number; mover?: Mover};
/** Stands with its back to a camera that looks along `view`. */
export const restingBody = (p: Point, view = 0): VillageBody => ({x: p.x, y: 0, z: p.z, yaw: view + Math.PI, speed: 0, gapX: 0, gapZ: 0});
export function moveBody(b: VillageBody, to: Point) { b.gapX = b.x - to.x; b.gapZ = b.z - to.z; }
export function carryBody(b: VillageBody, s: Locomotion, dt: number) {
  const t = Math.min(Math.max(dt, 0), MAX_STEP), left = Math.exp(-9 * t), pace = Math.hypot(s.velocity.x, s.velocity.z);
  b.gapX *= left; b.gapZ *= left;
  const gap = Math.hypot(b.gapX, b.gapZ);
  if (gap < 0.01) b.gapX = b.gapZ = 0;
  b.x = s.position.x + b.gapX; b.z = s.position.z + b.gapZ;
  // With the movement kit the body turns, starts and stops by its own rules; only the gap of somebody who was sent elsewhere is closed here.
  b.mover = s.mover; if (s.mover) { b.y = s.mover.y; b.speed = s.mover.speed; b.yaw = s.mover.yaw; return; }
  b.speed = pace > 0.12 ? pace : gap > 0.035 ? Math.min(RUN_SPEED, gap * 9) : 0;
  if (b.speed > 0) {
    const turn = (pace > 0.12 ? Math.atan2(s.velocity.x, s.velocity.z) : Math.atan2(-b.gapX, -b.gapZ)) - b.yaw;
    b.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-14 * t));
  }
}

export function gaitFor(speed: number): Gait {
  if (speed < 0.15) return 'idle';
  return speed > (WALK_SPEED + RUN_SPEED) / 2 ? 'run' : 'walk';
}

/** Advances by dt seconds of real time. Slow frames are integrated in SLICE steps so walking speed does not
 * depend on frame rate; a stall longer than MAX_FRAME is clamped to MAX_STEP so the explorer never jumps. */
export function stepLocomotion(m: SanctuaryManifest, s: Locomotion, input: MoveInput, dt: number, pace: Pace = INDOORS): Locomotion {
  const d = Number.isFinite(dt) ? Math.max(dt, 0) : 0;
  let left = d > MAX_FRAME ? MAX_STEP : d, state = s;
  if (left <= SLICE) return stepOnce(m, s, input, left, pace);
  while (left > 1e-9) { const t = Math.min(left, SLICE); state = stepOnce(m, state, input, t, pace); left -= t; }
  return state;
}

function stepOnce(m: SanctuaryManifest, s: Locomotion, input: MoveInput, t: number, pace: Pace): Locomotion {
  let ix = Number.isFinite(input.x) ? input.x : 0, iz = Number.isFinite(input.z) ? input.z : 0;
  const length = Math.hypot(ix, iz);
  if (length > 1) { ix /= length; iz /= length; }
  const strength = Math.min(1, length);
  const top = (input.run ? RUN_SPEED : WALK_SPEED) * strength;
  const desired = strength > 0 ? {x: ix / Math.max(strength, 1e-9) * top, z: iz / Math.max(strength, 1e-9) * top} : {x: 0, z: 0};
  const dx = desired.x - s.velocity.x, dz = desired.z - s.velocity.z, change = Math.hypot(dx, dz);
  const limit = (strength > 0 ? pace.accelerate : pace.brake) * t;
  const k = change > limit && change > 0 ? limit / change : 1;
  let velocity = {x: s.velocity.x + dx * k, z: s.velocity.z + dz * k};
  if (Math.hypot(velocity.x, velocity.z) < 0.02 && strength === 0) velocity = {x: 0, z: 0};
  const wanted = {x: velocity.x * t, z: velocity.z * t};
  const position = walk(m, s.position, wanted.x, wanted.z);
  // Blocked axes lose their speed so the explorer slides along walls instead of pushing into them.
  if (Math.abs(position.x - s.position.x) + 1e-6 < Math.abs(wanted.x) * 0.5) velocity = {...velocity, x: 0};
  if (Math.abs(position.z - s.position.z) + 1e-6 < Math.abs(wanted.z) * 0.5) velocity = {...velocity, z: 0};
  return {position, velocity, gait: gaitFor(Math.hypot(velocity.x, velocity.z))};
}

// Clear straight-line passage for the player's whole body, sampled finely.
export function clearLine(m: SanctuaryManifest, a: Point, b: Point, step = 0.15) {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / step));
  for (let i = 0; i <= n; i++) if (!canWalk(m, {x: a.x + (b.x - a.x) * i / n, z: a.z + (b.z - a.z) * i / n})) return false;
  return true;
}

// A* over a 0.5 m walkable grid, then string-pulled to the fewest straight segments.
// Returns waypoints after `from` ending at `to` (or the nearest walkable cell), or [] if unreachable.
export function planPath(m: SanctuaryManifest, from: Point, to: Point, cell = 0.5, limit = 40000): Point[] {
  const snap = (p: Point) => ({i: Math.round(p.x / cell), k: Math.round(p.z / cell)});
  const at = (i: number, k: number) => ({x: i * cell, z: k * cell});
  const key = (i: number, k: number) => i + ',' + k;
  // Memoised on the half-cell lattice: nodes and the midpoints between neighbours.
  const memo = new Map<number, boolean>();
  const free = (hi: number, hk: number) => { const id = hi * 100003 + hk; let v = memo.get(id); if (v === undefined) { v = canWalk(m, {x: hi * cell / 2, z: hk * cell / 2}); memo.set(id, v); } return v; };
  const start = snap(from);
  let goal = snap(to);
  if (!canWalk(m, at(goal.i, goal.k))) {
    let best: {i: number; k: number} | null = null, bestD = Infinity;
    for (let r = 1; r <= 6 && !best; r++) for (let di = -r; di <= r; di++) for (let dk = -r; dk <= r; dk++) {
      const c = {i: goal.i + di, k: goal.k + dk}, d = Math.hypot(di, dk);
      if (d < bestD && canWalk(m, at(c.i, c.k))) { best = c; bestD = d; }
    }
    if (!best) return [];
    goal = best;
  }
  const open = new MinHeap();
  open.push({...start, f: 0});
  const g = new Map<string, number>([[key(start.i, start.k), 0]]), came = new Map<string, string>();
  const h = (i: number, k: number) => Math.hypot(i - goal.i, k - goal.k);
  let found = false, visits = 0;
  const closed = new Set<string>();
  while (open.size && visits++ < limit) {
    const c = open.pop()!, ck = key(c.i, c.k);
    if (closed.has(ck)) continue;
    closed.add(ck);
    if (c.i === goal.i && c.k === goal.k) { found = true; break; }
    for (const [di, dk] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
      const ni = c.i + di, nk = c.k + dk, nk2 = key(ni, nk);
      if (!free(2 * ni, 2 * nk) || !free(c.i + ni, c.k + nk)) continue;
      if (di && dk && (!free(2 * (c.i + di), 2 * c.k) || !free(2 * c.i, 2 * (c.k + dk)))) continue;
      const cost = (g.get(ck) ?? 0) + Math.hypot(di, dk);
      if (cost < (g.get(nk2) ?? Infinity)) { g.set(nk2, cost); came.set(nk2, ck); open.push({i: ni, k: nk, f: cost + h(ni, nk)}); }
    }
  }
  if (!found) return [];
  const cells: Point[] = [];
  for (let k: string | undefined = key(goal.i, goal.k); k; k = came.get(k)) { const [i, z] = k.split(',').map(Number); cells.unshift(at(i, z)); }
  cells[0] = from;
  const pulled: Point[] = [];
  let anchor = from, n = 1;
  while (n < cells.length) {
    let far = n;
    while (far + 1 < cells.length && clearLine(m, anchor, cells[far + 1])) far++;
    pulled.push(cells[far]); anchor = cells[far]; n = far + 1;
  }
  // Finish exactly on the target when the body fits there. Replacing the last cell is only valid if the
  // segment from the previous waypoint to the target is clear too; otherwise step on from the last cell.
  if (canWalk(m, to)) {
    const previous = pulled.length > 1 ? pulled[pulled.length - 2] : from;
    if (clearLine(m, previous, to)) pulled[pulled.length - 1] = to;
    else if (clearLine(m, anchor, to)) pulled.push(to);
  }
  return pulled;
}

// Steering input toward the next waypoint; slows on approach to the final one.
export function steer(position: Point, path: readonly Point[], arrive = 0.35): {input: MoveInput; path: Point[]} {
  const rest = [...path];
  while (rest.length && Math.hypot(rest[0].x - position.x, rest[0].z - position.z) < (rest.length > 1 ? 0.6 : arrive)) rest.shift();
  if (!rest.length) return {input: {x: 0, z: 0, run: false}, path: rest};
  const next = rest[0], dx = next.x - position.x, dz = next.z - position.z, d = Math.hypot(dx, dz);
  const ease = rest.length === 1 ? Math.min(1, d / 1.2) : 1;
  return {input: {x: dx / d * Math.max(ease, 0.35), z: dz / d * Math.max(ease, 0.35), run: false}, path: rest};
}

/** Guided travel must steer on every physics slice. At very low FPS, holding one steering vector for
 * a whole frame can shoot past a waypoint, reverse on the next frame and oscillate indefinitely.
 * Keep the same collision, acceleration, brake and long-frame clamp as ordinary walking. */
export function stepGuidedLocomotion(m: SanctuaryManifest, s: Locomotion, path: readonly Point[], dt: number, run = false, transform?: (input: MoveInput) => MoveInput): {state: Locomotion; path: Point[]} {
  const d = Number.isFinite(dt) ? Math.max(dt, 0) : 0;
  let left = d > MAX_FRAME ? MAX_STEP : d, state = s;
  let next = steer(state.position, path);
  while (left > 1e-9) {
    const slice = Math.min(left, SLICE);
    const input = { ...next.input, run: next.path.length > 0 && run };
    state = stepOnce(m, state, transform ? transform(input) : input, slice, OUTDOORS);
    left -= slice;
    next = steer(state.position, next.path);
  }
  return {state, path: next.path};
}

type Node = {i: number; k: number; f: number};
class MinHeap {
  private items: Node[] = [];
  get size() { return this.items.length; }
  push(node: Node) {
    const a = this.items; a.push(node);
    for (let n = a.length - 1; n > 0;) { const p = (n - 1) >> 1; if (a[p].f <= a[n].f) break; [a[p], a[n]] = [a[n], a[p]]; n = p; }
  }
  pop(): Node | undefined {
    const a = this.items, top = a[0], last = a.pop();
    if (a.length && last) {
      a[0] = last;
      for (let n = 0;;) { const l = 2 * n + 1, r = l + 1; let m = n;
        if (l < a.length && a[l].f < a[m].f) m = l; if (r < a.length && a[r].f < a[m].f) m = r;
        if (m === n) break; [a[m], a[n]] = [a[n], a[m]]; n = m; }
    }
    return top;
  }
}
