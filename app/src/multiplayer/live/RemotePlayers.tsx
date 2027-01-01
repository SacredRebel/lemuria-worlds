// Everyone else in this world, drawn where they really are. Close by they wear the full approved body, further away a
// simple figure, and beyond that nothing, so a crowd stays cheap. Used by the open land and by every house.
import {inEye} from './in-eye';import {tidyNames} from './apart';import {LightFigure,LIGHT_MS} from './LightFigure';
import {Component,lazy,Suspense,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {useFrame} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import {AnimationMixer,Group,LoopOnce,LoopRepeat,Mesh,SkinnedMesh,Vector3,type AnimationAction,type Camera} from 'three';
import {GLTFLoader,type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {ProceduralCharacter,type BodyMotion} from '../../avatar-pack/Character';
import {XRNameTag} from '../../shared/spatial/XRNameTag';
import {defaultSelf} from '../../avatar-pack/higher-self';
import {fetchLook} from '../../avatar-pack/wardrobe';
import {downloadStockAvatar} from '../../avatar-pack/stock-avatars';
import {standIn} from './people-link';import {PersonBody} from '../../avatar-pack/person-body';import {parseLook,type PersonLook} from '../../avatar-pack/people';import {saddle,type Seat} from '../../avatar-pack/saddle';import type {KitMove} from '../../avatar-pack/motion-kit';import {mouthFromVoice} from '../../avatar-pack/lip-sync';
import {createPerson} from '../../movement/index.mjs';import {Actor,beside,Pacer,share,type Level} from './actor';import {Beast} from './beasts';import type {Moved} from '../shared/wire';
import {isPerson} from '../../avatar-pack/KitHuman';
import {oldWalker} from '../../avatar-pack/old-walker';
import {posedBox} from '../../avatar-pack/posed-box';
import {useLiveState} from './LiveProvider';
import type {Live} from './live';import type {Act,Look,Peer} from './protocol';import {paletteOf} from './look';
const SharedThings=lazy(()=>import('../shared/SharedThings'));
/** Where the eye is in the world. In the walk-in places and in a headset the camera rides in a rig, so its own position is only the height of the eyes. */
const eyeAt=new Vector3(),eyeOf=(camera:{getWorldPosition:(v:Vector3)=>Vector3})=>camera.getWorldPosition(eyeAt);
export const SIMPLE=260,NAMES=55,NAMED_MOST=8;
const bodies=new Map<Look,Promise<GLTF|null>>();
function body(look:Look){let b=bodies.get(look);if(!b){b=(look==='default'?Promise.resolve(null):(look==='feminine'||look==='masculine'?fetchLook(look):downloadStockAvatar(look)).then(async f=>new GLTFLoader().parseAsync(await f.arrayBuffer(),'')).then(g=>{g.scene.traverse(o=>{if(o instanceof Mesh){o.castShadow=true;o.frustumCulled=false}});return g})).catch(()=>{bodies.delete(look);return null});bodies.set(look,b)}return b}
const CLIP:Partial<Record<Act,string>>={sit:'Sit',wave:'Wave',heart:'HeartGreeting',dance:'Dance'};
class Safe extends Component<{children:ReactNode},{bad:boolean}>{state={bad:false};static getDerivedStateFromError(){return{bad:true}}render(){return this.state.bad?null:this.props.children}}

function LookBody({gltf,sex,ground,motion,act,news}:{gltf:GLTF;sex:'masculine'|'feminine';ground?:Ground;motion:BodyMotion;act:{readonly current:Act};news:()=>News}){
 const root=useRef<Group>(null),made=useMemo(()=>{const o=clone(gltf.scene) as Group,b=posedBox(o),s=1.8/b.getSize(new Vector3()).y,c=b.getCenter(new Vector3());o.scale.multiplyScalar(s);o.position.sub(new Vector3(c.x,b.min.y,c.z).multiplyScalar(s));const mixer=new AnimationMixer(o),frame=new Group();frame.add(o);frame.updateMatrixWorld(true);return{o,frame,kit:oldWalker()||!isPerson(o)?null:createPerson(frame,{sex}),mixer,clips:new Map(gltf.animations.map(a=>[a.name,mixer.clipAction(a)]))}},[gltf,sex]),actor=useRef<Actor|null>(null);
 const on=useRef<AnimationAction|null>(null);
 useEffect(()=>()=>{made.mixer.stopAllAction();made.mixer.uncacheRoot(made.o);made.o.traverse(n=>{if(n instanceof SkinnedMesh)n.skeleton.dispose()});on.current=null},[made]);
 useFrame((_,dt)=>{const m=motion.current,g=root.current;if(!g)return;g.position.set(m.x,m.y,m.z);g.rotation.y=m.yaw;
  if(made.kit){const n=news(),w=(actor.current??=new Actor(m)).step(made.kit,m,act.current,n.moved,n.t,Math.min(dt,.25));made.kit.update(w,Math.min(dt,.25),{ground:ground??null},1);return}
  const name=m.speed>.15?(m.speed>3.1?'Run':'Walk'):CLIP[act.current]??'Idle',next=made.clips.get(name)??made.clips.get('Idle')??null;
  if(next!==on.current){on.current?.fadeOut(.2);if(next){const loop=/Idle|Walk|Run|Dance/.test(name);next.reset().setLoop(loop?LoopRepeat:LoopOnce,loop?Infinity:1).fadeIn(.2).play();next.clampWhenFinished=!loop}on.current=next}
  next?.setEffectiveTimeScale(name==='Walk'?Math.max(.5,m.speed/1.5):name==='Run'?Math.max(.6,m.speed/4.4):1);made.mixer.update(Math.min(dt,.25))});
 return<group ref={root}><primitive object={made.kit?made.frame:made.o} dispose={null}/></group>;
}

/** One of Lemuria's people, worn by another traveller: their own look, walk, moves and mount and, while they speak, lips. */
function PersonRemote({who,peer,live,motion,act,ground,crowd,news,ready}:{who:PersonLook;peer:Peer;live:Live;motion:BodyMotion;act:{readonly current:Act};ground?:Ground;crowd:Crowd;news:()=>News;ready:(on:boolean)=>void}){
 const holder=useRef<Group>(null),body=useRef<PersonBody|null>(null),actor=useRef<Actor|null>(null),beast=useRef<Beast|null>(null),sits=useRef<ReturnType<typeof saddle>>(null),seat=useMemo<Seat>(()=>({k:0,hands:{left:new Vector3(),right:new Vector3()}}),[]),look=useRef(new Vector3()),seen=useRef(-1),last=useRef<Act|null>(null);const ok=useRef(ready);ok.current=ready;
 useEffect(()=>{let on=true;void PersonBody.make(who,true,['idle','walk','jog','run']).then(b=>{if(!on){b.dispose();return}b.group.rotation.order='YXZ';sits.current=saddle(b.group);body.current=b;holder.current?.add(b.group);ok.current(true)},()=>{/* the simple figure stays */});return()=>{on=false;ok.current(false);body.current?.dispose();body.current=null;beast.current?.dispose();beast.current=null;actor.current=null}},[who.id]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{body.current?.wear(who)},[who]);
 useFrame(({camera},raw)=>{
  const b=body.current,m=motion.current;if(!b)return;const dt=Math.min(raw,.25),level=crowd.levels.get(peer.id)??'none',n=news(),ride=n.moved?.ride,g=b.group;b.setDetail(level);
  const rides=level!=='none'&&(ride==='horse'||ride==='wings'),kind=ride==='wings'?'wings':'horse';
  if(beast.current&&(!rides||beast.current.kind!==kind)){beast.current.dispose();beast.current=null}if(rides&&!beast.current){beast.current=new Beast(kind,n.moved?.move??0,crowd.pacer.step<2);holder.current?.add(beast.current.root)}
  if(level==='none')return;
  const on=beast.current?.step(m,dt);if(on)g.position.set(on.x,on.y,on.z);else g.position.set(m.x,m.y,m.z);g.rotation.set(on?.pitch??0,m.yaw,on?.roll??0);seat.k+=((on?1:0)-seat.k)*(1-Math.exp(-9*dt));
  const eye=eyeOf(camera),near=eye.distanceTo(g.position)<9,voice=live.voice.meterOf(peer.id),sense={speed:m.speed,planted:act.current!=='air'&&!on,ground:level==='near'&&!on?ground:undefined,look:near?look.current.copy(eye):null,mouth:voice?mouthFromVoice(voice):null};
  const kit=b.kit;if(kit){const a=actor.current??=new Actor(m);
   // Playground's own way carries no recorded moves: what a voice line brought is shown instead.
   if(!n.moved){const said=live.looks.get(peer.id);if(seen.current<0)seen.current=said?.n??0;if(said&&said.n!==seen.current){seen.current=said.n;if(m.speed<=.15)b.play(said.move)}}
   sits.current?.undo();b.update(dt,{...sense,mover:a.step(kit,on?{...m,x:on.x,y:on.y,z:on.z}:m,act.current,n.moved,n.t,dt)});
   if(on){if(seat.k>.02)sits.current?.sit(seat,g);beast.current!.reins(b)}return}
  if(act.current!==last.current){last.current=act.current;b.play(({sit:'sit',wave:'wave',heart:'nod',dance:'dance1'} as Partial<Record<Act,KitMove>>)[act.current]??null)}if(m.speed>.15&&b.acting)b.play(null);
  b.update(dt,{...sense,state:act.current==='crouch'?'crouch':act.current==='air'?'jumpAir':'ground'})});
 return<group ref={holder}/>;
}

/** `from`: only what lies under this height, where a place has floors above each other. */type Ground=(x:number,z:number,from?:number)=>number;type News={moved:Moved|undefined;/** The moment that is drawn, by the room's clock. */t:number};
/** Everybody in this place together: who is near, how much of each is drawn, and whose name shows. One look a picture for all. */
class Crowd{
 levels=new Map<string,Level>();named=new Set<string>();looked=new Set<string>();readonly pacer:Pacer;private to=new Vector3();private at=new Vector3();private every=0;
 constructor(rich:boolean){this.pacer=new Pacer(rich?0:1)}
 tick(camera:Camera,dt:number,list:readonly {id:string;at:{x:number;y:number;z:number}}[]){
  this.pacer.tick(dt,list.length);if((this.every-=dt)>0&&this.levels.size===list.length)return;this.every=.12;const eye=eyeOf(camera);camera.getWorldDirection(this.to);
  const near=list.map(p=>({id:p.id,d:Math.hypot(eye.x-p.at.x,eye.y-p.at.y,eye.z-p.at.z)}));this.levels=share(near,this.pacer.step,this.levels);
  const looked=new Set<string>();for(const p of list){this.at.set(p.at.x-eye.x,p.at.y+1.2-eye.y,p.at.z-eye.z);const d=this.at.length();if(d<4||this.at.dot(this.to)/d>(d<14?.94:.985))looked.add(p.id)}this.looked=looked;
  this.named=new Set(near.filter(p=>p.d<(this.named.has(p.id)?NAMES+5:NAMES)).sort((a,b)=>(looked.has(a.id)?a.d-1000:a.d)-(looked.has(b.id)?b.d-1000:b.d)).slice(0,NAMED_MOST).map(p=>p.id));
 }
}
function Remote({peer,live,crowd,ground,hide,places}:{peer:Peer;live:Live;crowd:Crowd;ground?:Ground;hide?:(y:number)=>boolean;places:Map<string,BodyMotion['current']>}){
 const motion=useRef<BodyMotion['current']>({x:peer.x,y:peer.y,z:peer.z,yaw:peer.yaw,speed:0}),act=useRef<Act>(peer.act),duo=useRef(0),stage=useRef<{x:number;z:number;yaw:number}|null>(null);
 const all=useRef<Group>(null),shape=useRef<Group>(null),tag=useRef<Group>(null),label=useRef<HTMLDivElement>(null),[lod,setLod]=useState<Level>('none'),[named,setNamed]=useState(false),[gltf,setGltf]=useState<GLTF|null>(null),now=useRef({lod,named});now.current={lod,named};
 const news=useMemo(()=>()=>{const c=live.client;return{moved:c.moving.get(peer.id),t:Date.now()+(c.line?.ahead??0)-(c.tracks.get(peer.id)?.delay??0)}},[live,peer.id]);
 useEffect(()=>{places.set(peer.id,motion.current);return()=>{places.delete(peer.id)}},[places,peer.id]);
 useFrame(({camera})=>{
  const c=live.client,moved=c.moving.get(peer.id),t=c.tracks.get(peer.id)?.at(Date.now()),m=motion.current;act.current=moved?.act??peer.act;
  if(t){const air=moved?.ride==='wings'||moved?.ride==='climb'||moved?.ride==='swim',own=live.me(),q=own.place===peer.place&&Math.abs(own.y-t.y)<1.5&&!live.holds(peer.id)?beside(own,t,peer.id):t;const two=live.together?.stand(peer.id,t)??null;duo.current=Math.max(0,Math.min(1,duo.current+(two?1:-1)*.06));if(two)stage.current=two;const e=duo.current*duo.current*(3-2*duo.current),w=stage.current;m.x=w?q.x+(w.x-q.x)*e:q.x;m.z=w?q.z+(w.z-q.z)*e:q.z;m.y=ground&&!air?Math.max(ground(q.x,q.z,t.y+.7),t.y):t.y;m.yaw=two?two.yaw:t.yaw;m.speed=t.speed}
  const eye=eyeOf(camera),was=now.current,next=crowd.levels.get(peer.id)??'none',n=crowd.named.has(peer.id);if(next!==was.lod)setLod(next);if(n!==was.named)setNamed(n);
  if(all.current)all.current.visible=!hide?.(m.y);
  // Somebody on the very spot the eye is at would fill the picture with the inside of a face; the name stays.
  if(shape.current)shape.current.visible=!inEye(eye,m,!shape.current.visible);if(tag.current)tag.current.position.set(m.x,m.y+(moved?.ride==='horse'?2.95:act.current==='sit'?1.55:2.15),m.z);
  if(label.current)label.current.toggleAttribute('data-seen',crowd.looked.has(peer.id));
 });
 const whole=lod==='near'||lod==='mid',own=peer.look!=='default';
 useEffect(()=>{if(!whole||!own)return;let on=true;void body(peer.look).then(g=>{if(on)setGltf(g)});return()=>{on=false}},[whole,own,peer.look]);
 const look=useMemo(()=>({...defaultSelf,name:peer.name,...paletteOf(peer.look,peer.id)}),[peer.name,peer.look,peer.id]);
 const speaking=live.voice.speaking.has(peer.id),last=live.snap.chat.filter(c=>c.from===peer.id&&c.scope!=='direct').at(-1),bubble=last&&Date.now()-last.at<8000?live.read_(last):null;
 const dress=live.client.dresses.get(peer.id),worn=useMemo(()=>dress?parseLook(dress):null,[dress]),told=worn??live.looks.get(peer.id)?.person,who=told&&standIn(told.id)===peer.look?told:null,[there,setThere]=useState(false),[late,setLate]=useState(false),shown=named&&live.choices.names&&!hide?.(peer.y);
 // Until somebody's own figure is there they are a soft shape of light. Only one that never comes is replaced by the drawn figure.
 const come=who?there:own&&Boolean(gltf);useEffect(()=>{if(come){setLate(false);return}const t=window.setTimeout(()=>setLate(true),LIGHT_MS);return()=>window.clearTimeout(t)},[come]);
 return<group ref={all}><group ref={shape}>{who&&<Safe><PersonRemote who={who} peer={peer} live={live} motion={motion} act={act} ground={ground} crowd={crowd} news={news} ready={setThere}/></Safe>}{who&&there?null:whole&&own&&gltf?<Safe><LookBody gltf={gltf} sex={/^(feminine|ananya)/.test(peer.look)?'feminine':'masculine'} ground={ground} motion={motion} act={act} news={news}/></Safe>:lod!=='none'&&(late?<ProceduralCharacter appearance={look} motion={motion} act={act}/>:<LightFigure motion={motion}/>)}</group>
  <group ref={tag}>{shown&&<XRNameTag name={peer.name}/>}{shown&&<Html center zIndexRange={[5,5]}><div ref={label} className="live-tag" data-who={peer.id} data-speaking={speaking||undefined} data-says={bubble?true:undefined} data-state={peer.state} data-testid="live-tag">{bubble&&<q>{bubble}</q>}<b>{speaking&&<i aria-label="speaking"/>}{peer.name}</b>{peer.state!=='online'&&<small>{peer.state==='away'?'Away':'Reconnecting…'}</small>}</div></Html>}</group></group>;
}
/** `place` is the world being drawn; only travellers in that same place appear. */
export function RemotePlayers({live,place,rich=true,ground,hide}:{live:Live;place:string;rich?:boolean;ground?:Ground;hide?:(y:number)=>boolean}){
 useLiveState(live);const here=live.snap.peers.filter(p=>p.place===place),crowd=useMemo(()=>new Crowd(rich),[rich]),[places]=useState(()=>new Map<string,BodyMotion['current']>());
 const tidy=useRef(0);useFrame(({camera},dt)=>{crowd.tick(camera,dt,[...places].map(([id,at])=>({id,at})));if((tidy.current-=dt)<=0&&places.size){tidy.current=.15;const eye=eyeOf(camera);tidyNames(e=>{const p=places.get(e.dataset.who??'');return p?Math.hypot(p.x-eye.x,p.z-eye.z):99})}});
 useEffect(()=>()=>{for(const e of document.querySelectorAll('[data-under-name]'))e.removeAttribute('data-under-name')},[]);
 return<Suspense fallback={null}>{here.map(p=><Remote key={p.id} peer={p} live={live} crowd={crowd} ground={ground} hide={hide} places={places}/>)}{live.together&&<Safe><SharedThings live={live} together={live.together} place={place} ground={ground} rich={rich}/></Safe>}</Suspense>;
}
