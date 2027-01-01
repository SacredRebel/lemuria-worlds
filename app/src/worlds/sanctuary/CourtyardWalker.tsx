// Solo play in the courtyard, and in every flat world without a walker of its own (`place`): walks the player every frame
// and keeps the camera behind them. Nothing here turns the view but the player: a drag, or choosing the view from behind.
import {useEffect,useRef,type MutableRefObject} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {PerspectiveCamera,Vector3} from 'three';
import {isWorldInputPaused,worldInputRevision} from '../../plugs/world-input';
import type {Collider,Point} from './sanctuary';
import {comeRound,level,LEVEL_AFTER,runs} from '../../game/walk-thumb';
import {advanceKit,asMade,handsOf,madeWalk} from '../../game/kit-walk';
import {armRise,armRoom,newArm} from '../seven-worlds/gallery-camera';
import {armPastLowObjects,advance,cameraRelative,comeBehind,quarterOf,resolve,groundHeight,tallColliders,wrap,type Motion} from './courtyard-motion';
import {courtyardOccluders,landHeight} from './courtyard-land';

/** A direction being held: z -1 is forward. `until` ends it by itself (gamepad polls). `from` is where the body stood or was going. */
export type Hold={x:number;z:number;since:number;from:Point;until?:number;/** Pictures drawn while it is held. */frames?:number};
export type Holds=Map<string,Hold>;
const LOOK_HEIGHT=1.5,MIN_PITCH=-.12,MAX_PITCH=1.15;
/** What the camera meets in a world. `back` metres behind the player, looking down by `pitch`. */
export type Place={blockers:readonly Collider[];low?:readonly {x:number;z:number;r:number}[];land:(x:number,z:number)=>number;back:number;pitch:number;/** The underside of a roof above this spot, Infinity under the sky. */ceiling?:(x:number,z:number)=>number};
const courtyard:Place={blockers:[...tallColliders,...courtyardOccluders],land:landHeight,back:4.3,pitch:.07};
/** Where a held direction starts from: a quick second tap goes on from the step before it. */
export const holdFrom=(m:Motion):Point=>{const p=m.path[m.path.length-1]??m;return{x:p.x,z:p.z}};

export function CourtyardWalker({motion,holds,run,enabled,follow,calm,position,onMove,onQuarter,place=courtyard,above=false}:{
 motion:MutableRefObject<Motion>;holds:MutableRefObject<Holds>;run:{readonly current:boolean;/** The Run button is on, whatever the thumb does. */readonly keep?:boolean};
 enabled:boolean;follow:boolean;calm:boolean;position:Point;
 onMove:(p:Point)=>void;onQuarter:(quarter:number,yaw:number)=>void;place?:Place;/** Another camera has the picture; forward follows that one. */above?:boolean;
}){
 const {gl,camera,size}=useThree();
 // The picture is built again after another page was open: it looks where it looked before, and arrows and compass hear it.
 const yaw=motion.current.view??0,view=useRef({yaw,pitch:place.pitch,back:place.back,zoom:0,arm:newArm(),looked:-1e9,placed:false,high:NaN,quarter:quarterOf(yaw,0),told:0,behind:false,under:false,revision:worldInputRevision()});
 useEffect(()=>{onQuarter(view.current.quarter,view.current.yaw)},[]);// eslint-disable-line react-hooks/exhaustive-deps -- once, when it stands
 const published=useRef({x:NaN,z:NaN,at:0}),sent=useRef(new WeakSet<Point>());
 const eye=useRef(new Vector3()),aim=useRef(new Vector3());
 // A position set from outside (Return to center, leaving a shared room) moves the walker there. In a world of its own the
 // last step is walked, so a step asked for from the menu is seen when the menu closes.
 useEffect(()=>{
  const m=motion.current;if(sent.current.has(position)||m.path.includes(position))return;
  published.current={...position,at:0};if(position.x===m.x&&position.z===m.z)return;
  if(!m.go){const q=resolve(position);Object.assign(m,q,{y:groundHeight(q),vx:0,vz:0,speed:0,path:[]});return}
  const far=Math.hypot(m.x-position.x,m.z-position.z),k=Math.min(1,1/far),q=m.go(position,{x:position.x+(m.x-position.x)*k,z:position.z+(m.z-position.z)*k});
  Object.assign(m,{x:q.x,z:q.z,vx:0,vz:0,speed:0,path:[position]});
 },[position,motion]);
 // The world's own view changed (closer, further back), or the view from behind was chosen: come round behind the player.
 const first=useRef(true);
 useEffect(()=>{if(first.current)first.current=false;else{const v=view.current;v.pitch=place.pitch;v.zoom=0;if(follow)v.behind=true}},[follow,place.back,place.pitch]);
 useEffect(()=>{
  const el=gl.domElement,touch=el.style.touchAction,fingers=new Map<number,Point>();el.style.touchAction='none';
  const spread=()=>{const [a,b]=[...fingers.values()];return b?Math.hypot(a.x-b.x,a.z-b.z):0};
  const zoom=(by:number)=>{view.current.zoom=Math.max(-2.2,Math.min(5,view.current.zoom+by))};
  const down=(e:PointerEvent)=>{fingers.set(e.pointerId,{x:e.clientX,z:e.clientY})};
  const move=(e:PointerEvent)=>{
   const was=fingers.get(e.pointerId);if(!was)return;
   const before=spread();fingers.set(e.pointerId,{x:e.clientX,z:e.clientY});
   if(fingers.size>1){zoom((before-spread())*.02);return}
   const v=view.current;v.yaw-=(e.clientX-was.x)*.0052;v.pitch=Math.max(MIN_PITCH,Math.min(MAX_PITCH,v.pitch+(e.clientY-was.z)*.004));v.looked=performance.now();v.behind=false;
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
  if(above){const d=camera.getWorldDirection(aim.current);v.yaw=Math.atan2(-d.x,-d.z);v.pitch=place.pitch;v.zoom=0;v.behind=v.placed=false}
  let x=0,z=0;
  // A menu ends every held key and every step (what it sets itself comes after). Steps already asked for are finished behind an open activity.
  if(v.revision!==worldInputRevision()){v.revision=worldInputRevision();holds.current.clear();if(isWorldInputPaused()){m.path.length=0;m.vx=m.vz=m.speed=0}}
  if(!enabled||isWorldInputPaused())holds.current.clear();
  else for(const [name,h] of holds.current){
   if(h.until!==undefined&&now>h.until){holds.current.delete(name);continue}
   h.frames=(h.frames??0)+1;x+=h.x;z+=h.z;
  }
  const thumb=holds.current.get('thumb');if(thumb&&!v.behind)v.yaw-=comeRound(thumb.x,dt);
  if((x||z)&&now-v.looked>LEVEL_AFTER)v.pitch=level(v.pitch,place.pitch,dt);
  m.view=v.yaw;const dir=cameraRelative(x,z,v.yaw);
  if(!isWorldInputPaused()){if(asMade()){madeWalk(m);advance(m,{...dir,run:run.current},delta)}else{const stick=holds.current.get('thumb')??holds.current.get('gamepad'),full=Boolean(stick&&runs(stick));advanceKit(m,handsOf(dir.x,dir.z,{full,fast:Boolean(run.keep)||run.current&&!full}),delta)}}
  if(v.behind){v.yaw=calm?wrap(m.yaw+Math.PI):comeBehind(v.yaw,m,dt);v.behind=Math.abs(wrap(m.yaw+Math.PI-v.yaw))>.01}
  const quarter=quarterOf(v.yaw,v.quarter);
  if(quarter!==v.quarter||(v.behind||thumb)&&now-v.told>120||now-v.looked<250&&now-v.told>120){v.quarter=quarter;v.told=now;onQuarter(quarter,v.yaw)}
  const p=published.current,rested=m.speed===0&&!m.path.length;
  if((m.x!==p.x||m.z!==p.z)&&(rested||!m.path.length&&now-p.at>125)){const next={x:m.x,z:m.z};sent.current.add(next);published.current={...next,at:now};onMove(next)}
  if(above)return;
  // Camera: an orbit point behind the player, pulled in when a column, post or tree is in the way.
  const upright=size.width<size.height,shoulder=upright?.24:.42,back=(v.back+=(place.back-v.back)*(1-Math.exp(-6*dt)))+(upright?.7:0)+v.zoom,flat=Math.cos(v.pitch)*back;
  const sx=Math.cos(v.yaw)*shoulder,sz=-Math.sin(v.yaw)*shoulder,offset={x:Math.sin(v.yaw)*flat+sx,z:Math.cos(v.yaw)*flat+sz};
  const low=armPastLowObjects(m,offset,(LOOK_HEIGHT-.4+Math.sin(v.pitch)*back)/Math.max(.05,Math.tan(v.pitch+(upright?.52:.42))),place.low);
  if(!v.placed)v.arm=newArm();
  const room=Math.max(.24,armRoom(v.arm,m,offset,place.blockers,dt,.2,low));
  v.high=Number.isFinite(v.high)&&Math.abs(v.high-m.y)<2?v.high+(m.y-v.high)*(1-Math.exp(-11*dt)):m.y;const lift=v.high+LOOK_HEIGHT;
  aim.current.set(m.x+sx*room,lift,m.z+sz*room);
  eye.current.set(m.x+offset.x*room,lift+Math.sin(v.pitch)*back*room+armRise(flat*room),m.z+offset.z*room);
  eye.current.y=Math.max(eye.current.y,place.land(eye.current.x,eye.current.z)+.35);
  // Under a roof the camera comes in below its edge, not through it: lower already a little before it gets there.
  if(place.ceiling){const e=eye.current,dx=m.x-e.x,dz=m.z-e.z,l=Math.hypot(dx,dz)||1;let cap=Infinity;if(place.ceiling(m.x,m.z)<9||v.under){for(let s=0;s<=Math.min(l,2.4);s+=.6)cap=Math.min(cap,place.ceiling(e.x+dx/l*s,e.z+dz/l*s)-.28+s*.7);v.under=place.ceiling(e.x,e.z)<9}e.y=Math.min(e.y,Math.max(1.1,cap))}
  // The body is locked to the frame; only the vertical step up and the pull-in are eased, so nothing swims.
  camera.position.copy(eye.current);camera.lookAt(aim.current);v.placed=true;
 },-1);
 return null;
}
