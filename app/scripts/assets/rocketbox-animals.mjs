// The village's animals: Microsoft Rocketbox bodies (MIT), rigged and textured but supplied without any movement. The
// movement is made here. A walk is the four-beat gait real horses, cattle, donkeys, goats and dogs share (hind left, fore
// left, hind right, fore right): each hoof follows its own path and the leg above it is solved to meet it, so a hoof on the
// ground stays on the ground. Grazing and resting solve the legs the same way, with the hooves kept where they stand.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {writeFileSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import * as T from 'three';
import {parse, pinned} from './rocketbox-clips.mjs';

const sha = (b) => createHash('sha256').update(b).digest('hex'), X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
/** name -> folder and texture (hashes in rocketbox-animals.sha.json); `beat` seconds a stride, `reach` stride over hip height,
 *  `tail` degrees it hangs, `tuck` how far the head opens against the neck when grazing. */
export const ANIMALS = {
  horse: {at: 'Horse_Brown_01', skin: 'horse_brown', beat: 1.25, reach: 1.12, tail: 78, tuck: .5},
  cow: {at: 'Cow_Brown_01', skin: 'cow_brown', beat: 1.5, reach: .98},
  donkey: {at: 'Donkey_Grey_01', skin: 'donkey_gray', beat: 1.15, reach: .9, tail: 72},
  goat: {at: 'Goat_Brown_01', skin: 'goat_brown', beat: .9, reach: 1.1},
  dog: {at: 'Dog_GermanShepard_01', skin: 'shepherd_dog', beat: .62, reach: .85},
};
export const SHAS = JSON.parse(readFileSync(new URL('./rocketbox-animals.sha.json', import.meta.url), 'utf8'));
const LEGS = [
  {ids: ['L_Thigh', 'L_Calf', 'L_Foot', 'L_Toe0'], at: 0, hind: true}, {ids: ['L_UpperArm', 'L_Forearm', 'L_Hand', 'L_Finger0'], at: .25},
  {ids: ['R_Thigh', 'R_Calf', 'R_Foot', 'R_Toe0'], at: .5, hind: true}, {ids: ['R_UpperArm', 'R_Forearm', 'R_Hand', 'R_Finger0'], at: .75},
];
/** Birds stand on two. */
export const TWO = [LEGS[0], {...LEGS[2], at: .5}];
const DUTY = .64, rad = Math.PI / 180, smooth = (u) => u * u * (3 - 2 * u);

/** The figure as a rig: bones by short name, their rest rotations, and helpers that pose it in the world's axes. */
export function rig(root, stand = LEGS) {
  root.updateMatrixWorld(true);
  let mesh; const bones = [], by = {};
  root.traverse((o) => { if (o.isSkinnedMesh) mesh ??= o; if (o.isBone) { bones.push(o); by[o.name.replace(/^.*?_(?=(?:[LR]_)?(?:Pelvis|Spine|Neck|Head|Ear|Xtra|Clavicle|UpperArm|Forearm|Hand|Finger|Thigh|Calf|Foot|Toe|Tail))/, '')] = o; } });
  const rest = bones.map((o) => ({q: o.quaternion.clone(), p: o.position.clone()})), top = by.Bip01, wp = (o) => o.getWorldPosition(new T.Vector3());
  const spin = (o, axis, a) => { if (!o) return; o.parent.updateWorldMatrix(true, false); const pq = o.parent.getWorldQuaternion(new T.Quaternion()); o.quaternion.premultiply(pq.clone().invert().multiply(new T.Quaternion().setFromAxisAngle(axis, a)).multiply(pq)); };
  by.Neck1 ??= by.Neck; by.Neck2 ??= by.Neck1; // pigs, sheep and birds have fewer bones in the neck
  const legs = stand.map((l) => { const b = l.ids.map((n) => by[n]); const [A, B, , F] = b.map(wp), side = (B.y - A.y) * (F.z - B.z) - (B.z - A.z) * (F.y - B.y); return {...l, b, foot: F, sole: b[3].getWorldQuaternion(new T.Quaternion()), bend: Math.sign(side), under: l.hind ? 0 : (A.z - F.z) * .75}; });
  const hip = legs.reduce((s, l) => s + wp(l.b[0]).y, 0) / legs.length;
  const reset = () => bones.forEach((o, i) => { o.quaternion.copy(rest[i].q); o.position.copy(rest[i].p); });
  /** Put the fetlock at rest + (dy, dz) with the middle joint folded by `fold`, the hoof turned by `roll`; returns the miss. */
  const place = (l, dy, dz, fold, roll) => {
    const [a, b, c, foot] = l.b, want = [l.foot.y + dy, l.foot.z + dz], dir = (y, z) => Math.atan2(z, y);
    if (!l.hind) spin(by[l.ids[0][0] + '_Clavicle'], X, -Math.max(-1, Math.min(1, (dz - l.under) / (hip * .4))) * 13 * rad); // the shoulder blade swings with the leg
    spin(c, X, fold);
    // two bones, upper and all below it, meet the target exactly; the joint between keeps bending the way it does at rest
    for (let i = 0; i < 3; i++) {
      const A = wp(a), B = wp(b), F = wp(foot), u = Math.hypot(B.y - A.y, B.z - A.z), v = Math.hypot(F.y - B.y, F.z - B.z), d = Math.hypot(want[0] - A.y, want[1] - A.z);
      const now = Math.atan2(Math.sin(dir(F.y - B.y, F.z - B.z) - dir(B.y - A.y, B.z - A.z)), Math.cos(dir(F.y - B.y, F.z - B.z) - dir(B.y - A.y, B.z - A.z)));
      spin(b, X, l.bend * Math.acos(Math.max(-1, Math.min(1, (d * d - u * u - v * v) / (2 * u * v)))) - now);
      const G = wp(foot); spin(a, X, dir(want[0] - A.y, want[1] - A.z) - dir(G.y - A.y, G.z - A.z));
    }
    // the hoof keeps its own angle to the ground, however the leg above it leans
    const p = wp(foot), pq = foot.parent.getWorldQuaternion(new T.Quaternion()); foot.quaternion.copy(pq.invert().multiply(new T.Quaternion().setFromAxisAngle(X, roll).multiply(l.sole)));
    return Math.hypot(p.y - want[0], p.z - want[1]);
  };
  const lift = (dy) => { const s = top.parent.getWorldScale(new T.Vector3()).y, v = new T.Vector3(0, dy, 0).applyQuaternion(top.parent.getWorldQuaternion(new T.Quaternion()).invert()); top.position.addScaledVector(v, 1 / s); };
  return {mesh, bones, by, legs, hip, spin, reset, place, lift, wp};
}

/** The clips as posing functions of 0..1; each returns the worst leg miss. */
export function moves(r, spec) {
  const {by, legs, hip, spin, reset, place, lift} = r, sweep = spec.reach * hip * DUTY, drop = -hip * .045, tau = 2 * Math.PI, nod = (n, a) => by[n] && spin(by[n], X, a);
  // horses and donkeys are modelled with the tail straight out: let it hang
  const tail = (t, a, n = 1) => { if (spec.tail) [['Tail', .45], ['Tail1', .35], ['Tail2', .2]].forEach(([k, w]) => by[k] && spin(by[k], X, -spec.tail * w * rad)); ['Tail', 'Tail1', 'Tail2'].forEach((k, i) => by[k] && spin(by[k], Y, a * Math.sin(tau * (n * t - i * .12)))); };
  const carry = () => { if (spec.carry) { nod('Neck', -spec.carry * .5 * rad); nod('Neck1', -spec.carry * .5 * rad); nod('Head', spec.carry * .55 * rad); } }; // a deer holds its head high
  const plant = () => Math.max(...legs.map((l) => place(l, 0, 0, 0, 0)));
  // the tip of the muzzle: the foremost point of the skin that hangs on the head
  reset(); by.Bip01.updateWorldMatrix(true, true);
  const {geometry: g, skeleton} = r.mesh, hi = skeleton.bones.indexOf(by.Head), tip = new T.Vector3(0, 0, -Infinity); r.mesh.updateMatrixWorld(true); skeleton.update();
  for (let i = 0; i < g.attributes.position.count; i++) if ([0, 1, 2, 3].some((k) => g.attributes.skinIndex.getComponent(i, k) === hi && g.attributes.skinWeight.getComponent(i, k) > .5)) { const v = r.mesh.localToWorld(r.mesh.applyBoneTransform(i, new T.Vector3().fromBufferAttribute(g.attributes.position, i))); if (v.z > tip.z) tip.copy(v); }
  const muzzle = by.Head.worldToLocal(tip.clone()), height = () => { by.Head.updateWorldMatrix(true, false); return by.Head.localToWorld(muzzle.clone()).y; };
  // grazing: bend the neck until the mouth is just above the ground
  const bow = (a) => { nod('Neck', a * .22); nod('Neck1', a * .45); nod('Neck2', a * .33); nod('Head', -a * (spec.tuck ?? .22)); };
  const kneel = () => { lift(-hip * (spec.kneel?.[0] ?? .05)); spin(by.Bip01, X, (spec.kneel?.[1] ?? 7) * rad); };
  let low = 0, high = 170 * rad; for (let i = 0; i < 18; i++) { const mid = (low + high) / 2; reset(); kneel(); bow(mid); if (height() > hip * .05) low = mid; else high = mid; }
  const graze = low;
  return {
    graze,
    Walk: {time: spec.beat, frames: 32, pose: (t) => {
      reset(); carry(); lift(drop + hip * .008 * Math.cos(2 * tau * t)); spin(by.Bip01, Z, 1.6 * rad * Math.sin(tau * t)); spin(by.Spine1 ?? by.Spine, Y, 1.4 * rad * Math.sin(tau * t + .6));
      nod('Neck1', (3 * Math.cos(2 * tau * t + .5) + 3) * rad); nod('Head', -2 * rad * Math.cos(2 * tau * t + .5)); tail(t, 7 * rad);
      return Math.max(...legs.map((l) => {
        const p = ((t - l.at) % 1 + 1) % 1; if (p < DUTY) return place(l, 0, l.under + sweep * (.5 - p / DUTY), 0, 0);
        const u = (p - DUTY) / (1 - DUTY), up = Math.sin(Math.PI * u); return place(l, hip * (l.hind ? .07 : .09) * up, l.under + sweep * (smooth(u) - .5), (l.hind ? -26 : 58) * rad * up, (l.hind ? 34 : 46) * rad * Math.sin(Math.PI * Math.min(1, u * 1.25)));
      }));
    }},
    Idle: {time: 6, frames: 48, pose: (t) => { reset(); carry(); lift(hip * .002 * Math.sin(2 * tau * t)); nod('Neck1', (2 + 1.5 * Math.sin(tau * t)) * rad); spin(by.Neck2, Y, 7 * rad * Math.sin(tau * t)); spin(by.Head, Y, 5 * rad * Math.sin(tau * t - .4)); tail(t, 9 * rad, 2); if (by.Ear_L) spin(by.Ear_L, Y, 14 * rad * Math.max(0, Math.sin(3 * tau * t)) ** 6); return plant(); }},
    Idle_2: {time: 7, frames: 56, pose: (t) => { const s = Math.sin(Math.PI * t) ** 2; reset(); carry(); nod('Neck1', -7 * rad * s); spin(by.Neck1, Y, 16 * rad * Math.sin(tau * t)); spin(by.Neck2, Y, 14 * rad * Math.sin(tau * t - .25)); spin(by.Head, Y, 12 * rad * Math.sin(tau * t - .5)); tail(t, 12 * rad, 3); if (by.Ear_R) spin(by.Ear_R, Y, -16 * rad * Math.max(0, Math.sin(4 * tau * t)) ** 6); return plant(); }},
    Eating: {time: 5, frames: 60, pose: (t) => { reset(); kneel(); bow(graze + 2.2 * rad * Math.sin(5 * tau * t)); spin(by.Neck2, Y, 6 * rad * Math.sin(tau * t)); nod('Head', 3 * rad * Math.sin(5 * tau * t + 1)); tail(t, 9 * rad, 2); return plant(); }},
    ...more(r, spec, {nod, tail, bow, graze, carry}),
  };
}

/** Running, lying down and sleeping, for the animals of the land (animal-bodies.mjs). Running: each leg is on the ground for a
 *  third of the stride. Lying: the body goes down between its folded legs; the forelegs bend at the knee, hooves under the chest. */
function more(r, spec, {nod, tail, bow, graze, carry}) {
  const {by, legs, hip, spin, reset, place, lift} = r, tau = 2 * Math.PI, two = legs.length === 2, k = {beat: .5, reach: 1.9, duty: .34, at: [0, .55, .12, .67], bob: .05, pitch: 5, ...spec.run}, sweep = k.reach * hip * k.duty;
  const lie = {down: two ? .66 : .6, fore: [.07, .1, 150, 80], hind: two ? [.08, .3, 40, 60] : [.07, .42, -75, 60], tip: 0, ...spec.lie};
  const rest = (head) => (t) => {
    reset(); lift(-hip * lie.down + hip * .006 * Math.sin(tau * t)); spin(by.Bip01, X, lie.tip * rad); head(t); tail(t, 5 * rad);
    for (const l of legs) { const [dy, dz, fold, roll] = two || l.hind ? lie.hind : lie.fore; place(l, dy * hip, dz * hip, fold * rad, roll * rad); } return 0;
  };
  return {
    run: k.reach * hip / k.beat,
    Run: {time: k.beat, frames: 20, pose: (t) => {
      reset(); carry(); lift(-hip * .07 + hip * k.bob * Math.sin(tau * (t + .1))); spin(by.Bip01, X, k.pitch * rad * Math.sin(tau * t)); nod('Neck1', (k.neck ?? 10) * rad - k.pitch * .7 * rad * Math.sin(tau * t)); tail(t, 4 * rad);
      return Math.max(...legs.map((l, i) => {
        const p = ((t - (two ? l.at : k.at[i])) % 1 + 1) % 1; if (p < k.duty) return place(l, 0, l.under + sweep * (.5 - p / k.duty), 0, 0);
        const u = (p - k.duty) / (1 - k.duty), up = Math.sin(Math.PI * u); place(l, hip * (l.hind ? .2 : .22) * up, l.under + sweep * (smooth(u) - .5) * (1 + .3 * up), (l.hind ? -50 : 95) * rad * up, (l.hind ? 50 : 70) * rad * up); return 0; // in the air a hoof may be anywhere
      }));
    }},
    Lie: {time: 6, frames: 24, pose: rest((t) => { carry(); nod('Neck1', (two ? 4 : 12 + 2 * Math.sin(tau * t)) * rad); spin(by.Neck1, Y, 14 * rad * Math.sin(tau * t)); spin(by.Head, Y, 9 * rad * Math.sin(tau * t - .4)); })},
    Sleep: {time: 6, frames: 12, pose: rest(() => { if (two) { bow(graze * .25); spin(by.Neck1, Y, 50 * rad); } else { bow(graze * (spec.nap ?? .62)); spin(by.Neck1, Y, 24 * rad); spin(by.Head, Y, 16 * rad); } })},
    Sit: {time: 5, frames: 24, pose: (t) => { // a dog: the hind legs fold under, the forelegs stay straight
      reset(); spin(by.Bip01, X, -34 * rad); lift(-hip * .36); nod('Neck1', 20 * rad); nod('Head', (14 + 2 * Math.sin(2 * tau * t)) * rad); spin(by.Head, Y, 12 * rad * Math.sin(tau * t)); ['Tail', 'Tail1', 'Tail2'].forEach((n) => by[n] && spin(by[n], Y, 16 * rad * Math.sin(3 * tau * t)));
      for (const l of legs) place(l, l.hind ? hip * .02 : 0, l.hind ? hip * .32 : -hip * .05, (l.hind ? 20 : 0) * rad, 0); return 0;
    }},
    Call: {time: 2.4, frames: 24, pose: (t) => { const s = Math.sin(Math.PI * t) ** .6; reset(); nod('Neck1', -(two ? 16 : 12) * rad * s); nod('Head', -(two ? 22 : 16) * rad * s); tail(t, 5 * rad); return Math.max(...legs.map((l) => place(l, 0, 0, 0, 0))); }},
  };
}

/** Welded mesh in metres, bound to the pose the figure stands in. */
function skin(r) {
  const {mesh, bones} = r, g = mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  mesh.updateMatrixWorld(true); mesh.skeleton.update();
  const seen = new Map(), out = {p: [], n: [], u: [], j: [], w: [], i: []}, at = (v) => mesh.localToWorld(mesh.applyBoneTransform(v[1], v[0]));
  const index = mesh.skeleton.bones.map((b) => bones.indexOf(b));
  for (let i = 0; i < pos.count; i++) {
    const a = new T.Vector3().fromBufferAttribute(pos, i), n = new T.Vector3().fromBufferAttribute(nor, i), wa = at([a.clone(), i]), wn = at([a.clone().addScaledVector(n, 1), i]).sub(wa).normalize(); wa.multiplyScalar(.01);
    let ws = [0, 1, 2, 3].map((k) => [index[si.getComponent(i, k)], sw.getComponent(i, k)]).map(([j, w]) => (w > 0 && j >= 0 ? [j, w] : [0, 0])); const sum = ws.reduce((s, [, w]) => s + w, 0) || 1; ws = ws.map(([j, w]) => [j, w / sum]);
    const row = [...wa.toArray(), ...wn.toArray(), uv.getX(i), 1 - uv.getY(i)].map((x) => Math.round(x * 1e4) / 1e4), key = row.join() + ws.join();
    let k = seen.get(key); if (k === undefined) { k = seen.size; seen.set(key, k); out.p.push(...row.slice(0, 3)); out.n.push(...row.slice(3, 6)); out.u.push(...row.slice(6)); out.j.push(...ws.map(([j]) => j)); out.w.push(...ws.map(([, w]) => w)); }
    out.i.push(k);
  }
  return {...out, count: seen.size};
}

export function write(r, spec, jpg, names = ['Idle', 'Idle_2', 'Walk', 'Eating']) {
  const {bones} = r, chunks = [], views = [], accessors = []; let at = 0;
  const push = (buf, target) => { views.push({buffer: 0, byteOffset: at, byteLength: buf.length, ...(target && {target})}); chunks.push(buf); at += buf.length; const pad = (4 - (at % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); at += pad; } return views.length - 1; };
  const add = (arr, type, componentType, size, target, mm) => { let lim = {}; if (mm) { const lo = Array(size).fill(Infinity), hi = Array(size).fill(-Infinity); arr.forEach((v, i) => { lo[i % size] = Math.min(lo[i % size], v); hi[i % size] = Math.max(hi[i % size], v); }); lim = {min: lo, max: hi}; } accessors.push({bufferView: push(Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), target), componentType, count: arr.length / size, type, ...lim}); return accessors.length - 1; };
  r.reset(); r.bones[0].updateWorldMatrix(true, true);
  const m = skin(r);
  // every bone in its parent's frame, in metres
  const frame = () => { r.by.Bip01.updateWorldMatrix(true, true); const w = bones.map((o) => { const p = new T.Vector3(), q = new T.Quaternion(); o.matrixWorld.decompose(p, q, new T.Vector3()); return new T.Matrix4().compose(p.multiplyScalar(.01), q, new T.Vector3(1, 1, 1)); }); return {w, l: bones.map((o, i) => { const k = bones.indexOf(o.parent), p = new T.Vector3(), q = new T.Quaternion(); (k < 0 ? w[i] : w[k].clone().invert().multiply(w[i])).decompose(p, q, new T.Vector3()); return {p, q}; })}; };
  const still = frame(), short = (n) => Object.entries(r.by).find(([, o]) => o === n)?.[0] ?? n.name;
  const nodes = bones.map((o, i) => { const kids = bones.flatMap((b, k) => (b.parent === o ? [k] : [])); return {name: short(o), translation: still.l[i].p.toArray(), rotation: still.l[i].q.toArray(), ...(kids.length && {children: kids})}; });
  const tops = bones.flatMap((b, k) => (bones.includes(b.parent) ? [] : [k]));
  const ibm = new Float32Array(still.w.flatMap((x) => x.clone().invert().elements)), F = 5126;
  const prim = {attributes: {POSITION: add(new Float32Array(m.p), 'VEC3', F, 3, 34962, true), NORMAL: add(new Float32Array(m.n), 'VEC3', F, 3, 34962), TEXCOORD_0: add(new Float32Array(m.u), 'VEC2', F, 2, 34962), JOINTS_0: add(new Uint8Array(m.j), 'VEC4', 5121, 4, 34962), WEIGHTS_0: add(new Float32Array(m.w), 'VEC4', F, 4, 34962)}, indices: add(new Uint16Array(m.i), 'SCALAR', 5123, 1, 34963), material: 0};
  const body = nodes.push({name: 'Body', mesh: 0, skin: 0}) - 1, root = nodes.push({name: 'Animal', children: [...tops, body]}) - 1;
  const set = moves(r, spec), animations = []; let miss = 0;
  for (const name of names) {
    const {time, frames, pose} = set[name], rows = [], t = new Float32Array(frames + 1).map((_, i) => time * i / frames);
    for (let i = 0; i <= frames; i++) { miss = Math.max(miss, pose(i / frames)); rows.push(frame().l); }
    const samplers = [], channels = [], input = add(t, 'SCALAR', F, 1, undefined, true), track = (node, path, vals, type, size) => { samplers.push({input, output: add(vals, type, F, size), interpolation: 'LINEAR'}); channels.push({sampler: samplers.length - 1, target: {node, path}}); };
    bones.forEach((o, i) => {
      const v = new Float32Array(rows.length * 4); let last = null, moved = 0; rows.forEach((x, k) => { const q = x[i].q; if (last && last.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); last = q; q.toArray(v, k * 4); moved = Math.max(moved, q.angleTo(still.l[i].q)); });
      if (moved > 1e-3) track(i, 'rotation', v, 'VEC4', 4); if (o === r.by.Bip01) track(i, 'translation', new Float32Array(rows.flatMap((x) => x[i].p.toArray())), 'VEC3', 3);
    });
    animations.push({name, samplers, channels});
  }
  const image = push(jpg), box = accessors[prim.attributes.POSITION], height = box.max[1] - box.min[1], pace = spec.reach * r.hip * .01 / spec.beat;
  const gltf = {asset: {version: '2.0', generator: 'rocketbox-animals.mjs', copyright: 'Model: Copyright (c) 2020 Microsoft, MIT. Movement: Lemuria', extras: {pace, height, ...(set.run && names.includes('Run') && {run: set.run * .01})}}, scene: 0, scenes: [{nodes: [root]}], nodes, meshes: [{primitives: [prim]}], skins: [{joints: bones.map((_, i) => i), inverseBindMatrices: add(ibm, 'MAT4', F, 16)}],
    materials: [{name: 'Coat', pbrMetallicRoughness: {baseColorTexture: {index: 0}, metallicFactor: 0, roughnessFactor: .82}}], textures: [{source: 0, sampler: 0}], samplers: [{magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497}], images: [{bufferView: image, mimeType: 'image/jpeg'}], animations, accessors, bufferViews: views, buffers: [{byteLength: at}]};
  let text = Buffer.from(JSON.stringify(gltf)); text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]); const bin = Buffer.concat(chunks), head = Buffer.alloc(20), mid = Buffer.alloc(8);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + bin.length, 8); head.writeUInt32LE(text.length, 12); head.writeUInt32LE(0x4e4f534a, 16); mid.writeUInt32LE(bin.length, 0); mid.writeUInt32LE(0x004e4942, 4);
  return {glb: Buffer.concat([head, text, mid, bin]), miss: miss / r.hip, pace, height, tris: m.i.length / 3};
}

export async function buildAnimals({cache, dir, pin = false}) {
  const report = {}, got = {};
  await Promise.all(Object.entries(ANIMALS).map(async ([name, spec]) => {
    const base = `Animals/${spec.at}/`, want = pin ? {} : SHAS[name], [fbx, tga] = await Promise.all([pinned(cache, `${base}Export/${spec.at}.fbx`, want.fbx), pinned(cache, `${base}Textures/${spec.skin}_color.tga`, want.tga)]);
    got[name] = {fbx: sha(fbx), tga: sha(tga)};
    const from = join(cache, 'rocketbox', `${base}Textures/${spec.skin}_color.tga`.replaceAll('/', '__')), to = join(cache, 'rocketbox', name + '.jpg');
    execFileSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), ['-I', '-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").resize((1024,1024),Image.LANCZOS).save(sys.argv[2],quality=86,subsampling=0)', from, to]);
    const {glb, ...facts} = write(rig(await parse(fbx)), spec, readFileSync(to));
    if (facts.miss > .012) throw Error(`${name}: a hoof misses its place by ${(facts.miss * 100).toFixed(1)}% of the leg`);
    writeFileSync(join(dir, name + '.glb'), glb); report[name] = {bytes: glb.length, ...facts};
  }));
  return pin ? {report, got} : report;
}
