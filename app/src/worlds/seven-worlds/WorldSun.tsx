import {useRef,type ReactNode} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {shadowRole} from './world-shadows';

// P4 daylight: the world's existing sun now casts soft shadows over a 36 m square that follows the
// explorer (512 px map on phones, 1024 px otherwise). Battery mode keeps the unshadowed sun.
export function WorldSun({p,color,position,intensity,shadows}:{p:{x:number;z:number};color:string;position:[number,number,number];intensity:number;shadows:boolean}){
 const light=useRef<THREE.DirectionalLight>(null);const [x,y,z]=position,len=Math.hypot(x,y,z),dir=[x/len,y/len,z/len];
 const size=typeof window!=='undefined'&&window.innerWidth<640?512:1024;
 useFrame(()=>{const l=light.current;if(!l||!shadows)return;l.position.set(p.x+dir[0]*45,dir[1]*45,p.z+dir[2]*45);l.target.position.set(p.x,0,p.z);l.target.updateMatrixWorld()});
 return shadows
  ?<directionalLight ref={light} color={color} intensity={intensity} castShadow shadow-mapSize-width={size} shadow-mapSize-height={size} shadow-bias={-.0005} shadow-normalBias={.04} shadow-camera-left={-18} shadow-camera-right={18} shadow-camera-top={18} shadow-camera-bottom={-18} shadow-camera-near={5} shadow-camera-far={100}/>
  :<directionalLight color={color} position={position} intensity={intensity}/>;
}
// Applies shadowRole to everything below it, including parts added later (characters, craft details).
export function ShadowRig({enabled,children}:{enabled:boolean;children:ReactNode}){
 const g=useRef<THREE.Group>(null),n=useRef(0);
 useFrame(()=>{if(n.current++%30||!g.current)return;g.current.traverse(o=>{const mesh=o as THREE.Mesh;if(!mesh.isMesh)return;const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];const cast=enabled&&mats.every(m=>shadowRole(m.name).cast);if(mesh.castShadow!==cast)mesh.castShadow=cast;if(mesh.receiveShadow!==enabled)mesh.receiveShadow=enabled})});
 return <group ref={g}>{children}</group>;
}
