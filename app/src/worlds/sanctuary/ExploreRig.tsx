import {useEffect,useMemo,useRef,type MutableRefObject,type PointerEvent,type ReactNode} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Vector3,type Group,type PerspectiveCamera} from 'three';
import {cameraClearance} from '../seven-worlds/gallery-camera';
import type {Point,SanctuaryManifest} from './sanctuary';
import {controls,lift,stick} from './explore';

type Controls=ReturnType<typeof controls>;

/** The village from above: opens high up, looking the way the walking view looked, and tells where it looks so that forward can follow it. */
export function FromAbove({to}:{to:MutableRefObject<number>}){
 const d=useRef(new Vector3()),camera=useThree(s=>s.camera);
 useEffect(()=>{camera.getWorldDirection(d.current);const flat=Math.hypot(d.current.x,d.current.z)||1;camera.position.set(-d.current.x/flat*34,30,-d.current.z/flat*34)},[camera]);
 useFrame(({camera})=>{camera.getWorldDirection(d.current);to.current=Math.atan2(-d.current.x,-d.current.z)});
 return null;
}

/** `at` is where the body is drawn, every frame; `p` only until it is drawn for the first time. */
export function ExploreCamera({p:start,at,m,c}:{p:Point;at:MutableRefObject<Point|null>;m:SanctuaryManifest;c:Controls}){
 const room=useRef(-1);
 const blockers=useMemo(()=>[...m.colliders,...m.cameraOccluders??[]],[m]);
 // Where trees or walls hold the camera close, a wider lens gives an upright phone the room it has no width for.
 const lens=useThree(s=>s.camera) as PerspectiveCamera,upright=useThree(s=>s.size.width<s.size.height);
 useEffect(()=>{const was=lens.fov;lens.fov=upright?72:was;lens.updateProjectionMatrix();return()=>{lens.fov=was;lens.updateProjectionMatrix()}},[lens,upright]);
 useFrame(({camera},delta)=>{
  const p=at.current??start,dt=Math.min(delta,.1),back=upright?5:4;// an upright phone is narrow: further back, so the land shows beside the body
  const x=Math.sin(c.yaw),z=Math.cos(c.yaw);
  // Nearer quickly but never in a jump when something stands in between, back again slowly.
  const free=c.first?0:back*cameraClearance(p,{x:back*x,z:back*z},blockers),was=room.current;
  room.current=c.first||was<0?free:Math.max(was+(free-was)*(1-Math.exp(-(free<was?16:3)*dt)),was-6*dt);
  const distance=room.current;
  const t=(performance.now()-c.jump)/1000;
  // Never into the head: with a wall or a pillar right behind, the camera rises and looks over the player.
  const over=c.first?0:Math.max(0,1.7-distance)*1.1;
  const eye=(c.first?1.55:1.8+distance*.28)-(c.crouch ? .32 : 0)+(c.reduced?0:lift(t)*.65);
  const pitch=c.pitch-(c.first?0:Math.atan2(eye-1.25,distance+2)+over*.12);
  camera.position.set(p.x+x*distance,eye+over,p.z+z*distance);
  camera.lookAt(camera.position.x-x,eye+over+Math.tan(pitch),camera.position.z-z);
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
  q.position.y=lift(t);
 });
 return <group ref={body}>{children}</group>;
}

export function Stick({label,change}:{label:string;change:(v:Point)=>void}){
 const active=useRef<number|null>(null);
 const move=(e:PointerEvent<HTMLDivElement>)=>{
  if(active.current!==e.pointerId)return;
  const b=e.currentTarget.getBoundingClientRect();
  const v=stick((e.clientX-b.left)/b.width*2-1,(e.clientY-b.top)/b.height*2-1);
  e.currentTarget.style.setProperty('--dx',v.x*22+'px');
  e.currentTarget.style.setProperty('--dz',v.z*22+'px');
  change(v);
 };
 return <div role="group" aria-label={label+' stick'} className="grid place-items-center w-20 h-20 touch-none select-none rounded-full bg-black/60 text-white border border-white/60"
  onPointerDown={e=>{if(active.current!==null)return;active.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);move(e)}}
  onPointerMove={move} onLostPointerCapture={e=>{
   if(active.current!==e.pointerId)return;
   active.current=null;change(stick());e.currentTarget.removeAttribute('style');
  }}>
  <span style={{transform:'translate(var(--dx,0),var(--dz,0))'}}>{label}</span>
 </div>;
}
