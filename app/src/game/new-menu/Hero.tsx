// The player's own person in the menu: on the rest screen, in Character and behind Settings. One small scene of its own,
// drawn only while it can be seen; the world behind sleeps meanwhile.
import {Suspense,useEffect,useMemo,useRef,useState,type MutableRefObject} from 'react';
import {Canvas,useFrame} from '@react-three/fiber';
import {CanvasTexture,SRGBColorSpace,type Group,type Mesh,type MeshBasicMaterial} from 'three';
import {Character} from '../../avatar-pack/Character';
import type {PilotClip} from '../../avatar-pack/avatar-pilot.mjs';
import {useHigherSelf} from '../../avatar-pack/useHigherSelf';
import {ring} from '../../menu/geometry.mjs';
import {WorldCanvasBoundary} from '../../worlds/seven-worlds/WorldCanvasBoundary';

const calm=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The person stands right of the words, on a phone in the upper half; the camera stays, the person turns. */
function Stand({turn,low,beside,children}:{turn:MutableRefObject<number>;low:boolean;beside:boolean;children:React.ReactNode}){
 const g=useRef<Group>(null),at=useRef(turn.current);
 useFrame(({camera,size},dt)=>{at.current+=(turn.current-at.current)*Math.min(1,dt*7);if(g.current)g.current.rotation.y=at.current;
  const side=size.height<=500&&size.width>size.height,phone=size.width<=760&&!side,far=phone?low?4.9:4.4:beside?4.9:3.75;camera.position.set(0,1.12,far);camera.lookAt(0,phone?.62:.92,0);
  // The picture is wider than the person's place in it: shift the view instead of the person, so nothing bends at the edge.
  const cam=camera as import('three').PerspectiveCamera,x=phone?0:beside?size.width*(side?.16:.27):-size.width*(side?low?.24:.36:low?.17:.21);cam.setViewOffset(size.width,size.height,x,!phone&&beside?-size.height*.08:0,size.width,size.height)});
 return <group ref={g}>{children}</group>;
}
type Circle=(x:number,y:number,r:number,width?:number)=>void;
/** Golden circles, drawn once into a picture; 124 units wide, the middle at 0. */
function golden(size:number,draw:(circle:Circle)=>void){
 const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d')!;x.translate(size/2,size/2);x.scale(size/124,size/124);x.strokeStyle='#ecd08f';
 draw((a,b,r,w=.26)=>{x.lineWidth=w;x.beginPath();x.arc(a,b,r,0,Math.PI*2);x.stroke()});
 const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;t.anisotropy=8;return t;
}
/** The flower of life behind the person and the seal under the feet, the same as on the map (twin/menu-stage.mjs there): they
 * fade in once and turn slowly, against each other. Behind Settings only the seal stays. */
function Geometry({flower,still}:{flower:boolean;still:boolean}){
 const pictures=useMemo(()=>({
  halo:golden(1024,c=>{const r=16;for(const[a,b]of[[0,0],...ring(6,0,r),...ring(6,0,2*r),...ring(6,0,r*Math.sqrt(3),Math.PI/6)])c(a,b,r);c(0,0,3*r);c(0,0,3.14*r)}),
  rim:golden(1024,c=>{c(0,0,57);for(const[a,b]of ring(12,0,57))c(a,b,1.7)}),
  seal:golden(512,c=>{c(0,0,58,.7);c(0,0,52,.7);for(const[a,b]of[[0,0],...ring(6,0,26)])c(a,b,26,.7)})}),[]);
 useEffect(()=>()=>{for(const t of Object.values(pictures))t.dispose()},[pictures]);
 const halo=useRef<Mesh>(null),rim=useRef<Mesh>(null),seal=useRef<Mesh>(null),shown=useRef(still?1:0),there=useRef(0);
 useFrame((_,dt)=>{const step=Math.min(dt,.1);shown.current=Math.min(1,shown.current+step/1.1);there.current+=((flower?1:0)-there.current)*(still?1:Math.min(1,step*5));
  for(const[m,k]of[[halo.current,1],[rim.current,-.7]]as const)if(m){if(!still)m.rotation.z+=step*k*.02;const o=(m.material as MeshBasicMaterial).opacity=.85*shown.current*there.current;m.visible=o>.01}
  if(seal.current)(seal.current.material as MeshBasicMaterial).opacity=.9*shown.current});
 return <>{([[halo,pictures.halo],[rim,pictures.rim]]as const).map(([ref,map],i)=><mesh key={i} ref={ref} position={[0,1,-.75]} renderOrder={-1}><planeGeometry args={[2.62,2.62]}/><meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} opacity={0}/></mesh>)}
  <mesh ref={seal} rotation={[-Math.PI/2,0,0]} position={[0,.008,0]}><planeGeometry args={[1.5,1.5]}/><meshBasicMaterial map={pictures.seal} transparent depthWrite={false} toneMapped={false} opacity={0}/></mesh></>;
}
/** Nothing in this picture can be pressed. Listening for it would also fail when the menu is closed before the picture is ready. */
const untouched=()=>({enabled:false,priority:0});
/** `beside`: at rest the person stands at the left, under the name of the game, and the signs keep the right. */
export default function Hero({shown=true,turn,clip,act=null,low,beside=false,flower=true}:{/** Made, but not looked at: it neither draws nor covers anything. */shown?:boolean;beside?:boolean;turn:MutableRefObject<number>;clip:PilotClip;/** An activity to look at (avatar-pack/acts.ts). */act?:string|null;low:boolean;flower?:boolean}){
 const {value}=useHigherSelf(),[still]=useState(calm);
 return <div className="nm-hero" aria-hidden="true" data-shown={shown||undefined}><WorldCanvasBoundary>
  <Canvas frameloop={shown?'always':'never'} dpr={[1,1.5]} events={untouched} gl={{powerPreference:'low-power',alpha:true}} camera={{fov:36,position:[0,1.12,3.75]}}>
   <hemisphereLight args={['#fff1d2','#3c5a4c',1.7]}/><directionalLight position={[2.6,4,3.2]} intensity={2.6} color="#ffe2b0"/><directionalLight position={[-3,2.4,-2.5]} intensity={1.5} color="#8fd8cc"/>
   <Suspense fallback={null}><Stand turn={turn} low={low} beside={beside}><Character appearance={value} position={{x:0,z:0}} animated={!still&&shown} worldAction={clip} preview={act}/></Stand></Suspense>
   <Geometry flower={flower} still={still}/>
   <mesh rotation={[-Math.PI/2,0,0]} position={[0,.004,0]}><circleGeometry args={[.62,40]}/><meshBasicMaterial color="#04110f" transparent opacity={.42}/></mesh>
  </Canvas></WorldCanvasBoundary></div>;
}
