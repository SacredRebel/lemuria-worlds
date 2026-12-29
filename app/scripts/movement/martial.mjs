// Practice moves: martial forms from Carnegie Mellon's recordings (mocap.cs.cmu.edu, free for any use), and tai chi, qigong,
// yoga and ninja moves posed in code (martial-poses.mjs) where no recording exists.
//   node scripts/movement/martial.mjs <folder with the CMU .bvh files> <out> [name,name|all] [sticks.json]
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';import {join} from 'node:path';
import * as T from 'three';import {bvh, base} from './bvh.mjs';import {toMove} from './convert.mjs';import {unpack} from '../../src/movement/move-file.mjs';
import {POSED, posed} from './martial-poses.mjs';import './martial-forms.mjs';
const [dir, out, only = 'all', sticks] = process.argv.slice(2), UP = new T.Vector3(0, 1, 0), NAME = {LowerBack: 'Spine', Spine: 'Spine1', Spine1: 'Spine2'};
// name: [recording, from, to (seconds)]
const CMU = {
  'kata-heian': ['135_06', 1, 28], 'kata-bassai': ['135_01', 2, 51], 'kata-empi': ['135_02', 1, 43], 'karate-front-kick': ['135_04', .2, 8], 'karate-roundhouse': ['135_07', .2, 12.3], 'karate-step-punch': ['135_09', .2, 18], 'karate-knife-hand': ['135_10', .2, 17.3], 'karate-side-kick': ['135_11', .2, 20],
  'sword-form': ['02_08', .3, 12.6], 'bow-to-teacher': ['113_02', .2, 3.8], backflip: ['88_01', 0, 2], 'side-flip': ['90_08', 1.1, 3], 'ninja-cartwheel': ['49_06', .9, 4.4], 'jump-spin-kick': ['88_06', 0, 2], 'ninja-roll': ['127_23', 0, 3], 'ninja-sneak': ['139_29', 2, 17]};
const LOOP = {};
const read = (f) => ((g) => (i) => Object.fromEntries(Object.entries(g(i)).filter(([k]) => !/Thumb|Finger|Index|Joint|Neck1/.test(k)).map(([k, v]) => [NAME[k] ?? k, {p: v.p.multiplyScalar(5.644), r: v.r}])))(bvh(readFileSync(join(dir, f + '.bvh'), 'utf8')));
function recorded(name) {
  const [file, from, to] = CMU[name], F = read(file), rest = F(0), P = [], frames = +/Frames:\s*(\d+)/.exec(readFileSync(join(dir, file + ".bvh"), "utf8"))[1]; for (let f = Math.round(from * 120) + 1; f < to * 120 && f < frames; f += 4) P.push(F(f));
  const low = (l) => Math.min(...l.flatMap((o) => [o.LeftToeBase.p.y, o.RightToeBase.p.y])), up = low(P) - low([rest]), mid = rest.Hips.p.clone(); for (const o of Object.values(rest)) { o.p.y += up; o.p.x -= mid.x; o.p.z -= mid.z; }
  const o = P[0], yaw = Math.atan2(-(o.LeftUpLeg.p.z - o.RightUpLeg.p.z), o.LeftUpLeg.p.x - o.RightUpLeg.p.x), q = new T.Quaternion().setFromAxisAngle(UP, -yaw), at = o.Hips.p.clone().setY(0), N = P.length - 1;
  const R = P.map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, {p: v.p.clone().sub(at).applyQuaternion(q), r: q.clone().multiply(v.r)}])));
  return {source: {rest, seconds: N / 30, at: (t) => { const g = Math.min(N, t * 30), k = Math.min(N - 1, Math.floor(g)), u = g - k; return Object.fromEntries(Object.keys(R[k]).map((b) => [b, {p: R[k][b].p.clone().lerp(R[k + 1][b].p, u), r: R[k][b].r.clone().slerp(R[k + 1][b].r, u)}])); }}, base};
}
mkdirSync(out, {recursive: true});const lines = {}, made = {};
for (const name of only === 'all' ? [...Object.keys(CMU), ...Object.keys(POSED)] : only.split(',')) try {
  const posedOne = POSED[name], {source, base: b} = posedOne ? posed(name) : recorded(name), loop = !!(posedOne?.loop || LOOP[name]);
  const m = toMove(source, b, {name, kind: 'still', loop}); unpack(m.bytes.buffer.slice(m.bytes.byteOffset, m.bytes.byteOffset + m.bytes.byteLength));
  writeFileSync(join(out, 'act-' + name + '.move'), m.bytes); made[name] = +m.seconds.toFixed(2); console.log(name.padEnd(20), loop ? 'loop' : 'once', made[name] + 's', (m.bytes.length / 1024).toFixed(0) + 'kB');
  if (sticks) { const P = [['Hips','Spine','Spine1','Spine2','Neck','Head'],['Spine2','LeftArm','LeftForeArm','LeftHand','LeftHandMiddle1'],['Spine2','RightArm','RightForeArm','RightHand','RightHandMiddle1'],['Hips','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase'],['Hips','RightUpLeg','RightLeg','RightFoot','RightToeBase']], rows = [];
    for (let t = 0; t <= source.seconds + 1e-6; t += .1) { const o = source.at(t); rows.push(P.map((l) => l.filter((k) => o[k]).map((k) => [o[k].p.x, o[k].p.y, o[k].p.z].map((v) => +v.toFixed(3))))); } lines[name] = rows; }
} catch (e) { console.log(name, 'FAIL', e.stack); }
if (sticks) writeFileSync(sticks, JSON.stringify(lines));
