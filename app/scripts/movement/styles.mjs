// Ways of moving: a walk, a run and a way of standing for each, out of 100STYLE (Ian Mason, CC BY 4.0) and Mixamo clips. The two Mixamo ones are not shipped any more; free/acts.mjs made those that stand in for them.
//   node scripts/movement/styles.mjs <folder with bvh/ and mix/> <out>
import {readFileSync, writeFileSync, readdirSync} from 'node:fs';import {join} from 'node:path';
import * as T from 'three';import {bvh, base} from './bvh.mjs';import {toMove} from './convert.mjs';import {denseSource} from './dense.mjs';import {unpack} from '../../src/movement/move-file.mjs';
const [dir, out, only] = process.argv.slice(2), made = {};
const MAP = {Hips: 'Hips', Chest: 'Spine', Chest3: 'Spine1', Chest4: 'Spine2', Neck: 'Neck', Head: 'Head'};
for (const s of ['Left', 'Right']) Object.assign(MAP, {[s + 'Collar']: s + 'Shoulder', [s + 'Shoulder']: s + 'Arm', [s + 'Elbow']: s + 'ForeArm', [s + 'Wrist']: s + 'Hand', [s + 'Hip']: s + 'UpLeg', [s + 'Knee']: s + 'Leg', [s + 'Ankle']: s + 'Foot', [s + 'ToeBase']: s + 'ToeBase'});
const own = (o) => Object.fromEntries(Object.entries(MAP).map(([a, b]) => [b, o[a]])), CHECK = ['LeftFoot', 'RightFoot', 'LeftLeg', 'RightLeg', 'LeftHand', 'RightHand', 'LeftForeArm', 'RightForeArm', 'Head'];
const cuts = Object.fromEntries(readFileSync(join(dir, 'Frame_Cuts.csv'), 'utf8').trim().split(/\r?\n/).map((l) => l.split(',')).map((r, i, a) => [r[0], Object.fromEntries(r.map((v, k) => [a?.[0]?.[k], +v]))]));
const save = (name, as, source, kind) => { const m = toMove(source, base, {name: as, kind, loop: true}); writeFileSync(join(out, name + '.move'), m.bytes); unpack(m.bytes.buffer.slice(m.bytes.byteOffset, m.bytes.byteOffset + m.bytes.byteLength)); made[name] = {pace: +(m.pace ?? 0).toFixed(3), T: +m.seconds.toFixed(2)}; return m; };
function style(name) {
  for (const [k, as] of [['FW', 'walk'], ['FR', 'run'], ['ID', 'idle']].filter(([k]) => !process.env.PART || k === process.env.PART)) {
    const text = readFileSync(join(dir, 'bvh', `${name}_${k}.bvh`), 'utf8'), get = bvh(text), still = as === 'idle', c = cuts[name], a0 = c[k + '_START'], a1 = Math.min(c[k + '_STOP'], a0 + (still ? 900 : 3000));
    const head = text.slice(0, text.indexOf('MOTION')), n = (head.match(/CHANNELS\s+(\d+)/g) ?? []).reduce((s, x) => s + +x.split(/\s+/)[1], 0), rest = own(bvh(`${head}MOTION\nFrames: 1\nFrame Time: 1\n${Array(n).fill(0).join(' ')}`)(0));
    const P = []; for (let f = a0; f < a1; f += 2) P.push(own(get(f))); // 30 a second
    { const low = (l) => Math.min(...l.flatMap((o) => [o.LeftToeBase.p.y, o.RightToeBase.p.y])), up = low(P) - low([rest]); for (const o of new Set(Object.values(rest))) o.p.y += up; } // the resting body stands on the recording's own ground
    // the whole set hangs its head, the neutral walk as well (23 degrees down): that is the recording, not the way of walking
    for (const o of P) { const side = new T.Vector3().subVectors(o.LeftUpLeg.p, o.RightUpLeg.p).setY(0).normalize(); for (const [b, up] of [['Neck', .2], ['Head', .33]]) o[b].r.premultiply(new T.Quaternion().setFromAxisAngle(side, -up)); }
    const yaw = P.map((o) => Math.atan2(-(o.LeftUpLeg.p.z - o.RightUpLeg.p.z), o.LeftUpLeg.p.x - o.RightUpLeg.p.x)), L = P.map((o, i) => CHECK.flatMap((b) => { const v = o[b].p.clone().sub(o.Hips.p).applyAxisAngle(new T.Vector3(0, 1, 0), -yaw[i]); return [v.x, v.y, v.z]; }).concat(o.Hips.p.y * 2));
    const far = (i, j, top) => { let s = 0; for (const d of [0, -2, 2]) { if (s >= top) return s; const a = L[i + d], b = L[j + d]; for (let q = 0; q < a.length; q++) s += (a[q] - b[q]) ** 2; } return s; }, wrap = (x) => Math.abs(Math.atan2(Math.sin(x), Math.cos(x)));
    let best = [1e9]; const [lo, hi] = still ? [90, 200] : as === 'run' ? [15, name === 'Old' ? 70 : 34] : [24, name === 'Old' ? 110 : 75];
    for (let i = 3; i + lo + 3 < P.length; i++) for (let n = lo; n <= hi && i + n + 3 < P.length; n++) {
      const j = i + n, A = P[i].Hips.p, B = P[j].Hips.p, M = P[i + (n >> 1)].Hips.p, way = Math.hypot(B.x - A.x, B.z - A.z); if (!still && way / n * 30 < (name === 'Old' && as === 'walk' ? .27 : as === 'run' ? 1.5 : .35)) continue;
      const go = Math.atan2(B.x - A.x, B.z - A.z), bend = still ? 0 : Math.abs((M.x - A.x) * Math.cos(go) - (M.z - A.z) * Math.sin(go)); // how far off a straight line the middle is
      const o = 2 * wrap(yaw[i] - yaw[j]) ** 2 + 20 * bend ** 2; if (o >= best[0]) continue; const s = far(i, j, best[0] - o) + o; if (s < best[0]) best = [s, i, j, go]; }
    const [cost, i, j, go] = best; if (!i) { console.log(name, as, 'no loop'); continue; }
    let turn = go; if (still) turn = yaw[i]; const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -turn), at = P[i].Hips.p.clone().setY(0), F = P.slice(i, j + 1).map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, {p: v.p.clone().sub(at).applyQuaternion(q), r: q.clone().multiply(v.r)}])));
    const N = F.length - 1, m = save(`st-${name}-${as}`, as, {rest, seconds: N / 30, at: (t) => { const g = Math.min(N, t * 30), k = Math.min(N - 1, Math.floor(g)), u = g - k; return Object.fromEntries(Object.keys(F[k]).map((b) => [b, {p: F[k][b].p.clone().lerp(F[k + 1][b].p, u), r: F[k][b].r.clone().slerp(F[k + 1][b].r, u)}])); }}, still ? 'still' : 'travel');
    console.log(name.padEnd(15), as.padEnd(5), 'fit', cost.toFixed(3), 'pace', (m.pace ?? 0).toFixed(2), m.seconds.toFixed(2) + 's');
  }
}
if (only === 'mix') {
  // see acts.mjs: three's FBX reader loses arm turns, so dense.py writes the clips out first
  for (const f of readdirSync(join(dir, 'mix')).filter((f) => f.endsWith('.dense.json'))) { const s = denseSource(join(dir, 'mix', f)), id = f.replace('.dense.json', ''), as = /run|sprint|jog/.test(id) ? 'run' : 'walk', m = save('mx-' + id, as, s, 'travel'); console.log(id.padEnd(16), 'pace', m.pace.toFixed(2), m.seconds.toFixed(2) + 's'); }
} else for (const n of only.split(',')) style(n);
writeFileSync(join(out, `styles-${only.slice(0, 7)}.json`), JSON.stringify(made));
