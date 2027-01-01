// node arms.mjs <folder of finished moves> : the arms and hands of the free walk, run, sprint and jumps.
// The model knows no fingers, so every hand was a flat board; and in the run the forearm swung from straight behind up to the shoulder.
// Elbows now stay near a right angle, the swing goes from the hip to the chest, the wrists are calm and the fingers loosely closed, as in
// Microsoft Rocketbox's own jog (MIT). Legs, hips, body, length and pace are not touched. Run once on files that came from make.mjs.
import { readFileSync, writeFileSync } from 'node:fs'; import { pack, unpack } from '../../../src/movement/move-file.mjs'; import { AT, COUNT, PARENT } from '../../../src/movement/bones.mjs'; import { CANON } from '../../../src/movement/canon.mjs';
const D = process.argv[2] || new URL('../../../../assets/source/moves-free-2026-12-29/real/', import.meta.url).pathname, OUT = process.argv[3] || D, NOTE = 'arms at ease';
/** elbow: [middle, how much of its swing is left] in degrees between upper arm and forearm; swing: how much of the upper arm's; wrist: how much of its own turning; curl: fingers, 0 flat to 1 the closed hand of the jog. */
const HOW = { rb: { elbow: [92, .34], swing: .9, wrist: .3, curl: .7 }, sa: { elbow: [90, .36], swing: .92, wrist: .3, curl: .75 }, 'laf-b': { wrist: .6, curl: .32 }, jr: { curl: .6 }, jg: { curl: .6 }, jh: { curl: .6 }, jb: { curl: .4 }, js: { curl: .4 }, jm: { curl: .35 }, jl: { curl: .35 }, '../ways/mx-happy_walk': { curl: .35 }, '../ways/mx-swagger_walk': { curl: .4 } };
/** Each finger bone turned away from the one before it, left hand; the right one is its mirror. */
const HAND = JSON.parse(readFileSync(new URL('./hand.json', import.meta.url)));
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], inv = (a) => [-a[0], -a[1], -a[2], a[3]];
const rot = (q, v) => { const r = mul(mul(q, [...v, 0]), inv(q)); return [r[0], r[1], r[2]]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const about = (axis, t) => [...unit(axis).map((v) => v * Math.sin(t / 2)), Math.cos(t / 2)], mix = (a, b, s) => { const d = dot(a, b) < 0 ? -1 : 1; return unit(a.map((v, i) => v * (1 - s) + b[i] * s * d)); }, mean = (l) => unit(l.reduce((s, q) => { const d = dot(s, q) < 0 ? -1 : 1; return s.map((v, i) => v + q[i] * d); }, [0, 0, 0, 0]));
const R = Math.PI / 180, FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
for (const [name, how] of Object.entries(HOW)) {
  const b = readFileSync(D + name + '.move'), m = unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); if (m.note === NOTE) { console.log(name, 'done before'); continue; }
  const get = (f, i) => Array.from(m.turns.subarray((f * COUNT + i) * 4, (f * COUNT + i) * 4 + 4)), set = (f, i, q) => m.turns.set(q, (f * COUNT + i) * 4);
  for (const s of ['Left', 'Right']) {
    const [C, A, F, H] = ['Shoulder', 'Arm', 'ForeArm', 'Hand'].map((n) => AT[s + n]), fr = [...Array(m.n).keys()], rel = (f, i, p) => mul(inv(get(f, p)), get(f, i));
    const arms = fr.map((f) => rel(f, A, C)), wrists = fr.map((f) => rel(f, H, F)), fore = fr.map((f) => rel(f, F, A)), armMid = mean(arms), wristMid = mean(wrists);
    for (const f of fr) {
      const up = how.swing ? mul(get(f, C), mix(armMid, arms[f], how.swing)) : get(f, A); let low = mul(up, fore[f]);
      if (how.elbow) { const u = rot(up, CANON[A]), l = rot(low, CANON[F]), e = Math.PI - Math.acos(Math.max(-1, Math.min(1, dot(u, l)))), goal = (how.elbow[0] + (e / R - how.elbow[0]) * how.elbow[1]) * R; low = mul(about(cross(u, l), e - goal), low); }
      const hand = mul(low, how.wrist === undefined ? wrists[f] : mix(wristMid, wrists[f], how.wrist)); set(f, A, up); set(f, F, low); set(f, H, hand);
      for (const n of FINGERS) for (let k = 1; k < 4; k++) { const i = AT[s + 'Hand' + n + k], [x, y, z, w] = HAND[n + k]; set(f, i, mul(get(f, k === 1 ? H : PARENT[i]), mix([0, 0, 0, 1], s === 'Left' ? [x, y, z, w] : [x, -y, -z, w], how.curl))); }
    }
  }
  writeFileSync(OUT + name + '.move', pack({ ...m, note: NOTE })); console.log(name);
}
