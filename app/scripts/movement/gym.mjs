// Gym exercises made from key poses: writes assets/source/moves-2026-12-28/acts/act-gym-<name>.move. No recording.
//   node scripts/movement/gym.mjs [folder]
// Directions are seen from the body: x to its left, y up, z ahead. Hands and ankles are placed by two-bone reach, then turned into bone turns.
import {writeFileSync} from 'node:fs';import {join} from 'node:path';
import * as T from 'three';
import {AT, BONES, COUNT} from '../../src/movement/bones.mjs';
import {CANON} from '../../src/movement/canon.mjs';
import {pack, unpack} from '../../src/movement/move-file.mjs';

const out = process.argv[2] ?? join(import.meta.dirname, '../../../assets/source/moves-2026-12-28/acts');
const SIZE = .92, THIGH = .44, SHIN = .43, UPPER = .29, FORE = .27, FPS = 30, V = (a) => new T.Vector3(...a), Q = () => new T.Quaternion();
const canon = (n) => V(CANON[AT[n]]).normalize();
const euler = (x, y = 0, z = 0) => Q().setFromEuler(new T.Euler(x * Math.PI / 180, y * Math.PI / 180, z * Math.PI / 180, 'YXZ'));
/** The turn that puts a bone, carried by `base`, pointing along `dir`. */
const aim = (base, bone, dir) => Q().setFromUnitVectors(canon(bone).applyQuaternion(base), V(dir).normalize()).multiply(base);
/** Two bones from their root to `to` (relative to the root), the joint between them pushed towards `pole`: the two directions. */
function bend(to, a, b, pole) {
  const t = V(to), d = Math.min(Math.max(t.length(), Math.abs(a - b) + .001), a + b - .001); t.setLength(d);
  const along = (a * a - b * b + d * d) / (2 * d), u = t.clone().normalize(), p = V(pole); p.addScaledVector(u, -p.dot(u)).normalize();
  const mid = u.clone().multiplyScalar(along).addScaledVector(p, Math.sqrt(Math.max(0, a * a - along * along)));
  return [mid.toArray(), t.clone().sub(mid).toArray()];
}
/** The standing body: where the hips are above the ankles, as the moves measure it. */
export const HIP = THIGH + SHIN - .005;
/**
 * A pose: hips [x,y,z] metres off standing; pitch of hips and each spine part, head (degrees); arms {l, r}: {at: [out, up, ahead] from the shoulder in the chest's frame, pole}
 * or {dir: [upper, fore]} in the body's frame; legs {l, r}: {ankle: [out, y above standing ankle, z ahead of the standing place], pole, foot: 'flat'|'along'};
 * grip 0..1 closes the fingers.
 */
function turns(p) {
  const D = Array(COUNT), hips = euler(p.pitch ?? 0, p.turn ?? 0); D[AT.Hips] = hips;
  let chest = hips; for (const n of ['Spine', 'Spine1', 'Spine2']) D[AT[n]] = chest = chest.clone().multiply(euler((p.spine ?? 0) / 3, (p.twist ?? 0) / 3, (p.roll ?? 0) / 3));
  D[AT.Neck] = chest.clone().multiply(euler((p.head ?? 0) / 2)); D[AT.Head] = D[AT.Neck].clone().multiply(euler((p.head ?? 0) / 2));
  for (const [s, side, key] of [[1, 'Left', 'l'], [-1, 'Right', 'r']]) {
    const a = p.arms[key] ?? p.arms.both, mirror = (v) => [v[0] * s, v[1], v[2]];
    let dir = a.dir?.map(mirror);
    if (!dir) { const to = V(mirror(a.at)).applyQuaternion(chest), pole = V(mirror(a.pole ?? [.6, -.6, -.5])).applyQuaternion(chest); dir = bend(to.toArray(), UPPER, FORE, pole.toArray()); }
    D[AT[side + 'Shoulder']] = chest;
    const up = D[AT[side + 'Arm']] = aim(chest, side + 'Arm', dir[0]), fore = D[AT[side + 'ForeArm']] = aim(up, side + 'ForeArm', dir[1]); D[AT[side + 'Hand']] = fore;
    for (const f of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) { let prev = fore; for (const i of [1, 2, 3]) prev = D[AT[`${side}Hand${f}${i}`]] = prev.clone().multiply(euler(0, 0, -s * (p.grip ?? .25) * (f === 'Thumb' ? (p.grip > 1.4 ? 40 : 15) : 55))); }
    const l = p.legs[key] ?? p.legs.both;
    // ankle in the body's frame, from the hip joint: the standing ankle is HIP below the hips
    const at = [s * l.ankle[0] - (p.hips[0] ?? 0), l.ankle[1] - HIP - (p.hips[1] ?? 0), l.ankle[2] - (p.hips[2] ?? 0)];
    const [th, sh] = bend(at, THIGH, SHIN, mirror(l.pole ?? [.1, 0, 1]));
    const thigh = D[AT[side + 'UpLeg']] = aim(hips, side + 'UpLeg', th), shin = D[AT[side + 'Leg']] = aim(thigh, side + 'Leg', sh);
    D[AT[side + 'Foot']] = D[AT[side + 'ToeBase']] = l.foot === 'along' ? shin : euler(l.foot ?? 0, s * 6);
  }
  return D;
}
const lerp = (a, b, u) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], u)) : typeof a === 'number' ? a + (b - a) * u : typeof a === 'object' ? Object.fromEntries(Object.keys(a).map((k) => [k, lerp(a[k], b[k], u)])) : a;
const ease = (u) => u * u * (3 - 2 * u);
/** keys: [time 0..1, pose]; the first is also the last. */
function make(name, {seconds, keys, stand = false}) {
  const n = Math.round(seconds * FPS) + 1, t = new Float32Array(n * COUNT * 4), hips = new Float32Array(n * 3);
  const ring = [...keys, [1, keys[0][1]]];
  for (let f = 0; f < n; f++) {
    const at = f / (n - 1); let i = 0; while (i < ring.length - 2 && at >= ring[i + 1][0]) i++;
    const [a, A] = ring[i], [b, B] = ring[i + 1], p = lerp(A, B, ease(Math.min(1, Math.max(0, (at - a) / (b - a)))));
    const D = turns(p); D.forEach((q, k) => q.toArray(t, (f * COUNT + k) * 4)); hips.set(p.hips.map((v) => v / SIZE), f * 3);
  }
  for (let f = 1; f < n; f++) for (let b = 0; b < COUNT; b++) { const i = (f * COUNT + b) * 4, j = i - COUNT * 4; if (t[i] * t[j] + t[i + 1] * t[j + 1] + t[i + 2] * t[j + 2] + t[i + 3] * t[j + 3] < 0) for (let k = 0; k < 4; k++) t[i + k] *= -1; }
  const bytes = pack({name: 'gym-' + name, fps: FPS, n, loop: true, turns: t, hips, root: new Float32Array(n * 4), contacts: stand ? [[[0, n - 1]], [[0, n - 1]]] : [[], []]});
  unpack(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)); writeFileSync(join(out, `act-gym-${name}.move`), bytes);
  console.log(name.padEnd(10), seconds + 's', (bytes.length / 1024).toFixed(1) + ' kB');
}

// ---------------------------------------------------------------------------------------------------------------------------
const foot = {ankle: [.14, 0, 0]}, feet = {both: foot};
const whole = (legs) => Object.fromEntries(['l', 'r'].map((k) => [k, {pole: [.1, 0, 1], foot: 0, ...(legs[k] ?? legs.both)}]));
const sides = (arms) => ({l: arms.l ?? arms.both, r: arms.r ?? arms.both});
const pose = (o) => ({hips: [0, -.01, 0], pitch: 0, spine: 0, head: 0, turn: 0, twist: 0, roll: 0, grip: .25, ...o, arms: sides(o.arms ?? {both: {at: [.05, -.55, .03]}}), legs: whole(o.legs ?? feet)});
// bar on the back, hands just outside the shoulders
const onBack = {both: {at: [.16, .02, -.1], pole: [.4, -1, -.4]}};
make('squat', {seconds: 3.2, stand: true, keys: [
  [0, pose({arms: onBack, grip: 1, pitch: 4})], [.45, pose({arms: onBack, grip: 1, hips: [0, -.42, -.22], pitch: 28, spine: 14, head: -30, legs: {both: {ankle: [.16, 0, 0], pole: [.35, 0, 1]}}})],
  [.55, pose({arms: onBack, grip: 1, hips: [0, -.42, -.22], pitch: 28, spine: 14, head: -30, legs: {both: {ankle: [.16, 0, 0], pole: [.35, 0, 1]}}})]]});
// bench press, on the back: the chest's ahead is up
const benchLegs = {both: {ankle: [.24, 0, .5], pole: [.2, 1, .3], foot: 0}};
const bench = (arm) => pose({hips: [0, -.38, 0], pitch: -90, head: 8, grip: 1, arms: {both: arm}, legs: benchLegs});
make('bench', {seconds: 3, keys: [[0, bench({at: [.1, .03, .53], pole: [1, 0, 0]})], [.45, bench({at: [.2, -.04, .17], pole: [1, -.5, -.3]})], [.55, bench({at: [.2, -.04, .17], pole: [1, -.5, -.3]})]]});
// curl: elbows stay by the ribs
const curl = (deg) => ({both: {dir: [[.08, -1, .02], [.1, -Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180)]]}});
make('curl', {seconds: 2.6, stand: true, keys: [[0, pose({arms: curl(8), grip: 1})], [.45, pose({arms: curl(140), grip: 1})], [.55, pose({arms: curl(140), grip: 1})]]});
make('press', {seconds: 2.6, stand: true, keys: [[0, pose({arms: {both: {at: [.13, .06, .1], pole: [.6, -1, .1]}}, grip: 1})], [.45, pose({arms: {both: {at: [.03, .54, .03], pole: [1, 0, 0]}}, grip: 1, head: -4})], [.55, pose({arms: {both: {at: [.03, .54, .03], pole: [1, 0, 0]}}, grip: 1, head: -4})]]});
const hinge = {hips: [0, -.34, -.24], pitch: 48, spine: 12, head: -38, grip: 1, arms: {both: {dir: [[.02, -1, .03], [.02, -1, .05]]}}, legs: {both: {ankle: [.15, 0, 0], pole: [.3, 0, 1]}}};
const tall = pose({grip: 1, arms: {both: {dir: [[.05, -1, .05], [.02, -1, .12]]}}, legs: {both: {ankle: [.15, 0, 0], pole: [.1, 0, 1]}}});
make('deadlift', {seconds: 3.4, stand: true, keys: [[0, tall], [.45, pose(hinge)], [.55, pose(hinge)]]});
const swing = (o) => pose({grip: 1, legs: {both: {ankle: [.22, 0, 0], pole: [.35, 0, 1]}}, ...o});
make('kettlebell', {seconds: 1.8, stand: true, keys: [
  [0, swing({hips: [0, -.24, -.2], pitch: 46, spine: 10, head: -34, arms: {both: {at: [-.15, -.5, -.17], pole: [1, 0, -.3]}}})],
  [.5, swing({hips: [0, 0, .02], pitch: -5, head: 0, arms: {both: {at: [-.15, -.02, .54], pole: [1, -.6, 0]}}})]]});
// hanging from a bar: the hands are glued to it by the page, the arms here only say which way the elbows go
const hang = (y, arm) => pose({hips: [0, y, 0], grip: 1, head: -10, arms: {both: arm}, legs: {both: {ankle: [.09, y + .2, -.25], pole: [.1, 0, 1], foot: 30}}});
make('pullup', {seconds: 3, keys: [[0, hang(.33, {at: [.07, .53, .05], pole: [1, 0, 0]})], [.45, hang(.74, {at: [.12, .17, .14], pole: [.8, -1, -.2]})], [.55, hang(.74, {at: [.12, .17, .14], pole: [.8, -1, -.2]})]]});
const situp = (spine) => pose({hips: [0, -.82, 0], pitch: -90, spine, head: spine * .3, arms: {both: {at: [-.1, .16, .02], pole: [1, .1, -.2]}}, legs: {both: {ankle: [.13, .07, .55], pole: [0, 1, 0], foot: 0}}});
make('situp', {seconds: 3, keys: [[0, situp(2)], [.45, situp(62)], [.55, situp(62)]]});
const plank = (y, head) => pose({hips: [0, y, 0], pitch: 84, head, grip: .15, arms: {both: {dir: [[.05, -1, .02], [-.03, -.02, 1]]}}, legs: {both: {ankle: [.1, .06, -.84], pole: [0, -1, 0], foot: 80}}});
make('plank', {seconds: 4, keys: [[0, plank(-.64, -38)], [.5, plank(-.63, -34)]]});
const stepped = (side) => {
  const front = {ankle: [.13, 0, .48], pole: [.1, 0, 1]}, back = {ankle: [.13, .12, -.42], pole: [0, -.3, 1], foot: 55};
  return pose({hips: [0, -.36, 0], pitch: 6, spine: 4, head: -6, arms: {both: {dir: [[.12, -1, -.04], [.04, -1, .1]]}}, legs: side ? {l: front, r: back} : {l: back, r: front}});
};
const mid = (side) => pose({hips: [0, -.06, side ? -.02 : -.02], arms: {both: {dir: [[.12, -1, 0], [.04, -1, .1]]}}, legs: side ? {l: {ankle: [.13, .1, .24], pole: [.1, 0, 1]}, r: {ankle: [.13, 0, -.1], pole: [.1, 0, 1]}} : {r: {ankle: [.13, .1, .24], pole: [.1, 0, 1]}, l: {ankle: [.13, 0, -.1], pole: [.1, 0, 1]}}});
const rest = pose({arms: {both: {dir: [[.12, -1, 0], [.04, -1, .1]]}}, legs: {both: {ankle: [.13, 0, 0]}}});
make('lunge', {seconds: 6, keys: [rest, mid(1), stepped(1), stepped(1), mid(1), rest, mid(0), stepped(0), stepped(0), mid(0)].map((p, i) => [i / 10, p])});
// rowing: feet fixed on the plates at z .62, the seat rolls
const row = (z, pitch, at, pole) => pose({hips: [0, -.62, z], pitch, grip: 1, head: -pitch * .6, arms: {both: {at, pole}}, legs: {both: {ankle: [.11, .24, .46], pole: [.1, 1, .1], foot: -30}}});
make('rowing', {seconds: 2.6, keys: [[0, row(0, 22, [-.06, -.2, .52], [1, -.6, 0])], [.4, row(-.3, -4, [-.04, -.24, .5], [1, -.6, 0])], [.55, row(-.36, -18, [.02, -.3, .1], [1, -.2, -1])], [.75, row(-.24, 0, [-.04, -.24, .5], [1, -.6, 0])]]});
// cycling: the crank stands at (y .285, z -.23), the saddle at z -.40; the ankle rides 8 cm above the pedal
const pedal = (a) => [.11, .285 + .17 * Math.cos(a) + .09 - .075, -.23 + .17 * Math.sin(a) - .03];
const cycle = (i) => { const a = i / 8 * Math.PI * 2, leg = (o) => ({ankle: pedal(o), pole: [.05, .2, 1], foot: 8 + 14 * Math.sin(o)}); return pose({hips: [0, .03, -.38], pitch: 44, spine: 14, head: -44, grip: 1, arms: {both: {at: [.04, -.3, .42], pole: [.7, -.7, -.2]}}, legs: {l: leg(a), r: leg(a + Math.PI)}}); };
make('bike', {seconds: 1.4, keys: Array.from({length: 8}, (_, i) => [i / 8, cycle(i)])});
// skipping: a small hop for every turn of the rope, wrists circling
const skip = (y, hand) => pose({hips: [0, y - .03, 0], grip: 1, arms: {both: {dir: [[.3, -1, -.08], [.55 + hand * .08, -.45 + hand * .1, .6]]}}, legs: {both: {ankle: [.08, Math.max(0, y) , -.02 * (y > 0)], pole: [.05, 0, 1], foot: y > 0 ? 28 : 0}}});
make('rope', {seconds: .6, keys: [[0, skip(-.035, -1)], [.25, skip(.02, 0)], [.5, skip(.1, 1)], [.75, skip(.04, 0)]]});
// guard stance, left foot leading; the page puts the fists on the bag and the palms on the dummy's arms
const stance = (o) => pose({hips: [0, -.08, 0], pitch: 6, spine: 4, grip: 1.15, legs: {l: {ankle: [.14, 0, .2], pole: [.2, 0, 1]}, r: {ankle: [.16, 0, -.2], pole: [.4, 0, 1]}}, arms: {both: {at: [-.04, -.08, .24], pole: [.5, -1, -.2]}}, ...o});
const jab = stance({twist: -20, hips: [0, -.09, .07], pitch: 9}), cross = stance({twist: 26, hips: [0, -.1, .09], pitch: 10});
make('bag', {seconds: 2.4, stand: true, keys: [[0, stance({})], [.1, stance({twist: 8})], [.22, jab], [.36, stance({})], [.52, stance({twist: -8})], [.66, cross], [.82, stance({})]]});
const lean = (twist) => stance({twist, grip: .4, hips: [0, -.11, 0], spine: 4, head: -4});
make('dummy', {seconds: 7.2, stand: true, keys: [[0, lean(0)], [1 / 6, lean(10)], [2 / 6, lean(-10)], [3 / 6, lean(0)], [4 / 6, lean(12)], [5 / 6, lean(-12)]]});
// stretching: side bends, a forward fold, each shoulder across the chest
const wide = {both: {ankle: [.2, 0, 0], pole: [.15, 0, 1]}};
const reachUp = {both: {dir: [[.12, 1, 0], [-.22, 1, 0]]}};
const tallUp = pose({arms: reachUp, legs: wide, grip: .1});
const bent = (s) => pose({arms: reachUp, legs: wide, roll: s * 30, hips: [s * .06, -.01, 0], grip: .1});
const fold = pose({hips: [0, -.05, -.13], pitch: 68, spine: 45, head: 10, grip: .1, legs: wide, arms: {both: {dir: [[0, -1, .12], [-.08, -1, .12]]}}});
const across = (side) => {
  const out = {dir: [[-.92, -.05, .38], [-1, 0, .05]]}, hold = {dir: [[-.15, -.75, .65], [-.75, .6, .25]]};
  return pose({legs: wide, grip: .3, twist: side ? -8 : 8, arms: side ? {l: out, r: hold} : {r: out, l: hold}});
};
make('stretch', {seconds: 16, stand: true, keys: [
  [0, tallUp], [.07, bent(1)], [.15, bent(1)], [.22, tallUp], [.29, bent(-1)], [.37, bent(-1)], [.44, tallUp],
  [.52, fold], [.62, fold], [.7, across(1)], [.8, across(1)], [.86, across(0)], [.95, across(0)]]});
