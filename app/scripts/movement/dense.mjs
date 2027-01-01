// A clip written out joint by joint (see the note in acts.mjs): the same source that fbxSource gives, but with every angle there.
import * as T from 'three';import {readFileSync} from 'node:fs';import {AT} from '../../src/movement/bones.mjs';
export function denseSource(file) {
  const {n, joints} = JSON.parse(readFileSync(file)), by = new Map(joints.map((j) => [j.id, j])), order = [], seen = new Set(), visit = (j) => { if (seen.has(j)) return; if (by.has(j.up)) visit(by.get(j.up)); seen.add(j); order.push(j); }; joints.forEach(visit);
  const world = (get) => { const W = new Map(), out = {}; for (const j of order) { const r = get(j, 'R'), m = new T.Matrix4().compose(new T.Vector3(...get(j, 'T')), r.isQuaternion ? r : turn(r), new T.Vector3(...j.S0)); if (by.has(j.up)) m.premultiply(W.get(j.up)); W.set(j.id, m); if (AT[j.name] !== undefined && !out[j.name]) { const p = new T.Vector3(), q = new T.Quaternion(); m.decompose(p, q, new T.Vector3()); out[j.name] = {p: p.multiplyScalar(.01), r: q}; } } return out; };
  const turn = ([x, y, z]) => new T.Quaternion().setFromEuler(new T.Euler(x * Math.PI / 180, y * Math.PI / 180, z * Math.PI / 180, 'ZYX')), memo = [];
  const pose = (k) => memo[k] ??= world((j, w) => j[w]?.[k] ?? j[w + '0']);
  return {seconds: (n - 1) / 30, rest: world((j, w) => j[w + '0']), at: (t) => { const g = Math.min(n - 1, Math.max(0, t * 30)), k = Math.min(n - 2, Math.floor(g)), u = g - k, a = pose(k), b = pose(k + 1); return Object.fromEntries(Object.keys(a).map((o) => [o, {p: a[o].p.clone().lerp(b[o].p, u), r: a[o].r.clone().slerp(b[o].r, u)}])); }};
}
