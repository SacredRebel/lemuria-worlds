// L66-04 masterworks: the walk, the sun, the links and the held places. The walks use the real models (npm run assets).
import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe, expect, it} from 'vitest';
import {EYE, RADIUS, WalkGrid, type P3} from '../src/worlds/masterworks/walk-grid';
import {skylineAt, sunAt} from '../src/worlds/masterworks/sun';
import {arrive, resolveSpace, roomAt, tourAt, type Interaction, type Manifest} from '../src/worlds/masterworks/spaces';
import {nearestBowl, SEAL} from '../src/worlds/masterworks/resonance-practice';
import {placeFor} from '../src/game/dashboard/places';

const dir = join(__dirname, '../../assets/export/worlds/masterworks'), have = existsSync(join(dir, 'manifest.json'));
const quad = (a: P3, b: P3, c: P3, d: P3) => [...a, ...b, ...c, ...a, ...c, ...d];
export function readModel(slug: string): {walk: Float32Array; info: Interaction} {
  const b = readFileSync(join(dir, slug + '.glb')), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), bin = b.subarray(28 + n);
  const p = j.meshes[j.nodes.find((q: {name: string}) => q.name === 'collider').mesh].primitives[0], arr = (i: number) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], s = bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), w = a.type === 'VEC3' ? 3 : 1, C = {5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array}[a.componentType as 5126]; return new C(new Uint8Array(s).buffer, 0, a.count * w); };
  const pos = arr(p.attributes.POSITION), idx = arr(p.indices), walk = new Float32Array(idx.length * 3); idx.forEach((v, i) => walk.set(pos.subarray(v * 3, v * 3 + 3), i * 3));
  return {walk, info: j.nodes[0].extras.interaction};
}

describe('walking', () => {
  const g = new WalkGrid(new Float32Array([...quad([2, 0, -5], [2, 0, 5], [2, 3, 5], [2, 3, -5]), ...quad([-9, .4, -3], [9, .4, -3], [9, .4, -9], [-9, .4, -9]), ...quad([-9, 2, 6], [9, 2, 6], [9, 2, 9], [-9, 2, 9])]), 20);
  it('stops at a wall and slides along it', () => { const p = g.walk([0, 0, 0], 4, 1); expect(p[0]).toBeLessThan(2 - RADIUS + .01); expect(p[2]).toBeGreaterThan(.9); });
  it('climbs a low step, passes under a high floor and never leaves the place', () => { expect(g.walk([0, 0, 0], 0, -4)[1]).toBeCloseTo(.4); expect(g.walk([0, 0, 0], 0, 7)[1]).toBe(0); expect(Math.hypot(...g.walk([-3, 0, 10], 0, 40) as [number, number, number])).toBeLessThanOrEqual(20.01); });
  it('does not step off a high edge', () => { expect(g.walk([-3, 2, 7.5], 0, -4)[1]).toBe(2); });
});

describe('sun and skyline', () => {
  it('stands due south at solar noon and due east at an equinox sunrise', () => { const n = sunAt(12, 0); expect(n.azimuth).toBeCloseTo(180); expect(n.altitude).toBeCloseTo(90 - 34.403, 2); expect(n.dir[2]).toBeGreaterThan(0); const e = sunAt(6, 0); expect(e.azimuth).toBeCloseTo(90); expect(e.dir[0]).toBeCloseTo(1); });
  it('reads the skyline between samples', () => { expect(skylineAt([0, 10, 0, 0], 45)).toBeCloseTo(5); expect(skylineAt([4, 0, 0, 0], -45)).toBeCloseTo(2); });
});

describe('links', () => {
  const S = [{id: 'L66-MW-04', slug: 'central-sanctuary'}];
  it('resolves slugs and ids and refuses anything else', () => { for (const v of ['central-sanctuary', 'L66-MW-04', 'mw-04']) expect(resolveSpace(v, S)).toBe('central-sanctuary'); for (const v of ['', null, 'mw-01', '../x', '<b>']) expect(resolveSpace(v, S)).toBeNull(); });
  it('has a panel of its own', () => expect(placeFor('/worlds/masterworks')?.id).toBe('masterworks'));
});

describe.skipIf(!have)('the eleven models', () => {
  const m: Manifest = have ? JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')) : {spaces: [], held: []} as never;
  it('eleven spaces to enter, two held with no model and no picture', () => { expect(m.spaces).toHaveLength(11); expect(m.held.map((h) => h.name)).toEqual(['Temple of the White Buffalo', 'Indigenous Wisdom Center']); for (const h of m.held) { expect(h.why.length).toBeGreaterThan(40); expect(existsSync(join(dir, h.id.toLowerCase() + '.glb'))).toBe(false); } });
  it.each(have ? m.spaces.map((s) => s.slug) : [])('%s: every tour stop and room can be walked to from the start', (slug) => {
    const {walk, info} = readModel(slug), g = new WalkGrid(walk, Math.max(info.pad_m, Math.hypot(info.spawn[0], info.spawn[2]) + 3), info.pits), at: P3 = [info.spawn[0], g.floor(info.spawn[0], info.spawn[2], info.spawn[1] + .5), info.spawn[2]];
    expect(g.stand(at[0], at[2], at[1])).not.toBeNull();
    const R = [...g.reachable(at)].map(([k, y]) => { const [i, z] = k.split(',').map(Number); return [at[0] + i * .3, y, at[2] + z * .3]; }), nearest = (f: (p: number[]) => number) => R.reduce((m, p) => Math.min(m, f(p)), 1e9), away = (x: number, z: number) => nearest((p) => Math.hypot(p[0] - x, p[2] - z));
    const far = [...info.tour.slice(1).map(([p], i) => ['stop ' + (i + 1), away(p[0], p[2])] as const), ...info.rooms.map((r) => [r.name, away(r.at[0], -r.at[1]) - Math.min(.7, Math.max(0, Math.sqrt(r.area_m2 / Math.PI) - 2.2))] as const)].filter(([, d]) => d > 2.2);
    expect(far).toEqual([]);
    for (let u = 0; u <= 1; u += .05) for (const v of tourAt(info.tour, u).flat()) expect(Number.isFinite(v)).toBe(true);
    expect(info.rooms.filter((r) => { const to = arrive(g, info, r); return !to || roomAt(info.rooms, to.p[0], to.p[2]) !== r || nearest((p) => Math.hypot(p[0] - to.p[0], p[1] - to.p[1], p[2] - to.p[2])) > .5; }).map((r) => r.name), 'rooms you land outside of').toEqual([]);
    expect(EYE).toBeGreaterThan(1); if (info.rooms[0]) expect(roomAt(info.rooms, info.rooms[0].at[0], -info.rooms[0].at[1])).toBeTruthy();
  });
});

describe.skipIf(!have)('the Temple of Resonance', () => {
  const load = () => { const {walk, info} = readModel('temple-of-resonance'); return {info, g: new WalkGrid(walk, info.pad_m, info.pits)}; };
  it('is a concept without a place: no site, no map, said so in the list', () => { const s = (JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')) as Manifest).spaces.find((q) => q.slug === 'temple-of-resonance')!; expect(s.placed).toBe(false); expect(s.site).toBeNull(); expect(JSON.stringify(s)).not.toMatch(/heal(s|ing)?\b|cure|therap/i); });
  it('goes down the ramp to the court six metres below, and up again, without falling through', () => {
    const {g} = load(); let p: P3 = [-44, 0, 86]; for (let i = 0; i < 80; i++) { const q = g.walk(p, 0, -.5); expect(Math.abs(q[1] - p[1])).toBeLessThan(.2); p = q; } expect(p[1]).toBeCloseTo(-6, 1); expect(p[2]).toBeLessThan(47.5);
    for (let i = 0; i < 80; i++) p = g.walk(p, 0, .5); expect(p[1]).toBeCloseTo(0, 1); expect(p[2]).toBeGreaterThan(84);
  });
  it('does not let anyone step into the court or onto the water from above', () => { const {g} = load(); const over = g.walk([-60, 0, 42], 12, 0); expect(over[0]).toBeLessThan(-55); expect(over[1]).toBeLessThan(.6); const pool = g.walk([2, 0, 42], 8, 0); expect(pool[0]).toBeLessThan(4); });
  it('leads to each bowl in turn, wherever on the path one happens to stand', () => { const {g, info} = load(); for (const x of [-1.4, -.7, 0, .013, .6, 1.3]) { let at: P3 = [x, 0, 84.04]; for (const i of SEAL) { const b = info.audio.filter((q) => q.kind === 'tube')[i], end = g.route(at, b.at as P3, (p) => nearestBowl(info.audio, p)?.index === i)?.at(-1); expect(end, 'from ' + x + ' to ' + b.name).toBeTruthy(); at = end!; } } });
  it('says what each room is, and which one stays silent', () => { const {info} = load(); expect(info.rooms).toHaveLength(13); expect(info.rooms.every((r) => (r.note ?? '').length > 8)).toBe(true); expect(info.quiet).toEqual(['Silence']); });
});
