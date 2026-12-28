// Compare the original in-game frames without resampling or re-encoding them.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,copyFileSync,mkdirSync} from 'node:fs';

const root='test-results/l84', dest='../docs/qa/l84';
mkdirSync(dest,{recursive:true});
const rows=[];
for(const profile of ['light','rich']) for(const view of ['temple','estate','village']){
 const name=profile+'-'+view;
 const frames=['baseline','after'].map(label=>root+'/'+label+'/'+name);
 assert(frames.every(f=>existsSync(f+'.json')),name+' missing');
 const [a,b]=frames.map(f=>JSON.parse(readFileSync(f+'.json')));
 assert.deepEqual(a.shot,b.shot);
 const sizes=[];
 for(const [i,f] of frames.entries()){
  const png=readFileSync(f+'.png');
  sizes.push([png.readUInt32BE(16),png.readUInt32BE(20)]);
  assert(png.length>10000);
  copyFileSync(f+'.png',dest+'/'+name+(i?'-after':'-before')+'.png');
 }
 assert.deepEqual(...sizes);
 for(const r of [a,b]){
  assert.deepEqual(r.errors,[]);
  assert(r.info.draws>0 && r.info.triangles>0 && r.tickSubmitMs.every(Number.isFinite));
 }
 rows.push({name,size:sizes[0],before:a,after:b});
}
writeFileSync(dest+'/frames.json',JSON.stringify(rows,null,2)+'\n');
for(const r of rows)console.log(r.name,r.before.info.draws,r.after.info.draws,r.before.info.triangles,r.after.info.triangles);
