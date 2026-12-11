import {describe, it, expect} from 'vitest';
import * as THREE from 'three';
// @ts-expect-error plain ES module build script
import {buildWorld, loadModules, WORLD_IDS} from '../scripts/assets/build-seven-worlds.mjs';
// @ts-expect-error plain ES module build script
import {batchByMaterial, parseGlbBytes} from '../scripts/assets/batch-glb.mjs';
// @ts-expect-error plain ES module build script
import {auditGlb} from '../scripts/assets/glb-audit.mjs';
import {readFileSync} from 'node:fs';
import {buildWorldCraftParts} from '../src/worlds/seven-worlds/WorldCraft';

type Json = {
  scenes: {nodes: number[]}[]; nodes: {name?: string; mesh?: number; translation?: number[]; rotation?: number[]; scale?: number[]; extras?: Record<string, unknown>}[];
  meshes: {primitives: {attributes: Record<string, number>; material: number}[]}[]; accessors: {bufferView: number; count: number}[];
  bufferViews: {byteOffset?: number; byteLength: number}[]; materials: {name: string}[];
};
const canon = JSON.parse(readFileSync(new URL('../../assets/canon.v1.json', import.meta.url), 'utf8'));
const modules = loadModules();
const read = (json: Json, bin: Uint8Array, i: number) => { const a = json.accessors[i], v = json.bufferViews[a.bufferView], s = bin.byteOffset + (v.byteOffset ?? 0); return new Float32Array(bin.buffer.slice(s, s + v.byteLength)); };
type Tri = number[][]; // three corners: x, y, z, nx, ny, nz[, u, v]

/** Every world-space triangle (position, normal, uv per corner) by material name, via three.js matrices. */
function triangles(bytes: Uint8Array) {
  const {json, bin} = parseGlbBytes(bytes) as {json: Json; bin: Uint8Array}, out = new Map<string, Tri[]>();
  for (const ni of json.scenes[0].nodes) {
    const node = json.nodes[ni];
    if (node.mesh === undefined) continue;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...(node.translation ?? [0, 0, 0])), new THREE.Quaternion(...(node.rotation ?? [0, 0, 0, 1])), new THREE.Vector3(...(node.scale ?? [1, 1, 1])));
    const nm = new THREE.Matrix3().getNormalMatrix(m);
    for (const p of json.meshes[node.mesh].primitives) {
      const pos = read(json, bin, p.attributes.POSITION), nor = read(json, bin, p.attributes.NORMAL), uv = p.attributes.TEXCOORD_0 === undefined ? null : read(json, bin, p.attributes.TEXCOORD_0);
      const name = json.materials[p.material].name, list = out.get(name) ?? (out.set(name, []), out.get(name)!);
      for (let t = 0; t < pos.length / 9; t++) list.push([0, 1, 2].map((c) => {
        const i = t * 3 + c, v = new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(m), n = new THREE.Vector3(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]).applyMatrix3(nm).normalize();
        return [v.x, v.y, v.z, n.x, n.y, n.z, ...(uv ? [uv[i * 2], uv[i * 2 + 1]] : [])];
      }));
    }
  }
  return out;
}
/** Triangles of a with no counterpart in b: same corners in the same winding (any start), every value within tol. */
function unmatched(a: Tri[], b: Tri[], tol = 2e-3) {
  const cell = (t: Tri) => [0, 1, 2].map((d) => Math.floor((t[0][d] + t[1][d] + t[2][d]) / 3 / 0.25)), grid = new Map<string, Tri[]>();
  for (const t of b) { const key = cell(t).join(); (grid.get(key) ?? (grid.set(key, []), grid.get(key)!)).push(t); }
  const same = (x: Tri, y: Tri) => [0, 1, 2].some((r) => [0, 1, 2].every((c) => x[c].length === y[(c + r) % 3].length && x[c].every((v, i) => Math.abs(v - y[(c + r) % 3][i]) <= tol)));
  let missing = 0;
  for (const t of a) {
    const [cx, cy, cz] = cell(t); let found = false;
    for (let dx = -1; dx <= 1 && !found; dx++) for (let dy = -1; dy <= 1 && !found; dy++) for (let dz = -1; dz <= 1 && !found; dz++) {
      const list = grid.get([cx + dx, cy + dy, cz + dz].join()), i = list?.findIndex((u) => same(t, u)) ?? -1;
      if (i >= 0) { list!.splice(i, 1); found = true; }
    }
    if (!found) missing++;
  }
  return missing;
}
/** Craft pieces equal within tol (numbers) and exactly (colours), in the same order. */
const sameParts = (a: Record<string, object[]>, b: Record<string, object[]>, tol = 1e-4) => Object.keys(a).every((k) => a[k].length === b[k].length &&
  a[k].every((p, i) => Object.entries(p).every(([q, v]) => (typeof v === 'number' ? Math.abs(v - (b[k][i] as Record<string, number>)[q]) <= tol : v === (b[k][i] as Record<string, unknown>)[q]))));

/** A three.js scene shaped like GLTFLoader's output (names sanitised, extras in userData). */
function scene(bytes: Uint8Array) {
  const {json, bin} = parseGlbBytes(bytes) as {json: Json; bin: Uint8Array}, root = new THREE.Group();
  for (const ni of json.scenes[0].nodes) {
    const node = json.nodes[ni], name = THREE.PropertyBinding.sanitizeNodeName(node.name ?? '');
    let o: THREE.Object3D;
    if (node.mesh === undefined) o = new THREE.Object3D();
    else { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(read(json, bin, json.meshes[node.mesh].primitives[0].attributes.POSITION), 3)); o = new THREE.Mesh(g); }
    o.name = name; Object.assign(o.userData, node.extras ?? {});
    if (node.translation) o.position.fromArray(node.translation);
    if (node.rotation) o.quaternion.fromArray(node.rotation);
    if (node.scale) o.scale.fromArray(node.scale);
    root.add(o);
  }
  return root;
}

describe('seven-worlds material batching', () => {
  for (const id of WORLD_IDS as string[]) {
    const original = buildWorld(id, modules).glb as Uint8Array, batched = batchByMaterial(original);
    it(`${id}: same triangles, normals, UVs and materials, now within the phone draw-call target`, () => {
      const a = triangles(original), b = triangles(batched.bytes);
      expect([...b.keys()].sort()).toEqual([...a.keys()].sort());
      for (const [name, list] of a) {
        expect(b.get(name)!.length, `${id} ${name}`).toBe(list.length);
        expect(unmatched(list, b.get(name)!), `${id} ${name} triangles without a match`).toBe(0);
      }
      expect(batched.drawCalls).toBeLessThanOrEqual(canon.budgets.world.phoneTarget.drawCalls);
      expect(batched.drawCalls).toBeLessThan(batched.before.drawCalls);
      const r = auditGlb(batched.bytes, canon.budgets.world);
      expect(r.errors).toEqual([]);
      expect(r.drawCalls).toBe(batched.drawCalls);
    });
    it(`${id}: WorldCraft decorates the batched world exactly as before (crowns and roof trim)`, () => {
      for (const battery of [false, true]) {
        const before = buildWorldCraftParts(id, scene(original), battery), after = buildWorldCraftParts(id, scene(batched.bytes), battery);
        expect(after.leaves.length).toBeGreaterThan(0);
        expect(sameParts(before, after), `${id} battery=${battery}`).toBe(true);
      }
    });
  }
  it('is deterministic and matches the shipped files', () => {
    for (const id of WORLD_IDS as string[]) {
      const bytes = batchByMaterial(buildWorld(id, modules).glb).bytes;
      expect(Buffer.from(bytes).equals(Buffer.from(batchByMaterial(buildWorld(id, modules).glb).bytes))).toBe(true);
      expect(Buffer.from(bytes).equals(readFileSync(new URL(`../../assets/export/worlds/seven-worlds/${id}.glb`, import.meta.url)))).toBe(true);
    }
  });
});
