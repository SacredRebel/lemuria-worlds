// The player in a headset. It takes the place of the walker (KitPlay / Play) while a VR session runs: the same land, the
// same saved place, the same missions and the same buildings. Rules are in xr-walk.ts; the session itself belongs to
// shared/spatial/WorldXR. Teleport is the way to move; smooth walking, turning, seated height and the vignette follow the
// comfort settings. Tracked poses are put into world coordinates through one offset of the session's floor space, so
// everything else in the scene (sky, birds, water, other people) reads the camera exactly as it does on a screen.
import {useEffect,useMemo,useRef,type MutableRefObject} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {BufferAttribute,BufferGeometry,CanvasTexture,DoubleSide,Group,Line,LineBasicMaterial,Mesh,PerspectiveCamera,SRGBColorSpace,Vector3} from 'three';
import {isInterior} from '../../game/place-interactions';
import {ComfortVignette} from '../../shared/spatial/ComfortVignette';
import {controllerIntent,easeVignette,SEATED_LIFT,smoothTurn,snapTurn,vignetteTarget,type ComfortSettings,type PadInput,type SnapState} from '../../shared/spatial/xr-comfort';
import {Board} from '../../shared/spatial/xr-board';
import {points,Pulls,stickless} from '../../shared/spatial/xr-input';
import {XRHands} from '../../shared/spatial/XRHands';
import {factsOf,pointedAt} from './xr-inspect';
import type {Action} from './input';
import type {Land,Move,Solid} from './movement';
import type {Report,Sim} from './Play';
import type {Ground} from './terrain';
import {stepKit,type Bed} from './kit-walk';
import {oldWalker} from '../../avatar-pack/old-walker';
import {footing,footingSlope,waterAt} from './water';
import {placeWalker,roomOf,stepWalker,type House,type Walker} from './world-walk';
import {aim,fromRig,headingOf,LEAP,rigOffset,rigOver,roomStep,turned,type Aim,type P3,type Rig} from './xr-walk';

/** What the floating card says: the mission step, what can be used here, and the last message. */
export type XRWords={title:string;step:string;offer:string;said:string};
declare global{interface Window{__earthVR?:{rig:Rig;head:P3;/** Where three.js itself put the camera. */camera:P3;aim:'ok'|'no'|'none';teleports:number;used:number;tracked:boolean;/** The building a hand points at, whose card is showing. */looking:string|null}}}
const DEAD=.22,POINTS=80;
type Q={x:number;y:number;z:number;w:number};
const ahead=(q:Q):P3=>({x:-2*(q.x*q.z+q.w*q.y),y:-2*(q.y*q.z-q.w*q.x),z:-(1-2*(q.x*q.x+q.y*q.y))});
/** The kit's walk without a body to turn: the stick goes where it points at once, with a soft start and stop. */
const walkOn=(land:Land,bed:Bed,houses:readonly House[],w:Walker,m:Move,dt:number)=>oldWalker()?stepWalker(land,houses,w,m,dt):stepKit(land,bed,houses,w,{...m,walk:false,face:w.body.yaw},dt);

export default function XRPlay({sim,ground,houses,solids,comfort,words,onAction,onReport}:{sim:MutableRefObject<Sim>;ground:Ground;houses:MutableRefObject<House[]>;solids:MutableRefObject<(x:number,z:number)=>Solid[]>;comfort:ComfortSettings;words:XRWords;onAction:(a:Action)=>void;onReport:(r:Report)=>void}){
 const {gl,camera}=useThree();
 const land=useMemo<Land>(()=>({height:(x,z)=>footing(ground,x,z),slope:(x,z)=>footingSlope(ground,x,z),ready:(x,z)=>ground.ready(x,z),solids:(x,z)=>solids.current(x,z)}),[ground,solids]);
 const bed=useMemo<Bed>(()=>({height:(x,z)=>ground.height(x,z),water:(x,z)=>waterAt(ground,x,z)?.water.level??-Infinity}),[ground]);
 const now=useRef({comfort,words,onAction,onReport});now.current={comfort,words,onAction,onReport};
 const base=useRef<XRReferenceSpace|null>(null),rig=useRef<Rig|null>(null),sent=useRef(''),last=useRef<{x:number;z:number}|null>(null),face=useRef(true);
 const snap=useRef<SnapState>({armed:true}),centre=useRef({recenter:false}),held=useRef<Record<string,boolean>>({}),vignette=useRef(0),since=useRef(1),fps=useRef(72),frames=useRef(0),teleports=useRef(0),used=useRef(0),card=useRef<Group>(null),cardAt=useRef<number|null>(null);
 const pointing=useRef<Aim|null>(null),pulls=useRef(new Pulls<XRInputSource>()),looking=useRef<string|null>(null),label=useRef<Group>(null),plate=useMemo(()=>new Board(1024,420),[]);
 useEffect(()=>()=>plate.dispose(),[plate]);
 // The arc and the ring where it lands.
 const arc=useMemo(()=>{const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(POINTS*3),3));g.setDrawRange(0,0);const l=new Line(g,new LineBasicMaterial({color:'#b6f4d1',transparent:true,opacity:.9,fog:false,toneMapped:false}));l.frustumCulled=false;l.renderOrder=20;return l},[]);
 const ring=useRef<Mesh>(null);
 useEffect(()=>()=>{arc.geometry.dispose();(arc.material as LineBasicMaterial).dispose()},[arc]);
 // The floating card, drawn once whenever its words change.
 const board=useMemo(()=>{const c=document.createElement('canvas');c.width=1024;c.height=320;const map=new CanvasTexture(c);map.colorSpace=SRGBColorSpace;return{c,map}},[]);
 useEffect(()=>()=>board.map.dispose(),[board]);
 useEffect(()=>{draw(board.c,words);board.map.needsUpdate=true},[board,words.title,words.step,words.offer,words.said]);// eslint-disable-line react-hooks/exhaustive-deps -- drawn from these four

 /** Tell the session where its floor stands in the world; only when that has changed. */
 const lay=(r:Rig)=>{rig.current=r;const b=base.current;if(!b||typeof XRRigidTransform==='undefined')return;const key=r.x.toFixed(4)+r.y.toFixed(4)+r.z.toFixed(4)+r.yaw.toFixed(5);if(key===sent.current)return;sent.current=key;const o=rigOffset(r);gl.xr.setReferenceSpace(b.getOffsetReferenceSpace(new XRRigidTransform(o.position,o.orientation)))};

 useEffect(()=>{
  const session=gl.xr.getSession();if(!session)return;base.current=gl.xr.getReferenceSpace();const floor=base.current;sent.current='';
  // The device moved its own origin: lay the world out around the head again, where the player already stands.
  const reset=()=>{last.current=null;face.current=true};floor?.addEventListener('reset',reset);
  const select=(e:XRInputSourceEvent)=>{
   if(session.visibilityState!=='visible'||!rig.current||!floor||pulls.current.turned(e.inputSource))return;const p=e.frame.getPose(e.inputSource.targetRaySpace,floor);if(!p)return;const s=sim.current;if(!s.arrived)return;
   const a=aim(land,houses.current,s.walker,fromRig(rig.current,p.transform.position),turned(rig.current.yaw,ahead(p.transform.orientation)));
   // Pointing at ground you can stand on goes there. Pointing anywhere else uses what is in reach, so hands need no buttons.
   if(a.to){const was=s.walker.body;s.walker=a.to;s.moved+=Math.min(20,Math.hypot(a.to.body.x-was.x,a.to.body.z-was.z));teleports.current++;last.current=null}
   else{used.current++;now.current.onAction('use')}
  };
  // A pinch that is pulled sideways turns the player: hands and eye-and-pinch have no thumbstick.
  const pinch=(e:XRInputSourceEvent)=>{if(!floor||!stickless(e.inputSource))return;const p=e.frame.getPose(e.inputSource.gripSpace??e.inputSource.targetRaySpace,floor),v=e.frame.getViewerPose(floor);if(p&&v)pulls.current.start(e.inputSource,p.transform.position,headingOf(v.transform.orientation))};
  const letGo=(e:XRInputSourceEvent)=>pulls.current.end(e.inputSource),held=pulls.current;
  session.addEventListener('selectstart',pinch);session.addEventListener('selectend',letGo);
  session.addEventListener('select',select);const cam=camera as PerspectiveCamera;
  return()=>{session.removeEventListener('select',select);session.removeEventListener('selectstart',pinch);session.removeEventListener('selectend',letGo);held.clear();floor?.removeEventListener('reset',reset);
   // Leave the renderer as it was found: the floor space of a running session, none at all once it has ended.
   gl.xr.setReferenceSpace((gl.xr.getSession()===session?floor:null) as XRReferenceSpace);cam.up.set(0,1,0);cam.fov=62;cam.zoom=1;cam.updateProjectionMatrix();delete window.__livingEarth;delete window.__earthVR};
 },[gl,camera,sim,land,houses]);

 useFrame((_,raw,xrFrame)=>{
  const s=sim.current,frame=xrFrame as XRFrame|undefined,floor=base.current,dt=Math.min(raw,.1);frames.current++;fps.current+=(1/Math.max(raw,.001)-fps.current)*.05;
  arc.visible=false;if(ring.current)ring.current.visible=false;if(label.current)label.current.visible=false;pointing.current=null;looking.current=null;
  // Travel waits for the ground itself, never for a guess of it. The player then faces what they travelled to.
  if(s.goto){if(ground.ready(s.goto.x,s.goto.z)){s.walker=placeWalker(land,houses.current,s.goto.x,s.goto.z,s.goto.yaw);s.goto=null;s.arrived=true;face.current=true;last.current=null}else s.arrived=false}
  const pose=frame&&floor?frame.getViewerPose(floor):null,seen=Boolean(pose)&&frame!.session.visibilityState==='visible';
  if(!pose||!seen){last.current=null;vignette.current=0;report(raw,0,false);return}
  const c=now.current.comfort,h=pose.transform.position,facing=headingOf(pose.transform.orientation),lift=c.seated?SEATED_LIFT:0,r=rig.current;
  let yaw=face.current||!r?s.yaw-facing:r.yaw,moved=0,turnRate=0;face.current=false;
  const inputs=Array.from(frame!.session.inputSources),pads:PadInput[]=inputs.filter(i=>i.gamepad).map(i=>({handedness:i.handedness,axes:Array.from(i.gamepad!.axes),buttons:Array.from(i.gamepad!.buttons)}));
  if(s.arrived){
   // Steps in the real room. A head whose position is only guessed (no room tracking) does not walk; neither does a jump.
   const was=last.current;if(was&&!pose.emulatedPosition){const d=turned(yaw,{x:h.x-was.x,y:0,z:h.z-was.z}),len=Math.hypot(d.x,d.z);if(len<LEAP){s.walker=roomStep(land,houses.current,s.walker,d.x,d.z);s.moved+=len}}
   const want=controllerIntent(pads,c.smoothMove,centre.current);centre.current=want.state;
   if(c.turn==='snap'){const t=snapTurn(want.turnX,snap.current,c.snapDegrees);snap.current=t.state;if(t.turn){yaw-=t.turn*Math.PI/180;s.turned+=Math.abs(t.turn)*Math.PI/180;if(c.vignette)vignette.current=Math.max(vignette.current,.6)}}
   else if(c.turn==='smooth'){const d=smoothTurn(want.turnX,dt);yaw-=d*Math.PI/180;s.turned+=Math.abs(d)*Math.PI/180;turnRate=Math.abs(d)/Math.max(dt,1e-3)}
   if(c.turn!=='off')for(const i of inputs){if(!stickless(i))continue;const p=frame!.getPose(i.gripSpace??i.targetRaySpace,floor!);const t=p?pulls.current.move(i,p.transform.position,c.snapDegrees):0;if(t){yaw-=t*Math.PI/180;s.turned+=Math.abs(t)*Math.PI/180;if(c.vignette)vignette.current=Math.max(vignette.current,.6)}}
   const[mx,mz]=want.move,push=Math.hypot(mx,mz);
   if(c.smoothMove&&push>DEAD){
    const k=Math.min(1,push)/push,d=turned(facing+yaw,{x:mx*k,y:0,z:mz*k}),from=s.walker.body;s.walker=walkOn(land,bed,houses.current,s.walker,{x:d.x,z:d.z,sprint:false,crouch:false,walk:true,jump:false},dt);
    const gone=Math.hypot(s.walker.body.x-from.x,s.walker.body.z-from.z);if(gone<5)s.moved+=gone;moved=gone/Math.max(dt,1e-3);
   }else if(!s.walker.body.grounded||Math.hypot(s.walker.body.vx,s.walker.body.vz)>.01)s.walker=walkOn(land,bed,houses.current,s.walker,{x:0,z:0,sprint:false,crouch:false,walk:true,jump:false},dt);
   // A or X uses what is in reach, B or Y waves. Pressed once, not held.
   for(const p of pads)for(const[button,action]of[[4,'use'],[5,'wave']]as const){const key=p.handedness+button,on=Boolean(p.buttons[button]?.pressed);if(on&&!held.current[key]){if(action==='use')used.current++;now.current.onAction(action)}held.current[key]=on}
  }
  last.current={x:h.x,z:h.z};lay(rigOver(s.walker.body,h,yaw,lift));
  s.yaw=facing+yaw;const eye=fromRig(rig.current!,h);
  vignette.current=easeVignette(vignette.current,vignetteTarget(c.vignette,moved,turnRate),dt);

  // The arc of whichever hand points first; with two, the right one.
  if(s.arrived){
   const hands=inputs.filter(points),hand=hands.find(i=>i.handedness==='right')??hands[0],p=hand&&frame!.getPose(hand.targetRaySpace,floor!);
   if(p){
    const a=aim(land,houses.current,s.walker,fromRig(rig.current!,p.transform.position),turned(rig.current!.yaw,ahead(p.transform.orientation)));pointing.current=a;
    const at=arc.geometry.attributes.position as BufferAttribute,o=a.path[0]??eye,n=Math.min(POINTS,a.path.length);arc.position.set(o.x,o.y,o.z);// kept near its own origin, so far from the map's middle it stays smooth
    for(let i=0;i<n;i++){const q=a.path[Math.round(i*(a.path.length-1)/Math.max(1,n-1))];at.setXYZ(i,q.x-o.x,q.y-o.y,q.z-o.z)}
    at.needsUpdate=true;arc.geometry.setDrawRange(0,n);arc.visible=n>1;(arc.material as LineBasicMaterial).color.set(a.to?'#b6f4d1':'#e0b36a');
    if(a.to&&ring.current){const b=a.to.body,g=a.to.inside?{x:0,z:0}:land.slope(b.x,b.z);ring.current.visible=true;ring.current.position.set(b.x,b.y+.04,b.z);ring.current.quaternion.setFromUnitVectors(UP,tilt.set(-g.x,1,-g.z).normalize())}
    // Pointing at a building shows what it is. The card stands on the line to it, never further than arm's length and a half.
    const from=fromRig(rig.current!,p.transform.position),way=turned(rig.current!.yaw,ahead(p.transform.orientation)),found=a.to?null:pointedAt(ground.world.buildings,from,way,s.walker.inside?.house??null);
    if(found&&label.current){looking.current=found.at.id;plate.write(factsOf(found.at,found.distance));const far=Math.min(1.9,Math.max(.6,found.distance*.8)),to=Math.atan2(eye.x-from.x-way.x*far,eye.z-from.z-way.z*far);label.current.position.set(from.x+way.x*far,Math.max(eye.y-.1,from.y+way.y*far),from.z+way.z*far);label.current.rotation.set(0,to,0);label.current.visible=true}
   }
  }
  // The card floats low and ahead. It follows a turn of the head only once it is well out of view, so it never sticks to the eyes.
  const k=card.current;if(k){const near=cardAt.current,off=near===null?9:Math.atan2(Math.sin(s.yaw-near),Math.cos(s.yaw-near));
   if(near===null)cardAt.current=s.yaw;else if(Math.abs(off)>.6)cardAt.current=near+off*(1-Math.exp(-4*dt));
   const w=cardAt.current!;k.position.set(eye.x-Math.sin(w)*1.7,eye.y-.62,eye.z-Math.cos(w)*1.7);k.rotation.set(-.35,w,0,'YXZ');k.visible=s.arrived}
  report(raw,moved,!pose.emulatedPosition,eye);
 },-1);

 function report(raw:number,speed:number,tracked:boolean,eye?:P3){
  since.current+=raw;if(since.current<.1)return;since.current=0;const s=sim.current,b=s.walker.body,place=roomOf(s.walker,houses.current),g=place?{x:0,z:0}:footingSlope(ground,b.x,b.z);
  const r:Report={x:b.x,y:b.y,z:b.z,yaw:s.yaw,face:s.yaw+Math.PI,gait:speed>.15?'walk':'idle',speed,steep:Math.hypot(g.x,g.z),house:place?.house??null,room:place?.room?.name??null,interior:Boolean(place?.room&&isInterior(place.room)),level:place?.level??0,arrived:s.arrived,shown:'first',filmT:null,filmHour:null,filmPlaying:false,moved:s.moved,turned:s.turned,jumped:s.jumped,sprinted:s.sprinted};
  window.__livingEarth={...r,house:null,view:'first',boom:0,fps:fps.current,houses:houses.current.length,grounded:b.grounded,frames:frames.current,shared:s.shared,inside:Boolean(s.walker.inside)};
  if(rig.current)window.__earthVR={rig:rig.current,head:eye??{x:b.x,y:b.y,z:b.z},camera:{x:camera.position.x,y:camera.position.y,z:camera.position.z},aim:!pointing.current?'none':pointing.current.to?'ok':'no',teleports:teleports.current,used:used.current,tracked,looking:looking.current};
  now.current.onReport(r);
 }
 return<>
  <primitive object={arc}/>
  <mesh ref={ring} visible={false} renderOrder={21}><primitive object={RING} attach="geometry"/><meshBasicMaterial color="#b6f4d1" side={DoubleSide} transparent opacity={.9} fog={false} toneMapped={false}/></mesh>
  <group ref={card} visible={false}><mesh renderOrder={900} frustumCulled={false}><planeGeometry args={[1.12,.35]}/><meshBasicMaterial map={board.map} transparent depthTest={false} depthWrite={false} fog={false} toneMapped={false}/></mesh></group>
  <group ref={label} visible={false}><mesh renderOrder={901} frustumCulled={false}><planeGeometry args={[.9,.37]}/><meshBasicMaterial map={plate.map} transparent depthTest={false} depthWrite={false} fog={false} toneMapped={false}/></mesh></group>
  <XRHands/>
  <ComfortVignette strength={vignette}/>
 </>;
}
const UP=new Vector3(0,1,0),tilt=new Vector3();
const RING=(()=>{const g=new BufferGeometry(),n=40,p:number[]=[],ix:number[]=[];for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;for(const r of[.26,.36])p.push(Math.cos(a)*r,0,Math.sin(a)*r);if(i<n){const q=i*2;ix.push(q,q+1,q+2,q+1,q+3,q+2)}}g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.setIndex(ix);return g})();

/** Two or three short lines on dark glass. Large type: it is read at arm's length and a half. */
function draw(c:HTMLCanvasElement,w:XRWords){
 const g=c.getContext('2d');if(!g)return;g.clearRect(0,0,c.width,c.height);const main=w.said||w.step;if(!main&&!w.offer)return;
 g.fillStyle='rgba(10,34,30,.84)';g.beginPath();g.roundRect(4,4,c.width-8,c.height-8,36);g.fill();g.strokeStyle='#e3c689';g.lineWidth=3;g.stroke();
 const fit=(text:string,size:number,weight='')=>{let t=text;g.font=weight+size+'px system-ui, sans-serif';while(t.length>4&&g.measureText(t).width>c.width-96)t=t.slice(0,-2);return t===text?t:t.trimEnd()+'…'};
 g.textBaseline='top';g.fillStyle='#e3c689';g.fillText(fit(w.title,34),48,34);
 g.fillStyle='#f7f0df';g.font='44px system-ui, sans-serif';const lines:string[]=[];let line='';for(const word of main.split(/\s+/)){const next=line?line+' '+word:word;if(g.measureText(next).width>c.width-96&&line){lines.push(line);line=word}else line=next}lines.push(line);
 lines.slice(0,w.offer?2:3).forEach((t,i,all)=>g.fillText(fit(i===all.length-1&&lines.length>all.length?t+' …':t,44),48,86+i*56));
 if(w.offer){g.fillStyle='#b6f4d1';g.fillText(fit('A or X: '+w.offer,42,'600 '),48,238)}
}
