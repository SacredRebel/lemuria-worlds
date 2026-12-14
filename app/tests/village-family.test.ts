import {describe, it, expect} from 'vitest';
import {readFileSync} from 'node:fs';
// @ts-expect-error plain ES module build script
import {VILLAGE, eaveOf} from '../scripts/assets/village-family-generator.mjs';
// @ts-expect-error plain ES module build script
import {CONCEPTS, writeGlb, footprint} from '../scripts/assets/residence-family-generator.mjs';
// @ts-expect-error plain ES module build script
import {auditGlb, parseGlb, materialTriangles} from '../scripts/assets/glb-audit.mjs';
// @ts-expect-error plain ES module build script
import {doorwayRays} from '../scripts/assets/doorway-rays.mjs';
import {readInteraction, residenceWorld, restingWalk, roomAt, walkRoute, type Place, type ResidenceInteraction, type WalkState} from '../src/worlds/residences/residence-walk';
import {chooseView, occluder, type ViewChoice} from '../src/worlds/residences/residence-view';
import {resolveBuilding, villagePath, villageShort} from '../src/worlds/village/village-links';

// Lemuria Village (arrival), Black Mountain territory L (V34): three concept buildings sized from the twin's own
// massing (structures.geojson b029, b105, b115-b122) and built with the founding-residence kit. The QA checks
// come from the level design document (docs/design/village/level-design.md, "Technical notes" and "QA").
type Twin = {type: string; ids: string[]; width: number; depth: number; height: number; storeys: number; phase: string};
type Concept = {id: string; name: string; idea: string; twin: Twin; volumes: {base?: number}[]};
const canon = JSON.parse(readFileSync(new URL('../../assets/canon.v1.json', import.meta.url), 'utf8'));
const houses = (VILLAGE as Concept[]).map((c) => {
  const bytes = writeGlb(c, 0).bytes, ix = readInteraction(parseGlb(bytes).json) as ResidenceInteraction;
  return {c, bytes, ix, w: residenceWorld(ix), occ: (materialTriangles(bytes) as {material: string; tris: Float64Array}[]).map((m) => occluder(m.material, m.tris))};
});

describe('Lemuria Village family', () => {
  it('has the three territory-L building types, each from the twin record it was sized from', () => {
    expect(houses.map((h) => h.c.twin.type)).toEqual(['farm_stand', 'visitor', 'village_shop']);
    expect(houses.map((h) => h.c.twin.ids)).toEqual([['b029'], ['b105'], ['b115', 'b116', 'b117', 'b118', 'b119', 'b120', 'b121', 'b122']]);
    expect(new Set(houses.map((h) => h.c.idea)).size).toBe(3);
  });

  it('fits the twin massing: footprint within width and depth, eave at or below the twin height', () => {
    for (const {c} of houses) {
      const f = footprint(c);
      expect(f.width, c.id).toBeLessThanOrEqual(c.twin.width);
      expect(f.depth, c.id).toBeLessThanOrEqual(c.twin.depth);
      expect(eaveOf(c), c.id).toBeLessThanOrEqual(c.twin.height + 0.3 + 1e-9); // +0.30 m plinth
      expect(c.volumes.some((v) => v.base) ? 2 : 1, `${c.id} storeys`).toBe(c.twin.storeys);
    }
    // The farm stand stays a small agricultural sales stand: 400 sq ft is 37.2 m2.
    const stand = footprint(houses[0].c);
    expect(stand.width * stand.depth).toBeLessThanOrEqual(37.2);
  });

  it('is reproducible, passes the structural audit and the building budgets, and is registered in the canon', () => {
    const group = canon.groups.find((g: {id: string}) => g.id === 'lemuria-village');
    expect(group.files).toEqual(houses.map((h) => h.c.id));
    expect(canon.territories.L.family).toBe('lemuria-village');
    for (const {c} of houses) for (const lod of [0, 1]) {
      const a = writeGlb(c, lod), b = writeGlb(c, lod);
      expect(Buffer.from(a.bytes).equals(Buffer.from(b.bytes)), c.id).toBe(true);
      const r = auditGlb(a.bytes, canon.budgets[lod ? 'building-lod1' : 'building-lod0']);
      expect(r.errors, `${c.id} lod${lod}`).toEqual([]);
      expect(r.footprint.centre).toEqual([0, 0]);
    }
  });

  it('labels every file as a conceptual study and records the twin it fits', () => {
    for (const {c, bytes} of houses) {
      const {json} = parseGlb(bytes);
      expect(json.asset.generator).toBe('Lemuria village family v1');
      expect(json.asset.extras.status).toMatch(/not surveyed, engineered or entitled/);
      expect(json.asset.extras.twin.ids).toEqual(c.twin.ids);
    }
  });

  it('leaves the founding residences exactly as they were (the kit is shared, not changed)', () => {
    const {json} = parseGlb(writeGlb(CONCEPTS[0], 0).bytes);
    expect(json.asset.generator).toBe('Lemuria founding residence family v1');
    expect(json.asset.extras.twin).toBeUndefined();
  });

  it('every rendered doorway is open at both levels of detail', () => {
    for (const {c} of houses) for (const lod of [0, 1]) for (const r of doorwayRays(writeGlb(c, lod).bytes)) expect(r.blocked, `${c.id} lod${lod} ${r.door}`).toBe(0);
  });

  it('has the rooms of the layout: a stand and its market terrace, commons and visitor centre, three shops and the studios upstairs', () => {
    expect(houses.map((h) => h.ix.rooms.map((r) => r.name))).toEqual([
      ['Farm stand', 'Pergola terrace'],
      ['Commons hall', 'Visitor centre', 'Pergola terrace'],
      ['Village shop', 'Café and bakery', 'Makers gallery', 'Upper studios'],
    ]);
    const row = houses[2].ix;
    expect(row.stairs).toHaveLength(1);
    expect(row.stairs[0].riser).toBeLessThanOrEqual(0.18);
    expect(row.doors.filter((d) => d.interaction === 'outside')).toHaveLength(2); // each outer shop has its own street door
  });
});

describe('walking the village', () => {
  for (const h of houses) it(`${h.c.name}: every room is reached from the road, with the traveller in sight all the way`, () => {
    let state: WalkState = restingWalk({level: 0, p: {x: h.ix.markers.exit[0], z: h.ix.site.z1 - 1}}), prev: ViewChoice | null = null, frames = 0, blocked = 0;
    for (const r of h.ix.rooms) {
      const to: Place = {level: r.level, p: {x: r.spot![0], z: r.spot![2]}}, run = walkRoute(h.w, state, to, {seconds: 120});
      state = run.state;
      const last = run.trace[run.trace.length - 1];
      expect(last.level, `${h.c.id} ${r.name}`).toBe(r.level);
      expect(Math.hypot(last.x - r.spot![0], last.z - r.spot![2]), `${h.c.id} ${r.name}`).toBeLessThan(0.6);
      for (let i = 0; i < run.trace.length; i += 3) {
        const q = run.trace[i];
        prev = chooseView(h.occ, h.ix, q.level, roomAt(h.ix, q.level, q), [q.x, q.y, q.z], prev, 0.1);
        frames++; if (!prev.clear) blocked++;
      }
    }
    expect(frames).toBeGreaterThan(30);
    expect(blocked).toBe(0);
  });
});

describe('village links', () => {
  const ids = houses.map((h) => h.c.id);
  it('resolves the short id, the full id, the number and any case; rejects anything else', () => {
    expect(ids.map(villageShort)).toEqual(['farm-stand', 'visitor-centre', 'shop-row']);
    for (const v of ['shop-row', 'village-03-shop-row', '03', '3', 'SHOP-ROW']) expect(resolveBuilding(v, ids), v).toBe('shop-row');
    for (const v of ['', 'oak-court', '../x', 'shop row', 'a'.repeat(80), null]) expect(resolveBuilding(v, ids)).toBeNull();
    expect(villagePath('farm-stand')).toBe('/worlds/village?building=farm-stand');
  });
});
