// The Sanctuary, the home of the game: one city that one walks into from the start screen. The start's own signs stand over this very
// place, with the player's own person under the old tree; when they go away the camera eases to the shoulder and one walks on. While
// the city is being put together, the painted picture stands there in the same frame and melts into it.
import {lazy,Suspense,useContext,useEffect,useMemo,useRef,useState,type MutableRefObject} from 'react';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {useLocation,useNavigate,useSearchParams} from 'react-router-dom';
import {Group,Mesh,PerspectiveCamera,Vector3,type Object3D} from 'three';
import {Character,type BodyMotion} from '../../avatar-pack/Character';
import type {KitDrive} from '../../avatar-pack/motion-kit';
import {useHigherSelf} from '../../avatar-pack/useHigherSelf';
import {isOpenDoor,openWorlds} from '../../game/open-doors';
import {takeWish,watchWish,wishKeeper} from '../../game/city-wish';
import {WalkStick} from '../../game/WalkStick';
import {runs} from '../../game/walk-thumb';
import {StartStage} from '../../game/start-stage';
import {WorldRest} from '../../game/world-rest';
import {goLand,useDesk,useWorldSide,type Menu} from '../../game/new-menu/side';
import {useIdentity} from '../../plugs/identity';
import {readShared,writeShared,lookFactor} from '../../menu/shared.mjs';
import type {LayerInput} from '../../avatar-pack/body-layer';
import {carryMover} from '../../game/carry';
import {createCamera,createClimber,createMover,FEEL,place as put,stepCamera,stepPerson,TABLE,towards,wayToStop,type Camera,type Climber,type Mover} from '../../movement/index.mjs';
import {SteadyClock} from '../../shared/spatial/SteadyClock';
import {autoQuality,gpuName} from '../living-earth/kit/quality';
import {useScreenPixels} from '../../shared/spatial/screen-pixels';
import {ARRIVE,doorOf,ground,place,SKY,spotOf,type P2,placeOf} from './plan';
import {reins,type Reins} from './hands';
import {wayTo} from './nav';
import {buildCity,type City as Built} from './scene';
import {Life} from './life';
import {warm,warmer,type Level} from './look';
import {citySide,feelOf} from './CitySide';
import './city.css';
import {usePlace} from '../../multiplayer/live/usePlace';
const RemotePlayers=lazy(()=>import('../../multiplayer/live/RemotePlayers').then(m=>({default:m.RemotePlayers})));



export type Play={mover:Mover;climber:Climber;view:Camera;hands:Reins|null;way:P2[];goal:string;drive:KitDrive['current'];/** Seconds since the start's signs went away; -1 under them. */since:number;first:boolean;fp:number;offer:string|null;city:Built|null;life:Life|null;/** The player's own body as it is drawn. */body:Object3D|null;/** One step of everything without drawing it, for checks on a computer that draws slowly. */step:(dt:number)=>void;stuck:number;/** What the player's own body is told beside its moves. */sense:{current:Partial<LayerInput>}};
const menu=()=>(window as unknown as {__lemuriaMenu?:Menu}).__lemuriaMenu,small=()=>window.matchMedia('(pointer:coarse)').matches||window.innerWidth<720;
/** Where the start's camera stands and looks, for a wide and for an upright screen: the painted picture's own frame. */
export const FRAME={wide:{eye:[1.0,1.5,78.0],aim:[.5,2.08,60],fov:47},tall:{eye:[.95,1.62,79.6],aim:[.62,3.4,60],fov:58}} as const;
export const frameFor=(aspect:number)=>aspect<.95?FRAME.tall:FRAME.wide;
/** Pictures drawn without a graphics chip: the fewest pixels from the first moment. */
const drawnByHand=()=>/swiftshader|llvmpipe|softpipe|microsoft basic/i.test(gpuName());
/** This device could not keep up with the finer city once: it begins with the light one from then on, until somebody asks for the full one. */
const SLOW='lemuria-city-slow-v1';let tooMuch=(()=>{try{return localStorage.getItem(SLOW)==='1'}catch{return false}})();
const slow=(on:boolean)=>{if(on===tooMuch)return;tooMuch=on;try{if(on)localStorage.setItem(SLOW,'1');else localStorage.removeItem(SLOW)}catch{/* for this visit */}};
/** Weak graphics (built into the processor, or none at all) begin with the light city, like the Living Earth. */
const levelOf=():Level=>{const q=readShared().quality;return q==='light'?'low':q==='full'?'high':small()||tooMuch||autoQuality()==='low'?'low':'middle'};
/** Smooth edges cost a machine without a graphics chip half of every picture. They belong to the canvas from its birth. */
const smoothEdges=()=>!small()&&levelOf()!=='low';
const ease=(t:number)=>t<=0?0:t>=1?1:t*t*t*(t*(t*6-15)+10);

function Land({play,level,onReady,scope,enter}:{play:Play;level:Level;onReady:()=>void;scope:string;enter:MutableRefObject<{go:(id:string)=>void;lead:(to:P2,name:string)=>void}>}){
 const {scene,gl,camera}=useThree(),done=useRef(onReady);done.current=onReady;
 useEffect(()=>{warm.up=warmer(gl,scene,camera);const c=buildCity(scene,gl,level,{phone:small()});play.city=c;void c.ready.then(()=>done.current());
  const life=new Life({play,group:scene,shadow:level!=='low',phone:small(),scope,enter:id=>enter.current.go(id),menu,still:()=>FEEL.still,lead:(to,name)=>enter.current.lead(to,name),body:()=>play.body});play.life=life;return()=>{warm.up=()=>Promise.resolve();play.city=null;play.life=null;life.dispose();c.dispose()}},[scene,gl,camera,level,play,scope,enter]);
 return null;
}
function Walk({play,stage,resting,body}:{play:Play;stage:boolean;resting:boolean;body:BodyMotion}){
 const {camera,size}=useThree(),cam=camera as PerspectiveCamera,tmp=useMemo(()=>({eye:new Vector3(),aim:new Vector3(),a:new Vector3(),b:new Vector3()}),[]),drive=useMemo<KitDrive>(()=>({get current(){return play.drive}}),[play]),{value}=useHigherSelf(),group=useRef<Group>(null),told=useRef<{offer:string|null}>({offer:null});
 const step=(raw:number)=>{
  const dt=Math.min(raw,.1),m=play.mover,h=play.hands,v=play.view,life=play.life;if(resting||!h){if(resting&&life)life.hear(camera.position,true);return}
  if(stage)play.since=-1;else if(play.since<0)play.since=0;else play.since+=dt;
  // --- the body ---
  const hands=h.read(dt);let push={x:0,z:0,run:false,sprint:false,crouch:false,jump:false,action:false,hold:false};
  if(!stage){if(hands.moving||hands.jump){if(play.way.length){play.way=[];play.goal='';menu()?.hud()}}
   if(play.way.length){const g=play.way[0],d=Math.hypot(g.x-m.x,g.z-m.z),last=play.way.length===1;if(d<(last?.3:.9)||last&&d<wayToStop(m.speed)*.9){play.way.shift();play.stuck=0;if(!play.way.length){play.goal='';menu()?.hud()}}else{const p=towards(m,g,{near:.2}) as {x:number;z:number},far=play.way.length>2;push={...push,x:p.x,z:p.z,run:far};play.stuck=m.speed<.12?play.stuck+dt:0;if(play.stuck>1.2){play.way=[];play.goal='';play.stuck=0}
     // the view follows the one who is led
     const want=Math.atan2(-(g.x-m.x),-(g.z-m.z)),turn=Math.atan2(Math.sin(want-h.now.yaw),Math.cos(want-h.now.yaw));h.now.yaw+=turn*(1-Math.exp(-1.3*dt))}}
   else push={x:hands.x,z:hands.z,run:hands.full,sprint:hands.sprint,crouch:hands.crouch,jump:hands.jump,action:hands.action,hold:hands.hold}}
  if(life){if(push.action&&life.use())push.action=push.hold=false;if(life.busy||life.mounts.on)push={x:0,z:0,run:false,sprint:false,crouch:false,jump:false,action:false,hold:false}}
  if(hands.moving&&life)life.stir();const up=!!life&&!stage&&life.ridden(hands,dt),sits=!!life&&!up&&life.sits(dt);hands.jump=false;hands.action=false;if(!up&&!sits)stepPerson(play.climber,m,push,place,dt);
  const offer=life?.offer?.word??play.climber.offer?.word??null;if(offer!==told.current.offer){told.current.offer=offer;play.offer=offer;menu()?.hud()}
  play.city?.follow(m.x,m.y,m.z);
  // Whoever talks with the player stands beside them in the picture, not behind their back.
  const who=life?.partner;if(who){const a=Math.atan2(who.x-m.x,who.z-m.z),by=Math.atan2(Math.sin(a-m.yaw),Math.cos(a-m.yaw)),tall=size.width<size.height,see=a-Math.PI+(tall?life.wide?.6:.5:life.wide?-.95:-.42),go=Math.atan2(Math.sin(see-h.now.yaw),Math.cos(see-h.now.yaw));m.yaw+=Math.sign(by)*Math.min(Math.abs(by),dt*3);h.now.yaw+=go*(1-Math.exp(-(FEEL.still?9:3.2)*dt))}
  // --- the camera: the start's frame, then over two seconds the kit's, over the shoulder ---
  play.fp=Math.max(0,Math.min(1,play.fp+(play.first?1:-1)*dt/.5));const f=ease(play.fp);v.yaw=h.now.yaw;v.pitch=h.now.pitch;if(up){const w=life.mounts.view;if(w.behind!==null&&dt){const by=Math.atan2(Math.sin(w.behind-Math.PI-h.now.yaw),Math.cos(w.behind-Math.PI-h.now.yaw));h.now.yaw+=by*(1-Math.exp(-1.7*dt));v.yaw=h.now.yaw}stepCamera(v,{...m,tilt:null} as never,place,dt,{first:f,back:w.back,high:w.high,side:0})}else stepCamera(v,m,place,dt,{first:f});
  const k=stage?0:FEEL.still?ease(play.since/.6):ease(play.since/2.4);let fov=v.fov;tmp.eye.fromArray(v.eye);tmp.aim.fromArray(v.aim).sub(tmp.eye).normalize();
  if(k<1){const s=frameFor(size.width/size.height);tmp.a.fromArray(s.eye);tmp.b.fromArray(s.aim).sub(tmp.a).normalize();tmp.eye.lerpVectors(tmp.a,tmp.eye,k);tmp.aim.lerpVectors(tmp.b,tmp.aim,k).normalize();fov=s.fov+(v.fov-s.fov)*k}
  camera.position.copy(tmp.eye);camera.lookAt(tmp.eye.add(tmp.aim));const roll=(v as Camera&{roll?:number}).roll;if(roll&&k===1)camera.rotateZ(roll);if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix()}
  if(group.current)group.current.visible=f<.72;play.city?.tick(dt,camera.position);life?.tick(dt,camera);if(life&&!stage)play.city?.evening(life.folk.dusk);play.body=group.current;
  if(play.city?.feet&&life){const all=life.standing(camera.position);if(f<.72&&!life.mounts.on)all.unshift({x:m.x,y:m.y,z:m.z,d:0});play.city.feet(all)}
 };
 useEffect(()=>{if(resting)play.life?.hear(camera.position,true)},[resting,play,camera]);
 play.step=step;useFrame((_,raw)=>step(raw));
 // Everybody who moves throws the small moving shadow.
 const n=useRef(0);useFrame(()=>{if(n.current++%20||!group.current)return;group.current.traverse(o=>{if((o as Mesh).isMesh){o.castShadow=true;o.receiveShadow=true}})});
 return <group ref={group}><Character appearance={value} motion={body} kit={drive} animated sense={play.sense}/></group>;
}

/** Where one appears: at a place that was asked for, at the arch one came through, where one last stood, or under the old tree. */
function arrival(asked:URLSearchParams):P2&{yaw:number}{
 const door=doorOf(asked.get('portal')??asked.get('door')??'')??(asked.get('from')==='black-mountain'?doorOf('black-mountain'):undefined);
 if(!door&&SKY&&asked.get('door')===SKY.id)return{x:SKY.x+Math.sin(SKY.yaw)*1.9,z:SKY.z+Math.cos(SKY.yaw)*1.9,yaw:SKY.yaw};
 if(door)return{x:door.x+Math.sin(door.yaw)*4.6,z:door.z+Math.cos(door.yaw)*4.6,yaw:door.yaw};
 const s=spotOf(asked.get('place')??'');if(s)return s.at;return ARRIVE;
}
export default function City(){
 const stage=useContext(StartStage),resting=useContext(WorldRest),host=useRef<HTMLDivElement>(null),[asked]=useSearchParams(),{state}=useLocation(),navigate=useNavigate(),pixels=useScreenPixels({most:small()?1.25:1.5,floor:small()?.5:.55,soft:drawnByHand(),onGiveUp:()=>{slow(true);setLevel(levelOf())}});void state;
 const [level,setLevel]=useState<Level>(levelOf),[ready,setReady]=useState(false),[gone,setGone]=useState(false),[frozen,setFrozen]=useState(false),[smooth,setSmooth]=useState(smoothEdges);
 const [play]=useState<Play>(()=>{const a=arrival(asked),m=createMover(a.x,ground(a.x,a.z),a.z,a.yaw),v=createCamera(a.yaw-Math.PI);return{mover:m,climber:createClimber(),view:v,hands:null,way:[],goal:'',drive:{base:'idle',act:null,actId:0,speed:0},since:-1,first:false,fp:0,offer:null,city:null,life:null,body:null,step:()=>{},stuck:0,sense:{current:{}}}}),fromStart=useRef(stage);
 const body=useMemo<BodyMotion>(()=>({get current(){const m=play.mover;return{x:m.x,y:m.y,z:m.z,yaw:m.yaw,speed:m.speed,mover:m,ground:place.ground,carry:(x,z)=>{carryMover(m,place,x,z)}}}}),[play]);
 // Whoever did not come through the start screen begins at the shoulder at once.
 if(!fromStart.current&&play.since<0&&!stage)play.since=9;
 useEffect(()=>{const el=host.current;if(!el)return;const r=reins(el,{use:()=>{}});r.now.yaw=play.view.yaw;play.hands=r;feelOf(play);(window as unknown as {__city?:unknown}).__city={play,/** For pictures on a computer that draws slowly: the last picture stays. */freeze:setFrozen,go:(x:number,z:number,yaw?:number,y?:number)=>{put(play.mover,x,y??ground(x,z),z,yaw??play.mover.yaw);play.climber=createClimber();play.way=[];if(yaw!==undefined)r.now.yaw=yaw-Math.PI},/** Begins a keeper's task without the talk, for checks. */begin:(id:string)=>play.life?.start(id),sim:(seconds:number)=>{for(let t=0;t<seconds;t+=1/30)play.step(1/30);const m=play.mover;return{x:+m.x.toFixed(2),z:+m.z.toFixed(2),goal:play.life?.goal?.name??play.goal,offer:play.offer}},walkTo:(x:number,z:number)=>{play.way=wayTo(play.mover,{x,z});return play.way.length}};
  return()=>{r.stop();play.hands=null;delete (window as unknown as {__city?:unknown}).__city}},[play]);
 const lead=(to:P2,name:string)=>{const w=wayTo(play.mover,to);if(!w.length){menu()?.say('There is no way there from here');return}play.way=w;play.goal=name;menu()?.hud()};
 // Back from a world: out of its own door, and what was opened meanwhile is open.
 const came=useRef(asked.toString());useEffect(()=>{if(resting)return;play.life?.refresh();if(asked.toString()===came.current)return;came.current=asked.toString();const a=arrival(asked);put(play.mover,a.x,ground(a.x,a.z),a.z,a.yaw);play.climber=createClimber();play.way=[];if(play.hands)play.hands.now.yaw=a.yaw-Math.PI;play.view=createCamera(a.yaw-Math.PI);play.life?.home()},[resting,asked,play]);
 // From the menu: to the keeper of a door that is still closed.
 useEffect(()=>{if(resting||!ready)return;const go=()=>{const id=takeWish(),d=id?doorOf(id):null,k=d&&play.life?.souls.get(d.id);if(d&&k)goLand(()=>lead({x:k.home.x+Math.sin(d.yaw)*1.5,z:k.home.z+Math.cos(d.yaw)*1.5},'the keeper of '+placeOf(d.id)!.name))()};go();return watchWish(go)},[resting,ready,play]);// eslint-disable-line react-hooks/exhaustive-deps -- lead only reads what stands in `play`
 // What was chosen anywhere in the game holds here, also after a menu.
 useEffect(()=>{if(resting)return;const s=readShared();feelOf(play);FEEL.still=s.calm??window.matchMedia('(prefers-reduced-motion: reduce)').matches;play.city?.still(FEEL.still);setLevel(levelOf())},[resting,play,ready]);
 useEffect(()=>{if(resting||stage)play.hands?.free()},[resting,stage,play]);
 const desk=useDesk(),{session}=useIdentity(),scope=session?.user.id??'guest',ways=useRef({go:(_:string)=>{},lead:(_:P2,_n:string)=>{}});ways.current={go:id=>{if(desk)desk.enter(id);else{const w=placeOf(id);if(w?.path)navigate(w.path)}},lead};
 // From the Black Mountain map: to the keeper of the door that is still closed there.
 useEffect(()=>{const id=asked.get('keeper');if(id&&doorOf(id)&&!isOpenDoor(id,openWorlds(scope)))wishKeeper(id)},[asked,scope]);
 const live=usePlace({place:'sanctuary',on:ready&&!resting&&!stage,mover:()=>play.mover,drive:()=>play.drive,mount:()=>play.life?.mounts.on?.kind??null,ground,yaw:()=>play.hands?.now.yaw??play.view.yaw,go:(x,z,y)=>{play.way=[];put(play.mover,x,ground(x,z,y===undefined?undefined:y+1),z,play.mover.yaw);play.climber=createClimber()}});
 const side=citySide({play,navigate,ready,setLevel:q=>{writeShared({quality:q});if(q==='full')slow(false);setLevel(levelOf());const e=smoothEdges();if(e!==smooth){/* a new canvas: the painted picture stands in until it is there */setReady(false);setGone(false);setSmooth(e)}},lead});useWorldSide(side);
 return <div className="city" data-ready={ready||undefined}>
  <div ref={host} className="city-stage" tabIndex={-1}><Canvas key={String(smooth)} shadows="percentage" frameloop={resting||frozen?'never':'always'} dpr={pixels.dpr} camera={{position:FRAME.wide.eye as unknown as [number,number,number],fov:FRAME.wide.fov,near:.12,far:1600}} gl={{antialias:smooth,powerPreference:'high-performance'}}>
   <SteadyClock/>{ready&&pixels.steady}<Suspense fallback={null}><Land key={level} play={play} level={level} scope={scope} enter={ways} onReady={()=>{setReady(true);window.setTimeout(()=>setGone(true),1400)}}/><Walk play={play} stage={stage} resting={resting} body={body}/>{live?.inside&&<RemotePlayers live={live} place="sanctuary" ground={ground} rich={level!=='low'}/>}</Suspense></Canvas></div>
  {!gone&&<picture className="city-poster" aria-hidden="true"><source media="(max-width:760px) and (orientation:portrait)" srcSet="/menu/start-small.webp"/><img src="/menu/start.webp" alt=""/></picture>}
  {!stage&&<WalkStick disabled={resting} onMove={v=>play.hands?.stick(v.x,v.z,runs(v))}/>}
  <output className="city-note" hidden data-pace={TABLE.walk}/>
 </div>;
}
