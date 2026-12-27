// District extension of the existing Life component: same PersonBody, ground, clock, collision and quality policy.
import {useEffect,useMemo,useRef,useState,type MutableRefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import {Group} from 'three';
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

type Props={ground:Ground;sim:MutableRefObject<Sim>;solids:MutableRefObject<(x:number,z:number)=>Solid[]>;hour:()=>number;shadow:boolean};
declare global{interface Window{__districtLife?:()=>{eligible:number;loaded:number;skipped:string[];foodRouteMetres:number|null}}}
export default function DistrictLife({ground,sim,solids,hour,shadow}:Props){
 const pop=useMemo(()=>createPopulation(ground.world),[ground]),hours=useRef(hour);hours.current=hour;
 const [shown,setShown]=useState<Resident[]>([]),active=useRef<Resident[]>([]),elapsed=useRef(1);
 useFrame((_,dt)=>{elapsed.current+=Math.min(dt,.2);if(elapsed.current<.5)return;elapsed.current=0;
  const s=sim.current,p=s.walker.body;
  const next=s.arrived&&!s.walker.inside?nearbyResidents(pop.residents,hours.current(),p,quality()==='high',active.current.map(r=>r.id)):[];
  if(next.map(r=>r.id).join('|')!==active.current.map(r=>r.id).join('|')){active.current=next;setShown(next)}
 });
 useEffect(()=>{window.__districtLife=()=>({eligible:pop.residents.length,loaded:active.current.length,skipped:pop.skipped.map(s=>s.id+': '+s.reason),foodRouteMetres:pop.foodRoute?.length??null});return()=>{delete window.__districtLife}},[pop]);
 return <>{shown.map(r=><Citizen key={r.id} r={r} ground={ground} sim={sim} solids={solids} hour={hours} shadow={shadow}/>)}</>;
}
function Citizen({r,ground,sim,solids,hour,shadow}:{r:Resident;ground:Ground;sim:Props['sim'];solids:Props['solids'];hour:MutableRefObject<()=>number>;shadow:boolean}){
 const holder=useRef<Group>(null),body=useRef<PersonBody|null>(null),distance=useRef<number|null>(null),lastYaw=useRef(0),[label,setLabel]=useState('');
 useEffect(()=>{
  let alive=true;const mine=readBody(),reserved=new Set(NEIGHBOUR_LOOKS.map(q=>q.id)),available=people.filter(p=>p.id!==mine&&!reserved.has(p.id)),fallback=people.filter(p=>p.id!==mine),list=available.length?available:fallback;
  if(!list.length)return;const p=list[r.seed%list.length],look={...defaultLook(p.id),top:tones.cloth[r.seed%tones.cloth.length],bottom:tones.cloth[(r.seed>>>4)%tones.cloth.length]};
  void PersonBody.make(look,shadow).then(w=>{if(!alive){w.dispose();return}body.current=w;w.setDetail('none');holder.current?.add(w.group)}).catch(e=>console.warn('District life body unavailable',e));
  return()=>{alive=false;body.current?.dispose();body.current=null;distance.current=null};
 },[r.seed,shadow]);
 useFrame((_,raw)=>{
  const w=body.current;if(!w)return;const dt=Math.min(Math.max(raw,0),.1),s=intention(r,hour.current()),p=sim.current.walker.body;
  const prior=distance.current??s.distance,step=Math.max(-WALK_SPEED*dt,Math.min(WALK_SPEED*dt,s.distance-prior)),next=prior+step,q=onRoute(r.route,next);
  // Existing terrain readiness and collision, including bridge decks. No straight-line catch-up across corners.
  const clear=(v:{x:number;z:number})=>ground.ready(v.x,v.z)&&ground.ways.edge(v.x,v.z)<.05&&!solids.current(v.x,v.z).some(k=>Math.hypot(k.x-v.x,k.z-v.z)<k.r+.32)&&Math.hypot(p.x-v.x,p.z-v.z)>.75;
  if(!s.awake){w.setDetail('none');distance.current=null;if(label)setLabel('');return}
  let at=onRoute(r.route,prior),speed=0;
  if(clear(q)){at=q;distance.current=next;speed=dt>0?Math.abs(step)/dt:0;if(speed>.02)lastYaw.current=q.yaw+(step<0?Math.PI:0)}
  else if(!ground.ready(at.x,at.z)||!clear(at)){w.setDetail('none');if(label)setLabel('');return}
  const d=Math.hypot(at.x-p.x,at.z-p.z),detail=detailAt(d,w.detail,quality()==='high'?1:.6);
  w.setDetail(detail);w.group.position.set(at.x,ground.height(at.x,at.z),at.z);
  const off=Math.atan2(Math.sin(lastYaw.current-w.group.rotation.y),Math.cos(lastYaw.current-w.group.rotation.y));w.group.rotation.y+=Math.max(-3*dt,Math.min(3*dt,off));
  w.update(dt,{speed,planted:true,ground:d<20?(x,z)=>ground.height(x,z):undefined,inView:true});
  if(holder.current)holder.current.position.set(0,0,0);
  const text=d<3&&detail!=='none'?r.role+' · '+(speed>.02?'walking':'outdoor visit')+' (game character)':'';
  if(text!==label)setLabel(text);
  if(sign.current)sign.current.position.set(at.x,ground.height(at.x,at.z)+2.2,at.z);
 });
 const sign=useRef<Group>(null);
 return <><group ref={holder}/><group ref={sign}>{label&&<Html center zIndexRange={[4,0]} calculatePosition={personSign}><div className="earth-sign"><strong>{label}</strong><span>{r.name}</span></div></Html>}</group></>;
}
