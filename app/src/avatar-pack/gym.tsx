// Gym and training equipment by name, real sizes in metres, standing on the floor at y 0. <Gym name="bench" position={[0,0,1]}/>
// Models in public/assets/gym (scripts/gym/pack.mjs, docs/GYM-ASSETS.md); the rest is built here from simple shapes.
import {Component,Suspense,useMemo,type ReactNode} from 'react';
import {useGLTF} from '@react-three/drei';
import type {ThreeElements} from '@react-three/fiber';
import {MeshStandardMaterial,Quaternion,Vector3} from 'three';

const mat=(color:string,roughness=.85,metalness=0)=>new MeshStandardMaterial({color,roughness,metalness,flatShading:true});
const WOOD=mat('#8a6239'),DARK=mat('#5b3d24'),IRON=mat('#4d5358',.45,.6),BLACK=mat('#26282a',.6),STONE=mat('#8f8c84',.95),BAMBOO=mat('#b59a52',.7),ROPE=mat('#c2a46d',1),MAT=mat('#3f8f84',.95),STRAW=mat('#b9a66b',1),EDGE=mat('#3c4a3a',1),RED=mat('#a8382f'),PAD=mat('#2f3234',.8);
type V3=[number,number,number];
const UP=new Vector3(0,1,0);
const Box=({at,size,m=WOOD,turn}:{at:V3;size:V3;m?:MeshStandardMaterial;turn?:V3})=><mesh castShadow receiveShadow position={at} rotation={turn} material={m}><boxGeometry args={size}/></mesh>;
/** A round bar from a to b. */
export const Rod=({a,b,r=.02,m=WOOD,sides=8}:{a:V3;b:V3;r?:number;m?:MeshStandardMaterial;sides?:number})=>{const{mid,q,long}=useMemo(()=>{const d=new Vector3(...b).sub(new Vector3(...a));return{long:d.length(),mid:new Vector3(...a).addScaledVector(d,.5),q:new Quaternion().setFromUnitVectors(UP,d.clone().normalize())}},[a,b]);return<mesh castShadow position={mid} quaternion={q} material={m}><cylinderGeometry args={[r,r,long,sides]}/></mesh>};
const Ball=({at,r,m,detail=1}:{at:V3;r:number;m:MeshStandardMaterial;detail?:number})=><mesh castShadow position={at} material={m}><icosahedronGeometry args={[r,detail]}/></mesh>;
const Ring=({at,r,tube,m}:{at:V3;r:number;tube:number;m:MeshStandardMaterial})=><mesh castShadow position={at} material={m}><torusGeometry args={[r,tube,6,16]}/></mesh>;
/** Two posts with a top beam, `wide` apart, `tall` high. */
const Frame=({wide,tall,m=WOOD,r=.05}:{wide:number;tall:number;m?:MeshStandardMaterial;r?:number})=><>{[-1,1].map(s=><group key={s}><Rod a={[s*wide/2,0,0]} b={[s*wide/2,tall,0]} r={r} m={m}/><Box at={[s*wide/2,.03,0]} size={[r*3,.06,.7]} m={DARK}/></group>)}<Rod a={[-wide/2-.12,tall,0]} b={[wide/2+.12,tall,0]} r={r*.8} m={m}/></>;

const BUILT:Record<string,()=>ReactNode>={
 barbell:()=><><Rod a={[-.82,0,0]} b={[.82,0,0]} r={.014} m={IRON}/>{[-1,1].map(s=><group key={s}><Rod a={[s*.62,0,0]} b={[s*.66,0,0]} r={.17} m={BLACK} sides={14}/><Rod a={[s*.665,0,0]} b={[s*.7,0,0]} r={.13} m={RED} sides={14}/><Rod a={[s*.705,0,0]} b={[s*.73,0,0]} r={.03} m={IRON}/></group>)}</>,
 'yoga-mat':()=><Box at={[0,.006,0]} size={[.68,.012,1.83]} m={MAT}/>,
 'yoga-block':()=><Box at={[0,.038,0]} size={[.23,.076,.15]} m={BAMBOO}/>,
 'medicine-ball':()=><><Ball at={[0,.17,0]} r={.17} m={PAD} detail={2}/><mesh position={[0,.17,0]} material={RED}><torusGeometry args={[.171,.012,4,24]}/></mesh></>,
 tatami:()=><><Box at={[0,.025,0]} size={[.92,.05,1.82]} m={STRAW}/>{[-1,1].map(s=><Box key={s} at={[s*.445,.027,0]} size={[.05,.05,1.824]} m={EDGE}/>)}</>,
 'pull-up-bar':()=><><Frame wide={1.3} tall={2.32} r={.06}/><Rod a={[-.65,2.2,0]} b={[.65,2.2,0]} r={.018} m={IRON}/></>,
 rings:()=><><Frame wide={1.4} tall={2.7} r={.07}/>{[-1,1].map(s=><group key={s}><Rod a={[s*.25,2.7,0]} b={[s*.25,1.78,0]} r={.008} m={ROPE}/><Ring at={[s*.25,1.67,0]} r={.105} tube={.015} m={WOOD}/></group>)}</>,
 'climbing-rope':()=><><Frame wide={1.2} tall={3.2} r={.07}/><Rod a={[0,3.2,0]} b={[0,.25,0]} r={.022} m={ROPE} sides={6}/>{[.25,1,1.75,2.5].map(y=><Ball key={y} at={[0,y,0]} r={.04} m={ROPE}/>)}</>,
 'squat-rack':()=><>{[-1,1].map(s=><group key={s}><Rod a={[s*.55,0,0]} b={[s*.55,1.75,0]} r={.04} m={IRON} sides={6}/><Box at={[s*.55,.025,.05]} size={[.1,.05,.75]} m={IRON}/><Box at={[s*.55,1.36,.07]} size={[.07,.04,.1]} m={IRON}/><Box at={[s*.55,1.4,.12]} size={[.07,.09,.02]} m={IRON}/></group>)}<Rod a={[-.55,1.72,0]} b={[.55,1.72,0]} r={.025} m={IRON}/></>,
 'weapon-rack':()=><>{[-1,1].map(s=><group key={s}><Box at={[s*.62,.55,0]} size={[.08,1.1,.1]} m={DARK}/><Box at={[s*.62,.035,0]} size={[.1,.07,.5]} m={DARK}/></group>)}{[.28,1].map(y=><Box key={y} at={[0,y,0]} size={[1.34,.07,.09]}/>)}{[-.42,-.21,0,.21,.42].map((x,i)=><Rod key={x} a={[x,.06,.09]} b={[x,1.78+(i%2)*.08,.06]} r={.017} m={i%2?BAMBOO:WOOD}/>)}</>,
 'bamboo-rack':()=><>{[-1,1].map(s=><group key={s}><Rod a={[s*.7,0,-.25]} b={[s*.7,1.3,0]} r={.035} m={BAMBOO}/><Rod a={[s*.7,0,.25]} b={[s*.7,1.3,0]} r={.035} m={BAMBOO}/></group>)}{[.45,.85,1.3].map((y,i)=><Rod key={y} a={[-.85,y,i===2?0:-.14]} b={[.85,y,i===2?0:-.14]} r={.028} m={BAMBOO}/>)}</>,
 'balance-beam':()=><><Box at={[0,.3,0]} size={[.12,.1,2.4]}/>{[-1,1].map(s=><Box key={s} at={[0,.125,s*.95]} size={[.34,.25,.22]} m={STONE}/>)}</>,
 'balance-posts':()=><>{([[-.5,.25,.1],[-.1,.4,-.25],[.25,.55,.15],[.6,.7,-.1],[-.3,.5,.45]]as V3[]).map(([x,h,z])=><group key={x}><Rod a={[x,0,z]} b={[x,h,z]} r={.09} m={DARK} sides={9}/><Rod a={[x,h,z]} b={[x,h+.02,z]} r={.1} m={WOOD} sides={9}/></group>)}</>,
 // stone lock (shi suo) weights and a stone ball
 'stone-weights':()=><>{[[-.35,1],[.05,.8]].map(([x,k])=><group key={x} position={[x,0,0]} scale={k}><Box at={[0,.1,0]} size={[.3,.2,.16]} m={STONE}/>{[-1,1].map(s=><Box key={s} at={[s*.09,.23,0]} size={[.045,.08,.05]} m={STONE}/>)}<Rod a={[-.11,.28,0]} b={[.11,.28,0]} r={.026} m={STONE} sides={6}/></group>)}<Ball at={[.45,.15,0]} r={.15} m={STONE}/></>,
 'wooden-dummy':()=><><Box at={[0,.05,0]} size={[.6,.1,.5]} m={DARK}/><Rod a={[0,.1,0]} b={[0,1.68,0]} r={.11} m={WOOD} sides={12}/>{/* two high arms, one low, one bent leg: toward -z */}{[[-.08,1.38,-.19],[.08,1.3,.19]].map(([x,y,dx])=><Rod key={y} a={[x,y,-.05]} b={[x+dx*.6,y,-.5]} r={.032} m={DARK}/>)}<Rod a={[0,1.02,-.08]} b={[0,.98,-.48]} r={.032} m={DARK}/><Rod a={[0,.68,-.08]} b={[0,.55,-.36]} r={.045} m={DARK}/><Rod a={[0,.55,-.36]} b={[0,.14,-.38]} r={.045} m={DARK}/></>,
 // seat rolls on the rail at y .24; feet plates at z .46..; flywheel ahead
 rower:()=><><Box at={[0,.16,-.15]} size={[.09,.08,1.35]} m={IRON}/><Box at={[0,.07,-.78]} size={[.42,.14,.09]} m={IRON}/><Box at={[0,.07,.55]} size={[.5,.14,.09]} m={IRON}/><Rod a={[-.1,.38,.78]} b={[.1,.38,.78]} r={.24} m={PAD} sides={16}/><Box at={[0,.2,.64]} size={[.1,.18,.3]} m={IRON}/>{[-1,1].map(s=><Box key={s} at={[s*.12,.27,.56]} size={[.13,.26,.03]} m={BLACK} turn={[.6,0,0]}/>)}</>,
 // the post stands to the side, out of the way of fists and eyes
 'bag-stand':()=><><Rod a={[-.8,0,0]} b={[-.8,2.45,0]} r={.07}/><Box at={[-.55,.035,0]} size={[.8,.07,.8]} m={DARK}/><Rod a={[-.8,2.4,0]} b={[.05,2.4,0]} r={.045}/>{/* hangs from the arm so that it can swing */}<group name="bag-swing" position={[0,2.4,0]}><Model file="bag" at={[0,-1.78,0]}/></group></>,
 'gong-set':()=><><Model file="gong"/></>,
};
const FILES=['dumbbell','kettlebell','treadmill','bike','bag','gong','drum','lantern','dummy','bench','bench-rack'];
const url=(file:string)=>`/assets/gym/${file}.glb`;
/** A model the build could not fetch is simply not there. */
class Quiet extends Component<{children:ReactNode},{bad:boolean}>{state={bad:false};static getDerivedStateFromError(){return{bad:true}}render(){return this.state.bad?null:this.props.children}}
const Model=(p:{file:string;at?:V3})=><Quiet><Loaded {...p}/></Quiet>;
function Loaded({file,at}:{file:string;at?:V3}){const{scene}=useGLTF(url(file),false,false),copy=useMemo(()=>{const c=scene.clone(true);c.traverse(o=>{o.castShadow=true});return c},[scene]);return<primitive object={copy} position={at}/>}
export const GYM_PIECES=[...FILES,...Object.keys(BUILT)];
/** One piece by name. */
export function Gym({name,children,...props}:{name:string}&ThreeElements['group']){const built=BUILT[name];return<group {...props}><Suspense fallback={null}>{built?built():FILES.includes(name)?<Model file={name}/>:null}{children}</Suspense></group>}
