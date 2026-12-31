// numbers of a travel loop (or any clip), from joints of our own body
import {readFileSync,existsSync} from 'node:fs';import * as T from 'three';
import {unpack} from '../../../src/movement/move-file.mjs';
import {Track} from '../../../src/movement/track.mjs';
import {AT,COUNT} from '../../../src/movement/bones.mjs';
import {person} from './stage.mjs';
export const P=await person('m'),rig=P.rig;
export const load=f=>{const b=readFileSync(f);return new Track(unpack(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),rig)};
/** joints of frame t, in metres, body at the origin */
export function joints(tr,t,mirror){const D=new Float32Array(COUNT*4),H=new Float32Array(3),s=rig.size;tr.sample(t,D,H,mirror);rig.solve(D,H[0]*s,(H[1]+1)*s+rig.ball,H[2]*s);const J={};for(const k of['Hips','Spine2','Neck','Head','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot','LeftToeBase','RightToeBase','LeftArm','RightArm','LeftForeArm','RightForeArm','LeftHand','RightHand'])J[k]=[rig.P[AT[k]*3],rig.P[AT[k]*3+1],rig.P[AT[k]*3+2]];return J}
const D2=180/Math.PI;
export function feat(tr){const N=60,S=tr.seconds,L=[];for(let i=0;i<N;i++)L.push(joints(tr,i/N*S*(tr.loop?1:.999)));
 const col=f=>L.map(f),mm=a=>[Math.min(...a),Math.max(...a)],mean=a=>a.reduce((s,v)=>s+v)/a.length,ang=(a,b)=>Math.atan2(b[2]-a[2],b[1]-a[1])*D2;
 const knee=(o,s)=>{const h=new T.Vector3(...o[s+'UpLeg']),k=new T.Vector3(...o[s+'Leg']),f=new T.Vector3(...o[s+'Foot']);return 180-h.sub(k).angleTo(f.sub(k))*D2},elb=(o,s)=>{const h=new T.Vector3(...o[s+'Arm']),k=new T.Vector3(...o[s+'ForeArm']),f=new T.Vector3(...o[s+'Hand']);return 180-h.sub(k).angleTo(f.sub(k))*D2};
 const thigh=(o,s)=>Math.atan2(o[s+'Leg'][2]-o[s+'UpLeg'][2],o[s+'UpLeg'][1]-o[s+'Leg'][1])*D2,arm=(o,s)=>Math.atan2(o[s+'ForeArm'][2]-o[s+'Arm'][2],o[s+'Arm'][1]-o[s+'ForeArm'][1])*D2,out=(o,s)=>Math.abs(o[s+'ForeArm'][0]-o[s+'Arm'][0])/Math.hypot(...o[s+'ForeArm'].map((v,i)=>v-o[s+'Arm'][i]));
 const r=v=>Math.round(v*100)/100,duty=[0,1].map(k=>{let c=0;for(let i=0;i<100;i++)c+=tr.down(i/100*S,k)?1:0;return c/100});
 const f={T:r(S),pace:r((tr.pace||0)*rig.size),step:r((tr.pace||0)*rig.size*S/2),duty:r((duty[0]+duty[1])/2),bob:r((mm(col(o=>o.Hips[1])).reduce((a,b)=>b-a))*100),hip:r(mean(col(o=>o.Hips[1]))/ .945),lean:r(mean(col(o=>ang(o.Hips,o.Neck)))),head:r(mean(col(o=>ang(o.Neck,o.Head)))),
 thF:r(mean(['Left','Right'].map(s=>mm(col(o=>thigh(o,s)))[1]))),thB:r(mean(['Left','Right'].map(s=>mm(col(o=>thigh(o,s)))[0]))),kneeMax:r(mean(['Left','Right'].map(s=>mm(col(o=>knee(o,s)))[1]))),armF:r(mean(['Left','Right'].map(s=>mm(col(o=>arm(o,s)))[1]))),armB:r(mean(['Left','Right'].map(s=>mm(col(o=>arm(o,s)))[0]))),elbow:r(mean(['Left','Right'].map(s=>mean(col(o=>elb(o,s)))))),armOut:r(mean(['Left','Right'].map(s=>mean(col(o=>out(o,s)))))),width:r(mean(col(o=>Math.abs(o.LeftToeBase[0]-o.RightToeBase[0])))*100)};
 const sm=k=>{let m=0;for(const a of['Foot','Hand'])for(let i=0;i<N;i++){const p=['Left','Right'].map(s=>L[i][s+a]),q=['Left','Right'].map(s=>L[(i+N/2)%N][s+a]);m+=Math.hypot(p[0][0]+q[1][0],p[0][1]-q[1][1],p[0][2]-q[1][2])}return m/2/N};f.uneven=r(sm()*100);return f}
if(process.argv[1].endsWith('feat.mjs')){const rows=process.argv.slice(2).filter(f=>existsSync(f)).map(f=>[f.split('/').pop().replace('.move',''),feat(load(f))]);const K=Object.keys(rows[0][1]);console.log('name'.padEnd(22)+K.map(k=>k.padStart(8)).join(''));for(const[n,f]of rows)console.log(n.slice(0,21).padEnd(22)+K.map(k=>String(f[k]).padStart(8)).join(''))}
