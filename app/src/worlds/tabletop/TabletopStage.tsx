// The table in the player's own room (AR) or in a quiet dark one (VR). One set of rules for a phone's touch, controllers,
// tracked hands and eye-and-pinch: point and select to look at something, two hands or two fingers to resize and turn,
// the gold handle to move the table. The session belongs to shared/spatial/WorldXR; this only reads it.
import {useEffect,useMemo,useRef,type ReactNode} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {DoubleSide,Group,Matrix4,Quaternion,Vector3} from 'three';
import type {WorldXRMode} from '../../shared/spatial/WorldXR';
import {Board,type BoardWords} from '../../shared/spatial/xr-board';
import {controllerIntent,snapTurn,type ComfortSettings,type PadInput,type SnapState} from '../../shared/spatial/xr-comfort';
import {points,Pulls,stickless,twoHands,type P3} from '../../shared/spatial/xr-input';
import {XRHands} from '../../shared/spatial/XRHands';
import {freshHit} from '../../shared/spatial-controls';
import {pinchTwist,surfaceLock,type ScreenPoint,type SurfaceLock} from '../sanctuary/sanctuary-xr';
import {fitWidth,pick,type Focus,type Item} from './masterplan';

export type Placing={scale:number;yaw:number};
declare global{interface Window{__tabletop?:{mode:WorldXRMode;placed:boolean;moving:boolean;x:number;y:number;z:number;yaw:number;width:number;hover:string|null;hands:number}}}
const BOARD={w:.52,h:.26},HANDLE=.035,vec=new Vector3(),rot=new Quaternion();
type Ray={from:P3;dir:P3};

export function TabletopStage({mode,focus,floor,list,width,yaw,comfort,words,resetPlacement,onPick,onHover,onBack,onGesture,onStatus,children,raised}:{mode:WorldXRMode;focus:Focus;floor:number;list:readonly Item[];/** Of the model, in metres of the room. */width:number;/** Degrees. */yaw:number;comfort:ComfortSettings;words:BoardWords;resetPlacement:number;onPick:(i:Item)=>void;onHover:(id:string|null)=>void;onBack:()=>void;onGesture:(g:Placing)=>void;onStatus:(s:string)=>void;children:ReactNode;raised?:ReactNode}){
 const {gl}=useThree(),ar=mode==='immersive-ar',root=useRef<Group>(null),marker=useRef<Group>(null),card=useRef<Group>(null),handle=useRef<Group>(null),rays=[useRef<Group>(null),useRef<Group>(null)];
 const now=useRef({focus,floor,list,width,yaw,comfort,onPick,onHover,onBack,onGesture,onStatus});now.current={focus,floor,list,width,yaw,comfort,onPick,onHover,onBack,onGesture,onStatus};
 const placed=useRef(false),moving=useRef(false),lock=useRef<SurfaceLock|null>(null),hit=useRef<Matrix4|null>(null),fresh=useRef(0),source=useRef<XRHitTestSource|null>(null),said=useRef(''),hovered=useRef<string|null>(null);
 const held=useRef(new Map<XRInputSource,P3>()),pair=useRef<[P3,P3]|null>(null),touches=useRef<[ScreenPoint,ScreenPoint]|null>(null),busyAt=useRef(-Infinity),pulls=useRef(new Pulls<XRInputSource>()),snap=useRef<SnapState>({armed:true}),stick=useRef({recenter:false});
 const plate=useMemo(()=>new Board(1024,512),[]);useEffect(()=>()=>plate.dispose(),[plate]);useEffect(()=>plate.write(words),[plate,words]);
 const say=(s:string)=>{if(said.current!==s){said.current=s;now.current.onStatus(s)}};
 useEffect(()=>{placed.current=false;moving.current=false;lock.current=null;hit.current=null;if(root.current)root.current.visible=false;if(card.current)card.current.visible=false},[mode,resetPlacement]);

 /** A ray turned into the model's own metres, where the ground's middle is 0. */
 const inModel=(r:Ray):Ray=>{const g=root.current!,{width:w,yaw:y,focus:f}=now.current,k=f.w/w,a=-y*Math.PI/180,c=Math.cos(a),s=Math.sin(a),p=vec.set(r.from.x,r.from.y,r.from.z).applyMatrix4(new Matrix4().copy(g.matrixWorld).invert()),from={x:(c*p.x+s*p.z)*k,y:p.y*k,z:(-s*p.x+c*p.z)*k};
  const d=vec.set(r.dir.x,r.dir.y,r.dir.z).transformDirection(new Matrix4().copy(g.matrixWorld).invert());return{from,dir:{x:c*d.x+s*d.z,y:d.y,z:-s*d.x+c*d.z}}};
 /** Distance along a ray to a small ball in the room, or null. */
 const ball=(r:Ray,at:Vector3,size:number)=>{const x=at.x-r.from.x,y=at.y-r.from.y,z=at.z-r.from.z,t=x*r.dir.x+y*r.dir.y+z*r.dir.z;return t>0&&Math.hypot(x-t*r.dir.x,y-t*r.dir.y,z-t*r.dir.z)<=size?t:null};
 const onCard=(r:Ray)=>{const g=card.current;if(!g?.visible)return false;const inv=new Matrix4().copy(g.matrixWorld).invert(),p=new Vector3(r.from.x,r.from.y,r.from.z).applyMatrix4(inv),d=new Vector3(r.dir.x,r.dir.y,r.dir.z).transformDirection(inv);if(Math.abs(d.z)<1e-4)return false;const t=-p.z/d.z;return t>0&&Math.abs(p.x+t*d.x)<=BOARD.w/2&&Math.abs(p.y+t*d.y)<=BOARD.h/2};
 const rayOf=(frame:XRFrame,i:XRInputSource,space:XRReferenceSpace):Ray|null=>{const p=frame.getPose(i.targetRaySpace,space);if(!p)return null;const o=p.transform.position,q=p.transform.orientation;vec.set(0,0,-1).applyQuaternion(rot.set(q.x,q.y,q.z,q.w));return{from:{x:o.x,y:o.y,z:o.z},dir:{x:vec.x,y:vec.y,z:vec.z}}};
 const grip=(frame:XRFrame,i:XRInputSource,space:XRReferenceSpace):P3|null=>{const p=frame.getPose(i.gripSpace??i.targetRaySpace,space)?.transform.position;return p?{x:p.x,y:p.y,z:p.z}:null};

 useEffect(()=>{
  const session=gl.xr.getSession(),space=gl.xr.getReferenceSpace();if(!session||!space)return;let over=false;const holds=held.current,turns=pulls.current;
  if(ar)void (async()=>{try{const viewer=await session.requestReferenceSpace('viewer');if(over)return;const s=await session.requestHitTestSource?.({space:viewer});if(s){if(over)s.cancel();else source.current=s}}catch{if(!over)say('Surface detection is not available here. Use the screen view.')}})();
  const reset=()=>{placed.current=false;lock.current=null;hit.current=null;say('Tracking started again. Place the table once more.')};
  const start=(e:XRInputSourceEvent)=>{if(e.inputSource.targetRayMode==='screen')return;const p=grip(e.frame,e.inputSource,space),v=e.frame.getViewerPose(space);if(!p)return;holds.set(e.inputSource,p);if(v&&stickless(e.inputSource)){const o=v.transform.orientation;vec.set(0,0,-1).applyQuaternion(rot.set(o.x,o.y,o.z,o.w));turns.start(e.inputSource,p,Math.atan2(-vec.x,-vec.z))}};
  const end=(e:XRInputSourceEvent)=>{holds.delete(e.inputSource);turns.end(e.inputSource);pair.current=null};
  const select=(e:XRInputSourceEvent)=>{
   if(session.visibilityState!=='visible'||turns.turned(e.inputSource)||performance.now()-busyAt.current<400)return;
   if(ar&&(!placed.current||moving.current)){
    if(!hit.current||!freshHit(performance.now(),fresh.current))return;const g=root.current!;g.position.setFromMatrixPosition(hit.current);
    // Turned to face whoever placed it, so the scale bar and the card are on their side.
    const v=e.frame.getViewerPose(space)?.transform.position;if(v)g.rotation.y=Math.atan2(v.x-g.position.x,v.z-g.position.z);
    g.updateMatrixWorld(true);placed.current=true;moving.current=false;say('Table placed. Point at something and select it.');return;
   }
   const r=rayOf(e.frame,e.inputSource,space);if(!r||!root.current?.visible)return;
   if(onCard(r)){now.current.onBack();return}
   if(ar&&handle.current&&ball(r,handle.current.getWorldPosition(new Vector3()),HANDLE*1.6)!==null){moving.current=true;lock.current=null;say('Moving the table. Point at a level surface and select.');return}
   const m=inModel(r),i=pick(now.current.list,now.current.focus,now.current.floor,m.from,m.dir);if(i)now.current.onPick(i);
  };
  space.addEventListener('reset',reset);session.addEventListener('selectstart',start);session.addEventListener('selectend',end);session.addEventListener('select',select);
  return()=>{over=true;space.removeEventListener('reset',reset);session.removeEventListener('selectstart',start);session.removeEventListener('selectend',end);session.removeEventListener('select',select);source.current?.cancel();source.current=null;holds.clear();turns.clear();delete window.__tabletop};
 // The session, its space and the mode do not change while this is mounted; everything else is read from refs.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[gl,mode]);

 useFrame((_,raw,xrFrame)=>{
  const g=root.current,frame=xrFrame as XRFrame|undefined,space=gl.xr.getReferenceSpace();if(!g||!marker.current)return;const prior=lock.current;lock.current=null;hit.current=null;marker.current.visible=false;for(const r of rays)if(r.current)r.current.visible=false;
  if(!frame||!space)return;const session=frame.session,view=frame.getViewerPose(space),dt=Math.min(raw,.1);
  if(session.visibilityState!=='visible'){say('Paused.');pair.current=null;touches.current=null;return}
  if(!view){g.visible=false;if(card.current)card.current.visible=false;say('Tracking lost. Look around slowly.');return}
  const eye=view.transform.position,o=view.transform.orientation;
  if(!ar&&!placed.current&&!view.emulatedPosition){// an arm's length ahead and at hand height, whether standing or sitting
   vec.set(0,0,-1).applyQuaternion(rot.set(o.x,o.y,o.z,o.w));const a=Math.atan2(-vec.x,-vec.z),away=.35+now.current.width/2;
   g.position.set(eye.x-Math.sin(a)*away,Math.min(1.05,Math.max(.45,eye.y-.65)),eye.z-Math.cos(a)*away);g.rotation.y=a;g.updateMatrixWorld(true);placed.current=true;say('The table is in front of you. Point at something and select it.');
  }
  g.visible=placed.current;const inputs=Array.from(session.inputSources),c=now.current;
  // Two fingers on a phone, or two pinched hands or triggers in a headset.
  const fingers=inputs.filter(i=>i.targetRayMode==='screen'&&i.gamepad&&i.gamepad.axes.length>=2);
  if(fingers.length>=2){const p:[ScreenPoint,ScreenPoint]=[{x:fingers[0].gamepad!.axes[0],y:fingers[0].gamepad!.axes[1]},{x:fingers[1].gamepad!.axes[0],y:fingers[1].gamepad!.axes[1]}],t=touches.current&&pinchTwist(touches.current,p);if(t&&(t.scale!==1||t.yaw))c.onGesture(t);touches.current=p;busyAt.current=performance.now()}else touches.current=null;
  const both=[...held.current.keys()].slice(0,2).map(i=>grip(frame,i,space));
  if(both.length===2&&both[0]&&both[1]){const p:[P3,P3]=[both[0],both[1]],t=pair.current&&twoHands(pair.current,p);if(t)c.onGesture(t);pair.current=p;busyAt.current=performance.now()}else pair.current=null;
  if(placed.current&&!pair.current){
   // One pinch pulled sideways, or a push of the stick, turns the table. The player is never moved here.
   if(both.length===1)for(const i of inputs)if(stickless(i)&&held.current.has(i)){const p=grip(frame,i,space),t=p?pulls.current.move(i,p,15):0;if(t)c.onGesture({scale:1,yaw:-t})}
   const pads:PadInput[]=inputs.filter(i=>i.gamepad&&!i.hand&&i.targetRayMode==='tracked-pointer').map(i=>({handedness:i.handedness,axes:Array.from(i.gamepad!.axes),buttons:Array.from(i.gamepad!.buttons)})),want=controllerIntent(pads,true,stick.current);stick.current=want.state;
   const s=snapTurn(want.turnX,snap.current,15);snap.current=s.state;if(s.turn)c.onGesture({scale:1,yaw:s.turn});if(Math.abs(want.move[1])>.3)c.onGesture({scale:1-want.move[1]*dt*.8,yaw:0});
  }
  // Where the table would stand.
  if(ar&&(!placed.current||moving.current)){
   const pose=source.current?frame.getHitTestResults(source.current)[0]?.getPose(space):undefined,at=performance.now();lock.current=pose&&!view.emulatedPosition?surfaceLock(prior,pose.transform.matrix,at):null;
   if(!pose||!lock.current)say('Look at a table or the floor to find a level surface.');
   else if(lock.current.count<3)say('Hold still to confirm the level surface.');
   else{const m=new Matrix4().fromArray(pose.transform.matrix);hit.current=m;fresh.current=at;marker.current.matrix.copy(m);marker.current.matrixWorldNeedsUpdate=true;marker.current.visible=true;say('Level surface found. Select to put the table here.')}
  }
  // The card stands over the far edge and faces the eyes.
  if(card.current&&placed.current){const d=c.width*c.focus.d/c.focus.w;vec.set(0,Math.max(.3,c.width*.42),-d/2-.06).applyMatrix4(g.matrixWorld);card.current.position.copy(vec);card.current.rotation.set(0,Math.atan2(eye.x-vec.x,eye.z-vec.z),0);card.current.visible=true;card.current.updateMatrixWorld(true)}
  let shown=0,over:string|null=null;
  for(const i of inputs){if(!points(i))continue;const r=rayOf(frame,i,space);if(!r)continue;const line=rays[shown]?.current,p=frame.getPose(i.targetRaySpace,space);if(line&&p){line.matrix.fromArray(p.transform.matrix);line.matrixWorldNeedsUpdate=true;line.visible=true;shown++}
   if(placed.current&&!over){const m=inModel(r);over=pick(c.list,c.focus,c.floor,m.from,m.dir)?.id??null}}
  if(over!==hovered.current){hovered.current=over;c.onHover(over)}
  window.__tabletop={mode,placed:placed.current,moving:moving.current,x:g.position.x,y:g.position.y,z:g.position.z,yaw:g.rotation.y+c.yaw*Math.PI/180,width:c.width,hover:over,hands:inputs.filter(i=>i.hand).length};
 });
 const deep=width*focus.d/focus.w;
 return<>
  <group ref={root} visible={false} name="tabletop-root">
   <group rotation={[0,yaw*Math.PI/180,0]} scale={fitWidth(width)/focus.w}>{children}</group>
   {raised&&<group position={[0,Math.max(.16,width*.2),0]} rotation={[0,yaw*Math.PI/180,0]}>{raised}</group>}
   {ar&&<group ref={handle} position={[0,.02,deep/2+.07]}><mesh><sphereGeometry args={[HANDLE*.7,20,14]}/><meshLambertMaterial color="#e3b85c" emissive="#5a3f0c"/></mesh></group>}
   {!ar&&<mesh position={[0,-.02,0]}><cylinderGeometry args={[Math.hypot(width,deep)/2+.08,Math.hypot(width,deep)/2+.05,.03,64]}/><meshLambertMaterial color="#3a2a1b"/></mesh>}
  </group>
  <group ref={card} visible={false}><mesh><planeGeometry args={[BOARD.w,BOARD.h]}/><meshBasicMaterial map={plate.map} transparent side={DoubleSide} toneMapped={false}/></mesh></group>
  <group ref={marker} matrixAutoUpdate={false} visible={false}><mesh rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.08,.105,32]}/><meshBasicMaterial color="#b6f4d1" side={DoubleSide}/></mesh></group>
  {rays.map((r,i)=><group key={i} ref={r} matrixAutoUpdate={false} visible={false}><mesh position={[0,0,-.75]}><boxGeometry args={[.003,.003,1.5]}/><meshBasicMaterial color="#e6f7ee" transparent opacity={.5}/></mesh></group>)}
  {!ar&&<><XRHands/><mesh rotation={[-Math.PI/2,0,0]}><circleGeometry args={[3,64]}/><meshLambertMaterial color="#17302b"/></mesh></>}
 </>;
}
