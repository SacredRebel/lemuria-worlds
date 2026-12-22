import {describe, it, expect} from 'vitest';
import {readFileSync} from 'node:fs';
import registry from '../../assets/architecture.v1.json';
import canon from '../../assets/canon.v1.json';
import {drawnPath, drawnShort, resolveDrawn, areaOf, AREAS} from '../src/worlds/drawn/drawn-links';
import {residencePath} from '../src/worlds/residences/residence-links';
import source from '../../assets/source/l59/drawn-buildings.json';
// @ts-expect-error plain JavaScript generator without type declarations
import {buildDrawn, compileDrawn, DRAWN, NOT_COVERED, roofAt} from '../scripts/assets/drawn-building-generator.mjs';
import {readInteraction, residenceWorld, restingWalk, walkRoute, roomAt, type ResidenceInteraction} from '../src/worlds/residences/residence-walk';
import {canWalk} from '../src/worlds/sanctuary/sanctuary';
import {doorways} from '../src/game/place-interactions';

type Drawn = (typeof source)['buildings'][number];
const all = DRAWN as Drawn[];
const interaction = (b: Drawn): ResidenceInteraction => {
  const bytes = compileDrawn(b, 0).bytes as Uint8Array, n = new DataView(bytes.buffer).getUint32(12, true);
  return readInteraction(JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + n))))!;
};

describe('buildings compiled from the L59 drawings', () => {
  it('covers thirty of the thirty-eight drawn types and lists the rest with a reason', () => {
    expect(all.length).toBe(30);
    expect(NOT_COVERED.length).toBe(8);
    expect(NOT_COVERED.every((s: {reason: string}) => s.reason.length > 10)).toBe(true);
  });
  for (const b of all) it(`${b.name} (${b.id}): the body walks in from outside and reaches every room`, () => {
    const ix = interaction(b), w = residenceWorld(ix), [ex, , ez] = ix.markers.entry;
    expect(canWalk(w.floors[0], {x: ex, z: ez}), 'arrival is clear').toBe(true);
    expect(ix.rooms.map((r) => r.name).length).toBe(new Set(ix.rooms.map((r) => r.name)).size);
    expect(ix.rooms.length).toBe(b.floor.rooms.length);
    const missed: string[] = [];
    let state = restingWalk({level: 0, p: {x: ex, z: ez}});
    for (const r of ix.rooms) {
      if (!r.spot) { missed.push(r.name + ': no clear standing spot'); continue; }
      const walk = walkRoute(w, state, {level: 0, p: {x: r.spot[0], z: r.spot[2]}}, {seconds: 180, run: true});
      if (!walk.arrived) { missed.push(r.name + (walk.planned ? ': stopped on the way' : ': no route')); continue; }
      const p = walk.state.loco.position;
      if (roomAt(ix, 0, p)?.name !== r.name) missed.push(r.name + ': ended in ' + roomAt(ix, 0, p)?.name);
      state = walk.state;
    }
    expect(missed).toEqual([]);
  });
  it('stands on the drawings: walls, door widths and rooms are the drawn numbers', () => {
    for (const b of all) {
      const ix = interaction(b);
      for (const o of b.openings.filter((q) => q.type === 'door')) {
        const d = ix.doors.find((q) => q.name.endsWith('-' + o.id.toLowerCase()))!;
        expect([d.position[0], d.position[2], d.width]).toEqual([o.at[0], -o.at[1] || 0, o.w].map((v) => expect.closeTo(v, 3)));
        // the drawn opening is really open to the body, and the wall beside it is really closed
        const w = residenceWorld(ix), t = [d.normal[1], d.normal[0]];
        if (o.w >= 0.8) expect(canWalk(w.floors[0], {x: d.position[0], z: d.position[2]}), b.id + ' ' + o.id).toBe(true);
        expect(ix.colliders.some((c) => { const x = d.position[0] + t[0] * (o.w / 2 + 0.05), z = d.position[2] + t[1] * (o.w / 2 + 0.05); return x >= c.min[0] && x <= c.max[0] && z >= c.min[2] && z <= c.max[2]; }) || o.w > 2, b.id + ' ' + o.id + ' jamb').toBe(true);
      }
      expect(doorways(ix).filter((q) => q.kind === 'entrance').length, b.id).toBe(1);
    }
  });
  it('does not let the body through an exterior wall', () => {
    const b = all.find((q) => q.id.endsWith('l-arrival/visitor'))!, w = residenceWorld(interaction(b));
    for (const x of [-12, 8, 12]) expect(canWalk(w.floors[0], {x, z: 8})).toBe(false);
  });
  it('covers every room of a closed building with its drawn roof', () => {
    const open = all.filter((b) => b.floor.rooms.some((r) => r.kind !== 'open' && roofAt(b, (r.poly[0][0] + r.poly[2][0]) / 2, (r.poly[0][1] + r.poly[2][1]) / 2) === null)).map((b) => b.id);
    expect(open).toEqual([]);
  });
  it('is deterministic and never marks a building as placed or approved', () => {
    expect(Buffer.from(compileDrawn(all[0], 0).bytes).equals(Buffer.from(compileDrawn(all[0], 0).bytes))).toBe(true);
    expect(source.status).toMatch(/not surveyed, engineered, approved or entitled/);
    expect(buildDrawn(all[0], 1).rooms.length).toBe(all[0].floor.rooms.length);
  });
});

describe('the architecture registry', () => {
  type Design = {id: string; spatial: {placed: string[]; candidates: string[]}; worlds: {model: string; page: string} | null; blender: unknown};
  const designs = registry.designs as Design[], files = new Set(canon.groups.flatMap((g) => g.files.map((f) => `${g.dir}/${f}.glb`)));
  it('covers all 199 twin boxes once and adds up', () => {
    expect(registry.twin.reduce((n, t) => n + t.count, 0)).toBe(199);
    const t = registry.totals; expect(t.twinBoxesOpeningADesign + t.twinBoxesWithOnlyACandidate + t.twinBoxesWithNothing).toBe(199);
  });
  it('points only at models the canon registers and pages the app serves', () => {
    const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
    for (const d of designs) if (d.worlds) { expect(files.has(d.worlds.model), d.id).toBe(true); expect(app).toContain(`path="${d.worlds.page.split('?')[0]}"`); }
    expect(designs.find((d) => d.id.startsWith('residence-01'))!.worlds!.page).toBe(residencePath('oak-court'));
  });
  it('never calls a same-size match a placement, and claims no Blender master', () => {
    for (const d of designs.filter((q) => q.id.startsWith('bm-'))) expect(d.spatial.placed, d.id).toEqual([]);
    expect(designs.every((d) => d.blender === null)).toBe(true);
  });
  it('links each drawn building by a stable address and refuses unknown ones', () => {
    const ids = canon.groups.filter((g) => g.dir === 'worlds/drawn').flatMap((g) => g.files);
    expect(ids.length).toBe(30);
    for (const id of ids) { expect(resolveDrawn(drawnShort(id).toUpperCase(), ids)).toBe(drawnShort(id)); expect(AREAS[areaOf(id)], id).toBeTruthy(); }
    expect(drawnPath(ids[0])).toMatch(/^\/worlds\/drawn\?building=/);
    expect(resolveDrawn('../secret', ids)).toBeNull();
  });
});
