// node smooth.mjs file.move from to [times] : evens out the pictures from..to, with soft ends
import {writeFileSync} from 'node:fs';import * as T from 'three';import {load} from './feat.mjs';import {pack} from '../../../src/movement/move-file.mjs';import {COUNT} from '../../../src/movement/bones.mjs';
const[,,f,a,b,times=2]=process.argv,t=load(f),m=t.move,n=m.n,W=[1,2,3,2,1];for(let z=0;z<+times;z++){const Q=m.turns.slice(),H=m.hips.slice();for(let i=Math.max(0,+a);i<=Math.min(n-1,+b);i++){const w=Math.min(1,(i-a+(+a<=0?9:1))/3,(b-i+1)/3),J=W.map((v,j)=>[i+j-2,v]).filter(([j])=>j>=0&&j<n),far=Math.min(i,n-1-i,2),K=J.filter(([j])=>Math.abs(j-i)<=far);
 for(let k=0;k<COUNT;k++){const o=(i*COUNT+k)*4,s=[0,0,0,0];for(const[j,v]of K){const p=(j*COUNT+k)*4,d=Q[p]*Q[o]+Q[p+1]*Q[o+1]+Q[p+2]*Q[o+2]+Q[p+3]*Q[o+3]<0?-v:v;for(let c=0;c<4;c++)s[c]+=Q[p+c]*d}new T.Quaternion().fromArray(Q,o).slerp(new T.Quaternion(...s).normalize(),w).toArray(m.turns,o)}
 const g=K.reduce((s,[,v])=>s+v,0);for(let c=0;c<3;c++){const v=K.reduce((s,[j,v])=>s+H[j*3+c]*v,0)/g;m.hips[i*3+c]=H[i*3+c]+(v-H[i*3+c])*w}}}
writeFileSync(f,pack({...m}));
