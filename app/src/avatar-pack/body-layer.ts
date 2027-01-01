// What a captured clip cannot know: where the ground is, who is being looked at, what the hands should touch, when to blink.
// Runs after the animation mixer, on any body that carries the game's bone names, and takes its changes back before the next frame.
import {Mesh,Quaternion,Vector3,type Object3D} from 'three';
import type {Mouth} from './lip-sync';
import {Listening,type Feeling} from './moods';

const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v)),ease=(rate:number,dt:number)=>1-Math.exp(-rate*dt);
/** Two-bone reach: where the middle joint goes so that the end lands on `target`, bending the way it already bends. Pure. */
export function twoBone(a:Vector3,b:Vector3,c:Vector3,target:Vector3,pole:Vector3){
 const l1=a.distanceTo(b),l2=b.distanceTo(c),to=target.clone().sub(a),d=clamp(to.length(),Math.abs(l1-l2)+1e-4,(l1+l2)*.999),dir=to.normalize();
 const straight=c.clone().sub(a).normalize(),off=b.clone().sub(a);off.addScaledVector(straight,-off.dot(straight));
 // The bend turns with the limb, so a nearly straight knee keeps facing forward; a fully straight one bends towards the pole.
 const bend=off.length()<.01*l1?pole.clone():off.clone().applyQuaternion(new Quaternion().setFromUnitVectors(straight,dir));
 bend.addScaledVector(dir,-bend.dot(dir)).normalize();const along=(l1*l1-l2*l2+d*d)/(2*d),up=Math.sqrt(Math.max(0,l1*l1-along*along));
 return{mid:a.clone().addScaledVector(dir,along).addScaledVector(bend,up),end:a.clone().addScaledVector(dir,d)};
}
export type Reach={side:'Left'|'Right';at:Vector3;weight:number};
export type LayerInput={/** Ground height at a world point; leave out where there is no ground to follow. */ground?:(x:number,z:number)=>number;planted:boolean;speed:number;/** World point to look at. */look?:Vector3|null;mouth?:Mouth|null;reach?:Reach|null;/** Smile, 0..1. */warmth?:number;/** A feeling on the face (moods.ts), eased like the smile. */feeling?:Feeling|null;/** Somebody is speaking to this person: they nod now and then and raise the brows, unless they walk or speak. */listening?:boolean;/** The movement kit has the body: only eyes, lids, mouth and smile are left to do here. */face?:boolean};

const LEG=['UpLeg','Leg','Foot'] as const,ARM=['Arm','ForeArm','Hand'] as const,UP=new Vector3(0,1,0);
type Morph={mesh:Mesh;i:number};
export class BodyLayer{
 private bone=new Map<string,Object3D>();private kept:[Object3D,Quaternion,Vector3][]=[];private morphs=new Map<string,Morph[]>();private was:[Morph,number][]=[];
 private foot={Left:0,Right:0};private tilt={Left:new Vector3(0,1,0),Right:new Vector3(0,1,0)};private drop=0;private yaw=0;private pitch=0;private eyeRest=new Map<Object3D,Quaternion>();private ankle=0;private ball=0;private sink=0;
 /** Where each sole came down (null while it swings), how far it is being held back from its clip, and where the clip had it last. */
 private pin:{Left:Vector3|null;Right:Vector3|null}={Left:null,Right:null};private hold={Left:new Vector3(),Right:new Vector3()};private stood:{Left:Vector3|null;Right:Vector3|null}={Left:null,Right:null};private wasAt:{Left:Vector3|null;Right:Vector3|null}={Left:null,Right:null};
 private hears=new Listening();private nod=0;
 private blink=1.5;private shut=0;private dart=0;private dartAt={x:0,y:0};private idle=0;private idleAt={yaw:0,pitch:0};private speed=0;private lean=0;private roll=0;private heading:number|null=null;private hand=0;private mouth:Record<string,number>={};private smile=0;private felt:Record<string,number>={};
/** Shuts the eyes once, now. */
 wink(){this.blink=0}
 /** What the last frame did, for checks: how far each foot was moved and how far the hips dropped (m). */
 report={left:0,right:0,drop:0,gaze:0,/** Metres the soles would have slid while they carried weight, and metres they did. */slidRaw:0,slid:0,/** The same, along the way the body goes: above 0 the clip is too slow for the ground, below 0 too fast. */ahead:0};
 constructor(public root:Object3D){
  root.traverse(o=>{if(!this.bone.has(o.name))this.bone.set(o.name,o)});
  for(const o of[this.eye('L'),this.eye('R')])if(o)this.eyeRest.set(o,o.quaternion.clone());
  root.updateWorldMatrix(true,true);const f=this.bone.get('LeftFoot');if(f)this.ankle=new Vector3().setFromMatrixPosition(f.matrixWorld).y-new Vector3().setFromMatrixPosition(root.matrixWorld).y;
  const t=this.bone.get('LeftToeBase');if(t)this.ball=new Vector3().setFromMatrixPosition(t.matrixWorld).y-new Vector3().setFromMatrixPosition(root.matrixWorld).y;
  this.rest=this.headRest();this.faces();
 }
 private eye(s:'L'|'R'){return this.bone.get(`Bip01_${s}Eye`)??this.bone.get(`Bip01 ${s}Eye`)}
 /** Call again when a detailed face was added to the body. */
 faces(){this.morphs.clear();this.root.traverse(o=>{if(o instanceof Mesh&&o.morphTargetDictionary&&o.morphTargetInfluences)for(const[n,i]of Object.entries(o.morphTargetDictionary)){const l=this.morphs.get(n)??[];l.push({mesh:o,i:i as number});this.morphs.set(n,l)}})}
 /** Puts back what the last frame changed. Call before the mixer. */
 restore(){for(const[o,q,p]of this.kept){o.quaternion.copy(q);o.position.copy(p)}this.kept.length=0;for(const[m,v]of this.was)m.mesh.morphTargetInfluences![m.i]=v;this.was.length=0}
 keep(o:Object3D){if(!this.kept.some(k=>k[0]===o))this.kept.push([o,o.quaternion.clone(),o.position.clone()])}
 shape(name:string,v:number,most=1){if(v<.004)return;for(const m of this.morphs.get(name)??[]){const a=m.mesh.morphTargetInfluences!;this.was.push([m,a[m.i]]);a[m.i]=clamp(Math.max(a[m.i],v),0,most)}}
 /** Turns a bone by a world rotation. */
 spin(o:Object3D,w:Quaternion){this.keep(o);const p=o.parent!.getWorldQuaternion(new Quaternion());o.quaternion.premultiply(p.clone().invert().multiply(w).multiply(p));o.updateWorldMatrix(false,true)}
 private at(o:Object3D){return new Vector3().setFromMatrixPosition(o.matrixWorld)}
 private bend(side:string,parts:readonly[string,string,string],target:Vector3,pole:Vector3,weight=1){
  const[a,b,c]=parts.map(p=>this.bone.get(side+p));if(!a||!b||!c)return;const A=this.at(a),B=this.at(b),C=this.at(c),hold=c.getWorldQuaternion(new Quaternion());
  const{mid,end}=twoBone(A,B,C,C.clone().lerp(target,weight),pole);
  this.spin(a,new Quaternion().setFromUnitVectors(B.clone().sub(A).normalize(),mid.clone().sub(A).normalize()));
  const B2=this.at(b),C2=this.at(c);this.spin(b,new Quaternion().setFromUnitVectors(C2.sub(B2).normalize(),end.sub(B2).normalize()));
  this.keep(c);c.quaternion.copy(c.parent!.getWorldQuaternion(new Quaternion()).invert().multiply(hold));c.updateWorldMatrix(false,true);
 }
 update(dt:number,o:LayerInput){
  const root=this.root;root.updateWorldMatrix(true,true);const base=this.at(root),turn=root.getWorldQuaternion(new Quaternion()),front=new Vector3(0,0,1).applyQuaternion(turn),right=new Vector3(-1,0,0).applyQuaternion(turn),heading=Math.atan2(front.x,front.z),scale=root.getWorldScale(new Vector3()).y;
  const hips=this.bone.get('Hips'),spine=this.bone.get('Spine');
  // Weight: the trunk leans into a start, back into a stop, and into a bend.
  const push=clamp((o.speed-this.speed)/Math.max(dt,.004),-9,9),swing=this.heading===null?0:clamp(Math.atan2(Math.sin(heading-this.heading),Math.cos(heading-this.heading))/Math.max(dt,.004),-5,5);this.speed=o.speed;this.heading=heading;
  this.lean+=((o.planted?push*.018:0)-this.lean)*ease(7,dt);this.roll+=((o.planted?-swing*Math.min(o.speed,6)*.007:0)-this.roll)*ease(6,dt);
  if(!o.face&&spine&&Math.abs(this.lean)+Math.abs(this.roll)>.002){this.spin(spine,new Quaternion().setFromAxisAngle(new Vector3(1,0,0).applyQuaternion(turn),this.lean).multiply(new Quaternion().setFromAxisAngle(front,this.roll)))}
  // Feet: each foot keeps the height its clip gives it, measured from the ground under it; the hips drop so the lower foot can reach.
  if(hips&&!o.face){
   const want={Left:0,Right:0};for(const side of['Left','Right'] as const){const f=this.bone.get(side+'Foot');if(!f)continue;const p=this.at(f);let g=0;
    if(o.ground&&o.planted){const toe=p.clone().addScaledVector(front,.13*scale);const a=o.ground(p.x,p.z)-base.y,b=o.ground(toe.x,toe.z)-base.y;g=clamp(Math.abs(b-a)<.12?Math.max(a,(a+b)/2):a,-.42,.42);
     const e=.09*scale,nx=o.ground(p.x-e,p.z)-o.ground(p.x+e,p.z),nz=o.ground(p.x,p.z-e)-o.ground(p.x,p.z+e),n=new Vector3(nx/(2*e),1,nz/(2*e));if(Math.hypot(n.x,n.z)>.9)n.set(0,1,0);this.tilt[side].lerp(n.normalize(),ease(14,dt)).normalize()}else this.tilt[side].lerp(UP,ease(14,dt)).normalize();
    want[side]=g;this.foot[side]+=(g-this.foot[side])*ease(o.speed>.3?16:11,dt)}
   // A sole that carries weight stays where it came down until it lifts: the leg takes up what the clip and the ground speed disagree on.
   let held=false;for(const side of['Left','Right'] as const){
    const toe=this.bone.get(side+'ToeBase')??this.bone.get(side+'Foot');if(!toe)continue;const at=this.at(toe),low=at.y-base.y-this.ball,before=this.wasAt[side],h=this.hold[side],moved=before?Math.hypot(at.x-before.x,at.z-before.z):0,v=moved/Math.max(dt,.004);
    if(!o.planted||moved>.6){this.pin[side]=null;h.set(0,0,0);this.wasAt[side]=o.planted?at:null;continue}
    let pin=this.pin[side];
    if(pin&&(low>.05*scale||v>o.speed*.85+.35||Math.hypot(pin.x-at.x,pin.z-at.z)>.17*scale))pin=null;
    else if(!pin&&before&&low<.03*scale&&v<o.speed*.45+.1)pin=new Vector3(before.x+h.x,0,before.z+h.z);
    if(pin){if(this.pin[side]===pin){this.report.slidRaw+=moved;this.report.ahead+=(at.x-before!.x)*front.x+(at.z-before!.z)*front.z}h.set(pin.x-at.x,0,pin.z-at.z)}else h.multiplyScalar(Math.exp(-13*dt));
    this.pin[side]=pin;this.wasAt[side]=at;held||=Math.hypot(h.x,h.z)>.002;
   }
   const drop=clamp(Math.min(this.foot.Left,this.foot.Right,0),-.42,0);this.drop+=(drop-this.drop)*ease(12,dt);
   if(held||Math.abs(this.drop)>.002||Math.abs(this.foot.Left)>.004||Math.abs(this.foot.Right)>.004||this.tilt.Left.y<.999||this.tilt.Right.y<.999){
    const place={Left:this.bone.get('LeftFoot')&&this.at(this.bone.get('LeftFoot')!),Right:this.bone.get('RightFoot')&&this.at(this.bone.get('RightFoot')!)};
    this.keep(hips);const w=this.at(hips);w.y+=this.drop;
    // A foot held out in front or behind may be further than the leg is long: the hips come down the few millimetres it lacks.
    let lack=0;for(const side of['Left','Right'] as const){const h=this.hold[side],p=place[side],a=this.bone.get(side+'UpLeg'),b=this.bone.get(side+'Leg');if(!p||!a||!b||Math.hypot(h.x,h.z)<.002)continue;const A=this.at(a),B=this.at(b),long=(A.distanceTo(B)+B.distanceTo(p))*.997,x=Math.hypot(p.x+h.x-A.x,p.z+h.z-A.z);if(x<long)lack=Math.max(lack,A.y+this.drop-(p.y+this.foot[side])-Math.sqrt(long*long-x*x))}
    this.sink+=(Math.min(lack,.07*scale)-this.sink)*ease(lack>this.sink?60:10,dt);w.y-=this.sink;hips.position.copy(hips.parent!.worldToLocal(w));hips.updateWorldMatrix(false,true);
    for(const side of['Left','Right'] as const){const p=place[side];if(!p)continue;const high=clamp((p.y-base.y-this.ankle)/(.12*scale),0,1);p.y+=this.foot[side];p.x+=this.hold[side].x;p.z+=this.hold[side].z;this.bend(side,LEG,p,front);
     // a planted sole lies along the ground; a lifted one keeps the clip's own angle
     const f=this.bone.get(side+'Foot')!;if(this.tilt[side].y<.9995)this.spin(f,new Quaternion().slerp(new Quaternion().setFromUnitVectors(UP,this.tilt[side]),1-high))}
   }
   for(const side of['Left','Right'] as const){const toe=this.pin[side]&&(this.bone.get(side+'ToeBase')??this.bone.get(side+'Foot')),now=toe?this.at(toe):null,b=this.stood[side];if(now&&b)this.report.slid+=Math.hypot(now.x-b.x,now.z-b.z);this.stood[side]=now}
   this.report.left=this.foot.Left;this.report.right=this.foot.Right;this.report.drop=this.drop;
  }
  const heard=this.hears.tick(dt,!!o.listening&&o.speed<.1&&!o.mouth);this.nod+=(heard.nod-this.nod)*ease(18,dt);
  // Head and eyes: someone to look at, else a wandering attention of their own.
  const neck=this.bone.get('Neck'),head=this.bone.get('Head');
  if(neck&&head){
   let yaw:number,pitch:number;this.idle-=dt;
   if(o.look){const d=o.look.clone().sub(this.at(head).addScaledVector(UP,.09*scale)),flat=Math.hypot(d.x,d.z);yaw=Math.atan2(Math.sin(Math.atan2(d.x,d.z)-heading),Math.cos(Math.atan2(d.x,d.z)-heading));pitch=Math.atan2(d.y,flat);if(Math.abs(yaw)>2.1)yaw=pitch=0}
   else{if(this.idle<0){this.idle=1.8+Math.random()*4;this.idleAt=Math.random()<.35?{yaw:0,pitch:0}:{yaw:(Math.random()-.5)*(o.speed>.5?.5:1),pitch:(Math.random()-.6)*.22}}yaw=this.idleAt.yaw;pitch=this.idleAt.pitch}
   const hy=clamp(yaw,-1.15,1.15)*(o.look?.8:.6),hp=clamp(pitch,-.55,.5)*.7;this.yaw+=(hy-this.yaw)*ease(o.look?5:2.4,dt);this.pitch+=(hp-this.pitch)*ease(o.look?5:2.4,dt);
   // clips already move the head; when watching someone most of that is steadied so the eyes stay on them
   const steady=o.look?.65:0;
   const share=(b:Object3D|undefined,k:number)=>{if(b&&!o.face)this.spin(b,new Quaternion().setFromAxisAngle(UP,this.yaw*k).multiply(new Quaternion().setFromAxisAngle(right,this.pitch*k)))};
   share(this.bone.get('Spine2'),.12);share(neck,.38);
   if(steady&&this.rest&&!o.face){const hold=turn.clone().multiply(this.rest),now=head.getWorldQuaternion(new Quaternion()),level=new Quaternion().setFromAxisAngle(UP,this.yaw*.5).multiply(new Quaternion().setFromAxisAngle(right,this.pitch*.5)).multiply(hold);this.spin(head,new Quaternion().slerp(level.multiply(now.invert()),steady*.5))}
   share(head,.5);
   // a listener's nod, also when the movement kit has the body
   if(this.nod>.005){const down=(a:number)=>new Quaternion().setFromAxisAngle(right,-a*this.nod);this.spin(neck,down(.08));this.spin(head,down(.12))}
   this.dart-=dt;if(this.dart<0){this.dart=.5+Math.random()*2.2;this.dartAt={x:(Math.random()-.5)*(o.look?.05:.2),y:(Math.random()-.5)*(o.look?.03:.08)};if(Math.random()<.2)this.blink=0}
   const ey=clamp(yaw-this.yaw+this.dartAt.x,-.45,.45),ep=clamp(pitch-this.pitch+this.dartAt.y,-.3,.25);
   for(const[e,rest]of this.eyeRest){this.keep(e);e.quaternion.copy(rest);e.updateWorldMatrix(false,false);this.spin(e,new Quaternion().setFromAxisAngle(UP,ey).multiply(new Quaternion().setFromAxisAngle(right,ep)))}
   this.shape('eyeLookDownLeft',-ep*1.6);this.shape('eyeLookDownRight',-ep*1.6);this.report.gaze=this.yaw+ey;
  }
  // Blinks every few seconds; a hand that reaches; a mouth that speaks.
  this.blink-=dt;if(this.blink<=0){this.blink=2+Math.random()*4;this.shut=.17}if(this.shut>0){this.shut-=dt;const k=Math.sin(clamp(this.shut/.17,0,1)*Math.PI);this.shape('eyeBlinkLeft',k);this.shape('eyeBlinkRight',k)}
  this.hand+=((o.reach?.weight??0)-this.hand)*ease(6,dt);if(o.reach)this.last=o.reach;if(!o.face&&this.last&&this.hand>.01)this.bend(this.last.side,ARM,this.last.at,new Vector3().copy(front).multiplyScalar(-1).addScaledVector(UP,-.6),this.hand);
  const names=new Set([...Object.keys(this.mouth),...Object.keys(o.mouth??{})]);for(const n of names){const v=this.mouth[n]=(this.mouth[n]??0)+(((o.mouth as Record<string,number>|null|undefined)?.[n]??0)-(this.mouth[n]??0))*ease(24,dt);if(v<.004)delete this.mouth[n];else this.shape('viseme_'+n,v)}
  this.smile+=((o.warmth??0)-this.smile)*ease(4,dt);if(this.smile>.01)for(const s of['Left','Right']){this.shape('mouthSmile'+s,this.smile*.55);this.shape('cheekSquint'+s,this.smile*.4)}
  // A feeling is there after about a quarter of a second and goes as softly.
  const up=heard.brow,feeling=up>.01?{...o.feeling,browInnerUp:Math.max(o.feeling?.browInnerUp??0,up*.6),browOuterUpLeft:Math.max(o.feeling?.browOuterUpLeft??0,up*.7),browOuterUpRight:Math.max(o.feeling?.browOuterUpRight??0,up*.7)}:o.feeling;
  for(const n of new Set([...Object.keys(this.felt),...Object.keys(feeling??{})])){const v=this.felt[n]=(this.felt[n]??0)+((feeling?.[n]??0)-(this.felt[n]??0))*ease(10,dt);if(v<.004)delete this.felt[n];else this.shape(n,v,2)}
 }
 private last:Reach|null=null;private rest:Quaternion|null;
 private headRest(){const h=this.bone.get('Head');return h?this.root.getWorldQuaternion(new Quaternion()).invert().multiply(h.getWorldQuaternion(new Quaternion())):null}
}
