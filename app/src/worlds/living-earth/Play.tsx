// The running game inside the canvas: reads every input, steps the walker, places the camera and reports what changed
// ten times a second. All rules are in the pure modules beside this file.
import {useEffect,useMemo,useRef,type MutableRefObject} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {PerspectiveCamera,Vector3,type Group} from 'three';
import {Character,type BodyMotion} from '../../avatar-pack/Character';
import type {HigherSelf} from '../../avatar-pack/higher-self';
import type {KitMove} from '../../avatar-pack/motion-kit';
import {isWorldInputPaused} from '../../plugs/world-input';
import {relative} from '../sanctuary/explore';
import {isInterior} from '../../game/place-interactions';
import {advanceFilm,sample,type Film} from './director';
import {useFilmHook} from './film-hook';
import {padLook,readPad,RIM,type Action} from './input';
import {pose,type Gait,type Land,type Move,type Solid} from './movement';
import type {Ground} from './terrain';
import {feetOn,stepKit,type Bed} from './kit-walk';
import {oldWalker} from '../../avatar-pack/old-walker';
import {runs} from '../../game/walk-thumb';
import type {Ride} from './kit/ride';
import {depthAt,footing,footingSlope,overWater,wading,waterAt} from './water';
import {back,boom,easeBoom,flyover,holdFree,type V3,type View} from './view';
import {placeWalker,roomOf,stepWalker,type House,type Walker} from './world-walk';

/** Live, frame-by-frame state shared with the interface through one ref. React sees only `Report`. */
/** An animal the player can use from here. */
export type Near={id:number;name:string;x:number;z:number;yaw:number;ride:boolean};
export type Sim={work?:{prop:import('../../avatar-pack/work-props').WorkKind;until:number;at?:Vector3};/** The horse being ridden (kit/ride.ts); only the kit walker carries it. */ride?:Ride|null;/** Where a horse may go; set while something can carry the rider. */roam?:((x:number,z:number)=>boolean)|null;bob?:number;/** Whom the player is talking to, and how tall they are: the camera comes over the player's shoulder (kit/talk-camera.ts). */talk?:{x:number;z:number;tall:number}|null;hands?:{left:Vector3;right:Vector3};body?:BodyMotion;animal?:Near|null;/** An animal just greeted: Life.tsx turns it to the player. */greet?:number|null;kitAct?:{act:KitMove|null;actId:number};walker:Walker;yaw:number;pitch:number;zoom:number;held:Set<Action>;sprintOn:boolean;crouch:boolean;jump:boolean;stick:{x:number;z:number};look:{x:number;y:number};free:V3|null;fly:number;goto:{x:number;z:number;yaw:number}|null;arrived:boolean;padHeld:number;moved:number;turned:number;jumped:number;sprinted:number;shared:readonly(string|null)[];
 /** A shot being directed or played (director.ts). While it is set the camera follows it; the player can still walk. */
 film?:Film|null;
 /** Lens for the photo camera, and where the camera stands now, so any view can become a key. */
 lens?:number;pose?:{eye:V3;look:V3;fov:number};
 /** While a shot plays: the ground the camera looks at. The page passes it on as the place the land gathers around. */
 focus?:V3};
export type Shown=View|'film';
export type Report={x:number;y:number;z:number;yaw:number;face:number;gait:Gait;speed:number;steep:number;house:House|null;room:string|null;interior:boolean;level:number;arrived:boolean;shown:Shown;/** Second of the shot, and the hour it asks for; null when no shot is set. */filmT?:number|null;filmHour?:number|null;filmPlaying?:boolean;moved:number;turned:number;jumped:number;sprinted:number};
declare global{interface Window{__livingEarth?:Report&{view:View;boom:number;fps:number;houses:number;grounded:boolean;/** The pace at which this body's own walk does not slide, in metres a second. */walks?:number;frames:number;shared:readonly(string|null)[];kit?:boolean;carried?:boolean;inside?:boolean;canJump?:boolean;bodyY?:number;groundY?:number}}}
export type Tuning={view:View;sensitivity:number;invert:boolean;reduced:boolean;indoorFirst:boolean;hold:boolean;paused:boolean};
const damp=(rate:number,dt:number)=>1-Math.exp(-rate*dt);

export function Play({sim,ground,houses,solids,tuning,self,act,tour,onAction,onReport}:{act?:{readonly current:string};sim:MutableRefObject<Sim>;ground:Ground;houses:MutableRefObject<House[]>;solids:MutableRefObject<(x:number,z:number)=>Solid[]>;tuning:MutableRefObject<Tuning>;self:HigherSelf;tour:readonly{x:number;z:number}[];onAction:(a:Action)=>void;onReport:(r:Report)=>void}){
 const land=useMemo<Land>(()=>({height:(x,z)=>footing(ground,x,z),slope:(x,z)=>footingSlope(ground,x,z),ready:(x,z)=>ground.ready(x,z),solids:(x,z)=>solids.current(x,z)}),[ground,solids]);
 const bed=useMemo<Bed>(()=>({height:(x,z)=>ground.height(x,z),water:(x,z)=>waterAt(ground,x,z)?.water.level??-Infinity}),[ground]);
 const rim=useRef(0),motion=useRef<BodyMotion['current']>({x:sim.current.walker.body.x,y:sim.current.walker.body.y,z:sim.current.walker.body.z,yaw:0,speed:0}),body=useRef<Group>(null),length=useRef(4),lift=useRef(0),pivotY=useRef<number|null>(null),since=useRef(1),fps=useRef(60),frames=useRef(0),side=useRef(0),drift=useRef(0),ahead=useRef(new Vector3());
 const camera=useThree(s=>s.camera);useFilmHook(sim,ground,()=>houses.current.length);
 useEffect(()=>()=>{delete window.__livingEarth},[]);
 useFrame((_,raw)=>{
  const s=sim.current,t=tuning.current,dt=Math.min(raw,.25),paused=t.paused||isWorldInputPaused();frames.current++;fps.current+=(1/Math.max(raw,.001)-fps.current)*.05;
  // Travel waits for the ground itself, never for a guess of it.
  if(s.goto){if(ground.ready(s.goto.x,s.goto.z)){s.walker=placeWalker(land,houses.current,s.goto.x,s.goto.z,s.goto.yaw);s.goto=null;s.arrived=true;pivotY.current=null}else s.arrived=false}
  let pad:ReturnType<typeof readPad>|null=null;
  if(!document.hidden&&document.hasFocus()){try{const p=Array.from(navigator.getGamepads?.()??[]).find(q=>q?.connected&&q.mapping==='standard');if(p){pad=readPad(p,s.padHeld);s.padHeld=pad.held;for(const a of pad.pressed)if(!paused)onAction(a)}else s.padHeld=0}catch{/* gamepads blocked */}}
  let mx=0,mz=0,sprint=false,walk=false,run=false;const kit=!oldWalker();
  if(!paused){
   const k=s.held;mx=Number(k.has('right'))-Number(k.has('left'));mz=Number(k.has('back'))-Number(k.has('forward'));
   if(!mx&&!mz){mx=s.stick.x;mz=s.stick.z;if(kit)run=runs({x:mx,z:mz});else if(Math.hypot(mx,mz)>=RIM)sprint=true}
   if(!mx&&!mz&&pad){mx=pad.move.x;mz=pad.move.z;run=runs({x:mx,z:mz})}
   sprint=sprint||(t.hold?k.has('sprint'):s.sprintOn)||Boolean(pad?.sprint);walk=k.has('walk')||Boolean(pad?.walk);
   let lx=s.look.x,ly=s.look.y;if(pad){const l=padLook(pad.look,dt,rim.current);rim.current=l.rim;lx+=l.x;ly+=l.y}else rim.current=0;
   if(lx||ly){s.yaw-=lx*t.sensitivity;s.pitch=Math.max(-1.25,Math.min(.75,s.pitch-ly*t.sensitivity*(t.invert?-1:1)));s.turned+=Math.abs(lx)+Math.abs(ly);drift.current=0}
  }
  s.look.x=s.look.y=0;
  // Water slows everybody: no running in it, and out of depth no jumping or ducking either.
  const afloat=s.walker.inside?'dry':wading(depthAt(ground,s.walker.body.x,s.walker.body.z)),here=s.walker.body.grounded?afloat:'dry';if(here!=='dry'&&(!kit||here==='wade')){sprint=run=false;walk=!kit}if(here==='swim'){s.crouch=false;s.jump=false}
  const dir=relative(mx,mz,s.yaw),filming=t.view==='free'||t.view==='flyover',move:Move={x:filming?0:dir.x,z:filming?0:dir.z,sprint,crouch:s.crouch&&!filming,walk,jump:s.jump&&!filming&&!paused};
  if(move.jump)s.jumped++;
  const was=s.walker.body;
  if(s.arrived&&!paused)s.walker=kit?stepKit(land,bed,houses.current,s.walker,{...move,run},dt):stepWalker(land,houses.current,s.walker,move,dt);
  const wantsUp=s.jump||s.held.has('jump');s.jump=false;
  const b=s.walker.body,speed=Math.hypot(b.vx,b.vz),gone=Math.hypot(b.x-was.x,b.z-was.z);if(gone<5){s.moved+=gone;if(b.gait==='sprint')s.sprinted+=gone}
  const m=motion.current;m.x=b.x;m.y=b.y;m.z=b.z;m.yaw=b.yaw;m.speed=paused?0:b.grounded?speed:Math.min(speed,1);m.mover=s.walker.mover;m.ground=kit?feetOn(bed,houses.current,s.walker):null;

  // Camera
  const place=roomOf(s.walker,houses.current),interior=Boolean(place?.room&&isInterior(place.room)),shown:Shown=s.film?.shot.keys.length?'film':t.view==='third'&&interior&&t.indoorFirst?'first':t.view;let filmHour:number|null=null;
  pivotY.current=pivotY.current===null||Math.abs(pivotY.current-b.y)>3?b.y:pivotY.current+(b.y-pivotY.current)*damp(b.grounded?14:20,dt);
  const low=s.crouch?.5:0,c=camera as PerspectiveCamera;let fov=62;
  if(body.current)body.current.visible=shown!=='first';
  if(shown==='film'&&s.film){
   const f=s.film,q=sample(f.shot,f.t,(x,z)=>ground.height(x,z));if(f.playing)s.film=advanceFilm(f,dt);
   camera.position.set(q.eye.x,q.eye.y,q.eye.z);camera.lookAt(q.look.x,q.look.y,q.look.z);filmHour=q.hour;
   // Land, grass, building detail and sun shadows gather where the camera looks, not where it stands.
   const d=Math.hypot(q.look.x-q.eye.x,q.look.y-q.eye.y,q.look.z-q.eye.z),at=(k:number)=>({x:q.eye.x+(q.look.x-q.eye.x)/d*k,y:q.eye.y+(q.look.y-q.eye.y)/d*k,z:q.eye.z+(q.look.z-q.eye.z)/d*k});let k=4;while(k<90&&at(k).y>ground.height(at(k).x,at(k).z)+1)k+=4;const g=at(Math.min(k,d>8?d:k));s.focus={x:g.x,y:ground.height(g.x,g.z),z:g.z};
   if(c.isPerspectiveCamera&&c.fov!==q.fov){c.fov=q.fov;c.updateProjectionMatrix()}fov=q.fov;
  }else if(shown==='flyover'){
   if(!paused&&!t.reduced)s.fly+=dt;const f=flyover(tour,s.fly,(x,z)=>overWater(ground,x,z));camera.position.set(f.eye.x,f.eye.y,f.eye.z);camera.lookAt(f.look.x,f.look.y,f.look.z);fov=52;
  }else{
   const look=back(s.yaw,s.pitch);
   if(shown==='free'){
    const at=s.free??{x:camera.position.x,y:camera.position.y,z:camera.position.z},v=(sprint?16:6)*dt;
    s.free=holdFree({x:at.x+dir.x*v,y:at.y+(Number(wantsUp)-Number(s.held.has('crouch')||s.crouch))*v*.7-mz*look.y*-v*.6,z:at.z+dir.z*v},{x:b.x,y:b.y,z:b.z},(x,z)=>overWater(ground,x,z));
    camera.position.set(s.free.x,s.free.y,s.free.z);fov=s.lens??50;
   }else{
    s.free=null;
    const eye=b.y+1.62-low;
    if(shown==='first'){const bob=!t.reduced&&b.grounded?Math.sin(s.moved*2.6)*Math.min(.028,speed*.006):0;camera.position.set(b.x,pivotY.current+1.62-low+bob+(b.y-pivotY.current)*.5,b.z);length.current=.6}
    else{
     const film=shown==='cinematic';if(film&&!t.reduced)drift.current+=dt;
     const yaw=s.yaw+(film?Math.sin(drift.current*.16)*.55:0),pitch=film?Math.max(-.5,Math.min(.18,s.pitch*.6+.02)):s.pitch,d=back(yaw,pitch),want=film?8.5:s.zoom;
     side.current+=((film?0:.42)*Math.min(1,length.current/2.5)-side.current)*damp(8,dt);
     const pivot={x:b.x+Math.cos(yaw)*side.current,y:pivotY.current+(film?1.15:1.58)-low,z:b.z-Math.sin(yaw)*side.current};
     const clear=boom(pivot,d,want,(x,z)=>overWater(ground,x,z),houses.current,s.walker.inside);
     length.current=Math.max(.35,easeBoom(length.current,clear,dt));camera.position.set(pivot.x+d.x*length.current,pivot.y+d.y*length.current,pivot.z+d.z*length.current);
     if(body.current)body.current.visible=length.current>.8;if(film)fov=40;
     look.x=d.x;look.y=d.y;look.z=d.z;
    }
    lift.current=eye;
   }
   camera.lookAt(camera.position.x-look.x,camera.position.y-look.y,camera.position.z-look.z);
  }
  if(!t.reduced&&(shown==='third'||shown==='first')&&b.gait==='sprint')fov+=6;
  if(c.isPerspectiveCamera&&Math.abs(c.fov-fov)>.05){c.fov+=(fov-c.fov)*damp(6,dt);c.updateProjectionMatrix()}

  camera.getWorldDirection(ahead.current);const e=camera.position,h=ahead.current;s.pose={eye:{x:e.x,y:e.y,z:e.z},look:{x:e.x+h.x*20,y:e.y+h.y*20,z:e.z+h.z*20},fov:c.fov};
  since.current+=raw;if(since.current<.1)return;since.current=0;
  const g=place?{x:0,z:0}:footingSlope(ground,b.x,b.z);
  const r:Report={x:b.x,y:b.y,z:b.z,yaw:s.yaw,face:b.yaw,gait:b.gait,speed,steep:Math.hypot(g.x,g.z),house:place?.house??null,room:place?.room?.name??null,interior,level:place?.level??0,arrived:s.arrived,shown,filmT:s.film?s.film.t:null,filmHour,filmPlaying:Boolean(s.film?.playing),moved:s.moved,turned:s.turned,jumped:s.jumped,sprinted:s.sprinted};
  window.__livingEarth={...r,house:null,view:t.view,boom:length.current,fps:fps.current,houses:houses.current.length,grounded:b.grounded,frames:frames.current,shared:s.shared};onReport(r);
 },-1);
 return<group ref={body}><Character act={act} appearance={self} motion={motion} animated bend={()=>pose(sim.current.walker.body,sim.current.crouch,tuning.current.reduced)}/></group>;
}
