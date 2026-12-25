import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {OrbitControls} from '@react-three/drei';
import type {ComponentRef} from 'react';
type Point={x:number;z:number};
export function hill(x:number,z:number){const edge=Math.max(0,Math.abs(x)-9,Math.abs(z)-8);return Math.min(4,edge*.32)*(0.62+0.38*Math.sin(x*.54+z*.21)*Math.cos(z*.48))}
export function RegionLandscape({color,sanctuary=false}:{color:string;sanctuary?:boolean}){
 const geometry=useMemo(()=>{const g=new THREE.PlaneGeometry(38,34,44,40);g.rotateX(-Math.PI/2);const p=g.attributes.position;const colors=new Float32Array(p.count*3),base=new THREE.Color(color),ridge=new THREE.Color('#476653'),meadow=new THREE.Color('#a5a267');for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=hill(x,z);p.setY(i,y-.025);const v=base.clone().multiplyScalar(.92+.09*Math.sin(x*.73+z*.36)+.12*y/4);if(sanctuary)v.lerp(y>.8?ridge:meadow,.22+.12*Math.sin(x*.46-z*.67));colors.set([v.r,v.g,v.b],i*3)}g.setAttribute('color',new THREE.BufferAttribute(colors,3));g.computeVertexNormals();return g},[color,sanctuary]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 const trees=useMemo(()=>Array.from({length:28},(_,i)=>{const a=i*2.3999632297;const x=Math.cos(a)*13.8,z=Math.sin(a)*11.7;return {x,z,y:hill(x,z),s:.72+.42*(.5+.5*Math.sin(i*1.71))}}),[]);
 const trunks=useRef<THREE.InstancedMesh>(null),crowns=useRef<THREE.InstancedMesh>(null);
 useEffect(()=>{const temp=new THREE.Object3D();trees.forEach((t,i)=>{temp.position.set(t.x,t.y+t.s*.65,t.z);temp.scale.set(.13*t.s,.9*t.s,.13*t.s);temp.updateMatrix();trunks.current?.setMatrixAt(i,temp.matrix);temp.position.set(t.x,t.y+t.s*1.6,t.z);temp.scale.set(.62*t.s,.92*t.s,.62*t.s);temp.updateMatrix();crowns.current?.setMatrixAt(i,temp.matrix)});if(trunks.current)trunks.current.instanceMatrix.needsUpdate=true;if(crowns.current)crowns.current.instanceMatrix.needsUpdate=true},[trees]);
 return <><mesh geometry={geometry}><meshStandardMaterial vertexColors roughness={.94}/></mesh>{!sanctuary&&<><mesh rotation={[-Math.PI/2,0,0]} position={[0,.012,0]}><circleGeometry args={[1.5,48]}/><meshStandardMaterial color="#b8b6a0" roughness={.88}/></mesh>{[-1,1].map(s=><mesh key={s} rotation={[-Math.PI/2,0,0]} position={[s*3.1,.016,0]}><planeGeometry args={[5.5,.36]}/><meshStandardMaterial color="#bcbda8" roughness={1}/></mesh>)}</>}<instancedMesh ref={trunks} args={[undefined,undefined,trees.length]}><cylinderGeometry args={[.32,.44,1.4,6]}/><meshStandardMaterial color="#6e6653" roughness={1}/></instancedMesh><instancedMesh ref={crowns} args={[undefined,undefined,trees.length]}><icosahedronGeometry args={[1,1]}/><meshStandardMaterial color="#627e6b" roughness={1}/></instancedMesh><mesh position={[0,.12,-13]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[3.2,48]}/><meshStandardMaterial color="#83afb9" roughness={.38} metalness={.12}/></mesh><fog attach="fog" args={sanctuary?['#bacdc4',16,43]:['#a7b9bc',23,58]}/></>
}
/** Camera offset from the explorer's chest point for the immersive entry view. */
export const ENTRY_OFFSET=[1.1,1.2,3.6] as const;
export function JourneyCamera({position,follow,immersive=false}:{position:Point;follow:boolean;immersive?:boolean}){
 const controls=useRef<ComponentRef<typeof OrbitControls>>(null);
 const offset=useRef(new THREE.Vector3());
 const goal=useRef(new THREE.Vector3());
 const framed=useRef(false);
 useFrame(({camera},dt)=>{if(!controls.current)return;const c=controls.current;goal.current.set(follow?position.x:0,follow?(immersive?1.35:.85):0,follow?position.z:0);
  // Entry framing: a close third-person view (about 4 m behind, eye just above head height) from the very first frame, instead of easing in from a distant overview.
  if(!framed.current&&follow&&immersive){framed.current=true;c.target.copy(goal.current);camera.position.set(goal.current.x+ENTRY_OFFSET[0],goal.current.y+ENTRY_OFFSET[1],goal.current.z+ENTRY_OFFSET[2]);c.update();return}offset.current.copy(c.target);c.target.lerp(goal.current,1-Math.exp(-5*dt));offset.current.negate().add(c.target);camera.position.add(offset.current);c.update()});
 return <OrbitControls ref={controls} target={[0,0,0]} enablePan={false} minDistance={immersive?2:2.6} maxDistance={immersive?12:25} maxPolarAngle={Math.PI*.48} enableDamping/>
}
