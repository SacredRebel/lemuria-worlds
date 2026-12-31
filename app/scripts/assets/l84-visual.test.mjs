import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateDictionary,validateAsset} from './l84-validate.mjs';
import {surface} from './surface-maps.mjs';
const dictionary=JSON.parse(readFileSync(new URL('./l84-visual-dictionary.json',import.meta.url),'utf8'));
test('dictionary rejects omissions, duplicate keywords and nonphysical values',()=>{
 assert.deepEqual(validateDictionary(dictionary),[]);
 for(const mutate of [d=>d.entries.push(d.entries[0]),d=>d.materials.linen.roughness=1.1,d=>delete d.entries[0].mobile,d=>d.requiredAssetFields.pop(),d=>d.schema='wrong']){
  const d=JSON.parse(JSON.stringify(dictionary));mutate(d);assert.ok(validateDictionary(d).length);
 }
});
test('asset structural contract retains physical dimensions and known material',()=>{
 const a=Object.fromEntries(dictionary.requiredAssetFields.map(k=>[k,'fixture']));
 Object.assign(a,{dimensionsM:[1,2,3],material:'linen',runtimeExport:'fixture.glb'});
 assert.deepEqual(validateAsset(a,dictionary),[]);
 for(const bad of [{...a,dimensionsM:[0,1,2]},{...a,material:'toString'},{...a,runtimeExport:'fixture.png'},{...a,source:null}])assert.ok(validateAsset(bad,dictionary).length);
});
test('procedural cloth retains deterministic texel dimensions and nonuniform roughness',()=>{
 for(const n of [128,256,512]){
  const a=surface('cloth',n),b=surface('cloth',n);
  assert.deepEqual(a,b);assert.equal(a.relief.length,n*n*4);assert.equal(a.colour.length,n*n*4);
  assert.ok(a.roughness>.84&&a.roughness<.90);
  let lo=255,hi=0;for(let i=2;i<a.relief.length;i+=4){lo=Math.min(lo,a.relief[i]);hi=Math.max(hi,a.relief[i]);}
  assert.ok(hi-lo>=20);
 }
});
