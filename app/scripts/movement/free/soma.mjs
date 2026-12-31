// our moves ↔ the skeleton of NVIDIA's motion model
import {readFileSync,writeFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';import * as T from 'three';
import {BONES,AT,PARENT,TOWARDS,AS_IS,COUNT} from '../../../src/movement/bones.mjs';import {base} from '../../../scripts/movement/bvh.mjs';import {toMove} from '../../../scripts/movement/convert.mjs';
const S=JSON.parse(readFileSync(process.env.LAB+'/somarest.json')),MAP={Hips:'Hips',Spine1:'Spine',Spine2:'Spine1',Chest:'Spine2',Neck1:'Neck',Head:'Head'};for(const s of['Left','Right'])Object.assign(MAP,{[s+'Shoulder']:s+'Shoulder',[s+'Arm']:s+'Arm',[s+'ForeArm']:s+'ForeArm',[s+'Hand']:s+'Hand',[s+'Leg']:s+'UpLeg',[s+'Shin']:s+'Leg',[s+'Foot']:s+'Foot',[s+'ToeBase']:s+'ToeBase'});
const m9=a=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().set(a[0],a[1],a[2],0,a[3],a[4],a[5],0,a[6],a[7],a[8],0,0,0,0,1)),r9=q=>{const e=new T.Matrix4().makeRotationFromQuaternion(q).elements;return[e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]]};
export const restQ=S.R.map(m9),OFF=S.OFF.map(o=>new T.Vector3(...o)),names=S.names,up=S.up;
export const fk=(p,Q)=>{const o=[p.clone()];for(let j=1;j<30;j++)o[j]=OFF[j].clone().applyQuaternion(Q[up[j]]).add(o[up[j]]);return o};
export const byName=(p,Q)=>{const o=fk(p,Q),out={};names.forEach((n,j)=>{if(MAP[n])out[MAP[n]]={p:o[j],r:Q[j].clone()}});return out};
export const REST=byName(new T.Vector3(...S.P[0]),restQ),SIZE=REST.Hips.p.y-Math.min(REST.LeftToeBase.p.y,REST.RightToeBase.p.y),SOLE=Math.min(REST.LeftToeBase.p.y,REST.RightToeBase.p.y);
const fit=(()=>{const out=BONES.map(()=>new T.Quaternion());BONES.forEach((n,i)=>{const c=TOWARDS[i]<0?null:BONES[TOWARDS[i]],a=REST[n],b=base[n];if(AS_IS[i])return;if(c&&a&&b&&REST[c]&&base[c])out[i].setFromUnitVectors(base[c].p.clone().sub(b.p).normalize(),REST[c].p.clone().sub(a.p).normalize());else if(PARENT[i]>=0)out[i].copy(out[PARENT[i]])});return out})();
/** D: our 52 turns, hips: in metres over the ground at SOMA's size, already in the world */
export function toSoma(D,hips){const q=b=>new T.Quaternion(...D.slice(AT[b]*4,AT[b]*4+4)),W={};for(const n in MAP){const b=MAP[n];W[n]=q(b).multiply(fit[AT[b]].clone().invert())}
 W.Neck2=W.Neck1.clone().slerp(W.Head,.5);for(const n of['Jaw','LeftEye','RightEye'])W[n]=W.Head;for(const s of['Left','Right']){W[s+'HandThumbEnd']=W[s+'Hand'];W[s+'HandMiddleEnd']=W[s+'Hand']}
 return{p:hips,Q:names.map((n,j)=>W[n].clone().multiply(restQ[j]))}}
/** a track of ours at t, moved on by its own way (metres at SOMA's size); turn: yaw, at: where it starts */
export function pose(tr,t,{mirror=false,z=0,x=0,yaw=0,pace}={}){const D=new Float32Array(COUNT*4),H=new Float32Array(3);tr.sample(t,D,H,mirror);const h=new T.Vector3(H[0]*SIZE,(H[1]+1)*SIZE+SOLE,H[2]*SIZE);const Y=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw);if(yaw){h.applyQuaternion(Y)}h.x+=x;h.z+=z;const o=toSoma(D,h);if(yaw)o.Q=o.Q.map(q=>Y.clone().multiply(q));return o}
export const J=o=>({p:o.p.toArray(),R:o.Q.flatMap(r9)});
export const back=f=>({p:new T.Vector3(...f.p),Q:names.map((_,j)=>m9(f.R.slice(j*9,j*9+9))),c:f.c});
/** jobs → frames */
export function ask(jobs){const o=JSON.parse(execFileSync('curl',['-s','--noproxy','127.0.0.1','-X','POST','--data-binary','@-','http://127.0.0.1:8931/'],{input:JSON.stringify({jobs}),maxBuffer:1e9}));return Object.fromEntries(Object.entries(o).map(([k,l])=>[k,l.map(back)]))}
/** frames (30 a second) → a source for convert.mjs */
export const source=F=>{const N=F.length-1,L=F.map(f=>byName(f.p,f.Q));return{rest:REST,seconds:N/30,L,at:t=>{const g=Math.min(N,t*30),k=Math.min(N-1,Math.floor(g)),u=g-k;return Object.fromEntries(Object.keys(L[k]).map(b=>[b,{p:L[k][b].p.clone().lerp(L[k+1][b].p,u),r:L[k][b].r.clone().slerp(L[k+1][b].r,u)}]))}}};
export {toMove,base};
