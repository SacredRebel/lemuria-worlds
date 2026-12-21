// Run with Node 22+ from app/. Load the actual controller without a second simulation.
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
const compiled=await build({entryPoints:['src/worlds/sanctuary/sanctuary-locomotion.ts'],bundle:true,write:false,format:'esm'});
const {restingLocomotion,stepLocomotion}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].contents).toString('base64'));
const m=JSON.parse(readFileSync('../assets/export/worlds/lemurian-sanctuary/manifest.json','utf8'));
for(const hz of [30,60,120]){
 for(const run of [false,true]){
  let s=restingLocomotion(m.spawn);
  for(let i=0;i<hz;i++)s=stepLocomotion(m,s,{x:0,z:-1,run},1/hz);
  const speed=-s.velocity.z,travel=m.spawn.z-s.position.z,z=s.position.z;
  let frames=0;
  while(s.velocity.z&&frames<hz){
   s=stepLocomotion(m,s,{x:0,z:0,run:false},1/hz);
   frames++;
  }
  console.log({hz,run,speed,metresAtOneSecond:+travel.toFixed(3),stopMs:Math.round(1000*frames/hz),brakingMetres:+(z-s.position.z).toFixed(3)});
 }
}
