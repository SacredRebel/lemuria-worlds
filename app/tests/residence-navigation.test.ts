import {describe, it, expect} from 'vitest';
// @ts-expect-error plain ES module build script
import {CONCEPTS, writeGlb} from '../scripts/assets/residence-family-generator.mjs';
// @ts-expect-error plain ES module build script
import {parseGlb} from '../scripts/assets/glb-audit.mjs';
import {clearLine} from '../src/worlds/sanctuary/sanctuary-locomotion';
import {PLAYER_RADIUS} from '../src/worlds/sanctuary/sanctuary';
import {BODY, blockersAt, heightAt, inRect, readInteraction, residenceWorld, restingWalk, stairPoint, stepResidence, walkRoute, type Box, type Place, type ResidenceInteraction, type WalkState} from '../src/worlds/residences/residence-walk';

// Continuous navigation through every founding residence, walked with the Sanctuary's own integrator
// (stepLocomotion, 30 Hz) on the interaction data read back from each exported GLB, not from the generator.
type Concept = {id: string; trees: number[][]; entry: number[]; stair?: unknown};
const houses = (CONCEPTS as Concept[]).map((c) => {
  const ix = readInteraction(parseGlb(writeGlb(c, 0).bytes).json) as ResidenceInteraction;
  return {c, ix, w: residenceWorld(ix)};
});
const at = (v: number[], level = 0): Place => ({level, p: {x: v[0], z: v[2]}});
const touches = (b: Box, x: number, z: number, r = PLAYER_RADIUS - 0.01) => x > b.min[0] - r && x < b.max[0] + r && z > b.min[2] - r && z < b.max[2] + r;

/** Walks a tour and checks every frame: inside the site or on a floor, never inside a blocker at its height. */
function tour(h: typeof houses[number], stops: [string, Place][]) {
  let state: WalkState = restingWalk({level: 0, p: {x: h.ix.markers.exit[0], z: h.ix.site.z1 - 1}});
  const log: {stop: string; arrived: boolean; trace: {level: number; x: number; y: number; z: number}[]}[] = [];
  for (const [stop, to] of stops) {
    const r = walkRoute(h.w, state, to, {seconds: 120});
    log.push({stop, arrived: r.arrived, trace: r.trace});
    state = r.state;
  }
  return log;
}
function stopsFor(ix: ResidenceInteraction): [string, Place][] {
  const d = ix.doors[0];
  return [['entry marker', at(ix.markers.entry)], ['through the front door', {level: 0, p: {x: d.position[0] - d.normal[0] * 1.2, z: d.position[2] - d.normal[1] * 1.2}}],
    ...ix.rooms.map((r): [string, Place] => [r.name, at(r.spot as number[], r.level)]),
    ['exit portal', at(ix.markers.exit)], ['return inside', at(ix.markers.insideSpawn)], ['exit again', at(ix.markers.exit)]];
}

describe('walkable founding residences', () => {
  it('every house has rooms with a standing spot, and every room is a stop on the tour', () => {
    for (const {c, ix} of houses) {
      expect(ix.rooms.length, c.id).toBeGreaterThanOrEqual(2);
      for (const r of ix.rooms) expect(r.spot, `${c.id} ${r.name}`).not.toBeNull();
    }
  });

  for (const h of houses) it(`${h.c.id}: approach, arrival, front door, every room, exit and return`, () => {
    const log = tour(h, stopsFor(h.ix));
    expect(log.filter((s) => !s.arrived).map((s) => s.stop), h.c.id).toEqual([]);
    const all = log.flatMap((s) => s.trace);
    // Floor collision: never inside a wall, glass, furniture, tree or rail at the walker's own height.
    const hits = all.filter((q) => blockersAt(h.ix, h.ix.levels[q.level].y).some((b) => touches(b, q.x, q.z))).slice(0, 3);
    expect(hits, h.c.id).toEqual([]);
    // Upstairs the walker stands on a floor rectangle or on the stair, never on air.
    const upstairs = all.filter((q) => q.level > 0), floors = h.ix.levels[1]?.floors ?? [];
    expect(upstairs.filter((q) => !floors.some((f) => inRect(f, q, 0.01)) && !h.ix.stairs.some((s) => inRect(s.rect, q, 0.01))).slice(0, 3), h.c.id).toEqual([]);
    expect(all.every((q) => inRect(h.ix.site, q)), h.c.id).toBe(true);
    // The front door is actually walked through: the trace passes within its opening.
    const d = h.ix.doors[0];
    expect(all.some((q) => q.level === 0 && Math.hypot(q.x - d.position[0], q.z - d.position[2]) < d.width / 2), `${h.c.id} front door`).toBe(true);
  });

  it('guided tours still arrive when running on a slow renderer (5 fps frames, as on CI SwiftShader)', () => {
    for (const h of houses) {
      let state = restingWalk({level: 0, p: {x: h.ix.markers.exit[0], z: h.ix.site.z1 - 1}});
      for (const [stop, to] of stopsFor(h.ix)) {
        const r = walkRoute(h.w, state, to, {seconds: 120, run: true, dt: 0.2});
        expect(r.arrived, `${h.c.id} ${stop}`).toBe(true);
        state = r.state;
      }
    }
  });

  it('every doorway can be walked through in both directions on its own floor', () => {
    for (const h of houses) for (const d of h.ix.doors) {
      const [x, , z] = d.position, [nx, nz] = d.normal;
      const out = {level: d.level, p: {x: x + nx * 1.1, z: z + nz * 1.1}}, inn = {level: d.level, p: {x: x - nx * 1.1, z: z - nz * 1.1}};
      for (const [a, b] of [[out, inn], [inn, out]]) {
        const r = walkRoute(h.w, restingWalk(a), b, {seconds: 60});
        expect(r.arrived, `${h.c.id} ${d.name}`).toBe(true);
        expect(r.trace.some((q) => Math.hypot(q.x - x, q.z - z) < 0.45), `${h.c.id} ${d.name} crossed`).toBe(true);
      }
    }
  });

  it('stairs: three houses climb to an upper floor with 2 m headroom, comfortable risers and no teleport', () => {
    const withStairs = houses.filter((h) => h.ix.stairs.length);
    expect(withStairs.map((h) => h.c.id)).toEqual(['residence-04-hillside-terraces', 'residence-06-stone-tower', 'residence-10-timber-loft']);
    for (const h of withStairs) {
      const s = h.ix.stairs[0];
      expect(s.riser, h.c.id).toBeLessThanOrEqual(0.18);
      expect(s.going, h.c.id).toBeGreaterThanOrEqual(0.24);
      expect(2 * s.riser + s.going, h.c.id).toBeGreaterThan(0.55);
      expect(2 * s.riser + s.going, h.c.id).toBeLessThan(0.7);
      // Headroom: along the centre line nothing hangs lower than 2.0 m above the nosings within the body's reach.
      for (let t = 0; t <= 1.0001; t += 0.02) {
        const p = stairPoint(s, t), y = s.bottom[1] + (s.top[1] - s.bottom[1]) * t;
        const low = [...h.ix.colliders, ...h.ix.obstacles].filter((b) => b.min[1] > y + BODY.step && b.min[1] < y + BODY.headroom && touches(b, p.x, p.z)); // overhead only
        expect(low.map((b) => b.kind), `${h.c.id} headroom at t=${t.toFixed(2)}`).toEqual([]);
      }
      // Up from the front door to the upper floor and back down, with the real walker.
      const upper = h.ix.rooms.find((r) => r.level === 1)!, d = h.ix.doors[0];
      const inside = {level: 0, p: {x: d.position[0] - d.normal[0] * 1.2, z: d.position[2] - d.normal[1] * 1.2}};
      const up = walkRoute(h.w, restingWalk(inside), at(upper.spot as number[], 1), {seconds: 120});
      expect(up.arrived, `${h.c.id} up`).toBe(true);
      const ys = up.trace.map((q) => q.y);
      expect(Math.max(...ys), h.c.id).toBeCloseTo(s.top[1], 1);
      // Height changes smoothly: no frame jumps more than a riser and a half (no falls, no teleports).
      for (let i = 1; i < up.trace.length; i++) expect(Math.abs(up.trace[i].y - up.trace[i - 1].y), `${h.c.id} frame ${i}`).toBeLessThan(s.riser * 1.5);
      const down = walkRoute(h.w, up.state, inside, {seconds: 120});
      expect(down.arrived, `${h.c.id} down`).toBe(true);
      expect(down.trace.at(-1)!.level).toBe(0);
    }
  });

  it('upper floors are closed: walking straight off a stairwell edge or a balcony is stopped at the edge', () => {
    for (const h of houses.filter((q) => q.ix.stairs.length)) {
      const upper = h.ix.rooms.find((r) => r.level === 1)!;
      for (const dir of [{x: 1, z: 0}, {x: -1, z: 0}, {x: 0, z: 1}, {x: 0, z: -1}]) {
        let state = restingWalk(at(upper.spot as number[], 1));
        for (let i = 0; i < 30 * 20; i++) state = stepResidence(h.w, state, {...dir, run: true}, 1 / 30);
        const p = state.loco.position, floors = h.ix.levels[1].floors ?? [];
        expect(state.level === 0 || floors.some((f) => inRect(f, p, 0.01)) || h.ix.stairs.some((s) => inRect(s.rect, p)), `${h.c.id} ${JSON.stringify(dir)}`).toBe(true);
        expect(heightAt(h.ix, state.level, p), `${h.c.id} on a floor`).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('Oak Court keeps its central oak: the straight walk to the door is blocked by the trunk, the walked route parts around it', () => {
    const h = houses.find((q) => q.c.id === 'residence-01-oak-court')!;
    const tree = h.ix.obstacles.find((b) => b.kind === 'tree' && Math.abs((b.min[0] + b.max[0]) / 2) < 1)!;
    expect(tree, 'the central oak is still there').toBeTruthy();
    const e = h.ix.markers.entry, d = h.ix.doors[0], inside = {x: d.position[0], z: d.position[2] - 1.2};
    expect(clearLine(h.w.floors[0], {x: e[0], z: e[2]}, inside)).toBe(false); // the conflict, as recorded in V29
    const r = walkRoute(h.w, restingWalk(at(e)), {level: 0, p: inside});
    expect(r.arrived).toBe(true);
    const tx = (tree.min[0] + tree.max[0]) / 2, tz = (tree.min[2] + tree.max[2]) / 2;
    expect(Math.min(...r.trace.map((q) => Math.hypot(q.x - tx, q.z - tz)))).toBeGreaterThan((tree.max[0] - tree.min[0]) / 2 + PLAYER_RADIUS - 0.02);
  });

  it('both levels of detail carry the same navigation data', () => {
    for (const {c, ix} of houses) {
      const lod1 = readInteraction(parseGlb(writeGlb(c, 1).bytes).json)!;
      expect(lod1, c.id).toEqual(ix);
    }
  });
});

