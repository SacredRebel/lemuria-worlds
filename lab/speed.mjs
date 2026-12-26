// The same computer, one build after the other, twice.
import {spawnSync} from 'node:child_process';
for(const[l,s]of[['start','set2'],['ours','set'],['ours','set'],['start','set2']]){const r=spawnSync('node',['lab/speed-one.mjs',l],{env:{...process.env,SET:s},encoding:'utf8',timeout:600000});console.log((r.stdout??'')+(r.stderr??'').slice(0,400))}
