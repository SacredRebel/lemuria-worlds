// A person on the movement kit (src/movement): every world that shows a player, a preview or a figure in this app draws it here.
// What the kit does not know stays beside it: the clothes and colours, the face (body-layer.ts) and the values the browser tests read.
// HumanModel.tsx is the body from before; ?walker=old in the address, or a model without a person's skeleton, still goes there.
import {useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {AnimationMixer,Bone,Group,LoopOnce,Mesh,SkinnedMesh,Vector3,type Object3D,type Skeleton} from 'three';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {isWorldInputPaused} from '../plugs/world-input';
import {carried,chase,heard,createMover,createPerson,LIBRARY,ownMove,stand,stepMover,type Mover,type Person} from '../movement/index.mjs';
import {BodyLayer,type LayerInput} from './body-layer';
import {bodyStep} from './body-step';
import type {BodyMotion} from './Character';
import type {PilotClip} from './avatar-pilot.mjs';
import type {Position} from './higher-self';
import {useHumanAvatar} from './HumanAvatarContext';
import {dressPerson} from './human-materials';
import {kitSexOf,type KitDrive} from './motion-kit';
import {lookFor,personOf,watchPersonLook} from './people';
import {posedBox} from './posed-box';
import {Performer} from './performer';
import {doing} from './doing';
import {rimAll} from './rim';
import {saddle} from './saddle';
import {expressionOffset} from './stock-preset.mjs';
import {readWay,watchWay,wearWay} from './ways';
import {probe} from './probe';

const NEEDS=['Hips','Spine','Head','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot','LeftArm','RightArm'];
/** Has this model a person's skeleton with the game's bone names? */
export const isPerson=(scene:Object3D)=>NEEDS.every(n=>scene.getObjectByName(n));
/** ?walker=old in the address: every world moves as it did before the kit, to compare. */

/** What a world or a preview calls a pose → the library's name for it. '' stands. */
const POSE:Record<string,string>={idle:'',walk:'',run:'',sit:'sit-ground-idle',meditation:'meditate',meditate:'meditate',wave:'wave',heart:'HeartGreeting',heartgreeting:'HeartGreeting',dance:'dance1',speak:'talkWarm',gesture:'talkLively',listen:'listen',smile:'',blink:''};
/** In a preview the figure also walks and runs, on the spot. */
const PREVIEW:Record<string,string>={walk:'walk',run:'jog'};
const poseOf=(n:string|null|undefined)=>{if(!n)return'';const k=n.toLowerCase();return k in POSE?POSE[k]:n in LIBRARY?n:''};
/** The names the tests and other pages know the moves by. */
const clipName=(move:string)=>/^(idle|walkStop|runStop)$/.test(move)?'Idle':/^(jog|run|runStart|sprint)$/.test(move)?'Run':/^(stroll|walk|walkStart|turn)/.test(move)?'Walk':/^dance/.test(move)?'Dance':/^sit/.test(move)?'Sit':move==='meditate'?'Meditation':move.charAt(0).toUpperCase()+move.slice(1);
const flat=()=>0;

type Made={frame:Group;size:Group;object:Object3D;rest:[Object3D,Vector3,Object3D['quaternion'],Vector3][];layer:BodyLayer;dress:ReturnType<typeof dressPerson>|null;person:ReturnType<typeof personOf>;sex:'masculine'|'feminine';kit:Person|null;performer:Performer|null;saddle:ReturnType<typeof saddle>;bones:Bone[];morphs:{mesh:Mesh;index:number;name:string;first:number}[]};

export function KitHuman({bend,position={x:0,z:0},animated=false,sprint=false,worldAction='Idle',controlledInput=false,onRenderedPosition,motion,act,kit,sense,preview}:{
 /** In the menu: the activity to look at, by its id (acts.ts). */preview?:string|null;sense?:{readonly current:Partial<LayerInput>};act?:{readonly current:string};bend?:()=>number;position?:Position;animated?:boolean;sprint?:boolean;worldAction?:PilotClip;controlledInput?:boolean;onRenderedPosition?:(p:Position)=>void;motion?:BodyMotion;kit?:KitDrive;
}){
 const {model,previewAction,stockPreset}=useHumanAvatar(),canvas=useThree(s=>s.gl.domElement);
 const made=useMemo<Made|null>(()=>{
  if(!model)return null;
  const object=clone(model.gltf.scene),box=posedBox(object),scale=1.8/box.getSize(new Vector3()).y,center=box.getCenter(new Vector3());
  object.scale.multiplyScalar(scale);object.position.sub(new Vector3(center.x,box.min.y,center.z).multiplyScalar(scale));
  const frame=new Group(),size=new Group();size.add(object);frame.add(size);const person=personOf(model.stockId),bones:Bone[]=[],rest:Made['rest']=[],morphs:Made['morphs']=[];
  object.traverse(o=>{if(o instanceof Bone){bones.push(o);rest.push([o,o.position.clone(),o.quaternion.clone(),o.scale.clone()])}
   if(o instanceof SkinnedMesh)o.frustumCulled=false;
   if(o instanceof Mesh&&o.morphTargetDictionary&&o.morphTargetInfluences)for(const name of['mouthSmileLeft','mouthSmileRight','browInnerUp']){const index=o.morphTargetDictionary[name];if(index!==undefined)morphs.push({mesh:o,index,name,first:o.morphTargetInfluences[index]??0})}});
  return{frame,size,object,rest,bones,morphs,person,sex:kitSexOf(model),dress:person?dressPerson(object):(rimAll(object),null),layer:new BodyLayer(frame),saddle:motion?saddle(frame):null,kit:null,performer:null};
 },[model,!motion]);// eslint-disable-line react-hooks/exhaustive-deps
 // Height, build and colours follow the wardrobe at once; another height is another body for the feet and hands, so the kit measures it again.
 useEffect(()=>{
  if(!made||!model)return;
  const fit=(x:number,y:number)=>{const{frame,size,rest}=made,at=frame.position.clone(),turn=frame.rotation.clone(),up=frame.parent;up?.remove(frame);
   for(const[o,p,q,s]of rest){o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s)}size.scale.set(x,y,x);frame.position.set(0,0,0);frame.rotation.set(0,0,0);frame.updateMatrixWorld(true);
   const was=made.kit?.body.report.move;made.kit=createPerson(frame,{sex:made.sex});
   // A greeting that came with this very body is kept and plays like any other move.
   const own=model.gltf.animations.find(c=>/^heartgreeting$/i.test(c.name));if(made.kit&&own){const mixer=new AnimationMixer(made.object),a=mixer.clipAction(own);a.setLoop(LoopOnce,1).clampWhenFinished=true;a.play();ownMove(made.kit,'HeartGreeting',{seconds:own.duration,pose:t=>{mixer.setTime(t);frame.updateMatrixWorld(true)}});mixer.stopAllAction();mixer.uncacheRoot(made.object);for(const[o,p,q,s]of rest){o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s)}}
   frame.position.copy(at);frame.rotation.copy(turn);up?.add(frame);if(was&&was!=='idle')made.kit?.moves.get(was);if(made.kit)void wearWay(made.kit,readWay());const tall=model.stockId&&made.person?()=>lookFor(made.person!.id).height:()=>1.8;made.performer?.dispose();made.performer=made.kit?new Performer(made.kit,made.layer,frame,made.dress,tall,()=>showing.current):null};
  if(stockPreset&&model.stockId===stockPreset.stockId){fit(stockPreset.width,stockPreset.height/1.8);return}
  if(!made.person||!made.dress){fit(1,1);return}
  let high=0;const wear=()=>{const l=lookFor(made.person!.id);made.dress!.apply(l);if(l.height!==high){high=l.height;fit(high/1.8,high/1.8)}made.object.traverse(o=>{if(o instanceof Mesh&&o.morphTargetDictionary&&'build'in o.morphTargetDictionary&&o.morphTargetInfluences)o.morphTargetInfluences[o.morphTargetDictionary.build]=l.build})};
  wear();return watchPersonLook(wear);
 },[made,model,stockPreset]);

 // The way of moving goes with the player, whoever they wear.
 useEffect(()=>watchWay(()=>{if(made?.kit)void wearWay(made.kit,readWay())}),[made]);

 const showing=useRef(preview);showing.current=preview;const mine=useRef<Mover|null>(null),said=useRef(''),seen=useRef(kit?.current.actId??0),blink=useRef(0),seen2=useRef({clip:'',pose:'',changed:false,walk:0});
 useEffect(()=>{said.current='';seen2.current={clip:'',pose:'',changed:false,walk:0};return()=>{
  for(const key of['renderedAvatar','renderedClip','renderedClipTime','renderedPoseChanged','renderedWalkFrames','renderedX','renderedZ','renderedAt','renderedMove'])delete canvas.dataset[key];
  if(!made)return;made.performer?.dispose();made.dress?.materials.forEach(m=>m.dispose());const all=new Set<Skeleton>();made.object.traverse(o=>{if(o instanceof SkinnedMesh)all.add(o.skeleton)});all.forEach(s=>s.dispose())}},[made,canvas]);

 useFrame((_,delta)=>{
  const p=made?.kit;if(!made||!p||controlledInput&&isWorldInputPaused())return;const dt=bodyStep(delta),live=motion?.current,body=p.body;if(!dt)return;
  // Where it is: the world's own mover, a place that somebody else moves, or a spot to walk to (shared rooms go in whole steps).
  let m:Mover;if(live?.mover)m=live.mover;else{m=mine.current??=createMover(live?.x??position.x,live?.y??0,live?.z??position.z,live?.yaw??0);if(live)carried(m,{x:live.x,y:live.y,z:live.z,yaw:live.yaw,air:live.air,swim:live.swim,crouch:(bend?.()??0)>.5},dt);else chase(m,{x:position.x,y:0,z:position.z,speed:sprint?3.6:0},{ground:flat},dt,stepMover)}
  if(kit?.current.seat&&kit.current.seat.k>0){m.vx=m.vz=m.speed=m.want=0;m.mode='ground'}// carried by a horse: no steps
  m.scale=p.scale;
  const lean=live?.lean;if(live&&(live.mover||lean)){stand(made.frame,live.mover?m:{...m,tilt:null});if(live.mover&&(Math.abs(live.x-m.x)+Math.abs(live.z-m.z)+Math.abs(live.y-m.y)>1e-4||live.yaw!==m.yaw)){made.frame.position.set(live.x,live.y,live.z);made.frame.rotation.set(0,live.yaw,0)}if(lean){made.frame.rotation.order='YXZ';made.frame.rotation.x+=lean.x;made.frame.rotation.z+=lean.z}}else stand(made.frame,m);
  onRenderedPosition?.({x:made.frame.position.x,z:made.frame.position.z});
  // What it does while it stands. An activity chosen in the menu comes first (doing.ts); in the menu itself it is only shown.
  const drive=kit?.current,seat=drive?.seat,feel=sense?.current,mover=live?.mover,act_=!!made.performer?.step(m,!(seat&&seat.k>0)&&(!live||!!mover||!live.air&&!live.swim),!!live?.carry),ask=drive?'':animated||live?act?.current?poseOf(act.current):(live?undefined:PREVIEW[worldAction.toLowerCase()])??poseOf(worldAction):PREVIEW[previewAction.toLowerCase()]??poseOf(previewAction);
  if(act_){said.current='';if(drive){drive.act=null;seen.current=drive.actId}}
  else if(seat&&seat.k>0){if(said.current!=='mount-idle'){said.current='mount-idle';p.play('mount-idle',{hold:true,half:.2})}}
  else if(drive){if(said.current==='mount-idle'){said.current='';p.stop()}if(drive.actId!==seen.current){seen.current=drive.actId;if(drive.act&&(LIBRARY[drive.act]?.is==='good'||drive.act.startsWith('act-')))p.play(drive.act,drive.how);else p.stop()}else if(!drive.act&&body.act&&!body.act.firm&&said.current!=='')p.stop();said.current=''}
  else if(ask!==said.current&&m.speed<.4){said.current=ask;if(ask)p.play(ask==='HeartGreeting'&&!body.own.has(ask)?'bow':ask);else p.stop()}else if(m.speed>.4&&said.current){said.current='';p.stop()}
  // The shape of the smile chosen for a stock body.
  for(const q of made.morphs)q.mesh.morphTargetInfluences![q.index]=Math.max(0,Math.min(1,q.first+(stockPreset&&model?.stockId===stockPreset.stockId?expressionOffset(q.name,stockPreset):0)));
  made.layer.restore();
  const reach=feel?.reach,hand=reach?[reach.side==='Left'?{x:reach.at.x,y:reach.at.y,z:reach.at.z,w:reach.weight,rate:6}:null,reach.side==='Right'?{x:reach.at.x,y:reach.at.y,z:reach.at.z,w:reach.weight,rate:6}:null]:undefined;
  p.update(m,dt,{ground:live?.ground??(feel?.ground?(x,z)=>feel.ground!(x,z):live?null:flat),look:feel?.look,hand});
  if(live?.foot)heard(body,m,(what,f)=>{if(what==='step')live.foot!(f??0)});
  if(seat&&seat.k>0)made.saddle?.sit(seat,made.frame);
  const clip=worldAction==='Smile'||previewAction==='Smile'&&!animated?1:0;if((worldAction==='Blink'||previewAction==='Blink'&&!animated)&&(blink.current-=dt)<0){blink.current=1.1;made.layer.wink()}
  made.layer.update(dt,{planted:false,speed:m.speed,look:feel?.look,mouth:feel?.mouth,listening:feel?.listening,warmth:Math.max(clip,feel?.warmth??0),face:true});made.performer?.after(m,dt,live?.carry);
  // For the tests: what is really shown, read from the skeleton itself.
  const asked=animated||live?worldAction:previewAction,s=seen2.current,name=ask?(body.report.move===ask||ask==='HeartGreeting'&&body.report.move==='bow')?asked:clipName(body.report.move):asked==='Smile'||asked==='Blink'?m.speed>.1?clipName(body.report.move):asked:clipName(body.report.move);if(s.clip!==name){s.clip=name;s.pose='';s.changed=false}
  if(!s.changed){const pose=made.bones.map(b=>b.quaternion.x.toFixed(4)+b.quaternion.w.toFixed(4)).join();if(s.pose&&pose!==s.pose)s.changed=true;s.pose=pose}
  if((name==='Walk'||name==='Run')&&m.speed>.1)s.walk++;const d=canvas.dataset;d.renderedAvatar=model?.name??'';d.renderedClip=name;d.renderedMove=body.report.move;if(live){d.doing=doing()?.act.id??'';d.way=readWay();if(live.carry||mover||act_)probe({...live,y:made.frame.position.y},body.report.move)}d.renderedClipTime=String(body.time);d.renderedPoseChanged=String(s.changed);d.renderedWalkFrames=String(s.walk);d.renderedX=made.frame.position.x.toFixed(3);d.renderedZ=made.frame.position.z.toFixed(3);d.renderedAt=performance.now().toFixed(1);
 });
 return made?<primitive object={made.frame} dispose={null}/>:null;
}
