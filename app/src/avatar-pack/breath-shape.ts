// Where a clothed body swells with a breath: two push vectors per vertex, worked out once per geometry from the rest pose (bone places,
// so it fits every build and height). Only what hangs on the trunk moves, never arms or head. A function of the place alone: seams stay shut.
import {BufferAttribute,Matrix4,SkinnedMesh,Vector3} from 'three';

const TRUNK:Record<string,number>={Hips:1,Spine:1,Spine1:1,Spine2:1,LeftShoulder:.4,RightShoulder:.4};
/** Where the hands lie, as shares of the line from hips to neck: belly and chest. */
export const HANDS_AT=[.3,.74] as const;
const smooth=(a:number,b:number,x:number)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)},bell=(x:number,at:number,wide:number)=>Math.exp(-(((x-at)/wide)**2));
export function breathShape(mesh:SkinnedMesh){
 const g=mesh.geometry;if(g.attributes.lmBelly||!mesh.skeleton||!g.attributes.skinWeight)return;
 const{bones,boneInverses}=mesh.skeleton,place=(n:string)=>{const i=bones.findIndex(b=>b.name===n);return i<0?null:new Vector3().setFromMatrixPosition(new Matrix4().copy(boneInverses[i]).invert()).applyMatrix4(mesh.bindMatrixInverse)};
 const hips=place('Hips'),neck=place('Neck'),l=place('LeftUpLeg'),r=place('RightUpLeg');if(!hips||!neck||!l||!r)return;
 const up=neck.clone().sub(hips),long=up.length();up.divideScalar(long);const left=l.sub(r);left.addScaledVector(up,-left.dot(up)).normalize();const ahead=new Vector3().crossVectors(left,up);
 const front_=[0,0],share=bones.map(b=>TRUNK[b.name]??0),at=g.attributes.position,skin=g.attributes.skinIndex,weight=g.attributes.skinWeight,belly=new Float32Array(at.count*3),chest=new Float32Array(at.count*3),v=new Vector3(),out=new Vector3(),push=new Vector3();
 for(let i=0;i<at.count;i++){
  let w=0;for(let k=0;k<4;k++)w+=weight.getComponent(i,k)*(share[skin.getComponent(i,k)]??0);if(w<.01)continue;
  v.fromBufferAttribute(at as BufferAttribute,i).sub(hips);const h=v.dot(up)/long;out.copy(v).addScaledVector(up,-h*long);const x=out.dot(left)/long,deep=out.dot(ahead)/long;if(Math.abs(x)<.14)for(const j of[0,1])if(Math.abs(h-HANDS_AT[j])<.08&&deep>front_[j])front_[j]=deep;out.normalize();const front=smooth(-.15,.75,out.dot(ahead)),side=smooth(-.5,.9,out.dot(ahead));
  // the belly: a broad round swell from the navel to the lower ribs, a little to the sides; the ribs: wider and lifted, hardly forward
  push.copy(ahead).multiplyScalar(front).addScaledVector(out,.45*side).multiplyScalar(.122*long*w*Math.exp(-(((h-.3)/.19)**4))*smooth(.02,.2,h)).toArray(belly,i*3);
  const c=w*bell(h,.72,.24)*long;push.copy(ahead).multiplyScalar(.028*front).addScaledVector(left,.095*smooth(.02,.22,Math.abs(x))*Math.sign(x)).addScaledVector(up,.085*side).multiplyScalar(c).toArray(chest,i*3);
 }
 g.userData.lmFront=front_;g.setAttribute('lmBelly',new BufferAttribute(belly,3));g.setAttribute('lmChest',new BufferAttribute(chest,3));
}
