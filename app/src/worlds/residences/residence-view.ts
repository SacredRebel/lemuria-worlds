// How a founding residence is framed while the traveller walks it: an architectural section cut and a
// camera that never looks through a wall. Pure functions (no React, no three.js), tested in
// tests/residence-view.test.ts and used by ResidenceExplorer.
//
// Inside, a horizontal section box is cut through the whole house at CUT_HEIGHT above the floor the
// traveller stands on: roofs, roof gardens, earth berms above the cut, upper floors and the glazing and
// walls above head height stop drawing (and stop casting shadows), so the room reads as a plan cut, the
// way an architect presents it. Nothing is moved or resized: the cut is a view, not a change to the model.
// Foliage is never cut (the canonical oaks stay whole); while inside it is drawn as a faint ghost.
// The camera tries its preferred offset first and then a fixed list of alternatives, and keeps the first one
// whose line of sight to the traveller crosses no drawn, opaque triangle of the house. Where none is clear
// (under an eave or a pergola, behind a crown) the view adds the section cut, then ghosts the foliage.
import {inRect, type Rect, type ResidenceInteraction, type ResidenceRoom, type Vec3} from './residence-walk';

/** Height of the section cut above the floor the traveller stands on (door heads are at 2.1-2.2 m). */
export const CUT_HEIGHT = 2.35;
/** Finished ground floor (the +0.30 m plinth) from the generator's conventions. */
export const GROUND_FLOOR = 0.3;
/** How far past the architecture the section box reaches, so banked earth and eaves are cut too. */
export const CUT_PAD = 1.0;
/** Materials never section-cut. Foliage is ghosted instead, so the oaks stay whole and recognisable. */
export const UNCUT = new Set(['oak_leaf']);
/** Opacity of ghosted foliage while the traveller is inside. */
export const GHOST_OPACITY = 0.09;

export type Section = {y: number; rect: Rect};

/** The plan rectangle of the architecture (colliders are walls, glazing and posts), padded by `pad`. */
export function houseRect(ix: ResidenceInteraction, pad = CUT_PAD): Rect {
  const b = ix.colliders.length ? ix.colliders : [{min: [ix.site.x0, 0, ix.site.z0], max: [ix.site.x1, 0, ix.site.z1]}];
  return {x0: Math.min(...b.map((c) => c.min[0])) - pad, x1: Math.max(...b.map((c) => c.max[0])) + pad,
    z0: Math.min(...b.map((c) => c.min[2])) - pad, z1: Math.max(...b.map((c) => c.max[2])) + pad};
}

export const floorY = (ix: ResidenceInteraction, level: number) => Math.max(GROUND_FLOOR, ix.levels[level]?.y ?? 0);

/** A court that holds a tree is shown whole, so its canonical oak is never sectioned. */
const treeIn = (ix: ResidenceInteraction, room: ResidenceRoom) => ix.obstacles.some((o) => o.kind === 'tree' && inRect(room.rect, {x: (o.min[0] + o.max[0]) / 2, z: (o.min[2] + o.max[2]) / 2}));

/** How the house is drawn for a traveller standing in `room` on `level`:
 * - interior rooms and upper floors: section cut, foliage ghosted, the close interior camera;
 * - an enclosed court without a tree (the cloister walk): section cut so the roofs around it open, foliage whole;
 * - terraces, tree courts and the approach: the whole house, the outside camera. */
export type Presentation = {section: Section | null; ghostFoliage: boolean; interior: boolean};
export function presentationFor(ix: ResidenceInteraction, level: number, room: ResidenceRoom | null): Presentation {
  const interior = level > 0 || (!!room && !['court', 'terrace'].includes(room.use));
  const court = !interior && !!room && room.use === 'court' && !treeIn(ix, room);
  if (!interior && !court) return {section: null, ghostFoliage: false, interior: false};
  return {section: {y: +(floorY(ix, level) + CUT_HEIGHT).toFixed(3), rect: houseRect(ix)}, ghostFoliage: interior, interior};
}

/** Is the point drawn under this section? (Points above the cut inside the box are cut away.) */
export const drawn = (s: Section | null, p: Vec3) => !s || p[1] <= s.y || p[0] < s.rect.x0 || p[0] > s.rect.x1 || p[2] < s.rect.z0 || p[2] > s.rect.z1;

/** The part of a box that is still drawn under a section (or null if it is cut away entirely). */
export function drawnBox(b: {min: Vec3; max: Vec3}, s: Section | null): {min: Vec3; max: Vec3} | null {
  if (!s) return b;
  const within = b.min[0] >= s.rect.x0 && b.max[0] <= s.rect.x1 && b.min[2] >= s.rect.z0 && b.max[2] <= s.rect.z1;
  if (!within) return b;
  if (b.min[1] >= s.y) return null;
  return {min: b.min, max: [b.max[0], Math.min(b.max[1], s.y), b.max[2]]};
}

/** Does the segment a→b pass through the box (shrunk by `skin` so grazing a face does not count)? */
export function segmentHitsBox(a: Vec3, b: Vec3, box: {min: Vec3; max: Vec3}, skin = 0.02) {
  let t0 = 0, t1 = 1;
  for (let i = 0; i < 3; i++) {
    const lo = box.min[i] + skin, hi = box.max[i] - skin, d = b[i] - a[i];
    if (hi <= lo) return false;
    if (Math.abs(d) < 1e-9) { if (a[i] < lo || a[i] > hi) return false; continue; }
    let u = (lo - a[i]) / d, v = (hi - a[i]) / d;
    if (u > v) [u, v] = [v, u];
    t0 = Math.max(t0, u); t1 = Math.min(t1, v);
    if (t0 > t1) return false;
  }
  return true;
}

/** Camera offsets from the traveller's feet: the preferred one first, then alternatives in a fixed order. */
export const INSIDE_OFFSET: Vec3 = [2.2, 8.2, 5.2];
export const OUTSIDE_OFFSET: Vec3 = [4.6, 6.2, 9.5];
const YAWS = [0, 35, -35, 70, -70, 110, -110, 180];
const rotate = ([x, y, z]: Vec3, deg: number): Vec3 => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [x * c + z * s, y, -x * s + z * c]; };
/** Outside there is also a low eye-level ring (2.4 m up), used when a crown or a pergola hides the higher views:
 * it looks at the traveller from under the canopy instead of ghosting the tree. */
export function cameraCandidates(interior: boolean): Vec3[] {
  const base = interior ? INSIDE_OFFSET : OUTSIDE_OFFSET, steep: Vec3 = interior ? [0.9, 9.6, 2.4] : [2.4, 9.4, 5.2], low: Vec3 = [3.0, 2.4, 6.2];
  return [...YAWS.map((y) => rotate(base, y)), ...YAWS.slice(0, 5).map((y) => rotate(steep, y)), ...(interior ? [] : YAWS.slice(0, 5).map((y) => rotate(low, y)))];
}
const CANDIDATES = {inside: cameraCandidates(true), outside: cameraCandidates(false)};

/** The house as drawn triangles, one soup per material (mesh space = residence frame), with bounds. */
export type Occluder = {material: string; tris: ArrayLike<number>; min: Vec3; max: Vec3; /** Bounds of each run of BLOCK triangles, six numbers each, so a large house is not tested triangle by triangle. */ blocks: Float32Array};
const BLOCK = 32;
export function occluder(material: string, tris: ArrayLike<number>): Occluder {
  const min: Vec3 = [Infinity, Infinity, Infinity], max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < tris.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], tris[i + k]); max[k] = Math.max(max[k], tris[i + k]); }
  const n = Math.ceil(tris.length / 9 / BLOCK), blocks = new Float32Array(n * 6);
  for (let b = 0; b < n; b++) { for (let k = 0; k < 3; k++) { blocks[b * 6 + k] = Infinity; blocks[b * 6 + 3 + k] = -Infinity; }
    for (let i = b * BLOCK * 9; i < Math.min(tris.length, (b + 1) * BLOCK * 9); i += 3) for (let k = 0; k < 3; k++) { blocks[b * 6 + k] = Math.min(blocks[b * 6 + k], tris[i + k]); blocks[b * 6 + 3 + k] = Math.max(blocks[b * 6 + 3 + k], tris[i + k]); } }
  return {material, tris, min, max, blocks};
}

/** Möller–Trumbore: the point where segment a→b crosses triangle i of `t` strictly between its ends, or null. */
export function segmentTriangle(a: Vec3, b: Vec3, t: ArrayLike<number>, i: number): Vec3 | null {
  const e1x = t[i + 3] - t[i], e1y = t[i + 4] - t[i + 1], e1z = t[i + 5] - t[i + 2], e2x = t[i + 6] - t[i], e2y = t[i + 7] - t[i + 1], e2z = t[i + 8] - t[i + 2];
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
  if (Math.abs(det) < 1e-12) return null;
  const sx = a[0] - t[i], sy = a[1] - t[i + 1], sz = a[2] - t[i + 2], u = (sx * px + sy * py + sz * pz) / det;
  if (u < 0 || u > 1) return null;
  const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dy * qy + dz * qz) / det;
  if (v < 0 || u + v > 1) return null;
  const k = (e2x * qx + e2y * qy + e2z * qz) / det;
  return k > 0.002 && k < 0.998 ? [a[0] + dx * k, a[1] + dy * k, a[2] + dz * k] : null;
}

/** The material of the first drawn, opaque surface between a and b under a presentation, or null when clear.
 * Glass is see-through; ghosted foliage is see-through; surfaces cut away by the section are not drawn. */
export function sightBlocked(occ: Occluder[], view: Presentation, a: Vec3, b: Vec3): string | null {
  for (const o of occ) {
    if (o.material === 'glass' || (view.ghostFoliage && UNCUT.has(o.material))) continue;
    if (!segmentHitsBox(a, b, o, -0.01)) continue;
    const cuttable = !UNCUT.has(o.material);
    for (let q = 0; q * 6 < o.blocks.length; q++) {
      const at = q * 6; let near = true;
      for (let k = 0; k < 3 && near; k++) near = Math.max(a[k], b[k]) >= o.blocks[at + k] - 0.001 && Math.min(a[k], b[k]) <= o.blocks[at + 3 + k] + 0.001;
      if (!near || !segmentHitsBox(a, b, {min: [o.blocks[at], o.blocks[at + 1], o.blocks[at + 2]], max: [o.blocks[at + 3], o.blocks[at + 4], o.blocks[at + 5]]}, -0.01)) continue;
      for (let i = q * BLOCK * 9; i + 8 < Math.min(o.tris.length, (q + 1) * BLOCK * 9); i += 9) { const x = segmentTriangle(a, b, o.tris, i); if (x && (!cuttable || drawn(view.section, x))) return o.material; }
    }
  }
  return null;
}
/** Where to look when somebody comes into a room: the yaw with the most open floor ahead, a pane of glass counting as a wall. `eye` is at head height. */
export function openYaw(occ: Occluder[], eye: Vec3, far = 8, turns = 16): number {
  const solid = occ.map((o) => o.material === 'glass' ? {...o, material: 'pane'} : o), free: number[] = [];
  for (let i = 0; i < turns; i++) {
    const yaw = i / turns * Math.PI * 2; let near = 0, end = far;
    while (end - near > .3) { const mid = (near + end) / 2; if (sightBlocked(solid, {section: null, ghostFoliage: false, interior: false}, eye, [eye[0] - Math.sin(yaw) * mid, eye[1], eye[2] - Math.cos(yaw) * mid])) end = mid; else near = mid; }
    free.push(near);
  }
  // A gap between two chairs is not a view: the directions beside it count too.
  let best = 0, most = -1; for (let i = 0; i < turns; i++) { const s = 2 * free[i] + free[(i + 1) % turns] + free[(i + turns - 1) % turns]; if (s > most + 1e-6) { most = s; best = i; } }
  return best / turns * Math.PI * 2;
}
const plus = (f: Vec3, o: Vec3): Vec3 => [f[0] + o[0], f[1] + o[1], f[2] + o[2]];
export const chest = (feet: Vec3): Vec3 => [feet[0], feet[1] + 1.2, feet[2]];
/** The traveller is fully in view when the camera sees the head, the chest, the hips and the space an arm's length
 * around them (not a sliver between pergola vines); where no view manages that (on a walled stair), the chest
 * alone is the floor. Offsets from the feet, metres. */
const BODY_POINTS: Vec3[] = [[0, 1.0, 0], [0, 1.2, 0], [0, 1.75, 0], [0.6, 1.2, 0], [-0.6, 1.2, 0], [0, 1.2, 0.6], [0, 1.2, -0.6]], CHEST: Vec3[] = [[0, 1.2, 0]];
export const seen = (occ: Occluder[], view: Presentation, feet: Vec3, cam: Vec3, points = BODY_POINTS) => points.every((d) => !sightBlocked(occ, view, plus(feet, d), cam));

/** The view chosen for a traveller, and how far it had to go to keep them in sight:
 * 0 = the room's own presentation, 1 = section cut added (under an eave or pergola, in a roofed court),
 * 2 = foliage ghosted as well (behind a tree crown). The canonical trees are never cut, only ghosted. */
export type ViewChoice = {view: Presentation; step: number; camera: number; offset: Vec3; clear: boolean; calm: number; ease?: number};
/** Seconds the simpler view must stay clear before the view steps back down (no flicker at an eave's edge). */
export const CALM = 0.8;

/** Is there foliage over this room above head height (a vine pergola)? Then its leaves are ghosted while the
 * traveller stands under it: they would otherwise fill the frame even where gaps keep the traveller in sight. */
const overhead = new WeakMap<ResidenceRoom, boolean>();
export function vinesOver(occ: Occluder[], room: ResidenceRoom) {
  const known = overhead.get(room);
  if (known !== undefined) return known;
  // A vine canopy is a dense layer just above the beams (2.4-4 m); a tree crown reaching over the edge is not.
  let n = 0;
  for (const o of occ) if (UNCUT.has(o.material)) for (let i = 0; i < o.tris.length; i += 3) {
    if (o.tris[i + 1] > 2.4 && o.tris[i + 1] < 4 && inRect(room.rect, {x: o.tris[i], z: o.tris[i + 2]})) n++;
  }
  const found = n >= 60;
  if (occ.length) overhead.set(room, found);
  return found;
}

export function chooseView(occ: Occluder[], ix: ResidenceInteraction, level: number, room: ResidenceRoom | null, feet: Vec3, prev: ViewChoice | null = null, dt = 0): ViewChoice {
  const own = presentationFor(ix, level, room), base = room?.use === 'terrace' && vinesOver(occ, room) ? {...own, ghostFoliage: true} : own;
  const steps: Presentation[] = [base];
  const cut = base.section ?? {y: +(floorY(ix, level) + CUT_HEIGHT).toFixed(3), rect: houseRect(ix)};
  steps.push({...base, section: cut});
  steps.push({...base, section: cut, ghostFoliage: true});
  const list = base.interior ? CANDIDATES.inside : CANDIDATES.outside;
  let points = BODY_POINTS;
  const tryStep = (k: number, keep = -1): {camera: number; clear: boolean} => {
    if (keep >= 0 && keep < list.length && seen(occ, steps[k], feet, plus(feet, list[keep]), points)) return {camera: keep, clear: true};
    for (let i = 0; i < list.length; i++) if (seen(occ, steps[k], feet, plus(feet, list[i]), points)) return {camera: i, clear: true};
    return {camera: 0, clear: false};
  };
  const same = prev && prev.view.interior === base.interior ? prev : null;
  for (const pass of [BODY_POINTS, CHEST]) for (let k = 0; k < steps.length; k++) {
    points = pass;
    const r = tryStep(k, same && same.step === k ? same.camera : -1);
    if (!r.clear) continue;
    if (same && k < same.step) { // a simpler view is clear again: hold the current one until it has stayed clear
      const calm = same.calm + dt, held = calm < CALM ? tryStep(same.step, same.camera) : null;
      if (held?.clear) return {view: steps[same.step], step: same.step, camera: held.camera, offset: list[held.camera], clear: true, calm};
    }
    // An angle picked to see past a wall on the way in is not kept for good: once a preferred one has stayed clear, go back to it.
    if (same && same.step === k && same.camera === r.camera && r.camera > 0) {
      const best = tryStep(k).camera, ease = best < r.camera ? (same.ease ?? 0) + dt : 0;
      const camera = ease >= CALM ? best : r.camera;
      return {view: steps[k], step: k, camera, offset: list[camera], clear: true, calm: 0, ease: camera === r.camera ? ease : 0};
    }
    return {view: steps[k], step: k, camera: r.camera, offset: list[r.camera], clear: true, calm: 0};
  }
  return {view: steps[2], step: 2, camera: 0, offset: list[0], clear: false, calm: 0};
}
