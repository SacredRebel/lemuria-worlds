// One existing avatar body, streamed near the actual delivery path. The save owns inventory and distance.
import {useEffect,useRef,useState,type MutableRefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import {Group} from 'three';
import {PersonBody,detailAt} from '../../../avatar-pack/person-body';
import {people,defaultLook} from '../../../avatar-pack/people';
import {WorkProp} from '../../../avatar-pack/work-props';
import {readBody} from '../../../avatar-pack/wardrobe';
import type {Ground} from '../terrain';
import type {Sim} from '../Play';
import {onRoute,type Route} from './district-life.mjs';
import {COURIER_SPEED,routeKey,type Community} from './community.mjs';
export function CommunityCourier({ground,route,community,sim,shadow}:{ground:Ground;route:Route;community:Community;sim:MutableRefObject<Sim>;shadow:boolean}){
 const current=useRef(community);current.current=community;const [near,setNear]=useState(false),shown=useRef(false),timer=useRef(0);
 useFrame((_,dt)=>{timer.current+=Math.min(dt,.2);if(timer.current<.25)return;timer.current=0;const s=current.current.shipment,p=sim.current.walker.body,q=s&&routeKey(route)===s.route?onRoute(route,s.distance):null,n=Boolean(q&&!sim.current.walker.inside&&Math.hypot(q.x-p.x,q.z-p.z)<(shown.current?75:60));if(n!==shown.current){shown.current=n;setNear(n)}});
 return near?<CourierBody ground={ground} route={route} state={current} sim={sim} shadow={shadow}/>:null;
}
function CourierBody({ground,route,state,sim,shadow}:{ground:Ground;route:Route;state:MutableRefObject<Community>;sim:MutableRefObject<Sim>;shadow:boolean}){
 const holder=useRef<Group>(null),body=useRef<PersonBody|null>(null),prop=useRef<WorkProp|null>(null),previous=useRef<number|null>(null),visual=useRef<number|null>(null);
 useEffect(()=>{let live=true;const p=people.find(q=>q.id!==readBody());if(!p)return;const basket=new WorkProp();prop.current=basket;
  void PersonBody.make({...defaultLook(p.id),top:'#a58b5a'},shadow).then(w=>{if(!live){w.dispose();return}body.current=w;holder.current?.add(w.group);w.setDetail('none')}).catch(e=>console.warn('Courier body unavailable',e));
  return()=>{live=false;basket.dispose();prop.current=null;body.current?.dispose();body.current=null;previous.current=null};
 },[shadow]);
 useFrame((_,raw)=>{const w=body.current,s=state.current.shipment,p=sim.current.walker.body;if(!w)return;if(!s||routeKey(route)!==s.route){w.setDetail('none');return}
  const dt=Math.min(raw,.1),was=visual.current??s.distance;visual.current=Math.min(s.distance,was+COURIER_SPEED*dt);const q=onRoute(route,visual.current),d=Math.hypot(q.x-p.x,q.z-p.z);if(!ground.ready(q.x,q.z)){w.setDetail('none');return}
  w.setDetail(detailAt(d,w.detail));w.group.position.set(q.x,ground.height(q.x,q.z),q.z);const off=Math.atan2(Math.sin(q.yaw-w.group.rotation.y),Math.cos(q.yaw-w.group.rotation.y));w.group.rotation.y+=Math.max(-3*dt,Math.min(3*dt,off));
  const speed=previous.current!==null&&visual.current>previous.current+.001?COURIER_SPEED:0;previous.current=visual.current;
  w.update(dt,{speed,planted:true,ground:d<20?(x,z)=>ground.height(x,z):undefined,inView:true});prop.current?.update(w.group,'basket');
 });
 return <group ref={holder}/>;
}
