// New versions of a building, delivered as a file. The list is assets/deliveries.v1.json; each entry names the building it is for,
// where the file lies (a public repository, one commit, one hash) and is put in the place of the file this repository makes itself.
// Everything around it stays: id, page, card, rooms and spot. Sizes, the light copy and the lists are made here, never typed.
//   node scripts/assets/swap.mjs <file.glb> ...   adds an entry (see that file)
//   npm run assets                                 puts every delivery in place (DELIVERY_DIR=<folder> reads the files from there)
import {download} from './download.mjs';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {basename, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Matrix4, Quaternion, Vector3} from 'three';
import {parseGlb} from './glb-audit.mjs';
import {simplify} from './mesh-simplify.mjs';

export const LIST = fileURLToPath(new URL('../../../assets/deliveries.v1.json', import.meta.url));
export const FAMILIES = ['residences', 'village', 'sacred', 'drawn', 'estates', 'resort'];
export const sha = (b) => createHash('sha256').update(b).digest('hex');
/** What a browser reads without help. Anything else has to be exported again. */
const READS = new Set(['KHR_materials_emissive_strength', 'KHR_materials_transmission', 'KHR_materials_ior', 'KHR_materials_clearcoat', 'KHR_materials_sheen', 'KHR_materials_specular', 'KHR_materials_unlit', 'KHR_materials_volume', 'KHR_texture_transform', 'KHR_mesh_quantization', 'KHR_lights_punctual', 'EXT_texture_webp', 'EXT_mesh_gpu_instancing']);

const matrix = (n) => n.matrix ? new Matrix4().fromArray(n.matrix) : new Matrix4().compose(new Vector3(...(n.translation ?? [0, 0, 0])), new Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new Vector3(...(n.scale ?? [1, 1, 1])));
/** Every primitive where it stands in the house: {P: flat corners, material, paint: the mean colour kept on its corners}. */
export function triangles({json: j, bin}) {
  const numbers = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], C = {5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5122: Int16Array, 5121: Uint8Array, 5120: Int8Array}[a.componentType], w = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4}[a.type];
    const step = v.byteStride ?? C.BYTES_PER_ELEMENT * w, from = bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), dv = new DataView(bin.buffer), get = {5126: 'getFloat32', 5125: 'getUint32', 5123: 'getUint16', 5122: 'getInt16', 5121: 'getUint8', 5120: 'getInt8'}[a.componentType];
    const top = a.normalized ? {5123: 65535, 5122: 32767, 5121: 255, 5120: 127}[a.componentType] : 1, out = new Float64Array(a.count * w); for (let k = 0; k < a.count; k++) for (let c = 0; c < w; c++) out[k * w + c] = dv[get](from + k * step + c * C.BYTES_PER_ELEMENT, true) / top; return out; };
  const out = [], walk = (i, up) => { const n = j.nodes[i], m = up.clone().multiply(matrix(n)); if (n.mesh !== undefined && n.name !== 'collider') for (const p of j.meshes[n.mesh].primitives) { if ((p.mode ?? 4) !== 4) continue;
      const pos = numbers(p.attributes.POSITION), at = p.indices === undefined ? null : numbers(p.indices), count = at ? at.length : pos.length / 3, P = new Float32Array(count * 3), v = new Vector3(); for (let k = 0; k < count; k++) { v.fromArray(pos, (at ? at[k] : k) * 3).applyMatrix4(m).toArray(P, k * 3); }
      const c = p.attributes.COLOR_0 === undefined ? null : numbers(p.attributes.COLOR_0), wide = c ? c.length / (pos.length / 3) : 3, paint = [0, 0, 0]; if (c) for (let k = 0; k < c.length; k += wide) for (let i = 0; i < 3; i++) paint[i] += c[k + i] * wide / c.length;
      out.push({P, material: j.materials?.[p.material] ?? {}, paint: c ? paint : [1, 1, 1]}); } for (const c of n.children ?? []) walk(c, m); };
  for (const i of j.scenes[j.scene ?? 0].nodes) walk(i, new Matrix4()); return out;
}
/** Width and height of an embedded PNG, JPEG or WebP. */
export function pictureSize(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), t = (i, s) => Buffer.from(b.subarray(i, i + s.length)).toString('latin1') === s;
  if (t(1, 'PNG')) return [v.getUint32(16), v.getUint32(20)];
  if (t(8, 'WEBP')) return t(12, 'VP8X') ? [1 + (v.getUint32(24, true) & 0xffffff), 1 + (v.getUint32(26, true) >>> 8)] : t(12, 'VP8L') ? [1 + (v.getUint32(21, true) & 0x3fff), 1 + (v.getUint32(21, true) >>> 14 & 0x3fff)] : [v.getUint16(26, true) & 0x3fff, v.getUint16(28, true) & 0x3fff];
  if (b[0] === 0xff && b[1] === 0xd8) for (let i = 2; i + 9 < b.length;) { const m = b[i + 1]; if (b[i] !== 0xff || m === 0xff) { i++; continue; } if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [v.getUint16(i + 7), v.getUint16(i + 5)]; i += 2 + (m >= 0xd0 && m <= 0xd9 ? 0 : v.getUint16(i + 2)); }
  return null;
}
const plan = (json) => json.nodes.find((n) => n.extras?.interaction)?.extras.interaction ?? json.nodes.find((n) => n.name === 'interaction')?.extras ?? null;
/** What is in a delivered file, measured. */
export function measure(bytes) {
  const g = parseGlb(bytes), {json} = g, parts = triangles(g), low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9]; for (const {P} of parts) for (let i = 0; i < P.length; i++) { low[i % 3] = Math.min(low[i % 3], P[i]); high[i % 3] = Math.max(high[i % 3], P[i]); }
  const pictures = (json.images ?? []).map((q) => { const v = json.bufferViews[q.bufferView]; return v ? pictureSize(g.bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)) : null; });
  return {triangles: parts.reduce((n, q) => n + q.P.length / 9, 0), draws: parts.length, size: [0, 1, 2].map((i) => +(high[i] - low[i]).toFixed(2)), low, high, pictures, rooms: plan(json)?.rooms?.length ?? 0, unread: (json.extensionsRequired ?? []).filter((e) => !READS.has(e)), outside: (json.images ?? []).filter((q) => q.bufferView === undefined).length + (json.buffers ?? []).filter((q) => q.uri).length};
}

/** A GLB from plain parts: one mesh, one primitive for each. */
function write(name, prims, extras) {
  const j = {asset: {version: '2.0', generator: 'deliveries.mjs'}, scene: 0, scenes: [{nodes: [0]}], nodes: [{name, mesh: 0, extras}], meshes: [{name, primitives: []}], materials: [], accessors: [], bufferViews: [], buffers: [{byteLength: 0}]}, chunks = []; let length = 0;
  const acc = (f, type, w, bounds) => { const b = Buffer.from(f.buffer, f.byteOffset, f.byteLength), a = {bufferView: j.bufferViews.push({buffer: 0, byteOffset: length, byteLength: b.length, target: 34962}) - 1, componentType: 5126, count: f.length / w, type}; length += b.length; chunks.push(b); if (bounds) { a.min = [1e9, 1e9, 1e9]; a.max = [-1e9, -1e9, -1e9]; for (let i = 0; i < f.length; i++) { a.min[i % 3] = Math.min(a.min[i % 3], f[i]); a.max[i % 3] = Math.max(a.max[i % 3], f[i]); } } return j.accessors.push(a) - 1; };
  for (const p of prims) j.meshes[0].primitives.push({attributes: {POSITION: acc(p.P, 'VEC3', 3, true), NORMAL: acc(p.N, 'VEC3', 3), COLOR_0: acc(p.C, 'VEC4', 4)}, material: j.materials.push(p.material) - 1});
  j.buffers[0].byteLength = length; let text = Buffer.from(JSON.stringify(j)); text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]);
  const head = Buffer.alloc(20), mid = Buffer.alloc(8); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + length, 8); head.writeUInt32LE(text.length, 12); head.writeUInt32LE(0x4e4f534a, 16); mid.writeUInt32LE(length, 0); mid.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([head, text, mid, ...chunks]);
}
/** The light copy: the same outline in plain colours, `most` triangles at the most, glass apart, two draws. `tone(material)` gives the mean colour of a part that wears a picture. */
export function lightCopy(bytes, name, {most = 6000, tone = () => null} = {}) {
  const parts = triangles(parseGlb(bytes)), glass = (m) => m.alphaMode === 'BLEND' || (m.extensions?.KHR_materials_transmission?.transmissionFactor ?? 0) > .3;
  let tol = .01, done; do { done = [false, true].map((clear) => { const P = [], C = []; for (const q of parts) { if (glass(q.material) !== clear) continue; const n = q.P.length / 3, s = simplify(q.P, Int32Array.from({length: n}, (_, i) => i), tol), base = q.material.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1], t = tone(q.material) ?? [1, 1, 1];
        for (let i = 0; i < s.F.length; i++) { P.push(s.P[s.F[i] * 3], s.P[s.F[i] * 3 + 1], s.P[s.F[i] * 3 + 2]); C.push(...[0, 1, 2].map((k) => base[k] * t[k] * q.paint[k]), 1); } } return {P: Float32Array.from(P), C: Float32Array.from(C)}; }); tol *= 1.7; } while (done[0].P.length / 9 + done[1].P.length / 9 > most && tol < 1.5);
  const normals = (P) => { const N = new Float32Array(P.length), a = new Vector3(), b = new Vector3(), c = new Vector3(); for (let i = 0; i < P.length; i += 9) { a.fromArray(P, i); b.fromArray(P, i + 3).sub(a); c.fromArray(P, i + 6).sub(a); b.cross(c).normalize(); for (const k of [0, 3, 6]) b.toArray(N, i + k); } return N; };
  const look = [{name: 'massing', pbrMetallicRoughness: {metallicFactor: 0, roughnessFactor: .9}, doubleSided: true}, {name: 'glass', pbrMetallicRoughness: {baseColorFactor: [1, 1, 1, .35], metallicFactor: 0, roughnessFactor: .1}, alphaMode: 'BLEND', doubleSided: true}];
  return write(name + '-lod1', done.map((q, i) => ({...q, N: normals(q.P), material: look[i]})).filter((q) => q.P.length), {lod: 1, made: 'from the delivered model'});
}
/** Gives a delivered model the rooms, doors and walls to walk that the building had, when it brings none of its own. */
export function withPlan(bytes, from) {
  const g = parseGlb(bytes); if (plan(g.json)) return bytes; const node = structuredClone(from.nodes.find((n) => n.name === 'interaction' || n.extras?.interaction)); delete node.mesh; delete node.children;
  g.json.nodes.push(node); g.json.scenes[g.json.scene ?? 0].nodes.push(g.json.nodes.length - 1); let text = Buffer.from(JSON.stringify(g.json)); text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]);
  const head = Buffer.alloc(20), mid = Buffer.alloc(8), bin = Buffer.from(g.bin.buffer, g.bin.byteOffset, g.bin.byteLength); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + bin.length, 8); head.writeUInt32LE(text.length, 12); head.writeUInt32LE(0x4e4f534a, 16); mid.writeUInt32LE(bin.length, 0); mid.writeUInt32LE(0x004e4942, 4); return Buffer.concat([head, text, mid, bin]);
}

async function bring(entry, file, hash, cache) {
  const local = process.env.DELIVERY_DIR && join(process.env.DELIVERY_DIR, basename(file)), kept = join(cache, hash + '.glb'); let bytes;
  if (local && existsSync(local)) bytes = readFileSync(local); else if (existsSync(kept)) bytes = readFileSync(kept);
  else { const r = await download(`https://raw.githubusercontent.com/${entry.repository}/${entry.commit}/${file.split('/').map(encodeURIComponent).join('/')}`); if (!r.ok) throw Error(`Delivery not found (${r.status}): ${file}`); bytes = Buffer.from(await r.arrayBuffer()); }
  if (sha(bytes) !== hash) throw Error('The delivered file is not the one in the list: ' + file); mkdirSync(cache, {recursive: true}); writeFileSync(kept, bytes); return bytes;
}
/** The house itself inside a model that also has a garden: it grew as the whole did. */
const walls = (f, old, now) => Object.fromEntries([['width', 0], ['depth', 2], ['height', 1]].map(([k, i]) => [k, +(f[k] * (Math.abs(now[i] - old[i]) < .5 ? 1 : now[i] / old[i])).toFixed(2)]));
/** Puts every delivery in place. `out` is assets/export/worlds. Run after the generators and before the room light. */
export async function placeDeliveries({out, cache, list = JSON.parse(readFileSync(LIST, 'utf8')).models}) {
  for (const e of list) {
    const file = join(out, e.family, e.for + '.glb'), listFile = join(out, e.family, 'manifest.json'); if (!existsSync(file)) throw Error('No building with the id ' + e.for);
    const made = readFileSync(file), was = measure(made), raw = await bring(e, e.path, e.sha256, cache), m = measure(raw); if (m.unread.length || m.outside) throw Error(`${e.for}: export it again as one file without ${m.unread.join(', ') || 'files outside it'}`);
    const near = withPlan(raw, parseGlb(made).json), kept = join(cache, 'far-' + sha(e.sha256 + JSON.stringify(e.tones ?? 0)).slice(0, 24) + '.glb'), far = e.far ? await bring(e, e.far.path, e.far.sha256, cache) : existsSync(kept) ? readFileSync(kept) : lightCopy(raw, e.for, {tone: (q) => e.tones?.[q.name] ?? null}); if (!e.far) writeFileSync(kept, far); writeFileSync(file, near); writeFileSync(join(out, e.family, e.for + '-lod1.glb'), far);
    const manifest = JSON.parse(readFileSync(listFile, 'utf8')), f = measure(far); for (const [id, q, b] of [[e.for, m, near], [e.for + '-lod1', f, far]]) { const row = manifest.assets.find((a) => a.id === id); if (row) Object.assign(row, {triangles: q.triangles, drawCalls: q.draws, bytes: b.length, delivered: e.commit.slice(0, 7), ...(row.footprint ? {footprint: walls(row.footprint, was.size, q.size)} : {})}); } writeFileSync(listFile, JSON.stringify(manifest, null, 2) + '\n');
    console.log(`${e.for}: ${m.triangles} triangles, far copy ${f.triangles}${m.rooms ? '' : ', walked by the rooms it had'}`);
  }
  return list.length;
}
