// Doorway clearance on the rendered geometry, not the collider metadata.
//   node scripts/assets/doorway-rays.mjs     table for all residence variants, exit 1 on any blocked ray
// For every door recorded in a GLB's interaction extras, casts a 3 x 3 grid of horizontal segments
// (lateral offsets x heights above the finished floor) from 1 m outside the door to 0.8 m inside along its normal,
// and tests them against every rendered triangle of every primitive in the file.
import {parseGlb} from './glb-audit.mjs';
import {pathToFileURL} from 'node:url';

export const RAY_LATERAL = [-0.4, 0, 0.4];
export const RAY_HEIGHTS = [0.3, 1.1, 2.0];

function positions(json, bin) {
  const out = [];
  for (const prim of json.meshes.flatMap((m) => m.primitives)) {
    const a = json.accessors[prim.attributes.POSITION], v = json.bufferViews[a.bufferView];
    const f = new Float32Array(bin.buffer.slice(bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0), bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0) + a.count * 12));
    // A mesh that shares its points lists its triangles by number: write them out, or unrelated points would be read as triangles.
    let p = f;
    if (prim.indices !== undefined) { const i = json.accessors[prim.indices], iv = json.bufferViews[i.bufferView], at = bin.byteOffset + (iv.byteOffset || 0) + (i.byteOffset || 0), T = {5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array}[i.componentType], ix = new T(bin.buffer.slice(at, at + i.count * T.BYTES_PER_ELEMENT)); p = new Float32Array(ix.length * 3); ix.forEach((q, k) => p.set(f.subarray(q * 3, q * 3 + 3), k * 3)); }
    out.push({material: json.materials[prim.material]?.name, p});
  }
  return out;
}

// Moller-Trumbore, segment o -> o + d (t in [0, 1]), both faces.
function hit(o, d, p, i) {
  const ax = p[i], ay = p[i + 1], az = p[i + 2];
  const e1 = [p[i + 3] - ax, p[i + 4] - ay, p[i + 5] - az], e2 = [p[i + 6] - ax, p[i + 7] - ay, p[i + 8] - az];
  const h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]];
  const det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
  if (Math.abs(det) < 1e-12) return false;
  const s = [o[0] - ax, o[1] - ay, o[2] - az], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det;
  if (u < 0 || u > 1) return false;
  const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]];
  const w = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det;
  if (w < 0 || u + w > 1) return false;
  const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det;
  return t >= 0 && t <= 1;
}

/** Returns one record per door: rays cast and the materials that block each blocked ray. */
export function doorwayRays(bytes) {
  const {json, bin} = parseGlb(bytes);
  const extras = json.nodes.find((n) => n.extras?.doors)?.extras;
  const prims = positions(json, bin), out = [];
  for (const door of extras?.doors ?? []) {
    // Rays run along the door's outward normal (default +Z, the entry side), offset along the wall.
    const [dx, dy, dz] = door.position, [nx, nz] = door.normal ?? [0, 1], rays = [];
    for (const lat of RAY_LATERAL) for (const h of RAY_HEIGHTS) {
      const o = [dx + nx * 1.0 + nz * lat, dy + h, dz + nz * 1.0 - nx * lat], d = [-nx * 1.8, 0, -nz * 1.8], by = new Set();
      for (const {material, p} of prims) for (let i = 0; i < p.length; i += 9) if (hit(o, d, p, i)) { by.add(material); break; }
      rays.push({lateral: lat, height: h, blockedBy: [...by]});
    }
    out.push({door: door.name, rays, blocked: rays.filter((r) => r.blockedBy.length).length});
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {CONCEPTS, writeGlb} = await import('./residence-family-generator.mjs');
  const {VILLAGE} = await import('./village-family-generator.mjs'); // V34: the village buildings share the kit
  let bad = 0;
  for (const c of [...CONCEPTS, ...VILLAGE]) for (const lod of [0, 1]) for (const r of doorwayRays(writeGlb(c, lod).bytes)) {
    bad += r.blocked;
    const mats = [...new Set(r.rays.flatMap((x) => x.blockedBy))].join(',');
    console.log(`${c.id}${lod ? '-lod1' : ''} ${r.door} | ${9 - r.blocked}/9 clear${mats ? ' | blocked by ' + mats : ''}`);
  }
  console.log(bad ? `${bad} blocked rays` : 'all doorway rays clear');
  process.exit(bad ? 1 : 0);
}
