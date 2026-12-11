// Material batching for generated world GLBs (phone draw-call budget, docs/design/asset-canon.md).
// Project-original; deterministic; no dependencies.
//
// Input: a GLB whose scene is a flat list of nodes, each with a mesh and a translation / rotation / scale
// (the shape build-seven-worlds.mjs writes). Output: the same triangles, with every node transform baked
// into its vertices and every primitive that shares a material (and attribute set) merged into one.
// Materials that differ only by which copy of an identical texture they point at are treated as one, and
// duplicate images are written once. Material names and factors are kept, so RichWorldModel's surface
// classification and every colour stay as they were.
//
// Named objects the runtime decorates (tree crowns, cedar roofs) lose their own nodes in the merge, so
// their world positions and bounds are kept in an 'anchors' node: extras {anchors: [{name, position, min, max}]}.
import {createHash} from 'node:crypto';

const COMPONENTS = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4};

export function parseGlbBytes(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (dv.getUint32(0, true) !== 0x46546c67 || dv.getUint32(8, true) !== bytes.length) throw Error('Invalid GLB');
  const n = dv.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + n)));
  const binLength = dv.getUint32(20 + n, true);
  return {json, bin: bytes.subarray(28 + n, 28 + n + binLength)};
}

function readAccessor(json, bin, index) {
  const a = json.accessors[index], v = json.bufferViews[a.bufferView], comps = COMPONENTS[a.type];
  if (a.componentType !== 5126 || (v.byteStride && v.byteStride !== comps * 4)) throw Error('Only tightly packed float accessors are batched');
  const start = bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0);
  return new Float32Array(bin.buffer.slice(start, start + a.count * comps * 4));
}

function readIndices(json, bin, index) {
  const a = json.accessors[index], v = json.bufferViews[a.bufferView], start = bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0);
  const C = a.componentType === 5125 ? Uint32Array : a.componentType === 5123 ? Uint16Array : Uint8Array;
  return new C(bin.buffer.slice(start, start + a.count * C.BYTES_PER_ELEMENT));
}

// Column-major 4x4 from glTF TRS, and the matching normal transform (inverse transpose of the 3x3).
function trs(node) {
  const [tx, ty, tz] = node.translation ?? [0, 0, 0], [qx, qy, qz, qw] = node.rotation ?? [0, 0, 0, 1], [sx, sy, sz] = node.scale ?? [1, 1, 1];
  const r = [1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy + qz * qw), 2 * (qx * qz - qy * qw),
    2 * (qx * qy - qz * qw), 1 - 2 * (qx * qx + qz * qz), 2 * (qy * qz + qx * qw),
    2 * (qx * qz + qy * qw), 2 * (qy * qz - qx * qw), 1 - 2 * (qx * qx + qy * qy)]; // columns
  const point = (x, y, z) => [r[0] * sx * x + r[3] * sy * y + r[6] * sz * z + tx, r[1] * sx * x + r[4] * sy * y + r[7] * sz * z + ty, r[2] * sx * x + r[5] * sy * y + r[8] * sz * z + tz];
  // Normal: R * S^-1 * n (rotation is orthonormal), renormalised.
  const normal = (x, y, z) => { const a = x / sx, b = y / sy, c = z / sz, o = [r[0] * a + r[3] * b + r[6] * c, r[1] * a + r[4] * b + r[7] * c, r[2] * a + r[5] * b + r[8] * c], l = Math.hypot(...o) || 1; return [o[0] / l, o[1] / l, o[2] / l]; };
  return {point, normal, mirrored: sx * sy * sz < 0};
}

/**
 * @param {Uint8Array} bytes input GLB
 * @param {{anchors?: RegExp, generator?: string, extras?: object}} [options]
 * @returns {{bytes: Uint8Array, drawCalls: number, triangles: number, before: {drawCalls: number, nodes: number}, anchors: number}}
 */
export function batchByMaterial(bytes, options = {}) {
  const {json, bin} = parseGlbBytes(bytes), anchorsRe = options.anchors ?? /^(Canopy lower|Cedar roof)$/;
  const scene = json.scenes[json.scene ?? 0];
  // Canonical material key: its JSON with each texture reference replaced by the image's content hash
  // and the sampler, so copies of the same material from different kit modules become one.
  const imageHash = (json.images ?? []).map((img) => { const v = json.bufferViews[img.bufferView], s = bin.byteOffset + (v.byteOffset || 0); return createHash('sha1').update(new Uint8Array(bin.buffer, s, v.byteLength)).digest('hex'); });
  const texKey = (t) => JSON.stringify({image: imageHash[json.textures[t.index].source], sampler: json.samplers?.[json.textures[t.index].sampler] ?? null, texCoord: t.texCoord ?? 0});
  const materialKey = (m) => JSON.stringify(m, (k, v) => (v && typeof v === 'object' && 'index' in v && Object.keys(v).every((x) => ['index', 'texCoord', 'scale', 'strength', 'extensions'].includes(x)) ? {...v, index: texKey(v)} : v));
  const groups = new Map(), anchors = [];
  let triangles = 0, beforeDraws = 0;
  for (const ni of scene.nodes) {
    const node = json.nodes[ni];
    if (node.children?.length || node.matrix) throw Error('Batching expects a flat TRS scene');
    if (node.mesh === undefined) continue;
    const {point, normal, mirrored} = trs(node);
    let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const prim of json.meshes[node.mesh].primitives) {
      if ((prim.mode ?? 4) !== 4) throw Error('Only triangle lists are batched');
      beforeDraws++;
      const attrs = Object.keys(prim.attributes).sort(), mat = json.materials[prim.material];
      if (attrs.some((a) => !['POSITION', 'NORMAL', 'TEXCOORD_0', 'COLOR_0'].includes(a))) throw Error('Unsupported attribute in ' + attrs);
      const key = materialKey(mat) + '|' + attrs.join(',');
      const g = groups.get(key) ?? (groups.set(key, {material: mat, attrs, data: Object.fromEntries(attrs.map((a) => [a, []]))}), groups.get(key));
      const src = Object.fromEntries(attrs.map((a) => [a, readAccessor(json, bin, prim.attributes[a])]));
      const count = json.accessors[prim.attributes.POSITION].count;
      let order = prim.indices === undefined ? Array.from({length: count}, (_, i) => i) : Array.from(readIndices(json, bin, prim.indices));
      if (mirrored) for (let i = 0; i < order.length; i += 3) [order[i + 1], order[i + 2]] = [order[i + 2], order[i + 1]];
      for (const i of order) {
        const p = point(src.POSITION[i * 3], src.POSITION[i * 3 + 1], src.POSITION[i * 3 + 2]);
        g.data.POSITION.push(p[0], p[1], p[2]);
        for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
        if (src.NORMAL) g.data.NORMAL.push(...normal(src.NORMAL[i * 3], src.NORMAL[i * 3 + 1], src.NORMAL[i * 3 + 2]));
        if (src.TEXCOORD_0) g.data.TEXCOORD_0.push(src.TEXCOORD_0[i * 2], src.TEXCOORD_0[i * 2 + 1]);
        if (src.COLOR_0) { const c = COMPONENTS[json.accessors[prim.attributes.COLOR_0].type]; for (let k = 0; k < c; k++) g.data.COLOR_0.push(src.COLOR_0[i * c + k]); }
      }
      triangles += order.length / 3;
    }
    if (node.name && anchorsRe.test(node.name)) {
      const r3 = (v) => v.map((x) => +x.toFixed(4));
      anchors.push({name: node.name, position: r3(node.translation ?? [0, 0, 0]), min: r3(lo), max: r3(hi)});
    }
  }
  // Rebuild a compact GLB: one mesh and node per material group, referenced images written once.
  const out = {asset: {...json.asset, ...(options.generator ? {generator: options.generator} : {}), extras: {...(json.asset.extras ?? {}), ...(options.extras ?? {}), batched: 'one primitive per material (batch-glb.mjs)'}},
    scene: 0, scenes: [{nodes: []}], nodes: [], meshes: [], accessors: [], bufferViews: [], buffers: [{byteLength: 0}], materials: []};
  const chunks = []; let length = 0;
  const view = (b, target) => { const pad = (4 - (length % 4)) % 4; if (pad) { chunks.push(new Uint8Array(pad)); length += pad; } const i = out.bufferViews.push({buffer: 0, byteOffset: length, byteLength: b.length, ...(target ? {target} : {})}) - 1; chunks.push(b); length += b.length; return i; };
  const imageMap = new Map(), textureMap = new Map(), samplerMap = new Map();
  const remapTexture = (ref) => {
    const t = json.textures[ref.index], key = texKey(ref);
    if (!textureMap.has(key)) {
      const hash = imageHash[t.source];
      if (!imageMap.has(hash)) { const img = json.images[t.source], v = json.bufferViews[img.bufferView], s = bin.byteOffset + (v.byteOffset || 0); (out.images ??= []).push({mimeType: img.mimeType, bufferView: view(new Uint8Array(bin.buffer.slice(s, s + v.byteLength)))}); imageMap.set(hash, out.images.length - 1); }
      let sampler;
      if (t.sampler !== undefined) { const sk = JSON.stringify(json.samplers[t.sampler]); if (!samplerMap.has(sk)) { (out.samplers ??= []).push(json.samplers[t.sampler]); samplerMap.set(sk, out.samplers.length - 1); } sampler = samplerMap.get(sk); }
      (out.textures ??= []).push({source: imageMap.get(hash), ...(sampler === undefined ? {} : {sampler})});
      textureMap.set(key, out.textures.length - 1);
    }
    return {...ref, index: textureMap.get(key)};
  };
  for (const g of groups.values()) {
    const m = JSON.parse(JSON.stringify(g.material)), pbr = m.pbrMetallicRoughness;
    if (pbr?.baseColorTexture) pbr.baseColorTexture = remapTexture(pbr.baseColorTexture);
    if (pbr?.metallicRoughnessTexture) pbr.metallicRoughnessTexture = remapTexture(pbr.metallicRoughnessTexture);
    for (const k of ['normalTexture', 'occlusionTexture', 'emissiveTexture']) if (m[k]) m[k] = remapTexture(m[k]);
    const mi = out.materials.push(m) - 1, attributes = {};
    for (const a of g.attrs) {
      const f = new Float32Array(g.data[a]), type = a === 'TEXCOORD_0' ? 'VEC2' : a === 'COLOR_0' ? (g.data[a].length / (g.data.POSITION.length / 3) === 4 ? 'VEC4' : 'VEC3') : 'VEC3';
      const acc = {bufferView: view(new Uint8Array(f.buffer), 34962), componentType: 5126, count: g.data.POSITION.length / 3, type};
      if (a === 'POSITION') { acc.min = [Infinity, Infinity, Infinity]; acc.max = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < f.length; i++) { acc.min[i % 3] = Math.min(acc.min[i % 3], f[i]); acc.max[i % 3] = Math.max(acc.max[i % 3], f[i]); } }
      attributes[a] = out.accessors.push(acc) - 1;
    }
    const mesh = out.meshes.push({name: m.name, primitives: [{attributes, material: mi}]}) - 1;
    out.scenes[0].nodes.push(out.nodes.push({name: m.name, mesh}) - 1);
  }
  if (anchors.length) out.scenes[0].nodes.push(out.nodes.push({name: 'anchors', extras: {anchors}}) - 1);
  out.buffers[0].byteLength = length;
  const text = new TextEncoder().encode(JSON.stringify(out)), n = (text.length + 3) & ~3, glb = new Uint8Array(28 + n + length), dv = new DataView(glb.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, glb.length, true); dv.setUint32(12, n, true); dv.setUint32(16, 0x4e4f534a, true);
  glb.fill(32, 20, 20 + n); glb.set(text, 20); dv.setUint32(20 + n, length, true); dv.setUint32(24 + n, 0x004e4942, true);
  let at = 28 + n; for (const c of chunks) { glb.set(c, at); at += c.length; }
  return {bytes: glb, drawCalls: out.materials.length, triangles, before: {drawCalls: beforeDraws, nodes: json.nodes.length}, anchors: anchors.length};
}
