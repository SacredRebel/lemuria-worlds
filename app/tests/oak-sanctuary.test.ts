import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {beforeAll, describe, expect, it} from 'vitest';
// @ts-expect-error plain JavaScript generator without type declarations
import {OAK_COMMIT, OAK_ID} from '../scripts/assets/oak-sanctuary-generator.mjs';
// @ts-expect-error plain JavaScript module without type declarations
import {simplify} from '../scripts/assets/mesh-simplify.mjs';
import {doorways, doorMoves, waysOut} from '../src/game/place-interactions';
import {estatePath, resolveEstate} from '../src/worlds/estates/estate-links';
import {heightAt, readInteraction, residenceWorld, restingWalk, roomAt, startGuide, stepGuided, stepResidence, walkRoute, type ResidenceInteraction, type ResidenceWorld} from '../src/worlds/residences/residence-walk';
import {canWalk, type SanctuaryManifest} from '../src/worlds/sanctuary/sanctuary';

// The built model (npm run assets): the walk is tested on the file a player loads.
const file = (name: string) => readFileSync(new URL('../../assets/export/worlds/estates/' + name, import.meta.url));
let json: {asset: {extras: Record<string, unknown>}; nodes: {extras?: Record<string, unknown>}[]}, ix: ResidenceInteraction, w: ResidenceWorld;
beforeAll(() => { const g = file(OAK_ID + '.glb'); json = JSON.parse(g.subarray(20, 20 + g.readUInt32LE(12)).toString('utf8')); ix = readInteraction(json)!; w = residenceWorld(ix); });
const gate = () => ({x: ix.markers.exit[0], z: ix.site.z1 - 1.2});

describe('Oak Sanctuary', () => {
  it('is built from the published source, unchanged', () => {
    expect(createHash('sha256').update(readFileSync(new URL('../../assets/source/oak/build_oak_v34.py', import.meta.url))).digest('hex')).toBe('f776d2957ebe2d40cce03c5883b71a590f4661183fdd86cb1856f74e29a4ac04');
    expect(json.asset.extras.source).toMatchObject({commit: OAK_COMMIT, revision: 'V42-A 0.4'});
  });
  it('walks from the gate, through the front door, to all 27 rooms on two floors and the pond terrace', () => {
    expect(ix.rooms.filter((r) => r.level === 0 && r.use !== 'terrace').length).toBe(16);
    expect(ix.rooms.filter((r) => r.level === 1).length).toBe(11);
    expect(new Set(ix.rooms.map((r) => r.name)).size).toBe(28);
    const missed: string[] = []; let state = restingWalk({level: 0, p: gate()});
    for (const r of [...ix.rooms, ix.rooms[0]]) {
      if (!r.spot) { missed.push(r.name + ': no clear standing spot'); continue; }
      const walk = walkRoute(w, state, {level: r.level, p: {x: r.spot[0], z: r.spot[2]}}, {seconds: 240, run: true});
      if (!walk.arrived) { missed.push(r.name + (walk.planned ? ': stopped on the way' : ': no route')); continue; }
      const at = roomAt(ix, r.level, walk.state.loco.position)?.name; if (at !== r.name) missed.push(r.name + ': ended in ' + at);
      state = walk.state;
    }
    expect(missed).toEqual([]);
  });
  it('climbs the curved stair without a jump', () => {
    const up = ix.rooms.find((r) => r.level === 1 && r.name.startsWith('Gallery'))!, walk = walkRoute(w, restingWalk({level: 0, p: gate()}), {level: 1, p: {x: up.spot![0], z: up.spot![2]}}, {seconds: 240});
    expect(walk.arrived).toBe(true);
    const ys = walk.trace.map((q) => q.y); expect(Math.max(...ys.slice(1).map((y, i) => Math.abs(y - ys[i])))).toBeLessThan(0.12);
    expect(ys.at(-1)! - ys[0]).toBeCloseTo(3.5, 2);
  });
  it('is solid: nobody walks into the pond, off the upper floor or through a wall into a room', () => {
    const terrace = ix.rooms.find((r) => r.use === 'terrace')!;
    for (let z = terrace.spot![2]; z > ix.site.z0; z -= 0.25) if (!canWalk(w.floors[0], {x: terrace.spot![0], z})) { expect(canWalk(w.floors[0], {x: terrace.spot![0], z: z - 3})).toBe(false); break; }
    // From the gate with every doorway shut, no room can be entered: the walls have no gaps but the doors.
    const shut: SanctuaryManifest = {...w.floors[0], colliders: [...w.floors[0].colliders, ...ix.doors.filter((d) => d.level === 0 && d.interaction !== 'pass').map((d) => ({kind: 'box' as const, x: d.position[0], z: d.position[2], w: 1.7, d: 1.7}))]};
    const seen = new Set<string>(), key = (i: number, k: number) => i + ',' + k, at = (i: number, k: number) => ({x: i * 0.25, z: k * 0.25}), q: [number, number][] = [[Math.round(gate().x * 4), Math.round(gate().z * 4)]], entered = new Set<string>();
    while (q.length) { const [i, k] = q.pop()!; if (seen.has(key(i, k)) || !canWalk(shut, at(i, k))) continue; seen.add(key(i, k)); const r = roomAt(ix, 0, at(i, k)); if (r && r.use !== 'terrace') entered.add(r.name); q.push([i + 1, k], [i - 1, k], [i, k + 1], [i, k - 1]); }
    expect(seen.size).toBeGreaterThan(5000); expect([...entered]).toEqual([]);
    // Upstairs, the air over the great room is not floor.
    const great = ix.rooms.find((r) => r.name === 'Great room')!; expect(canWalk(w.floors[1], {x: great.spot![0], z: great.spot![2]})).toBe(false);
    expect(heightAt(ix, 0, gate())).toBeCloseTo(ix.levels[0].y, 5);
  });
  it('names its doors apart, hangs none over the oak pivot door, and offers ways out', () => {
    expect(new Set(ix.doors.map((d) => d.name)).size).toBe(ix.doors.length); expect(ix.doors.length).toBe(28);
    expect(doorMoves(ix.doors[0])).toBe(false);
    expect(doorways(ix)[0].label).toBe('Front door to the Entry hall and gallery');
    expect(waysOut(ix, {level: 0, x: 0, z: 0}).length).toBe(2);
  });
  it('is on the estates page at its true size and says plainly what it is', () => {
    const m = JSON.parse(file('manifest.json').toString('utf8')), oak = m.assets.find((a: {id: string}) => a.id === OAK_ID);
    expect(oak.floors).toBe(2); expect(Math.round(oak.area * 10.7639)).toBe(12002);
    expect(resolveEstate(new URLSearchParams(estatePath(OAK_ID).split('?')[1]).get('estate'), m.assets.map((a: {id: string}) => a.id))).toBe('oak-sanctuary');
    expect(json.asset.extras.status).toMatch(/not surveyed, engineered or entitled/); expect(json.asset.extras.look).toMatch(/not the R10 Blender file/);
  });
});

describe('the round body and the simplifier', () => {
  const room = (round: boolean, colliders: SanctuaryManifest['colliders']) => ({bounds: {minX: -9, maxX: 9, minZ: -9, maxZ: 9}, colliders, ...(round ? {round} : {})} as SanctuaryManifest);
  it('lets a round body pass a corner that stops a square one, and is the same either way of looking up', () => {
    const box = [{kind: 'box' as const, x: 1, z: 1, w: 1, d: 1}], p = {x: 0.22, z: 0.22};
    expect(canWalk(room(false, box), p)).toBe(false); expect(canWalk(room(true, box), p)).toBe(true); expect(canWalk(room(true, box), {x: 0.22, z: 1})).toBe(false);
    const many = Array.from({length: 900}, (_, i) => ({kind: 'box' as const, x: (i * 37 % 160) / 10 - 8, z: (i * 91 % 160) / 10 - 8, w: 0.05 + (i % 5) / 10, d: 0.05 + (i % 7) / 10})), few = many.map((_, i) => room(true, many.slice(i - i % 300, i - i % 300 + 300))).filter((_, i) => i % 300 === 0);
    for (let i = 0; i < 2000; i++) { const q = {x: (i * 53 % 180) / 10 - 9, z: (i * 29 % 180) / 10 - 9}; expect(canWalk(room(true, many), q)).toBe(few.every((m) => canWalk(m, q))); }
  });
  it('empties a flat sheet, keeps a cube, and keeps a sphere within tolerance', () => {
    const P: number[] = [], F: number[] = [], N = 12; for (let i = 0; i <= N; i++) for (let k = 0; k <= N; k++) P.push(i, k, 0); for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { const a = i * (N + 1) + k; F.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
    expect(simplify(P, F, 0.001).F.length / 3).toBeLessThanOrEqual(4);
    const S: number[] = [], G: number[] = [], M = 40; for (let i = 0; i <= M; i++) for (let k = 0; k < M; k++) { const a = i / M * Math.PI, b = k / M * 2 * Math.PI; S.push(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)); }
    for (let i = 0; i < M; i++) for (let k = 0; k < M; k++) { const a = i * M + k, b = i * M + (k + 1) % M; G.push(a, a + M, b, b, a + M, b + M); }
    const s = simplify(S, G, 0.02); expect(s.F.length).toBeLessThan(G.length / 2);
    for (let t = 0; t < s.F.length; t += 3) { const c = [0, 1, 2].map((q) => (s.P[s.F[t] * 3 + q] + s.P[s.F[t + 1] * 3 + q] + s.P[s.F[t + 2] * 3 + q]) / 3); expect(Math.hypot(...c)).toBeGreaterThan(0.93); }
  });
});

describe('walking Oak as a browser does, with uneven frames', () => {
  // GitHub's tour once stopped here: the body coasted to rest against the sofa, where no route could begin, and every later walk was refused.
  it('never strands the visitor: 12 visits, rooms in any order, frames from 4 to 60 a second, coasting to a stop each time', () => {
    let seed = 1; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }, lost: string[] = [];
    for (let visit = 0; visit < 12; visit++) {
      seed = visit * 7919 + 3; const dt = () => [0.25, 0.2 + 0.05 * rnd(), 0.016 + 0.234 * rnd()][visit % 3]; let s = restingWalk({level: 0, p: gate()});
      for (const r of [...ix.rooms].sort(() => rnd() - 0.5)) {
        let guide = startGuide(w, s, {level: r.level, p: {x: r.spot![0], z: r.spot![2]}}); if (!guide) { lost.push(`visit ${visit}: no way to ${r.name}`); break; }
        for (let t = 0; t < 60 && guide.legs.length;) { const d = dt(), q = stepGuided(w, s, guide, true, d); s = q.state; guide = q.guide; t += d; }
        for (let i = 0; i < 8; i++) s = stepResidence(w, s, {x: 0, z: 0, run: true}, dt());
        if (s.level !== r.level || Math.hypot(s.loco.position.x - r.spot![0], s.loco.position.z - r.spot![2]) > 1) { lost.push(`visit ${visit}: stuck on the way to ${r.name}`); break; }
      }
    }
    expect(lost).toEqual([]);
  }, 60000);
});
