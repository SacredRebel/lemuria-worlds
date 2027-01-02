// The standing gate to Lyra in Living Earth, what it says up close, and the walk back out. Position and rules: ../lyra/gate.ts.
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {useFrame} from '@react-three/fiber';
import {useLocation,useNavigate} from 'react-router-dom';
import * as THREE from 'three';
import {backFromLyra,LYRA_GATE,nearGate,outOfGate} from '../lyra/gate';
import {rawSave} from '../../game/multiverse/passport';
import {keysOf,readSave} from '../lyra/journey';
import {LYRA_PASSPORT} from '../lyra/passport';
import type {Ground} from './terrain';
type P={x:number;z:number};
const keysHere=(scope:string)=>keysOf(readSave(rawSave(LYRA_PASSPORT,scope)));
export function useLyraGate(o:{scope:string;at:P;walking:boolean;tabs:boolean;save:()=>void}){
 const go=useNavigate(),{state,pathname}=useLocation(),[back]=useState(()=>backFromLyra(state)),taken=useRef(false),keys=useMemo(()=>keysHere(o.scope),[o.scope]),latest=useRef(o);latest.current=o;
 const enter=useCallback(()=>{latest.current.save();go('/worlds/lyra',{state:{through:{gate:'lyra',tabs:latest.current.tabs}}})},[go]);
 /** The place in front of the gate for someone who has just come out of it, once. */
 const takeBack=useCallback(()=>{if(!back||taken.current)return null;taken.current=true;go(pathname,{replace:true,state:null});return{...outOfGate(),tabs:back.tabs,line:'Back in Lemuria.'+(back.keys?' '+back.keys+' of the seven keys '+(back.keys===1?'is':'are')+' with you.':'')}},[back,go,pathname]);
 const here=o.walking&&nearGate(o.at);
 return{enter,takeBack,coming:Boolean(back)&&!taken.current,target:here?{kind:'tide' as const,id:'lyra',label:'Enter Lyra',detail:keys?keys+' of 7 keys':'A gate that has not opened for a long time'}:null};
}
const GOLD='#e0a94e',STONE='#c9a77c';
export function LyraGateView({ground,at}:{ground:Ground;at:P}){
 const built=useMemo(()=>{
  const root=new THREE.Group(),own:{dispose:()=>void}[]=[],keep=<T extends {dispose:()=>void}>(v:T)=>{own.push(v);return v},stone=keep(new THREE.MeshStandardMaterial({color:STONE,roughness:.85})),gold=keep(new THREE.MeshStandardMaterial({color:GOLD,metalness:.75,roughness:.35,emissive:'#6a3c08',emissiveIntensity:.5})),blue=keep(new THREE.MeshStandardMaterial({color:'#17337a',roughness:.3}));
  const add=(g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0,rz=0)=>{const q=new THREE.Mesh(keep(g),m);q.position.set(x,y,z);q.rotation.z=rz;q.castShadow=q.receiveShadow=true;root.add(q);return q};
  // Two leaning towers, a hollow cornice and a winged disc: the grammar of the capital, small enough for a lawn.
  add(new THREE.BoxGeometry(6.6,.5,2.4),stone,0,-.12);for(const s of[1,-1]){const g=new THREE.CylinderGeometry(.62,.95,4.7,4,1);g.rotateY(Math.PI/4);add(g,stone,s*2.35,2.4,0);for(const y of[.9,2.4,3.9])add(new THREE.BoxGeometry(1.5-.06*y,.16,1.5-.06*y),y===2.4?blue:gold,s*2.35,y,0)}
  add(new THREE.BoxGeometry(6,.55,1.25),stone,0,4.95);add(new THREE.BoxGeometry(6.5,.22,1.6),gold,0,5.32);const disc=add(new THREE.CylinderGeometry(.42,.42,.16,32),gold,0,4.97,.68);disc.rotation.x=Math.PI/2;
  for(const s of[1,-1])for(let i=0;i<4;i++)add(new THREE.BoxGeometry(1.5-.24*i,.09,.08),i%2?blue:gold,s*(1.16-.1*i),5.08-.12*i,.67,s*.06);
  const uniforms={uTime:{value:0},uNear:{value:0}},skin=new THREE.Mesh(keep(new THREE.PlaneGeometry(3.25,4.5)),keep(new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float uTime,uNear;varying vec2 vU;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 p=(vU*2.-1.)*vec2(1.,1.35);float r=length(p),a=atan(p.y,p.x);float arm=pow(.5+.5*sin(a*3.+r*7.-uTime*1.3),2.5);vec3 c=mix(vec3(.03,.05,.22),vec3(.95,.66,.3),arm*(.35+.45*uNear)*(1.-r*.4));vec2 g=vU*vec2(26.,36.);float s=step(.93,h(floor(g)))*smoothstep(.34,.05,length(fract(g)-.5))*(.5+.5*sin(uTime*2.+h(floor(g)+3.)*20.));c+=s*vec3(1.,.93,.8)+vec3(1.,.85,.55)*exp(-r*r*9.)*(.4+.6*uNear);gl_FragColor=vec4(c,.84);
#include <colorspace_fragment>
}`})));skin.position.y=2.4;root.add(skin);
  return{root,uniforms,dispose(){for(const d of own)d.dispose()}}},[]),now=useRef(at);now.current=at;
 useEffect(()=>()=>built.dispose(),[built]);const{x,z,yaw}=LYRA_GATE,y=Math.min(...[-3,0,3].map(d=>ground.height(x+Math.cos(yaw)*d,z-Math.sin(yaw)*d)));
 useFrame(({clock})=>{built.uniforms.uTime.value=clock.elapsedTime;const n=Math.max(0,1-Math.max(0,Math.hypot(x-now.current.x,z-now.current.z)-3)/14);built.uniforms.uNear.value+=(n-built.uniforms.uNear.value)*.08});
 return Math.hypot(x-at.x,z-at.z)<420?<primitive object={built.root} position={[x,Number.isFinite(y)?y:0,z]} rotation={[0,yaw,0]} dispose={null}/>:null;
}
