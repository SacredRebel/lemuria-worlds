import {describe, it, expect} from 'vitest';
// @ts-expect-error plain ES module build script
import {CONCEPTS, writeGlb} from '../scripts/assets/residence-family-generator.mjs';
// @ts-expect-error plain ES module build script
import {parseGlb, materialTriangles} from '../scripts/assets/glb-audit.mjs';
import {BODY, heightAt, readInteraction, residenceWorld, restingWalk, roomAt, walkRoute, type Place, type ResidenceInteraction, type Vec3, type WalkState} from '../src/worlds/residences/residence-walk';
import {chest, chooseView, CUT_HEIGHT, drawn, drawnBox, houseRect, INSIDE_OFFSET, occluder, openYaw, presentationFor, segmentHitsBox, sightBlocked, vinesOver, type ViewChoice} from '../src/worlds/residences/residence-view';

// How each founding residence is framed while it is walked (V32 visual acceptance, PR #31 review of 10 Dec): the
// section cut opens every interior room to the camera, foliage is never cut, and along every guided tour the
// traveller stays in sight of the camera past every triangle still drawn. Geometry is read back from the GLBs.
type Concept = {id: string};
const houses = (CONCEPTS as Concept[]).map((c) => {
  const bytes = writeGlb(c, 0).bytes, ix = readInteraction(parseGlb(bytes).json) as ResidenceInteraction;
  const occ = (materialTriangles(bytes) as {material: string; tris: Float64Array}[]).map((m) => occluder(m.material, m.tris));
  return {c, ix, w: residenceWorld(ix), occ};
});
const byId = (s: string) => houses.find((h) => h.c.id.includes(s))!;
const feetAt = (ix: ResidenceInteraction, level: number, s: number[]): Vec3 => [s[0], heightAt(ix, level, {x: s[0], z: s[2]}), s[2]];
const plus = (f: Vec3, o: Vec3): Vec3 => [f[0] + o[0], f[1] + o[1], f[2] + o[2]];

describe('residence presentation (section cut)', () => {
  it('interior rooms and upper floors are cut just above the door heads, never through the traveller', () => {
    for (const {c, ix} of houses) for (const r of ix.rooms) {
      const v = presentationFor(ix, r.level, r), floor = r.level ? ix.levels[r.level].y : 0.3;
      if (r.use === 'terrace') { expect(v.section, `${c.id} ${r.name}`).toBeNull(); continue; }
      if (r.use === 'court') continue;
      expect(v.section?.y, `${c.id} ${r.name}`).toBeCloseTo(floor + CUT_HEIGHT, 3);
      expect(v.section!.y - floor, 'traveller fits under the cut').toBeGreaterThan(BODY.height + 0.3);
      expect(v.ghostFoliage && v.interior, `${c.id} ${r.name}`).toBe(true);
    }
  });
  it('the cut box holds every wall, and courts keep their trees whole', () => {
    for (const {c, ix} of houses) { const b = houseRect(ix); for (const k of ix.colliders) expect(b.x0 <= k.min[0] && b.x1 >= k.max[0] && b.z0 <= k.min[2] && b.z1 >= k.max[2], c.id).toBe(true); }
    const oak = byId('oak-court'), court = oak.ix.rooms.find((r) => r.use === 'court')!;
    expect(presentationFor(oak.ix, 0, court).section, 'the Oak Court oak is never sectioned').toBeNull();
    const cl = byId('cloister'), walk = cl.ix.rooms.find((r) => r.use === 'court')!, v = presentationFor(cl.ix, 0, walk);
    expect(v.section, 'the cloister walk opens its roofs').not.toBeNull();
    expect(v.ghostFoliage).toBe(false);
    expect(presentationFor(oak.ix, 0, null).section, 'the approach shows the whole house').toBeNull();
  });
  it('upper floors and lofts are cut away from the ground floor', () => {
    for (const id of ['stone-tower', 'timber-loft', 'hillside-terraces']) {
      const h = byId(id), living = h.ix.rooms.find((r) => r.level === 0 && r.use !== 'terrace')!;
      expect(presentationFor(h.ix, 0, living).section!.y, id).toBeLessThan(h.ix.levels[1].y + 1.0);
    }
    const s = {y: 2.65, rect: {x0: -5, x1: 5, z0: -5, z1: 5}};
    expect(drawnBox({min: [0, 0, 0], max: [1, 5, 1]}, s)!.max[1]).toBe(2.65);
    expect(drawnBox({min: [0, 3, 0], max: [1, 5, 1]}, s)).toBeNull();
    expect(drawn(s, [0, 3, 0])).toBe(false);
    expect(drawn(s, [6, 3, 0])).toBe(true);
    expect(segmentHitsBox([0, 0, -2], [0, 0, 2], {min: [-1, -1, -1], max: [1, 1, 1]})).toBe(true);
    expect(segmentHitsBox([0, 3, -2], [0, 3, 2], {min: [-1, -1, -1], max: [1, 1, 1]})).toBe(false);
  });
});

describe('foliage', () => {
  it('pergola vines are ghosted while the traveller stands under them; plain terraces and the Oak Court oak are not', () => {
    for (const {c, ix, occ} of houses) for (const r of ix.rooms.filter((q) => q.use === 'terrace')) expect(vinesOver(occ, r), `${c.id} ${r.name}`).toBe(/pergola/i.test(r.name));
    const oak = byId('oak-court'), court = oak.ix.rooms.find((r) => r.use === 'court')!;
    const v = chooseView(oak.occ, oak.ix, 0, court, feetAt(oak.ix, 0, court.spot as number[]));
    expect(v.clear).toBe(true);
    expect(v.view.ghostFoliage, 'the courtyard oak is seen whole, from under its crown if need be').toBe(false);
  });
});

describe('camera sight at the rooms the review flagged', () => {
  for (const id of ['earth-berm', 'hillside-terraces', 'oak-court', 'timber-loft']) it(`${id} living hall`, () => {
    const h = byId(id), r = h.ix.rooms.find((q) => q.name === 'Living hall')!, feet = feetAt(h.ix, r.level, r.spot as number[]);
    // Before: the fixed camera with no section looked at the roof, the berm, the loft or the oak's crown.
    const before = sightBlocked(h.occ, {section: null, ghostFoliage: false, interior: true}, chest(feet), plus(feet, INSIDE_OFFSET));
    expect(before, `${id} before`).not.toBeNull();
    const v = chooseView(h.occ, h.ix, r.level, r, feet);
    expect(v.clear, id).toBe(true);
    expect(v.step, `${id} needs only the room's own presentation`).toBe(0);
    expect(sightBlocked(h.occ, v.view, chest(feet), plus(feet, v.offset)), id).toBeNull();
  });
});

describe('the angle a traveller ends up with', () => {
  it('does not depend on the way they walked in', () => {
    for (const h of houses) for (const r of h.ix.rooms) {
      const feet = feetAt(h.ix, r.level, r.spot as number[]), fresh = chooseView(h.occ, h.ix, r.level, r, feet);
      for (const camera of [2, 5]) {
        let v: ViewChoice = {...fresh, camera};
        for (let i = 0; i < 12; i++) v = chooseView(h.occ, h.ix, r.level, r, feet, v, 0.1);
        expect(v.camera, `${h.c.id} ${r.name}`).toBe(fresh.camera);
      }
    }
  });
});

describe('camera sight while walking every residence', () => {
  for (const h of houses) it(`${h.c.id}: every room spot and every step of the guided tour keep the traveller in view`, () => {
    for (const r of h.ix.rooms) {
      const feet = feetAt(h.ix, r.level, r.spot as number[]), v = chooseView(h.occ, h.ix, r.level, r, feet);
      expect(v.clear, `${h.c.id} ${r.name}`).toBe(true);
    }
    let state: WalkState = restingWalk({level: 0, p: {x: h.ix.markers.exit[0], z: h.ix.site.z1 - 1}}), prev: ViewChoice | null = null;
    let frames = 0, blocked = 0, flips = 0, lastKey = ''; const where: string[] = [];
    const stops: Place[] = [...h.ix.rooms.map((r) => ({level: r.level, p: {x: r.spot![0], z: r.spot![2]}})), {level: 0, p: {x: h.ix.markers.exit[0], z: h.ix.markers.exit[2]}}];
    for (const to of stops) {
      const run = walkRoute(h.w, state, to, {seconds: 120});
      state = run.state;
      for (let i = 0; i < run.trace.length; i += 3) { // 10 Hz, as the explorer re-chooses
        const q = run.trace[i], feet: Vec3 = [q.x, q.y, q.z], room = roomAt(h.ix, q.level, q);
        prev = chooseView(h.occ, h.ix, q.level, room, feet, prev, 0.1);
        frames++;
        if (!prev.clear) { blocked++; if (where.length < 4) where.push(`${room?.name ?? 'outside'} ${q.x.toFixed(1)},${q.z.toFixed(1)}`); }
        const key = `${prev.step}:${prev.view.section?.y ?? '-'}:${prev.view.ghostFoliage}`;
        if (key !== lastKey) { flips++; lastKey = key; }
      }
    }
    expect(frames).toBeGreaterThan(30);
    expect(blocked, where.join('; ')).toBe(0);
    // The presentation changes when the traveller changes room or floor, not every few steps.
    expect(flips, `${h.c.id} presentation changes`).toBeLessThan(4 * (h.ix.rooms.length + 2));
  });
});

describe('coming into a room', () => {
  it('looks into the room, never at a wall or a window right ahead', () => {
    const whole = {section: null, ghostFoliage: false, interior: false}, close: string[] = [];
    for (const {c, ix, occ} of houses) {
      const solid = occ.map((o) => o.material === 'glass' ? {...o, material: 'pane'} : o);
      for (const r of ix.rooms) {
        if (!r.spot || ['court', 'terrace'].includes(r.use)) continue;
        const f = feetAt(ix, r.level, r.spot), eye: Vec3 = [f[0], f[1] + 1.62, f[2]], yaw = openYaw(occ, eye);
        // Two metres of open floor ahead, or the longest way there is in a very small room.
        if (sightBlocked(solid, whole, eye, [eye[0] - Math.sin(yaw) * 2, eye[1], eye[2] - Math.cos(yaw) * 2])) close.push(c.id + ' ' + r.name);
      }
    }
    expect(close).toEqual([]);
  });
});
