// Everyone else in this world, drawn where they really are. Close by they wear the full approved body, further away a
// simple figure, and beyond that nothing, so a crowd stays cheap. Used by the open land and by every house.
import {Component,Suspense,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {useFrame} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import {AnimationMixer,Box3,LoopOnce,LoopRepeat,Mesh,SkinnedMesh,Vector3,type AnimationAction,type Group} from 'three';
import {GLTFLoader,type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {ProceduralCharacter,type BodyMotion} from '../../avatar-pack/Character';
import {XRNameTag} from '../../shared/spatial/XRNameTag';
import {defaultSelf} from '../../avatar-pack/higher-self';
import {fetchLook} from '../../avatar-pack/wardrobe';
import {downloadStockAvatar} from '../../avatar-pack/stock-avatars';
import {useLiveState} from './LiveProvider';
import type {Live} from './live';import type {Act,Look,Peer} from './protocol';import {paletteOf} from './look';
export const FULL=26,SIMPLE=260,NAMES=55,FULL_MOST=4;
const bodies=new Map<Look,Promise<GLTF|null>>();
function body(look:Look){let b=bodies.get(look);if(!b){b=(look==='default'?Promise.resolve(null):(look==='feminine'||look==='masculine'?fetchLook(look):downloadStockAvatar(look)).then(async f=>new GLTFLoader().parseAsync(await f.arrayBuffer(),'')).then(g=>{g.scene.traverse(o=>{if(o instanceof Mesh){o.castShadow=true;o.frustumCulled=false}});return g})).catch(()=>{bodies.delete(look);return null});bodies.set(look,b)}return b}
const CLIP:Partial<Record<Act,string>>={sit:'Sit',wave:'Wave',heart:'HeartGreeting',dance:'Dance'};
class Safe extends Component<{children:ReactNode},{bad:boolean}>{state={bad:false};static getDerivedStateFromError(){return{bad:true}}render(){return this.state.bad?null:this.props.children}}

function LookBody({gltf,motion,act}:{gltf:GLTF;motion:BodyMotion;act:{readonly current:Act}}){
 const root=useRef<Group>(null),made=useMemo(()=>{const o=clone(gltf.scene) as Group,b=new Box3().setFromObject(o),s=1.8/b.getSize(new Vector3()).y,c=b.getCenter(new Vector3());o.scale.multiplyScalar(s);o.position.sub(new Vector3(c.x,b.min.y,c.z).multiplyScalar(s));const mixer=new AnimationMixer(o);return{o,mixer,clips:new Map(gltf.animations.map(a=>[a.name,mixer.clipAction(a)]))}},[gltf]);
 const on=useRef<AnimationAction|null>(null);
 useEffect(()=>()=>{made.mixer.stopAllAction();made.mixer.uncacheRoot(made.o);made.o.traverse(n=>{if(n instanceof SkinnedMesh)n.skeleton.dispose()});on.current=null},[made]);
 useFrame((_,dt)=>{const m=motion.current,g=root.current;if(!g)return;g.position.set(m.x,m.y,m.z);g.rotation.y=m.yaw;const name=m.speed>.15?(m.speed>3.1?'Run':'Walk'):CLIP[act.current]??'Idle',next=made.clips.get(name)??made.clips.get('Idle')??null;
  if(next!==on.current){on.current?.fadeOut(.2);if(next){const loop=/Idle|Walk|Run|Dance/.test(name);next.reset().setLoop(loop?LoopRepeat:LoopOnce,loop?Infinity:1).fadeIn(.2).play();next.clampWhenFinished=!loop}on.current=next}
  next?.setEffectiveTimeScale(name==='Walk'?Math.max(.5,m.speed/1.5):name==='Run'?Math.max(.6,m.speed/4.4):1);made.mixer.update(Math.min(dt,.25))});
 return<group ref={root}><primitive object={made.o} dispose={null}/></group>;
}

function Remote({peer,live,rich,rank,ground,hide}:{peer:Peer;live:Live;rich:boolean;rank:number;ground?:(x:number,z:number)=>number;hide?:(y:number)=>boolean}){
 const motion=useRef<BodyMotion['current']>({x:peer.x,y:peer.y,z:peer.z,yaw:peer.yaw,speed:0}),act=useRef<Act>(peer.act);act.current=peer.act;
 const all=useRef<Group>(null),tag=useRef<Group>(null),[lod,setLod]=useState<'full'|'simple'|'none'>('none'),[named,setNamed]=useState(false),[gltf,setGltf]=useState<GLTF|null>(null),now=useRef({lod,named});now.current={lod,named};
 useFrame(({camera})=>{
  const t=live.client.tracks.get(peer.id)?.at(Date.now()),m=motion.current;if(t){m.x=t.x;m.z=t.z;m.y=ground?Math.max(ground(t.x,t.z),t.y):t.y;m.yaw=t.yaw;m.speed=t.speed}
  const d=Math.hypot(camera.position.x-m.x,camera.position.y-m.y,camera.position.z-m.z),was=now.current,edge=was.lod==='full'?FULL+4:FULL,next=d>SIMPLE?'none':rich&&rank<FULL_MOST&&peer.look!=='default'&&d<edge?'full':'simple',n=d<(was.named?NAMES+5:NAMES);
  if(next!==was.lod)setLod(next);if(n!==was.named)setNamed(n);
  if(all.current)all.current.visible=!hide?.(m.y);if(tag.current)tag.current.position.set(m.x,m.y+(act.current==='sit'?1.75:2.15),m.z);
 });
 useEffect(()=>{if(lod!=='full')return;let on=true;void body(peer.look).then(g=>{if(on)setGltf(g)});return()=>{on=false}},[lod,peer.look]);
 const look=useMemo(()=>({...defaultSelf,name:peer.name,...paletteOf(peer.look,peer.id)}),[peer.name,peer.look,peer.id]);
 const speaking=live.voice.speaking.has(peer.id),last=live.snap.chat.filter(c=>c.from===peer.id&&c.scope!=='direct').at(-1),bubble=last&&Date.now()-last.at<8000?last.text:null;
 return<group ref={all}>{lod==='full'&&gltf?<Safe><LookBody gltf={gltf} motion={motion} act={act}/></Safe>:lod!=='none'&&<ProceduralCharacter appearance={look} motion={motion} act={act}/>}
  <group ref={tag}>{named&&live.choices.names&&!hide?.(peer.y)&&<XRNameTag name={peer.name}/>}{named&&live.choices.names&&!hide?.(peer.y)&&<Html center zIndexRange={[4,0]}><div className="live-tag" data-speaking={speaking||undefined} data-state={peer.state} data-testid="live-tag">{bubble&&<q>{bubble}</q>}<b>{speaking&&<i aria-label="speaking"/>}{peer.name}</b>{peer.state!=='online'&&<small>{peer.state==='away'?'Away':'Reconnecting…'}</small>}</div></Html>}</group></group>;
}
declare global{interface Window{__livePeers?:()=>{id:string;name:string;x:number;z:number;place:string;act:string;state:string}[]}}
/** `place` is the world being drawn; only travellers in that same place appear. */
export function RemotePlayers({live,place,rich=true,ground,hide}:{live:Live;place:string;rich?:boolean;ground?:(x:number,z:number)=>number;hide?:(y:number)=>boolean}){
 useLiveState(live);const me=live.me(),here=live.snap.peers.filter(p=>p.place===place).sort((a,b)=>Math.hypot(a.x-me.x,a.z-me.z)-Math.hypot(b.x-me.x,b.z-me.z));
 useEffect(()=>{window.__livePeers=()=>live.snap.peers.map(p=>{const t=live.client.tracks.get(p.id)?.at(Date.now());return{id:p.id,name:p.name,x:t?.x??p.x,z:t?.z??p.z,place:p.place,act:p.act,state:p.state}});return()=>{delete window.__livePeers}},[live]);
 return<Suspense fallback={null}>{here.map((p,i)=><Remote key={p.id} peer={p} live={live} rich={rich} rank={i} ground={ground} hide={hide}/>)}</Suspense>;
}
