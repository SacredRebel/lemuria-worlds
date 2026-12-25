// How a character sits astride: the joints of the Black Mountain map's rider (twin/visitor-person.mjs, travel.mjs, L70),
// as turns away from the body's own rest pose, so any body with these bones sits the same way.
import {Bone,Euler,Quaternion,Vector3,type Object3D} from 'three';

const UPPER=.28,FORE=.27,HIP=.95,SHOULDER=.455,SEAT=.77,HAND={up:1.89,ahead:.3},LEAN=.04;
const LEG={hip:.6,knee:.74,ankle:.1},SPREAD=.6,CLOSE=.3,GRIP=1.15;
/** k: 0 standing … 1 seated. hands: filled each frame, in the body's own frame (x left, y up, z ahead), for the reins. */
export type Seat={k:number;hands:{left:Vector3;right:Vector3}};
/** Shoulder swing and elbow that bring the hands to the reins. */
function reach(){const f=HAND.ahead-SHOULDER*Math.sin(LEAN),g=SEAT+HIP+SHOULDER*Math.cos(LEAN)-HAND.up,d=Math.max(Math.abs(UPPER-FORE)+.02,Math.min(UPPER+FORE-.004,Math.hypot(f,g)));
 return{arm:Math.atan2(f,g)-Math.acos((UPPER*UPPER+d*d-FORE*FORE)/(2*UPPER*d)),elbow:Math.PI-Math.acos((UPPER*UPPER+FORE*FORE-d*d)/(2*UPPER*FORE))}}

/** Call while the body stands in its rest pose. null: not this skeleton, the body keeps its own pose. */
export function saddle(body:Object3D){
 body.updateWorldMatrix(true,true);const inv=body.getWorldQuaternion(new Quaternion()).invert(),turned=(o:Object3D)=>o.getWorldQuaternion(new Quaternion()).premultiply(inv);
 const bone=(n:string)=>{const b=body.getObjectByName(n);return b instanceof Bone?b:null},pose:{bone:Bone;at:Quaternion;was:Quaternion}[]=[],e=new Euler();
 let whole=true;const set=(n:string,x:number,z:number,px:number,pz:number)=>{const b=bone(n);if(!b){whole=false;return}
  const P=new Quaternion().setFromEuler(e.set(px,0,pz)).invert(),R=new Quaternion().setFromEuler(e.set(x,0,z));
  pose.push({bone:b,at:turned(b.parent!).invert().multiply(P).multiply(R).multiply(turned(b)),was:new Quaternion()})};
 for(const n of['Hips','Spine1','Spine2','LeftShoulder','RightShoulder']){const b=bone(n);if(b)pose.push({bone:b,at:b.quaternion.clone(),was:new Quaternion()})}
 const {arm,elbow}=reach(),shin=LEG.knee-LEG.hip,swing=LEAN-arm;set('Spine',LEAN,0,0,0);
 for(const[side,s]of[['Left',-1],['Right',1]]as const){const out=-s*SPREAD,hang=out*.2,drop=s*.1;
  set(side+'UpLeg',-LEG.hip,out,LEAN,0);set(side+'Leg',shin,hang,-LEG.hip,out);set(side+'Foot',shin-LEG.ankle,hang,shin,hang);
  set(side+'Arm',swing,drop,LEAN,0);set(side+'ForeArm',swing-elbow+.18,drop+s*CLOSE,swing,drop);
  const place=(n:string)=>bone(side+'Hand'+n)?.getWorldPosition(new Vector3()),a=place('Index1'),b=place('Pinky1');
  if(a&&b)for(const f of['Index','Middle','Ring','Pinky'])for(const i of[1,2,3]){const o=bone(side+'Hand'+f+i);if(!o)continue;
   const axis=b.clone().sub(a).normalize().multiplyScalar(-s).applyQuaternion(o.getWorldQuaternion(new Quaternion()).invert());pose.push({bone:o,at:o.quaternion.clone().multiply(new Quaternion().setFromAxisAngle(axis,GRIP)),was:new Quaternion()})}}
 if(!whole)return null;
 const palm=[bone('LeftHandMiddle1')??bone('LeftHand'),bone('RightHandMiddle1')??bone('RightHand')];let seated=false;
 return{
  /** Before the clips move the body: takes the last frame's seat off again. */
  undo(){if(seated)for(const p of pose)p.bone.quaternion.copy(p.was);seated=false},
  /** After them. `frame`: the group the body stands in, where the hands are measured. */
  sit(seat:Seat,frame:Object3D){if(seat.k<=0)return;seated=true;for(const p of pose){p.was.copy(p.bone.quaternion);p.bone.quaternion.slerp(p.at,seat.k)}
   frame.updateWorldMatrix(true,true);palm.forEach((b,i)=>{if(b)frame.worldToLocal(b.getWorldPosition(i?seat.hands.right:seat.hands.left))})},
 };
}
