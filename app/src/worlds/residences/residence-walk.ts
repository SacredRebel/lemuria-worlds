// Walking through a founding residence with the Sanctuary's own locomotion contract.
// Each floor of a house becomes a SanctuaryManifest (2D colliders + bounds), so keyboard, touch and
// guided walking all use the existing `walk`, `stepLocomotion` and `planPath`. Stairs join two floors:
// on the lower floor the stair is walkable and its high end is capped; on the upper floor the top half of
// the stair is walkable and the rest of the stairwell is void. The walker changes floor part-way up or
// down (with hysteresis), so there is never a teleport. Pure functions: no React, no three.js.
// The data comes from each residence GLB's `interaction` node (scripts/assets/residence-family-generator.mjs).
import {canWalk, PLAYER_RADIUS, type Collider, type Point, type SanctuaryManifest} from '../sanctuary/sanctuary';
import {guideMesh, meshRoute, meshWalk, stepMesh, type MeshWalk} from './mesh-walk';
import {clearLine, planPath, restingLocomotion, stepLocomotion, type Locomotion, type MoveInput} from '../sanctuary/sanctuary-locomotion';

export type Vec3 = [number, number, number];
export type Rect = {x0: number; x1: number; z0: number; z1: number};
export type Box = {min: Vec3; max: Vec3; kind: string};
export type ResidenceDoor = {name: string; position: Vec3; normal: [number, number]; width: number; height: number; interaction: 'enter' | 'pass' | 'outside'; level: number; /** 'none': the model already shows its leaf standing open, so the game hangs no other. */ leaf?: 'none'};
export type ResidenceStair = {name: string; from: number; to: number; bottom: Vec3; top: Vec3; width: number; risers: number; riser: number; going: number; rect: Rect};
export type ResidenceRoom = {name: string; use: string; level: number; rect: Rect; spot: Vec3 | null; /** The room's true outline as small rectangles, where it is not itself a rectangle. */ parts?: Rect[]};
export type ResidenceLevel = {index: number; y: number; name: string; floors?: Rect[]};
export type ResidenceInteraction = {
  markers: {entry: Vec3; exit: Vec3; insideSpawn: Vec3};
  doors: ResidenceDoor[]; colliders: Box[]; obstacles: Box[]; levels: ResidenceLevel[];
  stairs: ResidenceStair[]; rooms: ResidenceRoom[]; raised: (Rect & {y: number})[]; site: Rect;
  /** Walls at every angle: the body is round (sanctuary.ts). */ round?: boolean;
  /** The house walks on its own mesh, a hidden node of this name in the model (mesh-walk.ts). */ walk?: string;
  /** Door leaves in the model: a node on its hinge, and how far it swings when somebody comes; 0 stands open as drawn. */ leaves?: {node: string; swing: number}[];
};
/** `floors` are walked; `routeFloors` are the same floors with every collider 3 cm larger, so planned
 * routes never graze what the body actually touches (grid points can otherwise sit exactly tangent). */
export type ResidenceWorld = {ix: ResidenceInteraction; floors: SanctuaryManifest[]; routeFloors: SanctuaryManifest[]; /** A house with a walk mesh of its own: its feet follow that instead of the floors (mesh-walk.ts). */ mesh?: MeshWalk};
export type WalkState = {level: number; loco: Locomotion; /** Height of the feet, kept where a walk mesh gives it. */ y?: number};
export type Place = {level: number; p: Point};

/** The body: it steps over 0.25 m, stands 1.9 m tall and needs 2.0 m of headroom on a stair. */
export const BODY = {step: 0.25, height: 1.9, headroom: 2.0};
/** Fraction of a stair's run where the walker changes floor going up, and going down. */
export const STAIR_UP = 0.85, STAIR_DOWN = 0.75;
/** The upper floor can walk down onto the stair as far as this fraction of its run. */
export const STAIR_TOP_ZONE = 0.5;
/** Width of the threshold ramp from a +0.30 m plinth or terrace down to grade. */
export const RAMP = 0.6;

const LIGHT = {hemisphere: {sky: '#eaf6f1', ground: '#6d5a3f', intensity: 1.1}, sun: {position: [18, 26, 14] as [number, number, number], intensity: 2.4}};
export const inRect = (r: Rect, p: Point, pad = 0) => p.x >= r.x0 - pad && p.x <= r.x1 + pad && p.z >= r.z0 - pad && p.z <= r.z1 + pad;
const alongZ = (s: ResidenceStair) => Math.abs(s.top[0] - s.bottom[0]) < 1e-6;

/** Reads the interaction node of a parsed residence glTF (`json.nodes[*].extras`). */
export function readInteraction(json: {nodes?: {extras?: Record<string, unknown>}[]}): ResidenceInteraction | null {
  const extras = json.nodes?.find((n) => n.extras && 'markers' in n.extras && 'levels' in n.extras)?.extras;
  return extras ? extras as unknown as ResidenceInteraction : null;
}

/** 0 at the stair's foot, 1 at its head, measured along its run. */
export function stairT(s: ResidenceStair, p: Point) {
  return alongZ(s) ? (p.z - s.bottom[2]) / (s.top[2] - s.bottom[2]) : (p.x - s.bottom[0]) / (s.top[0] - s.bottom[0]);
}
/** A point on the stair's centre line at fraction t of its run. */
export function stairPoint(s: ResidenceStair, t: number): Point {
  return {x: s.bottom[0] + (s.top[0] - s.bottom[0]) * t, z: s.bottom[2] + (s.top[2] - s.bottom[2]) * t};
}
function stairZone(s: ResidenceStair, t0: number, t1: number): Rect {
  const a = stairPoint(s, t0), b = stairPoint(s, t1);
  return alongZ(s) ? {x0: s.rect.x0, x1: s.rect.x1, z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z)} : {x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: s.rect.z0, z1: s.rect.z1};
}
const toCollider = (b: {min: number[]; max: number[]}): Collider => ({kind: 'box', x: (b.min[0] + b.max[0]) / 2, z: (b.min[2] + b.max[2]) / 2, w: b.max[0] - b.min[0], d: b.max[2] - b.min[2]});

/** Everything that blocks a body standing on floor height y. */
export function blockersAt(ix: ResidenceInteraction, y: number, headroom = BODY.height) {
  return [...ix.colliders, ...ix.obstacles].filter((b) => b.max[1] > y + BODY.step && b.min[1] < y + headroom);
}

/** One floor of the house as a Sanctuary manifest. Upper floors are bounded by their floor rectangles:
 * anything else inside their extent (a stairwell, the air beyond a balcony) is a void collider. */
export function floorManifest(ix: ResidenceInteraction, level: number): SanctuaryManifest {
  const L = ix.levels[level];
  const colliders = blockersAt(ix, L.y).map(toCollider);
  let bounds = {minX: ix.site.x0, maxX: ix.site.x1, minZ: ix.site.z0, maxZ: ix.site.z1};
  if (L.floors?.length) {
    const floors = [...L.floors, ...ix.stairs.filter((s) => s.to === level).map((s) => stairZone(s, STAIR_TOP_ZONE, 1))];
    bounds = {minX: Math.min(...floors.map((f) => f.x0)), maxX: Math.max(...floors.map((f) => f.x1)), minZ: Math.min(...floors.map((f) => f.z0)), maxZ: Math.max(...floors.map((f) => f.z1))};
    const xs = [...new Set([bounds.minX, bounds.maxX, ...floors.flatMap((f) => [f.x0, f.x1])])].sort((a, b) => a - b);
    const zs = [...new Set([bounds.minZ, bounds.maxZ, ...floors.flatMap((f) => [f.z0, f.z1])])].sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i++) for (let k = 0; k + 1 < zs.length; k++) {
      const c = {x: (xs[i] + xs[i + 1]) / 2, z: (zs[k] + zs[k + 1]) / 2};
      if (!floors.some((f) => inRect(f, c))) colliders.push({kind: 'box', x: c.x, z: c.z, w: xs[i + 1] - xs[i], d: zs[k + 1] - zs[k]});
    }
  }
  const spawn = level ? {x: (bounds.minX + bounds.maxX) / 2, z: (bounds.minZ + bounds.maxZ) / 2} : {x: ix.markers.entry[0], z: ix.markers.entry[2]};
  return {schema: 'lemuria.residence-floor.v1', id: L.name, provenance: 'residence interaction extras', spawn, bounds, colliders, ...(ix.round ? {round: true} : {}), portals: [], gathering: [], lighting: LIGHT};
}

const MARGIN = 0.03;
function inflate(m: SanctuaryManifest): SanctuaryManifest {
  const b = m.bounds;
  return {...m, bounds: {minX: b.minX + MARGIN, maxX: b.maxX - MARGIN, minZ: b.minZ + MARGIN, maxZ: b.maxZ - MARGIN},
    colliders: m.colliders.map((c) => c.kind === 'box' ? {...c, w: c.w + 2 * MARGIN, d: c.d + 2 * MARGIN} : {...c, r: c.r + MARGIN})};
}
export function residenceWorld(ix: ResidenceInteraction, /** Corners of the walk mesh, nine numbers a triangle. */ mesh?: Float32Array | null): ResidenceWorld {
  if (ix.walk && mesh) { const m = meshWalk(ix, mesh); return {ix, floors: ix.levels.map(() => m.free), routeFloors: ix.levels.map(() => m.free), mesh: m}; }
  const floors = ix.levels.map((l) => floorManifest(ix, l.index));
  return {ix, floors, routeFloors: floors.map(inflate)};
}

/** Height of the walker's feet: on a stair it climbs with the run; upstairs it is the floor; on the
 * ground it is the +0.30 m plinth or terrace where there is one, otherwise grade. */
export function heightAt(ix: ResidenceInteraction, level: number, p: Point) {
  for (const s of ix.stairs) if ((level === s.from || level === s.to) && inRect(s.rect, p)) {
    const t = Math.max(0, Math.min(1, stairT(s, p)));
    return s.bottom[1] + (s.top[1] - s.bottom[1]) * t;
  }
  if (level > 0) return ix.levels[level].y;
  // Plinths and terraces meet grade with a 0.6 m threshold ramp, so stepping out is never a drop.
  let y = 0;
  for (const r of ix.raised) {
    const out = Math.hypot(Math.max(r.x0 - p.x, 0, p.x - r.x1), Math.max(r.z0 - p.z, 0, p.z - r.z1));
    y = Math.max(y, r.y * Math.max(0, 1 - out / RAMP));
  }
  return y;
}

/** Which floor a stair leaves the walker on after moving to p. */
export function stairLevel(ix: ResidenceInteraction, level: number, p: Point) {
  for (const s of ix.stairs) {
    if (!inRect(s.rect, p)) continue;
    const t = stairT(s, p);
    if (level === s.from && t >= STAIR_UP) return s.to;
    if (level === s.to && t <= STAIR_DOWN) return s.from;
  }
  return level;
}

export const restingWalk = (place: Place): WalkState => ({level: place.level, loco: restingLocomotion(place.p)});

/** Advances by dt seconds, in short slices so a floor change is never skipped by a slow frame. */
export function stepResidence(w: ResidenceWorld, s: WalkState, input: MoveInput, dt: number): WalkState {
  if (w.mesh) return stepMesh(w.mesh, s, input, dt);
  let left = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 2.5) : 0, state = s;
  if (left === 0) return {level: s.level, loco: stepLocomotion(w.floors[s.level], s.loco, input, 0)};
  while (left > 1e-9) {
    const t = Math.min(left, 1 / 30), loco = stepLocomotion(w.floors[state.level], state.loco, input, t);
    state = {level: stairLevel(w.ix, state.level, loco.position), loco};
    left -= t;
  }
  return state;
}

export type Leg = {level: number; points: Point[]};
/** Route grid: 0.25 m, so a 1.1 m stair between rails (a 0.4 m band for the body's centre) always holds a cell line. */
export const ROUTE_CELL = 0.25;
/** A drawn 0.915 m door leaves the body's centre a 0.155 m band, which a 0.25 m grid can miss. So when the usual grid
 * finds no way, look once more on a grid finer than that band. Routes the usual grid finds are unchanged. */
export const FINE_CELL = 0.125;
const plan = (m: SanctuaryManifest, a: Point, b: Point) => { const usual = planPath(m, a, b, ROUTE_CELL, 200000); return usual.length ? usual : planPath(m, a, b, FINE_CELL, 200000); };
/** Routes keep a few centimetres more from walls than the body must, so a body that coasts to a stop against a sofa can
 * rest where no route may begin. Then the way starts with a step back to the nearest clear spot in a straight line.
 * Routes that can begin where the walker stands are unchanged. `least`: how far the step must be, for a walker who is stuck. */
export function planRoute(w: ResidenceWorld, from: Place & {y?: number}, to: Place, least = 0): Leg[] | null {
  if (w.mesh) return meshRoute(w.mesh, {...restingWalk(from), y: from.y}, to);
  const direct = least ? null : routeFrom(w, from, to); if (direct) return direct;
  const tried: Point[] = []; // spots already refused: another one right beside them is in the same pocket
  for (let r = Math.max(0.05, least); r <= 1.2 && tried.length < 8; r += 0.05) for (let k = 0; k < 16 && tried.length < 8; k++) {
    const a = k * Math.PI / 8, p = {x: from.p.x + r * Math.cos(a), z: from.p.z + r * Math.sin(a)};
    if (tried.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.3) || !canWalk(w.routeFloors[from.level], p) || !clearLine(w.floors[from.level], from.p, p, 0.05)) continue;
    tried.push(p);
    const legs = routeFrom(w, {level: from.level, p}, to); if (legs) return [{level: from.level, points: [p, ...legs[0].points]}, ...legs.slice(1)];
  }
  return least ? routeFrom(w, from, to) : null;
}
/** One leg on one floor. The upper part of a flight changes the walker's floor, so a leg that does not use a stair keeps
 * off that part: a straight line through it would carry the walker upstairs, back down and up again without end.
 * `uses`: the stair this leg ends on. Where keeping off leaves no way, the leg is planned as before. */
function planLeg(w: ResidenceWorld, level: number, a: Point, b: Point, uses?: ResidenceStair): Point[] {
  const m = w.routeFloors[level], others = w.ix.stairs.filter((s) => (s.from === level || s.to === level) && s !== uses);
  if (!others.length) return plan(m, a, b);
  // The planner keeps the body's radius off a collider, so a thin core keeps its centre out of the whole zone.
  const core = others.map((s): Collider => {
    const z = s.from === level ? stairZone(s, STAIR_UP, 1) : stairZone(s, 0, STAIR_DOWN), thin = (v: number) => Math.max(0.02, v - 2 * PLAYER_RADIUS);
    return {kind: 'box', x: (z.x0 + z.x1) / 2, z: (z.z0 + z.z1) / 2, w: thin(z.x1 - z.x0), d: thin(z.z1 - z.z0)};
  });
  const clear = plan({...m, colliders: [...m.colliders, ...core]}, a, b);
  return clear.length ? clear : plan(m, a, b);
}
/** Every simple way from one floor to another by the stairs, fewest flights first. A stair with a landing is two flights
 * joined by a level of its own, so a floor above can be two or more flights away. */
function stairWays(ix: ResidenceInteraction, from: number, to: number, most = 6): ResidenceStair[][] {
  const out: ResidenceStair[][] = [];
  const go = (level: number, taken: ResidenceStair[], seen: number[]) => {
    if (level === to && taken.length) { out.push(taken); return; }
    if (taken.length === most) return;
    for (const s of ix.stairs) { const next = s.from === level ? s.to : s.to === level ? s.from : -1; if (next >= 0 && !seen.includes(next)) go(next, [...taken, s], [...seen, next]); }
  };
  go(from, [], [from]);
  return out.sort((a, b) => a.length - b.length);
}
/** A guided route as legs on one floor each; between floors it climbs or descends the stairs, flight by flight. */
function routeFrom(w: ResidenceWorld, from: Place, to: Place): Leg[] | null {
  if (from.level === to.level) { const pts = planLeg(w, from.level, from.p, to.p); return pts.length ? [{level: from.level, points: pts}] : null; }
  for (const way of stairWays(w.ix, from.level, to.level)) {
    const legs: Leg[] = []; let level = from.level, p = from.p;
    for (const s of way) {
      // Hand over between the change-over point and the furthest the body can stand on the old floor.
      const len = Math.hypot(s.top[0] - s.bottom[0], s.top[2] - s.bottom[2]), up = s.from === level;
      const handoff = stairPoint(s, up ? (STAIR_UP + 1 - 0.37 / len) / 2 : (STAIR_DOWN + STAIR_TOP_ZONE + 0.37 / len) / 2), points = planLeg(w, level, p, handoff, s);
      if (!points.length) break;
      legs.push({level, points}); level = up ? s.to : s.from; p = handoff;
    }
    if (legs.length < way.length) continue;
    const last = planLeg(w, to.level, p, to.p);
    if (last.length) return [...legs, {level: to.level, points: last}];
  }
  return null;
}

/** A clear spot beside someone, reachable from the gate and with a way back. The planner forgives a goal just past the
 * edge of the grounds, but nobody can walk on from there, so both directions are asked. */
export function standBeside(w: ResidenceWorld, gate: Place, level: number, q: Point): Place | null {
  for (const [dx, dz] of [[0, 1.4], [1.4, 0], [-1.4, 0], [0, -1.4], [0, 0]]) {
    const spot: Place = {level, p: {x: q.x + dx, z: q.z + dz}};
    if (planRoute(w, gate, spot) && planRoute(w, spot, gate)) return spot;
  }
  return null;
}

/** Steering toward the next waypoint. Unlike the open village, rooms have tight corners (a stair foot beside its
 * rail, a doorway beside furniture), so a waypoint is passed early only when the one after it is in clear sight. */
export function steerOn(m: SanctuaryManifest, position: Point, path: readonly Point[], arrive = 0.35): {input: MoveInput; path: Point[]} {
  const rest = [...path], d = (q: Point) => Math.hypot(q.x - position.x, q.z - position.z);
  while (rest.length > 1 && (d(rest[0]) < 0.15 || (d(rest[0]) < 0.6 && clearLine(m, position, rest[1], 0.1)))) rest.shift();
  if (rest.length === 1 && d(rest[0]) < arrive) rest.shift();
  if (!rest.length) return {input: {x: 0, z: 0, run: false}, path: rest};
  const next = rest[0], dx = next.x - position.x, dz = next.z - position.z, len = Math.hypot(dx, dz);
  const ease = rest.length === 1 ? Math.min(1, len / 1.2) : 1, k = Math.max(ease, 0.35) / Math.max(len, 1e-9);
  return {input: {x: dx * k, z: dz * k, run: false}, path: rest};
}

/** Steering for a guided route: the leg for the walker's current floor, falling back to the first leg. */
export function steerRoute(w: ResidenceWorld, state: WalkState, legs: Leg[]): {input: MoveInput; legs: Leg[]} {
  let rest = legs;
  while (rest.length > 1 && rest[0].level !== state.level && rest[1].level === state.level) rest = rest.slice(1);
  if (!rest.length) return {input: {x: 0, z: 0, run: false}, legs: []};
  const g = steerOn(w.floors[state.level], state.loco.position, rest[0].points);
  const next = g.path.length ? [{level: rest[0].level, points: g.path}, ...rest.slice(1)] : rest.slice(1);
  return {input: g.input, legs: next};
}

/** One frame of guided walking. Steering is recomputed for every 1/30 s slice, so a slow frame (5-6 fps on a
 * software renderer, running) cannot carry the walker past a corner. A walker that has not moved 5 cm in 1.5 s
 * replans from where it stands (`goal`), so a graze never strands it. */
export type Guide = {legs: Leg[]; goal: Place; stall: number; last: Point};
export function stepGuided(w: ResidenceWorld, state: WalkState, guide: Guide, run: boolean, dt: number, /** Which walker takes the steps. */ step: typeof stepResidence = stepResidence): {state: WalkState; guide: Guide} {
  if (w.mesh) return guideMesh(w.mesh, state, guide, run, dt, step === stepResidence ? undefined : (_, s, i, t) => step(w, s, i, t));
  let left = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 2.5) : 0, s = state, g = guide;
  while (left > 1e-9 && g.legs.length) {
    const t = Math.min(left, 1 / 30), r = steerRoute(w, s, g.legs);
    s = step(w, s, {...r.input, run}, t);
    g = {...g, legs: r.legs};
    const p = s.loco.position;
    if (Math.hypot(p.x - g.last.x, p.z - g.last.z) > 0.05) g = {...g, stall: 0, last: p};
    else if ((g.stall += t) > 1.5) g = {...g, stall: 0, last: p, legs: planRoute(w, {level: s.level, p}, g.goal, 0.15) ?? []};
    if (!g.legs.length && s.level !== g.goal.level) g = {...g, legs: planRoute(w, {level: s.level, p}, g.goal) ?? []};
    left -= t;
  }
  return {state: s, guide: g};
}
export const startGuide = (w: ResidenceWorld, state: WalkState, goal: Place): Guide | null => {
  const legs = planRoute(w, {level: state.level, p: state.loco.position, y: state.y}, goal);
  return legs ? {legs, goal, stall: 0, last: state.loco.position} : null;
};

/** Walks a guided route to the end with the real integrator (tests and the "Walk to" guide). */
export function walkRoute(w: ResidenceWorld, start: WalkState, to: Place, opts: {dt?: number; seconds?: number; run?: boolean; step?: typeof stepResidence} = {}) {
  const dt = opts.dt ?? 1 / 30, limit = opts.seconds ?? 90;
  let state = start, guide = startGuide(w, start, to);
  const trace: {level: number; x: number; y: number; z: number}[] = [];
  if (!guide) return {state, trace, arrived: false, planned: false};
  for (let t = 0; t < limit && guide.legs.length; t += dt) {
    const r = stepGuided(w, state, guide, !!opts.run, dt, opts.step);
    state = r.state; guide = r.guide;
    const p = state.loco.position;
    trace.push({level: state.level, x: p.x, y: state.y ?? heightAt(w.ix, state.level, p), z: p.z});
  }
  const p = state.loco.position;
  return {state, trace, planned: true, arrived: state.level === to.level && Math.hypot(p.x - to.p.x, p.z - to.p.z) < 0.6};
}

/** The room the traveller stands in: an interior room before a court or terrace that overlaps it. */
export function roomAt(ix: ResidenceInteraction, level: number, p: {x: number; z: number}) {
  const here = ix.rooms.filter((r) => r.level === level && inRect(r.rect, p) && (!r.parts || r.parts.some((q) => inRect(q, p, 1e-3))));
  return here.find((r) => !['court', 'terrace'].includes(r.use)) ?? here[0] ?? null;
}
