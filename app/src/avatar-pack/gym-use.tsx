// The activities page's side of the gym: the pieces that stand around an exercise, what is carried in the hands, and the hands and feet put on fixed equipment.
import {useState,type MutableRefObject,type RefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import {Group,Quaternion,Vector3,type Object3D} from 'three';
// @ts-expect-error the kit's own files have no types of their own
import {AT} from '../movement/bones.mjs';
import type {Act} from './acts';
import type {Gear,V3} from './acts-gym';
import {Gym,Rod} from './gym';

const PALM=.07,[R,L,E,a,b,mid,d]=Array.from({length:7},()=>new Vector3()),turn=new Quaternion(),X=new Vector3(1,0,0),DOWN=new Vector3(0,-1,0);
type Kit={rig:{bones:unknown};body:{time:number;act?:{t:{seconds:number}}|null}};
type Reach={x:number;y:number;z:number;rate:number}|null;
/** The palm and the direction of the forearm, in the world; 0 is the left. */
function palm(bones:Object3D[],k:number,out:Vector3,dir:Vector3){const s=k?'Right':'Left';bones[AT[s+'Hand']].getWorldPosition(out);bones[AT[s+'ForeArm']].getWorldPosition(E);dir.copy(out).sub(E).normalize();return out.addScaledVector(dir,PALM)}
/** Both palms in the world, left then right, for measuring. */
export const palms=(k:Kit)=>[0,1].map(i=>palm(k.rig.bones as Object3D[],i,a,b).toArray());
/**
 * Before the body moves: put hands and ankles on fixed equipment (the kit's two-bone reach). Returns what to do after it moved: what is carried follows the hands,
 * and `miss` gets how far each fixed hand and foot is from its place, in metres.
 */
export function holdGear(gear:Gear|undefined,k:Kit,m:{hand?:Reach[];foot?:Reach[]},holder:Group,one:Group|null,two:Group|null,miss:number[]){
 const bones=k.rig.bones as Object3D[],long=k.body.act?.t.seconds??1,u=(k.body.time%long)/long,hands=gear?.hands?.(u),feet=gear?.feet?.(u);
 holder.position.y=gear?.floor??0;
 m.hand=hands?.map((h,i)=>{palm(bones,i,a,b);return{x:h[0]-b.x*PALM,y:h[1]-b.y*PALM,z:h[2]-b.z*PALM,rate:30}});
 m.foot=feet?.map(([x,y,z])=>({x,y,z,rate:30}));
 return()=>{
  const bag=holder.parent?.getObjectByName('bag-swing');if(bag)bag.rotation.x=gear?.swing?.(u)??0;
  miss.length=0;
  hands?.forEach((h,i)=>miss.push(palm(bones,i,a,b).distanceTo(E.set(...h))));
  feet?.forEach((f,i)=>{bones[AT[(i?'Right':'Left')+'Foot']].getWorldPosition(a);miss.push(a.distanceTo(E.set(...f)))});
  const c=gear?.carry;if(!one||!two)return;one.visible=!!c;two.visible=c==='dumbbell';if(!c)return;
  palm(bones,0,L,a);palm(bones,1,R,b);mid.copy(L).add(R).multiplyScalar(.5);d.copy(a).add(b).normalize();
  one.scale.set(1,1,1);one.quaternion.identity();
  if(c==='dumbbell'){one.position.copy(L);two.position.copy(R);const y=gear.along==='z'?Math.PI/2:0;one.rotation.set(0,y,0);two.rotation.set(0,y,0);return}
  one.position.copy(mid);
  if(c==='kettlebell')one.quaternion.setFromUnitVectors(DOWN,d);
  else if(c==='rope'){one.scale.set(L.distanceTo(R)/2,mid.y+.02,mid.y+.02);one.quaternion.setFromAxisAngle(X,u*Math.PI*2)}
  else one.quaternion.copy(turn.setFromUnitVectors(X,L.sub(R).normalize()));
 };
}
const useAct=(act:MutableRefObject<Act>)=>{const[a,set]=useState(act.current);useFrame(()=>{if(act.current!==a)set(act.current)});return a};
export function GymSet({act}:{act:MutableRefObject<Act>}){const a=useAct(act);return<>{a.gear?.place?.map((p,i)=><Gym key={a.id+i} name={p.name} position={p.at} rotation={[0,p.turn??0,0]}/>)}</>}
const CORD:[V3,V3]=[[0,0,0],[0,0,.55]];
function Carried({kind}:{kind:NonNullable<Gear['carry']>}){
 if(kind==='barbell'||kind==='dumbbell')return<Gym name={kind} position={[0,kind==='dumbbell'?-.06:0,0]}/>;
 if(kind==='kettlebell')return<Gym name="kettlebell" position={[0,-.27,0]}/>;
 if(kind==='rope')return<mesh><torusGeometry args={[1,.008,4,40,Math.PI]}/><meshStandardMaterial color="#8a6239"/></mesh>;
 return<><Rod a={[-.26,0,0]} b={[.26,0,0]} r={.018}/><Rod a={CORD[0]} b={CORD[1]} r={.005}/></>;
}
export function GymCarry({act,one,two}:{act:MutableRefObject<Act>;one:RefObject<Group|null>;two:RefObject<Group|null>}){
 const c=useAct(act).gear?.carry;
 return<><group ref={one} visible={false}>{c&&<Carried key={c} kind={c}/>}</group><group ref={two} visible={false}>{c==='dumbbell'&&<Carried kind={c}/>}</group></>;
}
