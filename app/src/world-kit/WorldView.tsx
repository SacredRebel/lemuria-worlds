// A new world on the screen: the land it brings, the player's own person in it, and from the first minute everything every world has:
// the movement, the camera, keys, thumb, mouse and controller, the one menu, the settings, calm mode, and fewer pixels where a device
// is slow. What a world is made of it says itself: numbers in `land` (see join.mjs), things to look at in `build`.
import {Suspense,useContext,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import type {Object3D,PerspectiveCamera,Scene,WebGLRenderer} from 'three';
import {Character,type BodyMotion} from '../avatar-pack/Character';
import type {KitDrive} from '../avatar-pack/motion-kit';
import {useHigherSelf} from '../avatar-pack/useHigherSelf';
import {carryMover} from '../game/carry';
import {WalkStick} from '../game/WalkStick';
import {runs} from '../game/walk-thumb';
import {WorldRest} from '../game/world-rest';
import {useWorldSide,type Hud,type Menu} from '../game/new-menu/side';
import {lookFactor,readShared} from '../menu/shared.mjs';
import {FEEL} from '../movement/index.mjs';
import {SteadyClock} from '../shared/spatial/SteadyClock';
import {useScreenPixels} from '../shared/spatial/screen-pixels';
import {autoQuality} from '../worlds/living-earth/kit/quality';
import {reins,type Reins} from '../worlds/city/hands';
import {joinWorld,type Walk,type World} from './index.mjs';

/** What a world draws. tick: each frame; free: when the player goes. */
export type Drawn={tick?:(dt:number,walk:Walk)=>void;free?:()=>void;/** The button's word here, before what the movement offers. */offer?:()=>{word:string;icon?:string;run:()=>void}|null};
export type Look={sky:string;/** How thick the air is. */air?:number;sun?:{colour?:string;power?:number;from?:[number,number,number]};shade?:{sky?:string;earth?:string;power?:number}};
export type Build=(scene:Scene,o:{light:boolean;phone:boolean;gl:WebGLRenderer;walk:Walk})=>Drawn|void;
const phone=()=>window.matchMedia('(pointer:coarse)').matches||window.innerWidth<720,light=()=>{const q=readShared().quality;return q==='light'||q!=='full'&&(phone()||autoQuality()==='low')};
const menu=()=>(window as unknown as {__lemuriaMenu?:Menu}).__lemuriaMenu;

type Play={walk:Walk;hands:Reins|null;first:boolean;fp:number;drive:KitDrive['current'];drawn:Drawn|null;word:string|null;step:(dt:number)=>void};
function Land({play,build}:{play:Play;build:Build}){
 const {scene,gl}=useThree();useEffect(()=>{const d=(build(scene,{light:light(),phone:phone(),gl,walk:play.walk})??null) as Drawn|null;play.drawn=d;return()=>{play.drawn=null;d?.free?.()}},[scene,gl,build,play]);return null;
}
function Player({play,resting}:{play:Play;resting:boolean}){
 const {camera}=useThree(),cam=camera as PerspectiveCamera,{value}=useHigherSelf(),body=useRef<Object3D>(null),drive=useMemo<KitDrive>(()=>({get current(){return play.drive}}),[play]),motion=useMemo<BodyMotion>(()=>({get current(){const m=play.walk.mover;return{x:m.x,y:m.y,z:m.z,yaw:m.yaw,speed:m.speed,mover:m,ground:play.walk.world.ground,carry:(x,z)=>{carryMover(m,play.walk.world,x,z)}}}}),[play]);
 const step=(raw:number)=>{const h=play.hands,w=play.walk;if(resting||!h)return;const dt=Math.min(raw,.1),now=h.read(dt),own=play.drawn?.offer?.()??null;let action=now.action;
  if(action&&own){own.run();action=false}play.fp=Math.max(0,Math.min(1,play.fp+(play.first?1:-1)*dt/.4));const f=play.fp*play.fp*(3-2*play.fp);
  w.step({...now,action,hold:now.hold&&!own},dt,{first:f});now.jump=now.action=false;play.drawn?.tick?.(dt,w);
  const c=w.camera;camera.position.fromArray(c.eye);camera.lookAt(c.aim[0],c.aim[1],c.aim[2]);if(c.roll)camera.rotateZ(c.roll);if(Math.abs(cam.fov-c.fov)>.01){cam.fov=c.fov;cam.updateProjectionMatrix()}
  if(body.current)body.current.visible=f<.72;const word=own?.word??w.offer?.word??null;if(word!==play.word){play.word=word;menu()?.hud()}};
 play.step=step;useFrame((_,dt)=>step(dt));
 return <group ref={body as never}><Character appearance={value} motion={motion} kit={drive} animated/></group>;
}
export function WorldView({name,line,icon='worlds',land,build,look,children}:{name:string;line?:string;icon?:string;/** Numbers only: floor, walls, water, what may be climbed, where one begins. */land:World;build:Build;look:Look;children?:ReactNode}){
 const host=useRef<HTMLDivElement>(null),resting=useContext(WorldRest),pixels=useScreenPixels({most:phone()?1.25:1.5,floor:.55}),[play]=useState<Play>(()=>({walk:joinWorld(land),hands:null,first:false,fp:0,drive:{base:'idle',act:null,actId:0,speed:0},drawn:null,word:null,step:()=>{}}));
 useEffect(()=>{const el=host.current;if(!el)return;const r=reins(el,{use:()=>{}});r.now.yaw=play.walk.camera.yaw;play.hands=r;
  // For the check that walks through every world.
  (window as unknown as {__world?:unknown}).__world={play,walk:play.walk,go:play.walk.go,sim:(s:number)=>{for(let t=0;t<s;t+=1/30)play.step(1/30);const m=play.walk.mover;return{x:m.x,y:m.y,z:m.z,speed:m.speed,mode:m.mode}}};
  return()=>{r.stop();play.hands=null;delete (window as unknown as {__world?:unknown}).__world}},[play]);
 useEffect(()=>{if(resting){play.hands?.free();return}const s=readShared();if(play.hands){play.hands.set.look=lookFactor(s.look??50);play.hands.set.invert=!!s.invert}FEEL.still=s.calm??window.matchMedia('(prefers-reduced-motion: reduce)').matches},[resting,play]);
 const deg=(x:number,z:number)=>((Math.atan2(x,-z)*180/Math.PI)%360+360)%360;
 useWorldSide({name,drawn:()=>true,hud:():Hud=>({goal:{icon,name,line},heading:deg(-Math.sin(play.walk.camera.yaw),-Math.cos(play.walk.camera.yaw)),act:play.word?{icon:'hand',name:play.word,run:()=>{play.hands?.press('use',true);window.setTimeout(()=>play.hands?.press('use',false),120)}}:null,hands:{run:{on:!!play.hands?.running()},crouch:{on:!!play.hands?.now.crouch}}}),
  views:[{icon:'character',name:'Behind'},{icon:'eye',name:'Your eyes'}],view:()=>play.first?1:0,setView:i=>{play.first=i===1},
  // Every dance, class and practice of the menu (avatar-pack/doing.ts), and the three greetings. The ways of moving come by themselves.
  acts:{not:()=>play.walk.mover.mode==='ground'?null:'Stand on firm ground first'},
  moves:[{id:'wave',icon:'wave',name:'Wave'},{id:'HeartGreeting',icon:'heart',name:'Heart greeting'},{id:'meditate',icon:'sit',name:'Meditation'}],move:id=>{play.drive={...play.drive,act:id as never,actId:play.drive.actId+1}},
  thumbs:[{id:'jump',icon:'jump',name:'Jump'},{id:'run',icon:'run',name:'Run'},{id:'crouch',icon:'crouch',name:'Crouch'}],thumb:(id,down)=>play.hands?.press(id as 'jump',down),pad:{},rimRuns:true});/* the way home stands under Map, Travel by itself (GameShell.tsx) */
 const s=look.sun??{},d=look.shade??{};
 return <div data-world={land.world} style={{position:'absolute',inset:0,background:look.sky,overflow:'hidden'}}>
  <div ref={host} tabIndex={-1} style={{position:'absolute',inset:0,touchAction:'none',outline:'none'}}><Canvas frameloop={resting?'never':'always'} dpr={pixels.dpr} camera={{fov:58,near:.12,far:900}} gl={{antialias:!light(),powerPreference:'high-performance'}}>
   <SteadyClock/>{pixels.steady}<color attach="background" args={[look.sky]}/><fogExp2 attach="fog" args={[look.sky,look.air??.006]}/><hemisphereLight args={[d.sky??'#cfe0ee',d.earth??'#8a7a58',d.power??1.7]}/><directionalLight color={s.colour??'#ffe2b4'} intensity={s.power??3} position={s.from??[-40,46,22]}/>
   <Suspense fallback={null}><Land play={play} build={build}/><Player play={play} resting={resting}/>{children}</Suspense></Canvas></div>
  <WalkStick disabled={resting} onMove={v=>play.hands?.stick(v.x,v.z,runs(v))}/>
 </div>;
}
