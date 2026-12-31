// Everything people can do, to look at on the player's own person, with a simple tool in the hands. Opened by /avatar?activities (&act=id).
import {Suspense,useEffect,useMemo,useRef,useState,type MutableRefObject} from 'react';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {OrbitControls} from '@react-three/drei';
import {Group,Vector3,type Mesh,type Object3D} from 'three';
import {BREATHS,createClimber,createMover,place,stand,stepPerson} from '../movement/index.mjs';
import {DEMOS,Prop} from './climb-demo';
import {AT} from '../movement/bones.mjs';
import {Track} from '../movement/track.mjs';
import {unpack} from '../movement/move-file.mjs';
import {ACTS,type Act} from './acts';
import {armsOf,holdTool,makeTool,type Arms} from './held-tool';
import {GYM_SETS} from './acts-gym';
import {GymSet,holdGear,GymCarry,palms} from './gym-use';
import {Gym} from './gym';
import {PersonBody} from './person-body';
import type {PersonLook} from './people';

const GROUPS=[...new Set(ACTS.map(a=>a.group))];
const files=new Map<string,Promise<unknown>>();
const file=(n:string)=>{let p=files.get(n);if(!p){p=fetch('/assets/moves/acts/'+n+'.move').then(r=>{if(!r.ok)throw Error('Move not found: '+n);return r.arrayBuffer()}).then(b=>unpack(b));p.catch(()=>files.delete(n));files.set(n,p)}return p};
type Reach=Parameters<typeof holdGear>[2];
type Guide={ring:HTMLDivElement|null;word:HTMLElement|null};
function Person({look,act,guide,show}:{look:PersonLook;act:MutableRefObject<Act>;guide:MutableRefObject<Guide>;show:(id:string)=>void}){
 const holder=useRef<Group>(null),tool=useRef<Group>(null),other=useRef<Group>(null),body=useRef<PersonBody|null>(null),seen=useRef(''),arms=useRef<Arms|null>(null),m=useMemo(()=>createMover(),[]),v=useMemo(()=>[0,1,2,3,4].map(()=>new Vector3()),[]),rope=useRef<Mesh>(null),bar=useRef<Group>(null),pair=useRef<Group>(null),miss=useRef<number[]>([]),still=useRef(false),view=useThree(s=>s.controls) as unknown as {target:Vector3;object:Object3D}|null;
 useEffect(()=>{let on=true;void PersonBody.make(look,true,['idle'],true).then(b=>{if(!on){b.dispose();return}body.current=b;arms.current=null;b.setDetail('near');holder.current?.add(b.group);seen.current=''});return()=>{on=false;body.current?.dispose();body.current=null}},[look.id]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{body.current?.wear(look);seen.current=''},[look]);
 const calm=useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 const play=useRef({id:'',t:0,m:createMover(),c:createClimber()});
 /** A climbing entry: the script presses the buttons, the climbing states move the person, the camera goes along. */
 const demo=(dt:number,b:PersonBody,id:string)=>{const D=DEMOS[id],k=b.kit!,p=play.current;if(tool.current&&other.current)tool.current.visible=other.current.visible=false;
  if(p.id!==id||p.t>=D.long){const[x,y,z,yaw]=D.start;place(p.m,x,y,z,yaw);p.c=createClimber();p.t=0;p.id=id;k.body.fresh=true;k.body.now=null;k.body.state='idle';k.body.act=null;if(view){const e=D.eye??[2.1,1.5,2.9];view.target.set(x,y+.9,z);view.object.position.set(x+e[0],y+e[1],z+e[2])}}
  p.m.scale=k.scale;const push=D.push(p.t);stepPerson(p.c,p.m,{x:0,z:0,...push},D.world,dt);p.t+=dt;stand(b.group,p.m);b.update(dt,{mover:p.m,speed:p.m.speed,planted:p.m.mode==='ground',ground:(x,z)=>D.world.ground(x,z,p.m.y)});b.group.updateMatrixWorld(true);
  const R=rope.current;if(R){const w=D.world.climb!.find(c=>c.kind==='rope') as unknown as {x:number;z:number;y:number;bottom:number}|undefined;R.visible=!!w;if(w){const e=p.m.ropeEnd??{x:w.x,y:1.15,z:w.z};v[1].set(e.x-w.x,e.y-w.y,e.z-w.z).normalize();const l=w.y-w.bottom;R.scale.y=l;R.position.set(w.x,w.y,w.z).addScaledVector(v[1],l/2);R.quaternion.setFromUnitVectors(v[2].set(0,1,0),v[1])}}
  if(view){(k.rig.bones as Object3D[])[AT.Hips].getWorldPosition(v[0]);for(const x of['x','y','z'] as const){const go=(v[0][x]-view.target[x])*(1-Math.exp(-dt*5));view.target[x]+=go;view.object.position[x]+=go}}};
 const step=(dt:number)=>{const b=body.current,k=b?.kit,a=act.current;if(!b||!k)return;
  if(a.climb){if(seen.current){b.breathe(null);holdGear(undefined,k,m as Reach,holder.current!,bar.current,pair.current,miss.current);seen.current=''}demo(dt,b,a.id);return}
  if(play.current.id){play.current.id='';if(rope.current)rope.current.visible=false;b.group.position.set(0,0,0);b.group.rotation.set(0,0,0);k.body.now=null;k.body.state='idle';view?.target.set(0,.9,0);view?.object.position.set(2.1,1.5,2.9)}
  if(seen.current!==a.id){seen.current=a.id;b.breathe(a.breath??null);const go=(n:string)=>{if(seen.current===a.id&&body.current?.kit===k)k.play(n,{hold:true})};if(a.breath){}else if(a.kit)void k.moves.need(a.kit).then(()=>go(a.kit!));else void file(a.file!).then(f=>{if(!k.body.own.has(a.id)){const t=new Track(f,k.rig);k.body.own.set(a.id,Object.create(t,{name:{value:a.id}}))}go(a.id)}).catch((e:Error)=>console.warn(e.message))}
  const now=a.breath?null:k.body.act;if(now?.t&&!now.t.loop&&k.body.time>now.t.seconds+.5)k.body.time=0;
  const after=holdGear(a.gear,k,m as Reach,holder.current!,bar.current,pair.current,miss.current);
  b.update(dt,{mover:m,speed:0,planted:true,ground:()=>0});b.group.updateMatrixWorld(true);after();
  b.group.traverse(o=>{o.frustumCulled=false}); // a flip or a travelling kick leaves the bounds of the standing body
  const s=b.breath,{ring,word}=guide.current;if(s&&ring&&word){const full=Math.max(s.belly,s.chest,s.arms);ring.style.transform=calm.current?'':`scale(${.62+.38*full})`;ring.style.opacity=String(.55+.45*full);if(word.textContent!==s.word)word.textContent=s.word}
  // the camera goes along with whoever leaves the middle
  if(view){(k.rig.bones as Object3D[])[AT.Hips].getWorldPosition(v[0]);for(const x of['x','z'] as const){const go=(v[0][x]-view.target[x])*(1-Math.exp(-dt*5));view.target[x]+=go;view.object.position[x]+=go}const up=(Math.max(.9,v[0].y-.1)-view.target.y)*(1-Math.exp(-dt*6));view.target.y+=up;view.object.position.y+=up}
  const T=tool.current,O=other.current;if(!T||!O)return;T.visible=!!a.tool;O.visible=false;if(!a.tool)return;arms.current??=armsOf(b.group);if(arms.current)holdTool(a.tool,arms.current,T,O)};
 useEffect(()=>{(window as {__acts?:object}).__acts={ready:()=>!!body.current,on:()=>body.current?.kit?.body.acting,set:(id:string)=>{act.current=ACTS.find(a=>a.id===id)!;show(id)},hold:(on:boolean)=>{still.current=on},step,long:()=>body.current?.kit?.body.act?.t?.seconds,kit:()=>body.current?.kit,at:()=>play.current,miss:()=>miss.current,palms:()=>palms(body.current!.kit!),seek:(t:number,aim?:number)=>{if(aim!==undefined&&view){view.object.position.y+=aim-view.target.y;view.target.y=aim}const b=(body.current as unknown as {breathing:{t:number;w:number}|null}).breathing;if(b){b.t=t;b.w=1}step(.001)},view:(e:number[]|number,far=0,high=0)=>{if(!view)return;const T=view.target,[x,y,z]=typeof e==='number'?[Math.sin(e)*far,high,Math.cos(e)*far]:e;view.object.position.set(T.x+x,T.y+y,T.z+z);view.object.lookAt(T)}}});
 useFrame((_,delta)=>{if(!still.current)step(Math.min(delta,.1))});
 return<><group ref={holder}/><mesh ref={rope} visible={false} castShadow><cylinderGeometry args={[.022,.022,1,8]}/><meshStandardMaterial color="#b79a68" roughness={1}/></mesh><Held act={act} one={tool} two={other}/><GymSet act={act}/><GymCarry act={act} one={bar} two={pair}/></>;
}
const Tool=({kind}:{kind:string})=>{const o=useMemo(()=>makeTool(kind),[kind]);return <primitive object={o}/>};
function Held({act,one,two}:{act:MutableRefObject<Act>;one:MutableRefObject<Group|null>;two:MutableRefObject<Group|null>}){
 const[kind,setKind]=useState(act.current.tool);useFrame(()=>{if(act.current.tool!==kind)setKind(act.current.tool)});
 return<><group ref={one} visible={false}>{kind&&<Tool kind={kind}/>}</group><group ref={two} visible={false}>{kind&&<Tool kind={kind}/>}</group></>;
}

export default function Activities({look}:{look:PersonLook}){
 const guide=useRef<Guide>({ring:null,word:null});
 const[id,setId]=useState(()=>{const q=new URLSearchParams(window.location.search).get('act');return ACTS.some(a=>a.id===q)?q!:'dig'}),row=ACTS.find(a=>a.id===id)!,care=BREATHS.find(b=>b.id===row.breath)?.care,act=useRef(row);
 const set=GYM_SETS[new URLSearchParams(window.location.search).get('set')??''];
 return<section aria-label="Activities" className="space-y-3" data-testid="activities">
  <div className="relative h-[60dvh] min-h-[320px] overflow-hidden rounded-2xl border bg-[#dfe5e0]">
   <Canvas shadows dpr={[1,1.5]} camera={{position:set?[5.2,3.6,6.4]:[2.1,1.5,2.9],fov:40}}><color attach="background" args={['#dfe5e0']}/><hemisphereLight args={['#fff7e6','#6b5a3c',.95]}/><directionalLight position={[3,5,3]} intensity={2.1} castShadow shadow-mapSize={[1024,1024]} shadow-bias={-.0004}/>{!DEMOS[id]?.water&&<mesh rotation={[-Math.PI/2,0,0]} receiveShadow><circleGeometry args={[6,64]}/><meshStandardMaterial color="#c9bd9b"/></mesh>}{DEMOS[id]&&<Prop key={id} id={id}/>}
    <Suspense fallback={null}><Person look={look} act={act} guide={guide} show={setId}/></Suspense>{set?.map((p,i)=><Gym key={i} name={p.name} position={p.at} rotation={[0,p.turn??0,0]}/>)}<OrbitControls makeDefault target={[0,.9,0]} minDistance={1.4} maxDistance={12} enablePan={false}/></Canvas>
   <b className="absolute left-3 top-3 rounded-lg bg-stone-900/65 px-3 py-2 text-sm text-white" role="status">{row.name}</b>
   {row.breath&&<div className="pointer-events-none absolute bottom-3 right-3 flex max-w-[60%] flex-col items-end gap-2" data-testid="breath-guide">
    <div className="grid h-24 w-24 place-items-center"><div ref={e=>{guide.current.ring=e}} className="col-start-1 row-start-1 h-24 w-24 rounded-full border-2" style={{borderColor:'#ecd08f',background:'rgba(8,28,26,.82)',boxShadow:'0 0 18px rgba(236,208,143,.55)'}}/><b ref={e=>{guide.current.word=e}} className="z-10 col-start-1 row-start-1 px-1 text-center text-sm" style={{color:'#f8f2e2'}}/></div>
    {care&&<p className="rounded-lg px-3 py-2 text-sm" style={{background:'rgba(8,28,26,.82)',color:'#f8f2e2'}}>{care}</p>}
   </div>}
  </div>
  <p className="text-xs opacity-70">Gym models from Poly Pizza: CreativeTrio and Quaternius (CC0); Poly by Google, Dave Edwards, jeremy, Sophie Kim, sirkitree (CC BY 3.0).</p>
  {GROUPS.map(g=><div key={g} role="group" aria-label={g} className="flex flex-wrap items-center gap-1.5"><b className="w-full text-sm">{g}</b>{ACTS.filter(a=>a.group===g).map(a=><button key={a.id} type="button" aria-pressed={a.id===id} onClick={()=>{setId(a.id);act.current=a}} className="min-h-10 rounded-lg border px-3 text-sm aria-pressed:bg-stone-800 aria-pressed:text-white">{a.name}</button>)}</div>)}
 </section>;
}
