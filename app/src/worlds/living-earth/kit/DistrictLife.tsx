// District extension of the existing Life component: same PersonBody, ground, clock, collision and quality policy.
import {useEffect,useMemo,useRef,useState,type MutableRefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import {Frustum,Group,Matrix4,Sphere,Vector3} from 'three';
import {mouthAt,speak,type Said} from '../../../avatar-pack/lip-sync';
import type {KitMove} from '../../../avatar-pack/motion-kit';
import {districtActivity,districtPerformance,guideLine} from './citizen-intelligence.mjs';
import {WorkProp,type WorkKind} from '../../../avatar-pack/work-props';
import {PersonBody,detailAt} from '../../../avatar-pack/person-body';
import {people,defaultLook,tones} from '../../../avatar-pack/people';
import {readBody} from '../../../avatar-pack/wardrobe';
import {NEIGHBOUR_LOOKS} from '../tale/looks';
import {personSign} from '../sign-place';
import type {Ground} from '../terrain';
import type {Solid} from '../movement';
import type {Sim} from '../Play';
import {quality} from './quality';
import {createPopulation,intention,nearbyResidents,onRoute,WALK_SPEED,type Resident} from './district-life.mjs';

type Props={ground:Ground;sim:MutableRefObject<Sim>;solids:MutableRefObject<(x:number,z:number)=>Solid[]>;hour:()=>number;rain?:()=>number;shadow:boolean;onMeet?:(id:string,name:string,role:string,x:number,z:number)=>string};
declare global{interface Window{__districtLife?:()=>{eligible:number;loaded:number;skipped:string[];foodRouteMetres:number|null}}}
export default function DistrictLife({ground,sim,solids,hour,rain,shadow,onMeet}:Props){
 const pop=useMemo(()=>createPopulation(ground.world),[ground]),hours=useRef(hour);hours.current=hour;
 const [shown,setShown]=useState<Resident[]>([]),active=useRef<Resident[]>([]),elapsed=useRef(1);
 useFrame((_,dt)=>{elapsed.current+=Math.min(dt,.2);if(elapsed.current<.5)return;elapsed.current=0;
  const s=sim.current,p=s.walker.body;
  const next=s.arrived&&!s.walker.inside?nearbyResidents(pop.residents,hours.current(),p,quality()==='high',active.current.map(r=>r.id)):[];
  if(next.map(r=>r.id).join('|')!==active.current.map(r=>r.id).join('|')){active.current=next;setShown(next)}
 });
 useEffect(()=>{window.__districtLife=()=>({eligible:pop.residents.length,loaded:active.current.length,skipped:pop.skipped.map(s=>s.id+': '+s.reason),foodRouteMetres:pop.foodRoute?.length??null});return()=>{delete window.__districtLife}},[pop]);
 return <>{shown.map(r=><Citizen key={r.id} r={r} ground={ground} sim={sim} solids={solids} hour={hours} rain={rain} shadow={shadow} onMeet={onMeet}/>)}</>;
}
function Citizen({r,ground,sim,solids,hour,rain,shadow,onMeet}:{r:Resident;ground:Ground;sim:Props['sim'];solids:Props['solids'];hour:MutableRefObject<()=>number>;rain?:()=>number;shadow:boolean;onMeet?:Props['onMeet']}){
 const holder=useRef<Group>(null),body=useRef<PersonBody|null>(null),prop=useRef<WorkProp|null>(null),distance=useRef<number|null>(null),lastYaw=useRef(0),[label,setLabel]=useState(''),[line,setLine]=useState('');const talking=useRef(0),last=useRef({x:0,z:0,ready:false}),lesson=useRef(0),speech=useRef<{shapes:Said;at:number;until:number}|null>(null),motion=useRef<KitMove|null>(null),gaze=useRef(new Vector3()),view=useRef({frustum:new Frustum(),matrix:new Matrix4(),ball:new Sphere(new Vector3(),1.4)});
 useEffect(()=>{
  let alive=true;const tool=new WorkProp();prop.current=tool;const mine=readBody(),reserved=new Set(NEIGHBOUR_LOOKS.map(q=>q.id)),available=people.filter(p=>p.id!==mine&&!reserved.has(p.id)),fallback=people.filter(p=>p.id!==mine),list=available.length?available:fallback;
  if(!list.length)return;const p=list[r.seed%list.length],look={...defaultLook(p.id),top:tones.cloth[r.seed%tones.cloth.length],bottom:tones.cloth[(r.seed>>>4)%tones.cloth.length]};
  void PersonBody.make(look,shadow).then(w=>{if(!alive){w.dispose();return}body.current=w;w.setDetail('none');holder.current?.add(w.group)}).catch(e=>console.warn('District life body unavailable',e));
  return()=>{alive=false;tool.dispose();prop.current=null;body.current?.dispose();body.current=null;distance.current=null};
 },[r.seed,shadow]);
 useFrame(({camera},raw)=>{
  const w=body.current;if(!w)return;const dt=Math.min(Math.max(raw,0),.1),s=intention(r,hour.current()),p=sim.current.walker.body;
  const prior=distance.current??s.distance,chat=last.current.ready&&performance.now()<talking.current&&Math.hypot(last.current.x-p.x,last.current.z-p.z)<3.2,step=chat?0:Math.max(-WALK_SPEED*dt,Math.min(WALK_SPEED*dt,s.distance-prior)),next=prior+step,q=onRoute(r.route,next);if(!chat){talking.current=0;speech.current=null;if(line)setLine('')}
  // Existing terrain readiness and collision, including bridge decks. No straight-line catch-up across corners.
  const clear=(v:{x:number;z:number})=>ground.ready(v.x,v.z)&&ground.ways.edge(v.x,v.z)<.05&&!solids.current(v.x,v.z).some(k=>Math.hypot(k.x-v.x,k.z-v.z)<k.r+.32)&&Math.hypot(p.x-v.x,p.z-v.z)>.75;
  if(!s.awake){w.setDetail('none');prop.current?.update(w.group,null);w.play(null);motion.current=null;distance.current=null;last.current.ready=false;talking.current=0;speech.current=null;if(line)setLine('');if(label)setLabel('');return}
  let at=onRoute(r.route,prior),speed=0;
  if(clear(q)){at=q;distance.current=next;speed=dt>0?Math.abs(step)/dt:0;if(speed>.02)lastYaw.current=q.yaw+(step<0?Math.PI:0)}
  else if(!ground.ready(at.x,at.z)||!clear(at)){w.setDetail('none');prop.current?.update(w.group,null);last.current.ready=false;talking.current=0;speech.current=null;if(line)setLine('');if(label)setLabel('');return}
  last.current={x:at.x,z:at.z,ready:true};if(chat)lastYaw.current=Math.atan2(p.x-at.x,p.z-at.z);
  const d=Math.hypot(at.x-p.x,at.z-p.z),detail=detailAt(d,w.detail,quality()==='high'?1:.6);
  w.setDetail(detail);w.group.position.set(at.x,ground.height(at.x,at.z),at.z);
  const off=Math.atan2(Math.sin(lastYaw.current-w.group.rotation.y),Math.cos(lastYaw.current-w.group.rotation.y));w.group.rotation.y+=Math.max(-3*dt,Math.min(3*dt,off));
  const wet=rain?.()??0,action=districtPerformance(r.district,s.activity,speed,Math.abs(next-s.distance)<.15&&clear(q),chat,wet),kind:WorkKind|null=action.prop;
  const v=view.current;v.frustum.setFromProjectionMatrix(v.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));v.ball.center.set(at.x,w.group.position.y+1,at.z);const inView=v.frustum.intersectsSphere(v.ball)||chat;
  if(action.move!==motion.current){motion.current=action.move;w.play(action.move,action.move,.25)}
  const spoken=speech.current,t=performance.now()/1000;
  w.update(dt,{speed,planted:true,ground:d<20?(x,z)=>ground.height(x,z):undefined,look:chat?gaze.current.set(p.x,p.y+1.6,p.z):null,mouth:chat&&spoken&&t<spoken.until?mouthAt(spoken.shapes,t-spoken.at):null,warmth:chat?.5:0,inView});prop.current?.update(w.group,inView&&(detail==='near'||detail==='mid')&&w.acting==='work'?kind:null);
  if(holder.current)holder.current.position.set(0,0,0);
  const text=d<3&&detail!=='none'?r.role+' · '+districtActivity(speed,chat,action.move,action.prop,wet)+' (game character)':'';
  if(text!==label)setLabel(text);
  if(sign.current)sign.current.position.set(at.x,ground.height(at.x,at.z)+2.2,at.z);
 });
 const sign=useRef<Group>(null);
 const say=(learn:boolean)=>{const p=sim.current.walker.body,q=last.current;if(!q.ready||Math.hypot(p.x-q.x,p.z-q.z)>3||sim.current.walker.inside)return;const text=learn?guideLine(r.district,'district',lesson.current++):(onMeet?.(r.id,r.name,r.role,q.x,q.z)??('Hello, I am '+r.name+'.'))+' '+r.responsibility;const {shapes,length}=speak(text),at=performance.now()/1000;speech.current={shapes,at,until:at+length};talking.current=performance.now()+Math.max(6500,(length+2)*1000);setLine(text)};
 return <><group ref={holder}/><group ref={sign}>{label&&<Html center zIndexRange={[4,0]} calculatePosition={personSign}><div className="earth-sign" style={{pointerEvents:'auto'}}><strong>{r.name}</strong><span>{label} · {r.districtName}</span>{line&&<p role="status">{line}</p>}<div style={{display:'flex',gap:4,flexWrap:'wrap'}}><button type="button" style={{minHeight:44}} data-testid="district-greet" onClick={()=>say(false)}>Greet</button><button type="button" style={{minHeight:44}} data-testid="district-learn" onClick={()=>say(true)}>Learn</button>{line&&<button type="button" style={{minHeight:44}} onClick={()=>{talking.current=0;setLine('')}}>End</button>}</div></div></Html>}</group></>;
}
