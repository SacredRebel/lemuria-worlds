// The walker, camera and body from ready-made kits: ecctrl (a floating-capsule controller on Rapier physics) runs,
// sprints and jumps over a heightfield of the real ground, camera-controls (drei's CameraControls) carries the four
// walking views, and the motion kit's mocap clips move the body. Mark's world, houses, saves and inputs are untouched:
// keys, touch stick and gamepad still go through Sim, and indoors his residence walk (doors, stairs, floors) still runs.
// Loaded lazily; Play.tsx (the home-made walker) stands in while this loads or if physics cannot start.
import {useEffect,useMemo,useRef,useState,type MutableRefObject} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {CameraControls} from '@react-three/drei';
import {CylinderCollider,HeightfieldCollider,Physics,RigidBody,type RapierRigidBody} from '@react-three/rapier';
import Ecctrl,{useJoystickControls} from 'ecctrl';
import {Group,Mesh,MeshBasicMaterial,PerspectiveCamera,PlaneGeometry,Quaternion,Vector3} from 'three';
import {Character} from '../../avatar-pack/Character';
import type {HigherSelf} from '../../avatar-pack/higher-self';
import type {KitDrive} from '../../avatar-pack/motion-kit';
import {isWorldInputPaused} from '../../plugs/world-input';
import {relative} from '../sanctuary/explore';
import {isInterior} from '../../game/place-interactions';
import {inRect} from '../residences/residence-walk';
import {readPad,RIM,type Action} from './input';
import {gaitOf,pose,type Body,type Gait,type Land,type Move,type Solid} from './movement';
import {toLocal,type Ground} from './terrain';
import {back,boom,easeBoom,flyover,holdFree,type View} from './view';
import {enter,placeWalker,roomOf,stepWalker,type House} from './world-walk';
import type {Report,Sim,Tuning} from './Play';

/** Capsule: half height, radius and the float under it (ecctrl keeps the capsule hovering by a spring). */
const CH=.5,CR=.3,FLOAT=.2,FEET=CH+CR+FLOAT;
/** Mark's paces (movement.ts SPEED): jog by default, Z walks, Shift sprints, C crouches. */
const PACE={crouch:1.6,walk:2.2,jog:4.4,sprint:7.4};
/** The ground patch under the player: 96 m square, a sample every 2 m, moved in 16 m steps. */
const PATCH=96,SAMPLE=2,STEP=16;
/** The four walking views: distance from the head, how far over the right shoulder, and the start tilt. */
// base = the distance at the default zoom (4.6); the wheel scales it within min..max.
const RIG:Record<'third'|'far'|'first'|'drone',{base:number;min:number;max:number;side:number;polar:number}>={
 third:{base:4.2,min:1.6,max:7,side:.45,polar:1.42},far:{base:8.7,min:4.5,max:16,side:0,polar:1.25},first:{base:1e-4,min:1e-4,max:1e-4,side:0,polar:1.57},drone:{base:37,min:24,max:70,side:0,polar:.42}};
/** ecctrl's floating ray only sees colliders whose body carries userData (it filters on userData.excludeEcctrlRay). */
const GROUND={ground:true};
const damp=(rate:number,dt:number)=>1-Math.exp(-rate*dt);
type Walking=keyof typeof RIG;
const walking=(v:View):v is Walking=>v in RIG;

function Patch({ground,solids,at}:{ground:Ground;solids:(x:number,z:number)=>readonly Solid[];at:{x:number;z:number}}){
 const n=PATCH/SAMPLE,{heights,trunks}=useMemo(()=>{
  // Rapier wants heights column by column: x outer, z inner (as in the Playground editor's eco walk).
  const h:number[]=[];for(let c=0;c<=n;c++)for(let r=0;r<=n;r++)h.push(ground.height(at.x-PATCH/2+c*SAMPLE,at.z-PATCH/2+r*SAMPLE));
  const t=solids(at.x,at.z).filter(s=>Math.abs(s.x-at.x)<PATCH/2&&Math.abs(s.z-at.z)<PATCH/2);
  return{heights:h,trunks:t};
 },[ground,solids,at.x,at.z,n]);
 return<RigidBody type="fixed" colliders={false} position={[at.x,0,at.z]} userData={GROUND}>
  <HeightfieldCollider args={[n,n,heights,{x:PATCH,y:1,z:PATCH}]}/>
  {trunks.map((s,i)=><CylinderCollider key={i} args={[2,s.r]} position={[s.x-at.x,ground.height(s.x,s.z)+1.5,s.z-at.z]}/>)}
 </RigidBody>;
}

/** An invisible copy of the patch for the camera to bump into (camera-controls tests against meshes, not physics). */
function useCameraGround(ground:Ground,at:{x:number;z:number}){
 return useMemo(()=>{const g=new PlaneGeometry(PATCH,PATCH,PATCH/4,PATCH/4);g.rotateX(-Math.PI/2);const p=g.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,ground.height(at.x+p.getX(i),at.z+p.getZ(i))+.3);g.computeBoundingSphere();
  const m=new Mesh(g,new MeshBasicMaterial({visible:false}));m.position.set(at.x,0,at.z);m.updateMatrixWorld();return m},[ground,at.x,at.z]);
}

export default function KitPlay({sim,ground,houses,solids,tuning,self,tour,onAction,onReport}:{sim:MutableRefObject<Sim>;ground:Ground;houses:MutableRefObject<House[]>;solids:MutableRefObject<(x:number,z:number)=>Solid[]>;tuning:MutableRefObject<Tuning>;self:HigherSelf;tour:readonly{x:number;z:number}[];onAction:(a:Action)=>void;onReport:(r:Report)=>void}){
 const land=useMemo<Land>(()=>({height:(x,z)=>ground.height(x,z),slope:(x,z)=>ground.slope(x,z),ready:(x,z)=>ground.ready(x,z),solids:(x,z)=>solids.current(x,z)}),[ground,solids]);
 const solidsAt=useMemo(()=>(x:number,z:number)=>solids.current(x,z),[solids]);
 const snap=(v:number)=>Math.round(v/STEP)*STEP,start=sim.current.walker.body;
 const [at,setAt]=useState({x:snap(start.x),z:snap(start.z)}),[pace,setPace]=useState<keyof typeof PACE>('jog'),[indoor,setIndoor]=useState(Boolean(sim.current.walker.inside));
 const camGround=useCameraGround(ground,at);
 const rb=useRef<RapierRigidBody>(null),face=useRef<Group>(null),controls=useRef<CameraControls>(null),body=useRef<Group>(null);
 const drive=useRef<KitDrive['current']>({base:'idle',act:null,actId:0,speed:0}),seen=useRef(0),landing=useRef(0),buffer=useRef(0),mv=useRef<Move>({x:0,z:0,sprint:false,crouch:false,walk:false,jump:false}),motion=useRef({x:start.x,y:start.y,z:start.z,yaw:start.yaw,speed:0}),since=useRef(1),fps=useRef(60),frames=useRef(0),held=useRef(0),prev=useRef<Body>(start),shown=useRef<View>('third'),boomLen=useRef(4),drift=useRef(0);
 const camera=useThree(s=>s.camera);const joy=useJoystickControls.getState;
 const q=useMemo(()=>new Quaternion(),[]),v=useMemo(()=>new Vector3(),[]);

 // ecctrl listens for gamepads itself; Mark's reader (input.ts) owns them, so tell ecctrl each pad has gone.
 useEffect(()=>{const off=()=>window.setTimeout(()=>window.dispatchEvent(new Event('gamepaddisconnected')),0);window.addEventListener('gamepadconnected',off);off();
  return()=>{window.removeEventListener('gamepadconnected',off);joy().resetJoystick();joy().releaseAllButtons();delete window.__livingEarth}},[joy]);// joy is the store's stable getter
 useEffect(()=>{const c=controls.current;if(!c)return;c.colliderMeshes=[camGround];
  // Look stays Mark's (drag, pointer lock, pad, sensitivity, invert); the rig only follows, eases and avoids the ground.
  c.mouseButtons.left=c.mouseButtons.right=c.mouseButtons.middle=c.mouseButtons.wheel=0;c.touches.one=c.touches.two=c.touches.three=0;c.smoothTime=.12;c.draggingSmoothTime=.08},[camGround]);

 // Input: Mark's keys, touch stick and pad, turned into ecctrl's joystick (direction, run) and its jump button.
 useFrame((_,raw)=>{
  const s=sim.current,t=tuning.current,paused=t.paused||isWorldInputPaused(),dt=Math.min(raw,.25);frames.current++;fps.current+=(1/Math.max(raw,.001)-fps.current)*.05;
  let pad:ReturnType<typeof readPad>|null=null;
  if(!document.hidden&&document.hasFocus()){try{const p=Array.from(navigator.getGamepads?.()??[]).find(g=>g?.connected&&g.mapping==='standard');if(p){pad=readPad(p,s.padHeld);s.padHeld=pad.held;for(const a of pad.pressed)if(!paused||a==='journal'||a==='map'||a==='pack')onAction(a)}else s.padHeld=0}catch{/* gamepads blocked */}}
  let mx=0,mz=0,sprint=false,slow=false;
  if(!paused){
   const k=s.held;mx=Number(k.has('right'))-Number(k.has('left'));mz=Number(k.has('back'))-Number(k.has('forward'));
   if(!mx&&!mz){mx=s.stick.x;mz=s.stick.z;const n=Math.hypot(mx,mz);if(n>=RIM)sprint=true;else if(n>0&&n<.55)slow=true}
   if(!mx&&!mz&&pad){mx=pad.move.x;mz=pad.move.z;const n=Math.hypot(mx,mz);if(n>0&&n<.55)slow=true}
   sprint=sprint||(t.hold?k.has('sprint'):s.sprintOn)||Boolean(pad?.sprint);slow=slow||k.has('walk')||Boolean(pad?.walk);
   let lx=s.look.x,ly=s.look.y;if(pad){lx+=pad.look.x*2.6*dt;ly+=pad.look.z*2*dt}
   if(lx||ly){s.yaw-=lx*t.sensitivity;s.pitch=Math.max(-1.25,Math.min(.75,s.pitch-ly*t.sensitivity*(t.invert?-1:1)));s.turned+=Math.abs(lx)+Math.abs(ly);drift.current=0}
  }
  s.look.x=s.look.y=0;
  const film=t.view==='free'||t.view==='flyover',moving=!film&&!paused&&s.arrived&&(mx||mz),dir=relative(mx,mz,s.yaw);
  const want:keyof typeof PACE=s.crouch?'crouch':slow?'walk':'jog';if(want!==pace)setPace(want);
  // ecctrl turns the joystick angle into a heading: heading = angle − π/2, and a heading θ walks along (sin θ, cos θ).
  if(moving)joy().setJoystick(1,Math.atan2(dir.x,dir.z)+Math.PI/2,sprint&&!s.crouch);else joy().resetJoystick();
  const jump=!film&&!paused&&s.arrived&&s.jump;s.jump=false;if(jump){s.jumped++;buffer.current=.25;held.current=0}
  // Jump buffer: keep ecctrl's button down until the body lifts off, at most 0.25 s (one frame is missed when its ground ray bounces).
  const lifting=(rb.current?.linvel().y??0)>1.5;buffer.current=lifting?0:Math.max(0,buffer.current-dt);if(buffer.current>0)joy().pressButton1();else joy().releaseAllButtons();
  if(s.held.has('jump')||pad?.pressed.includes('jump'))held.current+=dt;else held.current=99;
  mv.current={x:moving?dir.x:0,z:moving?dir.z:0,sprint,crouch:s.crouch&&!film,walk:slow,jump} satisfies Move;
 },-3);

 // After the physics step: read the body back into Sim (or run Mark's indoor walk), place the camera, report.
 useFrame((_,raw)=>{
  const s=sim.current,t=tuning.current,r=rb.current,dt=Math.min(raw,.25),paused=t.paused||isWorldInputPaused();if(!r)return;
  const m:Move=mv.current;
  if(s.goto){if(ground.ready(s.goto.x,s.goto.z)){s.walker=placeWalker(land,houses.current,s.goto.x,s.goto.z,s.goto.yaw);s.goto=null;s.arrived=true;const b=s.walker.body,inside=Boolean(s.walker.inside);r.setBodyType(inside?2:0,true);setIndoor(inside);r.setTranslation({x:b.x,y:b.y+FEET+.05,z:b.z},true);r.setLinvel({x:0,y:0,z:0},true);setAt({x:snap(b.x),z:snap(b.z)})}else s.arrived=false}
  const was=s.walker.body;let b:Body;
  if(s.walker.inside){
   // Indoors: Mark's residence walk moves the body; the capsule is carried along as a kinematic body.
   s.walker=stepWalker(land,houses.current,s.walker,{...m,jump:m.jump},s.arrived&&!paused?dt:0);b=s.walker.body;
   r.setNextKinematicTranslation({x:b.x,y:b.y+FEET,z:b.z});
   if(!s.walker.inside){r.setBodyType(0,true);r.setLinvel({x:b.vx,y:Math.max(0,b.vy),z:b.vz},true);setIndoor(false)}
  }else{
   const p=r.translation(),lv=r.linvel(),floor=ground.height(p.x,p.z);
   // Safety net: never under the terrain (the patch can arrive a few frames after the body, or a patch edge can let it slip).
   if(p.y-FEET<floor-.3){p.y=floor+FEET;r.setTranslation({x:p.x,y:p.y,z:p.z},true);r.setLinvel({x:lv.x,y:0,z:lv.z},true);lv.y=0}
   const feet=p.y-FEET,grounded=feet-floor<.32&&lv.y<1.5;
   // Hold jump to rise higher: for a short while, the climb loses speed more slowly.
   if(!grounded&&lv.y>0&&held.current<.28)r.setLinvel({x:lv.x,y:lv.y+9*dt,z:lv.z},true);
   if(face.current){face.current.getWorldQuaternion(q);v.set(0,0,1).applyQuaternion(q)}
   const yaw=face.current?Math.atan2(v.x,v.z):was.yaw;
   b={x:p.x,y:grounded?Math.max(feet,floor):feet,z:p.z,vx:lv.x,vy:lv.y,vz:lv.z,yaw,grounded,sinceGround:grounded?0:was.sinceGround+dt,sinceJump:m.jump?0:was.sinceJump+dt,gait:'idle',landed:grounded&&!was.grounded?0:was.landed+dt};
   b.gait=gaitOf(b,m,false);s.walker={body:b,inside:null};
   const h=houses.current.find(q=>inRect(q.core,toLocal(b,q.at)));
   if(h){s.walker=enter(b,h);r.setBodyType(2,true);setIndoor(true)}
   if(Math.abs(b.x-at.x)>STEP||Math.abs(b.z-at.z)>STEP)setAt({x:snap(b.x),z:snap(b.z)});
  }
  b=s.walker.body;const speed=Math.hypot(b.vx,b.vz),gone=Math.hypot(b.x-was.x,b.z-was.z);if(gone<5){s.moved+=gone;if(b.gait==='sprint')s.sprinted+=gone}
  // The body's move: one-off acts from the game (punch, kick, wave, dances), else a base move by state and speed.
  const ask=s.kitAct,dv=drive.current;if(ask&&ask.actId!==seen.current){seen.current=ask.actId;dv.act=ask.act;dv.actId++}
  // Sprinting into a wall while still pushing on: the body staggers (the hit reaction).
  if(Math.hypot(was.vx,was.vz)>5&&speed<1.5&&b.grounded&&Math.hypot(mv.current.x,mv.current.z)>.5){dv.act='hit';dv.actId++}
  landing.current=b.landed===0&&was.vy<-3?.3:Math.max(0,landing.current-dt);
  if(dv.act&&/^(dance|wave|sit|talk)/.test(dv.act)&&speed>.6)dv.act=null;
  dv.speed=speed;dv.base=landing.current>0?'jumpLand':s.crouch?(speed>.3?'crouchWalk':'crouchIdle'):!b.grounded?(b.vy>.5?'jumpStart':'jumpAir'):speed<.15?'idle':speed<3?'walk':speed<6?'jog':'run';
  const mo=motion.current;mo.x=b.x;mo.y=b.y;mo.z=b.z;mo.yaw=b.yaw;mo.speed=paused?0:b.grounded?speed:Math.min(speed,1);prev.current=b;

  // Camera
  const place=roomOf(s.walker,houses.current),interior=Boolean(place?.room&&isInterior(place.room)),view:View=t.view==='third'&&interior&&t.indoorFirst?'first':t.view;shown.current=view;
  const c=controls.current,cam=camera as PerspectiveCamera,low=s.crouch?.5:0;let fov=62;
  if(c)c.enabled=walking(view);
  if(walking(view)&&c){
   const rig=RIG[view],head={x:b.x,y:b.y+1.58-low,z:b.z};
   // Inside a building the boom is Mark's (walls and ceilings); outside camera-controls keeps it off the ground.
   const dist=Math.max(rig.min,Math.min(rig.max,rig.base*s.zoom/4.6));
   const yaw=s.yaw,polar=view==='drone'?Math.max(.2,Math.min(.9,rig.polar+s.pitch*.5)):Math.max(.25,Math.min(2.6,Math.PI/2+s.pitch));
   const side=rig.side*Math.min(1,dist/2.5);
   if(view==='first'){c.minDistance=c.maxDistance=1e-4;c.moveTo(b.x,b.y+1.62-low,b.z,false);c.dollyTo(1e-4,false);c.rotateTo(yaw+Math.PI,Math.PI-polar,true)}
   else{
    const pivot={x:head.x+Math.cos(yaw)*side,y:head.y,z:head.z-Math.sin(yaw)*side};
    const clear=s.walker.inside?boom(pivot,back(yaw,polar-Math.PI/2),dist,(x,z)=>ground.height(x,z),houses.current,s.walker.inside):dist;
    boomLen.current=s.walker.inside?Math.max(.35,easeBoom(boomLen.current,clear,dt)):dist;
    c.minDistance=.3;c.maxDistance=rig.max;c.moveTo(pivot.x,pivot.y,pivot.z,false);c.rotateTo(yaw,polar,true);c.dollyTo(boomLen.current,true);
   }
   if(body.current)body.current.visible=view!=='first'&&c.distance>.8;
   if(view==='drone')fov=50;
  }else{
   if(body.current)body.current.visible=view!=='first';
   if(view==='flyover'){if(!paused&&!t.reduced)s.fly+=dt;const f=flyover(tour,s.fly,(x,z)=>ground.height(x,z));camera.position.set(f.eye.x,f.eye.y,f.eye.z);camera.lookAt(f.look.x,f.look.y,f.look.z);fov=52}
   else if(view==='free'){const fr=s.free??{x:camera.position.x,y:camera.position.y,z:camera.position.z},k=(m.sprint?16:6)*dt;
    s.free=holdFree({x:fr.x+mv.current.x*k,y:fr.y+(Number(s.held.has('jump'))-Number(s.held.has('crouch')))*k*.7,z:fr.z+mv.current.z*k},{x:b.x,y:b.y,z:b.z},(x,z)=>ground.height(x,z));
    camera.position.set(s.free.x,s.free.y,s.free.z);const lk=back(s.yaw,s.pitch);camera.lookAt(s.free.x-lk.x,s.free.y-lk.y,s.free.z-lk.z);fov=50}
   else{ // cinematic: Mark's slow drifting boom
    if(!t.reduced)drift.current+=dt;const yaw=s.yaw+Math.sin(drift.current*.16)*.55,pitch=Math.max(-.5,Math.min(.18,s.pitch*.6+.02)),d=back(yaw,pitch),pivot={x:b.x,y:b.y+1.15-low,z:b.z};
    boomLen.current=Math.max(.35,easeBoom(boomLen.current,boom(pivot,d,8.5,(x,z)=>ground.height(x,z),houses.current,s.walker.inside),dt));
    camera.position.set(pivot.x+d.x*boomLen.current,pivot.y+d.y*boomLen.current,pivot.z+d.z*boomLen.current);camera.lookAt(pivot.x,pivot.y,pivot.z);fov=40}
  }
  if(!t.reduced&&(view==='third'||view==='far'||view==='first')&&b.gait==='sprint')fov+=6;
  if(cam.isPerspectiveCamera&&Math.abs(cam.fov-fov)>.05){cam.fov+=(fov-cam.fov)*damp(6,dt);cam.updateProjectionMatrix()}

  since.current+=raw;if(since.current<.1)return;since.current=0;
  const g=place?{x:0,z:0}:ground.slope(b.x,b.z);
  const rep:Report={x:b.x,y:b.y,z:b.z,yaw:s.yaw,face:b.yaw,gait:b.gait as Gait,speed,steep:Math.hypot(g.x,g.z),house:place?.house??null,room:place?.room?.name??null,interior,level:place?.level??0,arrived:s.arrived,shown:view,moved:s.moved,turned:s.turned,jumped:s.jumped,sprinted:s.sprinted};
  window.__livingEarth={...rep,house:null,view:t.view,boom:c?.distance??boomLen.current,fps:fps.current,houses:houses.current.length,grounded:b.grounded,frames:frames.current,shared:s.shared,kit:true,canJump:Boolean((r?.userData as {canJump?:boolean}|undefined)?.canJump),bodyY:r?.translation().y,groundY:land.height(b.x,b.z)};onReport(rep);
 },-1.5);

 const p0=sim.current.walker.body;
 return<>
  <CameraControls ref={controls} makeDefault={false}/>
  <Physics gravity={[0,-18,0]} timeStep="vary" updatePriority={-2}>
   <Patch ground={ground} solids={solidsAt} at={at}/>
   <Ecctrl ref={rb as never} position={[p0.x,p0.y+FEET+.05,p0.z]} capsuleHalfHeight={CH} capsuleRadius={CR} floatHeight={FLOAT} characterInitDir={p0.yaw}
    disableFollowCam camMoveSpeed={0} camZoomSpeed={0} camCollision={false} followLight={false} disableControl={indoor||tuning.current.paused}
    maxVelLimit={PACE[pace]} sprintMult={PACE.sprint/PACE.jog} jumpVel={6.1} sprintJumpMult={1.1} turnSpeed={18} fallingGravityScale={1.6} fallingMaxVel={-30} autoBalance={false}>
    <group ref={face}/>
   </Ecctrl>
  </Physics>
  <group ref={body}><Character appearance={self} motion={motion} kit={drive} animated bend={()=>pose(sim.current.walker.body,sim.current.crouch,tuning.current.reduced)}/></group>
 </>;
}
