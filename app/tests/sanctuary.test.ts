// L72-07 sanctuary activities: planting, routes, breathing, what is kept and what the account may hold. Uses the real models.
import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {placeRecord, readPlaceProgress} from '../src/game/place-interactions';
import {deviceProgress} from '../src/game/account-progress';
import {placeName, placeRoute} from '../src/multiplayer/live/places';
import {ACCOUNT_PLACE, breathAt, breathStart, change, clumps, decodeKept, explored, freshKept, isPlant, keep, keptKey, nearestPlant, NOTE_MAX, NOTICE, PACES, PLANTS, withAccount, type Clump, type Pace} from '../src/worlds/masterworks/sanctuary';
import {WalkGrid, type P3} from '../src/worlds/masterworks/walk-grid';
import {arrive, type Interaction, type Manifest} from '../src/worlds/masterworks/spaces';

const dir = join(__dirname, '../../assets/export/worlds/masterworks'), have = existsSync(join(dir, 'manifest.json'));
const store = () => { const m = new Map<string, string>(); return {getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); }}; };
const spaces = [{slug: 'one', name: 'First Hall', rooms: [{name: 'A'}, {name: 'B'}]}, {slug: 'two', name: 'Second Hall', rooms: [{name: 'C'}]}];

describe('breathing', () => {
  it('fills and empties once per beat, never jumps and never holds', () => {
    for (const pace of Object.keys(PACES) as Pace[]) { const {in: i, out: o} = PACES[pace]; expect(breathAt(0, pace)).toMatchObject({word: 'Breathe in', fill: 0, left: i, count: 0}); expect(breathAt(i, pace).fill).toBeCloseTo(1); expect(breathAt(i + .01, pace).word).toBe('Breathe out'); expect(breathAt(i + o, pace).count).toBe(1);
      for (let t = 0, was = 0; t < 40; t += .05) { const f = breathAt(t, pace).fill; expect(Math.abs(f - was)).toBeLessThan(.04); was = f; } }
  });
  it('together, two people who start at different moments are in step; alone it starts with a breath in', () => {
    const now = 1_798_000_123_456, a = breathStart(now, true), b = breathStart(now + 37_890, true), at = now + 60_000;
    expect(breathAt((at - a) / 1000, 'even').fill).toBeCloseTo(breathAt((at - b) / 1000, 'even').fill, 6); expect(breathStart(now, false)).toBe(now);
  });
});

describe('what is kept', () => {
  beforeEach(() => vi.stubGlobal('localStorage', store()));
  it('keeps finds per person, and a find from another tab survives', () => {
    keep('guest', 'one', {room: 'A'}, spaces); keep('guest', 'one', {plant: 'sage'}, spaces); keep('member', 'one', {room: 'B'}, spaces);
    const g = decodeKept(localStorage.getItem(keptKey('guest'))); expect(explored(g, spaces[0])).toEqual({found: 1, of: 2}); expect(g.plants).toEqual(['sage']); expect(decodeKept(localStorage.getItem(keptKey('member'))).found.one).toEqual(['B']);
  });
  it('gives the account one place: whole spaces and plants, never a note', () => {
    keep('m', 'one', {room: 'A'}, spaces); keep('m', 'one', {note: 'private words'}, spaces); expect(placeRecord(readPlaceProgress('m'), ACCOUNT_PLACE)).toBeUndefined();
    keep('m', 'one', {room: 'B'}, spaces); keep('m', 'two', {plant: 'rush'}, spaces);
    const sent = deviceProgress(localStorage as unknown as Storage, 'm'); expect(sent.places[ACCOUNT_PLACE]).toEqual({entered: true, rooms: ['First Hall', 'Rush']}); expect(JSON.stringify(sent)).not.toContain('private words');
    const back = withAccount(freshKept(), readPlaceProgress('m'), spaces); expect(back.found.one).toEqual(['A', 'B']); expect(back.plants).toEqual(['rush']); expect(back.found.two).toBeUndefined();
  });
  it('drops anything malformed, caps a note and deletes an empty one', () => {
    expect(decodeKept('{"found":{"../x":["A"],"one":["A",4,"A"]},"plants":["sage","gold"],"notes":{"one":7}}')).toMatchObject({found: {one: ['A']}, plants: ['sage'], notes: {}}); expect(decodeKept('not json').plants).toEqual([]);
    const k = change(freshKept(), 'one', {note: 'x'.repeat(NOTE_MAX + 50)}); expect(k.notes.one).toHaveLength(NOTE_MAX); expect(change(k, 'one', {note: '  '}).notes.one).toBeUndefined();
  });
  it('says so when the browser refuses to save', () => { vi.stubGlobal('localStorage', {getItem: () => null, setItem: () => { throw Error('full'); }}); expect(keep('guest', 'one', {room: 'A'}, spaces)).toBe(false); });
});

describe('a shared place', () => {
  it('has a name and a page, and refuses a made-up address', () => { expect(placeRoute('house:masterwork-water-garden')).toBe('/worlds/masterworks?space=water-garden'); expect(placeName('house:masterwork-water-garden')).toBe('Water Garden'); expect(placeRoute('house:masterwork-A b')).toBeNull(); });
});

describe('planting', () => {
  it('finds the nearest within reach on the same floor', () => { const c: Clump[] = clumps('sage', [[1, .4, 0], [1.1, .6, .1], [9, .4, 0], [1, 5, 0]]); expect(c).toHaveLength(2); expect(nearestPlant(c, [0, 0, 0])?.at[0]).toBeCloseTo(1.1); expect(nearestPlant(c, [0, -6, 0])).toBeNull(); expect(nearestPlant(c, [4.5, 0, 0])).toBeNull(); });
  it('makes no medical, spiritual or ceremonial claim', () => { for (const p of Object.values(PLANTS)) expect(p.text).not.toMatch(/heal|cure|medicin|sacred|ceremon|smudg|spirit|treat/i); });
});

type Accessor = {bufferView: number; byteOffset?: number; componentType: number; count: number; type: string; normalized?: boolean};
type Node = {name: string; mesh?: number; translation?: number[]; scale?: number[]; rotation?: number[]; matrix?: number[]};
/** Positions and walk mesh of a model, the way the page sees them. */
function read(slug: string) {
  const b = readFileSync(join(dir, slug + '.glb')), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), bin = b.subarray(28 + n);
  const T = {5126: [4, 'getFloat32', 1], 5123: [2, 'getUint16', 65535], 5122: [2, 'getInt16', 32767], 5125: [4, 'getUint32', 1], 5121: [1, 'getUint8', 255], 5120: [1, 'getInt8', 127]} as const;
  const arr = (i: number) => { const a = j.accessors[i] as Accessor, v = j.bufferViews[a.bufferView], w = a.type === 'VEC3' ? 3 : 1, [size, get, top] = T[a.componentType as keyof typeof T], d = new DataView(bin.buffer, bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0)), out = new Float64Array(a.count * w); for (let q = 0; q < a.count; q++) for (let c = 0; c < w; c++) out[q * w + c] = d[get](q * (v.byteStride ?? size * w) + c * size, true) / (a.normalized ? top : 1); return out; };
  const points = (node: Node) => j.meshes[node.mesh!].primitives.flatMap((p: {attributes: {POSITION: number}}) => { expect(node.rotation ?? node.matrix).toBeUndefined(); const a = arr(p.attributes.POSITION), t = node.translation ?? [0, 0, 0], s = node.scale ?? [1, 1, 1], o: P3[] = []; for (let i = 0; i < a.length; i += 3) o.push([a[i] * s[0] + t[0], a[i + 1] * s[1] + t[1], a[i + 2] * s[2] + t[2]]); return o; }) as P3[];
  // By material, as the page does: the L71 temple numbers its nodes (sage-9), the L66 models do not.
  const kind = (q: Node) => { const m = q.mesh === undefined ? undefined : j.meshes[q.mesh].primitives[0].material, n = m === undefined ? '' : j.materials[m].name; return isPlant(n) ? n : null; };
  const c = (j.nodes as Node[]).find((q) => q.name === 'collider')!, pos = points(c), ix = arr(j.meshes[c.mesh!].primitives[0].indices), walk = new Float32Array(ix.length * 3); ix.forEach((v, i) => walk.set(pos[v], i * 3));
  const info = j.nodes[0].extras.interaction as Interaction, plants = (j.nodes as Node[]).flatMap((q) => { const id = kind(q); return id ? clumps(id, points(q)) : []; });
  return {info, plants, grid: new WalkGrid(walk, Math.max(info.pad_m, Math.hypot(info.spawn[0], info.spawn[2]) + 3), info.pits)};
}
describe.skipIf(!have)('the guide in the real models', () => {
  const m: Manifest = have ? JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')) : {spaces: []} as never;
  it.each(have ? m.spaces.map((s) => s.slug) : [])('%s: walks from the entrance to every place and every kind of plant', (slug) => {
    const {info, plants, grid} = read(slug), from: P3 = [info.spawn[0], grid.floor(info.spawn[0], info.spawn[2], info.spawn[1] + .5), info.spawn[2]], lost: string[] = [];
    expect(info.rooms.map((r) => r.name)).toEqual(m.spaces.find((s) => s.slug === slug)!.rooms.map((r) => r.name)); expect(plants.length).toBeGreaterThan(0);
    for (const r of info.rooms) { const to = arrive(grid, info, r); if (!to || !grid.route(from, to.p)) lost.push(r.name); }
    for (const id of new Set(plants.map((p) => p.id))) { const c = nearestPlant(plants.filter((p) => p.id === id), from, Infinity), path = c && grid.route(from, c.at, NOTICE - .3); if (!path) { lost.push(id); continue; }
      if (nearestPlant(plants.filter((p) => p.id === id), path[path.length - 1])?.id !== id) lost.push(id + ' (out of reach at the end)');
      for (let i = 1; i < path.length; i++) expect(Math.hypot(path[i][0] - path[i - 1][0], path[i][2] - path[i - 1][2])).toBeLessThan(.31); }
    expect(lost).toEqual([]);
  }, 60000);
});
