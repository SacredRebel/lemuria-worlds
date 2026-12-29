// Poses set by hand: where the hips, the feet and the hands are and which way they look. All in metres on the model's own skeleton
// (hips 1.01 high when standing). The arms and legs are worked out from that.
import * as T from 'three';import * as S from './soma.mjs';
const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion(),D=Math.PI/180,ix=Object.fromEntries(S.names.map((n,i)=>[n,i])),RP=S.fk(V(0,1.01205,0),S.restQ),at=n=>RP[ix[n]];
export const eul=([p=0,y=0,r=0]=[])=>new T.Quaternion().setFromEuler(new T.Euler(p*D,y*D,r*D,'YXZ')); // pitch forward, yaw to the left, roll
const frame=(d,f)=>{const a=d.clone().normalize(),b=f.clone().addScaledVector(a,-f.dot(a)).normalize(),c=V().crossVectors(a,b);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(a,b,c))};
const between=(d0,f0,d1,f1)=>frame(d1,f1).multiply(frame(d0,f0).invert());
const L=(a,b)=>at(a).distanceTo(at(b));
function limb(root,goal,l1,l2,hint){const d=goal.clone().sub(root);let n=d.length();const m=(l1+l2)*.998;if(n>m){d.multiplyScalar(m/n);n=m}const a=Math.acos(Math.min(1,Math.max(-1,(l1*l1+n*n-l2*l2)/(2*l1*n)))),u=d.clone().normalize(),h=hint.clone().addScaledVector(u,-hint.dot(u)).normalize();const mid=root.clone().addScaledVector(u,Math.cos(a)*l1).addScaledVector(h,Math.sin(a)*l1);return{mid,end:root.clone().add(d),h}}
/** k: {hips:[x,y,z], pelvis:[pitch,yaw,roll], chest:[…] (world), head:[…], L/R foot: {at:[x,y,z] of the ankle, turn:[pitch,yaw,roll], knee:[hint]}, L/R hand:{at (wrist), elbow, fingers, palm} or arm:{up,down} } */
export function key(k){const W={},hq=eul(k.pelvis),cq=eul(k.chest??k.pelvis),hd=eul(k.head??[(k.chest??k.pelvis??[0])[0]*.3,(k.chest??[0,0])[1]||0,0]),o=V(...k.hips);W.Hips=hq;W.Spine1=hq.clone().slerp(cq,.35);W.Spine2=hq.clone().slerp(cq,.7);W.Chest=cq;W.Neck1=cq.clone().slerp(hd,.45);W.Neck2=cq.clone().slerp(hd,.7);W.Head=hd;for(const n of['Jaw','LeftEye','RightEye'])W[n]=hd;
 const place=()=>{const Qs=S.names.map((n,j)=>(W[n]??W.Chest).clone().multiply(S.restQ[j]));return S.fk(o,Qs)};
 for(const s of['Left','Right']){const f=k[s==='Left'?'lf':'rf'],h=k[s==='Left'?'lh':'rh'],sg=s==='Left'?1:-1;W[s+'Shoulder']=h?.shrug?eul([0,0,sg*h.shrug]).premultiply(cq):cq;for(const n of['Arm','ForeArm','Hand','HandThumbEnd','HandMiddleEnd'])W[s+n]=cq;for(const n of['Leg','Shin','Foot','ToeBase'])W[s+n]=hq;
  let P=place();{const r=P[ix[s+'Leg']],g=limb(r,V(...f.at),L(s+'Leg',s+'Shin'),L(s+'Shin',s+'Foot'),V(...(f.knee??[sg*.15,0,1])));const d1=g.mid.clone().sub(r),d2=g.end.clone().sub(g.mid);W[s+'Leg']=between(at(s+'Shin').clone().sub(at(s+'Leg')),V(0,0,1),d1,g.h);W[s+'Shin']=between(at(s+'Foot').clone().sub(at(s+'Shin')),V(0,0,1),d2,g.h);W[s+'Foot']=eul(f.turn??[0,sg*8,0]);W[s+'ToeBase']=eul([(f.turn?.[0]??0)+(f.toe??0),f.turn?.[1]??sg*8,f.turn?.[2]??0])}
  P=place();if(h){const r=P[ix[s+'Arm']],l1=L(s+'Arm',s+'ForeArm'),l2=L(s+'ForeArm',s+'Hand'),g=limb(r,V(...h.at),l1,l2,V(...(h.elbow??[sg*.5,-.6,-.6]))),a=at(s+'Arm'),e=at(s+'ForeArm'),w=at(s+'Hand'),u=w.clone().sub(a).normalize(),b=e.clone().sub(a);b.addScaledVector(u,-b.dot(u));const d1=g.mid.clone().sub(r),d2=g.end.clone().sub(g.mid);W[s+'Arm']=between(e.clone().sub(a),b,d1,g.h);W[s+'ForeArm']=between(w.clone().sub(e),b,d2,g.h);
   const F=at(s+'HandMiddleEnd').clone().sub(w),Th=at(s+'HandThumbEnd').clone().sub(w),N=V().crossVectors(F,Th).multiplyScalar(sg);W[s+'Hand']=h.fingers?between(F,N,V(...h.fingers),V(...(h.palm??[0,-1,0]))):W[s+'ForeArm'].clone();W[s+'HandThumbEnd']=W[s+'HandMiddleEnd']=W[s+'Hand']}
 }
 return{p:o,Q:S.names.map((n,j)=>W[n].clone().multiply(S.restQ[j]))}}
export const moved=(o,z=0,y=0,x=0)=>({p:o.p.clone().add(V(x,y,z)),Q:o.Q});
/** four frames of a pose that goes on at v (metres a second) */
export const going=(o,v=[0,0,0])=>[0,1,2,3].map(i=>S.J(moved(o,v[2]*i/30,v[1]*i/30,v[0]*i/30)));
/** generates from pose to pose: list of [frames, pose(s) as J, …]; ctx: four J frames */
export function through(ctx,steps,{fix=true}={}){let all=ctx.map(f=>S.back({...f,c:[0,0,0,0]}));const marks=[all.length-1];for(const [n,tgt]of steps){const r=S.ask([{name:'a',ctx:all.slice(-4).map(S.J),tgt,tokens:[Math.round((n+6)/4)],fix}]).a;all=all.concat(r.slice(1));marks.push(all.length-1)}return{F:all,marks}}
