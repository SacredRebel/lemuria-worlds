// The headset's side of Living Earth, mounted only while an immersive session runs (WorldXR starts and ends it). It reads
// the head and hands, steers the game's own walker through Sim (vr.ts), and puts the player's room where the body stands.
// The room is moved with the session's reference space, not by parenting the camera: sky, land, water and wildlife all
// read the camera's position as a place on the land.
import {useEffect,useMemo,useRef,type MutableRefObject} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {BufferAttribute,BufferGeometry,CanvasTexture,DoubleSide,Group,Line,LineBasicMaterial,Matrix4,Mesh,MeshBasicMaterial,PlaneGeometry,Quaternion,SRGBColorSpace,Vector3} from 'three';
import {ComfortVignette} from '../../shared/spatial/ComfortVignette';
import {controllerIntent,easeVignette,SEATED_LIFT,smoothTurn,snapTurn,vignetteTarget,type ComfortSettings,type PadInput,type SnapState} from '../../shared/spatial/xr-comfort';
import type {Land,Solid} from './movement';
import type {Sim} from './Play';
import type {Ground} from './terrain';
import {footing,footingSlope} from './water';
import {dash,follow,heading,onCard,throwArc,toLand,turned,unrig,type Flat,type Point,type Rig} from './vr';
import type {House} from './world-walk';

export type VrCard={title:string;line:string;use:string|null};
declare global{interface Window{__earthVR?:{space:()=>XRReferenceSpace|null;rig:Rig;head:Point;aim:Point|null;card:Point|null;onCard:boolean}}}
const CARD={w:.74,h:.3},HAND_A=4,HAND_B=5,GRIP=1,STICK_DEAD=.18,ARC=49;
/** How far a head may lean past the body (over a table, into a wall) before the room is held back, metres. */
const LEAN=.35;

/** A small card of text that floats low in front of the player: the mission, and what can be used here. */
function useCard(card:VrCard){
 const made=useMemo(()=>{const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=Math.round(1024*CARD.h/CARD.w);const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
  const mesh=new Mesh(new PlaneGeometry(CARD.w,CARD.h),new MeshBasicMaterial({map,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,fog:false,side:DoubleSide}));mesh.renderOrder=900;mesh.visible=false;return{canvas,map,mesh}},[]);
 useEffect(()=>()=>{made.map.dispose();made.mesh.geometry.dispose();(made.mesh.material as MeshBasicMaterial).dispose()},[made]);
 useEffect(()=>{const{canvas:c,map}=made,g=c.getContext('2d');if(!g)return;const wrap=(text:string,width:number,lines:number)=>{const out:string[]=[];let row='';for(const w of text.split(' ')){if(row&&g.measureText(row+' '+w).width>width){out.push(row);row=w}else row=row?row+' '+w:w}if(row)out.push(row);if(out.length>lines){out.length=lines;out[lines-1]+='…'}return out};
  g.clearRect(0,0,c.width,c.height);g.fillStyle='#0e2623e6';g.beginPath();g.roundRect(4,4,c.width-8,c.height-8,34);g.fill();g.strokeStyle='#e9d9ad80';g.lineWidth=4;g.stroke();g.textBaseline='top';
  g.fillStyle='#ffdd8f';g.font='600 46px system-ui,sans-serif';g.fillText(wrap(card.title,930,1)[0]??'',46,38);
  g.fillStyle='#f7f2e4';g.font='38px system-ui,sans-serif';wrap(card.line,930,card.use?2:5).forEach((l,i)=>g.fillText(l,46,106+i*50));
  if(card.use){g.fillStyle='#ffdd8f';g.beginPath();g.roundRect(40,c.height-150,c.width-80,110,26);g.fill();g.fillStyle='#17302b';g.font='650 46px system-ui,sans-serif';g.fillText(wrap(card.use,880,1)[0]??'',74,c.height-120)}
  map.needsUpdate=true},[made,card.title,card.line,card.use]);
 return made.mesh;
}

export default function EarthVR({sim,ground,houses,solids,comfort,card,onUse}:{sim:MutableRefObject<Sim>;ground:Ground;houses:MutableRefObject<House[]>;solids:MutableRefObject<(x:number,z:number)=>Solid[]>;comfort:ComfortSettings;card:VrCard;onUse:()=>void}){
 const {gl,camera}=useThree(),now=useRef({comfort,card,onUse});now.current={comfort,card,onUse};
 const land=useMemo<Land>(()=>({height:(x,z)=>footing(ground,x,z),slope:(x,z)=>footingSlope(ground,x,z),ready:(x,z)=>ground.ready(x,z),solids:(x,z)=>solids.current(x,z)}),[ground,solids]);
 const base=useRef<XRReferenceSpace|null>(null),rig=useRef<Rig>({x:0,y:0,z:0,yaw:0}),laid=useRef<Rig|null>(null);
 /** The spot in the room, on its floor, that stands for the body. */
 const anchor=useRef<Flat>({x:0,z:0}),head=useRef<Point&{yaw:number}|null>(null),settled=useRef(false),floor=useRef<number|null>(null);
 const snap=useRef<SnapState>({armed:true}),recenter=useRef({recenter:false}),pressed=useRef({use:false,jump:false}),strength=useRef(0),turnRate=useRef(0),blink=useRef(0),cardYaw=useRef<number|null>(null),cardAt=useRef<(Point&{yaw:number;tip:number})|null>(null);
 const panel=useCard(card),rays=[useRef<Group>(null),useRef<Group>(null)],ring=useRef<Group>(null);
 const arc=useMemo(()=>{const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(ARC*3),3));const l=new Line(g,new LineBasicMaterial({color:'#b6f4d1',transparent:true,opacity:.8,fog:false}));l.frustumCulled=false;l.visible=false;return l},[]);
 useEffect(()=>()=>{arc.geometry.dispose();(arc.material as LineBasicMaterial).dispose()},[arc]);
 const tmp=useMemo(()=>({m:new Matrix4(),r:new Matrix4(),q:new Quaternion(),h:new Quaternion(),v:new Vector3(),up:new Vector3(0,1,0)}),[]);
 const floorAt=useMemo(()=>(x:number,z:number)=>{const w=sim.current.walker;return w.inside?w.body.y:footing(ground,x,z)},[ground,sim]);

 /** A pointer's place and direction on the land. */
 const pointer=(frame:XRFrame,input:XRInputSource):{from:Point;dir:Point}|null=>{
  const pose=base.current&&frame.getPose(input.targetRaySpace,base.current);if(!pose)return null;
  const p=pose.transform.position,o=pose.transform.orientation;tmp.v.set(0,0,-1).applyQuaternion(tmp.q.set(o.x,o.y,o.z,o.w));const d=turned(tmp.v,rig.current.yaw);
  return{from:toLand(rig.current,p),dir:{x:d.x,y:tmp.v.y,z:d.z}};
 };
 const pointed=(ray:{from:Point;dir:Point})=>cardAt.current&&now.current.card.use?onCard(ray.from,ray.dir,cardAt.current,{w:CARD.w/2,h:CARD.h/2}):null;

 useEffect(()=>{
  const session=gl.xr.getSession(),s=sim.current;if(!session)return;
  base.current=gl.xr.getReferenceSpace();s.vr={run:false};s.stick={x:0,z:0};
  const reset=()=>{settled.current=false},at=base.current;at?.addEventListener('reset',reset);
  const select=(e:XRInputSourceEvent)=>{
   const game=sim.current;if(session.visibilityState!=='visible'||!head.current||!game.arrived)return;
   const ray=pointer(e.frame,e.inputSource);if(!ray)return;if(pointed(ray)){now.current.onUse();return}
   const{hit}=throwArc(ray.from,ray.dir,floorAt);if(!hit)return;
   const was=game.walker.body;game.walker=dash(land,houses.current,game.walker,hit);const gone=Math.hypot(game.walker.body.x-was.x,game.walker.body.z-was.z);game.moved+=gone;
   // Take the new spot at once: the head stands where the body is, and the view darkens for a moment instead of sliding.
   anchor.current={x:head.current.x,z:head.current.z};floor.current=null;if(now.current.comfort.vignette)blink.current=.85;
  };
  session.addEventListener('select',select);
  return()=>{session.removeEventListener('select',select);at?.removeEventListener('reset',reset);const g=sim.current;g.vr=null;g.stick={x:0,z:0};g.pitch=-.16;delete window.__earthVR;
   if(at&&gl.xr.getSession()===session)gl.xr.setReferenceSpace(at)};
 // One session, one mount: everything else is read through refs.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[gl]);

 // Before the walker (KitPlay reads input at -3): the head, the hands and what they ask for.
 useFrame((_,raw,frame)=>{
  const s=sim.current,f=frame as XRFrame|undefined,view=f&&base.current?f.getViewerPose(base.current):null,dt=Math.min(raw,.1);turnRate.current=0;
  if(!f||!view||f.session.visibilityState!=='visible'){head.current=null;settled.current=false;s.stick={x:0,z:0};return}
  const p=view.transform.position,yaw=heading(view.transform.orientation,head.current?.yaw??0),h=head.current={x:p.x,y:p.y,z:p.z,yaw},c=now.current.comfort;
  // On entry, and after tracking was lost: stand where the body stands, looking the way the player looked.
  if(!settled.current){settled.current=true;rig.current.yaw=s.yaw-yaw;anchor.current={x:h.x,z:h.z}}
  const inputs=Array.from(f.session.inputSources),pads:PadInput[]=inputs.filter(i=>i.gamepad&&i.targetRayMode==='tracked-pointer').map(i=>({handedness:i.handedness,axes:Array.from(i.gamepad!.axes),buttons:Array.from(i.gamepad!.buttons)}));
  const want=controllerIntent(pads,c.smoothMove,recenter.current);recenter.current=want.state;if(want.recenter)anchor.current={x:h.x,z:h.z};
  if(c.turn==='snap'){const r=snapTurn(want.turnX,snap.current,c.snapDegrees);snap.current=r.state;if(r.turn){rig.current.yaw-=r.turn*Math.PI/180;s.turned+=Math.abs(r.turn)*4;turnRate.current=60}}
  else if(c.turn==='smooth'){const d=smoothTurn(want.turnX,dt);if(d){rig.current.yaw-=d*Math.PI/180;s.turned+=Math.abs(d)*4;turnRate.current=Math.abs(d)/Math.max(dt,.001)}}
  s.yaw=rig.current.yaw+yaw;s.pitch=0;
  const[mx,mz]=want.move,push=Math.min(1,Math.hypot(mx,mz)),k=push>STICK_DEAD?(push-STICK_DEAD)/(1-STICK_DEAD)/push:0;s.stick={x:mx*k,z:mz*k};
  const down=(i:number)=>pads.some(q=>q.buttons[i]?.pressed);s.vr={run:down(GRIP)};
  const use=down(HAND_A),jump=down(HAND_B);if(use&&!pressed.current.use)now.current.onUse();if(jump&&!pressed.current.jump)s.jump=true;pressed.current={use,jump};
  // Steps taken in the room: the body follows the head, as far as the walls and the ground let it.
  if(view.emulatedPosition||!s.arrived){anchor.current={x:h.x,z:h.z};return}
  const by=turned({x:h.x-anchor.current.x,z:h.z-anchor.current.z},rig.current.yaw),far=Math.hypot(by.x,by.z);
  if(far>.02){
   const was=s.walker.body;s.walker=follow(land,houses.current,s.walker,by);const b=s.walker.body,gone={x:b.x-was.x,z:b.z-was.z};s.moved+=Math.hypot(gone.x,gone.z);
   let rx=by.x-gone.x,rz=by.z-gone.z;const rest=Math.hypot(rx,rz);if(rest>LEAN){rx*=LEAN/rest;rz*=LEAN/rest}
   const back=turned({x:rx,z:rz},-rig.current.yaw);anchor.current={x:h.x-back.x,z:h.z-back.z};
  }
 },-4);

 // After the walker and every desktop camera: lay the room under the player, then the pointers and the card.
 useFrame((_,raw,frame)=>{
  const s=sim.current,b=s.walker.body,h=head.current,f=frame as XRFrame|undefined,r=rig.current,c=now.current.comfort,dt=Math.min(raw,.1);
  blink.current=Math.max(0,blink.current-dt*3.4);strength.current=Math.max(blink.current,easeVignette(strength.current,vignetteTarget(c.vignette,Math.hypot(s.stick.x,s.stick.z)>0?Math.hypot(b.vx,b.vz):0,turnRate.current),dt));
  arc.visible=false;if(ring.current)ring.current.visible=false;for(const q of rays)if(q.current)q.current.visible=false;if(!h||!f||!base.current){panel.visible=false;return}
  // Stairs and rough ground are eased; a fall, a jump or a journey is taken at once.
  floor.current=floor.current===null||Math.abs(floor.current-b.y)>1||!b.grounded?b.y:floor.current+(b.y-floor.current)*(1-Math.exp(-12*dt));
  const a=turned(anchor.current,r.yaw);r.x=b.x-a.x;r.z=b.z-a.z;r.y=floor.current+(c.seated?SEATED_LIFT:0);
  b.yaw=s.yaw+Math.PI;// others see the body face where the head looks
  const o=laid.current;if(!o||Math.abs(o.x-r.x)+Math.abs(o.y-r.y)+Math.abs(o.z-r.z)>1e-4||Math.abs(o.yaw-r.yaw)>1e-5){
   const u=unrig(r);gl.xr.setReferenceSpace(base.current.getOffsetReferenceSpace(new XRRigidTransform({x:u.x,y:u.y,z:u.z},{x:0,y:Math.sin(u.yaw/2),z:0,w:Math.cos(u.yaw/2)})));laid.current={...r}}
  // The game reads the camera as the player's eyes: give it the head, on the land.
  const pose=f.getViewerPose(base.current),eye=toLand(r,h);if(pose){const q=pose.transform.orientation;camera.position.set(eye.x,eye.y,eye.z);camera.quaternion.setFromAxisAngle(tmp.up,r.yaw).multiply(tmp.h.set(q.x,q.y,q.z,q.w));camera.updateMatrixWorld()}

  // The card waits low in front; it comes round only when the player has turned well away from it.
  if(cardYaw.current===null||Math.abs(Math.atan2(Math.sin(s.yaw-cardYaw.current),Math.cos(s.yaw-cardYaw.current)))>.7)cardYaw.current=s.yaw;
  const cy=cardYaw.current,ahead=turned({x:0,z:-1.15},cy),place={x:eye.x+ahead.x,y:eye.y-.52,z:eye.z+ahead.z,yaw:cy,tip:-.42};cardAt.current=place;
  panel.visible=true;panel.position.set(place.x,place.y,place.z);panel.quaternion.setFromAxisAngle(tmp.up,place.yaw).multiply(tmp.h.setFromAxisAngle(tmp.v.set(1,0,0),place.tip));

  let n=0,aim:Point|null=null,over=false;tmp.r.makeRotationY(r.yaw).setPosition(r.x,r.y,r.z);
  for(const input of f.session.inputSources){
   if(input.targetRayMode==='screen')continue;const ray=pointer(f,input),at=f.getPose(input.targetRaySpace,base.current);if(!ray||!at)continue;
   const on=Boolean(pointed(ray)),g=input.targetRayMode==='tracked-pointer'&&n<rays.length?rays[n++].current:null;over=over||on;
   if(g){g.matrix.multiplyMatrices(tmp.r,tmp.m.fromArray(at.transform.matrix));g.matrixWorldNeedsUpdate=true;g.visible=true}
   // One arc: the right hand's when there are two.
   if(on||(aim&&input.handedness!=='right'))continue;
   const{path,hit}=throwArc(ray.from,ray.dir,floorAt);if(!hit)continue;aim=hit;
   const pos=arc.geometry.attributes.position as BufferAttribute;path.slice(0,ARC).forEach((q,i)=>pos.setXYZ(i,q.x,q.y,q.z));pos.needsUpdate=true;arc.geometry.setDrawRange(0,Math.min(ARC,path.length));arc.visible=true;
   if(ring.current){const slope=s.walker.inside?{x:0,z:0}:footingSlope(ground,hit.x,hit.z);ring.current.visible=true;ring.current.position.set(hit.x,hit.y+.05,hit.z);ring.current.quaternion.setFromUnitVectors(tmp.up,tmp.v.set(-slope.x,1,-slope.z).normalize())}
  }
  window.__earthVR={space:()=>gl.xr.getReferenceSpace(),rig:{...r},head:eye,aim,card:place,onCard:over};
 },-.9);

 return<>
  <primitive object={panel}/><primitive object={arc}/>
  <group ref={ring} visible={false}><mesh rotation={[Math.PI/2,0,0]}><torusGeometry args={[.32,.025,8,40]}/><meshBasicMaterial color="#b6f4d1" fog={false}/></mesh></group>
  {rays.map((r,i)=><group key={i} ref={r} matrixAutoUpdate={false} visible={false}><mesh><sphereGeometry args={[.018,12,8]}/><meshBasicMaterial color="#f7f2e4" fog={false}/></mesh><mesh position={[0,0,-.3]}><boxGeometry args={[.005,.005,.6]}/><meshBasicMaterial color="#e6f7ee" transparent opacity={.6} fog={false}/></mesh></group>)}
  <ComfortVignette strength={strength}/>
 </>;
}
