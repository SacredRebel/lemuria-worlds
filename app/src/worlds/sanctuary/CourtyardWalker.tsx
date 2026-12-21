// Solo play in the courtyard: walks the player every frame and keeps the camera low behind them.
import {useEffect,useRef,type MutableRefObject} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {PerspectiveCamera,Vector3} from 'three';
import {isWorldInputPaused} from '../../plugs/world-input';
import type {Collider,Point} from './sanctuary';
import {cameraClearance} from '../seven-worlds/gallery-camera';
import {armPastLowObjects,HOLD_MS,advance,cameraRelative,quarterOf,resolve,groundHeight,tallColliders,trailBehind,type Motion} from './courtyard-motion';
import {courtyardOccluders,landHeight} from './courtyard-land';

/** A direction being held: z -1 is forward. `until` ends it by itself (gamepad polls). `walking` once it counts as held, not tapped. */
export type Hold={x:number;z:number;since:number;until?:number;frames?:number;walking?:boolean};
export type Holds=Map<string,Hold>;
const LOOK_HEIGHT=1.5,MIN_PITCH=-.12,MAX_PITCH=1.15;
const blockers:Collider[]=[...tallColliders,...courtyardOccluders];

export function CourtyardWalker({motion,holds,run,enabled,follow,calm,position,onMove,onQuarter}:{
 motion:MutableRefObject<Motion>;holds:MutableRefObject<Holds>;run:MutableRefObject<boolean>;
 enabled:boolean;follow:boolean;calm:boolean;position:Point;
 onMove:(p:Point)=>void;onQuarter:(quarter:number,yaw:number)=>void;
}){
 const {gl,camera,size}=useThree();
 const view=useRef({yaw:0,pitch:.07,zoom:0,room:1,looked:-1e9,placed:false,quarter:0,told:0});
 const published=useRef({x:NaN,z:NaN,at:0}),sent=useRef(new WeakSet<Point>());
 const eye=useRef(new Vector3()),aim=useRef(new Vector3());
 // A position set from outside (Return to center, leaving a shared room) moves the walker there.
 useEffect(()=>{
  const m=motion.current;if(sent.current.has(position)||m.path.includes(position))return;
  const q=resolve(position);Object.assign(m,q,{y:groundHeight(q),vx:0,vz:0,speed:0,path:[]});published.current={...position,at:0};
 },[position,motion]);
 useEffect(()=>{
  const el=gl.domElement,touch=el.style.touchAction,fingers=new Map<number,Point>();el.style.touchAction='none';
  const spread=()=>{const [a,b]=[...fingers.values()];return b?Math.hypot(a.x-b.x,a.z-b.z):0};
  const zoom=(by:number)=>{view.current.zoom=Math.max(-2.2,Math.min(5,view.current.zoom+by))};
  const down=(e:PointerEvent)=>{fingers.set(e.pointerId,{x:e.clientX,z:e.clientY})};
  const move=(e:PointerEvent)=>{
   const was=fingers.get(e.pointerId);if(!was)return;
   const before=spread();fingers.set(e.pointerId,{x:e.clientX,z:e.clientY});
   if(fingers.size>1){zoom((before-spread())*.02);return}
   const v=view.current;v.yaw-=(e.clientX-was.x)*.0052;v.pitch=Math.max(MIN_PITCH,Math.min(MAX_PITCH,v.pitch+(e.clientY-was.z)*.004));v.looked=performance.now();
  };
  const up=(e:PointerEvent)=>{fingers.delete(e.pointerId)};
  const wheel=(e:WheelEvent)=>{e.preventDefault();zoom(Math.sign(e.deltaY)*.4)};
  el.addEventListener('pointerdown',down);window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);el.addEventListener('wheel',wheel,{passive:false});
  return()=>{el.style.touchAction=touch;el.removeEventListener('pointerdown',down);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);el.removeEventListener('wheel',wheel)};
 },[gl]);
 // On an upright phone the button pad covers the lower edge, so the picture sits a little higher.
 useEffect(()=>{
  if(!(camera instanceof PerspectiveCamera)||size.width>=size.height)return;
  camera.setViewOffset(size.width,size.height,0,size.height*.14,size.width,size.height);
  return()=>camera.clearViewOffset();
 },[camera,size]);
 // Before the character (priority 0), so body, clip and camera all use this frame's position.
 useFrame((_,delta)=>{
  const m=motion.current,v=view.current,now=performance.now(),dt=Math.min(delta,.5);
  let x=0,z=0,longest=0;
  if(!enabled||isWorldInputPaused()){holds.current.clear();if(isWorldInputPaused())m.path.length=0}// steps already asked for are finished behind an open activity
  else for(const [name,h] of holds.current){
   if(h.until!==undefined&&now>h.until){holds.current.delete(name);continue}
   // A few frames as well as time: on a slow device a quick tap can outlast HOLD_MS.
   if(!h.walking){h.frames=(h.frames??0)+1;if(h.until===undefined&&(now-h.since<HOLD_MS||h.frames<4))continue;h.walking=true}
   x+=h.x;z+=h.z;longest=Math.max(longest,now-h.since);
  }
  const dir=cameraRelative(x,z,v.yaw);
  if(!isWorldInputPaused())advance(m,{...dir,run:run.current},delta);
  // Behind the player again once they have been walking a moment and are not looking around themselves.
  if(follow&&longest>650&&m.speed>.5&&now-v.looked>1600)v.yaw=trailBehind(v.yaw,m,dt,calm?.5:1.1);
  const quarter=quarterOf(v.yaw,v.quarter);
  if(quarter!==v.quarter||(now-v.told>200&&longest>0)||now-v.looked<250&&now-v.told>120){v.quarter=quarter;v.told=now;onQuarter(quarter,v.yaw)}
  const p=published.current,rested=m.speed===0&&!m.path.length;
  if((m.x!==p.x||m.z!==p.z)&&(rested||!m.path.length&&now-p.at>125)){const next={x:m.x,z:m.z};sent.current.add(next);published.current={...next,at:now};onMove(next)}
  // Camera: an orbit point behind the player, pulled in when a column, post or tree is in the way.
  const upright=size.width<size.height,shoulder=upright?.24:.42,back=(upright?5:4.3)+v.zoom,flat=Math.cos(v.pitch)*back;
  const sx=Math.cos(v.yaw)*shoulder,sz=-Math.sin(v.yaw)*shoulder,offset={x:Math.sin(v.yaw)*flat+sx,z:Math.cos(v.yaw)*flat+sz};
  const free=Math.max(.24,Math.min(cameraClearance(m,offset,blockers,.2),armPastLowObjects(m,offset,(LOOK_HEIGHT-.4+Math.sin(v.pitch)*back)/Math.max(.05,Math.tan(v.pitch+(upright?.52:.42))))));
  v.room=v.placed?v.room+(free-v.room)*(1-Math.exp(-(free<v.room?16:3)*dt)):free;
  const lift=m.y+LOOK_HEIGHT;
  aim.current.set(m.x+sx*v.room,lift,m.z+sz*v.room);
  eye.current.set(m.x+offset.x*v.room,lift+Math.sin(v.pitch)*back*v.room+(1-v.room)*.35,m.z+offset.z*v.room);
  eye.current.y=Math.max(eye.current.y,landHeight(eye.current.x,eye.current.z)+.35);
  // The body is locked to the frame; only the vertical step up and the pull-in are eased, so nothing swims.
  camera.position.copy(eye.current);camera.lookAt(aim.current);v.placed=true;
 },-1);
 return null;
}
