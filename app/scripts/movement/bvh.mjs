// A captured walk from a BVH file (joints as Ubisoft's LAFAN1 names them) as a source for convert.mjs. Trial only: nothing here is shipped.
//   node scripts/movement/bvh.mjs <folder with bvh/ and stand.json> <out> name:file:from:to ...
import * as T from 'three';import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';import {join} from 'node:path';
import {BONES, TOWARDS, PARENT} from '../../src/movement/bones.mjs';import {CANON} from '../../src/movement/canon.mjs';import {toMove} from './convert.mjs';
const V = (...a) => new T.Vector3(...a), Q = () => new T.Quaternion(), UP = V(0, 1, 0), AX = {X: V(1, 0, 0), Y: UP, Z: V(0, 0, 1)};
export function bvh(text) {
  const joints = [], up = [], lines = text.split(/\r?\n/); let i = 0, c = 0, cur = null;
  for (; !lines[i].startsWith('MOTION'); i++) { const t = lines[i].trim().split(/\s+/);
    if (t[0] === 'ROOT' || t[0] === 'JOINT') joints.push(cur = {name: t[1].replace(/Toe$/, 'ToeBase'), up: up.at(-1) ?? null}); else if (t[0] === 'End') cur = null;
    else if (t[0] === '{') up.push(cur); else if (t[0] === '}') up.pop(); else if (cur && t[0] === 'OFFSET') cur.off = V(...t.slice(1, 4).map(Number)); else if (cur && t[0] === 'CHANNELS') cur.ch = t.slice(2).map((k) => [k[0], k.endsWith('position'), c++]); }
  const rows = lines.slice(i + 3).filter((l) => l.trim()).map((l) => l.trim().split(/\s+/).map(Number));
  return (f) => { const out = {}, d = rows[f]; for (const j of joints) { const p = j.off.clone(), r = Q(); for (const [a, place, k] of j.ch) place ? p[a.toLowerCase()] = d[k] : r.multiply(Q().setFromAxisAngle(AX[a], d[k] * Math.PI / 180)); const o = j.up && out[j.up.name]; out[j.name] = o ? {p: p.multiplyScalar(.01).applyQuaternion(o.r).add(o.p), r: o.r.clone().multiply(r)} : {p: p.multiplyScalar(.01), r}; } return out; };
}
export const spin = (pose, yaw, at) => { const q = Q().setFromAxisAngle(UP, yaw); return Object.fromEntries(Object.entries(pose).map(([k, {p, r}]) => [k, {p: p.clone().sub(at).applyQuaternion(q), r: q.clone().multiply(r)}])); };
/** Somebody standing quietly, taken as the rest: looking along +z, the feet turned out as far as our own resting body's. */
export function standing(pose) {
  const a = pose.LeftUpLeg.p, b = pose.RightUpLeg.p, at = pose.Hips.p.clone().setY(0), rest = spin(pose, -Math.atan2(-(a.z - b.z), a.x - b.x), at);
  for (const [side, s] of [['Left', 1], ['Right', -1]]) { const f = rest[side + 'Foot'], t = rest[side + 'ToeBase'], d = t.p.clone().sub(f.p), q = Q().setFromAxisAngle(UP, s * Math.atan2(.201, .7869) - Math.atan2(d.x, d.z)); t.p.copy(f.p).add(d.applyQuaternion(q)); f.r.premultiply(q); t.r.premultiply(q); }
  return rest;
}
export const base = (() => { const o = {}; BONES.forEach((n, i) => { const u = PARENT[i], p = u < 0 ? V(0, 1, 0) : o[BONES[u]].p.clone(), d = u >= 0 && TOWARDS[u] === i && CANON[u]; if (d) p.add(V(...d).multiplyScalar(.1)); else if (/UpLeg/.test(n)) p.x += n.startsWith('Left') ? .1 : -.1; o[n] = {p, r: Q()}; }); return o; })();
if (process.argv[1].endsWith('bvh.mjs') && process.argv[2]) {
  const [dir, out, ...list] = process.argv.slice(2), stand = JSON.parse(readFileSync(join(dir, 'stand.json'))), open = {}, get = (f) => open[f] ??= bvh(readFileSync(join(dir, 'bvh', f + '.bvh'), 'utf8')); mkdirSync(out, {recursive: true});
  for (const l of list) { const [name, file, a, b] = l.split(':'), [, sf, si] = stand[file.split('_')[1]], rest = standing(get(sf)(si)), F = get(file), A = F(+a).Hips.p, B = F(+b).Hips.p, yaw = -Math.atan2(B.x - A.x, B.z - A.z), at = A.clone().setY(0);
    const one = (f) => spin(F(f), yaw, at), n = b - a, source = {rest, seconds: n / 30, at: (t) => { const x = Math.min(n, t * 30), i = Math.min(n - 1, Math.floor(x)), u = x - i, p = one(+a + i), q = one(+a + i + 1); return Object.fromEntries(Object.keys(p).map((k) => [k, {p: p[k].p.lerp(q[k].p, u), r: p[k].r.slerp(q[k].r, u)}])); }};
    const m = toMove(source, base, {name, kind: 'travel', loop: true}); writeFileSync(join(out, name + '.move'), m.bytes); console.log(name, m.seconds.toFixed(2) + 's', 'pace', m.pace.toFixed(2), 'contacts', JSON.stringify(m.contacts)); }
}
