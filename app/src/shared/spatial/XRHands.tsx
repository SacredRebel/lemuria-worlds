// The player's own hands and controllers inside VR. The browser reports where they are but draws nothing, so without
// this a player reaches out and sees no hand. Plain shapes, two draw calls for both hands. Not used in AR: there the
// real hands are already in view.
import {useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {DynamicDrawUsage,Group,InstancedMesh,Matrix4,Quaternion,Vector3} from 'three';
import {points} from './xr-input';

/** Joints of one hand in the WebXR order: the wrist, four of the thumb, then five of each finger. */
export const JOINTS=25;
const parent=(i:number)=>i===0?-1:i===1||(i>=5&&(i-5)%5===0)?0:i-1;
/** [joint, the joint it hangs from]. */
export const BONES:readonly(readonly[number,number])[]=Array.from({length:JOINTS},(_,i)=>[i,parent(i)] as const).filter(b=>b[1]>=0);
const at=Array.from({length:JOINTS},()=>new Vector3()),seen=new Array<boolean>(JOINTS),m=new Matrix4(),q=new Quaternion(),mid=new Vector3(),size=new Vector3(),dir=new Vector3(),UP=new Vector3(0,1,0),NONE=new Quaternion();
type Joints=Iterable<XRJointSpace>&{values?:()=>Iterable<XRJointSpace>};

export function XRHands({colour='#d9c3a5'}:{colour?:string}){
 const {gl}=useThree(),balls=useRef<InstancedMesh>(null),bones=useRef<InstancedMesh>(null),grips=[useRef<Group>(null),useRef<Group>(null)];
 useFrame((_,__,raw)=>{
  const a=balls.current,b=bones.current,frame=raw as XRFrame|undefined,space=gl.xr.getReferenceSpace();if(!a||!b)return;
  let n=0,k=0,held=0;for(const g of grips)if(g.current)g.current.visible=false;
  if(frame&&space&&frame.session.visibilityState==='visible')for(const input of Array.from(frame.session.inputSources)){
   const hand=input.hand as unknown as Joints|undefined;
   if(hand&&frame.getJointPose){
    let i=0;for(const joint of hand.values?.()??[]){if(i>=JOINTS)break;const p=frame.getJointPose(joint,space);seen[i]=Boolean(p);
     if(p&&n<JOINTS*2){const o=p.transform.position,r=Math.min(.03,Math.max(.004,p.radius||.008));at[i].set(o.x,o.y,o.z);a.setMatrixAt(n++,m.compose(at[i],NONE,size.setScalar(r)))}i++}
    if(i===JOINTS)for(const[to,from]of BONES){if(!seen[to]||!seen[from]||k>=BONES.length*2)continue;dir.subVectors(at[to],at[from]);const len=dir.length();if(len<1e-4||len>.2)continue;q.setFromUnitVectors(UP,dir.divideScalar(len));mid.addVectors(at[to],at[from]).multiplyScalar(.5);b.setMatrixAt(k++,m.compose(mid,q,size.set(.007,len,.007)))}
   }else if(input.gripSpace&&points(input)&&held<2&&input.targetRayMode==='tracked-pointer'){
    const p=frame.getPose(input.gripSpace,space),g=grips[held].current;if(p&&g){g.matrix.fromArray(p.transform.matrix);g.matrixWorldNeedsUpdate=true;g.visible=true;held++}
   }
  }
  a.count=n;b.count=k;a.visible=n>0;b.visible=k>0;if(n){a.instanceMatrix.setUsage(DynamicDrawUsage);a.instanceMatrix.needsUpdate=true}if(k)b.instanceMatrix.needsUpdate=true;
 });
 return<>
  <instancedMesh ref={balls} name="xr-hand-joints" args={[undefined,undefined,JOINTS*2]} frustumCulled={false} visible={false}><icosahedronGeometry args={[1,1]}/><meshLambertMaterial color={colour}/></instancedMesh>
  <instancedMesh ref={bones} args={[undefined,undefined,BONES.length*2]} frustumCulled={false} visible={false}><cylinderGeometry args={[1,1,1,6]}/><meshLambertMaterial color={colour}/></instancedMesh>
  {grips.map((g,i)=><group key={i} ref={g} matrixAutoUpdate={false} visible={false}><mesh position={[0,0,.03]}><cylinderGeometry args={[.014,.018,.1,10]}/><meshLambertMaterial color="#2c3a37"/></mesh><mesh position={[0,.0,-.03]}><sphereGeometry args={[.022,12,8]}/><meshLambertMaterial color="#d8b36a"/></mesh></group>)}
 </>;
}
