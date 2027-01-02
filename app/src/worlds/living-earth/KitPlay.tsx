// The walker, camera and body from ready-made kits: ecctrl (a floating-capsule controller on Rapier physics) runs,
// sprints and jumps over a heightfield of the real ground, camera-controls (drei's CameraControls) carries the four
// walking views, and the motion kit's mocap clips move the body. Mark's world, houses, saves and inputs are untouched:
// keys, touch stick and gamepad still go through Sim, and indoors his residence walk (doors, stairs, floors) still runs.
// Outdoors on slow frames Mark's land walk moves the body too (kit/steady.ts), because ecctrl needs a real frame rate.
// So it does in the lake (water.ts): the physics ground is the lake bed, and people wade, slow down and float.
// Loaded lazily; Play.tsx (the home-made walker) stands in while this loads or if physics cannot start.
import {talkView,type TalkView} from './kit/talk-camera';
import {useEffect,useMemo,useRef,useState,type MutableRefObject} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {CameraControls} from '@react-three/drei';
import {CuboidCollider,CylinderCollider,HeightfieldCollider,Physics,RigidBody,type RapierRigidBody} from '@react-three/rapier';
import {comeRound,level,LEVEL_AFTER} from '../../game/walk-thumb';
import Ecctrl,{useJoystickControls} from 'ecctrl';
import {Euler,Group,Mesh,MeshBasicMaterial,PerspectiveCamera,Matrix4,PlaneGeometry,Quaternion,Vector3} from 'three';
import {Character,type BodyMotion} from '../../avatar-pack/Character';
import type {HigherSelf} from '../../avatar-pack/higher-self';
import type {LayerInput} from '../../avatar-pack/body-layer';
import type {KitDrive} from '../../avatar-pack/motion-kit';
import {isWorldInputPaused,worldInputRevision} from '../../plugs/world-input';
import {relative} from '../sanctuary/explore';
import {isInterior} from '../../game/place-interactions';
import {inRect} from '../residences/residence-walk';
import {advanceFilm,sample} from './director';
import {useFilmHook} from './film-hook';
import {padLook,readPad,RIM,type Action} from './input';
import {gaitOf,pose,type Body,type Gait,type Land,type Move,type Solid} from './movement';
import {toLocal,type Ground} from './terrain';
import {shutAt} from './world-walk';
import {RAIL,THICK,type Bridge} from './ways';
import {depthAt,footing,footingSlope,overWater,wading} from './water';
import {back,boom,easeBoom,flyover,holdFree,type View} from './view';
import {enter,placeWalker,roomOf,stepWalker,type House} from './world-walk';
import type {Report,Shown,Sim,Tuning} from './Play';
import {emitKit} from './kit/events';
import {ctrlTap,stepRate,stopDrag} from './kit/feel-math';
import {Steady} from './kit/steady';
import {comeBehind,lean,RIDE,rider,stepRide,tiltOf} from './kit/ride';
import Feel from './kit/Feel';
import {surfaceAt} from './kit/surface';
import Fade from './kit/Fade';

/** Capsule: half height, radius and the float under it (ecctrl keeps the capsule hovering by a spring). */
const CH=.5,CR=.3,FLOAT=.2,FEET=CH+CR+FLOAT;
/** Mark's paces (movement.ts SPEED): jog by default, V walks, Shift sprints, Z crouches. */
const PACE={crouch:1.6,walk:2.2,jog:4.4,sprint:7.4};
/** The ground patch under the player: 96 m square, a sample every 2 m, moved in 16 m steps. */
const PATCH=96,SAMPLE=2,STEP=16;
/** The four walking views: distance from the head, how far over the right shoulder, and the start tilt. */
// base = the distance at the default zoom (4.6); the wheel scales it within min..max.
const RIG:Record<'third'|'far'|'first'|'drone',{base:number;min:number;max:number;side:number;polar:number}>={
 third:{base:4.2,min:1.6,max:7,side:.45,polar:1.42},far:{base:8.7,min:4.5,max:16,side:0,polar:1.25},first:{base:1e-4,min:1e-4,max:1e-4,side:0,polar:1.57},drone:{base:37,min:24,max:70,side:0,polar:.42}};
/** ecctrl's floating ray only sees colliders whose body carries userData (it filters on userData.excludeEcctrlRay). */
const GROUND={ground:true};
/** The most of a late picture that the camera makes up for while somebody gets on or off a horse, seconds. */
const LATE=.05;
const damp=(rate:number,dt:number)=>1-Math.exp(-rate*dt);
/** Coyote time: a jump still works this long after walking off an edge. */
const COYOTE=.12,JUMP=6.1;
/** Weight: the time constant (s) to reach the pace (stopping: stopDrag). ecctrl's own constants are per frame, so they
 *  are set from the frame rate to feel the same at 30 and at 120 fps. */
const SPEED_UP=.14;
type Walking=keyof typeof RIG;
const walking=(v:Shown):v is Walking=>v in RIG;

/** A bridge for the body to walk on: a thin box a stretch, and its rails. */
export function deckBoxes(b:Bridge){
 const out:{half:[number,number,number];at:[number,number,number];turn:[number,number,number]}[]=[],box=(ax:number,ay:number,az:number,bx:number,by:number,bz:number,half:number,tall:number)=>{const l=Math.hypot(bx-ax,bz-az),e=new Euler(0,Math.atan2(az-bz,bx-ax),Math.atan2(by-ay,l),'YZX');e.reorder('XYZ');out.push({half:[Math.hypot(l,by-ay)/2+.02,tall/2,half],at:[(ax+bx)/2,(ay+by)/2-tall/2,(az+bz)/2],turn:[e.x,e.y,e.z]})};
 b.line.forEach(([bx,bz,by],i)=>{if(!i)return;const[ax,az,ay]=b.line[i-1],l=Math.hypot(bx-ax,bz-az)||1,nx=(bz-az)/l*(b.half+RAIL),nz=-(bx-ax)/l*(b.half+RAIL);box(ax,ay,az,bx,by,bz,b.half+RAIL+.06,THICK);for(const s of[1,-1])box(ax+nx*s,ay+1.12,az+nz*s,bx+nx*s,by+1.12,bz+nz*s,.06,1.12);
  if(b.closed&&i===b.line.length-1)box(bx-nx,by+1.12,bz-nz,bx+nx,by+1.12,bz+nz,.06,1.12)});
 return out;
}
function Patch({ground,solids,at,rev}:{ground:Ground;solids:(x:number,z:number)=>readonly Solid[];at:{x:number;z:number};rev:number}){
 const n=PATCH/SAMPLE,{heights,trunks,decks}=useMemo(()=>{
  // Rapier wants heights column by column: x outer, z inner (as in the Playground editor's eco walk).
  const h:number[]=[];for(let c=0;c<=n;c++)for(let r=0;r<=n;r++)h.push(ground.land(at.x-PATCH/2+c*SAMPLE,at.z-PATCH/2+r*SAMPLE));
  const t=solids(at.x,at.z).filter(s=>Math.abs(s.x-at.x)<PATCH/2&&Math.abs(s.z-at.z)<PATCH/2);
  return{heights:h,trunks:t,decks:ground.ways.bridges.flatMap(b=>b.line.some(q=>Math.abs(q[0]-at.x)<PATCH/2+20&&Math.abs(q[1]-at.z)<PATCH/2+20)?deckBoxes(b):[])};
 // rev: rebuilt when detailed land tiles arrive, or the body would walk on the coarse overview's heights (ecctrl's ray
 // then starts under that surface, loses the ground and crawls).
 },[ground,solids,at.x,at.z,n,rev]);// eslint-disable-line react-hooks/exhaustive-deps
 return<RigidBody type="fixed" colliders={false} position={[at.x,0,at.z]} userData={GROUND}>
  <HeightfieldCollider args={[n,n,heights,{x:PATCH,y:1,z:PATCH}]}/>
  {trunks.map((s,i)=><CylinderCollider key={i} args={[2,s.r]} position={[s.x-at.x,ground.height(s.x,s.z)+1.5,s.z-at.z]}/>)}
  {decks.map((d,i)=><CuboidCollider key={'deck'+i} args={d.half} position={[d.at[0]-at.x,d.at[1],d.at[2]-at.z]} rotation={d.turn}/>)}
 </RigidBody>;
}

/** An invisible copy of the patch for the camera to bump into (camera-controls tests against meshes, not physics). */
function useCameraGround(ground:Ground,at:{x:number;z:number},rev:number){
 return useMemo(()=>{const g=new PlaneGeometry(PATCH,PATCH,PATCH/4,PATCH/4);g.rotateX(-Math.PI/2);const p=g.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,overWater(ground,at.x+p.getX(i),at.z+p.getZ(i))+.3);g.computeBoundingSphere();
  const m=new Mesh(g,new MeshBasicMaterial({visible:false}));m.position.set(at.x,0,at.z);m.updateMatrixWorld();return m},[ground,at.x,at.z,rev]);// eslint-disable-line react-hooks/exhaustive-deps
}

/** Whom the player's body looks at: the nearest villager in front within 6 m (kit/Life.tsx lists them), else where the camera looks. */
function facing(b:Body,s:Sim,old:Vector3|null,ground:Ground){
 const v=old??new Vector3();if(s.talk)return v.set(s.talk.x,ground.height(s.talk.x,s.talk.z)+s.talk.tall*.92,s.talk.z);let best=6,hit=false;for(const o of window.__life?.near?.()??[]){const dx=o.x-b.x,dz=o.z-b.z,d=Math.hypot(dx,dz);if(d<best&&d>.3&&(dx*Math.sin(b.yaw)+dz*Math.cos(b.yaw))/d>.1){best=d;hit=true;v.set(o.x,o.y,o.z)}}
 if(!hit){const k=back(s.yaw,s.pitch);v.set(b.x-k.x*12,b.y+1.55-k.y*12,b.z-k.z*12)}return v;
}

export default function KitPlay({sim,ground,houses,solids,tuning,self,act,tour,onAction,onReport}:{act?:{readonly current:string};sim:MutableRefObject<Sim>;ground:Ground;houses:MutableRefObject<House[]>;solids:MutableRefObject<(x:number,z:number)=>Solid[]>;tuning:MutableRefObject<Tuning>;self:HigherSelf;tour:readonly{x:number;z:number}[];onAction:(a:Action)=>void;onReport:(r:Report)=>void}){
 const land=useMemo<Land>(()=>({height:(x,z)=>footing(ground,x,z),slope:(x,z)=>footingSlope(ground,x,z),ready:(x,z)=>ground.ready(x,z),solids:(x,z)=>solids.current(x,z)}),[ground,solids]);
 const solidsAt=useMemo(()=>(x:number,z:number)=>solids.current(x,z),[solids]);
 const snap=(v:number)=>Math.round(v/STEP)*STEP,start=sim.current.walker.body;
 const [at,setAt]=useState({x:snap(start.x),z:snap(start.z)}),[pace,setPace]=useState<keyof typeof PACE>('jog'),[carried,setCarried]=useState(true);
 const [rev,setRev]=useState(0),tiles=useRef(ground.loaded);
 const camGround=useCameraGround(ground,at,rev);
 const rb=useRef<RapierRigidBody>(null),face=useRef<Group>(null),controls=useRef<CameraControls>(null),body=useRef<Group>(null);
 const rim=useRef(0),mounting=useRef(0),drive=useRef<KitDrive['current']>({base:'idle',act:null,actId:0,speed:0}),seen=useRef(0),landing=useRef(0),buffer=useRef(0),mv=useRef<Move>({x:0,z:0,sprint:false,crouch:false,walk:false,jump:false}),motion=useRef<BodyMotion['current']>({x:start.x,y:start.y,z:start.z,yaw:start.yaw,speed:0}),since=useRef(1),fps=useRef(60),frames=useRef(0),held=useRef(0),prev=useRef<Body>(start),boomLen=useRef(4),drift=useRef(0),phase=useRef(.6),foot=useRef<0|1>(0),sprinting=useRef(false),lead=useRef({x:0,z:0}),pivotY=useRef<number|null>(null),fall=useRef(0),halts=useRef(worldInputRevision());
 // `kinematic`: the capsule is a kinematic body that Mark's walk carries along (indoors, or on slow frames); else physics moves it.
 const shown=useRef<Shown>('third');// the view drawn now, read by Fade
 const seat=useRef({k:0,hands:{left:new Vector3(),right:new Vector3()}}),up=useRef(0);// the saddle: how far in it, and how much higher the eyes are
 // Where the horse may go: ground that is here, no wall, trunk or closed building, and no deeper than its knees.
 const roam=useMemo(()=>(x:number,z:number)=>ground.ready(x,z)&&depthAt(ground,x,z)<.6&&!shutAt({x,z})&&!houses.current.some(q=>inRect(q.core,toLocal({x,z},q.at),RIDE.body))&&!solids.current(x,z).some(q=>Math.hypot(q.x-x,q.z-z)<q.r+RIDE.body*.75),[ground,houses,solids]);
 useEffect(()=>{const s=sim.current;s.roam=roam;s.hands=seat.current.hands;s.body=motion;return()=>{s.roam=s.ride=null}},[roam,sim]);
 const steady=useRef<Steady|null>(null);steady.current??=new Steady();const kinematic=useRef(false),wet=useRef(false);
 const [,wake]=useState(0);
 const [weight,setWeight]=useState({acc:8,drag:.15,hz:0});
 const sense=useRef<Partial<LayerInput>>({}),toward=useRef({yaw:0,k:0}),talking=useRef<{on:boolean;k:number;view:TalkView|null}>({on:false,k:0,view:null});
 const camera=useThree(s=>s.camera),ahead=useRef(new Vector3());useFilmHook(sim,ground,()=>houses.current);const joy=useJoystickControls.getState,looked=useRef(-1e9);
 const q=useMemo(()=>new Quaternion(),[]),v=useMemo(()=>new Vector3(),[]);

 // ecctrl listens for gamepads itself; Mark's reader (input.ts) owns them, so tell ecctrl each pad has gone.
 useEffect(()=>{const off=()=>window.setTimeout(()=>window.dispatchEvent(new Event('gamepaddisconnected')),0);window.addEventListener('gamepadconnected',off);off();
  return()=>{window.removeEventListener('gamepadconnected',off);joy().resetJoystick();joy().releaseAllButtons();delete window.__livingEarth}},[joy]);// joy is the store's stable getter
 // Ctrl alone crouches (a tap, toggled on release); Ctrl with another key stays the browser's shortcut, so Mark's key
 // handler (which leaves every Ctrl combination alone) needs no change and Ctrl stays unbindable.
 useEffect(()=>{const tap=ctrlTap(),typing=(e:Event)=>e.target instanceof HTMLElement&&(e.target.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
  const key=(e:KeyboardEvent)=>{if(tap.key(e.code,e.type==='keydown')&&!typing(e)&&!tuning.current.paused&&!isWorldInputPaused()&&!document.querySelector('.earth-sheet'))onAction('crouch')},spoil=()=>tap.spoil();
  window.addEventListener('keydown',key);window.addEventListener('keyup',key);window.addEventListener('pointerdown',spoil);window.addEventListener('blur',spoil);
  return()=>{window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('pointerdown',spoil);window.removeEventListener('blur',spoil)}},[onAction,tuning]);
 // Test hook (only with ?kittest): lift the body to drop it from a height.
 useEffect(()=>{if(!new URLSearchParams(location.search).has('kittest'))return;(window as unknown as {__kitTest?:object}).__kitTest={drop:(h:number)=>{const r=rb.current;if(!r)return;const p=r.translation();r.setTranslation({x:p.x,y:p.y+h,z:p.z},true);r.setLinvel({x:0,y:0,z:0},true)},rb,sim,camera};return()=>{delete (window as unknown as {__kitTest?:object}).__kitTest}},[camera,sim]);
 useEffect(()=>{const c=controls.current;if(!c)return;const step=c.update.bind(c);c.update=dt=>step(mounting.current?Math.min(dt,LATE):dt);
  // Look stays Mark's (drag, pointer lock, pad, sensitivity, invert); the rig only follows, eases and avoids the ground.
  c.mouseButtons.left=c.mouseButtons.right=c.mouseButtons.middle=c.mouseButtons.wheel=0;c.touches.one=c.touches.two=c.touches.three=0;c.smoothTime=.12;c.draggingSmoothTime=.08},[]);

 // Input: Mark's keys, touch stick and pad, turned into ecctrl's joystick (direction, run) and its jump button.
 useFrame((_,raw)=>{
  const s=sim.current,t=tuning.current,paused=t.paused||isWorldInputPaused(),dt=Math.min(raw,.25);frames.current++;
  // ecctrl fills its ref only when it renders again after the body was made; if nothing else asks it to, the walker never starts.
  if(!rb.current&&frames.current%5===0)wake(v=>v+1);
  fps.current+=(1/Math.max(raw,.001)-fps.current)*.05;
  let pad:ReturnType<typeof readPad>|null=null;
  if(!document.hidden&&document.hasFocus()){try{const p=Array.from(navigator.getGamepads?.()??[]).find(g=>g?.connected&&g.mapping==='standard');if(p){pad=readPad(p,s.padHeld);s.padHeld=pad.held;for(const a of pad.pressed)if(!paused)onAction(a)}else s.padHeld=0}catch{/* gamepads blocked */}}
  let mx=0,mz=0,sprint=false,slow=false;
  if(!paused){
   const k=s.held;mx=Number(k.has('right'))-Number(k.has('left'));mz=Number(k.has('back'))-Number(k.has('forward'));
   if(!mx&&!mz){mx=s.stick.x;mz=s.stick.z;const n=Math.hypot(mx,mz);if(n>=RIM)sprint=true;else if(n>0&&n<.55)slow=true}
   if(!mx&&!mz&&pad){mx=pad.move.x;mz=pad.move.z;const n=Math.hypot(mx,mz);if(n>0&&n<.55)slow=true}
   sprint=sprint||k.has('sprint')||s.sprintOn||Boolean(pad?.sprint);slow=slow||k.has('walk')||Boolean(pad?.walk);
   let lx=s.look.x,ly=s.look.y;if(pad){const l=padLook(pad.look,dt,rim.current);rim.current=l.rim;lx+=l.x;ly+=l.y}else rim.current=0;
   if(lx||ly){s.yaw-=lx*t.sensitivity;s.pitch=Math.max(-1.25,Math.min(.75,s.pitch-ly*t.sensitivity*(t.invert?-1:1)));s.turned+=Math.abs(lx)+Math.abs(ly);drift.current=0;looked.current=performance.now()}
   if(s.stick.x||s.stick.z){s.yaw-=comeRound(s.stick.x,dt);if(s.ride&&!t.reduced&&performance.now()-looked.current>LEVEL_AFTER)s.yaw+=comeBehind(s.ride,s.yaw,s.stick,dt);if(t.view!=='first'&&performance.now()-looked.current>LEVEL_AFTER)s.pitch=level(s.pitch,-.16,dt)}
  }
  s.look.x=s.look.y=0;
  // Water slows everybody: no running in it, and out of depth no jumping or ducking either (the same rule as Play.tsx).
  const here=s.walker.inside||!s.walker.body.grounded?'dry':wading(depthAt(ground,s.walker.body.x,s.walker.body.z));if(here!=='dry'){sprint=false;slow=true}if(here==='swim'){s.crouch=false;s.jump=false}
  const film=t.view==='free'||t.view==='flyover',moving=!film&&!paused&&s.arrived&&(mx||mz),dir=relative(mx,mz,s.yaw);
  const want:keyof typeof PACE=s.crouch?'crouch':slow?'walk':'jog';if(want!==pace)setPace(want);
  // ecctrl turns the joystick angle into a heading: heading = angle − π/2, and a heading θ walks along (sin θ, cos θ).
  if(s.ride){s.crouch=false;s.jump=false}
  if(moving&&!s.ride)joy().setJoystick(1,Math.atan2(dir.x,dir.z)+Math.PI/2,sprint&&!s.crouch);else joy().resetJoystick();
  const jump=!film&&!paused&&s.arrived&&s.jump;s.jump=false;if(jump){s.jumped++;held.current=0}
  // Jump buffer: keep ecctrl's button down until the body lifts off, at most 0.25 s (one frame is missed when its ground ray bounces).
  // The frame of the press never uses it up, and a long frame counts as 0.06 s: one slow frame used to swallow the jump whole.
  const lifting=kinematic.current||(rb.current?.linvel().y??0)>1.5;buffer.current=jump?.25:lifting?0:Math.max(0,buffer.current-Math.min(dt,.06));if(buffer.current>0)joy().pressButton1();else joy().releaseAllButtons();
  if(s.held.has('jump')||pad?.pressed.includes('jump'))held.current+=dt;else held.current=99;
  mv.current={x:moving?dir.x:0,z:moving?dir.z:0,sprint,crouch:s.crouch&&!film,walk:slow,jump} satisfies Move;
  const hz=Math.max(20,Math.round(fps.current/15)*15);if(hz!==weight.hz&&frames.current%30===0&&rb.current){const kg=rb.current.mass();setWeight({acc:SPEED_UP*hz,drag:kg*stopDrag(hz),hz})}
 },-3);

 // After the physics step: read the body back into Sim (or run Mark's indoor walk), place the camera, report.
 useFrame((_,raw)=>{
  const s=sim.current,t=tuning.current,r=rb.current,dt=Math.min(raw,.25),paused=t.paused||isWorldInputPaused();if(!r)return;
  const m:Move=mv.current;
  if(s.goto)s.ride=null;// travelling: the horse stays where it is
  if(s.goto){if(ground.ready(s.goto.x,s.goto.z)){s.walker=placeWalker(land,houses.current,s.goto.x,s.goto.z,s.goto.yaw);s.goto=null;s.arrived=true;const b=s.walker.body,inside=Boolean(s.walker.inside);const carry=inside||!steady.current!.fast;kinematic.current=carry;r.setBodyType(carry?2:0,true);setCarried(carry);r.setTranslation({x:b.x,y:b.y+FEET+.05,z:b.z},true);r.setLinvel({x:0,y:0,z:0},true);setAt({x:snap(b.x),z:snap(b.z)})}else s.arrived=false}
  // A menu, a card or a chat ends the walk: nothing is drawn while a menu is open, so without this the body would glide on when it closes.
  if(s.ride&&(paused||halts.current!==worldInputRevision()))s.ride.v=0;
  if((paused||halts.current!==worldInputRevision())&&s.walker.body.grounded){s.walker={...s.walker,body:{...s.walker.body,vx:0,vz:0}};if(!kinematic.current)r.setLinvel({x:0,y:r.linvel().y,z:0},true)}halts.current=worldInputRevision();
  const was=s.walker.body,fast=steady.current!.frame(raw,was.grounded);let b:Body;
  // In the lake too, until the water is well below the knee again (a gap between the two depths, so the shore never flickers).
  const depth=s.walker.inside?0:depthAt(ground,was.x,was.z);wet.current=wet.current?depth>.12:wading(depth)!=='dry';
  if(s.ride){
   // In the saddle the horse walks and the body is carried, as in the water.
   if(!kinematic.current){kinematic.current=true;r.setBodyType(2,true);setCarried(true)}
   const h=s.ride,n=stepRide(h,m,s.arrived&&!paused?dt:0,roam,(x,z)=>ground.height(x,z)),at=rider(n??{...h,t:0}),v=n&&dt>0?Math.hypot(n.x-h.x,n.z-h.z)/dt:0,yaw=n?.yaw??h.yaw;
   s.ride=n;seat.current.k=at.k;b={x:at.x,y:ground.height(at.x,at.z),z:at.z,vx:Math.sin(yaw)*v,vy:0,vz:Math.cos(yaw)*v,yaw:at.yaw,grounded:true,sinceGround:0,sinceJump:Infinity,gait:'idle',landed:was.landed+dt};b.gait=gaitOf(b,{crouch:false},false);
   s.walker={body:b,inside:null};up.current=at.k;r.setNextKinematicTranslation({x:b.x,y:b.y+FEET,z:b.z});
  }else if(s.walker.inside||!fast||wet.current){
   // Indoors, in the water, and outdoors on slow frames: Mark's walk moves the body; the capsule is carried along as a kinematic body.
   if(!kinematic.current){kinematic.current=true;r.setBodyType(2,true);setCarried(true)}
   s.walker=stepWalker(land,houses.current,s.walker,{...m,jump:m.jump},s.arrived&&!paused?dt:0);b=s.walker.body;
   r.setNextKinematicTranslation({x:b.x,y:b.y+FEET,z:b.z});
  }else{
   if(kinematic.current){kinematic.current=false;r.setBodyType(0,true);r.setTranslation({x:was.x,y:was.y+FEET,z:was.z},true);r.setLinvel({x:was.vx,y:Math.max(0,was.vy),z:was.vz},true);setCarried(false)}
   const p=r.translation(),lv=r.linvel(),floor=ground.height(p.x,p.z);
   // Safety net: never under the terrain (the patch can arrive a few frames after the body, or a patch edge can let it slip). It ends a fall, never a jump that has just begun.
   if(p.y-FEET<floor-.3){p.y=floor+FEET;r.setTranslation({x:p.x,y:p.y,z:p.z},true);lv.y=Math.max(0,lv.y);r.setLinvel({x:lv.x,y:lv.y,z:lv.z},true)}
   const feet=p.y-FEET,grounded=feet-floor<.32&&lv.y<1.5;
   // Hold jump to rise higher: for a short while, the climb loses speed more slowly.
   if(!grounded&&lv.y>0&&held.current<.28)r.setLinvel({x:lv.x,y:lv.y+9*dt,z:lv.z},true);
   if(face.current){face.current.getWorldQuaternion(q);v.set(0,0,1).applyQuaternion(q)}
   const yaw=face.current?Math.atan2(v.x,v.z):was.yaw;
   b={x:p.x,y:grounded?Math.max(feet,floor):feet,z:p.z,vx:lv.x,vy:lv.y,vz:lv.z,yaw,grounded,sinceGround:grounded?0:was.sinceGround+dt,sinceJump:m.jump?0:was.sinceJump+dt,gait:'idle',landed:grounded&&!was.grounded?0:was.landed+dt};
   b.gait=gaitOf(b,m,false);s.walker={body:b,inside:null};
   // No creep: standing with no input, the last few cm/s go at once (ecctrl's float spring has no friction).
   if(grounded&&!m.x&&!m.z&&Math.hypot(lv.x,lv.z)<.25&&lv.y<.5)r.setLinvel({x:0,y:lv.y,z:0},true);
   const h=houses.current.find(q=>inRect(q.core,toLocal(b,q.at)));
   if(h){s.walker=enter(b,h);kinematic.current=true;r.setBodyType(2,true);setCarried(true)}
  }
  if(!s.walker.inside){const b=s.walker.body;if(Math.abs(b.x-at.x)>STEP||Math.abs(b.z-at.z)>STEP)setAt({x:snap(b.x),z:snap(b.z)});
  }
  b=s.walker.body;
  // Coyote time: walked off an edge a moment ago and jump was asked for (ecctrl's own jump needs ground under it).
  if(!kinematic.current&&!b.grounded&&buffer.current>0&&b.sinceGround<COYOTE&&b.vy<.5){const lv=r.linvel();r.setLinvel({x:lv.x,y:JUMP*(m.sprint?1.1:1),z:lv.z},true);buffer.current=0}
  const speed=Math.hypot(b.vx,b.vz),gone=Math.hypot(b.x-was.x,b.z-was.z);
  // The shared events (kit/events.ts) for the feel and sound layers: footfalls by gait cadence, lift-off, touch-down, sprint.
  if(!paused&&s.arrived&&gone<5){
   if(was.grounded&&!b.grounded&&b.vy>1.5)emitKit({type:'jump',x:b.x,y:b.y,z:b.z});
   // Impact = the fastest fall of this flight (ecctrl's spring already slows the body a little before it counts as down).
   if(!b.grounded)fall.current=Math.max(fall.current,-b.vy);
   else{if(!was.grounded&&(was.sinceGround>.15||was.vy<-3)){emitKit({type:'land',x:b.x,y:b.y,z:b.z,impact:Math.max(fall.current,-was.vy,0)});phase.current=.5}fall.current=0}
   if(b.grounded&&speed>.3){phase.current+=stepRate(speed)*dt;if(phase.current>=1){phase.current-=1;foot.current=foot.current?0:1;emitKit({type:'step',x:b.x,y:b.y,z:b.z,speed,foot:foot.current})}}else if(b.grounded)phase.current=.6;
   const sp=b.grounded?b.gait==='sprint':sprinting.current;if(sp!==sprinting.current){sprinting.current=sp;emitKit({type:'sprint',on:sp})}
  }if(gone<5){s.moved+=gone;if(b.gait==='sprint')s.sprinted+=gone}
  // The body's move: one-off acts from the game (punch, kick, wave, dances), else a base move by state and speed.
  const ask=s.kitAct,dv=drive.current;const work=s.work;if(work&&(performance.now()>work.until||s.ride||speed>.35||paused))s.work=undefined;dv.workProp=s.work?.prop;if(ask&&ask.actId!==seen.current){seen.current=ask.actId;dv.act=ask.act;dv.actId++;if(ask.act)emitKit({type:'act',move:ask.act})}
  // Sprinting into a wall while still pushing on: the body staggers (the hit reaction).
  if(!s.ride&&Math.hypot(was.vx,was.vz)>5&&speed<1.5&&b.grounded&&Math.hypot(mv.current.x,mv.current.z)>.5){dv.act='hit';dv.actId++}
  landing.current=b.landed===0&&was.vy<-3?.3:Math.max(0,landing.current-dt);
  if(dv.act&&/^(dance|wave|sit|talk|work)/.test(dv.act)&&speed>.6)dv.act=null;if(dv.act!=='sit')s.seat=null;
  dv.speed=speed;dv.base=landing.current>0?'jumpLand':s.crouch?(speed>.3?'crouchWalk':'crouchIdle'):!b.grounded?(b.vy>.5?'jumpStart':'jumpAir'):speed<.15?'idle':speed<3?'walk':speed<6?'jog':'run';
  const mo=motion.current;mo.x=b.x;mo.y=b.y;mo.z=b.z;mo.yaw=b.yaw;mo.speed=paused?0:b.grounded?speed:Math.min(speed,1);prev.current=b;
  // Talking, the body turns to the other person, and stays so until it walks on.
  {const h=toward.current;if(s.talk)h.yaw=Math.atan2(s.talk.x-b.x,s.talk.z-b.z);h.k=Math.max(0,Math.min(1,h.k+(s.talk?1:speed>.3||!b.grounded||s.goto?-1:0)*dt*4));if(h.k)mo.yaw+=Math.atan2(Math.sin(h.yaw-mo.yaw),Math.cos(h.yaw-mo.yaw))*h.k*h.k*(3-2*h.k)}
  if(s.seat){mo.x=s.seat.x;mo.y=s.seat.y;mo.z=s.seat.z;mo.yaw=s.seat.yaw}
  if(s.ride){const at=rider(s.ride),tilt=tiltOf(s.ride,(x,z)=>ground.height(x,z)),high=RIDE.seat+(s.bob??0),off=lean(tilt,s.ride.yaw,high);
   mo.x+=off.x*at.k;mo.z+=off.z*at.k;mo.y=b.y+(ground.height(s.ride.x,s.ride.z)-b.y)*at.k+at.up+(off.y-RIDE.seat)*at.k;mo.lean={x:tilt.x*at.k,z:tilt.z*at.k};mo.speed=0;dv.speed=0;dv.base='idle';dv.seat=seat.current}else{up.current=0;dv.seat=undefined;mo.lean=undefined}

  // Camera
  const place=roomOf(s.walker,houses.current),interior=Boolean(place?.room&&isInterior(place.room)),view:Shown=s.film?.shot.keys.length?'film':t.view==='third'&&interior&&t.indoorFirst?'first':t.view;shown.current=view;let filmHour:number|null=null;if(view!=='free')s.free=null;
  const c=controls.current,cam=camera as PerspectiveCamera,low=s.crouch?.5:0;let fov=62;
  // Our own boom already keeps clear of the ground; only the view from above needs the camera library's rays at it.
  if(c){c.enabled=walking(view);c.colliderMeshes=view==='drone'&&!s.walker.inside?[camGround]:[]}
  if(walking(view)&&c){
   // A little lead toward where the body is going and a soft vertical follow (landings don't jolt); none when motion is reduced.
   // While getting on or off, and just after, a picture that comes late does not make the camera leap to catch up.
   mounting.current=s.ride&&(s.ride.t<1||s.ride.leaving)?.8:Math.max(0,mounting.current-dt);const soft=mounting.current?Math.min(dt,LATE):dt;
   const calm=t.reduced||view==='first',k=calm?0:.07,ld=lead.current;ld.x+=(b.vx*k-ld.x)*damp(3,soft);ld.z+=(b.vz*k-ld.z)*damp(3,soft);
   const eye=b.y+1.58-low+RIDE.eye*up.current,py=pivotY.current;pivotY.current=calm||py===null||Math.abs(eye-py)>3?eye:py+(eye-py)*damp(s.ride?8:b.grounded?12:5,soft);
   // The drone cannot look through a roof: indoors it holds the far view's boom instead.
   const rig=RIG[view==='drone'&&s.walker.inside?'far':view],head={x:b.x+ld.x,y:pivotY.current,z:b.z+ld.z};
   // Inside a building the boom is Mark's (walls and ceilings); outside camera-controls keeps it off the ground.
   const dist=Math.max(rig.min,Math.min(rig.max,(rig.base+(view==='third'?RIDE.back*up.current:0))*s.zoom/4.6));
   const yaw=s.yaw,polar=view==='drone'&&!s.walker.inside?Math.max(.2,Math.min(.9,rig.polar+s.pitch*.5)):Math.max(.25,Math.min(2.6,Math.PI/2+s.pitch));
   const side=rig.side*Math.min(1,dist/2.5);
   if(view==='first'){c.minDistance=c.maxDistance=1e-4;c.moveTo(b.x,b.y+1.62-low+up.current,b.z,false);c.dollyTo(1e-4,false);c.rotateTo(yaw,polar,true)}
   else{
    const pivot={x:head.x+Math.cos(yaw)*side,y:head.y,z:head.z-Math.sin(yaw)*side};
    // Indoors and out, the boom stops short of the ground, walls and every building (camera-controls only sees the ground).
    // The drone looks down from high above any roof; only camera-controls' ground check applies to it outdoors.
    const clear=view==='drone'&&!s.walker.inside?dist:boom(pivot,back(yaw,polar-Math.PI/2),dist,(x,z)=>overWater(ground,x,z),houses.current,s.walker.inside);
    boomLen.current=Math.max(.35,easeBoom(boomLen.current,clear,dt));
    c.minDistance=.3;c.maxDistance=rig.max;c.moveTo(pivot.x,pivot.y,pivot.z,false);c.rotateTo(yaw,polar,true);c.dollyTo(boomLen.current,clear>=dist-.01);
   }
   if(body.current)body.current.visible=view!=='first'&&c.distance>.8;
   if(view==='drone'&&!s.walker.inside)fov=50;
  }else{
   if(body.current)body.current.visible=view!=='first';
   if(view==='film'&&s.film){ // a directed shot (director.ts), the same as in Play.tsx
    const f=s.film,q=sample(f.shot,f.t,(x,z)=>ground.height(x,z));if(f.playing)s.film=advanceFilm(f,dt);
    camera.position.set(q.eye.x,q.eye.y,q.eye.z);camera.lookAt(q.look.x,q.look.y,q.look.z);filmHour=q.hour;
    // Land, grass, building detail and sun shadows gather where the camera looks, not where it stands.
    const d=Math.hypot(q.look.x-q.eye.x,q.look.y-q.eye.y,q.look.z-q.eye.z),along=(k:number)=>({x:q.eye.x+(q.look.x-q.eye.x)/d*k,y:q.eye.y+(q.look.y-q.eye.y)/d*k,z:q.eye.z+(q.look.z-q.eye.z)/d*k});let k=4;while(k<90&&along(k).y>ground.height(along(k).x,along(k).z)+1)k+=4;const g=along(Math.min(k,d>8?d:k));s.focus={x:g.x,y:ground.height(g.x,g.z),z:g.z};
    if(cam.isPerspectiveCamera&&cam.fov!==q.fov){cam.fov=q.fov;cam.updateProjectionMatrix()}fov=q.fov;
   }else if(view==='flyover'){if(!paused&&!t.reduced)s.fly+=dt;const f=flyover(tour,s.fly,(x,z)=>overWater(ground,x,z));camera.position.set(f.eye.x,f.eye.y,f.eye.z);camera.lookAt(f.look.x,f.look.y,f.look.z);fov=52}
   else if(view==='free'){const fr=s.free??{x:camera.position.x,y:camera.position.y,z:camera.position.z},k=(m.sprint?16:6)*dt;
    s.free=holdFree({x:fr.x+mv.current.x*k,y:fr.y+(Number(s.held.has('jump'))-Number(s.held.has('crouch')))*k*.7,z:fr.z+mv.current.z*k},{x:b.x,y:b.y,z:b.z},(x,z)=>overWater(ground,x,z));
    camera.position.set(s.free.x,s.free.y,s.free.z);const lk=back(s.yaw,s.pitch);camera.lookAt(s.free.x-lk.x,s.free.y-lk.y,s.free.z-lk.z);fov=s.lens??50}
   else{ // cinematic: Mark's slow drifting boom
    if(!t.reduced)drift.current+=dt;const yaw=s.yaw+Math.sin(drift.current*.16)*.55,pitch=Math.max(-.5,Math.min(.18,s.pitch*.6+.02)),d=back(yaw,pitch),pivot={x:b.x,y:b.y+1.15-low+RIDE.eye*up.current,z:b.z};
    boomLen.current=Math.max(.35,easeBoom(boomLen.current,boom(pivot,d,8.5,(x,z)=>overWater(ground,x,z),houses.current,s.walker.inside),dt));
    camera.position.set(pivot.x+d.x*boomLen.current,pivot.y+d.y*boomLen.current,pivot.z+d.z*boomLen.current);camera.lookAt(pivot.x,pivot.y,pivot.z);fov=40}
  }
  // FOV kick on sprint (62 → 70), eased in and out by the damp below.
  if(!t.reduced&&(view==='third'||view==='far'||view==='first')&&sprinting.current)fov+=8;
  if(s.talk&&talking.current.view)fov=talking.current.view.fov;
  if(cam.isPerspectiveCamera&&Math.abs(cam.fov-fov)>.05){cam.fov+=(fov-cam.fov)*damp(6,dt);cam.updateProjectionMatrix()}

  // Where the camera stands and looks now, so any view can become a key of a shot.
  camera.getWorldDirection(ahead.current);const e=camera.position,h=ahead.current;s.pose={eye:{x:e.x,y:e.y,z:e.z},look:{x:e.x+h.x*20,y:e.y+h.y*20,z:e.z+h.z*20},fov:cam.fov};
  since.current+=raw;if(since.current<.1)return;since.current=0;
  if(ground.loaded!==tiles.current){tiles.current=ground.loaded;setRev(v=>v+1)}
  const g=place?{x:0,z:0}:footingSlope(ground,b.x,b.z);
  const rep:Report={x:b.x,y:b.y,z:b.z,yaw:s.yaw,face:b.yaw,gait:b.gait as Gait,speed,steep:Math.hypot(g.x,g.z),house:place?.house??null,room:place?.room?.name??null,interior,level:place?.level??0,arrived:s.arrived,shown:view,filmT:s.film?s.film.t:null,filmHour,filmPlaying:Boolean(s.film?.playing),moved:s.moved,turned:s.turned,jumped:s.jumped,sprinted:s.sprinted};
  window.__livingEarth={...rep,house:null,view:t.view,boom:c?.distance??boomLen.current,fps:fps.current,houses:houses.current.length,grounded:b.grounded,frames:frames.current,shared:s.shared,kit:true,carried:kinematic.current,inside:Boolean(s.walker.inside),canJump:Boolean((r?.userData as {canJump?:boolean}|undefined)?.canJump),bodyY:r?.translation().y,groundY:land.height(b.x,b.z)};onReport(rep);
 },-1.5);

 // Changing view glides: from where the camera was, seen from the body, to where the new view puts it. Off when motion is reduced.
 const glide=useRef({view:'' as Shown|'',t:1,from:new Vector3(),turn:new Quaternion(),last:new Vector3(),lastTurn:new Quaternion(),eye:new Vector3(),aim:new Vector3(),m:new Matrix4(),q:new Quaternion()});
 useFrame((_,raw)=>{const g=glide.current,view=shown.current,b=sim.current.walker.body,c=controls.current;
  if(view!==g.view){const both=g.view!==''&&walking(view)&&walking(g.view);g.t=both&&!tuning.current.reduced?0:1;g.from.copy(g.last);g.turn.copy(g.lastTurn);g.view=view}
  if(g.t<1&&c&&walking(view)){
   g.t=Math.min(1,g.t+Math.min(raw,.05)/.45);const k=g.t*g.t*(3-2*g.t);c.getPosition(g.eye,false);c.getTarget(g.aim,false);g.m.lookAt(g.eye,g.aim,camera.up);g.q.setFromRotationMatrix(g.m);
   camera.position.set(b.x+g.from.x,b.y+g.from.y,b.z+g.from.z).lerp(g.eye,k);camera.quaternion.copy(g.turn).slerp(g.q,k);camera.updateMatrixWorld();
   if(body.current)body.current.visible=camera.position.distanceTo(g.aim.set(b.x,b.y+1.55,b.z))>.55;
  }
  g.last.set(camera.position.x-b.x,camera.position.y-b.y,camera.position.z-b.z);g.lastTurn.copy(camera.quaternion);
  // Somebody talks: over the shoulder and back again. The player's own camera goes on underneath, so it returns to where it was.
  const s0=sim.current,tk=talking.current,to=s0.talk;
  if(to&&!tk.on&&(walking(view)||view==='cinematic'))tk.view=talkView(b,{...to,y:s0.walker.inside?b.y:ground.height(to.x,to.z)},(camera as PerspectiveCamera).aspect<1,(from,dir,want)=>boom(from,dir,want,(x,z)=>overWater(ground,x,z),houses.current,s0.walker.inside),solids.current(b.x,b.z));
  tk.on=Boolean(to);tk.k=tuning.current.reduced?Number(tk.on):Math.max(0,Math.min(1,tk.k+(tk.on?1:-1)*Math.min(raw,.1)/.42));
  if(tk.k>0&&tk.view){const k=tk.k*tk.k*(3-2*tk.k),{eye,aim}=tk.view;g.eye.set(eye.x,eye.y,eye.z);g.m.lookAt(g.eye,g.aim.set(aim.x,aim.y,aim.z),camera.up);g.q.setFromRotationMatrix(g.m);
   camera.position.lerp(g.eye,k);camera.quaternion.slerp(g.q,k);camera.updateMatrixWorld();if(body.current)body.current.visible=Math.hypot(camera.position.x-b.x,camera.position.z-b.z)>.45}
  // what the body can feel: the ground under each foot outdoors, and the villager or traveller nearest to it
  const s=sense.current,out=!sim.current.walker.inside&&!wet.current;s.planted=b.grounded&&out&&!sim.current.ride;s.ground=out?ground.height.bind(ground):undefined;s.look=facing(b,sim.current,s.look??null,ground);s.reach=sim.current.work?.at?{side:'Right',at:sim.current.work.at,weight:1}:null;
 },-.5);

 const p0=sim.current.walker.body;
 return<>
  <CameraControls ref={controls} makeDefault={false}/>
  <Physics gravity={[0,-18,0]} timeStep="vary" updatePriority={-2}>
   {/* keyed by place: a fixed RigidBody keeps its first position when the prop changes, so a moved patch must remount */}
   <Patch key={at.x+','+at.z} ground={ground} solids={solidsAt} at={at} rev={rev}/>
   <Ecctrl ref={rb as never} position={[p0.x,p0.y+FEET+.05,p0.z]} capsuleHalfHeight={CH} capsuleRadius={CR} floatHeight={FLOAT} characterInitDir={p0.yaw}
    /* neither of its two targets: ecctrl's own camera is off, and its mouse and touch handlers would only swallow ours */
    camListenerTarget={'none' as never} disableFollowCam camMoveSpeed={0} camZoomSpeed={0} camCollision={false} followLight={false} disableControl={carried||tuning.current.paused}
    maxVelLimit={PACE[pace]} accDeltaTime={weight.acc} dragDampingC={weight.drag} sprintMult={PACE.sprint/PACE.jog} jumpVel={6.1} sprintJumpMult={1.1} turnSpeed={18} fallingGravityScale={1.6} fallingMaxVel={-30} autoBalance={false}>
    <group ref={face}/>
   </Ecctrl>
  </Physics>
  <Fade on={()=>walking(shown.current)&&shown.current!=='first'} head={()=>{const b=sim.current.walker.body,o=sim.current.talk;if(o)return{x:o.x,y:ground.height(o.x,o.z)+o.tall*.9,z:o.z};return{x:b.x,y:b.y+1.45+RIDE.eye*up.current,z:b.z}}}/>
  <Feel reduced={()=>tuning.current.reduced} dusty={()=>!sim.current.walker.inside} under={(x,y,z)=>surfaceAt(ground,null,x,y,z)}/>
  <group ref={body}><Character act={act} appearance={self} motion={motion} kit={drive} animated sense={sense} bend={()=>pose(sim.current.walker.body,sim.current.crouch,tuning.current.reduced)}/></group>
 </>;
}
