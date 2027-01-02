// Everyone else in this world, drawn where they really are. Close by they wear the full approved body, further away a
// simple figure, and beyond that nothing, so a crowd stays cheap. Used by the open land and by every house.
import {inEye} from './in-eye';
import {Component,Suspense,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {useFrame} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import {AnimationMixer,Group,LoopOnce,LoopRepeat,Mesh,SkinnedMesh,Vector3,type AnimationAction} from 'three';
import {GLTFLoader,type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {ProceduralCharacter,type BodyMotion} from '../../avatar-pack/Character';
import {XRNameTag} from '../../shared/spatial/XRNameTag';
import {defaultSelf} from '../../avatar-pack/higher-self';
import {fetchLook} from '../../avatar-pack/wardrobe';
import {downloadStockAvatar} from '../../avatar-pack/stock-avatars';
import {standIn} from './people-link';import {PersonBody,detailAt,type Detail} from '../../avatar-pack/person-body';import type {PersonLook} from '../../avatar-pack/people';import type {KitMove} from '../../avatar-pack/motion-kit';import {mouthFromVoice} from '../../avatar-pack/lip-sync';
import {carried,createMover,createPerson,type Mover} from '../../movement/index.mjs';
import {isPerson} from '../../avatar-pack/KitHuman';
import {oldWalker} from '../../avatar-pack/old-walker';
import {posedBox} from '../../avatar-pack/posed-box';
import {useLiveState} from './LiveProvider';
import type {Live} from './live';import type {Act,Look,Peer} from './protocol';import {paletteOf} from './look';
/** Where the eye is in the world. In the walk-in places and in a headset the camera rides in a rig, so its own position is only the height of the eyes. */
const eyeAt=new Vector3(),eyeOf=(camera:{getWorldPosition:(v:Vector3)=>Vector3})=>camera.getWorldPosition(eyeAt);
export const FULL=26,SIMPLE=260,NAMES=55,FULL_MOST=4;
const bodies=new Map<Look,Promise<GLTF|null>>();
function body(look:Look){let b=bodies.get(look);if(!b){b=(look==='default'?Promise.resolve(null):(look==='feminine'||look==='masculine'?fetchLook(look):downloadStockAvatar(look)).then(async f=>new GLTFLoader().parseAsync(await f.arrayBuffer(),'')).then(g=>{g.scene.traverse(o=>{if(o instanceof Mesh){o.castShadow=true;o.frustumCulled=false}});return g})).catch(()=>{bodies.delete(look);return null});bodies.set(look,b)}return b}
const POSES:Partial<Record<Act,string>>={sit:'sit-ground-idle',wave:'wave',heart:'bow',dance:'dance1'};
const CLIP:Partial<Record<Act,string>>={sit:'Sit',wave:'Wave',heart:'HeartGreeting',dance:'Dance'};
class Safe extends Component<{children:ReactNode},{bad:boolean}>{state={bad:false};static getDerivedStateFromError(){return{bad:true}}render(){return this.state.bad?null:this.props.children}}

function LookBody({gltf,sex,ground,motion,act}:{gltf:GLTF;sex:'masculine'|'feminine';ground?:(x:number,z:number)=>number;motion:BodyMotion;act:{readonly current:Act}}){
 const root=useRef<Group>(null),made=useMemo(()=>{const o=clone(gltf.scene) as Group,b=posedBox(o),s=1.8/b.getSize(new Vector3()).y,c=b.getCenter(new Vector3());o.scale.multiplyScalar(s);o.position.sub(new Vector3(c.x,b.min.y,c.z).multiplyScalar(s));const mixer=new AnimationMixer(o),frame=new Group();frame.add(o);frame.updateMatrixWorld(true);return{o,frame,kit:oldWalker()||!isPerson(o)?null:createPerson(frame,{sex}),mixer,clips:new Map(gltf.animations.map(a=>[a.name,mixer.clipAction(a)]))}},[gltf,sex]),mover=useRef<Mover|null>(null),doing=useRef('');
 const on=useRef<AnimationAction|null>(null);
 useEffect(()=>()=>{made.mixer.stopAllAction();made.mixer.uncacheRoot(made.o);made.o.traverse(n=>{if(n instanceof SkinnedMesh)n.skeleton.dispose()});on.current=null},[made]);
 useFrame((_,dt)=>{const m=motion.current,g=root.current;if(!g)return;g.position.set(m.x,m.y,m.z);g.rotation.y=m.yaw;
  if(made.kit){const w=mover.current??=createMover(m.x,m.y,m.z,m.yaw),say=m.speed>.15?'':POSES[act.current]??'';carried(w,{x:m.x,y:m.y,z:m.z,yaw:m.yaw,air:act.current==='air',crouch:act.current==='crouch'},Math.min(dt,.25));if(say!==doing.current){doing.current=say;if(say)made.kit.play(say);else made.kit.stop()}made.kit.update(w,Math.min(dt,.25),{ground:ground??null},1);return}
  const name=m.speed>.15?(m.speed>3.1?'Run':'Walk'):CLIP[act.current]??'Idle',next=made.clips.get(name)??made.clips.get('Idle')??null;
  if(next!==on.current){on.current?.fadeOut(.2);if(next){const loop=/Idle|Walk|Run|Dance/.test(name);next.reset().setLoop(loop?LoopRepeat:LoopOnce,loop?Infinity:1).fadeIn(.2).play();next.clampWhenFinished=!loop}on.current=next}
  next?.setEffectiveTimeScale(name==='Walk'?Math.max(.5,m.speed/1.5):name==='Run'?Math.max(.6,m.speed/4.4):1);made.mixer.update(Math.min(dt,.25))});
 return<group ref={root}><primitive object={made.kit?made.frame:made.o} dispose={null}/></group>;
}

/** One of Lemuria's people, worn by another traveller: their own look, walk, gestures and, while they speak, lips. */
function PersonRemote({who,peer,live,motion,act,ground,detail,ready}:{who:PersonLook;peer:Peer;live:Live;motion:BodyMotion;act:{readonly current:Act};ground?:(x:number,z:number)=>number;detail:Detail;ready:(on:boolean)=>void}){
 const holder=useRef<Group>(null),body=useRef<PersonBody|null>(null),seen=useRef(-1),last=useRef<Act|null>(null),look=useRef(new Vector3());const ok=useRef(ready);ok.current=ready;
 useEffect(()=>{let on=true;void PersonBody.make(who,true,['idle','walk','jog','run']).then(b=>{if(!on){b.dispose();return}body.current=b;holder.current?.add(b.group);ok.current(true)},()=>{});return()=>{on=false;ok.current(false);body.current?.dispose();body.current=null}},[who.id]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{body.current?.wear(who)},[who]);
 useFrame(({camera},dt)=>{const b=body.current,m=motion.current;if(!b)return;b.setDetail(detail);b.group.position.set(m.x,m.y,m.z);b.group.rotation.y=m.yaw;
  const said=live.looks.get(peer.id),moving=m.speed>.15;if(seen.current<0)seen.current=said?.n??0;
  if(said&&said.n!==seen.current){seen.current=said.n;if(!moving)b.play(said.move);last.current=act.current}
  else if(act.current!==last.current){last.current=act.current;const k=({sit:'sit',wave:'wave',heart:'nod',dance:'dance1'} as Partial<Record<Act,KitMove>>)[act.current];if(k)b.play(k);else if(!said?.move||moving)b.play(null)}
  if(moving&&b.acting)b.play(null);const near=eyeOf(camera).distanceTo(b.group.position)<9,voice=live.voice.meterOf(peer.id);
  b.update(Math.min(dt,.25),{speed:m.speed,planted:act.current!=='air',state:act.current==='crouch'?'crouch':act.current==='air'?'jumpAir':'ground',ground:detail==='near'?ground:undefined,look:near?look.current.copy(eyeOf(camera)):null,mouth:voice?mouthFromVoice(voice):null})});
 return<group ref={holder}/>;
}

function Remote({peer,live,rich,rank,ground,hide}:{peer:Peer;live:Live;rich:boolean;rank:number;ground?:(x:number,z:number)=>number;hide?:(y:number)=>boolean}){
 const motion=useRef<BodyMotion['current']>({x:peer.x,y:peer.y,z:peer.z,yaw:peer.yaw,speed:0}),act=useRef<Act>(peer.act);act.current=peer.act;
 const all=useRef<Group>(null),shape=useRef<Group>(null),tag=useRef<Group>(null),[lod,setLod]=useState<'full'|'simple'|'none'>('none'),[named,setNamed]=useState(false),[gltf,setGltf]=useState<GLTF|null>(null),now=useRef({lod,named});now.current={lod,named};
 useFrame(({camera})=>{
  const t=live.client.tracks.get(peer.id)?.at(Date.now()),m=motion.current;if(t){m.x=t.x;m.z=t.z;m.y=ground?Math.max(ground(t.x,t.z),t.y):t.y;m.yaw=t.yaw;m.speed=t.speed}
  const eye=eyeOf(camera),d=Math.hypot(eye.x-m.x,eye.y-m.y,eye.z-m.z),was=now.current,edge=was.lod==='full'?FULL+4:FULL,next=d>SIMPLE?'none':rich&&rank<FULL_MOST&&peer.look!=='default'&&d<edge?'full':'simple',n=d<(was.named?NAMES+5:NAMES);
  if(next!==was.lod)setLod(next);if(n!==was.named)setNamed(n);
  if(all.current)all.current.visible=!hide?.(m.y);
  // Somebody on the very spot the eye is at would fill the picture with the inside of a face; the name stays.
  if(shape.current)shape.current.visible=!inEye(eye,m,!shape.current.visible);if(tag.current)tag.current.position.set(m.x,m.y+(act.current==='sit'?1.75:2.15),m.z);
 });
 useEffect(()=>{if(lod!=='full')return;let on=true;void body(peer.look).then(g=>{if(on)setGltf(g)});return()=>{on=false}},[lod,peer.look]);
 const look=useMemo(()=>({...defaultSelf,name:peer.name,...paletteOf(peer.look,peer.id)}),[peer.name,peer.look,peer.id]);
 const speaking=live.voice.speaking.has(peer.id),last=live.snap.chat.filter(c=>c.from===peer.id&&c.scope!=='direct').at(-1),bubble=last&&Date.now()-last.at<8000?last.text:null;
 const told=live.looks.get(peer.id)?.person,who=told&&standIn(told.id)===peer.look?told:null,[worn,setWorn]=useState(false),[detail,setDetail]=useState<Detail>('mid');
 useFrame(({camera})=>{if(!who)return;const m=motion.current,eye=eyeOf(camera),d=detailAt(Math.hypot(eye.x-m.x,eye.y-m.y,eye.z-m.z),detail);if(d!==detail)setDetail(d)});
 return<group ref={all}><group ref={shape}>{who&&rich&&<Safe><PersonRemote who={who} peer={peer} live={live} motion={motion} act={act} ground={ground} detail={detail} ready={setWorn}/></Safe>}{who&&rich&&worn?null:lod==='full'&&gltf?<Safe><LookBody gltf={gltf} sex={/^(feminine|ananya)/.test(peer.look)?'feminine':'masculine'} ground={ground} motion={motion} act={act}/></Safe>:lod!=='none'&&<ProceduralCharacter appearance={look} motion={motion} act={act}/>}</group>
  <group ref={tag}>{named&&live.choices.names&&!hide?.(peer.y)&&<XRNameTag name={peer.name}/>}{named&&live.choices.names&&!hide?.(peer.y)&&<Html center zIndexRange={[4,0]}><div className="live-tag" data-speaking={speaking||undefined} data-state={peer.state} data-testid="live-tag">{bubble&&<q>{bubble}</q>}<b>{speaking&&<i aria-label="speaking"/>}{peer.name}</b>{peer.state!=='online'&&<small>{peer.state==='away'?'Away':'Reconnecting…'}</small>}</div></Html>}</group></group>;
}
/** `place` is the world being drawn; only travellers in that same place appear. */
export function RemotePlayers({live,place,rich=true,ground,hide}:{live:Live;place:string;rich?:boolean;ground?:(x:number,z:number)=>number;hide?:(y:number)=>boolean}){
 useLiveState(live);const me=live.me(),here=live.snap.peers.filter(p=>p.place===place).sort((a,b)=>Math.hypot(a.x-me.x,a.z-me.z)-Math.hypot(b.x-me.x,b.z-me.z));
 return<Suspense fallback={null}>{here.map((p,i)=><Remote key={p.id} peer={p} live={live} rich={rich} rank={i} ground={ground} hide={hide}/>)}</Suspense>;
}
