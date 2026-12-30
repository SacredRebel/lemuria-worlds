// Run in app/ after npm ci. Compare against the consolidated pre-change generator.
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {deepStrictEqual} from 'node:assert';
import {readFileSync} from 'node:fs';
const file='src/worlds/skysea/plan.ts';
async function load(contents){
 const r=await build({bundle:true,write:false,platform:'node',format:'esm',stdin:{contents,loader:'ts',resolveDir:'src/worlds/skysea'}});
 return (await import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].contents).toString('base64'))).plantTrees;
}
const baseline=await load(execFileSync('git',['show','d0dc54f:app/'+file],{encoding:'utf8'}));
const current=await load(readFileSync(file,'utf8'));
for(const seed of [11,23,37])deepStrictEqual(current(640,seed),baseline(640,seed));
const samples=[[],[]];
for(let i=0;i<24;i++)for(const j of [i%2,1-i%2]){
 const start=performance.now();
 [baseline,current][j](640,11);
 if(i>=4)samples[j].push(performance.now()-start);
}
console.log({node:process.version,trees:640,seed:11,samples:20,medianMs:samples.map(row=>{
 row.sort((a,b)=>a-b);
 return (row[9]+row[10])/2;
})});
