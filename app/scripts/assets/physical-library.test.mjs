import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseGlb} from './glb-audit.mjs';
import {surfaces,joinery} from './physical-library.mjs';
import {VILLAGE} from './village-family-generator.mjs';
import {writeGlb} from './residence-family-generator.mjs';

test('source finishes survive batching in the exported Signature Estate',()=>{
 const {json}=parseGlb(readFileSync(new URL('../../../assets/export/worlds/estates/estate-lemuria-signature-estate.glb',import.meta.url)));
 assert.equal(json.asset.extras.finishRevision,'L84-01');
 assert.equal(new Set(surfaces.map(s=>s.source)).size,surfaces.length);
 for(const s of surfaces){
  const m=json.materials.find(m=>m.name===s.key);
  assert.ok(m,s.key);
  assert.equal(m.pbrMetallicRoughness.roughnessFactor,s.rough);
  assert.equal(m.pbrMetallicRoughness.metallicFactor,s.metal);
  assert.ok(s.rough>0 && s.rough<=1 && s.metal>=0 && s.metal<=1);
 }
 const ix=json.nodes[0].extras;
 assert.ok(json.nodes.some(n=>n.name===ix.walk && n.mesh!==undefined));
});
test('village preserves one draw per finish, four bytes per tint, both detail levels',()=>{
 assert.ok(joinery.plate[1]<.1 && joinery.bevel<joinery.plate[1]/2);
 for(const c of VILLAGE)for(const lod of [0,1]){
  const {bytes,drawCalls}=writeGlb(c,lod);
  const {json}=parseGlb(bytes);
  assert.equal(json.materials.length,drawCalls);
  if(c===VILLAGE[0]&&!lod)assert.equal(drawCalls,9);
  for(const p of json.meshes[0].primitives){
   const a=json.accessors[p.attributes.COLOR_0];
   assert.equal(a.componentType,5121);
   assert.equal(a.normalized,true);
   assert.equal(json.bufferViews[a.bufferView].byteLength,4*a.count);
  }
 }
});
