// Jumps, a vault, a hurdle and a climb up from Ubisoft's LAFAN1, for the trial on this PC only: nothing it made from LAFAN1 or Mixamo is shipped
// any more (docs/MOVES-SOURCES.md). Of this file only the roll, the breast stroke and the beam (Carnegie Mellon) are still played.
//   node scripts/movement/real.mjs <folder with obs/, bvh/ and stand.json> <out>
import {readFileSync, writeFileSync} from 'node:fs';import {join} from 'node:path';
import * as T from 'three';import {bvh, spin, standing, base} from './bvh.mjs';import {toMove} from './convert.mjs';import {pack, unpack} from '../../src/movement/move-file.mjs';
const [dir, out, cmuDir] = process.argv.slice(2), stand = JSON.parse(readFileSync(join(dir, 'stand.json'))), open = {}, get = (d, f) => open[f] ??= bvh(readFileSync(join(dir, d, f + '.bvh'), 'utf8'));
const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, span = (a, b, by = 1) => { const n = Math.round((b - a) / by); return Array.from({length: n}, (_, i) => a + (b - a) * i / n); };
const soft = (l, r) => l.map((_, i) => { let s = 0, w = 0; for (let k = -r; k <= r; k++) { const j = Math.min(l.length - 1, Math.max(0, i + k)), v = l[j] + (i + k - j) * (j ? l[l.length - 1] - l[l.length - 2] : l[1] - l[0]), g = 1 - Math.abs(k) / (r + 1); s += v * g; w += g; } return s / w; });
// Carnegie Mellon's recordings (mocap.cs.cmu.edu, free for any use): 120 a second, their own names and their own unit
const NAME = {LowerBack: 'Spine', Spine: 'Spine1', Spine1: 'Spine2'}, cmu = {}, rested = {}, CMU_STAND = {'13_33': 1482, '125_01': 354, '127_23': 247, '132_01': 1343};
const cmuGet = (f) => cmu[f] ??= ((g) => (i) => Object.fromEntries(Object.entries(g(i)).filter(([k]) => !/Thumb|Finger|Index|Joint|Neck1/.test(k)).map(([k, v]) => [NAME[k] ?? k, {p: v.p.multiplyScalar(5.644), r: v.r}])))(bvh(readFileSync(join(cmuDir, f + '.bvh'), 'utf8')));
/** frames: moments of the recording; way(f): what its ground is moved back by; high(f): how much of the height is the body's own way (m). */
const made = {};
function make(name, file, frames, {high = () => 0, back = () => 0, air, r = 3, face, as = name, loop = false, level, bare = false, kind = 'still', pitch = 0} = {}) {
  const other = /^\d/.test(file), [, sf, si] = other ? [] : stand[file.split('_')[1]], F = other ? cmuGet(file) : get('obs', file), rest = other ? rested[file] ??= standing(F(CMU_STAND[file])) : standing(get('bvh', sf)(si)), a = frames[0], b = frames.at(-1), A = F(Math.floor(a)).Hips.p, B = F(Math.floor(b)).Hips.p, ahead = (f) => { const p = F(f), l = p.LeftUpLeg.p, r = p.RightUpLeg.p; return -Math.atan2(-(l.z - r.z), l.x - r.x); }, yaw = face ? ahead(face) : -Math.atan2(B.x - A.x, B.z - A.z), at = A.clone().setY(0), tip = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -pitch), one = (f) => { const o = spin(F(f), yaw, at); if (pitch) { const h = o.Hips.p.clone(); for (const k in o) { o[k].p.sub(h).applyQuaternion(tip).add(h); o[k].r.premultiply(tip); } } return o; }, n = frames.length - 1;
  const source = {rest, seconds: n / 30, at: (t) => { const g = Math.min(n, t * 30), i = Math.min(n - 1, Math.floor(g)), f = frames[i] + (frames[i + 1] - frames[i]) * (g - i), j = Math.floor(f), u = f - j, p = one(j), q = one(j + 1), c = back(f); return Object.fromEntries(Object.keys(p).map((k) => { const v = p[k].p.lerp(q[k].p, u); v.z -= c; return [k, {p: v, r: p[k].r.slerp(q[k].r, u)}]; })); }};
  const m = unpack(toMove(source, base, {name: as, kind, loop}).bytes.buffer), size = rest.Hips.p.y - Math.min(rest.LeftToeBase.p.y, rest.RightToeBase.p.y), N = m.n, col = (k) => Array.from({length: N}, (_, i) => m.hips[i * 3 + k]), X = col(0), H = col(2);
  const line = (l) => l.map((_, i) => l[0] + (l[N - 1] - l[0]) * i / (N - 1)), Z = air ? line(H) : soft(H, r), Xs = line(X), near = (f) => frames.reduce((k, v, i) => Math.abs(v - f) < Math.abs(frames[k] - f) ? i : k, 0);
  if (kind === 'still') for (let i = 0; i < N; i++) { const y = high(frames[i]) / size; m.hips[i * 3] -= Xs[i]; m.hips[i * 3 + 1] -= y; m.hips[i * 3 + 2] -= Z[i]; }
  if (loop && kind === 'still') { const Y = col(1), y = line(Y), up = level ?? Y.reduce((a, b) => a + b) / N; const mid = Y.reduce((a, b, i) => a + b - y[i], 0) / N; for (let i = 0; i < N; i++) m.hips[i * 3 + 1] = Y[i] - y[i] - mid + up; }
  if (bare) m.contacts = [[], []];
  writeFileSync(join(out, name + '.move'), pack({...m, name: as, fps: 30, loop}));
  made[name] = {T: (N - 1) / 30, Z: Z.map((v) => +v.toFixed(4)), size: +size.toFixed(4), ...(air && {t0: near(air[0]) / 30, t1: near(air[1]) / 30})}; console.log(name, N, 'frames', made[name].T.toFixed(2) + 's', 'way', (Z.at(-1) * size).toFixed(2), 'size', size.toFixed(2)); return made[name];
}
const flight = (a, b) => (f) => { const u = (f - a) / (b - a), T = (b - a) / 30; return u > 0 && u < 1 ? 9.81 * T * T / 8 * 4 * u * (1 - u) : 0; };
for (const [name, file, a, b, up, down] of [['jr', 'obstacles2_subject2', 1170, 1187, 1171.5, 1185.5], ['jh', 'obstacles2_subject2', 5090, 5111, 5092, 5109], ['jg', 'obstacles4_subject4', 5525, 5541, 5526.5, 5539.5], ['js', 'obstacles5_subject3', 1767, 1784, 1770.5, 1782.5], ['jb', 'obstacles2_subject1', 1492, 1514, 1495.5, 1511.5]]) make(name, file, [...span(a, b), b], {high: flight(up, down), air: [up, down], face: name === 'js' ? 1775 : 0});
make('jl', 'obstacles5_subject3', [...span(1782, 1806), 1806], {face: 1794}); make('jm', 'obstacles2_subject1', [...span(1511, 1540), 1540]);
// the vault: over a block 1.3 m deep in the recording, over a wall here, so the middle is quicker and its way shorter
const deep = (f) => .8 * smooth((f - 6845) / 13), top = (f) => .96 * smooth((f - 6833.5) / 9) * (1 - smooth((f - 6862) / 11)), fr = [...span(6833, 6846), ...span(6846, 6858, 2.2), ...span(6858, 6874), 6874];
Object.assign(make('vt', 'obstacles2_subject2', fr, {back: deep, high: top}), {Y: fr.map((f) => +(top(f) / .96).toFixed(4)), f: fr});
Object.assign(make('vh', 'obstacles2_subject2', [...span(5089, 5110), 5110]), {});
const on = (f) => .97 * smooth((f - 5899) / 13), fu = [...span(5894, 5922), ...span(5922, 5944, 1.35), 5944];
Object.assign(make('up', 'obstacles6_subject1', fu, {high: on}), {Y: fu.map((f) => +(on(f) / .97).toFixed(4)), f: fu});
// from Carnegie Mellon: a ladder, a breaststroke, a roll out of a dive, a walk along a line with the arms out
const c4 = (a, b) => [...span(a, b, 4), b];
make('ld', '13_33', c4(260, 556), {face: 400, loop: true, level: -.07, bare: true}); make('br', '125_01', c4(1508, 1720), {face: 1600, loop: true, level: -.13, as: 'swim', bare: true, pitch: .3});
make('rl', '127_23', c4(100, 228), {face: 202, as: 'roll-rm', bare: true}); make('bm', '132_01', c4(602, 820), {loop: true, kind: 'travel', as: 'tightrope-walk'});
// sitting down a slide, leaning on the hands behind, and getting up from it
make('sl', 'multipleActions1_subject1', [...span(1019, 1035, .5), ...span(1035, 1019, -.5), 1019], {face: 1026, loop: true, bare: true, level: undefined}); make('su', 'multipleActions1_subject1', [...span(1036, 1112), 1112], {face: 1040, bare: true});
// --- a climber on a ledge: the clips of Dynamic Parkour System and ClimbingSystem on GitHub (FBX, 30 a second) ---
// E: how high the hands hold, W: where the wall is, in the clip. root: where the body's own point goes; the game goes the same way between its own places.
const fbxDir = process.argv[5], S9 = .9, HANG = 2.04, OFF = .21, step = (f, a, b) => b === undefined ? 0 : smooth((f - a) / (b - a));
if (fbxDir) {
  globalThis.window ??= globalThis; globalThis.document ??= {createElementNS: () => ({style: {}, addEventListener() {}, removeEventListener() {}})}; const {FBXLoader} = await import('three/addons/loaders/FBXLoader.js'), {fbxSource} = await import('./convert.mjs'), say = console.warn; console.warn = () => {};
  const load = (f) => { const b = readFileSync(join(fbxDir, f + '.fbx')), root = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''), name = (n) => n.replace(/^mixamorig:?/, ''); const rest = fbxSource(root, name).rest; return fbxSource(root, name, rest); };
  const V0 = new T.Vector3(), shift = (o, v) => Object.fromEntries(Object.entries(o).map(([k, {p, r}]) => [k, {p: p.clone().add(v), r}]));
  const climb = (name, parts, {E, W, from = 'hang', to = 'hang', E1 = E, W1 = W, y, z = y, x, x1 = 0, loop = false}) => {
    let off = V0, last; const F = []; let rest; for (const [f, a, b] of parts) { const s = load(f); rest ??= s.rest; const first = s.at(a / 30); if (last) off = last.Hips.p.clone().sub(first.Hips.p); for (let i = a; i <= b; i++) { if (last && i === a) continue; const o = shift(s.at(Math.min(i / 30, s.seconds - 1e-4)), off); F.push(o); } last = F.at(-1); }
    const size = rest.Hips.p.y - Math.min(rest.LeftToeBase.p.y, rest.RightToeBase.p.y), k = size / S9, N = F.length, h0 = F[0].Hips.p, hN = F[N - 1].Hips.p, spot = {hang: [E - HANG * k, W - OFF * k], ground: [from === 'ground' ? Math.min(F[0].LeftToeBase.p.y, F[0].RightToeBase.p.y) : 0, h0.z], top: [Math.min(F[N - 1].LeftToeBase.p.y, F[N - 1].RightToeBase.p.y), (F[N - 1].LeftToeBase.p.z + F[N - 1].RightToeBase.p.z) / 2]}, A = spot[from], B = to === 'hang' ? [E1 - HANG * k, W1 - OFF * k] : spot[to];
    const Py = F.map((_, i) => y ? step(i, ...y) : 0), Pz = F.map((_, i) => z ? step(i, ...z) : 0), Px = F.map((_, i) => x === 'line' ? i / (N - 1) : x ? step(i, ...x) : 0), R = F.map((_, i) => new T.Vector3(x1 * Px[i], A[0] + (B[0] - A[0]) * Py[i], A[1] + (B[1] - A[1]) * Pz[i]));
    const m = unpack(toMove({rest, seconds: (N - 1) / 30, at: (t) => { const g = Math.min(N - 1, t * 30), i = Math.min(N - 2, Math.floor(g)), u = g - i; return Object.fromEntries(Object.keys(F[i]).map((b) => [b, {p: F[i][b].p.clone().lerp(F[i + 1][b].p, u), r: F[i][b].r.clone().slerp(F[i + 1][b].r, u)}])); }}, base, {name, kind: 'still', loop}).bytes.buffer);
    F.forEach((o, i) => { const h = o.Hips.p.clone().sub(R[i]); m.hips[i * 3] = h.x / size; m.hips[i * 3 + 1] = (h.y - rest.Hips.p.y + Math.min(rest.LeftToeBase.p.y, rest.RightToeBase.p.y)) / size; m.hips[i * 3 + 2] = h.z / size; }); m.contacts = [[], []];
    if (loop) for (let c = 0; c < 3; c++) { const gap = m.hips[c] - m.hips[(N - 1) * 3 + c]; for (let i = 0; i < N; i++) m.hips[i * 3 + c] += gap * i / (N - 1); }
    writeFileSync(join(out, name + '.move'), pack({...m, name, fps: 30, loop})); const r4 = (l) => l.map((v) => +v.toFixed(4));
    made[name] = {T: (N - 1) / 30, n: N, Py: r4(Py), Pz: r4(Pz), Px: r4(Px), HL: r4(F.map((o, i) => (o.LeftHand.p.x - R[i].x) / k)), HR: r4(F.map((o, i) => (o.RightHand.p.x - R[i].x) / k)), HY: r4(F.map((o, i) => (o.LeftHand.p.y - E) / k)), RY: r4(F.map((o, i) => (o.RightHand.p.y - E) / k)), out0: +((W - A[1]) / k).toFixed(3), out1: +((W1 - B[1]) / k).toFixed(3), way: +(Math.abs(x1) / k).toFixed(3)}; console.log(name, N, 'frames', made[name].T.toFixed(2) + 's', 'out', made[name].out0, made[name].out1, 'way', made[name].way);
  };
  climb('hi', [['dp-BracedHangingIdle', 0, 70]], {E: 1.93, W: .49, loop: true});
  climb('sh', [['dp-BracedHangRightShimmy', 0, 35]], {E: 2.38, W: .49, x: 'line', x1: -.575, loop: true});
  climb('gr', [['dp-IdleToBracedHang', 10, 38]], {from: 'ground', E: 2.17, W: .69, y: [4, 12], z: [4, 14]});
  climb('hu', [['dp-BracedHangHopUp', 2, 46]], {E: 1.72, E1: 2.49, W: .49, y: [8, 21], z: [8, 21]});
  climb('hr', [['dp-BracedHangHopRight', 2, 40]], {E: 1.79, W: .49, x: [4, 24], x1: -1.31});
  climb('hc', [['dp-BracedHangClimb', 0, 33], ['dp-CrouchedToStanding', 0, 19]], {to: 'top', E: 1.45, W: .49, y: [5, 26], z: [18, 45]});
  climb('wc', [['cs-SprintToWallClimb', 12, 53], ['cs-StandingUp', 0, 18]], {from: 'ground', to: 'top', E: 2.4, W: 3.08, y: [2, 26], z: [1, 48]}); console.warn = say;
}
writeFileSync(join(out, 'real.json'), JSON.stringify(made));
