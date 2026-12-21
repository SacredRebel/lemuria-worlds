import {useMemo,useRef,type PointerEvent,type ReactNode} from 'react';
import {useFrame} from '@react-three/fiber';
import type {Group} from 'three';
import {cameraClearance} from '../seven-worlds/gallery-camera';
import type {Point,SanctuaryManifest} from './sanctuary';
import {controls,lift,stick} from './explore';

type Controls=ReturnType<typeof controls>;

export function ExploreCamera({p,m,c}:{p:Point;m:SanctuaryManifest;c:Controls}){
 const blockers=useMemo(()=>[...m.colliders,...m.cameraOccluders??[]],[m]);
 useFrame(({camera})=>{
  const x=Math.sin(c.yaw),z=Math.cos(c.yaw);
  const distance=c.first?0:4*cameraClearance(p,{x:4*x,z:4*z},blockers);
  const t=(performance.now()-c.jump)/1000;
  const eye=(c.first?1.55:1.8+distance*.28)-(c.crouch ? .32 : 0)+(c.reduced?0:lift(t)*.65);
  const pitch=c.pitch-(c.first?0:Math.atan2(eye-1.25,distance+2));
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
