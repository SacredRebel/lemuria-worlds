// The standing gates of the fantasy worlds in Living Earth: one hook and one view for all of them, Lyra's own gate included.
// Where they stand and what may pass: ../../game/multiverse/worlds.ts.
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {useFrame} from '@react-three/fiber';
import {useLocation,useNavigate} from 'react-router-dom';
import * as THREE from 'three';
import {accountMarks,rawSave} from '../../game/multiverse/passport';
import {backThrough,GATES,gateFor,gateNear,into,outOf,progressLine,type Gate} from '../../game/multiverse/worlds';
import {LyraGateView,useLyraGate} from './LyraGate';
import type {Ground} from './terrain';
type P={x:number;z:number};
type Back={x:number;z:number;to:P;tabs:boolean;line:string};
export function useWorldGates(o:{scope:string;at:P;walking:boolean;tabs:boolean;save:()=>void}){
 const go=useNavigate(),{state,pathname}=useLocation(),lyra=useLyraGate(o),[back]=useState(()=>backThrough(state)),taken=useRef(false),latest=useRef(o);latest.current=o;
 const [lines,setLines]=useState<Record<string,string>>({}),scope=o.scope;
 useEffect(()=>{let on=true;setLines({});for(const g of GATES)void g.passport().then(p=>{const line=progressLine(g,scope==='guest'?p.marks(rawSave(p,scope)):[...new Set([...p.marks(rawSave(p,scope)),...accountMarks(localStorage,scope,p)])]);if(on)setLines(l=>({...l,[g.id]:line}))}).catch(()=>{/* the gate keeps its first words */});return()=>{on=false}},[scope]);
 const enterLyra=lyra.enter,enter=useCallback((id:string)=>{const g=gateFor(id);if(!g){enterLyra();return}latest.current.save();go(g.path,{state:into(g.id)})},[go,enterLyra]);
 const lyraBack=lyra.takeBack,takeBack=useCallback(():Back|null=>{if(back&&!taken.current){taken.current=true;go(pathname,{replace:true,state:null});return{...outOf(back),tabs:false,line:'Back in Lemuria, from '+back.name.replace(/^The/,'the')+'.'}}return lyraBack()},[back,go,pathname,lyraBack]);
 const here=o.walking?gateNear(o.at):null,ours=Boolean(back)&&!taken.current;
 return{enter,takeBack,coming:ours||lyra.coming,name:ours?'the gate of '+back!.name.replace(/^The /,''):'the gate of Lyra',target:here?{kind:'tide' as const,id:here.id as string,label:'Enter '+here.name.replace(/^The/,'the'),detail:lines[here.id]??here.line}:lyra.target};
}
/** The gates that lead to a world, so that a tide door is never taken for one. */
export const isWorldGate=(id:string)=>id==='lyra'||gateFor(id)!==null;
function build(g:Gate){
 const root=new THREE.Group(),own:{dispose:()=>void}[]=[],keep=<T extends {dispose:()=>void}>(v:T)=>{own.push(v);return v};
 const stone=keep(new THREE.MeshStandardMaterial({color:g.stone,roughness:.8})),lit=keep(new THREE.MeshStandardMaterial({color:g.glow,roughness:.35,metalness:.3,emissive:g.glow,emissiveIntensity:.35}));
 const add=(q:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0,rz=0)=>{const o=new THREE.Mesh(keep(q),m);o.position.set(x,y,z);o.rotation.z=rz;o.castShadow=o.receiveShadow=true;root.add(o);return o};
 add(new THREE.CylinderGeometry(3.1,3.4,.5,g.shape==='stair'?4:28),stone,0,-.12).rotation.y=Math.PI/4;
 if(g.shape==='ring'){
  // White marble and gold: a ring in a ring, twelve lights for twelve gates.
  add(new THREE.TorusGeometry(2.25,.2,14,64),stone,0,2.6);add(new THREE.TorusGeometry(2.5,.06,8,64),lit,0,2.6,.1);
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;add(new THREE.OctahedronGeometry(.13),lit,Math.cos(a)*2.72,2.6+Math.sin(a)*2.72,.05)}
  for(const s of[1,-1]){add(new THREE.CylinderGeometry(.2,.26,1.5,14),stone,s*2.05,.75);add(new THREE.SphereGeometry(.24,16,12),lit,s*2.05,1.62)}
 }else if(g.shape==='bloom'){
  // Two stems that lean together, and caps of every size: the dream's own forest, small enough for a lawn.
  for(const s of[1,-1]){const c=new THREE.CatmullRomCurve3([[2.3,0],[2.65,1.5],[2.2,3.3],[.9,4.75],[0,5.05]].map(([x,y])=>new THREE.Vector3(s*x,y,0)));add(new THREE.TubeGeometry(c,28,.24,10),stone);
   for(const[x,y,r]of[[2.9,1.15,.55],[2.75,2.5,.42],[3.3,.55,.36]] as const){add(new THREE.CylinderGeometry(.08,.12,y,8),stone,s*(x+.25),y/2,.35);const cap=add(new THREE.SphereGeometry(r,20,10,0,Math.PI*2,0,Math.PI/2),lit,s*(x+.25),y-.05,.35);cap.scale.y=.72}}
  const top=add(new THREE.SphereGeometry(1.25,28,12,0,Math.PI*2,0,Math.PI/2),lit,0,4.95);top.scale.y=.6;
 }else{
  // Stepped limestone round an open disc.
  for(const s of[1,-1])for(let i=0;i<4;i++)add(new THREE.BoxGeometry(1.15-.14*i,1.2,1.5-.2*i),stone,s*(2.35-.05*i),.6+1.18*i);
  add(new THREE.BoxGeometry(5.6,.6,1.1),stone,0,5);add(new THREE.BoxGeometry(4.2,.45,.95),stone,0,5.5);add(new THREE.TorusGeometry(.5,.1,8,36),lit,0,5.25,.62);
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;add(new THREE.BoxGeometry(.1,.2,.08),lit,Math.cos(a)*.78,5.25+Math.sin(a)*.5,.6,a)}
 }
 const uniforms={uTime:{value:0},uNear:{value:0},uDeep:{value:new THREE.Color(g.deep)},uGlow:{value:new THREE.Color(g.glow)}},round=g.shape==='ring',w=g.shape==='bloom'?4.1:3.4;
 const skin=new THREE.Mesh(keep(round?new THREE.CircleGeometry(2.08,48):new THREE.PlaneGeometry(w,4.5)),keep(new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uTime,uNear;uniform vec3 uDeep,uGlow;varying vec2 vU;
void main(){vec2 p=vU*2.-1.;float r=length(p),a=atan(p.y,p.x),w=.5+.5*sin(r*9.-uTime*.8+sin(a*${g.shape==='stair'?'8':'5'}.+uTime*.25)*.9);vec3 c=mix(uDeep,uGlow,w*w*(.22+.38*uNear)*(1.-.45*r))+uGlow*exp(-r*r*7.)*(.25+.5*uNear);${round?'float e=1.;':'float e=smoothstep(1.,.86,abs(p.x))*smoothstep(1.,.9,p.y);'}gl_FragColor=vec4(c,.84*e);
#include <colorspace_fragment>
}`})));skin.position.y=round?2.6:2.3;root.add(skin);
 return{root,uniforms,dispose(){for(const d of own)d.dispose()}};
}
function OneGate({g,ground,at,still}:{g:Gate;ground:Ground;at:P;still:boolean}){
 const made=useMemo(()=>build(g),[g]),now=useRef(at);now.current=at;useEffect(()=>()=>made.dispose(),[made]);
 const y=Math.min(...[-3,0,3].map(d=>ground.height(g.x+Math.cos(g.yaw)*d,g.z-Math.sin(g.yaw)*d)));
 useFrame((_,dt)=>{const u=made.uniforms,n=Math.max(0,1-Math.max(0,Math.hypot(g.x-now.current.x,g.z-now.current.z)-3)/14);if(!still)u.uTime.value+=Math.min(dt,.1);u.uNear.value+=(n-u.uNear.value)*.08});
 return <primitive object={made.root} position={[g.x,Number.isFinite(y)?y:0,g.z]} rotation={[0,g.yaw,0]} dispose={null}/>;
}
export function WorldGatesView({ground,at,still=false}:{ground:Ground;at:P;still?:boolean}){
 return<><LyraGateView ground={ground} at={at}/>{GATES.filter(g=>Math.hypot(g.x-at.x,g.z-at.z)<420).map(g=><OneGate key={g.id} g={g} ground={ground} at={at} still={still}/>)}</>;
}
