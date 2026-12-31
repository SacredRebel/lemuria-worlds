// Things people do: work, garden, play, practice, dance and spells, out of Carnegie Mellon's recordings (mocap.cs.cmu.edu, free for any use) and Mixamo clips. The Mixamo ones are not shipped any more (docs/MOVES-SOURCES.md); free/acts.mjs made those that stand in for them.
//   node scripts/movement/acts.mjs <folder with bvh/ and mix/> <out> <name,name|mix>
import {readFileSync, writeFileSync, readdirSync} from 'node:fs';import {join} from 'node:path';
import * as T from 'three';import {bvh, base} from './bvh.mjs';import {toMove} from './convert.mjs';import {denseSource} from './dense.mjs';import {unpack} from '../../src/movement/move-file.mjs';
const [dir, out, only] = process.argv.slice(2), NAME = {LowerBack: 'Spine', Spine: 'Spine1', Spine1: 'Spine2'}, UP = new T.Vector3(0, 1, 0);
// name: [recording, from, to (seconds), shortest and longest loop | 0 = played once, 'travel' for a way of walking]
const A = {
  rake: ['80_34', 4.5, 13, [1.2, 5]], dig: ['80_05', 1.2, 9, [1.5, 6]], 'dig-slow': ['79_04', 1.2, 7, [1, 4]], 'plant-flower': ['80_09', 3.3, 12.2, 0], 'plant-tree': ['79_26', .8, 8.2, 0], 'plant-row': ['80_20', 2, 15.5, [2, 6]], 'pet-animal': ['80_08', 1.2, 4.2, [.8, 2.6]], 'feed-hand': ['79_27', .8, 7, 0],
  'chop-wood': ['79_01', .3, 3.9, [1, 3]], axe: ['80_71', 1, 8.6, [.8, 3]], hammer: ['62_07', 2.4, 7.2, [.5, 3]], saw: ['62_03', 4.2, 9.7, [.6, 3]], screw: ['62_04', 3.2, 9, [.6, 3]], build: ['62_10', 1.5, 15.6, [3, 9]],
  sweep: ['143_28', .3, 4.1, [.5, 2]], broom: ['13_23', 2, 21, [2, 6]], mop: ['14_13', 8, 26.5, [2, 7]], paint: ['80_69', 10, 34, [4, 12]], 'wash-window': ['13_20', 10, 32, [2, 8]], cook: ['79_10', .8, 5.2, [.6, 3]], eat: ['80_33', 2, 14, [2, 7]], drink: ['79_38', .7, 4.2, 0],
  fish: ['80_12', 1.2, 12.8, 0], 'fish-wait': ['79_34', 3, 5.2, [.8, 2]], row: ['79_95', 1.1, 7, [.6, 3]], 'pick-up': ['137_27', 5, 7.4, 0], 'pick-low': ['26_09', .5, 3.7, 0], 'pick-graceful': ['137_22', 4.8, 8.2, 0], 'lift-box': ['115_06', .4, 1.5, 0], 'carry-box': ['111_36', 1, 12, [.8, 2.5], 'travel'], push: ['81_05', 2.5, 10.4, [1, 3.2], 'travel'], swing: ['79_30', 1.4, 5.8, [.8, 2.5]], catch: ['143_20', 2.9, 4.6, 0],
  'tai-chi': ['12_04', 9, 75, 0], 'yoga-balance': ['111_39', .2, 18.5, 0], 'yoga-triangle': ['111_39', 19, 33.8, 0], 'yoga-sun': ['113_28', .8, 21.5, 0], stand1: ['49_18', .2, 8.8, 0], stretch: ['42_01', .8, 9.4, 0], whirl: ['55_01', .4, 14.4, [2, 7]], ballet: ['05_02', 2.6, 9, 0], hopscotch: ['75_13', .1, 2.8, 0]};
const CHECK = ['LeftFoot', 'RightFoot', 'LeftLeg', 'RightLeg', 'LeftHand', 'RightHand', 'LeftForeArm', 'RightForeArm', 'Head'], open = {}, made = {};
const read = (f) => open[f] ??= ((g) => (i) => Object.fromEntries(Object.entries(g(i)).filter(([k]) => !/Thumb|Finger|Index|Joint|Neck1/.test(k)).map(([k, v]) => [NAME[k] ?? k, {p: v.p.multiplyScalar(5.644), r: v.r}])))(bvh(readFileSync(join(dir, 'bvh', f + '.bvh'), 'utf8')));
const save = (name, source, o) => { const m = toMove(source, base, {name, ...o}); writeFileSync(join(out, 'act-' + name + '.move'), m.bytes); unpack(m.bytes.buffer.slice(m.bytes.byteOffset, m.bytes.byteOffset + m.bytes.byteLength)); made[name] = {T: +m.seconds.toFixed(2), loop: !!o.loop, pace: +(m.pace ?? 0).toFixed(2)}; return m; };
function act(name) {
  const [file, from, to, loop, travel] = A[name], F = read(file), rest = F(0), P = []; for (let f = Math.round(from * 120) + 1; f < to * 120; f += 4) P.push(F(f));
  { const low = (l) => Math.min(...l.flatMap((o) => [o.LeftToeBase.p.y, o.RightToeBase.p.y])), up = low(P) - low([rest]); const mid = rest.Hips.p.clone(); for (const o of new Set(Object.values(rest))) { o.p.y += up; o.p.x -= mid.x; o.p.z -= mid.z; } }
  const yaw = P.map((o) => Math.atan2(-(o.LeftUpLeg.p.z - o.RightUpLeg.p.z), o.LeftUpLeg.p.x - o.RightUpLeg.p.x)); let i = 0, j = P.length - 1, turn = yaw[0], fit = 0;
  if (loop) { const L = P.map((o, i) => CHECK.flatMap((b) => { const v = o[b].p.clone().sub(o.Hips.p).applyAxisAngle(UP, -yaw[i]); return [v.x, v.y, v.z]; }).concat(o.Hips.p.y * 2)); let best = [1e9];
    for (let a = 3; a < P.length; a++) for (let n = Math.round(loop[0] * 30); n <= loop[1] * 30 && a + n + 3 < P.length; n++) { const b = a + n, w = P[a].Hips.p, v = P[b].Hips.p, way = Math.hypot(v.x - w.x, v.z - w.z), d = yaw[a] - yaw[b]; if (travel ? way / n * 30 < .3 : 0) continue;
      let s = 2 * Math.atan2(Math.sin(d), Math.cos(d)) ** 2 + (travel ? 0 : 4 * way * way); for (const k of [0, -2, 2]) { if (s >= best[0]) break; for (let q = 0; q < L[a].length; q++) s += (L[a + k][q] - L[b + k][q]) ** 2; } if (s < best[0]) best = [s, a, b]; }
    [fit, i, j] = best; turn = yaw[i]; if (travel) turn = Math.atan2(P[j].Hips.p.x - P[i].Hips.p.x, P[j].Hips.p.z - P[i].Hips.p.z); }
  const q = new T.Quaternion().setFromAxisAngle(UP, -turn), at = P[i].Hips.p.clone().setY(0), R = P.slice(i, j + 1).map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, {p: v.p.clone().sub(at).applyQuaternion(q), r: q.clone().multiply(v.r)}]))), N = R.length - 1;
  const m = save(name, {rest, seconds: N / 30, at: (t) => { const g = Math.min(N, t * 30), k = Math.min(N - 1, Math.floor(g)), u = g - k; return Object.fromEntries(Object.keys(R[k]).map((b) => [b, {p: R[k][b].p.clone().lerp(R[k + 1][b].p, u), r: R[k][b].r.clone().slerp(R[k + 1][b].r, u)}])); }}, {kind: travel ?? 'still', loop: !!loop});
  console.log(name.padEnd(15), loop ? 'loop fit ' + fit.toFixed(3) : 'once', m.seconds.toFixed(2) + 's', 'from', (from + i / 30).toFixed(1), travel ? 'pace ' + m.pace.toFixed(2) : '');
}
if (only === 'mix') {
  // three's FBX reader drops a turn that has only one or two of its three angles (the arms, mostly), so the clips are written out first: dense.py
  const loops = JSON.parse(readFileSync(join(dir, 'mix', 'loops.json')));
  for (const f of readdirSync(join(dir, 'mix')).filter((f) => f.endsWith('.dense.json'))) { const id = f.replace('.dense.json', ''); try { const m = save(id, denseSource(join(dir, 'mix', f)), {kind: 'still', loop: !!loops[id]}); console.log(id.padEnd(22), loops[id] ? 'loop' : 'once', m.seconds.toFixed(2)); } catch (e) { console.log(id, 'FAIL', e.message); } }
} else for (const n of only === 'all' ? Object.keys(A) : only.split(',')) try { act(n); } catch (e) { console.log(n, 'FAIL', e.message); }
writeFileSync(join(out, `acts-${only.slice(0, 5)}.json`), JSON.stringify(made));
