// A little life for the courtyard: three figures made from bodies we already ship, a few birds, drifting seeds.
// The figures are scenery. They are labelled, never listed with travellers and never sent to a room.
import {useEffect,useMemo,useRef,useState,type MutableRefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {GLTFLoader,type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {downloadStockAvatar} from '../../avatar-pack/stock-avatars';
import {dyeFor,naturalColors} from '../../avatar-pack/dye';
import {strideSpeed} from '../../avatar-pack/stride';
import type {Collider,Point} from './sanctuary';
import {advance,restingMotion,solidColliders,type Motion} from './courtyard-motion';
import {dice} from './courtyard-land';
import type {Detail} from './CourtyardNature';

type Figure={id:string;body:'ananya'|'aarav';label:string;clip:string;route:readonly Point[];yaw:number;height:number;colors:Partial<typeof naturalColors>};
const figures:readonly Figure[]=[
 {id:'walker',body:'ananya',label:'Courtyard keeper',clip:'idle',route:[{x:4,z:3},{x:1.8,z:4.3},{x:0,z:4.7},{x:-1.8,z:4.3},{x:-4,z:3}],yaw:-1.2,height:1.68,colors:{outfit:'#b0653d'}},
 {id:'still',body:'ananya',label:'Quiet sitter',clip:'meditation',route:[{x:-3.3,z:-1.5}],yaw:.9,height:1.62,colors:{outfit:'#d9c8a0',hair:'#6b4a33'}},
 {id:'pond',body:'aarav',label:'Water keeper',clip:'idle',route:[{x:4.6,z:-1.6}],yaw:2.1,height:1.76,colors:{outfit:'#64794a',hair:'#8b8680'}},
];

function labelTexture(text:string){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=112;const c=canvas.getContext('2d');
 if(c){c.fillStyle='rgba(16,45,40,.86)';c.beginPath();c.roundRect(4,4,504,104,52);c.fill();c.textAlign='center';c.fillStyle='#f7f0df';c.font='600 38px sans-serif';c.fillText(text,256,52);c.font='28px sans-serif';c.fillStyle='#d6be80';c.fillText('Scenery, not a player',256,88)}
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;return t;
}

function Person({figure,gltf,player,solid}:{figure:Figure;gltf:GLTF;player:MutableRefObject<Motion>;solid:{x:number;z:number}}){
 const group=useRef<THREE.Group>(null),label=useRef<THREE.Sprite>(null);
 const [walker]=useState(()=>{const m=restingMotion(figure.route[0]);m.yaw=figure.yaw;return m});
 const plan=useRef({at:0,step:1,wait:4});
 const made=useMemo(()=>{
  const object=clone(gltf.scene);object.updateMatrixWorld(true);// skinned bounds need current bones
  const box=new THREE.Box3().setFromObject(object),k=figure.height/box.getSize(new THREE.Vector3()).y,own:THREE.Material[]=[];
  object.scale.multiplyScalar(k);object.position.y-=box.min.y*k;
  object.traverse(o=>{if(!(o instanceof THREE.Mesh))return;const copy=(m:THREE.Material)=>{const c=m.clone();own.push(c);return c};o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material);o.castShadow=true;o.frustumCulled=false});
  const mixer=new THREE.AnimationMixer(object),find=(name:string)=>{const c=gltf.animations.find(a=>a.name.toLowerCase()===name);return c?mixer.clipAction(c):null};
  const feet:THREE.Bone[]=[];object.traverse(o=>{if(o instanceof THREE.Bone&&/foot$/i.test(o.name))feet.push(o)});
  const walk=find('walk');return {object,mixer,walk,rest:find(figure.clip)??find('idle'),stride:strideSpeed(object,mixer,walk,feet),own,tag:labelTexture(figure.label)};
 },[gltf,figure]);
 useEffect(()=>{
  // Natural colours stay if the colour masks cannot be fetched.
  dyeFor(made.object).then(d=>d.apply({...naturalColors,...figure.colors})).catch(()=>undefined);
  made.rest?.play();if(made.rest)made.rest.time=figure.id.length;
  return()=>{made.mixer.stopAllAction();made.mixer.uncacheRoot(made.object);made.own.forEach(m=>m.dispose());made.tag.dispose();made.object.traverse(o=>{if(o instanceof THREE.SkinnedMesh)o.skeleton.dispose()})};
 },[made,figure]);
 const walking=useRef(false);
 useFrame(({camera},delta)=>{
  const g=group.current,p=player.current,s=plan.current;if(!g)return;const dt=Math.min(delta,.1);
  const near=Math.hypot(p.x-walker.x,p.z-walker.z);let x=0,z=0;
  if(figure.route.length>1){
   const to=figure.route[s.at],dx=to.x-walker.x,dz=to.z-walker.z,d=Math.hypot(dx,dz);
   if(s.wait>0)s.wait-=dt;
   else if(d<.15){if(s.at===0)s.step=1;if(s.at===figure.route.length-1)s.step=-1;if((s.at===0||s.at===figure.route.length-1)&&walking.current)s.wait=7;s.at+=s.step}
   // Lets the player pass instead of pushing through.
   else if(near>1.25||(p.x-walker.x)*dx+(p.z-walker.z)*dz<0){x=dx/d*.5;z=dz/d*.5}
  }
  advance(walker,{x,z,run:false},dt);solid.x=walker.x;solid.z=walker.z;
  g.position.set(walker.x,walker.y,walker.z);g.rotation.y=walker.yaw;
  const move=walker.speed>.12;
  if(move!==walking.current){walking.current=move;const [on,off]=move?[made.walk,made.rest]:[made.rest,made.walk];off?.fadeOut(.25);on?.reset().fadeIn(.25).play()}
  if(move&&made.stride>.2)made.walk?.setEffectiveTimeScale(walker.speed/made.stride);
  made.mixer.update(dt);// Beside the camera the tag shrinks instead of filling the picture.
  if(label.current){label.current.visible=near<3.6;const k=Math.min(1,camera.position.distanceTo(g.position)/4.5);label.current.scale.set(.92*k,.2*k,1)}
 });
 return <group ref={group}><primitive object={made.object} dispose={null}/><sprite ref={label} position={[0,figure.clip==='meditation'?1.25:figure.height+.22,0]} scale={[.92,.2,1]} visible={false}><spriteMaterial map={made.tag} transparent depthWrite={false} toneMapped={false} fog={false}/></sprite></group>;
}

/** Bodies are fetched only after the world is on screen, one at a time, and never on a data-saving connection. */
function People({player,detail}:{player:MutableRefObject<Motion>;detail:Detail}){
 const [bodies,setBodies]=useState<Partial<Record<Figure['body'],GLTF>>>({});
 useEffect(()=>{
  if((navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData)return;
  const stop=new AbortController();
  const timer=setTimeout(async()=>{
   for(const id of detail==='full'?['ananya','aarav'] as const:['ananya'] as const){
    try{const file=await downloadStockAvatar(id,stop.signal);const gltf=await new GLTFLoader().parseAsync(await file.arrayBuffer(),'');if(stop.signal.aborted)return;setBodies(b=>({...b,[id]:gltf}))}
    catch{/* The courtyard is complete without them. */}
   }
  },3500);
  return()=>{clearTimeout(timer);stop.abort()};
 },[detail]);
 const [solids]=useState(()=>figures.map(f=>({kind:'circle' as const,x:f.route[0].x,z:f.route[0].z,r:.24})));
 useEffect(()=>{
  const m=player.current;m.solids=[...solidColliders,...figures.flatMap((f,i)=>bodies[f.body]?[solids[i] as Collider]:[])];
  return()=>{m.solids=undefined};
 },[bodies,player,solids]);
 return <>{figures.map((f,i)=>{const gltf=bodies[f.body];return gltf&&<Person key={f.id} figure={f} gltf={gltf} player={player} solid={solids[i]}/>})}{bodies.ananya&&<mesh position={[-3.3,.012,-1.5]} rotation={[-Math.PI/2,0,0]} receiveShadow><circleGeometry args={[.52,32]}/><meshStandardMaterial color="#b98f5a" roughness={1}/></mesh>}</>;
}

function Birds(){
 const mesh=useRef<THREE.InstancedMesh>(null),time=useMemo(()=>({value:0}),[]);
 const {geometry,material}=useMemo(()=>{
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.3, .06,0,0, 0,0,-.26, -.06,0,0, .3,.02,.07, .62,0,-.1, -.3,.02,.07, -.62,0,-.1],3));
  geometry.setIndex([0,3,1,1,3,2,1,4,2,4,5,2,3,2,6,6,2,7]);
  const material=new THREE.MeshBasicMaterial({color:'#4a4650',side:THREE.DoubleSide});
  material.onBeforeCompile=s=>{s.uniforms.wing=time;s.vertexShader='uniform float wing;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat beat=wing*7.+float(gl_InstanceID)*1.9; transformed.y+=abs(position.x)*sin(beat)*.7*smoothstep(-.4,.5,sin(wing*.5+float(gl_InstanceID)));')};
  return {geometry,material};
 },[time]);
 useEffect(()=>()=>{geometry.dispose();material.dispose()},[geometry,material]);
 const o=useMemo(()=>new THREE.Object3D(),[]);
 useFrame((_,delta)=>{
  time.value+=Math.min(delta,.1);const t=time.value*.085;if(!mesh.current)return;
  for(let i=0;i<7;i++){const a=t-i*.045+(i%2)*.02,r=19+(i%3)*1.4;o.position.set(Math.cos(a)*r,10.5+Math.sin(a*2+i)*.9+(i%2)*.7,-9+Math.sin(a)*r*.7);o.rotation.set(0,Math.atan2(-Math.sin(a),Math.cos(a)*.7),-.18);o.updateMatrix();mesh.current.setMatrixAt(i,o.matrix)}
  mesh.current.instanceMatrix.needsUpdate=true;
 });
 return <instancedMesh ref={mesh} args={[geometry,material,7]} frustumCulled={false}/>;
}

function Seeds({count,calm}:{count:number;calm:boolean}){
 const time=useMemo(()=>({value:0}),[]);
 const {geometry,material}=useMemo(()=>{
  const r=dice(51),geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(Array.from({length:count},()=>[r()*20-10,r()*3.4+.2,r()*18-9]).flat(),3));
  const material=new THREE.PointsMaterial({color:'#ffe9b8',size:.035,transparent:true,opacity:.75,depthWrite:false});
  material.onBeforeCompile=s=>{
   s.uniforms.drift=time;
   s.vertexShader='uniform float drift;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x=mod(position.x+drift*.22+10.,20.)-10.; transformed.y+=sin(drift*.5+position.z*3.)*.25; transformed.z+=sin(drift*.3+position.x*2.)*.4;');
   s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(length(gl_PointCoord-.5)>.5)discard;');
  };
  return {geometry,material};
 },[count,time]);
 useEffect(()=>()=>{geometry.dispose();material.dispose()},[geometry,material]);
 useFrame((_,delta)=>{if(!calm)time.value+=Math.min(delta,.1)});
 return <points geometry={geometry} material={material} frustumCulled={false}/>;
}

export function CourtyardLife({player,detail,calm}:{player:MutableRefObject<Motion>;detail:Detail;calm:boolean}){
 if(detail==='saver')return null;
 return <><People player={player} detail={detail}/>{!calm&&<Birds/>}<Seeds count={detail==='full'?90:40} calm={calm}/></>;
}
