// What the first chapter draws on the land: the gateway with its path, and the ring that spreads where an instrument sounds.
import {memo,useEffect,useMemo,useRef,type MutableRefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import {Color,type Group,type Mesh,type MeshBasicMaterial} from 'three';
import type {Ground} from '../terrain';
import {GATE} from './arrival';
import {gateGeometry,pathGeometry} from './gate';
import type {P} from './places';
export type Ripple={x:number;z:number;at:number};
const LIFE=2.6,GOLD=new Color('#ffdf9a');
function Ripples({last,ground}:{last:MutableRefObject<Ripple|null>;ground:Ground}){
 const g=useRef<Group>(null);
 useFrame(()=>{const r=last.current,o=g.current;if(!o)return;const t=r?(performance.now()-r.at)/1000:LIFE;o.visible=Boolean(r)&&t<LIFE;if(!r||!o.visible)return;o.position.set(r.x,ground.height(r.x,r.z)+1.15,r.z);
  o.children.forEach((c,i)=>{const k=Math.max(0,t-i*.28)/LIFE,m=c as Mesh;m.scale.setScalar(.3+k*7);(m.material as MeshBasicMaterial).opacity=k>0?.5*(1-k)**2:0})});
 return<group ref={g} visible={false}>{[0,1,2].map(i=><mesh key={i} rotation={[-Math.PI/2,0,0]}><torusGeometry args={[1,.012,6,64]}/><meshBasicMaterial color={GOLD} transparent opacity={0} depthWrite={false}/></mesh>)}</group>;
}
export const ArrivalThings=memo(function ArrivalThings({ground,at,ripple}:{ground:Ground;at:P;ripple:MutableRefObject<Ripple|null>}){
 const d=Math.hypot(at.x-GATE.x,at.z-GATE.z),near=d<420,y=ground.height(GATE.x,GATE.z),fine=ground.has(ground.key(GATE.x,GATE.z));
 const gate=useMemo(()=>{if(!near)return null;const c=Math.cos(GATE.yaw),s=Math.sin(GATE.yaw);return gateGeometry((x,z)=>ground.height(GATE.x+x*c+z*s,GATE.z-x*s+z*c)-y)},[ground,near,y,fine]),path=useMemo(()=>near?pathGeometry((x,z)=>ground.height(x,z),GATE.x,GATE.z,y):null,[ground,near,y,fine]);
 useEffect(()=>()=>{gate?.dispose()},[gate]);useEffect(()=>()=>{path?.dispose()},[path]);
 return<><Ripples last={ripple} ground={ground}/>
  {gate&&<mesh geometry={gate} position={[GATE.x,y,GATE.z]} rotation={[0,GATE.yaw,0]} castShadow receiveShadow><meshLambertMaterial vertexColors flatShading/></mesh>}
  {path&&<mesh geometry={path} position={[GATE.x,y,GATE.z]} receiveShadow><meshLambertMaterial vertexColors flatShading/></mesh>}
  {near&&d<70&&d>7&&<Html position={[GATE.x+4.05*Math.cos(GATE.yaw),y+6,GATE.z-4.05*Math.sin(GATE.yaw)]} center zIndexRange={[4,0]}><div className="earth-sign"><strong>Lemuria</strong><span>Main gateway · proposal, nothing here is built</span></div></Html>}</>;
},(a,b)=>a.at===b.at&&a.ground===b.ground);
