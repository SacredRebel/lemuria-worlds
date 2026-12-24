// The look layer of Living Earth (brief 161, "use all of them"). Low: only a soft blob shadow under the player, one quad.
// High and Ultra add the finishing pass of ../render/Finish.tsx (occlusion, haze, exposure, glow, film response, edges);
// sky, sunlight and shadows come from ../render/Daylight.tsx. The code is loaded only when it is used.
import {lazy,Suspense,useMemo,useRef,type MutableRefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import {CanvasTexture,CircleGeometry,Quaternion,Vector3,type Mesh} from 'three';
import type {Ground} from '../terrain';
import type {Sim} from '../Play';
import type {Sun} from '../render/Daylight';
import type {Profile} from '../render/profiles';
import {off} from '../render/parts';

const Finish=lazy(()=>import('../render/Finish'));

/** A dark, soft disc that keeps the player on the ground, also on Low where nothing casts shadows. */
function Blob({sim,ground,strength}:{sim:MutableRefObject<Sim>;ground:Ground;strength:number}){
 const ref=useRef<Mesh>(null),up=useMemo(()=>new Vector3(),[]),q=useMemo(()=>new Quaternion(),[]),y=useMemo(()=>new Vector3(0,1,0),[]);
 const map=useMemo(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d')!,r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(0,0,0,.9)');r.addColorStop(.5,'rgba(0,0,0,.5)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new CanvasTexture(c)},[]);
 const disc=useMemo(()=>new CircleGeometry(.7,20).rotateX(-Math.PI/2),[]);
 useFrame(()=>{const m=ref.current,s=sim.current;if(!m)return;const{body:b,inside}=s.walker;m.visible=s.arrived;if(!m.visible)return;
  const floor=inside?b.y:ground.height(b.x,b.z),lift=Math.max(0,b.y-floor),k=Math.max(0,1-lift/2.5);
  const g=inside?{x:0,z:0}:ground.slope(b.x,b.z);up.set(-g.x,1,-g.z).normalize();m.quaternion.copy(q.setFromUnitVectors(y,up));
  m.position.set(b.x,floor+.04,b.z);m.scale.setScalar(.75+.35*k);(m.material as {opacity:number}).opacity=k*strength});
 return<mesh ref={ref} renderOrder={1} frustumCulled={false}><primitive object={disc} attach="geometry"/><meshBasicMaterial map={map} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} fog={false}/></mesh>;
}

export function Look({sim,ground,profile,sun}:{sim:MutableRefObject<Sim>;ground:Ground;profile:Profile;sun:Sun}){
 return<>
  {/* With real sun shadows and occlusion the disc only has to settle the feet. */}
  <Blob sim={sim} ground={ground} strength={profile.physical?.45:.6}/>
  {profile.physical&&!off('finish')&&<Suspense fallback={null}><Finish sun={sun} profile={profile}/></Suspense>}
 </>;
}
