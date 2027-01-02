import {Bone, BufferGeometry, Group, Mesh, MeshBasicMaterial, Object3D, Quaternion, Vector3} from 'three';
import {describe, expect, it} from 'vitest';
import {BodyLayer} from '../src/avatar-pack/body-layer';
import {speak} from '../src/avatar-pack/lip-sync';
import {Listening, MOODS, Saying, spoken, type Mood} from '../src/avatar-pack/moods';
import {FEELS as CITY, feels as cityFeels} from '../src/worlds/city/feelings';
import {guide, allKeepers as keepers} from '../src/worlds/city/keepers';
import {FEELS, feels, GLAD, TONIGHT} from '../src/worlds/living-earth/tale/feelings';
import {PEOPLE} from '../src/worlds/living-earth/tale/places';
import {NODES} from '../src/worlds/living-earth/tale/talk';
import {utter, voice} from '../src/worlds/living-earth/tale/voice';

const run = (s: Saying, seconds: number, o?: Parameters<Saying['tick']>[1]) => { const l = []; for (let t = 0; t < seconds; t += 1 / 30) l.push(s.tick(1 / 30, o)); return l; };
const LINE = 'Mama arrived with a map, and nobody asked about the path.';

describe('a line that is said', () => {
  it('moves the mouth as long as its words last, and no longer', () => {
    const s = new Saying(); s.start(LINE, 'happy'); const long = speak(LINE).length, l = run(s, long + 4), last = l.findLastIndex((q) => q.mouth && Object.keys(q.mouth).length) / 30;
    expect(long).toBeGreaterThan(2); expect(last).toBeGreaterThan(long - .6); expect(last).toBeLessThanOrEqual(long + .04);
    expect(l.at(-1)).toMatchObject({on: false, mouth: null, feeling: null, warmth: .8}); expect(l.filter((q) => q.mouth && Object.values(q.mouth).some((v) => v > .4)).length).toBeGreaterThan(l.length / 5);
  });
  it('is not spoken where it stands in brackets, but still felt', () => {
    expect(spoken('… Thank you. (They mean it.)')).toBe('… Thank you.'); const s = new Saying(); s.start('(Sol says nothing, for exactly the right amount of time.)', 'happy');
    const l = run(s, 4); expect(l.every((q) => !q.on && !q.mouth)).toBe(true); expect(l[20].feeling).toEqual(MOODS.happy); expect(l.at(-1)!.feeling).toBeNull();
  });
  it('costs nothing where no face can be seen, and still ends in time', () => {
    const s = new Saying(); s.start(LINE, 'sad'); const l = run(s, 8, {close: false}); expect(l.every((q) => !q.mouth && !q.feeling)).toBe(true); expect(l[0].on).toBe(true); expect(l.at(-1)!.on).toBe(false);
  });
  it('is calmer for whoever wants little motion: a smaller mouth, brows that rest', () => {
    const a = new Saying(), b = new Saying(); a.start(LINE, 'worried'); b.start(LINE, 'worried'); const x = run(a, 3), y = run(b, 3, {calm: true}), top = (l: typeof x) => Math.max(...l.flatMap((q) => Object.values(q.mouth ?? {})));
    expect(top(y)).toBeLessThan(top(x) * .7); expect(new Set(y.map((q) => q.feeling?.browInnerUp)).size).toBe(1); expect(new Set(x.map((q) => q.feeling?.browInnerUp)).size).toBeGreaterThan(5);
  });
  it('starts anew with the next line and can be cut short', () => { const s = new Saying(); s.start(LINE); run(s, 1); s.stop(); expect(s.tick(.01).on).toBe(false); s.start('Oh.'); expect(s.tick(.01).on).toBe(true); });
});

describe('feelings', () => {
  it('differ from each other by at least one clear shape, never past what the faces can carry', () => {
    const all = Object.entries(MOODS) as [Mood, Record<string, number>][]; for (const [, m] of all) for (const v of Object.values(m)) { expect(v).toBeGreaterThan(0); expect(v).toBeLessThanOrEqual(2); }
    for (const [a, x] of all) for (const [b, y] of all) if (a !== b) expect(Math.max(...[...Object.keys(x), ...Object.keys(y)].map((n) => Math.abs((x[n] ?? 0) - (y[n] ?? 0)))), a + ' and ' + b).toBeGreaterThan(.2);
  });
  it('come within a third of a second on a body and leave nothing behind', () => {
    const root = new Group(), mesh = new Mesh(new BufferGeometry(), new MeshBasicMaterial()); root.add(new Bone(), mesh); mesh.morphTargetDictionary = {mouthSmileLeft: 0, browInnerUp: 1, viseme_aa: 2}; mesh.morphTargetInfluences = [0, 0, 0];
    const b = new BodyLayer(root), a = mesh.morphTargetInfluences, go = (s: number, feeling: Record<string, number> | null) => { for (let t = 0; t < s; t += 1 / 60) { b.restore(); b.update(1 / 60, {planted: true, speed: 0, face: true, feeling}); } };
    go(.05, {mouthSmileLeft: 1.8}); expect(a[0]).toBeGreaterThan(.2); expect(a[0]).toBeLessThan(1.2); go(.28, {mouthSmileLeft: 1.8}); expect(a[0]).toBeGreaterThan(1.6);
    go(.05, {browInnerUp: .9}); expect(a[0]).toBeGreaterThan(.5); go(1.5, null); b.restore(); expect(a).toEqual([0, 0, 0]);
  });
});

/** The hosts of the arrival have their lines under names of their own (tale/arrival-talk.ts). */
const HOST: Record<string, RegExp> = {ilan: /^ar-h/, nerin: /^ar-(n|a\d)/, cass: /^ar-c/};
describe('who feels what', () => {
  it('names only lines that the story has, each once', () => {
    for (const n of FEELS.keys()) expect(NODES[n], n).toBeDefined(); expect(feels('hub-wren')).toBe('happy'); expect(feels('o-spring')).toBeNull();
    for (const p of PEOPLE) { expect(MOODS[GLAD[p.id]]).toBeDefined(); expect(MOODS[TONIGHT[p.id]]).toBeDefined(); expect(new Set([...FEELS].filter(([n]) => (HOST[p.id] ?? new RegExp('^' + p.id[0] + '-')).test(n)).map(([, m]) => m)).size, p.id).toBeGreaterThan(2); }
  });
  it('covers every keeper of the city by the words they really say', () => {
    expect(Object.keys(CITY).sort()).toEqual(keepers.map((k) => k.id).sort()); for (const k of keepers) k.words.lines.forEach((t, i) => expect(cityFeels(t), t).toBe(CITY[k.id].lines[i]));
    expect(cityFeels(guide.hello)).toBe('happy'); expect(cityFeels('Something else.')).toBeNull();
  });
  it('one voice at a time, and an old line does not end a newer one', () => { const end = utter('oriel', 'Oh.', 'sad'); expect(voice()).toMatchObject({who: 'oriel', mood: 'sad'}); const next = utter('wren', 'Sit, sit.'); end(); expect(voice()?.who).toBe('wren'); next(); expect(voice()).toBeNull(); });
});

describe('listening', () => {
  it('waits a moment, then nods or raises the brows now and then, and rests the moment nobody speaks', () => {
    const l = new Listening(), run = (seconds: number) => { let nod = 0, brow = 0, moving = 0; for (let i = 0; i < seconds * 60; i++) { const h = l.tick(1 / 60, true); nod = Math.max(nod, h.nod); brow = Math.max(brow, h.brow); if (h.nod || h.brow) moving++; } return { nod, brow, share: moving / (seconds * 60) }; };
    expect(run(1.3)).toEqual({ nod: 0, brow: 0, share: 0 });
    const all = run(30); expect(all.nod).toBeGreaterThan(0.9); expect(all.brow).toBeGreaterThan(0.9); expect(all.share).toBeLessThan(0.3);
    expect(l.tick(1 / 60, false)).toEqual({ nod: 0, brow: 0 });
  });
  it('bows the head on the body, also while the movement kit has it, and not while walking or speaking', () => {
    const bow = (more: object) => { const root = new Group(), neck = new Object3D(), head = new Object3D(); neck.name = 'Neck'; head.name = 'Head'; neck.position.y = 1.5; head.position.y = 0.1; neck.add(head); root.add(neck);
      const layer = new BodyLayer(root); let low = 0; for (let i = 0; i < 200; i++) { layer.restore(); layer.update(1 / 60, { planted: true, speed: 0, face: true, listening: true, ...more }); low = Math.min(low, new Vector3(0, 0, 1).applyQuaternion(head.getWorldQuaternion(new Quaternion())).y); } return low; };
    expect(bow({})).toBeLessThan(-0.1);
    expect(bow({ speed: 1.2 })).toBe(0); expect(bow({ mouth: { aa: 0.5 } })).toBe(0); expect(bow({ listening: false })).toBe(0);
  });
});
