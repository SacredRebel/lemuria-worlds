// Structural audit of a binary glTF 2.0 (GLB) file, with no dependencies.
// Used by audit-assets.mjs (the canonical library check) and by the residence family tests.
// It checks what a phone renderer and the Khronos validator care about most: container lengths,
// accessor ranges and bounds, index ranges, finite positions, unit normals, and the
// conventions in docs/design/asset-canon.md (metres, Y up, origin at ground centre, budgets).
// It is not a replacement for glTF-Validator; it is the in-repo gate until that tool is approved.

const COMPONENTS = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4};
const WIDTH = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16};

export function parseGlb(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b.length < 20 || v.getUint32(0, true) !== 0x46546c67) throw Error('not a GLB (magic)');
  if (v.getUint32(4, true) !== 2) throw Error('GLB version is not 2');
  if (v.getUint32(8, true) !== b.length) throw Error(`GLB length ${v.getUint32(8, true)} != file ${b.length}`);
  let at = 12, json, bin;
  while (at < b.length) {
    const len = v.getUint32(at, true), type = v.getUint32(at + 4, true);
    if (len % 4) throw Error('chunk length not 4-byte aligned');
    if (at + 8 + len > b.length) throw Error('chunk overruns file');
    const body = b.subarray(at + 8, at + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(body));
    else if (type === 0x004e4942) bin = body;
    at += 8 + len;
  }
  if (!json) throw Error('no JSON chunk');
  return {json, bin};
}

// A compressed bufferView's byteOffset refers to the fallback buffer, never the GLB's encoded BIN.
const decoded = new WeakMap();
function decompress(j, bin, decoder) {
  let total = 0;
  for (const view of j.bufferViews ?? []) {
    const x = view.extensions?.EXT_meshopt_compression;
    if (!x) continue;
    if (!decoder) throw Error('meshopt decoder required');
    const start = x.byteOffset ?? 0, end = start + x.byteLength;
    if (x.buffer !== 0 || !bin || !Number.isSafeInteger(start) || start < 0 || !Number.isSafeInteger(end) || end <= start || end > bin.length)
      throw Error('invalid meshopt source range');
    if (![x.count, x.byteStride].every(n => Number.isSafeInteger(n) && n > 0) ||
        x.count * x.byteStride !== view.byteLength || (total += view.byteLength) > 128 * 1024 * 1024)
      throw Error('invalid meshopt output length');
    const bytes = new Uint8Array(view.byteLength);
    decoder.decodeGltfBuffer(bytes, x.count, x.byteStride, bin.subarray(start, end), x.mode, x.filter ?? 'NONE');
    decoded.set(view, bytes);
  }
}

function readAccessor(j, bin, i, raw = false) {
  const a = j.accessors[i];
  const view = j.bufferViews[a.bufferView];
  const size = COMPONENTS[a.componentType], width = WIDTH[a.type];
  if (!size || !width) throw Error(`accessor ${i}: bad type`);
  const stride = view.byteStride || size * width;
  const offset = decoded.has(view) ? 0 : (view.byteOffset || 0);
  bin = decoded.get(view) ?? bin;
  const start = offset + (a.byteOffset || 0);
  const end = start + stride * (a.count - 1) + size * width;
  if (end > offset + view.byteLength) throw Error(`accessor ${i} overruns its bufferView`);
  if (!bin || end > bin.length) throw Error(`accessor ${i} overruns BIN chunk`);
  const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const get = {5120: (o) => dv.getInt8(o), 5121: (o) => dv.getUint8(o), 5122: (o) => dv.getInt16(o, true),
    5123: (o) => dv.getUint16(o, true), 5125: (o) => dv.getUint32(o, true), 5126: (o) => dv.getFloat32(o, true)}[a.componentType];
  // Normalized integers map to [-1, 1] or [0, 1] (glTF 2.0 §3.11).
  const scale = a.normalized ? {5120: 127, 5121: 255, 5122: 32767, 5123: 65535}[a.componentType] || 1 : 1;
  const out = new Float64Array(a.count * width);
  for (let k = 0; k < a.count; k++) for (let c = 0; c < width; c++) { const x = get(start + k * stride + c * size); out[k * width + c] = a.normalized && !raw ? Math.max(-1, x / scale) : x; }
  return {a, out, width};
}

/** Triangles of the first mesh grouped by material name (positions only, mesh space), for view tests. */
export function materialTriangles(bytes) {
  const {json: j, bin} = parseGlb(bytes);
  return j.meshes[0].primitives.map((p) => {
    const pos = readAccessor(j, bin, p.attributes.POSITION).out, idx = p.indices != null ? readAccessor(j, bin, p.indices).out : null;
    const n = idx ? idx.length : pos.length / 3, tris = new Float64Array(n * 3);
    for (let k = 0; k < n; k++) { const v = idx ? idx[k] : k; tris[k * 3] = pos[v * 3]; tris[k * 3 + 1] = pos[v * 3 + 1]; tris[k * 3 + 2] = pos[v * 3 + 2]; }
    return {material: j.materials[p.material]?.name ?? '', tris};
  });
}

function nodeMatrices(j) {
  // World matrices for every node reachable from the default scene (column-major, as glTF).
  const mul = (A, B) => { const C = new Array(16).fill(0); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) for (let k = 0; k < 4; k++) C[c * 4 + r] += A[k * 4 + r] * B[c * 4 + k]; return C; };
  const local = (n) => {
    if (n.matrix) return n.matrix;
    const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
    return [(1 - 2 * (y * y + z * z)) * sx, (2 * (x * y + z * w)) * sx, (2 * (x * z - y * w)) * sx, 0,
      (2 * (x * y - z * w)) * sy, (1 - 2 * (x * x + z * z)) * sy, (2 * (y * z + x * w)) * sy, 0,
      (2 * (x * z + y * w)) * sz, (2 * (y * z - x * w)) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
  };
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], out = [];
  const walk = (i, parent) => { const M = mul(parent, local(j.nodes[i])); out.push([i, M]); for (const c of j.nodes[i].children || []) walk(c, M); };
  for (const r of (j.scenes?.[j.scene ?? 0]?.nodes) || []) walk(r, I);
  return out;
}

/** Audit one GLB. budget: {triangles, drawCalls, bytes, maxExtent} (any may be omitted). */
export function auditGlb(bytes, budget = {}, decoder) {
  const errors = [], warnings = [];
  let parsed;
  try { parsed = parseGlb(bytes); decompress(parsed.json, parsed.bin, decoder); } catch (e) { return {ok: false, errors: [e.message], warnings}; }
  const {json: j, bin} = parsed;
  if (j.asset?.version !== '2.0') errors.push('asset.version is not 2.0');
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let triangles = 0, drawCalls = 0, vertices = 0, uvPrims = 0, badNormals = 0, instancedNodes = 0;
  const materialsUsed = new Set();
  for (const [ni, M] of nodeMatrices(j)) {
    const node = j.nodes[ni];
    if (node.mesh === undefined) continue;
    const inst = node.extensions?.EXT_mesh_gpu_instancing;
    if (inst) instancedNodes++;
    for (const [pi, p] of j.meshes[node.mesh].primitives.entries()) {
      const tag = `mesh ${node.mesh} prim ${pi}`;
      drawCalls++;
      if ((p.mode ?? 4) !== 4) { warnings.push(`${tag}: not TRIANGLES`); continue; }
      if (p.material !== undefined) materialsUsed.add(p.material); else warnings.push(`${tag}: no material`);
      let pos;
      try { pos = readAccessor(j, bin, p.attributes.POSITION); } catch (e) { errors.push(`${tag}: ${e.message}`); continue; }
      const count = pos.a.count; vertices += count;
      // Declared bounds must match the data (three.js uses them for culling).
      // glTF min/max are in storage units, even for KHR_mesh_quantization positions.
      const stored = pos.a.normalized ? readAccessor(j, bin, p.attributes.POSITION, true).out : pos.out;
      const dmin = [Infinity, Infinity, Infinity], dmax = [-Infinity, -Infinity, -Infinity];
      for (let k = 0; k < pos.out.length; k++) {
        const x = stored[k];
        if (!Number.isFinite(x)) { errors.push(`${tag}: non-finite position`); break; }
        dmin[k % 3] = Math.min(dmin[k % 3], x); dmax[k % 3] = Math.max(dmax[k % 3], x);
      }
      if (!pos.a.min || !pos.a.max) errors.push(`${tag}: POSITION has no min/max`);
      else for (let c = 0; c < 3; c++) if (Math.abs(pos.a.min[c] - dmin[c]) > 1e-4 || Math.abs(pos.a.max[c] - dmax[c]) > 1e-4) { errors.push(`${tag}: POSITION bounds do not match data`); break; }
      // World-space bounds through the node transform (instances counted by their translations only).
      for (let k = 0; k < count; k++) {
        const x = pos.out[k * 3], y = pos.out[k * 3 + 1], z = pos.out[k * 3 + 2];
        const w = [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]];
        for (let c = 0; c < 3; c++) { min[c] = Math.min(min[c], w[c]); max[c] = Math.max(max[c], w[c]); }
      }
      if (p.attributes.NORMAL !== undefined) {
        try {
          const n = readAccessor(j, bin, p.attributes.NORMAL);
          if (n.a.count !== count) errors.push(`${tag}: NORMAL count != POSITION count`);
          const tol = n.a.componentType === 5126 ? 0.01 : 0.03; // 8-bit normals quantize to about 1 %
          for (let k = 0; k < n.a.count; k++) { const l = Math.hypot(n.out[k * 3], n.out[k * 3 + 1], n.out[k * 3 + 2]); if (!Number.isFinite(l) || Math.abs(l - 1) > tol) badNormals++; }
        } catch (e) { errors.push(`${tag}: ${e.message}`); }
      } else warnings.push(`${tag}: no NORMAL`);
      if (p.attributes.TEXCOORD_0 !== undefined) uvPrims++;
      let tris = count / 3;
      if (p.indices !== undefined) {
        try {
          const ix = readAccessor(j, bin, p.indices);
          if (ix.a.count % 3) errors.push(`${tag}: index count not a multiple of 3`);
          for (const i of ix.out) if (i >= count) { errors.push(`${tag}: index out of range`); break; }
          tris = ix.a.count / 3;
        } catch (e) { errors.push(`${tag}: ${e.message}`); }
      } else if (count % 3) errors.push(`${tag}: vertex count not a multiple of 3`);
      const copies = inst ? (j.accessors[inst.attributes.TRANSLATION]?.count || 1) : 1;
      triangles += tris * copies;
    }
  }
  if (budget.requireGeometry && !triangles) errors.push('missing character geometry');
  if (budget.animationOnly) {
    if (drawCalls || !j.animations?.length) errors.push('expected an animation-only GLB');
    if (!drawCalls) { min.fill(0); max.fill(0); }
    for (const clip of j.animations ?? []) {
      if (!clip.channels?.length) errors.push('empty animation');
      for (const {sampler, target} of clip.channels ?? []) {
        try {
          const s = clip.samplers[sampler];
          const time = readAccessor(j, bin, s.input), values = readAccessor(j, bin, s.output);
          const kind = {rotation: 'VEC4', translation: 'VEC3', scale: 'VEC3'}[target.path];
          if (!j.nodes[target.node] || !kind || values.a.type !== kind) errors.push('invalid motion target');
          if (time.a.type !== 'SCALAR' || !time.a.count || values.a.count !== time.a.count * (s.interpolation === 'CUBICSPLINE' ? 3 : 1)) errors.push('invalid motion sample count');
          if (!values.out.every(Number.isFinite) || time.out.some((t, k) => !Number.isFinite(t) || t < 0 || (k && t <= time.out[k - 1]))) errors.push('invalid motion samples');
        } catch (e) { errors.push('motion channel: ' + e.message); }
      }
    }
  }
  if (badNormals) errors.push(`${badNormals} normals are not unit length`);
  const textures = (j.images || []).length;
  const size = max.map((x, i) => x - min[i]);
  const extent = Math.max(...size);
  const len = bytes.length ?? bytes.byteLength;
  if (budget.triangles && triangles > budget.triangles) errors.push(`triangles ${triangles} > budget ${budget.triangles}`);
  if (budget.drawCalls && drawCalls > budget.drawCalls) errors.push(`draw calls ${drawCalls} > budget ${budget.drawCalls}`);
  if (budget.bytes && len > budget.bytes) errors.push(`bytes ${len} > budget ${budget.bytes}`);
  if (budget.maxExtent && extent > budget.maxExtent) errors.push(`extent ${extent.toFixed(1)} m > ${budget.maxExtent} m (units?)`);
  let footprint = null;
  if (budget.groundOrigin) {
    // Building rule: origin at grade under the centre of the architecture. The architecture is the
    // union of the declared colliders (landscape has none), so trees do not move the centre.
    if (Math.abs(min[1]) > 0.05) errors.push(`origin not at ground: min y ${min[1].toFixed(3)}`);
    const boxes = (j.nodes || []).flatMap((n) => n.extras?.colliders || []);
    if (!boxes.length) errors.push('building has no colliders (interaction.colliders)');
    else {
      const lo = [0, 2].map((c) => Math.min(...boxes.map((b) => b.min[c]))), hi = [0, 2].map((c) => Math.max(...boxes.map((b) => b.max[c])));
      footprint = {width: +(hi[0] - lo[0]).toFixed(2), depth: +(hi[1] - lo[1]).toFixed(2), centre: [+((lo[0] + hi[0]) / 2).toFixed(2), +((lo[1] + hi[1]) / 2).toFixed(2)]};
      if (Math.hypot(...footprint.centre) > 0.35) errors.push(`origin not centred under the architecture: collider centre ${footprint.centre.join(', ')}`);
      const env = j.asset?.extras?.envelope;
      if (env && (footprint.width > env.width + 0.5 || footprint.depth > env.depth + 0.5)) errors.push(`footprint ${footprint.width} x ${footprint.depth} m exceeds envelope ${env.width} x ${env.depth} m`);
    }
    const nodes = j.nodes || [], inter = nodes.find((n) => n.extras?.markers);
    if (!inter) errors.push('building has no interaction markers (entry, exit)');
    else for (const k of ['entry', 'exit']) if (!inter.extras.markers[k]) errors.push(`missing ${k} marker`);
  }
  return {
    ok: errors.length === 0, errors, warnings,
    bytes: len, triangles, drawCalls, vertices, materials: (j.materials || []).length, materialsUsed: materialsUsed.size,
    textures, uvPrimitives: uvPrims, instancedNodes, footprint,
    bounds: {min: min.map((x) => +x.toFixed(3)), max: max.map((x) => +x.toFixed(3)), size: size.map((x) => +x.toFixed(3))},
    generator: j.asset?.generator || null, extras: j.asset?.extras || null,
  };
}
