import {readFileSync} from 'node:fs';import {feat,load} from './feat.mjs';
const R=new URL('../../../../assets/source/',import.meta.url).pathname+'moves-2026-12-28/real/',W={T:.08,step:.14,duty:.08,bob:2.5,lean:6,head:12,thF:9,thB:7,kneeMax:14,armF:14,armB:18,elbow:18,armOut:.14,width:7,uneven:10};
const [,,to,n,...tags]=process.argv,t=feat(load(R+to+'.move')),rows=tags.flatMap(p=>JSON.parse(readFileSync(`run-${p}.json`)));
const L=rows.map(r=>[Object.entries(W).reduce((s,[k,w])=>s+Math.min(9,((r[k]-t[k])/w)**2),0)+Math.min(20,r.fit*30)+Math.max(0,r.uneven-15),r]).sort((a,b)=>a[0]-b[0]),K=['fit','T','pace','step','duty','bob','lean','head','thF','thB','kneeMax','armF','armB','elbow','armOut','width','uneven'];
console.log(to.padEnd(34)+'score'+K.map(k=>k.padStart(8)).join(''));console.log('target'.padEnd(39)+K.map(k=>String(t[k]??'').padStart(8)).join(''));for(const[s,r]of L.slice(0,+n))console.log(r.id.padEnd(34)+s.toFixed(1).padStart(5)+K.map(k=>String(r[k]).padStart(8)).join(''));
