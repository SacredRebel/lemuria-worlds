import {existsSync, readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import canon from '../../assets/canon.v1.json';
import lodge from '../../assets/source/l66/lodge-r1.json';
import recorded from '../../assets/source/l66/l63-wellness.json';
// @ts-expect-error plain JavaScript generator without type declarations
import {COLLECTION, compile} from '../scripts/assets/resort-generator.mjs';
// @ts-expect-error plain JavaScript design file without type declarations
import {KEYS, NEW} from '../scripts/assets/resort-design.mjs';
// @ts-expect-error plain JavaScript design file without type declarations
import {PLACES} from '../scripts/assets/resort-campus.mjs';
import {readInteraction, residenceWorld, restingWalk, roomAt, walkRoute, type ResidenceInteraction} from '../src/worlds/residences/residence-walk';
import {canWalk} from '../src/worlds/sanctuary/sanctuary';
import {JOURNEY, resolveResort, resortPath, resortShort} from '../src/worlds/resort/resort-links';

type Item = {id: string; origin: string; group: string};
type Key = {model: string; buildings: number; keys: number; origin: string};
const all = COLLECTION as Item[], ids = all.map((c) => c.id), made = new Map(all.map((c) => [c.id, compile(c, 0)]));
const ixOf = (id: string): ResidenceInteraction => { const g = made.get(id)!.bytes as Uint8Array, n = new DataView(g.buffer).getUint32(12, true); return readInteraction(JSON.parse(new TextDecoder().decode(g.subarray(20, 20 + n))))!; };

describe('Lemuria World Resort', () => {
  for (const c of all) it(`${c.id}: from the arrival point into every room and back out`, () => {
    const ix = ixOf(c.id), w = residenceWorld(ix), [ex, , ez] = ix.markers.entry, missed: string[] = [];
    expect(canWalk(w.floors[0], {x: ex, z: ez})).toBe(true);
    expect(new Set(ix.rooms.map((r) => r.name)).size).toBe(ix.rooms.length);
    let state = restingWalk({level: 0, p: {x: ex, z: ez}});
    for (const r of ix.rooms) {
      if (!r.spot) { missed.push(r.name + ': no standing place'); continue; }
      const walk = walkRoute(w, state, {level: r.level, p: {x: r.spot[0], z: r.spot[2]}}, {seconds: 400, run: true});
      if (!walk.arrived) { missed.push(r.name); continue; }
      if (roomAt(ix, r.level, walk.state.loco.position)?.name !== r.name) missed.push(r.name + ': ended elsewhere');
      state = walk.state;
    }
    if (!walkRoute(w, state, {level: 0, p: {x: ex, z: ez}}, {seconds: 400, run: true}).arrived) missed.push('back outside');
    expect(missed).toEqual([]);
  }, 60000);
  it('has the 100 rooms the founding proposal names, and says which are original', () => {
    const keys = KEYS as Key[];
    expect(keys.reduce((a, k) => a + k.keys, 0)).toBe(100);
    expect(keys.filter((k) => k.origin === 'original').reduce((a, k) => a + k.keys, 0)).toBe(48);
    for (const k of keys) expect((PLACES as [string][]).filter(([id]) => id === k.model).length, k.model).toBe(k.buildings);
    expect(ixOf('resort-retreat-lodge').rooms.filter((r) => /^Key \d+, bedroom$/.test(r.name)).length).toBe(24);
    expect(ixOf('resort-garden-suites').rooms.filter((r) => /bedroom$/.test(r.name)).length).toBe(8);
    expect(ixOf('l63-wr-05-guest-lodge-of-three-courts').rooms.filter((r) => /guest room/.test(r.name)).length).toBe(12);
  });
  it('keeps the originals as they were drawn', () => {
    expect(lodge.envelope).toMatchObject({W: 54, D: 16, storey: 3.4});
    expect(recorded.buildings.map((b) => b.concept)).toEqual(['L63-WR-01', 'L63-WR-02', 'L63-WR-05', 'L63-WR-06']);
    expect(all.filter((c) => c.origin === 'original').length).toBe(5);
    expect(all.filter((c) => c.origin === 'new').length).toBe((NEW as unknown[]).length);
  });
  it('makes no health claim and never calls itself placed or approved', () => {
    for (const c of all) { const text = JSON.stringify(made.get(c.id)!.summary); expect(text, c.id).not.toMatch(/\b(cures?|treats?|therap(y|eutic)|detox|clinical|proven|heals)\b/i); }
    for (const j of JOURNEY) expect(j.text).not.toMatch(/\b(cures?|treats?|therap(y|eutic)|detox|clinical|proven|heals)\b/i);
  });
  it('is registered, linked and in the app', () => {
    expect(canon.groups.filter((g) => g.id === 'resort').flatMap((g) => g.files).sort()).toEqual([...ids].sort());
    for (const id of ids) expect(resolveResort(new URLSearchParams(resortPath(id).split('?')[1]).get('building'), ids)).toBe(resortShort(id));
    for (const bad of [null, '', 'nowhere', '<script>', 'x'.repeat(200)]) expect(resolveResort(bad, ids)).toBe(null);
    for (const j of JOURNEY) expect(resolveResort(j.building, ids)).toBe(j.building);
    expect(readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')).toContain('path="/worlds/resort"');
    const f = new URL('../../assets/export/worlds/resort/manifest.json', import.meta.url); if (process.env.CI) expect(existsSync(f)).toBe(true);
  });
});
