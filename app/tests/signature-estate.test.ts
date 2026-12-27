// Lemuria Signature Estate 1.2.0: walked on its own mesh, from the forecourt through every room and up the round stair.
import {existsSync, readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
// @ts-expect-error plain ES module build script
import {parseGlb} from '../scripts/assets/glb-audit.mjs';
import {Group, Matrix4, Mesh} from 'three';
import {padsFor, readWorld} from '../src/worlds/living-earth/terrain';
import {regrow} from '../src/worlds/living-earth/nature/replant';
import {readInteraction, residenceWorld, restingWalk, roomAt, stepResidence, walkRoute, type WalkState} from '../src/worlds/residences/residence-walk';

const file = new URL('../../assets/export/worlds/estates/estate-lemuria-signature-estate.glb', import.meta.url), glb = existsSync(file) ? parseGlb(readFileSync(file)) : null, made = glb?.json.asset.extras?.version === '1.2.0';
describe.skipIf(!made)('Signature Estate 1.2.0', () => {
  const load = () => {
    const {json, bin} = glb, n = json.nodes.find((q: {name: string}) => q.name === 'collider'), p = json.meshes[n.mesh].primitives[0], at = (i: number, C: typeof Int16Array | typeof Uint16Array | typeof Uint32Array, w: number) => { const a = json.accessors[i], v = json.bufferViews[a.bufferView]; return new C(bin.buffer.slice(bin.byteOffset + v.byteOffset, bin.byteOffset + v.byteOffset + a.count * w * C.BYTES_PER_ELEMENT)); };
    const pos = at(p.attributes.POSITION, Int16Array, 4), ix = at(p.indices, json.accessors[p.indices].componentType === 5125 ? Uint32Array : Uint16Array, 1), tri = new Float32Array(ix.length * 3); ix.forEach((v, i) => tri.set([pos[v * 4] * n.scale[0], pos[v * 4 + 1] * n.scale[0], pos[v * 4 + 2] * n.scale[0]], i * 3));
    const info = readInteraction(json)!; return {info, w: residenceWorld(info, tri)};
  };
  const {info, w} = made ? load() : {info: null as never, w: null as never}, gate = () => restingWalk({level: 0, p: {x: info.markers.exit[0], z: info.site.z1 - 1.2}});
  it('keeps the rooms and the names of 1.1.0 and stays light', () => { expect(info.rooms.filter((r) => r.use !== 'terrace').length).toBeGreaterThanOrEqual(27); expect(glb.json.meshes.length).toBeLessThan(110); expect(readFileSync(file).length).toBeLessThan(9.2e6); });
  it('reaches every room from the gate, one after the other, and the gate again', () => {
    let s: WalkState = gate(); const missed: string[] = [];
    for (const r of [...info.rooms, {name: 'gate', level: 0, spot: info.markers.exit}]) { const to = {level: r.level, p: {x: r.spot![0], z: r.spot![2]}}, q = walkRoute(w, s, to, {run: true, seconds: 160}); if (!q.arrived) missed.push(r.name); else if ('rect' in r && roomAt(info, q.state.level, q.state.loco.position)?.name !== r.name) missed.push('beside ' + r.name); s = q.state; }
    expect(missed).toEqual([]);
  }, 60000);
  it('climbs the round stair to the roof garden and comes down again, step by step', () => {
    const roof = info.rooms.find((r) => r.name === 'Roof garden')!, up = walkRoute(w, gate(), {level: 1, p: {x: roof.spot![0], z: roof.spot![2]}}, {seconds: 120}); expect(up.arrived).toBe(true); expect(up.trace.at(-1)!.y).toBeCloseTo(3.74, 1);
    const down = walkRoute(w, up.state, {level: 0, p: {x: 0, z: 40}}, {seconds: 120}); expect(down.arrived).toBe(true); expect(down.trace.at(-1)!.y).toBeLessThan(.1);
    for (const t of [up.trace, down.trace]) for (let i = 1; i < t.length; i++) expect(Math.abs(t[i].y - t[i - 1].y)).toBeLessThan(.3);
  });
  it('holds a careless walker: nobody falls through a floor or off the roof', () => {
    const roof = info.rooms.find((r) => r.name === 'Roof garden')!; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const [start, low] of [[walkRoute(w, gate(), {level: 1, p: {x: roof.spot![0], z: roof.spot![2]}}, {run: true, seconds: 120}).state, -.7], [gate(), -.7]] as const) {
      let s: WalkState = start; for (let i = 0; i < 700; i++) { const a = rnd() * Math.PI * 2, input = {x: Math.cos(a), z: Math.sin(a), run: rnd() > .5}; for (let k = 0; k < 12; k++) { const was = s.y ?? 0; s = stepResidence(w, s, input, 1 / 15); expect(Number.isFinite(s.y)).toBe(true); expect(s.y!).toBeGreaterThan(low); expect(was - s.y!).toBeLessThan(1.3); } }
    }
  }, 60000);
  it('names its 122 trees, and the land grows a living one in each place', () => {
    const list = glb.json.nodes.find((n: {name: string}) => n.name === 'trees').extras.trees as [string, number, number, number, number][];
    expect(list.length).toBe(122); for (const [, , y, , tall] of list) { expect(Math.abs(y)).toBeLessThan(.3); expect(tall).toBeGreaterThan(1.5); expect(tall).toBeLessThan(10); }
    const root = new Group(), own = new Group(); own.add(new Mesh()); own.userData.trees = list; root.add(own);
    const grown = regrow(root, new Matrix4().setPosition(100, 5, -50), 1); expect(own.visible).toBe(false); expect(grown.length).toBe(122);
    grown.forEach((g, i) => { expect(g.x).toBeCloseTo(list[i][1] + 100); expect(g.z).toBeCloseTo(list[i][3] - 50); });
  });
  it('stands clear of the land: its floors, forecourt and garden paving are all above the ground under it', () => {
    const w = JSON.parse(readFileSync(new URL('../../assets/export/worlds/living-earth/world.json', import.meta.url), 'utf8')), at = readWorld(w)!.buildings.find((b) => b.model === 'estate-lemuria-signature-estate')!;
    const pad = padsFor(readWorld(w)!).reduce((a, b) => (Math.hypot(b.x - at.x, b.z - at.z) < Math.hypot(a.x - at.x, a.z - at.z) ? b : a));
    expect(at.pad - pad.y).toBeGreaterThan(.155); expect(at.pad - pad.y).toBeLessThan(.25);
  });
});
