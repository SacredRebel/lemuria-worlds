// What the first chapter draws on the land: the ring that spreads where an instrument sounds. Its gate is the masterplan's.
import {useRef,type MutableRefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import {Color,type Group,type Mesh,type MeshBasicMaterial} from 'three';
import type {Ground} from '../terrain';
export type Ripple={x:number;z:number;at:number};
const LIFE=2.6,GOLD=new Color('#ffdf9a');
export function ArrivalThings({last,ground}:{last:MutableRefObject<Ripple|null>;ground:Ground}){
 const g=useRef<Group>(null);
 useFrame(()=>{const r=last.current,o=g.current;if(!o)return;const t=r?(performance.now()-r.at)/1000:LIFE;o.visible=Boolean(r)&&t<LIFE;if(!r||!o.visible)return;o.position.set(r.x,ground.height(r.x,r.z)+1.15,r.z);
  o.children.forEach((c,i)=>{const k=Math.max(0,t-i*.28)/LIFE,m=c as Mesh;m.scale.setScalar(.3+k*7);(m.material as MeshBasicMaterial).opacity=k>0?.5*(1-k)**2:0})});
 return<group ref={g} visible={false}>{[0,1,2].map(i=><mesh key={i} rotation={[-Math.PI/2,0,0]}><torusGeometry args={[1,.012,6,64]}/><meshBasicMaterial color={GOLD} transparent opacity={0} depthWrite={false}/></mesh>)}</group>;
}
