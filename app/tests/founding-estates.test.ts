import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import canon from '../../assets/canon.v1.json';
import source from '../../assets/source/l61/founding-estates.json';
// @ts-expect-error plain JavaScript generator without type declarations
import {compileEstate, ESTATES, ESTATES_LEFT} from '../scripts/assets/founding-estate-generator.mjs';
// @ts-expect-error plain JavaScript generator without type declarations
import {outline} from '../scripts/assets/drawn-building-generator.mjs';
import {estatePath, estateShort, resolveEstate, squareFeet} from '../src/worlds/estates/estate-links';
import {readInteraction, residenceWorld, restingWalk, roomAt, walkRoute, type ResidenceInteraction} from '../src/worlds/residences/residence-walk';
import {canWalk} from '../src/worlds/sanctuary/sanctuary';

type Estate = (typeof source)['buildings'][number];
const all = ESTATES as Estate[], bytesOf = (b: Estate, lod = 0) => compileEstate(b, lod).bytes as Uint8Array;
const interaction = (b: Estate): ResidenceInteraction => { const g = bytesOf(b), n = new DataView(g.buffer).getUint32(12, true); return readInteraction(JSON.parse(new TextDecoder().decode(g.subarray(20, 20 + n))))!; };

describe('founding estates compiled from the L60 and L61 drawings', () => {
  it('covers five of the nine drawn estates and says why the others wait', () => {
    expect(all.map((b) => b.as)).toEqual(['estate-aqua-sanctuary', 'estate-golden-solar-estate', 'estate-lemuria-signature-estate', 'estate-regenerative-garden-estate', 'estate-sacred-geometry-estate']);
    expect(ESTATES_LEFT.length).toBe(4);
    for (const s of ESTATES_LEFT as {name: string; reason: string}[]) expect(s.reason.length, s.name).toBeGreaterThan(10);
  });
  for (const b of all) it(`${b.name}: walk in at the front door and reach every room`, () => {
    const ix = interaction(b), w = residenceWorld(ix), [ex, , ez] = ix.markers.entry, missed: string[] = [];
    expect(canWalk(w.floors[0], {x: ex, z: ez}), 'arrival is clear').toBe(true);
    expect(ix.rooms.length).toBe(b.floor.rooms.length);
    expect(new Set(ix.rooms.map((r) => r.name)).size).toBe(ix.rooms.length);
    let state = restingWalk({level: 0, p: {x: ex, z: ez}});
    for (const r of ix.rooms) {
      if (!r.spot) { missed.push(r.name + ': no clear standing spot'); continue; }
      const walk = walkRoute(w, state, {level: 0, p: {x: r.spot[0], z: r.spot[2]}}, {seconds: 240, run: true});
      if (!walk.arrived) { missed.push(r.name + (walk.planned ? ': stopped on the way' : ': no route')); continue; }
      const at = roomAt(ix, 0, walk.state.loco.position)?.name; if (at !== r.name) missed.push(r.name + ': ended in ' + at);
      state = walk.state;
    }
    expect(missed).toEqual([]);
  });
  it('keeps the drawn sizes: large homes, with their drawn areas', () => {
    for (const b of all) { const sum = b.floor.rooms.reduce((a, r) => a + r.area, 0); expect(Math.abs(sum - b.area), b.name).toBeLessThan(0.1); expect(squareFeet(b.area)).toBeGreaterThan(5700); }
    expect(squareFeet(all.find((b) => b.as === 'estate-lemuria-signature-estate')!.area)).toBe(8431);
  });
  it('has solid walls: nobody passes an outer wall away from its doors', () => {
    for (const b of all) { const ix = interaction(b), w = residenceWorld(ix); let checked = 0;
      for (const q of b.walls.filter((v) => v.type === 'exterior')) for (const t of [0.2, 0.5, 0.8]) { const x = q.a[0] + (q.b[0] - q.a[0]) * t, y = q.a[1] + (q.b[1] - q.a[1]) * t; if (b.openings.some((o) => o.type === 'door' && Math.hypot(o.at[0] - x, o.at[1] - y) < o.w / 2 + 0.3)) continue; expect(canWalk(w.floors[0], {x, z: -y}), `${b.name} ${x},${y}`).toBe(false); checked++; }
      expect(checked, b.name).toBeGreaterThan(30); }
  });
  it('nobody stands in a pool', () => { for (const b of all) { const w = residenceWorld(interaction(b)); for (const f of b.furniture.filter((q) => q.kind === 'pool')) expect(canWalk(w.floors[0], {x: (f.bb[0] + f.bb[2]) / 2, z: -(f.bb[1] + f.bb[3]) / 2}), b.name).toBe(false); } });
  it('is deterministic, registered, and never called placed or approved', () => {
    expect(Buffer.from(bytesOf(all[0])).equals(Buffer.from(bytesOf(all[0])))).toBe(true);
    expect(canon.groups.filter((g) => g.id === 'founding-estates').flatMap((g) => g.files).sort()).toEqual(all.map((b) => b.as).sort());
    expect(source.status).toMatch(/not surveyed, engineered, approved, placed or entitled/);
    expect(readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')).toContain('path="/worlds/estates"');
  });
  it('links each estate by a stable address and refuses unknown ones', () => {
    const ids = all.map((b) => b.as); for (const id of ids) expect(resolveEstate(new URLSearchParams(estatePath(id).split('?')[1]).get('estate'), ids)).toBe(estateShort(id));
    for (const bad of [null, '', 'nowhere', '<script>', 'x'.repeat(200)]) expect(resolveEstate(bad, ids)).toBe(null);
  });
});

describe('the shell above the walls', () => {
  it('fills an outline exactly, saw-teeth included', () => {
    const area = (t: number[][][]) => t.reduce((a, [p, q, s]) => a + Math.abs((q[0] - p[0]) * (s[2] - p[2]) - (q[2] - p[2]) * (s[0] - p[0])) / 2, 0);
    expect(area(outline([[0, 0, 0], [4, 0, 0], [4, 0, 2], [2, 0, 0.5], [0, 0, 2]]))).toBeCloseTo(5, 6);
    for (const b of all) for (const f of [...b.faces, ...b.closures]) { const xs = new Set(f.pts.map((p) => p[0])), pts = xs.size > 1 && new Set(f.pts.map((p) => p[2])).size > 1 && new Set(f.pts.map((p) => p[1])).size === 1 ? f.pts : null; if (!pts) continue; let s = 0; pts.forEach((p, i) => { const n = pts[(i + 1) % pts.length]; s += p[0] * n[2] - n[0] * p[2]; }); expect(area(outline(pts)), b.name).toBeCloseTo(Math.abs(s) / 2, 3); }
  });
  it('carries every estate\'s drawn closures', () => { for (const b of all) expect(b.closures.length, b.name).toBeGreaterThan(30); });
});
