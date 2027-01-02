import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {groveOf} from './living-earth-masterplan.mjs';

test('Signature paths avoid the original trees after rotation and translation',()=>{
 const file=readFileSync(new URL('../../../assets/export/worlds/estates/estate-lemuria-signature-estate.glb',import.meta.url));
 const json=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
 const trees=json.nodes.find(n=>n.name==='trees').extras.trees;
 assert.equal(trees.length,122);
 const grove=groveOf(file,{yaw:Math.PI/2,x:12,z:16});
 assert.equal(grove.length,trees.length);
 for(const [i,[,x,,z]] of trees.entries()){
  assert.ok(Math.abs(grove[i].x-(12+z))<1e-6);
  assert.ok(Math.abs(grove[i].z-(16-x))<1e-6);
  assert.equal(grove[i].r,2.3);
 }
});
