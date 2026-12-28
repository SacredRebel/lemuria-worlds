// Compare the exported collision data after the same JSON serialization as world.json.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {district} from './assets/temple-district.mjs';
import {parseGlb} from './assets/glb-audit.mjs';
import assert from 'node:assert/strict';

const dir='../assets/export/worlds/',world=JSON.parse(readFileSync(dir+'living-earth/world.json'));
const sites=await district('.cache/asset-sources','../assets/export',x=>x,z=>z,()=>0);
const files=[];
assert.equal(sites.length,12);
for(const site of sites){
 const prior=world.resonance.find(s=>s.id===site.id);
 assert.equal(JSON.stringify(prior.boxes),JSON.stringify(site.boxes));
 for(const suffix of ['','-lod1'])files.push('resonance/'+site.id+suffix+'.glb');
}
for(const item of JSON.parse(readFileSync(dir+'village/manifest.json')).assets)files.push('village/'+item.file);
files.push('estates/estate-lemuria-signature-estate.glb');
const results=files.map(path=>{
 const bytes=readFileSync(dir+path),{json}=parseGlb(bytes);
 return {path,sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,meshes:json.meshes.length};
});
mkdirSync('../docs/qa/l84',{recursive:true});
writeFileSync('../docs/qa/l84/exports.json',JSON.stringify(results,null,2)+'\n');
console.log(results.length,'digests');
