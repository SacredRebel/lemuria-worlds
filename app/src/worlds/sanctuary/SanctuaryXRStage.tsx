import {useEffect,useRef,type ReactNode} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Group,Matrix4,Quaternion,Vector3,DoubleSide} from 'three';
import type {WorldXRMode} from '../../shared/spatial/WorldXR';
import {canWalk,walk,type Point,type SanctuaryManifest} from './sanctuary';
import {freshHit,stickVector,raySelection,type SpatialTarget} from '../../shared/spatial-controls';
import {surfaceLock,type SurfaceLock,pinchTwist,stageOffset,TABLETOP_SCALE,teleportDestination,teleportOffset,trackedWalk,type ScreenPoint} from './sanctuary-xr';
import {composeYaw,controllerIntent,DEFAULT_COMFORT,easeVignette,IDENTITY_YAW,smoothTurn,snapTurn,toYawRigid,turnAroundHead,vignetteTarget,type ComfortSettings,type PadInput,type SnapState,type YawRigid} from '../../shared/spatial/xr-comfort';
import {points,Pulls,stickless} from '../../shared/spatial/xr-input';
import {XRHands} from '../../shared/spatial/XRHands';
import {ComfortVignette} from '../../shared/spatial/ComfortVignette';

type Gesture={scale:number;yaw:number};

/**
 * The shared spatial stage used by every world inside the one WorldXR session.
 * VR: tracked walking with collision, teleport (default), optional smooth movement, snap or smooth
 * turning about the head, seated lift, comfort vignette, controller rays and world-object selection.
 * AR: level-surface placement and repositioning, two-finger scale/rotate, a 1 m ruler, and tracking
 * loss/reset recovery. All motion is applied through one flat offset of the session's base space.
 */
export function SanctuaryXRStage({mode,manifest,onTeleport,children,arScale=TABLETOP_SCALE,yaw=0,smooth=false,comfort,targets=[],onInteract,ruler=false,initialPosition,resetPlacement=0,onTrackingStatus,onGesture}:{mode:WorldXRMode;manifest:SanctuaryManifest;onTeleport:(p:Point)=>void;children:ReactNode;arScale?:number;yaw?:number;/** @deprecated use comfort.smoothMove */smooth?:boolean;comfort?:ComfortSettings;targets?:SpatialTarget[];onInteract?:(id:string)=>void;ruler?:boolean;initialPosition?:Point;resetPlacement?:number;onTrackingStatus?:(status:string)=>void;onGesture?:(g:Gesture)=>void}){
 const {gl}=useThree(),root=useRef<Group>(null),marker=useRef<Group>(null),rays=[useRef<Group>(null),useRef<Group>(null)],source=useRef<XRHitTestSource|null>(null);
 const lock=useRef<SurfaceLock|null>(null);
 const hit=useRef<Matrix4|null>(null),fresh=useRef(0),head=useRef<Point|null>(null),offset=useRef<Point>({x:-manifest.spawn.x,z:-manifest.spawn.z});
 const ar=mode==='immersive-ar';const start=initialPosition&&canWalk(manifest,initialPosition)?initialPosition:manifest.spawn;
 const lastSafe=useRef<Point>(start),needsRebase=useRef(true),placed=useRef(false),lastStatus=useRef(''),lastMotion=useRef(0);
 const settingsComfort:ComfortSettings={...(comfort??DEFAULT_COMFORT),smoothMove:Boolean(comfort?.smoothMove||smooth)};
 const settings=useRef({comfort:settingsComfort,targets,onInteract,onTeleport,onTrackingStatus,onGesture});settings.current={comfort:settingsComfort,targets,onInteract,onTeleport,onTrackingStatus,onGesture};
 const base=useRef<XRReferenceSpace|null>(null),baseSession=useRef<XRSession|null>(null),turn=useRef<YawRigid>(IDENTITY_YAW);
 const snap=useRef<SnapState>({armed:true}),recenter=useRef({recenter:false}),vignette=useRef(0),emulated=useRef(false);
 const gesturePair=useRef<[ScreenPoint,ScreenPoint]|null>(null),gestureAt=useRef(-Infinity),pulls=useRef(new Pulls<XRInputSource>());

 const holdUntil=useRef(0);
 /** Routine per-frame status; a recent one-off message (teleport, portal, re-centre) stays visible for 1.5 s. */
 function status(value:string){if(performance.now()<holdUntil.current)return;if(lastStatus.current!==value){lastStatus.current=value;settings.current.onTrackingStatus?.(value)}}
 /** One-off message, or an urgent state (tracking lost/paused) that must replace any held message. */
 function announce(value:string,hold=1500){holdUntil.current=hold?performance.now()+hold:0;if(lastStatus.current!==value){lastStatus.current=value;settings.current.onTrackingStatus?.(value)}}
 /** Applies accumulated turning and the seated lift as one offset of the base reference space. */
 function applySpace(){
  const b=base.current;if(!b||ar||typeof XRRigidTransform==='undefined')return;
  const o=stageOffset(turn.current,settings.current.comfort.seated);if(!o)return;
  const identity=!o.position.x&&!o.position.y&&!o.position.z&&!o.orientation.y;
  gl.xr.setReferenceSpace(identity?b:b.getOffsetReferenceSpace(new XRRigidTransform(o.position,o.orientation)));
 }
 function rotate(degrees:number){
  const h=head.current;if(!h)return false;const o=turnAroundHead(h,degrees);if(!o)return false;
  turn.current=composeYaw(turn.current,toYawRigid(o));applySpace();return true;
 }

 useEffect(()=>{if(ar){placed.current=false;hit.current=null;fresh.current=0;lock.current=null;if(root.current)root.current.visible=false;announce('Scan a level surface to place the model.',0)}},[ar,resetPlacement]);
 // Seated/standing can change while presenting (e.g. from a DOM overlay); reapply immediately.
 useEffect(()=>{applySpace();
 // applySpace reads only refs; re-run when the seated setting changes.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[settingsComfort.seated]);

 function target(frame:XRFrame,input:XRInputSource,space:XRReferenceSpace){
  const pose=frame.getPose(input.targetRaySpace,space);
  if(!pose)return null;
  const p=pose.transform.position,q=pose.transform.orientation;
  const dir=new Vector3(0,0,-1).applyQuaternion(new Quaternion(q.x,q.y,q.z,q.w));
  return teleportDestination(manifest,p,dir,offset.current);
 }
 useEffect(()=>{
  const session=gl.xr.getSession();if(!session)return;
  // Capture the base space once per session; later stage mounts in the same session reuse it.
  if(baseSession.current!==session){baseSession.current=session;base.current=gl.xr.getReferenceSpace();turn.current=IDENTITY_YAW}
  const baseSpace=base.current;
  let disposed=false;
  const reset=()=>{hit.current=null;fresh.current=0;lock.current=null;head.current=null;needsRebase.current=true;gesturePair.current=null;if(ar){placed.current=false;if(root.current)root.current.visible=false}announce('Tracking origin changed; scan again or re-center.')};
  baseSpace?.addEventListener('reset',reset);
  if(!ar)applySpace();
  if(ar){
   void (async()=>{try{const viewer=await session.requestReferenceSpace('viewer');if(disposed)return;const next=await session.requestHitTestSource?.({space:viewer});if(next){if(disposed)next.cancel();else source.current=next}else if(!disposed)status('Surface detection unavailable. Use desktop or Apple Quick Look.')}catch{if(!disposed)status('Surface detection unavailable. Use desktop or Apple Quick Look.')}})();
  }
  const select=(event:XRInputSourceEvent)=>{
   const space=gl.xr.getReferenceSpace();if(!space||!root.current||session.visibilityState!=='visible'||pulls.current.turned(event.inputSource))return;
   if(ar){
    // A finger lifted at the end of a pinch/twist is not a placement.
    if(performance.now()-gestureAt.current<400)return;
    if(!hit.current||!freshHit(performance.now(),fresh.current))return;
    root.current.matrix.copy(hit.current);root.current.matrixWorldNeedsUpdate=true;root.current.visible=true;placed.current=true;announce('Model placed. Select another level surface to reposition.');
   }else if(head.current&&event.frame.getViewerPose(space)){// tracked at the moment of the pull; a slow frame before it is no reason to drop it
    const pose=event.frame.getPose(event.inputSource.targetRaySpace,space);if(!pose)return;const q=pose.transform.orientation;const dir=new Vector3(0,0,-1).applyQuaternion(new Quaternion(q.x,q.y,q.z,q.w));
    const selected=raySelection(pose.transform.position,dir,settings.current.targets,offset.current,head.current);if(selected){
     // The consumer shows its own message; hold routine status, then resume it.
     holdUntil.current=performance.now()+1500;lastStatus.current='';settings.current.onInteract?.(selected);return}
    const p=target(event.frame,event.inputSource,space);if(!p)return;
    offset.current=teleportOffset(p,head.current);root.current.position.set(offset.current.x,0,offset.current.z);lastSafe.current=p;settings.current.onTeleport(p);announce('Teleported. Point at the ground and select to move again.');
   }
  };
  session.addEventListener('select',select);
  // Hands and eye-and-pinch have no thumbstick: a pinch pulled sideways turns instead. Measured in the unturned base space.
  const held=pulls.current,pinch=(e:XRInputSourceEvent)=>{if(ar||!baseSpace||!stickless(e.inputSource))return;const p=e.frame.getPose(e.inputSource.gripSpace??e.inputSource.targetRaySpace,baseSpace),v=e.frame.getViewerPose(baseSpace);if(!p||!v)return;const o=v.transform.orientation,f=new Vector3(0,0,-1).applyQuaternion(new Quaternion(o.x,o.y,o.z,o.w));held.start(e.inputSource,p.transform.position,Math.atan2(-f.x,-f.z))},letGo=(e:XRInputSourceEvent)=>held.end(e.inputSource);
  session.addEventListener('selectstart',pinch);session.addEventListener('selectend',letGo);
  return()=>{
   disposed=true;session.removeEventListener('select',select);session.removeEventListener('selectstart',pinch);session.removeEventListener('selectend',letGo);held.clear();baseSpace?.removeEventListener('reset',reset);source.current?.cancel();source.current=null;hit.current=null;head.current=null;fresh.current=0;lock.current=null;gesturePair.current=null;
   // Leave the session's reference space as found, so another stage in this session starts clean.
   if(baseSpace&&gl.xr.getSession()===session)gl.xr.setReferenceSpace(baseSpace);
  };
 // Mode, manifest and renderer are immutable for this session; handlers read only mutable refs.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[gl,mode,manifest]);

 function hideRays(){for(const r of rays)if(r.current)r.current.visible=false}
 useFrame((_,dt,frame)=>{
  if(!marker.current)return;const prior=lock.current;lock.current=null;marker.current.visible=false;hit.current=null;head.current=null;hideRays();
  const space=gl.xr.getReferenceSpace();if(!frame||!space){vignette.current=0;return}const xrFrame=frame as XRFrame;const session=xrFrame.session;
  if(session.visibilityState!=='visible'){fresh.current=0;lock.current=null;needsRebase.current=true;vignette.current=0;gesturePair.current=null;if(ar&&root.current)root.current.visible=false;announce('Immersive view paused.',0);return;}
  const inputs:XRInputSource[]=Array.from(session.inputSources);
  if(ar){
   const view=xrFrame.getViewerPose(space);
   if(!view){gesturePair.current=null;if(root.current)root.current.visible=false;announce('Tracking lost. Hold still and scan your surroundings.',0);return;}
   if(root.current)root.current.visible=placed.current;
   // Two simultaneous screen touches: pinch to scale, twist to rotate.
   const touches=inputs.filter(i=>i.targetRayMode==='screen'&&i.gamepad&&i.gamepad.axes.length>=2);
   if(touches.length>=2){
    const pair:[ScreenPoint,ScreenPoint]=[{x:touches[0].gamepad!.axes[0],y:touches[0].gamepad!.axes[1]},{x:touches[1].gamepad!.axes[0],y:touches[1].gamepad!.axes[1]}];
    if(gesturePair.current){const g=pinchTwist(gesturePair.current,pair);if(g&&(g.scale!==1||g.yaw!==0))settings.current.onGesture?.(g)}
    gesturePair.current=pair;gestureAt.current=performance.now();
    status(placed.current?'Pinch to scale, twist to rotate.':'Place the model first, then pinch or twist to adjust it.');return;
   }
   gesturePair.current=null;
   if(view.emulatedPosition){status('Tracking is limited. Move the device slowly and keep the surface in view.');return}
   if(!source.current)return;
   const pose=xrFrame.getHitTestResults(source.current)[0]?.getPose(space);
   const now=performance.now();
   lock.current=pose?surfaceLock(prior,pose.transform.matrix,now):null;
   if(!pose||!lock.current){status(placed.current?'Model placed; scan a level surface to reposition.':'Scan a level surface to place the model.');return;}
   if(lock.current.count<3){status('Hold still to confirm the level surface.');return}
   const mat=new Matrix4().fromArray(pose.transform.matrix);hit.current=mat;fresh.current=performance.now();
   marker.current.matrix.copy(mat);marker.current.matrixWorldNeedsUpdate=true;marker.current.visible=true;status(placed.current?'Level surface found; select to reposition.':'Level surface found; select to place.');
   return;
  }
  const c=settings.current.comfort;
  const view=xrFrame.getViewerPose(space);
  if(!view){needsRebase.current=true;vignette.current=easeVignette(vignette.current,0,dt);announce('Headset tracking lost; stay within your physical boundary.',0);return;}
  const h={x:view.transform.position.x,z:view.transform.position.z};
  if(!Number.isFinite(h.x)||!Number.isFinite(h.z)){needsRebase.current=true;return;}
  head.current=h;fresh.current=performance.now();
  let moved=0,turnedRate=0;
  if(root.current){
   if(view.emulatedPosition){
    // 3DoF fallback: position is a neck model, not tracking. Do not walk on it; rebase on recovery.
    emulated.current=true;status('Position tracking limited: turning and teleport still work; walking is paused.');
   }else{
    if(emulated.current){emulated.current=false;needsRebase.current=true}
    if(needsRebase.current){offset.current=teleportOffset(lastSafe.current,h);root.current.position.set(offset.current.x,0,offset.current.z);needsRebase.current=false;}
    const result=trackedWalk(manifest,lastSafe.current,h,offset.current);lastSafe.current=result.position;offset.current=result.offset;root.current.position.set(offset.current.x,0,offset.current.z);
    status(result.corrected?'Virtual boundary reached; stay inside your physical play area.':c.seated?'VR tracking active · seated. Teleport to move.':'VR tracking active. Teleport to move.');
    if(performance.now()-lastMotion.current>100){lastMotion.current=performance.now();settings.current.onTeleport(result.position)}
   }
   const pads:PadInput[]=inputs.filter(i=>i.gamepad).map(i=>({handedness:i.handedness,axes:Array.from(i.gamepad!.axes),buttons:Array.from(i.gamepad!.buttons)}));
   const intent=controllerIntent(pads,c.smoothMove,recenter.current);recenter.current=intent.state;
   if(intent.recenter){turn.current=IDENTITY_YAW;applySpace();needsRebase.current=true;announce('Re-centred on your last safe point.');}
   else if(c.turn==='snap'){const r=snapTurn(intent.turnX,snap.current,c.snapDegrees);snap.current=r.state;if(r.turn&&rotate(r.turn)&&c.vignette)vignette.current=Math.max(vignette.current,.6)}
   else if(c.turn==='smooth'){const d=smoothTurn(intent.turnX,dt);if(d&&rotate(d))turnedRate=Math.abs(d)/Math.max(dt,1e-3)}
   if(c.turn!=='off'&&base.current)for(const i of inputs){if(!stickless(i))continue;const p=xrFrame.getPose(i.gripSpace??i.targetRaySpace,base.current),t=p?pulls.current.move(i,p.transform.position,c.snapDegrees):0;if(t&&rotate(t)&&c.vignette)vignette.current=Math.max(vignette.current,.6)}
   if(c.smoothMove&&!emulated.current&&(intent.move[0]||intent.move[1])){
    const o=view.transform.orientation;const forward=new Vector3(0,0,-1).applyQuaternion(new Quaternion(o.x,o.y,o.z,o.w));
    const step=stickVector(intent.move,dt,forward);const p={x:h.x-offset.current.x,z:h.z-offset.current.z};
    if((step.x||step.z)&&canWalk(manifest,p)){const next=walk(manifest,p,step.x,step.z);moved=Math.hypot(next.x-p.x,next.z-p.z)/Math.max(dt,1e-3);lastSafe.current=next;offset.current=teleportOffset(next,h);root.current.position.set(offset.current.x,0,offset.current.z);if(performance.now()-lastMotion.current>100){lastMotion.current=performance.now();settings.current.onTeleport(next)}}
   }
  }
  vignette.current=easeVignette(vignette.current,vignetteTarget(c.vignette,moved,turnedRate),dt);
  // Controller rays, so selection and teleport always show what they point at.
  let shown=0;
  for(const input of inputs){if(shown>=rays.length)break;if(!points(input))continue;const pose=xrFrame.getPose(input.targetRaySpace,space);const ray=rays[shown].current;if(!pose||!ray)continue;ray.matrix.fromArray(pose.transform.matrix);ray.matrixWorldNeedsUpdate=true;ray.visible=true;shown++}
  const input=inputs.find(i=>points(i)||i.targetRayMode==='gaze');if(!input)return;
  const p=target(xrFrame,input,space);if(!p)return;
  marker.current.matrix.makeTranslation(p.x+offset.current.x,.03,p.z+offset.current.z);marker.current.matrixWorldNeedsUpdate=true;marker.current.visible=true;
 });
 return <>
  <group ref={root} name="xr-stage-root" visible={!ar} matrixAutoUpdate={!ar} position={ar?[0,0,0]:[-manifest.spawn.x,0,-manifest.spawn.z]}>
   <group scale={ar?arScale:1} rotation={[0,ar?yaw*Math.PI/180:0,0]}>{children}{!ar&&manifest.portals.map(p=><mesh key={p.id} position={[p.x,.05,p.z]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.65,.82,32]}/><meshBasicMaterial color="#d4ae66" side={DoubleSide}/></mesh>)}{!ar&&targets.map(t=><mesh key={'target:'+t.id} position={[t.x,t.y,t.z]}><sphereGeometry args={[Math.min(.18,t.radius*.4),12,8]}/><meshBasicMaterial color="#b2f0d0" transparent opacity={.85}/></mesh>)}</group>
   {ar&&ruler&&<group position={[0,.025,0]}><mesh><boxGeometry args={[1,.018,.018]}/><meshBasicMaterial color="#fff3a0"/></mesh>{[-.5,.5].map(x=><mesh key={x} position={[x,0,0]}><boxGeometry args={[.018,.018,.1]}/><meshBasicMaterial color="#fff3a0"/></mesh>)}{[-.4,-.3,-.2,-.1,0,.1,.2,.3,.4].map(x=><mesh key={'tick'+x} position={[x,0,0]}><boxGeometry args={[.006,.022,.05]}/><meshBasicMaterial color="#fff3a0"/></mesh>)}</group>}
  </group>
  <group ref={marker} matrixAutoUpdate={false} visible={false}><mesh rotation={[-Math.PI/2,0,0]}><ringGeometry args={ar?[.08,.105,32]:[.24,.35,32]}/><meshBasicMaterial color="#b6f4d1" side={DoubleSide}/></mesh></group>
  {!ar&&rays.map((r,i)=><group key={i} ref={r} matrixAutoUpdate={false} visible={false}><mesh position={[0,0,-1.5]}><boxGeometry args={[.004,.004,3]}/><meshBasicMaterial color="#e6f7ee" transparent opacity={.55}/></mesh></group>)}
  {!ar&&<XRHands/>}
  {!ar&&<ComfortVignette strength={vignette}/>}
 </>;
}
