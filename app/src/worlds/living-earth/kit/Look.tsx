// The look layer of Living Earth (brief 161, "use all of them"). Low: only a soft blob shadow under the player, one quad.
// High adds, on top of Mark's sky, fog and sun: a light environment for the shiny models, soft (PCSS) sun shadows and
// a post-processing pass (bloom on the brightest things only, tone mapping, a gentle grade, a light vignette, SMAA).
// No SSAO: Paul's PC has no graphics card. The post-processing code is loaded only when High is on.
import {lazy,Suspense,useMemo,useRef,type MutableRefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import {Environment,Lightformer,SoftShadows} from '@react-three/drei';
import {BackSide,CanvasTexture,CircleGeometry,Quaternion,Vector3,type Mesh} from 'three';
import type {Ground} from '../terrain';
import type {Sim} from '../Play';

const Post=lazy(async()=>{
 const [{EffectComposer,Bloom,ToneMapping,HueSaturation,BrightnessContrast,Vignette,SMAA},{ToneMappingMode}]=await Promise.all([import('@react-three/postprocessing'),import('postprocessing')]);
 // multisampling 0: SMAA does the edges for far less than 8x MSAA on the composer's buffers.
 return{default:()=><EffectComposer multisampling={0} enableNormalPass={false}>
  <Bloom mipmapBlur luminanceThreshold={.92} luminanceSmoothing={.12} intensity={.45} radius={.7}/>
  <ToneMapping mode={ToneMappingMode.ACES_FILMIC}/>
  <HueSaturation saturation={.1}/>
  <BrightnessContrast brightness={-.04} contrast={.12}/>
  <Vignette offset={.32} darkness={.42}/>
  <SMAA/>
 </EffectComposer>};
});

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

/** `flat`: the picture goes to a headset, which post-processing cannot draw for. */
export function Look({sim,ground,high,flat=false}:{sim:MutableRefObject<Sim>;ground:Ground;high:boolean;flat?:boolean}){
 return<>
  {/* High blends in linear light inside the composer, where the same disc reads much fainter. */}
  <Blob sim={sim} ground={ground} strength={high?1:.6}/>
  {high&&<>
   {/* Drawn once into a small cube map from code: sky above, warm earth below, a sun; nothing is downloaded. */}
   <Environment frames={1} resolution={64} background={false} environmentIntensity={.45}>
    <mesh scale={50}><sphereGeometry args={[1,16,8]}/><meshBasicMaterial color="#a9c6d9" side={BackSide}/></mesh>
    <Lightformer form="rect" color="#a08a62" intensity={.8} scale={[100,100,1]} position={[0,-20,0]} rotation={[-Math.PI/2,0,0]}/>
    <Lightformer form="circle" color="#fff1d2" intensity={6} scale={10} position={[20,30,10]} target={[0,0,0]}/>
   </Environment>
   <SoftShadows size={18} samples={8} focus={.4}/>
   {!flat&&<Suspense fallback={null}><Post/></Suspense>}
  </>}
 </>;
}
