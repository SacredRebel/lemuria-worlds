// A breathing person, laid over the held move: the swell (human-materials.ts), a little spine and shoulders, and the hands where the
// pattern wants them, with the same two bone reach the kit uses.
import {Matrix4,Quaternion,Vector3,type Object3D} from 'three';
import type {Breath,BreathNow} from '../movement/index.mjs';
import type {BodyLayer} from './body-layer';
import {HANDS_AT} from './breath-shape';

type Side='Left'|'Right';
const LIFT=.14;
const at=(o:Object3D)=>new Vector3().setFromMatrixPosition(o.matrixWorld),mix=(...p:[Vector3,number][])=>p.reduce((a,[v,k])=>a.addScaledVector(v,k),new Vector3());
const frame=(f:Vector3,n:Vector3)=>{const x=f.clone().normalize(),y=n.clone().addScaledVector(x,-n.dot(x)).normalize();return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,new Vector3().crossVectors(x,y)))};

export function breathBody(layer:BodyLayer,bone:(n:string)=>Object3D,b:Breath,now:BreathNow,size:number,weight:number,front:number[]){
 const root=layer.root;root.updateWorldMatrix(true,true);
 // the trunk as it sits, lies or stands now: up, its left, and ahead of the chest
 const trunk=()=>{const up=at(bone('Neck')).sub(at(bone('Hips'))).normalize(),left=at(bone('LeftUpLeg')).sub(at(bone('RightUpLeg')));left.addScaledVector(up,-left.dot(up)).normalize();return{up,left,ahead:new Vector3().crossVectors(left,up)}};
 let{up,left,ahead}=trunk();
 const turn=(n:string,axis:Vector3,a:number)=>{if(Math.abs(a)>1e-4)layer.spin(bone(n),new Quaternion().setFromAxisAngle(axis,a*weight))};
 // chest breaths open the upper back and lift the shoulders; a belly breath leaves them alone
 turn('Spine1',left,-.035*now.chest+.5*now.lean);turn('Spine2',left,-.07*now.chest+.14*now.lean);turn('Neck',left,.06*now.chest-.2*now.lean);turn('Head',left,-.3*now.lean+(b.tuck??0));
 // lying, the chin comes a little down so the back of the head and the hair rest on the ground, not in it
 if(b.base==='laytoidle'){
  // the held clip lies a hand's width into the floor
  const h=bone('Hips');layer.keep(h);const w=at(h);w.y+=.09*size*weight;h.position.copy(h.parent!.worldToLocal(w));h.updateWorldMatrix(false,true);
  turn('Neck',left,LIFT);turn('Head',left,LIFT)}
 turn('LeftShoulder',ahead,.2*now.chest);turn('RightShoulder',ahead,-.2*now.chest);
 ({up,left,ahead}=trunk());
 // on the clothes: a hand's thickness in front of them, and out with the breath
 const hips=at(bone('Hips')),line=at(bone('Neck')).sub(hips),long=line.length(),on=(j:number,push:number)=>mix([hips,1],[line,HANDS_AT[j]],[ahead,(front[j]+push)*long+.012*size]),belly=on(0,.113*now.belly),chest=on(1,.035*now.chest).addScaledVector(up,.04*now.chest*size);

 /** Puts a wrist at `to`, elbow towards `pole`, fingers along f, palm facing n. */
 const hand=(side:Side,to:Vector3,pole:Vector3,f:Vector3,n:Vector3)=>{
  const a=bone(side+'Arm'),m=bone(side+'ForeArm'),h=bone(side+'Hand'),A=at(a),l1=A.distanceTo(at(m)),l2=at(m).distanceTo(at(h)),want=at(h).lerp(to,weight),dir=want.clone().sub(A),d=Math.max(Math.abs(l1-l2)+1e-3,Math.min(dir.length(),(l1+l2)*.998));dir.normalize();
  const bend=pole.clone().addScaledVector(dir,-pole.dot(dir)).normalize(),along=(l1*l1-l2*l2+d*d)/(2*d),mid=mix([A,1],[dir,along],[bend,Math.sqrt(Math.max(0,l1*l1-along*along))]),end=mix([A,1],[dir,d]);
  layer.spin(a,new Quaternion().setFromUnitVectors(at(m).sub(A).normalize(),mid.clone().sub(A).normalize()));
  layer.spin(m,new Quaternion().setFromUnitVectors(at(h).sub(at(m)).normalize(),end.sub(at(m)).normalize()));
  const x=bone(side+'HandMiddle1'),i=bone(side+'HandIndex1'),p=bone(side+'HandPinky1'),now_=at(x).sub(at(h)),across=at(i).sub(at(p)),palm=side==='Right'?across.clone().cross(now_):now_.clone().cross(across);
  layer.spin(h,new Quaternion().slerp(frame(f,n).multiply(frame(now_,palm).invert()),weight));
 };
 const rest=(side:Side,p:Vector3)=>{const s=side==='Left'?1:-1;hand(side,mix([p,1],[left,.085*s*size],[ahead,.012*size]),mix([left,.3*s],[up,-1],[ahead,-.1]),mix([left,-s],[up,.1],[ahead,.12]),ahead.clone().negate())};
 if(b.hands==='belly'){rest('Right',belly);rest('Left',mix([belly,1],[up,.015*size],[ahead,.02*size]))}
 else if(b.hands==='chest'){rest('Right',chest);rest('Left',mix([chest,1],[up,.012*size],[ahead,.02*size]))}
 else if(b.hands==='both'){rest('Right',belly);rest('Left',chest)}
 else if(b.hands==='knees')for(const[side,s]of[['Left',1],['Right',-1]] as const){const k=at(bone(side+'Leg'));hand(side,mix([k,1],[up,.09*size],[ahead,-.07*size]),mix([left,s],[up,-.4],[ahead,-.5]),mix([ahead,1],[up,-.6],[left,.2*s]),mix([up,-1],[ahead,-.4]))}
 else if(b.hands==='ears')for(const[side,s]of[['Left',1],['Right',-1]] as const){const head=at(bone('Head'));hand(side,mix([head,1],[left,.115*s*size],[up,-.055*size],[ahead,.035*size]),mix([left,.7*s],[up,-1],[ahead,.45]),mix([up,1],[ahead,-.15],[left,-.25*s]),mix([left,-s],[ahead,-.2]))}
 else if(b.hands==='rise')for(const[side,s]of[['Left',1],['Right',-1]] as const){const A=at(bone(side+'Arm')),long=A.distanceTo(at(bone(side+'ForeArm')))+at(bone(side+'ForeArm')).distanceTo(at(bone(side+'Hand'))),a=.16+2.75*now.arms,dir=mix([left,s*Math.sin(a)],[up,-Math.cos(a)],[ahead,.08]).normalize();
  hand(side,mix([A,1],[dir,long*.985]),mix([left,s*.3],[ahead,-1]),dir,mix([ahead,1],[up,.5*now.arms]))}
 else if(b.hands==='nose'){
  // the right hand at the nose, first two fingers folded: the thumb closes the right side, the ring finger the left
  const nose=mix([at(bone('Bip01_LEye')),.5],[at(bone('Bip01_REye')),.5]).addScaledVector(up,-.04*size).addScaledVector(ahead,.034*size);
  const f=mix([up,.8],[left,.8],[ahead,-.15]),n=mix([ahead,-1],[left,.6]);
  hand('Right',mix([nose,1],[left,-.075*size],[up,-.082*size],[ahead,.07*size]),mix([up,-1],[left,-.2],[ahead,.05]),f,n);
  const axis=f.normalize().cross(n.normalize()).normalize();
  for(const[finger,a]of[['Index',1.6],['Middle',1.65],['Pinky',1.1]] as const)for(const j of[1,2,3])turn('RightHand'+finger+j,axis,a);
  // the two that close: each tip is brought to its side of the nose, or a finger's width off it where that side is open
  for(const[finger,s,open]of[['Thumb',-1,'right'],['Ring',1,'left']] as const){
   const off=now.open===open?.02:0,to=nose.clone().addScaledVector(left,s*(.017+off)*size).addScaledVector(ahead,off*.5*size),j=[1,2,3].map(k=>bone('RightHand'+finger+k));
   for(let pass=0;pass<8;pass++)for(let k=2;k>=0;k--){const tip=at(j[2]).multiplyScalar(2).sub(at(j[1])),from=at(j[k]);layer.spin(j[k],new Quaternion().slerp(new Quaternion().setFromUnitVectors(tip.sub(from).normalize(),to.clone().sub(from).normalize()),.7*weight))}
  }
 }
}
