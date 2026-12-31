// The climbs of the free set: poses set by hand, the movement between them by the motion model, hands and feet then held where they belong.
// y is measured from the edge of the wall (E above the ground), z=0 is the face of the wall, +z is over the top.
import * as T from 'three';import * as S from './soma.mjs';import {key,going,through,moved} from './key.mjs';import {load} from './feat.mjs';
const V=(...a)=>new T.Vector3(...a),ix=Object.fromEntries(S.names.map((n,i)=>[n,i])),sm=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
export const E=2.6;const hand=(s,x,y=-.03,z=-.03,o={})=>({at:[s*x,E+y,z],elbow:[s*.55,-1,-.35],fingers:[0,.25,1],palm:[0,-1,.1],...o}),toe=(s,x,y,o={})=>({at:[s*x,E+y,-.15],turn:[-38,s*10,0],toe:-14,knee:[s*.55,.35,1],...o}),sole=(s,x,y,z,o={})=>({at:[s*x,y,z],turn:[0,s*10,0],knee:[s*.2,0,1],...o});
export const K={
 hang:key({hips:[0,E-1.06,-.47],pelvis:[2,0,0],chest:[8,0,0],head:[-20,0,0],lf:toe(1,.16,-1.55),rf:toe(-1,.17,-1.68),lh:hand(1,.25),rh:hand(-1,.25)}),
 long:key({hips:[0,E-1.32,-.38],pelvis:[4,0,0],chest:[0,0,0],head:[-28,0,0],lf:toe(1,.11,-1.98,{at:[.11,E-1.95,-.24],turn:[25,6,0],toe:0}),rf:toe(-1,.12,-2.1,{at:[-.12,E-2.1,-.3],turn:[32,-6,0],toe:0}),lh:{...hand(1,.23),shrug:18},rh:{...hand(-1,.23),shrug:18}}),
 press:key({hips:[0,E+.0,-.27],pelvis:[24,0,0],chest:[34,0,0],head:[8,0,0],lf:toe(1,.17,-.62,{at:[.18,E-.6,-.16],turn:[10,10,0]}),rf:toe(-1,.12,-.95,{at:[-.12,E-.88,-.22],turn:[35,-5,0]}),lh:hand(1,.27,.05,.05,{fingers:[-.2,0,1],elbow:[.8,.2,-.7]}),rh:hand(-1,.27,.05,.05,{fingers:[.2,0,1],elbow:[-.8,.2,-.7]})}),
 crouch:key({hips:[0,E+.52,.18],pelvis:[42,0,0],chest:[52,-6,0],head:[14,0,0],lf:sole(1,.15,E+.09,.34),rf:sole(-1,.13,E+.14,-.02,{at:[-.13,E+.15,.02],turn:[34,-6,0],toe:-34}),lh:{at:[.26,E+.12,.44],elbow:[.8,.3,-.6],fingers:[0,-.2,1],palm:[0,-1,0]},rh:{at:[-.27,E+.1,.36],elbow:[-.8,.3,-.6],fingers:[0,-.2,1],palm:[0,-1,0]}}),
 coil:key({hips:[0,E-1.12,-.58],pelvis:[6,0,0],chest:[14,0,0],head:[-34,0,0],lf:toe(1,.15,-1.42),rf:toe(-1,.16,-1.5),lh:hand(1,.25),rh:hand(-1,.25)}),
};
const armsDown=(s,f,o)=>({at:[s*.27,o+.93-.1,f],elbow:[s*.4,-.2,-1]});
export const standing=(y,z)=>key({hips:[0,y+1.0,z],pelvis:[3,0,0],chest:[2,0,0],head:[2,0,0],lf:sole(1,.1,y+.075,z+.12),rf:sole(-1,.1,y+.075,z-.2,{turn:[6,-10,0],toe:-6}),lh:armsDown(1,z+.1,y),rh:armsDown(-1,z-.02,y)});
/** holds a wrist or an ankle where it belongs from frame a to b, easing in and out over n frames; goal: point or f→point */
export function pin(F,which,a,b,goal,n=4){const[up,mid,end]=/Hand/.test(which)?[which.replace('Hand','Arm'),which.replace('Hand','ForeArm'),which]:[which.replace('Foot','Leg'),which.replace('Foot','Shin'),which],U=ix[up],M=ix[mid],N=ix[end];
 for(let i=Math.max(0,a-n);i<=Math.min(F.length-1,b+n);i++){const w=i<a?sm((i-a+n)/n):i>b?sm((b+n-i)/n):1;if(!w)continue;const f=F[i],P=S.fk(f.p,f.Q),g=typeof goal==='function'?goal(i):goal,r=P[U],to=P[N].clone().lerp(V(...g),w),l1=r.distanceTo(P[M]),l2=P[M].distanceTo(P[N]),d=to.clone().sub(r);let L=d.length();const mx=(l1+l2)*.997;if(L>mx){d.multiplyScalar(mx/L);L=mx}const u=d.clone().normalize(),h=P[M].clone().sub(r);h.addScaledVector(u,-h.dot(u)).normalize();const ca=Math.min(1,Math.max(-1,(l1*l1+L*L-l2*l2)/(2*l1*L))),m=r.clone().addScaledVector(u,ca*l1).addScaledVector(h,Math.sqrt(1-ca*ca)*l1),e=r.clone().add(d);
  const q1=new T.Quaternion().setFromUnitVectors(P[M].clone().sub(r).normalize(),m.clone().sub(r).normalize()),q2=new T.Quaternion().setFromUnitVectors(P[N].clone().sub(P[M]).normalize(),e.clone().sub(m).normalize());f.Q=f.Q.slice();f.Q[U]=q1.multiply(f.Q[U]);f.Q[M]=q2.multiply(f.Q[M])}return F}
/** the same frames over another number of them; at: [[frame now, frame then], …] */
export function retime(F,at){const n=at.at(-1)[1],out=[];for(let i=0;i<=n;i++){let k=0;while(k<at.length-2&&at[k+1][1]<i)k++;const[a0,b0]=at[k],[a1,b1]=at[k+1],x=Math.min(F.length-1,a0+(a1-a0)*(i-b0)/(b1-b0)),j=Math.min(F.length-2,Math.floor(x)),u=x-j;out.push({p:F[j].p.clone().lerp(F[j+1].p,u),Q:F[j].Q.map((q,m)=>q.clone().slerp(F[j+1].Q[m],u))})}return out}
export const J4=o=>going(o);
