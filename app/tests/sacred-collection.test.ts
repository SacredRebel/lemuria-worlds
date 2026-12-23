import {describe, it, expect} from 'vitest';
import {readFileSync} from 'node:fs';
// @ts-expect-error plain ES module build script
import {IDS, WAITING, BUDGET, DOOR_GAP, loadSource, writeGlb, buildSacred, footprintOf} from '../scripts/assets/sacred-collection-generator.mjs';
// @ts-expect-error plain ES module build script
import {auditGlb, parseGlb, materialTriangles} from '../scripts/assets/glb-audit.mjs';
// @ts-expect-error plain ES module build script
import {doorwayRays} from '../scripts/assets/doorway-rays.mjs';
import {readInteraction, residenceWorld, restingWalk, roomAt, walkRoute, type Place, type ResidenceInteraction, type WalkState} from '../src/worlds/residences/residence-walk';
import {chooseView, occluder, type ViewChoice} from '../src/worlds/residences/residence-view';
import {resolveSacred, sacredPath, sacredShort} from '../src/worlds/sacred/sacred-links';

// Sacred Collection (L63-06): walkable concepts from the sacred architecture collection, built from the committed
// parametric source. One asset per branch (AGENTS.md rule 6); the first is L63-SG-01 Octave Hearth House.
type Src = {id: string; concept: string; name: string; status: string; geometry: string; rooms: {id: string; name: string}[]; walls: {p: number[]; q: number[]}[]};
const canon = JSON.parse(readFileSync(new URL('../../assets/canon.v1.json', import.meta.url), 'utf8'));
const houses = ([...IDS, ...WAITING] as string[]).map((id) => {
  const src = loadSource(id) as Src, bytes = writeGlb(src, 0).bytes, ix = readInteraction(parseGlb(bytes).json) as ResidenceInteraction;
  return {src, bytes, ix, w: residenceWorld(ix), occ: (materialTriangles(bytes) as {material: string; tris: Float64Array}[]).map((m) => occluder(m.material, m.tris))};
});

describe('Sacred Collection', () => {
  it('is registered in the canon with its files and built from a source labelled as a conceptual study', () => {
    const group = canon.groups.find((g: {id: string}) => g.id === 'sacred-collection');
    expect(group.files).toEqual(IDS);
    expect(group.status).toBe('conceptual');
    for (const {src} of houses) {
      expect(src.status).toMatch(/not surveyed, engineered or entitled/);
      expect(src.concept).toMatch(/^L63-[A-Z]{2}-\d{2}$/);
    }
  });

  it('is reproducible and passes the structural audit and the building budgets at both levels of detail', () => {
    for (const {src} of houses) for (const lod of [0, 1]) {
      const a = writeGlb(src, lod), b = writeGlb(src, lod);
      expect(Buffer.from(a.bytes).equals(Buffer.from(b.bytes)), src.id).toBe(true);
      const r = auditGlb(a.bytes, canon.budgets[lod ? 'civic-lod1' : 'civic-lod0']);
      expect(r.errors, `${src.id} lod${lod}`).toEqual([]);
      const budget = lod ? BUDGET.lod1 : BUDGET.lod0;
      expect(a.triangles).toBeLessThanOrEqual(budget.triangles);
      expect(a.drawCalls).toBeLessThanOrEqual(budget.drawCalls);
      expect(a.bytes.length).toBeLessThanOrEqual(budget.bytes);
    }
  });

  it('labels every file as a conceptual study and keeps the L63 geometry note', () => {
    for (const {src, bytes} of houses) {
      const {json} = parseGlb(bytes);
      expect(json.asset.generator).toBe('Lemuria sacred collection v1');
      expect(json.asset.extras.status).toMatch(/not approved drawings; not surveyed, engineered or entitled/);
      expect(json.asset.extras.l63).toBe(src.concept);
      expect(json.asset.extras.geometry).toBe(src.geometry);
    }
  });

  it('Octave Hearth House: an octagon about 22 m across, the hall and eight wedges, one front door', () => {
    const h = houses.find((x) => x.src.id === 'l63-sg-01-octave-hearth-house')!;
    const f = footprintOf(h.src);
    expect(f.width).toBeGreaterThan(21.5); expect(f.width).toBeLessThan(23);
    expect(f.depth).toBeCloseTo(f.width, 1);
    expect(h.ix.rooms.map((r) => r.name)).toEqual(['Hearth hall', 'Entry and boot room', 'Kitchen and dining', 'East terrace', 'Primary bedroom', 'Bath', 'Bedroom 2', 'West terrace', 'Study and bedroom 3']);
    expect(h.ix.doors.filter((d) => d.interaction === 'enter').map((d) => d.name)).toEqual(['l63-sg-01-octave-hearth-house-door']);
    // The explorer's Enter walks to 1.3 m inside doors[0]: that is the front door, and the spot is clear.
    const front = h.ix.doors[0], inside = {x: front.position[0] - front.normal[0] * 1.3, z: front.position[2] - front.normal[1] * 1.3};
    expect(front.interaction).toBe('enter');
    expect(roomAt(h.ix, 0, inside)?.name).toBe('Entry and boot room');
    const run = walkRoute(h.w, restingWalk({level: 0, p: {x: h.ix.markers.entry[0], z: h.ix.markers.entry[2]}}), {level: 0, p: inside}, {seconds: 60}), end = run.trace[run.trace.length - 1];
    expect(Math.hypot(end.x - inside.x, end.z - inside.z)).toBeLessThan(0.6);
    // Rooms are at least a body wide where they are entered; colliders leave every door at least the route gap.
    for (const d of h.ix.doors) expect(d.width, d.name).toBeGreaterThanOrEqual(0.9);
    expect(DOOR_GAP).toBeGreaterThanOrEqual(1.25);
    // The furnished build: buildSacred keeps every piece of furniture out of the door paths (checked at export).
    expect(buildSacred(h.src, 0).obstacles.filter((o: {kind: string}) => o.kind === 'furniture').length).toBeGreaterThan(40);
  });

  it('every building has one front door, on its approach side, and it comes first', () => {
    for (const {src, ix} of houses) {
      expect(ix.doors.filter((d) => d.interaction === 'enter').length, src.id).toBe(1);
      expect(ix.doors[0].interaction, src.id).toBe('enter');
      // L70: the Sun Wheel House is entered through its porch, as drawn: the porch opens to the approach, the door is on its side.
      if (src.concept === 'L63-SG-06') { expect(src.rooms.find((r) => r.id === 'T11')?.name).toMatch(/^Terrace/); continue; }
      expect(ix.doors[0].normal[1], src.id).toBeGreaterThan(0.9);
    }
  });

  it('every rendered doorway is open at both levels of detail', () => {
    for (const {src} of houses) for (const lod of [0, 1]) for (const r of doorwayRays(writeGlb(src, lod).bytes)) expect(r.blocked, `${src.id} lod${lod} ${r.door}`).toBe(0);
  });
});

describe('L70 sacred residences', () => {
  const homes = houses.filter((h) => (h.src as unknown as {plinths?: unknown}).plinths);
  it('are ten homes; the Vesica House is held because its drawing has no way in, and the Observatory waits for a site', () => {
    expect(WAITING).toEqual(['l63-sg-12-spiral-ramp-observatory-house']); expect((IDS as string[]).filter((id) => WAITING.includes(id))).toEqual([]);
    expect(homes.map((h) => h.src.concept)).toEqual(['02', '03', '04', '06', '07', '08', '09', '10', '11', '12'].map((n) => 'L63-SG-' + n));
  });
  it('stand on the ground at height 0, round their own centre, and say what was simplified', () => {
    for (const h of homes) {
      const xs = h.src.walls.flatMap((w) => [w.p[0], w.q[0]]), zs = h.src.walls.flatMap((w) => [w.p[1], w.q[1]]);
      expect(Math.abs(Math.min(...xs) + Math.max(...xs)), h.src.id).toBeLessThan(0.02); expect(Math.abs(Math.min(...zs) + Math.max(...zs)), h.src.id).toBeLessThan(0.02);
      for (const lod of [0, 1]) { const {json} = parseGlb(writeGlb(h.src, lod).bytes); expect(Math.min(...json.meshes[0].primitives.map((p: {attributes: {POSITION: number}}) => json.accessors[p.attributes.POSITION].min[1])), h.src.id).toBeCloseTo(0, 3); }
    }
  });
  it('the tower study is reached by its drawn stair, and nobody falls into the stairwell', () => {
    const h = homes.find((x) => x.src.concept === 'L63-SG-10')!, study = h.ix.rooms.find((r) => r.name === 'Tower study')!;
    expect(study.level).toBe(1); expect(h.ix.stairs.map((s) => s.risers)).toEqual([20]);
    const up = walkRoute(h.w, restingWalk({level: 0, p: {x: h.ix.markers.entry[0], z: h.ix.markers.entry[2]}}), {level: 1, p: {x: study.spot![0], z: study.spot![2]}}, {seconds: 120});
    expect(up.state.level).toBe(1); expect(up.trace[up.trace.length - 1].y).toBeCloseTo(3.9, 2);
    const down = walkRoute(h.w, up.state, {level: 0, p: {x: h.ix.markers.entry[0], z: h.ix.markers.entry[2]}}, {seconds: 120});
    expect(down.state.level).toBe(0);
  });
});

describe('walking the Sacred Collection', () => {
  for (const h of houses) it(`${h.src.name}: every room is reached from the approach, with the traveller in sight all the way`, () => {
    let state: WalkState = restingWalk({level: 0, p: {x: h.ix.markers.exit[0], z: h.ix.site.z1 - 1}}), prev: ViewChoice | null = null, frames = 0, blocked = 0;
    for (const r of h.ix.rooms) {
      const to: Place = {level: r.level, p: {x: r.spot![0], z: r.spot![2]}}, run = walkRoute(h.w, state, to, {seconds: 120});
      state = run.state;
      const last = run.trace[run.trace.length - 1];
      expect(last, `${h.src.id} ${r.name}`).toBeDefined();
      expect(Math.hypot(last.x - r.spot![0], last.z - r.spot![2]), `${h.src.id} ${r.name}`).toBeLessThan(0.6);
      expect(roomAt(h.ix, r.level, {x: r.spot![0], z: r.spot![2]})?.name).toBe(r.name);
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

describe('Sacred Collection links', () => {
  const ids = IDS as string[];
  it('resolves the short id, the full id, the L63 code and any case; rejects anything else', () => {
    expect(ids.map(sacredShort)[0]).toBe('octave-hearth-house');
    for (const id of ids) for (const v of [sacredShort(id), id, id.slice(0, 9)]) expect(resolveSacred(v, ids), v).toBe(sacredShort(id));   // the map links every building by its short id
    for (const v of ['octave-hearth-house', 'l63-sg-01-octave-hearth-house', 'sg-01', 'L63-SG-01', 'OCTAVE-HEARTH-HOUSE']) expect(resolveSacred(v, ids), v).toBe('octave-hearth-house');
    for (const v of ['', 'oak-court', '../x', 'octave hearth', 'sg-05', 'vesica-house', 'sg-12', 'a'.repeat(80), null]) expect(resolveSacred(v, ids)).toBeNull();
    expect(sacredPath('octave-hearth-house')).toBe('/worlds/sacred?building=octave-hearth-house');
  });
});
