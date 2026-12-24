// The player's own person in the menu: on the rest screen, in Character and behind Settings. One small scene of its own,
// drawn only while it can be seen; the world behind sleeps meanwhile.
import {Suspense,useRef,useState,type MutableRefObject} from 'react';
import {Canvas,useFrame} from '@react-three/fiber';
import type {Group} from 'three';
import {Character} from '../../avatar-pack/Character';
import type {PilotClip} from '../../avatar-pack/avatar-pilot.mjs';
import {useHigherSelf} from '../../avatar-pack/useHigherSelf';
import {WorldCanvasBoundary} from '../../worlds/seven-worlds/WorldCanvasBoundary';

const calm=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The person stands right of the words, on a phone in the upper half; the camera stays, the person turns. */
function Stand({turn,low,children}:{turn:MutableRefObject<number>;low:boolean;children:React.ReactNode}){
 const g=useRef<Group>(null),at=useRef(turn.current);
 useFrame(({camera,size},dt)=>{at.current+=(turn.current-at.current)*Math.min(1,dt*7);if(g.current)g.current.rotation.y=at.current;
  const phone=size.width<=760,far=phone?low?4.9:4.4:3.75;camera.position.set(0,1.12,far);camera.lookAt(0,phone?.62:.92,0);
  // The picture is wider than the person's place in it: shift the view instead of the person, so nothing bends at the edge.
  const cam=camera as import('three').PerspectiveCamera,x=phone?0:-size.width*(low?.17:.21);cam.setViewOffset(size.width,size.height,x,0,size.width,size.height)});
 return <group ref={g}>{children}</group>;
}
export default function Hero({turn,clip,low}:{turn:MutableRefObject<number>;clip:PilotClip;low:boolean}){
 const {value}=useHigherSelf(),[still]=useState(calm);
 return <div className="nm-hero" aria-hidden="true"><WorldCanvasBoundary>
  <Canvas dpr={[1,1.5]} gl={{powerPreference:'low-power',alpha:true}} camera={{fov:36,position:[0,1.12,3.75]}}>
   <hemisphereLight args={['#fff1d2','#3c5a4c',1.7]}/><directionalLight position={[2.6,4,3.2]} intensity={2.6} color="#ffe2b0"/><directionalLight position={[-3,2.4,-2.5]} intensity={1.5} color="#8fd8cc"/>
   <Suspense fallback={null}><Stand turn={turn} low={low}><Character appearance={value} position={{x:0,z:0}} animated={!still} worldAction={clip}/></Stand></Suspense>
   <mesh rotation={[-Math.PI/2,0,0]} position={[0,.004,0]}><circleGeometry args={[.62,40]}/><meshBasicMaterial color="#04110f" transparent opacity={.42}/></mesh>
  </Canvas></WorldCanvasBoundary></div>;
}
