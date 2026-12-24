// Lemuria's people: ten adults built straight from Microsoft Rocketbox originals (MIT), pinned by commit and hash.
// For each person this writes two files:
//   <id>.glb      the near body: skin, eyes, hair and clothes as separate materials, the 15 visemes and 52 ARKit face shapes
//                 (sparse), and one body-build shape, on the bone names the game's mocap already uses;
//   <id>-far.glb  the same skeleton with a middle mesh (two draws) and a far mesh (one draw), for crowds.
// The two files share bone names and rest pose, so a near body can be hung on a far body's moving skeleton.
import {Worker} from 'node:worker_threads';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {MeshoptSimplifier} from 'meshoptimizer';
import {RCOMMIT, RSOURCE, parse, pinned, rBone} from './rocketbox-clips.mjs';

const here = dirname(fileURLToPath(import.meta.url));
export const PEOPLE = join(here, '../../src/avatar-pack/data/people.v1.json');
const sha = (b) => createHash('sha256').update(b).digest('hex');
/** Bump when the recipe changes, so finished people in the cache are made again. */
const RECIPE = 6;
/** Triangles of the middle and far meshes. */
export const LOD = {mid: 2300, far: 620};
const MAPS = ['body_color', 'body_normal', 'head_color', 'head_normal', 'opacity_color'];

const lower = (s) => s[0].toLowerCase() + s.slice(1);
/** 'blendShape1.AK_25_JawOpen' -> 'jawOpen', 'blendShape1.AA_VI_05_KK' -> 'viseme_kk'; undefined for the rest. */
export function shapeName(raw) {
  const v = /AA_VI_\d+_(\w+)$/.exec(raw); if (v) return 'viseme_' + ({Sil: 'sil', KK: 'kk'}[v[1]] ?? v[1]);
  const a = /AK_\d+_(\w+)$/.exec(raw); return a ? lower(a[1]) : undefined;
}
/** How far (metres) each part of the body swells when the build shape is at 1, along the surface. */
const SWELL = {Hips: .026, Spine: .042, Spine1: .034, Spine2: .02, Neck: .007, Head: .001};
for (const s of ['Left', 'Right']) Object.assign(SWELL, {[s + 'UpLeg']: .02, [s + 'Leg']: .009, [s + 'Arm']: .012, [s + 'ForeArm']: .006, [s + 'Shoulder']: .01});

class Glb {
  constructor() { this.chunks = []; this.size = 0; this.doc = {asset: {version: '2.0', generator: 'Lemuria Worlds rocketbox-people'}, scene: 0, scenes: [], nodes: [], meshes: [], skins: [], materials: [], textures: [], images: [], samplers: [{magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497}], accessors: [], bufferViews: [], buffers: []}; }
  view(bytes, target) { const pad = (4 - this.size % 4) % 4; if (pad) { this.chunks.push(Buffer.alloc(pad)); this.size += pad; } const b = Buffer.from(bytes.buffer ?? bytes, bytes.byteOffset ?? 0, bytes.byteLength); this.doc.bufferViews.push({buffer: 0, byteOffset: this.size, byteLength: b.length, ...(target && {target})}); this.chunks.push(b); this.size += b.length; return this.doc.bufferViews.length - 1; }
  accessor(arr, type, target, bounds) {
    const n = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16}[type], componentType = arr instanceof Float32Array ? 5126 : arr instanceof Uint32Array ? 5125 : arr instanceof Uint16Array ? 5123 : 5121;
    const a = {bufferView: this.view(arr, target), componentType, count: arr.length / n, type}; if (bounds) Object.assign(a, minmax(arr, n));
    this.doc.accessors.push(a); return this.doc.accessors.length - 1;
  }
  /** A morph target stored as only the points it moves. */
  sparse(delta) {
    const at = []; for (let i = 0; i < delta.length / 3; i++) if (Math.hypot(delta[i * 3], delta[i * 3 + 1], delta[i * 3 + 2]) > 2e-5) at.push(i);
    const count = delta.length / 3;
    if (!at.length) return (this.zero ??= new Map()).get(count) ?? (this.doc.accessors.push({componentType: 5126, count, type: 'VEC3', min: [0, 0, 0], max: [0, 0, 0]}), this.zero.set(count, this.doc.accessors.length - 1), this.doc.accessors.length - 1);
    const kept = new Float32Array(count * 3), vals = new Float32Array(at.length * 3); at.forEach((i, k) => { for (let c = 0; c < 3; c++) vals[k * 3 + c] = kept[i * 3 + c] = delta[i * 3 + c]; });
    this.doc.accessors.push({componentType: 5126, count, type: 'VEC3', ...minmax(kept, 3), sparse: {count: at.length, indices: {bufferView: this.view(new Uint16Array(at)), componentType: 5123}, values: {bufferView: this.view(vals)}}});
    return this.doc.accessors.length - 1;
  }
  texture(file) { this.doc.images.push({name: file.split('/').pop().replace(/\.\w+$/, ''), mimeType: file.endsWith('.png') ? 'image/png' : 'image/jpeg', bufferView: this.view(readFileSync(file))}); this.doc.textures.push({sampler: 0, source: this.doc.images.length - 1}); return {index: this.doc.textures.length - 1}; }
  bytes() {
    this.doc.buffers = [{byteLength: this.size}]; for (const k of Object.keys(this.doc)) if (Array.isArray(this.doc[k]) && !this.doc[k].length) delete this.doc[k];
    let j = Buffer.from(JSON.stringify(this.doc)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const bin = Buffer.concat([...this.chunks, Buffer.alloc((4 - this.size % 4) % 4)]);
    const h = Buffer.alloc(20); h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + bin.length, 8); h.writeUInt32LE(j.length, 12); h.write('JSON', 16); const bh = Buffer.alloc(8); bh.writeUInt32LE(bin.length, 0); bh.write('BIN\0', 4, 'latin1');
    return Buffer.concat([h, j, bh, bin]);
  }
}
function minmax(arr, n) { const min = Array(n).fill(Infinity), max = Array(n).fill(-Infinity); for (let i = 0; i < arr.length; i++) { const c = i % n; if (arr[i] < min[c]) min[c] = arr[i]; if (arr[i] > max[c]) max[c] = arr[i]; } return {min, max}; }

/** The figure in metres, y up, facing +z: bones at rest, and one merged vertex list with a part number per triangle. */
function read(root) {
  root.updateMatrixWorld(true); let mesh; root.traverse((o) => { if (o.isSkinnedMesh) mesh = o; });
  // Parents first (the files list bones in any order), under the figure's own root.
  const all = mesh.skeleton.bones, pelvis = all.find((b) => /Pelvis$/.test(b.name)), top = pelvis?.parent, src = []; if (!top) throw Error('No pelvis');
  pelvis.traverse((o) => { if (all.includes(o)) src.push(o); }); if (src.length !== all.length) throw Error(`${all.length - src.length} bones are not under the pelvis`);
  const place = all.map((b) => src.indexOf(b)), bones = [top, ...src].map((b, i) => {
    const p = new T.Vector3(), q = new T.Quaternion(); b.matrixWorld.decompose(p, q, new T.Vector3());
    return {name: i ? rBone(b.name) ?? b.name.replace(/^Bip01_/, 'Bip01 ') : 'Bip01', raw: b, m: new T.Matrix4().compose(p.multiplyScalar(.01), q, new T.Vector3(1, 1, 1))};
  });
  for (const b of bones) b.up = bones.findIndex((o) => o.raw === b.raw.parent);
  const g = mesh.geometry, A = g.attributes, N = new T.Matrix3().getNormalMatrix(mesh.matrixWorld), n = A.position.count, v = new T.Vector3();
  const names = Object.keys(mesh.morphTargetDictionary), shapes = names.map((raw, i) => [shapeName(raw), g.morphAttributes.position[i]]).filter(([s]) => s);
  if (shapes.length !== 67) throw Error('Expected 67 face shapes, found ' + shapes.length);
  const lin = new T.Matrix3().setFromMatrix4(mesh.matrixWorld), eyes = new Set(src.flatMap((b, i) => (/_[LR]Eye$/.test(b.name) ? [i] : [])));
  const raw = {pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), uv: new Float32Array(n * 2), joint: new Uint8Array(n * 4), weight: new Float32Array(n * 4), part: new Uint8Array(n), shape: shapes.map(() => new Float32Array(n * 3))};
  // 3ds Max wrote the materials in any order: go by their names.
  const partOf = [mesh.material].flat().map((m) => { const k = ['_body', '_head', '_opacity'].findIndex((e) => m.name.endsWith(e)); if (k < 0) throw Error('Unknown material ' + m.name); return k; });
  for (const gr of g.groups.length ? g.groups : [{start: 0, count: n, materialIndex: 0}]) for (let i = gr.start; i < gr.start + gr.count; i++) raw.part[i] = partOf[gr.materialIndex];
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(A.position, i).applyMatrix4(mesh.matrixWorld).multiplyScalar(.01).toArray(raw.pos, i * 3);
    v.fromBufferAttribute(A.normal, i).applyMatrix3(N).normalize().toArray(raw.nor, i * 3);
    raw.uv[i * 2] = A.uv.getX(i); raw.uv[i * 2 + 1] = 1 - A.uv.getY(i);
    let sum = 0; for (let k = 0; k < 4; k++) { raw.joint[i * 4 + k] = place[A.skinIndex.getComponent(i, k)] ?? 0; sum += raw.weight[i * 4 + k] = A.skinWeight.getComponent(i, k); }
    for (let k = 0; k < 4; k++) { raw.weight[i * 4 + k] /= sum || 1; if (!raw.weight[i * 4 + k]) raw.joint[i * 4 + k] = 0; }
    shapes.forEach(([, a], s) => v.fromBufferAttribute(a, i).applyMatrix3(lin).multiplyScalar(.01).toArray(raw.shape[s], i * 3));
  }
  // The eyeballs share the head's picture but get their own material, so they can shine.
  for (let t = 0; t < n; t += 3) if (raw.part[t] === 1 && [0, 1, 2].every((k) => eyes.has(raw.joint[(t + k) * 4]) && raw.weight[(t + k) * 4] > .9)) raw.part[t] = raw.part[t + 1] = raw.part[t + 2] = 3;
  if (bones.some((b, i) => i && (b.up < 0 || b.up >= i))) throw Error('Skeleton is not parents first');
  return {bones, raw, n, shapes: shapes.map(([s]) => s), joints: bones.slice(1)};
}

/** Body-build shape: a swell along normals averaged over every point that shares a place, so no seam opens. */
function build({raw, n, joints}) {
  const at = new Map(), key = (i) => [0, 1, 2].map((c) => Math.round(raw.pos[i * 3 + c] * 1e4)).join(); for (let i = 0; i < n; i++) { const k = key(i), s = at.get(k) ?? [0, 0, 0]; for (let c = 0; c < 3; c++) s[c] += raw.nor[i * 3 + c]; at.set(k, s); }
  const out = new Float32Array(n * 3), amount = joints.map((b) => SWELL[b.name] ?? 0);
  for (let i = 0; i < n; i++) {
    const s = at.get(key(i)), l = Math.hypot(...s) || 1; let a = 0; for (let k = 0; k < 4; k++) a += amount[raw.joint[i * 4 + k]] * raw.weight[i * 4 + k];
    a *= 1 + .35 * Math.max(-.5, s[2] / l); for (let c = 0; c < 3; c++) out[i * 3 + c] = s[c] / l * a * (c === 1 ? .35 : 1);
  }
  return out;
}

/** The points of some triangles, repeated points shared. */
function pick(fig, parts) {
  const {raw, n} = fig, seen = new Map(), from = [], index = [];
  for (let t = 0; t < n; t += 3) { if (!parts.includes(raw.part[t])) continue; for (let i = t; i < t + 3; i++) {
    const k = [raw.part[i], ...[0, 1, 2].map((c) => Math.round(raw.pos[i * 3 + c] * 1e5)), ...[0, 1, 2].map((c) => Math.round(raw.nor[i * 3 + c] * 200)), ...[0, 1].map((c) => Math.round(raw.uv[i * 2 + c] * 8192)), ...raw.joint.subarray(i * 4, i * 4 + 4)].join();
    let j = seen.get(k); if (j === undefined) { seen.set(k, j = from.length); from.push(i); } index.push(j); } }
  const take = (a, w) => { const o = new a.constructor(from.length * w); from.forEach((i, j) => { for (let c = 0; c < w; c++) o[j * w + c] = a[i * w + c]; }); return o; };
  return {index: new Uint32Array(index), pos: take(raw.pos, 3), nor: take(raw.nor, 3), uv: take(raw.uv, 2), joint: take(raw.joint, 4), weight: take(raw.weight, 4), part: take(raw.part, 1), build: take(fig.swell, 3), shape: raw.shape.map((s) => take(s, 3))};
}
const compact = (m, index) => { const map = new Map(), from = [], idx = new Uint32Array(index.length); index.forEach((i, k) => { let j = map.get(i); if (j === undefined) { map.set(i, j = from.length); from.push(i); } idx[k] = j; }); const take = (a, w) => { const o = new a.constructor(from.length * w); from.forEach((i, j) => { for (let c = 0; c < w; c++) o[j * w + c] = a[i * w + c]; }); return o; }; return {index: idx, pos: take(m.pos, 3), nor: take(m.nor, 3), uv: take(m.uv, 2), joint: take(m.joint, 4), weight: take(m.weight, 4), build: take(m.build, 3), shape: []}; };
/** Fewer triangles, keeping the outline, the shading and the picture's layout. */
function simplify(m, tris) {
  const n = m.pos.length / 3, attr = new Float32Array(n * 5); for (let i = 0; i < n; i++) { attr.set(m.nor.subarray(i * 3, i * 3 + 3), i * 5); attr.set(m.uv.subarray(i * 2, i * 2 + 2), i * 5 + 3); }
  let [index] = MeshoptSimplifier.simplifyWithAttributes(m.index, m.pos, 3, attr, 5, [.25, .25, .25, 6, 6], null, tris * 3, 1, ['Prune']);
  if (index.length / 3 > tris * 1.25) [index] = MeshoptSimplifier.simplifySloppy(m.index, m.pos, 3, null, tris * 3, 1);
  return compact(m, index);
}

function skeleton(glb, fig) {
  const {bones} = fig; glb.doc.nodes = bones.map((b, i) => {
    const p = new T.Vector3(), q = new T.Quaternion(); (b.up < 0 ? b.m : bones[b.up].m.clone().invert().multiply(b.m)).decompose(p, q, new T.Vector3());
    const children = bones.flatMap((o, k) => (o.up === i ? [k] : [])); return {name: b.name, translation: p.toArray(), rotation: q.normalize().toArray(), ...(children.length && {children})};
  });
  const inv = new Float32Array(fig.joints.length * 16); fig.joints.forEach((b, i) => b.m.clone().invert().toArray(inv, i * 16));
  glb.doc.skins = [{joints: fig.joints.map((_, i) => i + 1), skeleton: 0, inverseBindMatrices: glb.accessor(inv, 'MAT4')}];
  glb.doc.scenes = [{name: 'Scene', nodes: [0]}];
}
function prim(glb, m, material, shapes = []) {
  const small = m.pos.length / 3 < 65536 ? new Uint16Array(m.index) : m.index;
  const w = new Uint8Array(m.weight.length); for (let i = 0; i < w.length; i += 4) { let left = 255, big = 0; for (let k = 0; k < 4; k++) { w[i + k] = Math.round(m.weight[i + k] * 255); left -= w[i + k]; if (w[i + k] > w[i + big]) big = k; } w[i + big] += left; }
  const W = {bufferView: glb.view(w, 34962), componentType: 5121, normalized: true, count: w.length / 4, type: 'VEC4'}; glb.doc.accessors.push(W); const weights = glb.doc.accessors.length - 1;
  return {attributes: {POSITION: glb.accessor(m.pos, 'VEC3', 34962, true), NORMAL: glb.accessor(m.nor, 'VEC3', 34962), TEXCOORD_0: glb.accessor(m.uv, 'VEC2', 34962), JOINTS_0: glb.accessor(m.joint, 'VEC4', 34962), WEIGHTS_0: weights}, indices: glb.accessor(small, 'SCALAR', 34963), material, targets: [{POSITION: glb.sparse(m.build)}, ...shapes.map((s) => ({POSITION: glb.sparse(s)}))]};
}
function hang(glb, name, primitives, names) { glb.doc.meshes.push({name, primitives, weights: names.map(() => 0), extras: {targetNames: names}}); glb.doc.nodes.push({name, mesh: glb.doc.meshes.length - 1, skin: 0}); glb.doc.scenes[0].nodes.push(glb.doc.nodes.length - 1); }

/** Full-size pictures as KTX2: 2048 pixels, and still lighter for a graphics card than the 1024-pixel pictures inside the models. */
const FULL = ['body', 'body_normal', 'head', 'head_normal'];
const encodeFull = (work, name) => new Promise((ok, no) => { const w = new Worker(join(here, 'build-surfaces.mjs'), {stdout: true}); w.on('error', no); w.on('message', (m) => { void w.terminate(); ok(m.file); });
  w.postMessage({layers: [new Uint8Array(readFileSync(join(work, name + '.rgba')))], size: 2048, kind: name.endsWith('normal') ? 'relief' : 'colour', uastc: false, part: name}); });

export async function buildPeople({cache, out}) {
  await MeshoptSimplifier.ready; const manifest = JSON.parse(readFileSync(PEOPLE, 'utf8')), dir = join(out, 'assets/people'); mkdirSync(dir, {recursive: true});
  const recipe = sha(Buffer.concat(['rocketbox-people.mjs', 'people_textures.py'].map((f) => readFileSync(join(here, f))))).slice(0, 12);
  const quiet = console.warn; const queue = [...manifest.people]; let changed = false;
  const one = async (who) => {
    const kept = join(cache, 'people', `${who.id}-${RECIPE}-${recipe}`), files = [`${who.id}.glb`, `${who.id}-far.glb`, ...FULL.map((n) => `${who.id}-${n}.ktx2`)];
    if (!files.every((f) => existsSync(join(kept, f)))) {
      const base = `Avatars/${who.from}/`, name = who.from.split('/').pop(), maps = MAPS.filter((m) => who.cards !== false || m !== 'opacity_color'), want = {[`Export/${name}_facial.fbx`]: 0, ...Object.fromEntries(maps.map((m) => [`Textures/${who.code}_${m}.tga`, 0]))}, got = {};
      await Promise.all(Object.keys(want).map(async (p) => { got[p] = await pinned(cache, base + p, who.sources?.[p]); }));
      const sources = Object.fromEntries(Object.keys(want).map((p) => [p, sha(got[p])])); if (JSON.stringify(sources) !== JSON.stringify(who.sources)) { who.sources = sources; changed = true; }
      const work = join(kept, 'work'); mkdirSync(work, {recursive: true});
      const fig = read(await parse(got[`Export/${name}_facial.fbx`])); fig.swell = build(fig);
      const parts = {body: pick(fig, [0]), head: pick(fig, [1]), hair: pick(fig, [2]), eyes: pick(fig, [3])};
      // What each triangle is attached to tells the picture step where skin, hair, tops and trousers can be.
      const names = fig.joints.map((b) => b.name), main = (m, i) => { let b = 0; for (let k = 1; k < 4; k++) if (m.weight[i * 4 + k] > m.weight[i * 4 + b]) b = k; return names[m.joint[i * 4 + b]]; };
      const tri = (m) => Array.from({length: m.index.length / 3}, (_, t) => { const v = [...m.index.subarray(t * 3, t * 3 + 3)]; return {b: main(m, v[0]), uv: v.flatMap((i) => [...m.uv.subarray(i * 2, i * 2 + 2)]), p: [0, 1, 2].map((c) => v.reduce((s, i) => s + m.pos[i * 3 + c], 0) / 3)}; });
      const eye = fig.joints.find((b) => b.name === 'Bip01 LEye').m, ey = new T.Vector3().setFromMatrixPosition(eye);
      writeFileSync(join(work, 'geometry.json'), JSON.stringify({code: who.code, eye: ey.toArray(), body: tri(parts.body), head: tri(parts.head), eyes: tri(parts.eyes)}));
      const at = (p) => join(cache, 'rocketbox', (base + p).replaceAll('/', '__'));
      execFileSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), ['-I', join(here, 'people_textures.py'), work, ...maps.map((m) => at(`Textures/${who.code}_${m}.tga`)), ...(who.cards === false ? [''] : []), who.hair ?? ''], {stdio: ['ignore', 'ignore', 'inherit']});
      const mean = JSON.parse(readFileSync(join(work, 'mean.json'), 'utf8')), extras = {source: `${RSOURCE} ${who.from}`, commit: RCOMMIT, license: 'MIT (Microsoft Rocketbox, Copyright (c) 2020 Microsoft)'};
      { const g = new Glb(); g.doc.asset.extras = extras; skeleton(g, fig); const f = (n) => join(work, n);
        const mat = (part, o) => g.doc.materials.push({name: `person_${part}`, extras: {part, mean}, ...o}) - 1;
        const body = mat('body', {normalTexture: g.texture(f('body_normal.jpg')), pbrMetallicRoughness: {baseColorTexture: g.texture(f('body.jpg')), metallicRoughnessTexture: g.texture(f('body_mask.jpg')), metallicFactor: 0, roughnessFactor: 1}});
        const color = g.texture(f('head.jpg')), head = mat('head', {normalTexture: g.texture(f('head_normal.jpg')), pbrMetallicRoughness: {baseColorTexture: color, metallicRoughnessTexture: g.texture(f('head_mask.jpg')), metallicFactor: 0, roughnessFactor: 1}});
        const eyes = mat('eyes', {pbrMetallicRoughness: {baseColorTexture: color, metallicFactor: 0, roughnessFactor: .12}}), hair = who.cards === false ? -1 : mat('hair', {alphaMode: 'MASK', alphaCutoff: .42, doubleSided: true, pbrMetallicRoughness: {baseColorTexture: g.texture(f('hair.png')), metallicFactor: 0, roughnessFactor: .55}});
        hang(g, 'Body', [prim(g, parts.body, body)], ['build']); hang(g, 'Face', [prim(g, parts.head, head, parts.head.shape), prim(g, parts.eyes, eyes, parts.eyes.shape), ...(parts.hair.index.length ? [prim(g, parts.hair, hair, parts.hair.shape)] : [])], ['build', ...fig.shapes]);
        writeFileSync(join(kept, files[0]), g.bytes()); }
      { const g = new Glb(); g.doc.asset.extras = extras;
        // Fingers follow the hand and the face follows the head; then everything goes onto one sheet of pictures.
        const small = names.map((n) => { const h = /^(Left|Right)Hand./.exec(n); return names.indexOf(h ? h[1] + 'Hand' : /^Bip01 /.test(n) ? 'Head' : /ToeBase$/.test(n) ? n.replace('ToeBase', 'Foot') : n); });
        const CELL = {0: [0, 0, .5], 1: [.5, 0, .5], 3: [.5, 0, .5], 2: [0, .5, .5]};
        const sheet = (m, all) => { m.joint = m.joint.map((j, i) => (m.weight[i] ? small[j] : 0)); for (let i = 0; i < m.part.length; i++) { if (!all && m.part[i] === 2) continue; const [x, y, s] = CELL[m.part[i]]; for (const [c, o] of [[0, x], [1, y]]) m.uv[i * 2 + c] = o + Math.min(.998, Math.max(.002, m.uv[i * 2 + c])) * s; } return m; };
        const solid = sheet(pick(fig, [0, 1, 3]), true), cards = sheet(pick(fig, [2]), false), whole = sheet(pick(fig, [0, 1, 2, 3]), true), share = Math.min(.3, cards.index.length / (solid.index.length + cards.index.length) * 1.3);
        skeleton(g, fig); const pictures = g.texture(join(work, 'sheet.jpg')), mask = g.texture(join(work, 'sheet_mask.jpg'));
        const all = g.doc.materials.push({name: 'person_sheet', extras: {part: 'sheet', mean}, doubleSided: true, pbrMetallicRoughness: {baseColorTexture: pictures, metallicRoughnessTexture: mask, metallicFactor: 0, roughnessFactor: 1}}) - 1;
        const hair = who.cards === false ? -1 : g.doc.materials.push({name: 'person_hair', extras: {part: 'hair', mean}, alphaMode: 'MASK', alphaCutoff: .42, doubleSided: true, pbrMetallicRoughness: {baseColorTexture: g.texture(join(work, 'hair_small.png')), metallicFactor: 0, roughnessFactor: .6}}) - 1;
        hang(g, 'Mid', [prim(g, simplify(solid, Math.round(LOD.mid * (1 - share))), all), ...(cards.index.length ? [prim(g, simplify(cards, Math.round(LOD.mid * share)), hair)] : [])], ['build']); hang(g, 'Far', [prim(g, simplify(whole, LOD.far), all)], ['build']);
        writeFileSync(join(kept, files[1]), g.bytes()); }
      for (const n of FULL) writeFileSync(join(kept, `${who.id}-${n}.ktx2`), await encodeFull(work, n));
      if (!process.env.KEEP_PEOPLE_WORK) rmSync(work, {recursive: true}); if (!process.env.KEEP_PEOPLE_SOURCES) for (const m of MAPS) rmSync(at(`Textures/${who.code}_${m}.tga`), {force: true}); // 50 MB a person; the finished files are kept
    }
    const size = files.map((f) => { const b = readFileSync(join(kept, f)); writeFileSync(join(dir, f), b); return b.length; }); return `${who.id} ${size.map((s) => (s / 1e6).toFixed(1)).join('+')} MB`;
  };
  console.warn = () => {}; const done = []; // three's FBX reader warns about 3ds Max material maps it does not use
  try { await Promise.all([0, 1, 2].map(async () => { for (let w; (w = queue.shift());) done.push(await one(w)); })); } finally { console.warn = quiet; }
  if (changed) writeFileSync(PEOPLE, JSON.stringify(manifest, null, 1) + '\n');
  return done;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const app = join(here, '../..'); console.log((await buildPeople({cache: join(app, '.cache/asset-sources'), out: join(app, '../assets/export')})).join('\n')); }
