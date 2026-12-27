// Turns a captured clip of any human skeleton into a move of the kit (src/movement/move-file.mjs).
// A source gives `rest` and `at(seconds)`: for every bone it has, by our name, its place (metres) and turn in the world.
import * as T from 'three';
import {AS_IS, AT, BONES, COUNT, PARENT, TOWARDS} from '../../src/movement/bones.mjs';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {pack} from '../../src/movement/move-file.mjs';

const V = () => new T.Vector3(), Q = () => new T.Quaternion(), UP = new T.Vector3(0, 1, 0);
const yawOf = (q) => 2 * Math.atan2(q.y, q.w), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** A softened line whose ends stay where they are. */
export function soften(line, sigma) {
  const n = line.length; if (sigma < .3 || n < 4) return line.slice();
  const a = line[0], b = line[n - 1], at = (i) => i < 0 ? 2 * a - line[Math.min(n - 1, -i)] : i >= n ? 2 * b - line[Math.max(0, 2 * (n - 1) - i)] : line[i], r = Math.ceil(sigma * 3);
  return line.map((_, i) => { let s = 0, w = 0; for (let k = -r; k <= r; k++) { const g = Math.exp(-k * k / (2 * sigma * sigma)); s += at(i + k) * g; w += g; } return s / w; });
}
/** Where one source rests against another: per bone, the turn from `to`'s rest direction to `from`'s. */
function match(from, to) {
  const out = BONES.map(() => Q());
  BONES.forEach((name, i) => {
    const c = TOWARDS[i] < 0 ? null : BONES[TOWARDS[i]], a = from[name], b = to[name];
    if (AS_IS[i]) return;
    if (c && a && b && from[c] && to[c]) out[i].setFromUnitVectors(to[c].p.clone().sub(b.p).normalize(), from[c].p.clone().sub(a.p).normalize());
    else if (PARENT[i] >= 0) out[i].copy(out[PARENT[i]]);
  });
  return out;
}
/** Turns a rest pose or a sample so that the body looks along +z with its left at +x. */
function facing(rest) {
  const a = rest.LeftUpLeg.p, b = rest.RightUpLeg.p; return Q().setFromAxisAngle(UP, -Math.atan2(-(a.z - b.z), a.x - b.x));
}
const turned = (pose, F) => Object.fromEntries(Object.entries(pose).map(([k, {p, r}]) => [k, {p: p.clone().applyQuaternion(F), r: F.clone().multiply(r)}]));

/**
 * kind  'still'   the hips move, the body stays                    (a talk, a dance, a climb seen from its hands)
 *       'travel'  a loop that covers ground: its pace is taken out  (a walk; a capture that walks on the spot gets its pace from its soles)
 *       'path'    a move that goes somewhere once and may turn      (a start, a stop, a turn, a roll)
 * lift  with 'path': the body rises with the hips as well           (climbing onto a wall)
 */
export function toMove(source, base, {name, fps = 30, kind = 'still', loop = false, lift = false, from = 0, to, hold = false, note}) {
  const F = facing(source.rest), rest = turned(source.rest, F), Fb = facing(base), canon = turned(base, Fb), fit = match(rest, canon), end = Math.min(to ?? source.seconds, source.seconds);
  const n = hold ? 2 : Math.max(2, Math.round((end - from) * fps) + 1), rate = hold ? 1 : (n - 1) / (end - from), size = rest.Hips.p.y - Math.min(rest.LeftToeBase.p.y, rest.RightToeBase.p.y);
  const turns = new Float32Array(n * COUNT * 4), way = [], soles = [[], []];
  for (let f = 0; f < n; f++) {
    const s = turned(source.at(hold ? end - 1e-4 : Math.min(from + f / rate, source.seconds - 1e-5)), F), d = [];
    BONES.forEach((b, i) => { const q = d[i] = s[b] ? s[b].r.clone().multiply(rest[b].r.clone().invert()).multiply(fit[i]) : d[PARENT[i]].clone(); q.normalize(); });
    way.push({x: s.Hips.p.x - rest.Hips.p.x, y: s.Hips.p.y - rest.Hips.p.y, z: s.Hips.p.z - rest.Hips.p.z, yaw: yawOf(d[0]), d});
    ['Left', 'Right'].forEach((side, k) => { const t = s[side + 'ToeBase'], a = s[side + 'Foot']; soles[k].push({x: t.p.x, y: t.p.y, z: t.p.z, heel: a.p.y}); });
  }
  for (let f = 1; f < n; f++) way[f].yaw = way[f - 1].yaw + wrap(way[f].yaw - way[f - 1].yaw);
  // the ground under the capture: the lowest a sole ever goes
  const rests = Math.min(rest.LeftToeBase.p.y, rest.RightToeBase.p.y), lowest = Math.min(...soles.flat().map((s) => s.y)), floor = kind === 'still' && Math.abs(lowest - rests) > .06 * size ? rests : lowest;
  // --- what the body does, as against what the hips do on top of it ---
  let X = way.map(() => 0), Y = X, Z = X, W = X, pace;
  const line = (a, b) => way.map((_, i) => a + (b - a) * i / (n - 1));
  if (kind === 'travel') {
    let gone = way[n - 1].z - way[0].z, side = way[n - 1].x - way[0].x;
    if (Math.hypot(gone, side) < .25 * (n - 1) / rate) { // walks on the spot: a sole that carries weight goes back as fast as the body should go on
      const back = [[], []]; for (const s of soles) { const low = Math.min(...s.map((q) => q.y)); for (let i = 1; i < n; i++) if (Math.max(s[i].y, s[i - 1].y) < low + .022 * size) { back[0].push((s[i - 1].z - s[i].z) * rate); back[1].push((s[i - 1].x - s[i].x) * rate); } }
      const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1] ?? 0, long = (n - 1) / rate; gone = mid(back[0]) * long; side = mid(back[1]) * long;
      way.forEach((w, i) => { w.z += gone * i / (n - 1); w.x += side * i / (n - 1); }); soles.forEach((s) => s.forEach((q, i) => { q.z += gone * i / (n - 1); q.x += side * i / (n - 1); }));
    }
    if (Math.abs(side) < .15 * Math.abs(gone)) side = 0;
    X = line(0, side); Z = line(0, gone); pace = Math.hypot(side, gone) / size / ((n - 1) / rate);
  } else if (kind === 'path') {
    const s = .1 * rate; X = soften(way.map((w) => w.x), s); Z = soften(way.map((w) => w.z), s); W = soften(way.map((w) => w.yaw), s);
    if (lift) Y = soften(way.map((w) => w.y), s); const x0 = X[0], z0 = Z[0], y0 = Y[0], w0 = W[0]; X = X.map((v) => v - x0); Z = Z.map((v) => v - z0); Y = Y.map((v) => v - y0); W = W.map((v) => v - w0);
    way.forEach((w) => { w.x -= x0; w.z -= z0; }); soles.forEach((s) => s.forEach((q) => { q.x -= x0; q.z -= z0; }));
  } else { const mx = way.reduce((s, w) => s + w.x, 0) / n, mz = way.reduce((s, w) => s + w.z, 0) / n; if (loop) way.forEach((w) => { w.x -= mx; w.z -= mz; }); }
  if (kind === 'travel') { const mx = way.reduce((s, w, i) => s + w.x - X[i], 0) / n, mz = way.reduce((s, w, i) => s + w.z - Z[i], 0) / n; way.forEach((w) => { w.x -= mx; w.z -= mz; }); }
  // --- a loop's last frame is its first: what is left over is spread over the loop's last quarter ---
  if (loop) { const m = Math.max(2, Math.ceil(n * .25)), dy = way[0].y - way[n - 1].y, dx = (way[0].x - X[0]) - (way[n - 1].x - X[n - 1]), dz = (way[0].z - Z[0]) - (way[n - 1].z - Z[n - 1]), off = way[n - 1].d.map((q, i) => way[0].d[i].clone().multiply(q.clone().invert()));
    for (let i = n - m; i < n; i++) { const u = (i - (n - m) + 1) / m, w = u * u * (3 - 2 * u); way[i].y += dy * w; way[i].x += dx * w; way[i].z += dz * w; way[i].d.forEach((q, b) => q.premultiply(Q().slerp(off[b], w))); } }
  const hips = new Float32Array(n * 3), root = new Float32Array(n * 4), un = Q(), v = V();
  for (let f = 0; f < n; f++) {
    un.setFromAxisAngle(UP, -W[f]); v.set(way[f].x - X[f], way[f].y - Y[f], way[f].z - Z[f]).applyQuaternion(un).toArray(hips, f * 3);
    hips[f * 3 + 1] += rests - floor; for (let k = 0; k < 3; k++) hips[f * 3 + k] /= size;
    root.set([X[f] / size, Y[f] / size, Z[f] / size, W[f]], f * 4); way[f].d.forEach((q, b) => q.clone().premultiply(un).toArray(turns, (f * COUNT + b) * 4));
  }
  // neighbours on the same half of the sphere, so that a straight blend between two frames is the short way
  for (let f = 1; f < n; f++) for (let b = 0; b < COUNT; b++) { const i = (f * COUNT + b) * 4, j = i - COUNT * 4; if (turns[i] * turns[j] + turns[i + 1] * turns[j + 1] + turns[i + 2] * turns[j + 2] + turns[i + 3] * turns[j + 3] < 0) for (let k = 0; k < 4; k++) turns[i + k] *= -1; }
  // --- when each sole carries weight: low, and not travelling over the ground ---
  const contacts = kind === 'still' && !loop ? [[], []] : soles.map((s) => { const on = s.map((q, i) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], v = Math.hypot(b.x - a.x, b.z - a.z) * rate / (Math.min(n - 1, i + 1) - Math.max(0, i - 1)); return q.y - floor < .04 * size && v < .32 * size; });
    const spans = []; on.forEach((o, i) => { if (o && !on[i - 1]) spans.push([i, i]); if (o) spans.at(-1)[1] = i; }); return spans.filter(([a, b]) => b > a || a === 0); });
  return {bytes: pack({name, fps: rate, n, loop, turns, hips, root, contacts, pace, note}), seconds: (n - 1) / rate, pace, end: Array.from(root.slice(-4)), contacts};
}

// --- sources ---
/** Our own packed clips and Mesh2Motion's: a GLB with a skeleton and one animation. `rename` gives our bone name; `restOf` a GLB or a rest table. */
export function glbSource(bytes, rename, restPose) {
  const b = Buffer.from(bytes), long = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + long)), bin = b.subarray(28 + long), a = j.animations[0], open = new Map();
  const view = (i) => { if (!open.has(i)) { const v = j.bufferViews[i], c = v.extensions?.EXT_meshopt_compression; if (c) { const out = new Uint8Array(c.count * c.byteStride); MeshoptDecoder.decodeGltfBuffer(out, c.count, c.byteStride, bin.subarray(c.byteOffset ?? 0, (c.byteOffset ?? 0) + c.byteLength), c.mode, c.filter); open.set(i, {data: Buffer.from(out.buffer), step: c.byteStride}); } else open.set(i, {data: bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), step: v.byteStride}); } return open.get(i); };
  const read = (i) => { const c = j.accessors[i], v = view(c.bufferView), w = {SCALAR: 1, VEC3: 3, VEC4: 4}[c.type], o = c.byteOffset ?? 0, out = new Float32Array(c.count * w), size = {5126: 4, 5122: 2, 5120: 1}[c.componentType], step = v.step ?? w * size;
    for (let n = 0; n < c.count; n++) for (let k = 0; k < w; k++) { const at = o + n * step + k * size; out[n * w + k] = size === 4 ? v.data.readFloatLE(at) : size === 2 ? Math.max(-1, v.data.readInt16LE(at) / 32767) : Math.max(-1, v.data.readInt8(at) / 127); } return out; };
  const nodes = j.nodes, up = new Map(); nodes.forEach((n, i) => n.children?.forEach((c) => up.set(c, i)));
  const order = []; const visit = (i) => { order.push(i); nodes[i].children?.forEach(visit); }; j.scenes[j.scene ?? 0].nodes.forEach(visit);
  const tracks = a.channels.map((c) => { const s = a.samplers[c.sampler]; return {node: c.target.node, path: c.target.path, times: read(s.input), vals: read(s.output), step: s.interpolation === 'STEP'}; });
  const world = (local) => { const W = new Map(), out = {}; for (const i of order) { const l = local(i), m = new T.Matrix4().compose(l.p, l.r, l.s); if (up.has(i)) m.premultiply(W.get(up.get(i))); W.set(i, m); const name = rename(nodes[i].name); if (name && AT[name] !== undefined && !out[name]) { const p = V(), r = Q(); m.decompose(p, r, V()); out[name] = {p, r}; } } return out; };
  const base = (i) => ({p: V().fromArray(nodes[i].translation ?? [0, 0, 0]), r: Q().fromArray(nodes[i].rotation ?? [0, 0, 0, 1]), s: V().fromArray(nodes[i].scale ?? [1, 1, 1])});
  const at = (t) => { const l = new Map(); for (const c of tracks) { if (!l.has(c.node)) l.set(c.node, base(c.node)); const o = l.get(c.node), w = c.path === 'rotation' ? 4 : 3; let k = 0; while (k < c.times.length - 1 && c.times[k + 1] <= t) k++; const u = c.step || k === c.times.length - 1 ? 0 : Math.max(0, (t - c.times[k]) / (c.times[k + 1] - c.times[k])), A = c.vals.subarray(k * w, k * w + w), B = c.vals.subarray(Math.min(k + 1, c.times.length - 1) * w);
      if (w === 4) o.r.fromArray(A).slerp(Q().fromArray(B), u); else o[c.path === 'scale' ? 's' : 'p'].fromArray(A).lerp(V().fromArray(B), u); } return world((i) => l.get(i) ?? base(i)); };
  const seconds = Math.max(...tracks.map((c) => c.times.at(-1)));
  return {seconds, at, rest: restPose === 'nodes' ? world(base) : restPose ?? at(0), nodes: nodes.map((n) => n.name)};
}
/** Has to be waited for once before a Mesh2Motion file is read: they are packed small. */
export const ready = MeshoptDecoder.ready;
/** A Rocketbox FBX read by three's loader; centimetres. */
export function fbxSource(root, rename, rest) {
  const bones = {}; root.traverse((o) => { const n = o.name && rename(o.name); if (n && AT[n] !== undefined && !bones[n]) bones[n] = o; });
  const read = () => { root.updateMatrixWorld(true); return Object.fromEntries(Object.entries(bones).map(([n, o]) => { const p = V(), r = Q(); o.matrixWorld.decompose(p, r, V()); return [n, {p: p.multiplyScalar(.01), r}]; })); };
  if (!rest) return {rest: read()};
  const clip = root.animations[0], mixer = new T.AnimationMixer(root), act = mixer.clipAction(clip); act.setLoop(T.LoopOnce, 1); act.clampWhenFinished = true; act.play();
  return {seconds: clip.duration, rest, at: (t) => { mixer.setTime(t); return read(); }};
}
/** Mesh2Motion's human bones (CC0) by our names. */
export function mBone(name) {
  const m = /^(.*?)_([lr])$/.exec(name); if (!m) return {pelvis: 'Hips', spine_01: 'Spine', spine_02: 'Spine1', spine_03: 'Spine2', neck_01: 'Neck', head: 'Head'}[name];
  const s = m[2] === 'l' ? 'Left' : 'Right', f = /^(thumb|index|middle|ring|pinky)_0([123])$/.exec(m[1]);
  if (f) return `${s}Hand${f[1][0].toUpperCase()}${f[1].slice(1)}${f[2]}`;
  const p = {clavicle: 'Shoulder', upperarm: 'Arm', lowerarm: 'ForeArm', hand: 'Hand', thigh: 'UpLeg', calf: 'Leg', foot: 'Foot', ball: 'ToeBase'}[m[1]]; return p && s + p;
}
