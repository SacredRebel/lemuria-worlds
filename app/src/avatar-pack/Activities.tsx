// Everything people can do, to look at on the player's own person, with a simple tool in the hands. Opened by /avatar?activities (&act=id).
import {Suspense,useEffect,useMemo,useRef,useState,type MutableRefObject} from 'react';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {OrbitControls} from '@react-three/drei';
import {Group,Vector3,type Object3D} from 'three';
import {createMover} from '../movement/index.mjs';
import {AT} from '../movement/bones.mjs';
import {Track} from '../movement/track.mjs';
import {unpack} from '../movement/move-file.mjs';
import {ACTS,type Act} from './acts';
import {armsOf,holdTool,makeTool,type Arms} from './held-tool';
import {PersonBody} from './person-body';
import type {PersonLook} from './people';

const GROUPS=[...new Set(ACTS.map(a=>a.group))];
const files=new Map<string,Promise<unknown>>();
const file=(n:string)=>{let p=files.get(n);if(!p){p=fetch('/assets/moves/acts/'+n+'.move').then(r=>{if(!r.ok)throw Error('Move not found: '+n);return r.arrayBuffer()}).then(b=>unpack(b));p.catch(()=>files.delete(n));files.set(n,p)}return p};
function Person({look,act}:{look:PersonLook;act:MutableRefObject<Act>}){
 const holder=useRef<Group>(null),tool=useRef<Group>(null),other=useRef<Group>(null),body=useRef<PersonBody|null>(null),seen=useRef(''),arms=useRef<Arms|null>(null),m=useMemo(()=>createMover(),[]),v=useMemo(()=>[0,1,2,3,4].map(()=>new Vector3()),[]),still=useRef(false),view=useThree(s=>s.controls) as unknown as {target:Vector3;object:Object3D}|null;
 useEffect(()=>{let on=true;void PersonBody.make(look,true,['idle'],true).then(b=>{if(!on){b.dispose();return}body.current=b;arms.current=null;b.setDetail('near');holder.current?.add(b.group);seen.current=''});return()=>{on=false;body.current?.dispose();body.current=null}},[look.id]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{body.current?.wear(look);seen.current=''},[look]);
 const step=(dt:number)=>{const b=body.current,k=b?.kit,a=act.current;if(!b||!k)return;
  if(seen.current!==a.id){seen.current=a.id;const go=(n:string)=>{if(seen.current===a.id&&body.current?.kit===k)k.play(n,{hold:true})};if(a.kit)void k.moves.need(a.kit).then(()=>go(a.kit!));else void file(a.file!).then(f=>{if(!k.body.own.has(a.id)){const t=new Track(f,k.rig);k.body.own.set(a.id,Object.create(t,{name:{value:a.id}}))}go(a.id)}).catch((e:Error)=>console.warn(e.message))}
  const now=k.body.act;if(now&&!now.t.loop&&k.body.time>now.t.seconds+.5)k.body.time=0;
  b.update(dt,{mover:m,speed:0,planted:true,ground:()=>0});b.group.updateMatrixWorld(true);
  // the camera goes along with whoever leaves the middle
  if(view){(k.rig.bones as Object3D[])[AT.Hips].getWorldPosition(v[0]);for(const x of['x','z'] as const){const go=(v[0][x]-view.target[x])*(1-Math.exp(-dt*5));view.target[x]+=go;view.object.position[x]+=go}const up=(Math.max(.9,v[0].y-.1)-view.target.y)*(1-Math.exp(-dt*6));view.target.y+=up;view.object.position.y+=up}
  const T=tool.current,O=other.current;if(!T||!O)return;T.visible=!!a.tool;O.visible=false;if(!a.tool)return;arms.current??=armsOf(b.group);if(arms.current)holdTool(a.tool,arms.current,T,O)};
 useEffect(()=>{(window as {__acts?:object}).__acts={ready:()=>!!body.current,on:()=>body.current?.kit?.body.acting,set:(id:string)=>{act.current=ACTS.find(a=>a.id===id)!},hold:(on:boolean)=>{still.current=on},step,long:()=>body.current?.kit?.body.act?.t.seconds}});
 useFrame((_,delta)=>{if(!still.current)step(Math.min(delta,.1))});
 return<><group ref={holder}/><Held act={act} one={tool} two={other}/></>;
}
const Tool=({kind}:{kind:string})=>{const o=useMemo(()=>makeTool(kind),[kind]);return <primitive object={o}/>};
function Held({act,one,two}:{act:MutableRefObject<Act>;one:MutableRefObject<Group|null>;two:MutableRefObject<Group|null>}){
 const[kind,setKind]=useState(act.current.tool);useFrame(()=>{if(act.current.tool!==kind)setKind(act.current.tool)});
 return<><group ref={one} visible={false}>{kind&&<Tool kind={kind}/>}</group><group ref={two} visible={false}>{kind&&<Tool kind={kind}/>}</group></>;
}

export default function Activities({look}:{look:PersonLook}){
 const[id,setId]=useState(()=>{const q=new URLSearchParams(window.location.search).get('act');return ACTS.some(a=>a.id===q)?q!:'dig'}),row=ACTS.find(a=>a.id===id)!,act=useRef(row);
 return<section aria-label="Activities" className="space-y-3" data-testid="activities">
  <div className="relative h-[60dvh] min-h-[320px] overflow-hidden rounded-2xl border bg-[#dfe5e0]">
   <Canvas shadows dpr={[1,1.5]} camera={{position:[2.1,1.5,2.9],fov:40}}><color attach="background" args={['#dfe5e0']}/><hemisphereLight args={['#fff7e6','#6b5a3c',.95]}/><directionalLight position={[3,5,3]} intensity={2.1} castShadow shadow-mapSize={[1024,1024]} shadow-bias={-.0004}/><mesh rotation={[-Math.PI/2,0,0]} receiveShadow><circleGeometry args={[6,64]}/><meshStandardMaterial color="#c9bd9b"/></mesh>
    <Suspense fallback={null}><Person look={look} act={act}/></Suspense><OrbitControls makeDefault target={[0,.9,0]} minDistance={1.4} maxDistance={9} enablePan={false}/></Canvas>
   <b className="absolute left-3 top-3 rounded-lg bg-stone-900/65 px-3 py-2 text-sm text-white" role="status">{row.name}</b>
  </div>
  {GROUPS.map(g=><div key={g} role="group" aria-label={g} className="flex flex-wrap items-center gap-1.5"><b className="w-full text-sm">{g}</b>{ACTS.filter(a=>a.group===g).map(a=><button key={a.id} type="button" aria-pressed={a.id===id} onClick={()=>{setId(a.id);act.current=a}} className="min-h-10 rounded-lg border px-3 text-sm aria-pressed:bg-stone-800 aria-pressed:text-white">{a.name}</button>)}</div>)}
 </section>;
}
