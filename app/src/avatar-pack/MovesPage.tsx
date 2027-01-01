// Every move of the library, to look at: all people of the wardrobe, and the animals' own skeletons. A world may use what is marked good;
// what is marked otherwise is shown here too, with the reason, so that it can be judged again. Opened by /avatar?moves (&move=name).
import {Suspense,useEffect,useMemo,useRef,useState,type MutableRefObject} from 'react';
import {Canvas,useFrame} from '@react-three/fiber';
import {OrbitControls} from '@react-three/drei';
import {AnimationMixer,Box3,CapsuleGeometry,Group,Mesh,MeshStandardMaterial,Quaternion,Vector3,type Object3D} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {ANIMALS,animalFile,createMover,LIBRARY,type Line} from '../movement/index.mjs';
import {PersonBody} from './person-body';
import type {PersonLook} from './people';

const FROM={R:['Microsoft Rocketbox','MIT'],M:['Mesh2Motion','CC0'],Q:['Quaternius','CC0']} as const;
const GROUPS=[...new Set(Object.values(LIBRARY).map(l=>l.group))];
type Way={name:string;speed:number;paused:boolean;mirror:boolean;id:number};

function Person({look,way,onTime}:{look:PersonLook;way:MutableRefObject<Way>;onTime:(at:number,long:number,ready:boolean)=>void}){
 const holder=useRef<Group>(null),body=useRef<PersonBody|null>(null),seen=useRef(-1),m=useMemo(()=>createMover(),[]),told=useRef(0);
 useEffect(()=>{let on=true;void PersonBody.make(look,true,['idle'],true).then(b=>{if(!on){b.dispose();return}body.current=b;b.setDetail('near');holder.current?.add(b.group);seen.current=-1});return()=>{on=false;body.current?.dispose();body.current=null}},[look.id]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{body.current?.wear(look);seen.current=-1},[look]);
 useFrame((_,delta)=>{const b=body.current,w=way.current,k=b?.kit;if(!b||!k)return;const dt=Math.min(delta,.1);
  if(seen.current!==w.id){seen.current=w.id;k.play(w.name,{speed:w.speed,mirror:w.mirror,hold:true})}
  const act=k.body.act;if(act&&act.t.name===w.name){act.speed=w.paused?0:w.speed;act.hold=true;if(!act.t.loop&&k.body.time>act.t.seconds+.6)k.body.time=0}
  // A climb hangs in the air: the feet of the others stand on the floor.
  b.update(dt,{mover:m,speed:0,planted:true,ground:()=>0});told.current+=dt;if(told.current>.1){told.current=0;onTime(Math.min(k.body.time,act?.t.seconds??0),act?.t.seconds??0,!!act&&act.t.name===w.name)}});
 return<group ref={holder}/>;
}
/** An animal's skeleton, drawn as sticks: the files bring bones and moves, no body. */
function Animal({animal,way,onTime}:{animal:string;way:MutableRefObject<Way>;onTime:(at:number,long:number,ready:boolean)=>void}){
 const holder=useRef<Group>(null),now=useRef<{mixer:AnimationMixer;long:number;sticks:[Mesh,Object3D,Object3D][];root:Object3D;id:number;time:number}|null>(null),asked=useRef(-1),told=useRef(0);
 const look=useMemo(()=>({m:new MeshStandardMaterial({color:'#8d6c46',roughness:.8}),a:new Vector3(),b:new Vector3(),q:new Quaternion(),up:new Vector3(0,1,0)}),[]);
 useEffect(()=>()=>{now.current?.mixer.stopAllAction();now.current?.sticks.forEach(s=>s[0].geometry.dispose());holder.current?.clear();now.current=null;asked.current=-1},[animal]);
 useFrame((_,delta)=>{const w=way.current;if(asked.current!==w.id){const id=asked.current=w.id;void new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(animalFile(animal,w.name)).then(g=>{if(asked.current!==id||!holder.current)return;now.current?.sticks.forEach(s=>s[0].geometry.dispose());holder.current.clear();const root=g.scene,mixer=new AnimationMixer(root),clip=g.animations[0];mixer.clipAction(clip).play();mixer.update(0);root.updateMatrixWorld(true);
   // A dragon is six metres long: the big ones are shown smaller, and those that swim are lifted off the floor.
   const box=new Box3();root.traverse(o=>{if((o as {isBone?:boolean}).isBone)box.expandByPoint(o.getWorldPosition(look.a))});const wide=box.getSize(look.b),fit=Math.min(1,2.4/Math.max(wide.x,wide.y,wide.z));root.scale.setScalar(fit);root.position.set(-(box.min.x+box.max.x)/2*fit,Math.max(0,-box.min.y)*fit,-(box.min.z+box.max.z)/2*fit);
   /* the bone called root only marks the ground under the animal: no wood for it */const sticks:[Mesh,Object3D,Object3D][]=[];root.traverse(o=>{if((o as {isBone?:boolean}).isBone&&o.name!=='root')for(const c of o.children)if((c as {isBone?:boolean}).isBone){const s=new Mesh(new CapsuleGeometry(.5,1,3,8),look.m);s.castShadow=true;sticks.push([s,o,c]);holder.current!.add(s)}});holder.current.add(root);now.current={mixer,long:clip.duration,sticks,root,id,time:0}},(e:Error)=>console.warn('A move could not be shown: '+e.message))}
  const n=now.current;if(!n)return;const dt=w.paused?0:Math.min(delta,.1)*w.speed;n.time+=dt;n.mixer.update(dt);n.root.updateMatrixWorld(true);
  for(const[s,a,b]of n.sticks){a.getWorldPosition(look.a);b.getWorldPosition(look.b);const l=look.a.distanceTo(look.b);s.visible=l>.004;s.position.copy(look.a).add(look.b).multiplyScalar(.5);s.quaternion.copy(look.q.setFromUnitVectors(look.up,look.b.sub(look.a).normalize()));const r=Math.min(.09,l*.22);s.scale.set(r*2,l/2,r*2)}
  told.current+=delta;if(told.current>.1){told.current=0;onTime(n.time%n.long,n.long,n.id===w.id)}});
 return<group ref={holder}/>;
}

export default function MovesPage({look}:{look:PersonLook}){
 const q=useMemo(()=>new URLSearchParams(window.location.search),[]),[who,setWho]=useState<string>(q.get('animal')??'person'),[find,setFind]=useState(''),[group,setGroup]=useState('all'),[kind,setKind]=useState<'all'|Line['is']>('all'),[name,setName]=useState(q.get('move')??'walk'),[speed,setSpeed]=useState(1),[paused,setPaused]=useState(false),[mirror,setMirror]=useState(false),[at,setAt]=useState({t:0,long:0,ready:false});
 const way=useRef<Way>({name,speed,paused,mirror,id:0});if(way.current.name!==name||way.current.mirror!==mirror)way.current.id++;Object.assign(way.current,{name,speed,paused,mirror});
 const animal=who!=='person',rows=useMemo(()=>animal?Object.entries(ANIMALS[who]).map(([n,loop])=>({name:n,group:who,loop:!!loop,is:'good' as const,from:'M' as const,why:undefined as string|undefined,needs:undefined as string|undefined})):Object.entries(LIBRARY).map(([n,l])=>({name:n,group:l.group,loop:!!l.loop,is:l.is,from:l.from,why:l.why,needs:l.needs})),[animal,who]);
 const words=find.trim().toLowerCase(),list=rows.filter(r=>(animal||group==='all'||r.group===group)&&(kind==='all'||r.is===kind)&&(!words||(r.name+' '+r.group+' '+(r.needs??'')).toLowerCase().includes(words))),row=rows.find(r=>r.name===name);
 const choose=(w:string)=>{setWho(w);setName(w==='person'?'walk':'idle');setAt({t:0,long:0,ready:false})},button='min-h-10 rounded-lg border px-3 text-sm aria-pressed:bg-stone-800 aria-pressed:text-white';
 return<section aria-label="Every move" className="space-y-3" data-testid="moves-page">
  <div className="relative h-[56dvh] min-h-[320px] overflow-hidden rounded-2xl border bg-[#dfe5e0]" data-move={name} data-ready={at.ready||undefined}>
   <Canvas shadows dpr={[1,1.75]} camera={{position:[2.2,1.5,3.1],fov:40}}><color attach="background" args={['#dfe5e0']}/><hemisphereLight args={['#fff7e6','#6b5a3c',.95]}/><directionalLight position={[3,5,3]} intensity={2.1} castShadow shadow-mapSize={[1024,1024]} shadow-bias={-.0004}/><mesh rotation={[-Math.PI/2,0,0]} receiveShadow><circleGeometry args={[6,64]}/><meshStandardMaterial color="#c9bd9b"/></mesh>
    <Suspense fallback={null}>{animal?<Animal key={who} animal={who} way={way} onTime={(t,long,ready)=>setAt({t,long,ready})}/>:<Person look={look} way={way} onTime={(t,long,ready)=>setAt({t,long,ready})}/>}</Suspense><OrbitControls target={[0,.95,0]} minDistance={1.4} maxDistance={9} enablePan={false}/></Canvas>
   <div className="absolute left-3 top-3 max-w-[80%] rounded-lg bg-stone-900/65 px-3 py-2 text-xs text-white"><b className="text-sm">{name}</b>{row&&<> · {row.loop?'goes on':'once'} · {at.long?at.long.toFixed(1)+' s':'fetching…'} · {FROM[row.from][0]}, {FROM[row.from][1]}{row.is!=='good'&&<> · {row.is==='fix'?'needs work':'not used'}{row.why?': '+row.why:''}</>}{row.needs&&<> · needs {row.needs}</>}</>}</div>
   <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-2"><button type="button" className={button+' bg-white/90'} aria-pressed={paused} onClick={()=>setPaused(v=>!v)}>{paused?'Go on':'Hold'}</button><label className="flex items-center gap-2 rounded-lg bg-white/90 px-3 py-2 text-xs">Speed<input type="range" min={.1} max={1.5} step={.1} value={speed} onChange={e=>setSpeed(Number(e.target.value))}/>{speed.toFixed(1)}</label>{!animal&&<label className="flex items-center gap-2 rounded-lg bg-white/90 px-3 py-2 text-xs"><input type="checkbox" checked={mirror} onChange={e=>setMirror(e.target.checked)}/>Other side</label>}<progress className="h-1 grow" max={at.long||1} value={at.t}/></div>
  </div>
  <div className="flex flex-wrap gap-2" role="group" aria-label="Who moves">{['person',...Object.keys(ANIMALS)].map(w=><button key={w} type="button" className={button} aria-pressed={who===w} onClick={()=>choose(w)}>{w==='person'?'People':w.charAt(0).toUpperCase()+w.slice(1)}</button>)}</div>
  <div className="flex flex-wrap items-center gap-2"><input type="search" aria-label="Find a move" placeholder="Find a move" value={find} onChange={e=>setFind(e.target.value)} className="min-h-10 grow rounded-lg border bg-background px-3 text-sm"/>
   {!animal&&<><select aria-label="Group" value={group} onChange={e=>setGroup(e.target.value)} className="min-h-10 rounded-lg border bg-background px-2 text-sm"><option value="all">All groups</option>{GROUPS.map(g=><option key={g} value={g}>{g}</option>)}</select><select aria-label="Which" value={kind} onChange={e=>setKind(e.target.value as typeof kind)} className="min-h-10 rounded-lg border bg-background px-2 text-sm"><option value="all">All</option><option value="good">For the worlds</option><option value="fix">Needs work</option><option value="off">Not used</option></select></>}<span className="text-xs text-muted-foreground">{list.length} moves</span></div>
  <div className="flex max-h-72 flex-wrap content-start gap-1.5 overflow-y-auto rounded-xl border p-2" role="listbox" aria-label="Moves">{list.map(r=><button key={r.name} type="button" role="option" aria-selected={r.name===name} aria-pressed={r.name===name} onClick={()=>{setName(r.name);way.current.id++}} className={button+(r.is==='good'?'':' opacity-60')}>{r.name}</button>)}</div>
 </section>;
}
