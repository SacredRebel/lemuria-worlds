import {existsSync, readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {describe, expect, it} from 'vitest';
import manifest from '../src/avatar-pack/data/people.v1.json';
import {twoBone} from '../src/avatar-pack/body-layer';
import {PACES, stand, step, type Floor, type Walk} from '../src/avatar-pack/character-controller';
import {mouthAt, mouthFromBands, speak} from '../src/avatar-pack/lip-sync';
import {courseHeight} from '../src/avatar-pack/MovementCourse';
import {defaultLook, lookLimits, parseLook, people, personOf, personUrl, tones} from '../src/avatar-pack/people';
import {DETAIL, detailAt, stepOf} from '../src/avatar-pack/person-body';
import {GESTURES, readBody, standIn} from '../src/multiplayer/live/people-link';
import {isLook} from '../src/multiplayer/live/look';
import {kitMoves} from '../src/avatar-pack/motion-kit';
import {TRADES, lineFor, taskAt} from '../src/worlds/living-earth/kit/routines';

describe('people', () => {
  it('keeps limb lengths when a contact target coincides with its root or pole',()=>{
    const a=new Vector3(0,0,0),b=new Vector3(1,0,0),c=new Vector3(2,0,0);
    for(const target of [a.clone(),new Vector3(.5,0,0),new Vector3(5,0,0),new Vector3(0,1,0)]){
      const r=twoBone(a,b,c,target,new Vector3(1,0,0));expect(r.mid.distanceTo(a)).toBeCloseTo(1,5);expect(r.mid.distanceTo(r.end)).toBeCloseTo(1,5);expect([...r.mid.toArray(),...r.end.toArray()].every(Number.isFinite)).toBe(true);
    }
    const folded=twoBone(a,b,a,a,new Vector3(0,0,0));expect(folded.mid.distanceTo(a)).toBeCloseTo(1,5);expect(folded.mid.distanceTo(folded.end)).toBeCloseTo(1,5);
  });
  it('are ten pinned bodies under a licence that allows them here', () => {
    expect(people).toHaveLength(10); expect(new Set(people.map((p) => p.id)).size).toBe(10);
    expect(manifest.license).toMatch(/^MIT/); expect(manifest.source).toBe('https://github.com/microsoft/Microsoft-Rocketbox');
    expect(JSON.stringify(manifest)).not.toMatch(/readyplayer|mixamo/i);
    const sums = JSON.stringify(manifest).match(/"[^"]+\.(?:fbx|tga)":"[^"]*"/g)!; expect(sums.length).toBeGreaterThanOrEqual(50);
    for (const s of sums) expect(s).toMatch(/:"[0-9a-f]{64}"$/);
    expect(personOf('constructor')).toBeUndefined();
  });
  it('accept only looks the wardrobe can make', () => {
    const ok = {...defaultLook('wren'), skin: tones.skin[0], build: .4};
    expect(parseLook(ok)).toEqual(ok);
    for (const bad of [null, 'wren', {}, {...ok, id: 'nobody'}, {...ok, height: lookLimits.height[1] + .1}, {...ok, height: NaN}, {...ok, build: -9}, {...ok, skin: 'url(x)'}, {...ok, top: 7}]) expect(parseLook(bad)).toBeNull();
  });
  it('travel between browsers checked, and stand in as a body the server knows', () => {
    const b = {person: defaultLook('sol'), move: 'laugh', n: 3};
    expect(readBody(JSON.parse(JSON.stringify(b)))).toEqual(b); expect(JSON.stringify({...b, person: {...b.person, skin: '#aabbcc', hair: '#aabbcc', top: '#aabbcc', bottom: '#aabbcc'}}).length).toBeLessThan(400);
    for (const bad of [{...b, move: 'explode'}, {...b, n: -1}, {...b, n: 1.5}, {...b, person: null}, [], null, 'x']) expect(readBody(bad)).toBeNull();
    for (const p of people) expect(isLook(standIn(p.id))).toBe(true);
    expect(standIn('aarav')).toBeNull(); for (const g of GESTURES) expect(kitMoves).toContain(g);
  });
  it('lose detail with distance and do not flicker at the edges', () => {
    expect([1, 25, 100, 400].map((d) => detailAt(d, 'mid'))).toEqual(['near', 'mid', 'far', 'none']);
    expect(detailAt(DETAIL.near + .5, 'near')).toBe('near'); expect(detailAt(DETAIL.near + .5, 'mid')).toBe('mid');
    expect(stepOf('near', true)).toBe(0); expect(stepOf('far', true)).toBeGreaterThan(stepOf('mid', true)); expect(stepOf('near', false)).toBeGreaterThan(.2);
  });
  // The bodies are generated, never committed, so this runs where they were built.
  it.runIf(existsSync('../assets/export/assets/people/sol.glb'))('are rigged models: 80 bones, parents first, a speaking face, lighter copies', () => {
    for (const p of people) for (const kind of ['near', 'far'] as const) {
      const b = readFileSync('../assets/export' + personUrl(p.id, kind)), g = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))), joints: number[] = g.skins[0].joints;
      expect(joints).toHaveLength(80); const roots = g.nodes.map((_: unknown, i: number) => i).filter((i: number) => !g.nodes.some((n: {children?: number[]}) => n.children?.includes(i)));
      expect(roots.filter((i: number) => joints.includes(i)), p.id).toEqual([]); expect(b.length).toBeLessThan(kind === 'near' ? 4.5e6 : .8e6);
      const tris = (name: string) => g.meshes.find((m: {name: string}) => m.name === name).primitives.reduce((n: number, q: {indices: number}) => n + g.accessors[q.indices].count / 3, 0);
      if (kind === 'far') { expect(tris('Mid')).toBeLessThanOrEqual(2320); expect(tris('Far')).toBeLessThanOrEqual(620); }
      else { const face = g.meshes.find((m: {name: string}) => m.name === 'Face'); expect(face.primitives[0].targets.length).toBeGreaterThanOrEqual(60); }
    }
  });
});

describe('character controller', () => {
  const flat: Floor = {half: 50, height: () => 0}, run = (w: Walk, i: Parameters<typeof step>[1], s: number, f = flat) => { for (let k = 0; k < s * 60; k++) w = step(w, i, f, 1 / 60); return w; };
  it('speeds up over time and stops in under half a second', () => {
    let w = step(stand(0, 0, flat), {x: 0, z: 1}, flat, 1 / 60); expect(w.vz).toBeGreaterThan(0); expect(w.vz).toBeLessThan(.3);
    w = run(w, {x: 0, z: 1, run: true}, 1.5); expect(w.vz).toBeCloseTo(PACES.run); w = run(w, {x: 0, z: 0}, .45); expect(Math.hypot(w.vx, w.vz)).toBeLessThan(.01);
  });
  it('turns to face where it walks instead of snapping', () => { const w = step(stand(0, 0, flat, 0), {x: 1, z: 0}, flat, 1 / 60); expect(w.yaw).toBeGreaterThan(0); expect(w.yaw).toBeLessThan(.3); expect(run(w, {x: 1, z: 0}, 1).yaw).toBeCloseTo(Math.PI / 2, 2); });
  it('walks at the same place at any frame rate', () => { let a = stand(0, 0, flat), b = a; for (let i = 0; i < 120; i++) a = step(a, {x: 0, z: 1}, flat, 1 / 60); for (let i = 0; i < 60; i++) b = step(b, {x: 0, z: 1}, flat, 1 / 30); expect(Math.abs(a.z - b.z)).toBeLessThan(.06); });
  it('jumps as high as a person and lands once', () => {
    let w = step(stand(0, 0, flat), {x: 0, z: 0, jump: true}, flat, 1 / 60), top = 0; const states = new Set<string>();
    for (let i = 0; i < 90; i++) { w = step(w, {x: 0, z: 0}, flat, 1 / 60); top = Math.max(top, w.y); states.add(w.state); }
    expect(top).toBeGreaterThan(.35); expect(top).toBeLessThan(.6); expect([...states]).toEqual(['jumpStart', 'jumpAir', 'jumpLand', 'ground']); expect(w.y).toBe(0);
  });
  it('climbs stairs and is stopped by a wall', () => {
    const stairs: Floor = {half: 50, height: (_, z) => Math.max(0, Math.floor(z / .3)) * .17}; expect(run(stand(0, -.5, stairs), {x: 0, z: 1}, 2, stairs).y).toBeGreaterThan(1);
    const wall: Floor = {half: 50, height: (_, z) => z > 1 ? 1 : 0}, w = run(stand(0, 0, wall), {x: .6, z: 1}, 3, wall); expect(w.z).toBeLessThanOrEqual(1); expect(w.x).toBeGreaterThan(1);
  });
  it('the course slope and stairs meet the deck', () => { expect(courseHeight(-4, -7.59)).toBeCloseTo(1.36, 1); expect(courseHeight(-.6, -8)).toBeCloseTo(1.36); expect(courseHeight(-.6, -7.55)).toBeCloseTo(1.19); expect(courseHeight(-.6, -4.9)).toBe(0); });
});

describe('two-bone reach', () => {
  const a = new Vector3(0, 1, 0), b = new Vector3(0, .5, .05), c = new Vector3(0, 0, 0), pole = new Vector3(0, 0, 1), l1 = a.distanceTo(b), l2 = b.distanceTo(c);
  it('lands on a reachable point, keeps both lengths and the knee in front', () => { const t = new Vector3(.1, .3, .1), r = twoBone(a, b, c, t, pole); expect(r.end.distanceTo(t)).toBeLessThan(1e-6); expect(r.mid.distanceTo(a)).toBeCloseTo(l1); expect(r.mid.distanceTo(r.end)).toBeCloseTo(l2); expect(r.mid.z).toBeGreaterThan(0); });
  it('stretches towards a point out of reach without breaking', () => { const r = twoBone(a, b, c, new Vector3(0, -5, 0), pole); expect(r.end.distanceTo(a)).toBeLessThanOrEqual(l1 + l2); expect(Number.isFinite(r.mid.x + r.mid.y + r.mid.z)).toBe(true); });
});

describe('lip sync', () => {
  it('closes the lips for m, b and p and opens them for a', () => { const {shapes, length} = speak('Mama'); expect(shapes.map((s) => s.v)).toEqual(['PP', 'aa', 'PP', 'aa']); expect(mouthAt(shapes, shapes[1].at + .06).aa).toBeGreaterThan(.5); expect(mouthAt(shapes, length + 1)).toEqual({}); });
  it('is still in silence and rounds or hisses with the sound', () => { expect(mouthFromBands(0, 0, 0)).toEqual({}); expect(mouthFromBands(.8, .1, 0).O).toBeGreaterThan(.3); expect(mouthFromBands(.05, .1, .8).SS).toBeGreaterThan(.3); });
});

describe('villager days', () => {
  it('everyone works by day, is indoors at night, and has something to say', () => {
    for (const t of TRADES) { for (const h of [0, 3, 22.5]) expect(taskAt(t, h).spot).toBe('indoors'); expect(new Set([9, 12, 15, 19].map((h) => taskAt(t, h).doing)).size).toBeGreaterThan(1); for (let h = 0; h < 24; h += .5) { const q = taskAt(t, h); expect(kitMoves).toContain(q.move); q.asides.forEach((m) => expect(kitMoves).toContain(m)); } }
    for (const topic of ['hello', 'doing', 'place', 'bye'] as const) for (let n = 0; n < 4; n++) expect(lineFor(topic, 'Wren', taskAt('maker', 9), 9, n)).toMatch(/^[A-Z].+[.?!]$/);
  });
});
