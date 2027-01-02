import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {MeshoptDecoder} from 'meshoptimizer';
import {auditGlb, parseGlb} from './glb-audit.mjs';
import {unitCampusNormals} from './import-resonance-campus.mjs';

const model = name => readFileSync(new URL('../../../assets/export/' + name + '.glb', import.meta.url));

test('compressed Lyra positions retain integer bounds and enforce the original byte budget', async () => {
  await MeshoptDecoder.ready;
  const glb = model('worlds/lyra/being-lyran-lite');
  assert.match(auditGlb(glb).errors.join(), /decoder required/);
  const good = auditGlb(glb, {requireGeometry: true}, MeshoptDecoder);
  assert.deepEqual(good.errors, []);
  assert.ok(good.triangles > 0 && good.bounds.size[1] > 0);
  assert.match(auditGlb(glb, {bytes: glb.length-1}, MeshoptDecoder).errors.join(), /bytes .*budget/);
});

test('animation clips reject invalid time and cannot stand in for geometry', () => {
  const glb = model('assets/motion/feminine-block');
  assert.deepEqual(auditGlb(glb, {animationOnly:true}).errors, []);
  assert.equal(auditGlb(glb, {requireGeometry:true}).ok, false);
  const {json, bin} = parseGlb(glb);
  const time = json.accessors[json.animations[0].samplers[0].input];
  bin.writeFloatLE(NaN, (json.bufferViews[time.bufferView].byteOffset ?? 0) + (time.byteOffset ?? 0));
  assert.match(auditGlb(glb, {animationOnly:true}).errors.join(), /invalid motion samples/);
});

test('campus normal repair leaves geometry, textures and interaction data intact', () => {
  const glb = model('worlds/resonance/l72-06-secluded-pavilions');
  const damaged = Buffer.from(glb);
  const {json, bin} = parseGlb(damaged);
  const a = json.accessors[json.meshes[0].primitives[0].attributes.NORMAL];
  const off = (json.bufferViews[a.bufferView].byteOffset ?? 0) + (a.byteOffset ?? 0);
  bin.set([0, 90, 0], off);
  assert.match(auditGlb(damaged).errors.join(), /normals/);
  const fixed = unitCampusNormals(damaged);
  assert.deepEqual(auditGlb(fixed).errors, []);
  assert.equal(bin[off+1], 90);
  parseGlb(fixed).bin.set(parseGlb(glb).bin.subarray(off, off+3), off);
  assert.deepEqual(fixed, glb);
});
