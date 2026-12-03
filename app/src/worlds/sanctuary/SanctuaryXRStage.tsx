import {useEffect,useRef,type ReactNode} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Group,Matrix4,Quaternion,Vector3,DoubleSide} from 'three';
import type {WorldXRMode} from '../../shared/spatial/WorldXR';
import {canWalk,walk,type Point,type SanctuaryManifest} from './sanctuary';
import {freshHit,stickVector,raySelection,type SpatialTarget} from '../../shared/spatial-controls';
import {horizontalSurface,TABLETOP_SCALE,teleportDestination,teleportOffset,trackedWalk} from './sanctuary-xr';

export function SanctuaryXRStage({mode,manifest,onTeleport,children,arScale=TABLETOP_SCALE,yaw=0,smooth=false,targets=[],onInteract,ruler=false,initialPosition,resetPlacement=0,onTrackingStatus}:{mode:WorldXRMode;manifest:SanctuaryManifest;onTeleport:(p:Point)=>void;children:ReactNode;arScale?:number;yaw?:number;smooth?:boolean;targets?:SpatialTarget[];onInteract?:(id:string)=>void;ruler?:boolean;initialPosition?:Point;resetPlacement?:number;onTrackingStatus?:(status:string)=>void}){
 const {gl}=useThree(),root=useRef<Group>(null),marker=useRef<Group>(null),source=useRef<XRHitTestSource|null>(null);
 const hit=useRef<Matrix4|null>(null),fresh=useRef(0),head=useRef<Point|null>(null),offset=useRef<Point>({x:-manifest.spawn.x,z:-manifest.spawn.z});
 const ar=mode==='immersive-ar';const start=initialPosition&&canWalk(manifest,initialPosition)?initialPosition:manifest.spawn;const lastSafe=useRef<Point>(start),needsRebase=useRef(true),placed=useRef(false),lastStatus=useRef('');const settings=useRef({smooth,targets,onInteract,onTeleport,onTrackingStatus});settings.current={smooth,targets,onInteract,onTeleport,onTrackingStatus};const lastMotion=useRef(0);
 function status(value:string){if(lastStatus.current!==value){lastStatus.current=value;settings.current.onTrackingStatus?.(value)}}
 useEffect(()=>{if(ar){placed.current=false;hit.current=null;fresh.current=0;if(root.current)root.current.visible=false;status('Scan a level surface to place the model.')}},[ar,resetPlacement]);
 function target(frame:XRFrame,input:XRInputSource,space:XRReferenceSpace){
  const pose=frame.getPose(input.targetRaySpace,space);
  if(!pose)return null;
  const p=pose.transform.position,q=pose.transform.orientation;
  const dir=new Vector3(0,0,-1).applyQuaternion(new Quaternion(q.x,q.y,q.z,q.w));
  return teleportDestination(manifest,p,dir,offset.current);
 }
 useEffect(()=>{
  const session=gl.xr.getSession();if(!session)return;
  let disposed=false;const space=gl.xr.getReferenceSpace();const reset=()=>{hit.current=null;fresh.current=0;head.current=null;needsRebase.current=true;if(ar){placed.current=false;if(root.current)root.current.visible=false}status('Tracking origin changed; scan again or re-center.');};space?.addEventListener('reset',reset);
  if(ar){
   void (async()=>{try{const viewer=await session.requestReferenceSpace('viewer');if(disposed)return;const next=await session.requestHitTestSource?.({space:viewer});if(next){if(disposed)next.cancel();else source.current=next}else if(!disposed)status('Surface detection unavailable. Use desktop or Apple Quick Look.')}catch{if(!disposed)status('Surface detection unavailable. Use desktop or Apple Quick Look.')}})();
  }
  const select=(event:XRInputSourceEvent)=>{
   const space=gl.xr.getReferenceSpace();if(!space||!root.current||session.visibilityState!=='visible')return;
   if(ar){
    if(!hit.current||!freshHit(performance.now(),fresh.current))return;
    root.current.matrix.copy(hit.current);root.current.matrixWorldNeedsUpdate=true;root.current.visible=true;placed.current=true;status('Model placed. Select another level surface to reposition.');
   }else if(head.current&&freshHit(performance.now(),fresh.current)){
    const pose=event.frame.getPose(event.inputSource.targetRaySpace,space);if(!pose)return;const q=pose.transform.orientation;const dir=new Vector3(0,0,-1).applyQuaternion(new Quaternion(q.x,q.y,q.z,q.w));const selected=raySelection(pose.transform.position,dir,settings.current.targets,offset.current,head.current);if(selected){settings.current.onInteract?.(selected);return}const p=target(event.frame,event.inputSource,space);if(!p)return;
    offset.current=teleportOffset(p,head.current);root.current.position.set(offset.current.x,0,offset.current.z);lastSafe.current=p;settings.current.onTeleport(p);
   }
  };
  session.addEventListener('select',select);
  return()=>{disposed=true;session.removeEventListener('select',select);space?.removeEventListener('reset',reset);source.current?.cancel();source.current=null;hit.current=null;head.current=null;fresh.current=0};
 // Mode, manifest and renderer are immutable for this session; target uses only mutable refs.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[gl,mode,manifest]);
 useFrame((_,dt,frame)=>{
  if(!marker.current)return;marker.current.visible=false;hit.current=null;head.current=null;
  const space=gl.xr.getReferenceSpace();if(!frame||!space)return;const session=(frame as XRFrame).session;if(session.visibilityState!=='visible'){fresh.current=0;needsRebase.current=true;if(ar&&root.current)root.current.visible=false;status('Immersive view paused.');return;}
  if(ar){
   if(!frame.getViewerPose(space)){if(root.current)root.current.visible=false;status('Tracking lost. Hold still and scan your surroundings.');return;}if(root.current)root.current.visible=placed.current;
   if(!source.current)return;
   const pose=frame.getHitTestResults(source.current)[0]?.getPose(space);
   if(!pose||!horizontalSurface(pose.transform.matrix)){status(placed.current?'Model placed; scan a level surface to reposition.':'Scan a level surface to place the model.');return;}
   const mat=new Matrix4().fromArray(pose.transform.matrix);hit.current=mat;fresh.current=performance.now();
   marker.current.matrix.copy(mat);marker.current.matrixWorldNeedsUpdate=true;marker.current.visible=true;status(placed.current?'Level surface found; select to reposition.':'Level surface found; select to place.');
  }else{
   const view=frame.getViewerPose(space);if(!view){needsRebase.current=true;status('Headset tracking lost; stay within your physical boundary.');return;}head.current={x:view.transform.position.x,z:view.transform.position.z};if(!Number.isFinite(head.current.x)||!Number.isFinite(head.current.z)){head.current=null;needsRebase.current=true;return;}fresh.current=performance.now();if(root.current){if(needsRebase.current){offset.current=teleportOffset(lastSafe.current,head.current);root.current.position.set(offset.current.x,0,offset.current.z);needsRebase.current=false;}const result=trackedWalk(manifest,lastSafe.current,head.current,offset.current);lastSafe.current=result.position;offset.current=result.offset;root.current.position.set(offset.current.x,0,offset.current.z);status(result.corrected?'Virtual boundary reached; stay inside your physical play area.':'VR tracking active. Teleport to move.');if(performance.now()-lastMotion.current>100){lastMotion.current=performance.now();settings.current.onTeleport(result.position)}}
   const inputs:XRInputSource[]=Array.from((frame as XRFrame).session.inputSources);const input=inputs.find(i=>i.targetRayMode==='tracked-pointer'||i.targetRayMode==='gaze');if(!input)return;
   if(settings.current.smooth&&root.current){const controller=inputs.find(i=>i.handedness==='left'&&i.gamepad)||inputs.find(i=>i.gamepad);const o=view.transform.orientation;const forward=new Vector3(0,0,-1).applyQuaternion(new Quaternion(o.x,o.y,o.z,o.w));const step=stickVector(controller?.gamepad?.axes??[],dt,forward);const p={x:head.current.x-offset.current.x,z:head.current.z-offset.current.z};if((step.x||step.z)&&canWalk(manifest,p)){const next=walk(manifest,p,step.x,step.z);lastSafe.current=next;offset.current=teleportOffset(next,head.current);root.current.position.set(offset.current.x,0,offset.current.z);if(performance.now()-lastMotion.current>100){lastMotion.current=performance.now();settings.current.onTeleport(next)}}}
   const p=target(frame,input,space);if(!p)return;
   marker.current.matrix.makeTranslation(p.x+offset.current.x,.03,p.z+offset.current.z);marker.current.matrixWorldNeedsUpdate=true;marker.current.visible=true;
  }
 });
 return <>
  <group ref={root} visible={!ar} matrixAutoUpdate={!ar} position={ar?[0,0,0]:[-manifest.spawn.x,0,-manifest.spawn.z]}>
   <group scale={ar?arScale:1} rotation={[0,ar?yaw*Math.PI/180:0,0]}>{children}{!ar&&manifest.portals.map(p=><mesh key={p.id} position={[p.x,.05,p.z]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.65,.82,32]}/><meshBasicMaterial color="#d4ae66" side={DoubleSide}/></mesh>)}</group>{ar&&ruler&&<group position={[0,.025,0]}><mesh><boxGeometry args={[1,.018,.018]}/><meshBasicMaterial color="#fff3a0"/></mesh>{[-.5,.5].map(x=><mesh key={x} position={[x,0,0]}><boxGeometry args={[.018,.018,.1]}/><meshBasicMaterial color="#fff3a0"/></mesh>)}</group>}
  </group>
  <group ref={marker} matrixAutoUpdate={false} visible={false}><mesh rotation={[-Math.PI/2,0,0]}><ringGeometry args={ar?[.08,.105,32]:[.24,.35,32]}/><meshBasicMaterial color="#b6f4d1" side={DoubleSide}/></mesh></group>
 </>;
}
