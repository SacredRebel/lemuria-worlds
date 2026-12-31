// every straight walking or running cycle of a CMU recording → .move files and their numbers
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';import * as T from 'three';
import {bvh,base} from '../../../scripts/movement/bvh.mjs';import {toMove} from '../../../scripts/movement/convert.mjs';
export const DIR=process.env.LAB+'/cmu/',UP=new T.Vector3(0,1,0),NAME={LowerBack:'Spine',Spine:'Spine1',Spine1:'Spine2'};
const open={};export const read=f=>open[f]??=(t=>{const g=bvh(t),n=+/Frames:\s*(\d+)/.exec(t)[1],F=i=>Object.fromEntries(Object.entries(g(i)).filter(([k])=>!/Thumb|Finger|Index|Joint|Neck1/.test(k)).map(([k,v])=>[NAME[k]??k,{p:v.p.multiplyScalar(5.644),r:v.r}]));F.n=n;return F})(readFileSync(DIR+f+'.bvh','utf8'));
/** the T pose of the first frame, on the ground the recording stands on */
export function rested(F,P){const rest=F(0),low=l=>Math.min(...l.flatMap(o=>[o.LeftToeBase.p.y,o.RightToeBase.p.y])),up=low(P)-low([rest]),mid=rest.Hips.p.clone();for(const o of new Set(Object.values(rest))){o.p.y+=up;o.p.x-=mid.x;o.p.z-=mid.z}return rest}
export const yawOf=o=>Math.atan2(-(o.LeftUpLeg.p.z-o.RightUpLeg.p.z),o.LeftUpLeg.p.x-o.RightUpLeg.p.x),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/** a source for convert.mjs out of poses at 30 a second, turned to go along +z */
export function clip(P,i,j,rest,turn=yawOf(P[i])){const q=new T.Quaternion().setFromAxisAngle(UP,-turn),at=P[i].Hips.p.clone().setY(0),R=P.slice(i,j+1).map(o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{p:v.p.clone().sub(at).applyQuaternion(q),r:q.clone().multiply(v.r)}]))),N=R.length-1;return{rest,seconds:N/30,at:t=>{const g=Math.min(N,t*30),k=Math.min(N-1,Math.floor(g)),u=g-k;return Object.fromEntries(Object.keys(R[k]).map(b=>[b,{p:R[k][b].p.clone().lerp(R[k+1][b].p,u),r:R[k][b].r.clone().slerp(R[k+1][b].r,u)}]))}}}
const CHECK=['LeftFoot','RightFoot','LeftLeg','RightLeg','LeftHand','RightHand','LeftForeArm','RightForeArm','Head'];
if(process.argv[1].endsWith('cmu.mjs')){
 const {feat,load}=await import('./feat.mjs');const[,,list,part,parts]=process.argv,files=readFileSync(list,'utf8').trim().split('\n').filter((_,i)=>i%parts==part),rows=[];mkdirSync('gait',{recursive:true});
 for(const f of files){try{const F=read(f),P=[];for(let i=1;i<F.n;i+=4)P.push(F(i));delete open[f];if(P.length<20)continue;const rest=rested(F,P),yaw=P.map(yawOf),size=rest.Hips.p.y-Math.min(rest.LeftToeBase.p.y,rest.RightToeBase.p.y);
  const L=P.map((o,i)=>CHECK.flatMap(b=>{const v=o[b].p.clone().sub(o.Hips.p).applyAxisAngle(UP,-yaw[i]);return[v.x,v.y,v.z]}).concat(o.Hips.p.y*2)),all=[];
  for(let a=3;a<P.length-14;a++){let best=[1e9];for(let n=14;n<=42&&a+n+3<P.length;n++){const b=a+n,w=P[a].Hips.p,v=P[b].Hips.p,way=Math.hypot(v.x-w.x,v.z-w.z),sp=way/n*30/size;if(sp<.9)continue;const d=wrap(yaw[a]-yaw[b]);if(Math.abs(d)>.12)continue;const dir=Math.atan2(v.x-w.x,v.z-w.z);if(Math.abs(wrap(dir-yaw[a]))>.35)continue;let s=2*d*d;for(const k of[0,-2,2]){for(let q=0;q<L[a].length;q++)s+=(L[a+k][q]-L[b+k][q])**2;if(s>=best[0])break}if(s<best[0])best=[s,a,b,dir,sp]}if(best[0]<.5)all.push(best)}
  all.sort((x,y)=>x[0]-y[0]);const got=[];for(const c of all){if(got.length>=4)break;if(got.some(g=>Math.abs(g[1]-c[1])<10))continue;got.push(c)}
  got.forEach((c,k)=>{const id=f+'-'+c[1],m=toMove(clip(P,c[1],c[2],rest,c[3]),base,{name:id,kind:'travel',loop:true});writeFileSync('gait/'+id+'.move',m.bytes);const x=feat(load('gait/'+id+'.move'));rows.push({id,fit:+c[0].toFixed(3),...x})})}catch(e){console.log(f,e.message.slice(0,90))}}
 writeFileSync(`gait-${part}.json`,JSON.stringify(rows));console.log(part,rows.length)}
