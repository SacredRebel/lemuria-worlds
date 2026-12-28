import {useEffect,useMemo,useRef,type MutableRefObject,type ReactNode} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Vector3,type Group,type PerspectiveCamera} from 'three';
import {armRise,armRoom,newArm} from '../seven-worlds/gallery-camera';
import type {Collider,Point,SanctuaryManifest} from './sanctuary';
import {controls,lift} from './explore';

type Controls=ReturnType<typeof controls>;

/** The village from above: opens high up, looking the way the walking view looked, and tells where it looks so that forward can follow it. */
export function FromAbove({to}:{to:MutableRefObject<number>}){
 const d=useRef(new Vector3()),camera=useThree(s=>s.camera);
 useEffect(()=>{camera.getWorldDirection(d.current);const flat=Math.hypot(d.current.x,d.current.z)||1;camera.position.set(-d.current.x/flat*34,30,-d.current.z/flat*34)},[camera]);
 useFrame(({camera})=>{camera.getWorldDirection(d.current);to.current=Math.atan2(-d.current.x,-d.current.z)});
 return null;
}

/** How high the camera may stand in the village: it goes under the beam and the roundel of the arrival gate, low enough to see the walker beneath them, and stays below the temple's ceiling, never through them. */
const underRoof=(x:number,z:number)=>Math.min(Math.abs(x)<3.5?2.4+Math.max(0,Math.abs(z-24)-.55)*.2:Infinity,Math.hypot(x,z+13)<8.2?3.02:Infinity);

/** Benches, garden beds, basins and the pond are lower than the camera: it looks over them instead of coming close. The land plan knows them by their size only. */
const LOW=['1.1','0.88','5.35','2.5x3.1','0.55x2.3','2.75x0.65','3.45x0.75'],low=(c:Collider)=>LOW.includes(c.kind==='circle'?String(+c.r.toFixed(2)):`${+c.w.toFixed(2)}x${+c.d.toFixed(2)}`);

/** `at` is where the body is drawn, every frame; `p` only until it is drawn for the first time. */
export function ExploreCamera({p:start,at,m,c}:{p:Point;at:MutableRefObject<Point|null>;m:SanctuaryManifest;c:Controls}){
 const arm=useRef(newArm());
 const blockers=useMemo(()=>[...m.colliders.filter(c=>!low(c)),...m.cameraOccluders??[]],[m]);
 // Where trees or walls hold the camera close, a wider lens gives an upright phone the room it has no width for.
 const lens=useThree(s=>s.camera) as PerspectiveCamera,upright=useThree(s=>s.size.width<s.size.height);
 useEffect(()=>{const was=lens.fov;lens.fov=upright?72:was;lens.updateProjectionMatrix();return()=>{lens.fov=was;lens.updateProjectionMatrix()}},[lens,upright]);
 useFrame(({camera},delta)=>{
  const p=at.current??start,dt=Math.min(delta,.1),back=upright?5:4;// an upright phone is narrow: further back, so the land shows beside the body
  const x=Math.sin(c.yaw),z=Math.cos(c.yaw);
  const distance=c.first?0:back*armRoom(arm.current,p,{x:back*x,z:back*z},blockers,dt);
  if(c.first)arm.current=newArm();
  const t=(performance.now()-c.jump)/1000;
  const high=(c.first?1.55:1.8+distance*.28+armRise(distance))-(c.crouch ? .32 : 0)+(c.reduced?0:c.high===null?lift(t)*.65:c.high*.65);
  const eye=c.first?high:Math.min(high,underRoof(p.x+x*distance,p.z+z*distance));
  const pitch=c.pitch-(c.first?0:Math.atan2(eye-1.25,distance+2-armRise(distance)*.9));
  camera.position.set(p.x+x*distance,eye,p.z+z*distance);
  camera.lookAt(camera.position.x-x,eye+Math.tan(pitch),camera.position.z-z);
 });
 return null;
}

export function ExplorerBody({c,children}:{c:Controls|null;children:ReactNode}){
 const body=useRef<Group>(null);
 useFrame(()=>{
  if(!body.current)return;
  const q=body.current;
  q.visible=!c?.first;
  const t=c?(performance.now()-c.jump)/1000:Infinity;
  q.position.y=c&&c.high!==null?0:lift(t);
 });
 return <group ref={body}>{children}</group>;
}
