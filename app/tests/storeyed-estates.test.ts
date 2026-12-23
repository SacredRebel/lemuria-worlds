import {describe, expect, it} from 'vitest';
import canon from '../../assets/canon.v1.json';
import source from '../../assets/source/l61/storeyed-estates.json';
// @ts-expect-error plain JavaScript generator without type declarations
import {closed, compileStoreyed, STOREYED} from '../scripts/assets/storeyed-estate-generator.mjs';
// @ts-expect-error plain JavaScript module without type declarations
import {auditGlb} from '../scripts/assets/glb-audit.mjs';
import {squareFeet} from '../src/worlds/estates/estate-links';
import {planRoute, readInteraction, residenceWorld, restingWalk, roomAt, walkRoute, type ResidenceInteraction} from '../src/worlds/residences/residence-walk';
import {canWalk} from '../src/worlds/sanctuary/sanctuary';

type Estate = (typeof source)['buildings'][number];
const all = STOREYED as Estate[], bytesOf = (b: Estate, lod = 0) => compileStoreyed(b, lod).bytes as Uint8Array;
const interaction = (b: Estate): ResidenceInteraction => { const g = bytesOf(b), n = new DataView(g.buffer).getUint32(12, true); return readInteraction(JSON.parse(new TextDecoder().decode(g.subarray(20, 20 + n))))!; };
const named = (s: string) => all.find((b) => b.as === 'estate-' + s)!;

describe('founding estates with two levels or a curved plan', () => {
  it('are the four the one-level compiler left out, at their drawn sizes', () => {
    expect(all.map((b) => [b.as, squareFeet(b.area)])).toEqual([['estate-crystal-light-residence', 6448], ['estate-earth-sanctuary', 5264], ['estate-forest-sanctuary', 6910], ['estate-mountain-panorama', 7268]]);
    for (const b of all) expect(Math.abs(b.rooms.reduce((a, r) => a + r.area, 0) - b.area), b.name).toBeLessThan(0.1);
  });
  for (const b of all) it(`${b.name}: from the gate to every room on every level and back out, without a jump in height`, () => {
    const ix = interaction(b), w = residenceWorld(ix), [ex, , ez] = ix.markers.entry, gate = {level: 0, p: {x: ex, z: ez}}, missed: string[] = [];
    expect(canWalk(w.floors[0], gate.p), 'arrival is clear').toBe(true);
    expect(new Set(ix.rooms.map((r) => r.name)).size).toBe(ix.rooms.length);
    let state = restingWalk(gate);
    for (const r of [...ix.rooms, null]) {
      if (r && !r.spot) { missed.push(r.name + ': no clear standing spot'); continue; }
      const to = r ? {level: r.level, p: {x: r.spot![0], z: r.spot![2]}} : gate, walk = walkRoute(w, state, to, {seconds: 300, run: true}), name = r?.name ?? 'the gate';
      if (!walk.arrived) { missed.push(name + (walk.planned ? ': stopped on the way' : ': no route')); continue; }
      const at = roomAt(ix, to.level, walk.state.loco.position)?.name; if (r && at !== name) missed.push(`${name}: ended in ${at}`);
      walk.trace.forEach((q, i) => { if (i && Math.abs(q.y - walk.trace[i - 1].y) > 0.2) missed.push(`${name}: jumped ${(q.y - walk.trace[i - 1].y).toFixed(2)} m`); });
      state = walk.state;
    }
    expect(missed).toEqual([]);
  });
  it('climbs a stair with a landing as two flights, in both directions', () => {
    const ix = interaction(named('mountain-panorama')), w = residenceWorld(ix), up = ix.rooms.find((r) => r.level === 1 && r.spot)!, gate = {level: 0, p: {x: ix.markers.entry[0], z: ix.markers.entry[2]}}, top = {level: 1, p: {x: up.spot![0], z: up.spot![2]}};
    expect(planRoute(w, gate, top)!.map((l) => l.level)).toEqual([0, 2, 1]);
    expect(planRoute(w, top, gate)!.map((l) => l.level)).toEqual([1, 2, 0]);
  });
  it('walks past the foot of a stair to a room on the same floor, and does not get carried up it', () => {
    const ix = interaction(named('mountain-panorama')), w = residenceWorld(ix), hall = ix.rooms.find((r) => r.name.startsWith('Stair and lift hall'))!, goal = {level: 0, p: {x: hall.spot![0], z: hall.spot![2]}};
    let tried = 0; const lost: string[] = [];
    for (let x = -4.4; x < -3.7; x += 0.1) for (let z = 18; z < 19; z += 0.1) {
      if (!canWalk(w.floors[0], {x, z})) continue;
      const walk = walkRoute(w, restingWalk({level: 0, p: {x, z}}), goal, {dt: 1 / 60, seconds: 20, run: true}); tried++;
      if (!walk.arrived || walk.trace.some((q) => q.level !== 0)) lost.push(`${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
    expect(tried).toBeGreaterThan(30); expect(lost).toEqual([]);
  });
  it('offers no room whose stair is an undecided design, and says so', () => {
    const b = named('forest-sanctuary'), shut = closed(b) as string[], r = compileStoreyed(b, 0);
    expect(shut).toEqual(['FS-STAIR3-U', 'FS-WSTU', 'FS-VOID3', 'FS-STAIR2-U', 'FS-GS2', 'FS-GS2B', 'FS-VOID4']);
    expect(interaction(b).rooms.some((q) => shut.includes((q as unknown as {code: string}).code))).toBe(false);
    expect(interaction(b).stairs.map((s) => s.name)).toEqual(['FS-STAIR:F1', 'FS-STAIR:F2']);
    expect(r.summary.idea).toContain('L61-D21');
    for (const q of all.filter((v) => v !== b)) expect(closed(q), q.name).toEqual([]);
  });
  it('has solid outer walls on the ground floor, curved ones too', () => {
    for (const b of all) { const w = residenceWorld(interaction(b)); let checked = 0;
      for (const q of b.walls.filter((v) => v.type === 'exterior' && v.level === 0)) for (const t of [0.2, 0.5, 0.8]) { const x = q.a[0] + (q.b[0] - q.a[0]) * t, y = q.a[1] + (q.b[1] - q.a[1]) * t; if (b.openings.some((o) => o.type === 'door' && o.level === 0 && Math.hypot(o.at[0] - x, o.at[1] - y) < o.w / 2 + 0.5)) continue; expect(canWalk(w.floors[0], {x, z: -y}), `${b.name} ${x},${y}`).toBe(false); checked++; }
      expect(checked, b.name).toBeGreaterThan(20); }
  });
  it('fits its budgets, is deterministic, registered, and never called placed or approved', () => {
    const g = canon.groups.find((q) => q.id === 'founding-estates-storeyed')!;
    expect([...g.files].sort()).toEqual(all.map((b) => b.as).sort());
    for (const b of all) for (const lod of [0, 1]) { const x = bytesOf(b, lod), r = auditGlb(x, canon.budgets[lod ? 'storeyed-lod1' : 'storeyed-lod0']); expect(r.errors, b.name + lod).toEqual([]); expect(Buffer.from(x).equals(Buffer.from(bytesOf(b, lod)))).toBe(true); }
    expect(source.status).toMatch(/not surveyed, engineered, approved, placed or entitled/);
  });
  it('marks the furniture that is not in the drawings', () => { expect(all.flatMap((b) => (b.furniture as {added?: string; room: string}[]).filter((f) => f.added).map((f) => f.room))).toEqual(['CL-DIN', 'CL-KIT', 'FS-DIN']); });
});
