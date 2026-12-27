// District extension of the existing Life component: same PersonBody, ground, clock, collision and quality policy.
import {useEffect,useMemo,useRef,useState,type MutableRefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import {Group} from 'three';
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

type Props={ground:Ground;sim:MutableRefObject<Sim>;solids:MutableRefObject<(x:number,z:number)=>Solid[]>;hour:()=>number;shadow:boolean;onMeet?:(id:string,name:string,role:string,x:number,z:number)=>string};
declare global{interface Window{__districtLife?:()=>{eligible:number;loaded:number;skipped:string[];foodRouteMetres:number|null}}}
export default function DistrictLife({ground,sim,solids,hour,shadow,onMeet}:Props){
 const pop=useMemo(()=>createPopulation(ground.world),[ground]),hours=useRef(hour);hours.current=hour;
 const [shown,setShown]=useState<Resident[]>([]),active=useRef<Resident[]>([]),elapsed=useRef(1);
 useFrame((_,dt)=>{elapsed.current+=Math.min(dt,.2);if(elapsed.current<.5)return;elapsed.current=0;
  const s=sim.current,p=s.walker.body;
  const next=s.arrived&&!s.walker.inside?nearbyResidents(pop.residents,hours.current(),p,quality()==='high',active.current.map(r=>r.id)):[];
  if(next.map(r=>r.id).join('|')!==active.current.map(r=>r.id).join('|')){active.current=next;setShown(next)}
 });
 useEffect(()=>{window.__districtLife=()=>({eligible:pop.residents.length,loaded:active.current.length,skipped:pop.skipped.map(s=>s.id+': '+s.reason),foodRouteMetres:pop.foodRoute?.length??null});return()=>{delete window.__districtLife}},[pop]);
 return <>{shown.map(r=><Citizen key={r.id} r={r} ground={ground} sim={sim} solids={solids} hour={hours} shadow={shadow} onMeet={onMeet}/>)}</>;
}
function Citizen({r,ground,sim,solids,hour,shadow,onMeet}:{r:Resident;ground:Ground;sim:Props['sim'];solids:Props['solids'];hour:MutableRefObject<()=>number>;shadow:boolean;onMeet?:Props['onMeet']}){
 const holder=useRef<Group>(null),body=useRef<PersonBody|null>(null),prop=useRef<WorkProp|null>(null),distance=useRef<number|null>(null),lastYaw=useRef(0),[label,setLabel]=useState(''),[line,setLine]=useState('');const talking=useRef(0),last=useRef({x:0,z:0,ready:false});
 useEffect(()=>{
  let alive=true;const tool=new WorkProp();prop.current=tool;const mine=readBody(),reserved=new Set(NEIGHBOUR_LOOKS.map(q=>q.id)),available=people.filter(p=>p.id!==mine&&!reserved.has(p.id)),fallback=people.filter(p=>p.id!==mine),list=available.length?available:fallback;
  if(!list.length)return;const p=list[r.seed%list.length],look={...defaultLook(p.id),top:tones.cloth[r.seed%tones.cloth.length],bottom:tones.cloth[(r.seed>>>4)%tones.cloth.length]};
  void PersonBody.make(look,shadow).then(w=>{if(!alive){w.dispose();return}body.current=w;w.setDetail('none');holder.current?.add(w.group)}).catch(e=>console.warn('District life body unavailable',e));
  return()=>{alive=false;tool.dispose();prop.current=null;body.current?.dispose();body.current=null;distance.current=null};
 },[r.seed,shadow]);
 useFrame((_,raw)=>{
  const w=body.current;if(!w)return;const dt=Math.min(Math.max(raw,0),.1),s=intention(r,hour.current()),p=sim.current.walker.body;
  const prior=distance.current??s.distance,chat=performance.now()<talking.current&&Math.hypot(last.current.x-p.x,last.current.z-p.z)<3.2,step=chat?0:Math.max(-WALK_SPEED*dt,Math.min(WALK_SPEED*dt,s.distance-prior)),next=prior+step,q=onRoute(r.route,next);if(!chat&&line)setLine('');
  // Existing terrain readiness and collision, including bridge decks. No straight-line catch-up across corners.
  const clear=(v:{x:number;z:number})=>ground.ready(v.x,v.z)&&ground.ways.edge(v.x,v.z)<.05&&!solids.current(v.x,v.z).some(k=>Math.hypot(k.x-v.x,k.z-v.z)<k.r+.32)&&Math.hypot(p.x-v.x,p.z-v.z)>.75;
  if(!s.awake){w.setDetail('none');distance.current=null;last.current.ready=false;if(label)setLabel('');return}
  let at=onRoute(r.route,prior),speed=0;
  if(clear(q)){at=q;distance.current=next;speed=dt>0?Math.abs(step)/dt:0;if(speed>.02)lastYaw.current=q.yaw+(step<0?Math.PI:0)}
  else if(!ground.ready(at.x,at.z)||!clear(at)){w.setDetail('none');last.current.ready=false;if(label)setLabel('');return}
  last.current={x:at.x,z:at.z,ready:true};if(chat)lastYaw.current=Math.atan2(p.x-at.x,p.z-at.z);
  const d=Math.hypot(at.x-p.x,at.z-p.z),detail=detailAt(d,w.detail,quality()==='high'?1:.6);
  w.setDetail(detail);w.group.position.set(at.x,ground.height(at.x,at.z),at.z);
  const off=Math.atan2(Math.sin(lastYaw.current-w.group.rotation.y),Math.cos(lastYaw.current-w.group.rotation.y));w.group.rotation.y+=Math.max(-3*dt,Math.min(3*dt,off));
  const working=s.activity==='at the district'&&!chat&&speed<.02,kind:WorkKind|null=working?(['orchards','farms','botanical'].includes(r.district)?'basket':r.district==='plaza'?'bowl':null):null;
  w.update(dt,{speed,planted:true,ground:d<20?(x,z)=>ground.height(x,z):undefined,inView:true});prop.current?.update(w.group,detail==='none'?null:kind);
  if(holder.current)holder.current.position.set(0,0,0);
  const text=d<3&&detail!=='none'?r.role+' · '+(speed>.02?'walking':r.activity)+' (game character)':'';
  if(text!==label)setLabel(text);
  if(sign.current)sign.current.position.set(at.x,ground.height(at.x,at.z)+2.2,at.z);
 });
 const sign=useRef<Group>(null);
 return <><group ref={holder}/><group ref={sign}>{label&&<Html center zIndexRange={[4,0]} calculatePosition={personSign}><div className="earth-sign" style={{pointerEvents:'auto'}}><strong>{r.name}</strong><span>{label} · {r.districtName}</span>{line?<p role="status">{line}</p>:<button type="button" data-testid="district-greet" onClick={()=>{const p=sim.current.walker.body,q=last.current;if(!q.ready||Math.hypot(p.x-q.x,p.z-q.z)>3||sim.current.walker.inside)return;talking.current=performance.now()+6500;body.current?.play('wave');setLine((onMeet?.(r.id,r.name,r.role,q.x,q.z)??('Hello, I am '+r.name+'.'))+' '+r.responsibility)}}>Greet</button>}</div></Html>}</group></>;
}
