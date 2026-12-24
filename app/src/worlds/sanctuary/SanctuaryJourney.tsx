import {SteadyClock} from '../../shared/spatial/SteadyClock';
import {ShownGesture} from './shown-gesture';
import {GardenDiscovery} from './GardenDiscovery';
import {ExplorerBody,ExploreCamera,Stick} from './ExploreRig';
import {aim,bend,controls,crouched,relative,restoreVisit,stick} from './explore';
import {isWorldInputPaused,useWorldInput} from '../../plugs/world-input';
import {VillageStewardship, plantingStage, useVillageStewardship, villageTasks} from './VillageStewardship';
import {VillageGuide} from './VillageGuide';
import {useContext,Component,Suspense,useCallback,useEffect,useMemo,useRef,useState,type ReactNode,type PointerEvent as ReactPointerEvent,type MouseEvent as ReactMouseEvent} from 'react';
import {onlineRoomsAvailable} from '../../multiplayer/realtime';
import {RemoteTraveler,RemoteFigure} from '../../multiplayer/RemoteTraveler';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {Html,OrbitControls,useGLTF} from '@react-three/drei';
import {Mesh,MeshStandardMaterial,Vector3,type DirectionalLight,type Group,type PerspectiveCamera,type WebGLRenderer,type Texture} from 'three';
import {WorldXR,type WorldXRMode} from '../../shared/spatial/WorldXR';
import {SanctuaryXRStage} from './SanctuaryXRStage';
import {SanctuaryQuickLook} from './SanctuaryQuickLook';
import {XRComfortControls,useComfortSettings} from '../../shared/spatial/XRComfortControls';
import {applyGesture} from './sanctuary-xr';
import {useSocialWorld} from '../../multiplayer/useSocialWorld';
import {GESTURE_MS,lastLineFrom} from '../../multiplayer/social-world';
import type {PilotClip} from '../../avatar-pack/avatar-pilot.mjs';
import {WorldSocialPanel} from '../../multiplayer/WorldSocialPanel';
import {inGatheringRoom,toGatheringRoom,fromGatheringRoom} from './sanctuary-gathering';
import {Link,useLocation,useNavigate,useSearchParams} from 'react-router-dom';
import './sanctuary-world.css';
import {useSanctuaryManifest} from './useSanctuaryManifest';
import {PageHeader} from '../../theme/PageHeader';
import {Button} from '../../shared/ui/button';
import {Character} from '../../avatar-pack/Character';
import {useHigherSelf} from '../../avatar-pack/useHigherSelf';
import {useIdentity} from '../../plugs/identity';
import {inBetaGathering,clampBetaGathering,BETA_ROOM} from './sanctuary-gathering';
import {useVerifiedProgress} from '../../shared/hooks/useVerifiedProgress';
import {EvolutionPanel} from '../../shared/spatial/EvolutionPanel';
import {makeTabletopGlb} from './sanctuary-tabletop';
import {canWalk,walk,nearbyPortal,sanctuaryRoot,type Point,type SanctuaryManifest} from './sanctuary';
import {heldSeconds,restingLocomotion,stepLocomotion,planPath,steer,type Gait,type Locomotion} from './sanctuary-locomotion';
import {nearestSeat,type SeatAction} from './sanctuary-seating';
import {cameraClearance} from '../seven-worlds/gallery-camera';
import {WorldAtmosphere,worldAtmosphere} from '../seven-worlds/WorldAtmosphere';
import {addFoliageWind,FOLIAGE,type Wind} from './foliage-wind';
// The Sanctuary's sky: the shared world atmosphere (gradient dome and distant ridges), its own palette; phones skip the near ridge.
const sky=worldAtmosphere('lemurian-sanctuary','day'),narrowScreen=typeof window!=='undefined'&&window.innerWidth<640;
import {addOnce,campaignKey,readCampaign,updateCampaign,villageDistricts} from '../../game/sanctuary-campaign';
import {Away} from '../../theme/kit';
import {WorldRest} from '../../game/world-rest';
import {useWorldSide} from '../../game/new-menu/side';
import {sanctuarySide} from './SanctuarySide';
import {playgroundHome} from '../../plugs/missions';
class SceneBoundary extends Component<{children:ReactNode;onRetry:()=>void},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true}}
 render(){return this.state.failed?<div className="space-y-3 p-6"><p role="alert">The 3D Sanctuary did not load. The village guide and mission links are still available.</p><Button variant="outline" onClick={this.props.onRetry}>Retry 3D Sanctuary</Button></div>:this.props.children}
}
function Landscape({hidden=''}:{hidden?:string}){const {scene}=useGLTF(sanctuaryRoot+'sanctuary.glb');
 // Roof cutaway: a roof over the explorer stops drawing colour and depth but still casts its shadow.
 useEffect(()=>{const names=new Set(hidden.split('|').filter(Boolean));scene.traverse(o=>{if(!(o instanceof Mesh))return;for(const mat of Array.isArray(o.material)?o.material:[o.material]){const cut=names.has(mat.name);if(mat.colorWrite!==!cut){mat.colorWrite=!cut;mat.depthWrite=!cut}}})},[scene,hidden]);
 const ripples=useRef<Texture[]>([]);const winds=useRef(new Set<Wind>());const reduced=useRef(false);useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const change=()=>{reduced.current=media.matches};change();media.addEventListener('change',change);const maps=new Set<Texture>();scene.traverse(o=>{if(o instanceof Mesh){o.receiveShadow=true;const mats=Array.isArray(o.material)?o.material:[o.material];o.castShadow=!mats.some(mat=>/meadow|limestone|water/i.test(mat.name));for(const mat of mats){if(mat instanceof MeshStandardMaterial&&/water/i.test(mat.name)&&mat.normalMap)maps.add(mat.normalMap);if(FOLIAGE.test(mat.name))winds.current.add(addFoliageWind(mat))}}});ripples.current=[...maps];return()=>{media.removeEventListener('change',change);maps.forEach(m=>m.offset.set(0,0));ripples.current=[]}},[scene]);useFrame(({clock})=>{for(const t of ripples.current)t.offset.set(reduced.current?0:(clock.elapsedTime*.025)%1,reduced.current?0:(clock.elapsedTime*.013)%1);for(const w of winds.current)w.value=reduced.current?0:clock.elapsedTime});return <primitive object={scene} dispose={null}/>}
// Sun shadows fitted to a 32 m square around the explorer (smaller map on narrow screens).
function SunShadow({p,m}:{p:Point;m:SanctuaryManifest}){const light=useRef<DirectionalLight>(null);const [x,y,z]=m.lighting.sun.position,len=Math.hypot(x,y,z),dir=[x/len,y/len,z/len];const size=typeof window!=='undefined'&&window.innerWidth<640?512:1024;
 useFrame(()=>{const l=light.current;if(!l)return;l.position.set(p.x+dir[0]*40,dir[1]*40,p.z+dir[2]*40);l.target.position.set(p.x,0,p.z);l.target.updateMatrixWorld()});
 return <directionalLight ref={light} intensity={m.lighting.sun.intensity} castShadow shadow-mapSize-width={size} shadow-mapSize-height={size} shadow-bias={-.0004} shadow-normalBias={.03} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-camera-near={5} shadow-camera-far={90}/>}
// Lets any character from the shared kit cast a shadow without changing the kit itself.
function CastShadows({children}:{children:ReactNode}){const g=useRef<Group>(null),n=useRef(0);useFrame(()=>{if(n.current++%20||!g.current)return;g.current.traverse(o=>{if((o as Mesh).isMesh)o.castShadow=true})});return <group ref={g}>{children}</group>}
// Third-person follow camera: frame-rate independent damping, and a 2D obstruction check against
// buildings and tree canopies (camera only; walking is unchanged). Shortened views rise for a clear sightline.
function Follow({p,m}:{p:Point;m:SanctuaryManifest}){const first=useRef(true);const desired=useRef(new Vector3());const target=useRef(new Vector3());const look=useRef(new Vector3());const blockers=useMemo(()=>m.cameraOccluders?[...m.colliders,...m.cameraOccluders]:m.colliders,[m]);const offset=useMemo(()=>{const room=Math.max(2.5,Math.min(8,30-p.z)),x=4.5,z=room,safe=cameraClearance(p,{x,z},blockers);return {x:x*safe,z:z*safe,y:5.8+(8-room)*0.9+(1-safe)*2.2}},[p.x,p.z,blockers]);const camera=useThree(s=>s.camera) as PerspectiveCamera,size=useThree(s=>s.size);
 // The buttons cover the bottom of the screen, so the picture sits a little higher and the explorer stays in view.
 useEffect(()=>{camera.setViewOffset(size.width,size.height,0,size.height*.15,size.width,size.height);return()=>camera.clearViewOffset()},[camera,size]);useFrame(({camera},dt)=>{desired.current.set(p.x+offset.x,offset.y,p.z+offset.z);target.current.set(p.x,1.3,p.z-2);if(first.current){camera.position.copy(desired.current);look.current.copy(target.current);first.current=false}else{const k=1-Math.exp(-Math.min(dt,.1)*6);camera.position.lerp(desired.current,k);look.current.lerp(target.current,1-Math.exp(-Math.min(dt,.1)*9))}camera.lookAt(look.current)});return null}
const directions:Record<string,[number,number]>={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};
type Sheet='journey'|'circle'|'village'|'comfort'|'xr'|'links';
const SHEETS:[Sheet,string][]=[['journey','Journey'],['circle','Community Circle'],['village','Village guide'],['comfort','Controls & comfort'],['xr','AR / VR'],['links','Links']];
function Journey({m}:{m:SanctuaryManifest}){
 const resting=useContext(WorldRest);// a menu is open over the world
 const [sceneAttempt,setSceneAttempt]=useState(0);const retryScene=()=>{useGLTF.clear(sanctuaryRoot+'sanctuary.glb');setRenderer(null);setSceneAttempt(n=>n+1)};
 const [params]=useSearchParams();const {hash,pathname}=useLocation();const navigate=useNavigate();
 const pinned=m.districts?.find(d=>d.id===params.get('district'));
 const pinDistrict=(id:string)=>{const next=new URLSearchParams(params);next.set('district',id);navigate({pathname,search:next.toString(),hash},{replace:true,preventScrollReset:true})};
 // The walk fills the screen; everything about it opens as one of these sheets. All stay mounted: AR/VR draws its overlay in one.
 const [sheet,setSheet]=useState<Sheet|null>(()=>params.has('district')?'village':window.innerWidth<900?null:'journey');
 useEffect(()=>{const to=({'sanctuary-xr':'xr','village-guide':'village'} as Record<string,Sheet>)[hash.slice(1)];if(to)setSheet(to)},[hash]);
 const {session,profile}=useIdentity();
 const visitKey='lemuria:sanctuary-return:v1:'+(session?.user.id??'guest');
 const [resume]=useState(()=>{
  if(params.get('resume')!=='village')return null;
  try{return restoreVisit(sessionStorage.getItem(visitKey),m,Date.now())}catch{return null}
 });
 const {value}=useHigherSelf();const {data:progress}=useVerifiedProgress();const [p,setP]=useState<Point>(()=>resume?{x:resume.x,z:resume.z}:m.spawn);const [visited,setVisited]=useState<string[]>([]);const [overview,setOverview]=useState(false);const [renderer,setRenderer]=useState<WebGLRenderer|null>(null);const [xr,setXR]=useState<WorldXRMode|null>(null);
 const {comfort,setComfort}=useComfortSettings();const [arScale,setARScale]=useState(.01),[yaw,setYaw]=useState(0);const [overlay,setOverlay]=useState<HTMLDivElement|null>(null),[placementReset,setPlacementReset]=useState(0),[trackingStatus,setTrackingStatus]=useState('');
 const [social,setSocial]=useState(false),[online,setOnline]=useState(false),[selectedPeer,setSelectedPeer]=useState<string|null>(null);const betaAvailable=onlineRoomsAvailable(Boolean(session));const inside=inGatheringRoom(p);const socialActive=social&&inside&&!xr&&(!online||betaAvailable&&inBetaGathering(p));const roomPosition=toGatheringRoom(p);const world=useSocialWorld(online?BETA_ROOM:'sanctuary-circle-v1',roomPosition,socialActive,online);const displayed=online&&socialActive&&world.connected?fromGatheringRoom(world.position):p;useEffect(()=>{if(!inside||xr||online&&!betaAvailable){setSocial(false);setOnline(false);setSelectedPeer(null)}},[inside,xr,online,betaAvailable]);const [myAction,setMyAction]=useState<PilotClip>('Idle');useEffect(()=>{const g=world.myGesture;if(!g){setMyAction('Idle');return}setMyAction(g.name);const t=window.setTimeout(()=>setMyAction('Idle'),GESTURE_MS);return()=>window.clearTimeout(t)},[world.myGesture]);const move=(v:Point,dx:number,dz:number)=>{const n=walk(m,v,dx,dz);return online?clampBetaGathering(n):n};
 // Keep the local room transport running while the offscreen 3D canvas rests.
 const sceneHost=useRef<HTMLDivElement>(null);const [sceneVisible,setSceneVisible]=useState(true);
 useEffect(()=>{const host=sceneHost.current;if(!host)return;let intersects=true;const update=()=>setSceneVisible(intersects&&!document.hidden);const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{intersects=entries[0]?.isIntersecting??true;update()});observer?.observe(host);document.addEventListener('visibilitychange',update);update();return()=>{observer?.disconnect();document.removeEventListener('visibilitychange',update)}},[]);
 const {completed, advance, storageAvailable}=useVillageStewardship(session?.user.id??'guest');const districts=m.districts??[];const destination=districts.find(district=>district.id===villageTasks[completed]?.district);const orchard=districts.find(district=>district.id==='orchard');
 // Roofs over the explorer (e.g. the temple when meditating or on the orchard bench under its eave) are cut away.
 const roofCut=xr?'':(m.cutaways??[]).filter(c=>Math.hypot(displayed.x-c.x,displayed.z-c.z)<c.r+.6).flatMap(c=>c.materials).join('|');
 // Journey chapter 2 (Discovery): districts reached on foot are saved to the existing campaign.
 const questKey=campaignKey(session?.user.id??'guest');const [districtsSeen,setDistrictsSeen]=useState<string[]>(()=>readCampaign(questKey).journey.districts);const [guideNote,setGuideNote]=useState('');
 const [explore,setExplore]=useState(!!resume);
 const [c]=useState(()=>({...controls(),yaw:resume?.yaw??0,reduced:window.matchMedia('(prefers-reduced-motion: reduce)').matches}));
 const active=explore&&!overview&&!socialActive&&!xr;
 const drag=useRef<{id:number;x:number;y:number}|null>(null);
 const viewGestures=active&&!isWorldInputPaused()?{
  onPointerDown:(e:ReactPointerEvent<HTMLDivElement>)=>{
   if(e.button!==0||drag.current||!(e.target instanceof HTMLCanvasElement))return;
   drag.current={id:e.pointerId,x:e.clientX,y:e.clientY};
   e.currentTarget.setPointerCapture(e.pointerId);
   e.currentTarget.focus({preventScroll:true});
  },
  onPointerMove:(e:ReactPointerEvent<HTMLDivElement>)=>{
   const d=drag.current;
   if(!d||d.id!==e.pointerId||isWorldInputPaused())return;
   aim(c,(e.clientX-d.x)*.002,(e.clientY-d.y)*.002);
   d.x=e.clientX;d.y=e.clientY;
  },
  onLostPointerCapture:(e:ReactPointerEvent<HTMLDivElement>)=>{
   if(drag.current?.id===e.pointerId)drag.current=null;
  }
 }:{};
 const hop=useCallback(()=>{const now=performance.now();if(!isWorldInputPaused()&&now-c.jump>=800&&!c.crouch){setPose(null);c.jump=now}},[c]);
 const heldKeys=useRef(new Set<string>()),renderedPosition=useRef<Point|null>(null);
 const inputPaused=useWorldInput(()=>{heldKeys.current.clear();c.move=stick();c.look=stick();pad.current=null;if(isWorldInputPaused()){stopGuide();setGuideNote('Guide stopped while Playground phone is open.');const q=renderedPosition.current;if(!xr&&!online&&q&&canWalk(m,q))setP({...q})}},()=>!xr&&!online);
 const atDistrict=districts.find(d=>Math.hypot(d.x-p.x,d.z-p.z)<2);
 useEffect(()=>{if(!atDistrict||!(villageDistricts as readonly string[]).includes(atDistrict.id)||districtsSeen.includes(atDistrict.id))return;const id=atDistrict.id as typeof villageDistricts[number];const next=addOnce(districtsSeen,id);setDistrictsSeen(next);updateCampaign(questKey,c=>({...c,journey:{...c.journey,districts:addOnce(c.journey.districts,id)}}));setGuideNote('Discovered '+atDistrict.label+' · '+next.length+'/4 districts')},[atDistrict?.id]);// eslint-disable-line react-hooks/exhaustive-deps
 const near=nearbyPortal(m,p);const portalTargets=useMemo(()=>m.portals.map(a=>({id:'portal:'+a.id,x:a.x,z:a.z,y:.6,radius:.6})),[m]);const found=m.portals.every(portal=>visited.includes(portal.id));const [exportStatus,setExportStatus]=useState(''),[exporting,setExporting]=useState(false);
 useEffect(()=>{if(near)setVisited(v=>v.includes(near.id)?v:[...v,near.id])},[near]);
 async function exportTabletop(){setExporting(true);try{const res=await fetch(sanctuaryRoot+'sanctuary.glb');if(!res.ok)throw Error();const bytes=makeTabletopGlb(await res.arrayBuffer(),arScale);const url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));const a=document.createElement('a');a.href=url;a.download='lemurian-sanctuary-tabletop.glb';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),2000);setExportStatus('Tabletop GLB exported at selected scale.')}catch{setExportStatus('Tabletop export failed. Use the original GLB instead.')}finally{setExporting(false)}}
 // Locomotion: keyboard (Shift runs), hold-to-move touch pad, Run toggle and guided walking all feed one
 // frame-rate independent integrator. React state commits at most ~30 times a second; the avatar smooths between.
 const loco=useRef<Locomotion>(restingLocomotion(p)),committed=useRef<Point>(p),walked=useRef(new WeakSet<Point>());
 const pad=useRef<{x:number;z:number;since:number;until?:number}|null>(null),runRef=useRef(false),guide=useRef<Point[]>([]);
 const [gait,setGait]=useState<Gait>('idle'),[running,setRunning]=useState(false),[guiding,setGuiding]=useState(false);
 const [pose,setPose]=useState<SeatAction|'Wave'|'HeartGreeting'|null>(null);const [shownGesture]=useState(()=>new ShownGesture<'Wave'|'HeartGreeting'>());
 // Only a position set from outside the loop (teleport, return, rest) resets the walker. On slow frames this effect
 // runs late, after the loop has committed a newer position; treating that as a teleport rolled the walk back.
 useEffect(()=>{if(p!==committed.current&&!walked.current.has(p)){loco.current=restingLocomotion(p);committed.current=p;guide.current=[];setGuiding(false)}},[p]);
 useEffect(()=>{if(xr)return;const keys=heldKeys.current;let last=0,commit=0,frame=0;
  const keyOf=(e:KeyboardEvent)=>{
   const k=e.key.length===1?e.key.toLowerCase():e.key;
   const index=c.layout.indexOf(k);
   if(active&&index<0&&'wasd'.includes(k))return '';
   return active&&index>=0?'wasd'[index]:k;
  };
  const down=(e:KeyboardEvent)=>{if(isWorldInputPaused()||e.ctrlKey||e.metaKey||e.altKey||e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,button,a,[contenteditable=true]'))return;const k=keyOf(e);if(active&&k===' '){e.preventDefault();if(!e.repeat)hop();return}if(active&&(k===(c.layout==='zqsd'?'j':'q')||k==='e')){keys.add(k);return}if(k==='Shift'){keys.add(k);return}if(directions[k]){if(e.repeat&&!keys.has(k))return;e.preventDefault();keys.add(k)}};
  const up=(e:KeyboardEvent)=>keys.delete(keyOf(e));const clear=()=>{drag.current=null;keys.clear();c.move=stick();c.look=stick();pad.current=null;last=0};
  // A hidden tab pauses requestAnimationFrame; restart the clock so returning never replays the gap as movement.
  const visibility=clear;
  const loop=(t:number)=>{if(isWorldInputPaused()){last=0;pad.current=null;frame=requestAnimationFrame(loop);return}
   const prev=last,dt=last?(t-last)/1000:0;last=t;
   // The pad can be pressed and released between two slow frames: apply it for exactly the time it was held.
   const h=pad.current,padTime=h?heldSeconds(h,prev,t):0;if(h?.until!==undefined&&t>=h.until)pad.current=null;
   let dx=0,dz=0;for(const k of keys){const d=directions[k];if(d){dx+=d[0];dz+=d[1]}}
   let sprint=false;
   if(active){
    let device:Gamepad|undefined;
    try{if(document.hasFocus()&&!document.hidden)device=Array.from(navigator.getGamepads?.()??[]).find((g):g is Gamepad=>g?.mapping==='standard')}catch{/* Permissions Policy can disallow gamepads. */}
    const analog=stick(device?.axes[0],device?.axes[1]);
    const right=stick(device?.axes[2],device?.axes[3]);
    const turn=c.look.x+right.x+Number(keys.has('e'))-Number(keys.has(c.layout==='zqsd'?'j':'q'));
    const stepTime=Math.min(.1,dt);
    aim(c,turn*stepTime,(c.look.z+right.z)*stepTime);
    sprint=!!device?.buttons[10]?.pressed;
    const pressed=!!device?.buttons[0]?.pressed;
    if(pressed&&!c.pressed)hop();
    c.pressed=pressed;
    const v=relative(dx+c.move.x+analog.x,dz+c.move.z+analog.z,c.yaw);
    dx=v.x;dz=v.z;
   }
   let input={x:dx+(padTime>0&&h?h.x:0),z:dz+(padTime>0&&h?h.z:0),run:sprint||keys.has('Shift')||runRef.current};
   if(input.x||input.z){if(guide.current.length){guide.current=[];setGuiding(false)}}
   else if(guide.current.length){const g=steer(loco.current.position,guide.current);guide.current=g.path;input={...g.input,run:runRef.current};if(!g.path.length)setGuiding(false)}
   const released={...input,x:dx,z:dz};
   if(active&&c.crouch)input=crouched(input);
   const before=loco.current;let next=padTime>0&&padTime<dt?stepLocomotion(m,stepLocomotion(m,before,input,padTime),active&&c.crouch?crouched(released):released,dt-padTime):stepLocomotion(m,before,input,dt);
   if(online)next={...next,position:clampBetaGathering(next.position)};
   loco.current=next;if(next.gait!==before.gait){setGait(next.gait);if(next.gait!=='idle')setPose(null)}
   const previous=committed.current;if((next.position.x!==previous.x||next.position.z!==previous.z)&&(t-commit>=33||next.gait==='idle')){commit=t;committed.current=next.position;walked.current.add(next.position);setP(next.position)}
   frame=requestAnimationFrame(loop)};
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',visibility);frame=requestAnimationFrame(loop);
  return()=>{clear();cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',visibility)}},[m,xr,online,active,c,hop]);
 // Hold to move; a quick tap still takes a short, deliberate step (about a quarter second of walking).
 // In a Community Circle the pad moves in L-06's shared 0.8 steps; elsewhere it is #19's hold-to-walk.
 const hold=(x:number,z:number)=>socialActive?{disabled:inputPaused,onClick:()=>step(x,z)}:({disabled:!!xr||inputPaused,onPointerDown:(e:ReactPointerEvent<HTMLButtonElement>)=>{if(!e.isPrimary||e.button!==0)return;try{e.currentTarget.setPointerCapture(e.pointerId)}catch{/* synthetic or already released pointer */}pad.current={x,z,since:performance.now()}},
  onPointerUp:()=>{const h=pad.current;if(h)h.until=Math.max(performance.now(),h.since+250)},
  onPointerCancel:()=>{pad.current=null},onLostPointerCapture:()=>{if(pad.current?.until===undefined)pad.current=null},onContextMenu:(e:ReactMouseEvent)=>e.preventDefault(),
  onClick:(e:ReactMouseEvent)=>{if(e.detail===0)step(x,z)}});
 const toggleRun=()=>{runRef.current=!runRef.current;setRunning(runRef.current)};
 // One guide for the whole village: every "Guide me" and "Walk to" walks the explorer through the same locomotion.
 const stopGuide=()=>{guide.current=[];setGuiding(false)};
 const guideTo=(to:Point&{label?:string})=>{if(isWorldInputPaused())return;const path=planPath(m,loco.current.position,to);guide.current=path;setGuiding(path.length>0);setGuideNote(path.length?'Walking to '+(to.label??'your destination')+'…':'No clear path to '+(to.label??'there')+' from here. Walk closer and try again.');if(path.length)document.querySelector('canvas')?.scrollIntoView({behavior:c.reduced?'instant':'smooth',block:'center'})};
 const seat=nearestSeat(m,p);
 // Every named place in the village, for the "Walk to" picker: districts, portals and rest spots.
 const places=useMemo(()=>{const seen=new Set<string>(),list:{label:string;x:number;z:number}[]=[];const add=(label:string,x:number,z:number)=>{if(!seen.has(label)){seen.add(label);list.push({label,x,z})}};
  for(const d of m.districts??[])add(d.label,d.x,d.z);for(const a of m.portals)add(a.title,a.x,a.z);
  for(const r of m.seats??[]){const l=r.label.replace(/^(the|a) /,'');add(l[0].toUpperCase()+l.slice(1),r.x,r.z)}return list},[m]);
 const [placeIndex,setPlaceIndex]=useState(()=>Math.max(0,places.findIndex(place=>place.label===resume?.place)));
 const visitVillage=()=>{
  if(isWorldInputPaused())return;
  const {x,z}=loco.current.position;
  try{
   sessionStorage.setItem(visitKey,JSON.stringify({world:m.id,x,z,yaw:c.yaw,place:places[placeIndex]?.label??'',time:Date.now()}));
  }catch{setGuideNote('Tab storage is unavailable. Stay here to keep your position.');return}
  navigate('/worlds/village?from=sanctuary');
 };
 const restAt=(s:NonNullable<typeof seat>)=>{if(isWorldInputPaused())return;loco.current=restingLocomotion({x:s.x,z:s.z});committed.current={x:s.x,z:s.z};setP({x:s.x,z:s.z});shownGesture.cancel();setPose(s.action)};
 const gesture=(g:'Wave'|'HeartGreeting')=>{if(socialActive)world.gesture(g);setPose(null);shownGesture.ask(g)};
 const step=(dx:number,dz:number)=>{if(!xr&&!isWorldInputPaused())setP(v=>move(v,dx*.8,dz*.8))};
 const sheets={
  circle:<><section aria-label="Community Circle gathering" className="rounded-xl border p-4 space-y-2"><h2 className="font-semibold">Community Circle gathering</h2>{!xr&&!inside&&<Button variant="outline" disabled={inputPaused} onClick={()=>{stopGuide();if(isWorldInputPaused())return;setP({x:0,z:8});setSelectedPeer(null)}}>Meet travelers at the Community Circle</Button>}{!session&&<Link className="underline" to="/sign-in?next=/sanctuary">Sign in with Playground</Link>}{betaAvailable&&!xr&&!socialActive&&<Button disabled={inputPaused} onClick={()=>{if(isWorldInputPaused())return;setP({x:0,z:8});setSelectedPeer(null);setSocial(true);setOnline(true)}}>Join the online gathering</Button>}{online&&socialActive&&<div className="space-y-1"><p role="status" aria-label="Sanctuary online status">{world.status}</p>{world.connected&&<><p aria-label="Confirmed sanctuary position">{world.position.x.toFixed(2)}, {world.position.z.toFixed(2)}</p><ul aria-label="Sanctuary gathering travelers">{world.peers.filter(peer=>inBetaGathering(fromGatheringRoom(peer))&&canWalk(m,fromGatheringRoom(peer))).map(peer=><li key={peer.id}>{peer.name} · position {peer.x.toFixed(2)}, {peer.z.toFixed(2)}</li>)}</ul></>}</div>}<p className="text-sm">Walk to the circle to join a same-browser preview in two tabs. Leaving its local boundary or starting XR ends presence. No real location, face or account profile is shared. Approved members may enter the central gathering directly. Private beta is limited to the clear central 3 × 3 m gathering square. Solo exploration remains available elsewhere.</p>{inside&&!xr?<WorldSocialPanel world={{...world,onlineAvailable:betaAvailable&&world.onlineAvailable}} social={socialActive} online={online} setSocial={v=>{setSocial(v);if(!v)setOnline(false)}} setOnline={v=>{if(v&&betaAvailable&&!isWorldInputPaused()){setP({x:0,z:8});setOnline(true)}else if(!v)setOnline(false)}} position={online&&world.connected?world.position:roomPosition} portals={[]} onDiscover={()=>{}} selected={selectedPeer} onSelect={setSelectedPeer}/>:<p className="text-sm text-muted-foreground">Gathering preview available near the Community Circle.</p>}</section></>,
  journey:<>
 <p className="text-[12px] uppercase tracking-widest text-muted-foreground">Lemuria Life · World 01 · concept preview</p><h1 className="text-3xl font-bold">Lemurian Sanctuary</h1><p>A quiet place to reconnect with land, water and one another. Original textured concept geometry, not a surveyed development. Private online gathering requires an approved account and room membership.</p>
 {!xr&&districts.length>0&&<section aria-labelledby="village-journey" className="rounded-2xl border border-emerald-700/50 bg-card p-4 space-y-2"><div className="flex flex-wrap items-center justify-between gap-2"><h2 id="village-journey" className="font-semibold">Journey · Discovery</h2><span className="text-sm tabular-nums" aria-label="Village districts visited">{districtsSeen.length}/4 districts</span></div><p className="text-sm text-muted-foreground">Walk the four village districts. Use WASD, the arrows, or let the guide walk you along the paths.</p><div className="flex flex-wrap gap-2">{districts.filter(d=>(villageDistricts as readonly string[]).includes(d.id)).map(d=><Button key={d.id} size="sm" variant={districtsSeen.includes(d.id)?'outline':'default'} disabled={inputPaused||guiding} onClick={()=>guideTo(d)}>{districtsSeen.includes(d.id)?'✓ ':''}Guide me to {d.label}</Button>)}</div><p role="status" className="text-sm" aria-label="Village guide status">{guideNote}</p>{districtsSeen.length===4&&<p className="text-sm font-medium">All four districts discovered. Continue your journey at the World Portal.</p>}<Link className="inline-block rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground" to="/portal">Return to the World Portal</Link><p className="text-xs text-muted-foreground">Practice exploration saved in this browser. Concept village, not a surveyed site.</p></section>}
 {!xr&&districts.length>0&&<><VillageStewardship storageAvailable={storageAvailable} completed={completed} advance={advance} destination={destination} position={p}/></>}{!xr&&<GardenDiscovery/>}<EvolutionPanel data={progress}/></>,
  village:<>{!xr&&districts.length>0&&<><VillageGuide selected={pinned?.id} onSelect={pinDistrict} bounds={m.bounds} districts={districts} position={p} objective={destination?.id}/></>}</>,
  comfort:<>{active?<section aria-label="Explore settings" className="rounded-xl border p-4 grid gap-3 text-sm"><h2 className="font-semibold">Explore settings</h2><label>Keys <select className="bg-background" defaultValue={c.layout} onChange={e=>{heldKeys.current.clear();c.layout=e.target.value}}><option value="wasd">WASD</option><option value="zqsd">ZQSD</option><option value="ijkl">IJKL</option></select></label><label>Turn speed <input type="range" min=".3" max="2" step=".1" defaultValue={c.sensitivity} onChange={e=>c.sensitivity=Number(e.target.value)}/></label><label><input type="checkbox" defaultChecked={c.reduced} onChange={e=>c.reduced=e.target.checked}/> Reduced motion</label><span>Drag to look · Q/E turn (J/E for ZQSD) · Space jumps · Controller sticks move and turn, A jumps, L3 runs</span></section>:<p className="text-sm">Switch on Explore controls for first person, jumping, crouching and look settings.</p>}<XRComfortControls comfort={comfort} onChange={setComfort} disabled={xr==='immersive-vr'}/></>,
  links:<><div role="status" className="rounded-xl border p-4">{near?<><h2 className="font-semibold">{near.title}</h2><Link className="underline" to={'/missions?category='+encodeURIComponent(near.category)}>Explore related missions</Link></>:<p>Follow the paths to a gold portal marker.</p>}</div>
 <div className="grid gap-2 sm:grid-cols-2">{m.portals.map(a=><Link key={a.id} className="rounded-xl border p-3 underline" to={'/missions?category='+encodeURIComponent(a.category)}>{a.title} · missions</Link>)}</div><p className="text-sm">Exploration is local practice only; no verified XP, LEMU, or physical access is granted. The Community Circle supports an opt-in same-browser gathering preview. Private online gathering is available only when authorized beta configuration and room access are enabled.</p><div className="flex gap-4 flex-wrap"><Link className="underline" to="/avatar">Customize Higher Self</Link><Link className="underline" to="/world-portal">Return to social World Portal</Link><Link className="underline" to="/worlds">All worlds</Link><Link className="underline" to="/worlds/black-mountain">Black Mountain twin (proposal)</Link><Link className="underline" to="/worlds/residences">Founders Collection</Link><Link className="underline" to="/community">Lemuria community</Link><Away className="underline" href={playgroundHome+'/asset-studio'}>Editable sanctuary kit</Away><Link className="underline" to="/spatial">Original practice world</Link></div></>,
 };
 // The one game menu (?menu=new): what stays on the screen, and every panel of this page as a row of the menu.
 const menu=useWorldSide(sanctuarySide({m,places,districts,seen:districtsSeen,destination,at:displayed,c,explore:active,overview,guiding,note:guideNote,running,seat,near,sheets,social:socialActive,
  view:i=>{setOverview(i===2);if(i<2){c.first=i===1;setExplore(true)}},guideTo,stopGuide,rest:()=>{if(seat)restAt(seat)},gesture,meditate:()=>setPose('Meditation'),hop,toggleRun,crouch:()=>{c.crouch=!c.crouch},home:()=>{if(isWorldInputPaused())return;setSocial(false);setOnline(false);setP(m.spawn)},buildings:visitVillage,xr:()=>setSheet('xr'),keys:()=>heldKeys.current.clear()}));
 useEffect(()=>{if(!menu)return;setExplore(true);setSheet(params.has('district')||hash!=='#sanctuary-xr'?null:'xr')},[!!menu]);// eslint-disable-line react-hooks/exhaustive-deps -- once, when the menu takes over
 return <main data-world-input={inputPaused?'paused':'ready'} className="sanctuary-world">
 <div ref={sceneHost} tabIndex={-1} {...viewGestures} style={{touchAction:active?'none':undefined}} className="sanctuary-view"><SceneBoundary key={sceneAttempt} onRetry={retryScene}><Canvas shadows={!xr&&!narrowScreen} frameloop={xr||sceneVisible&&!resting?'always':'never'} dpr={narrowScreen?1:[1,1.5]} camera={{position:[4.5,5.8,35],fov:55,near:.2,far:180}} gl={{antialias:true,alpha:true}} onCreated={({gl})=>setRenderer(gl)}><SteadyClock/>{xr!=='immersive-ar'&&<><color attach="background" args={[sky.horizon]}/><fog attach="fog" args={[sky.horizon,50,125]}/></>}{!xr&&<WorldAtmosphere id="lemurian-sanctuary" light="day" battery={narrowScreen}/>}<hemisphereLight args={[m.lighting.hemisphere.sky,m.lighting.hemisphere.ground,m.lighting.hemisphere.intensity]}/>{xr?<directionalLight position={m.lighting.sun.position} intensity={m.lighting.sun.intensity}/>:<SunShadow p={displayed} m={m}/>}<Suspense fallback={null}>{xr?<SanctuaryXRStage mode={xr} manifest={m} initialPosition={p} resetPlacement={placementReset} onTrackingStatus={setTrackingStatus} onTeleport={setP} comfort={comfort} arScale={arScale} yaw={yaw} ruler targets={portalTargets} onInteract={id=>{const portal=m.portals.find(a=>'portal:'+a.id===id);if(!portal)return;setVisited(v=>v.includes(portal.id)?v:[...v,portal.id]);setTrackingStatus('Portal discovered: '+portal.title+'. Exit immersive mode to open its missions.')}} onGesture={g=>{const next=applyGesture({scale:arScale,yaw},g,.008,.035);setARScale(next.scale);setYaw(Math.round(next.yaw))}}><Landscape/>{xr==='immersive-ar'&&<group position={[m.spawn.x,.07,m.spawn.z]}><Character appearance={value} position={{x:p.x-m.spawn.x,z:p.z-m.spawn.z}} animated explorer={found} evolution={progress?.verifiedXp??0}/></group>}</SanctuaryXRStage>:<><Landscape hidden={roofCut}/>
 {m.portals.map(a=><group key={a.id} position={[a.x,.12,a.z]}><mesh rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.65,.82,32]}/><meshBasicMaterial color="#d4ae66" toneMapped={false}/></mesh><mesh position={[0,.6,0]}><sphereGeometry args={[.11,10,8]}/><meshBasicMaterial color="#b2f0d0"/></mesh></group>)}
 {destination&&<group position={[destination.x,.09,destination.z]}><mesh rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.78,1,32]}/><meshBasicMaterial color="#3deaa0" toneMapped={false}/></mesh><mesh position={[0,1.45,0]}><octahedronGeometry args={[.24]}/><meshBasicMaterial color="#3deaa0" toneMapped={false}/></mesh></group>}
 {pinned&&<group position={[pinned.x,.11,pinned.z]}><mesh rotation={[-Math.PI/2,0,0]}><ringGeometry args={[1.07,1.23,32]}/><meshBasicMaterial color="#ffc96a" toneMapped={false}/></mesh><mesh position={[0,2.1,0]}><octahedronGeometry args={[.21]}/><meshBasicMaterial color="#ffc96a" toneMapped={false}/></mesh></group>}
 {orchard&&completed>=plantingStage&&<group position={[orchard.x,.1,orchard.z]} scale={completed===villageTasks.length?1.35:1}><mesh position={[0,.26,0]}><cylinderGeometry args={[.035,.05,.52,8]}/><meshStandardMaterial color="#604932"/></mesh><mesh position={[0,.57,0]}><icosahedronGeometry args={[.28,1]}/><meshStandardMaterial color="#40884a"/></mesh></group>}
 <group position={[m.spawn.x,.07,m.spawn.z]}><ExplorerBody c={active?c:null}><CastShadows><Character bend={active&&!pose?()=>bend(c,performance.now()):undefined} controlledInput onRenderedPosition={q=>{renderedPosition.current={x:q.x+m.spawn.x,z:q.z+m.spawn.z};const next=shownGesture.frame(pose,performance.now());if(next!==undefined)setPose(next)}} appearance={value} position={{x:displayed.x-m.spawn.x,z:displayed.z-m.spawn.z}} animated sprint={gait==='run'} worldAction={pose??myAction} explorer={found} evolution={progress?.verifiedXp??0}/></CastShadows></ExplorerBody></group>
 {socialActive&&world.peers.filter(peer=>(!online||inBetaGathering(fromGatheringRoom(peer)))&&canWalk(m,fromGatheringRoom(peer))).map(peer=><RemoteTraveler key={peer.id} target={fromGatheringRoom(peer)}><RemoteFigure peer={peer} selected={selectedPeer===peer.id} line={lastLineFrom(world.lines as readonly {from?:string;text:string;at:number}[],peer.id)}/><Html position={[0,2.2,0]} center><button type="button" aria-label={'Select '+peer.name+' in Sanctuary'} aria-pressed={selectedPeer===peer.id} onPointerDown={e=>e.stopPropagation()} onClick={()=>{setSelectedPeer(peer.id);if(menu)menu.menu.current?.show('journey','people','circle');else setSheet('circle')}} className={'min-h-11 whitespace-nowrap rounded-xl border px-2 py-1 text-xs font-medium focus-visible:ring-2 focus-visible:ring-ring '+(selectedPeer===peer.id?'border-[#e6d4a1] bg-[#e6d4a1] text-[#173b32]':'border-[#8dd8cc] bg-[#133d35] text-white')+(peer.away?' opacity-70':'')}>{peer.name}{online?'':' · local'}{peer.away?' · away':''}</button></Html></RemoteTraveler>)}
 {overview?<OrbitControls target={[0,0,0]} minDistance={22} maxDistance={95} maxPolarAngle={Math.PI*.46}/>:active?<ExploreCamera c={c} p={displayed} m={m}/>:<Follow p={displayed} m={m}/>}</>}</Suspense></Canvas></SceneBoundary>
 {active&&!inputPaused&&<div className="sanctuary-sticks absolute bottom-3 inset-x-3 flex justify-between items-end pointer-events-none [&>*]:pointer-events-auto">
 <Stick label="Move" change={v=>c.move=v}/>
 <Button onClick={()=>{hop();sceneHost.current?.focus({preventScroll:true})}}>Jump</Button>
 <Stick label="Turn" change={v=>c.look=v}/>
 </div>}</div>
 <div className="sanctuary-controls" data-explore={active||undefined} data-hands={socialActive||xr?'':undefined}>
 {!xr&&<div className="sanctuary-actions flex flex-wrap items-center gap-2" role="group" aria-label="Village actions">{!socialActive&&!overview&&<><Button variant="outline" aria-pressed={explore} onClick={()=>{setExplore(!explore);if(!explore)setSheet(null);sceneHost.current?.focus({preventScroll:true})}}>Explore controls</Button>{active&&<><label><input type="checkbox" defaultChecked={c.first} onChange={e=>c.first=e.target.checked}/> First person</label><label><input type="checkbox" defaultChecked={c.crouch} onChange={e=>c.crouch=e.target.checked}/> Crouch</label><Button variant="outline" disabled={inputPaused} onClick={visitVillage}>Visit village buildings</Button><Button variant="outline" onClick={()=>{c.yaw=0;c.pitch=0}}>Reset view</Button></>}</>}{destination&&<Button variant="outline" aria-pressed={guiding} onClick={()=>guiding?stopGuide():guideTo(destination)}>{guiding?'Stop the guide':'Guide me to '+destination.label}</Button>}{seat&&<Button onClick={()=>restAt(seat)}>{seat.action==='Sit'?'Sit at '+seat.label:'Meditate at '+seat.label}</Button>}<label className="flex items-center gap-2 text-sm">Walk to<select className="h-10 rounded-md border bg-background px-2" value={placeIndex} onChange={e=>setPlaceIndex(Number(e.target.value))}>{places.map((pl,i)=><option key={pl.label} value={i}>{pl.label}</option>)}</select></label><Button variant="outline" onClick={()=>guiding?stopGuide():places[placeIndex]&&guideTo(places[placeIndex])}>{guiding?'Stop':'Go'}</Button><Button variant="outline" onClick={()=>gesture('Wave')}>Wave</Button><Button variant="outline" onClick={()=>gesture('HeartGreeting')}>Heart greeting</Button></div>}<div className="sanctuary-walk flex flex-wrap items-center justify-between gap-3"><div className="sanctuary-you"><p className="font-semibold">{value.name||'Your explorer'}</p><p className="text-sm text-muted-foreground">{active?'Selected layout or arrow keys':'WASD / arrow keys'} (hold Shift to run), hold the directions, or let the guide walk you.</p><p className="text-xs text-muted-foreground" aria-live="polite" data-testid="explorer-gait">{gait==="idle"?(pose==="Sit"?"Sitting":pose==="Meditation"?"Meditating":"Standing"):gait==="run"?"Running":"Walking"}</p><p className="text-sm">Portals discovered: {visited.length} / {m.portals.length}</p></div><div className="flex items-center gap-2"><div className="grid grid-cols-3 gap-1 touch-none select-none"><span/><Button className="h-12 w-12" aria-label="Move north" {...hold(0,-1)}>↑</Button><span/><Button className="h-12 w-12" aria-label="Move west" {...hold(-1,0)}>←</Button><Button className="h-12 w-12" aria-label="Move south" {...hold(0,1)}>↓</Button><Button className="h-12 w-12" aria-label="Move east" {...hold(1,0)}>→</Button></div><Button className="h-12" variant={running?"default":"outline"} aria-pressed={running} onClick={toggleRun}>Run</Button></div><div className="flex gap-2"><Button variant="outline" onClick={()=>setOverview(v=>!v)}>{overview?'Follow explorer':'Orbit view'}</Button><Button variant="outline" disabled={inputPaused} onClick={()=>{if(isWorldInputPaused())return;setSocial(false);setOnline(false);setP(m.spawn)}}>Return to arrival</Button></div></div></div>
 <nav className="sanctuary-tabs" aria-label="Sanctuary panels">{SHEETS.map(([id,label])=><button key={id} type="button" aria-expanded={sheet===id} aria-controls={'sheet-'+id} onClick={()=>setSheet(v=>v===id?null:id)}>{label}</button>)}</nav>
 <aside className="sanctuary-sheets" role={menu?'dialog':undefined} aria-label={menu?'AR and VR':undefined} hidden={menu?sheet!=='xr'&&!xr:!sheet&&!xr} onKeyDown={e=>{if(e.key==='Escape'&&!xr){e.preventDefault();setSheet(null)}}}><button type="button" className="sanctuary-close" aria-label="Close this panel" onClick={()=>setSheet(null)}>×</button>
 <div id="sheet-circle" hidden={sheet!=='circle'}>{!menu&&sheets.circle}</div>
 <div id="sheet-journey" hidden={sheet!=='journey'}>{!menu&&sheets.journey}</div>
 <div id="sheet-village" hidden={sheet!=='village'}>{!menu&&sheets.village}</div>
 <div id="sheet-comfort" hidden={sheet!=='comfort'}>{!menu&&sheets.comfort}</div>
 <div id="sheet-xr" hidden={sheet!=='xr'&&!xr}><div ref={setOverlay} id="sanctuary-xr" className="xr-overlay-root rounded-xl border p-3 space-y-2 bg-background text-foreground">{xr&&<p role="status" aria-label="Immersive tracking status" className="text-sm">{trackingStatus}</p>}{xr==='immersive-ar'&&<div className="flex flex-wrap gap-2"><Button variant="outline" onClick={()=>setPlacementReset(v=>v+1)}>Clear AR placement</Button><Button variant="outline" onClick={()=>void renderer?.xr.getSession()?.end().catch(()=>{})}>Exit AR</Button></div>}<label className="block text-sm">AR scale 1:{Math.round(1/arScale)} · model width {(104*arScale).toFixed(2)} m<input className="block w-full" type="range" aria-label="AR model scale" min={.008} max={.035} step={.001} value={arScale} onChange={e=>setARScale(Number(e.target.value))}/></label><label className="block text-sm">AR rotation {yaw}°<input className="block w-full" type="range" aria-label="AR model rotation" min={-180} max={180} step={1} value={yaw} onChange={e=>setYaw(Number(e.target.value))}/></label><p className="text-xs">Gold bar represents one physical meter (ticks every 10 cm) in tracked space, not a certified measurement. Your explorer stands in the miniature at the same scale as the buildings. Pinch to scale and twist to rotate on phones. Overlay availability varies.</p><WorldXR renderer={online?null:renderer} onMode={mode=>{setXR(mode);setTrackingStatus('');if(mode){setSocial(false);setOnline(false);setSelectedPeer(null)}}} placement overlay={overlay}/><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={!!xr||exporting} onClick={()=>void exportTabletop()}>Export tabletop GLB</Button><Button asChild variant="outline"><a href={sanctuaryRoot+'sanctuary.glb'} download>Download full-scale GLB</a></Button><Button asChild variant="outline"><Link to="/world-builder">Edit modular assets</Link></Button></div><p role="status" className="text-xs">{exportStatus}</p></div>
 {!xr&&<SanctuaryQuickLook scale={arScale} yaw={yaw}/>}<p className="text-xs text-muted-foreground">Stay stationary in a safe, permitted space away from roads and bystanders. Never use while driving. AR: point at a level surface, then tap or select to place or reposition the miniature. VR: point a controller at the ground and select to teleport. Stay seated or within your safe boundary. No camera recording, location request or shared AR anchor. Online presence is disabled during immersive XR.</p></div>
 <div id="sheet-links" hidden={sheet!=='links'}>{!menu&&sheets.links}</div></aside></main>
}
export default function SanctuaryJourney(){const {manifest,error,retry}=useSanctuaryManifest();const {session}=useIdentity();return manifest?<Journey key={session?.user.id??'guest'} m={manifest}/>:<main><PageHeader/><section className="pt-24 px-4 space-y-3"><p role={error?'alert':'status'}>{error?'Sanctuary unavailable.':'Loading sanctuary…'}</p>{error&&<Button variant="outline" onClick={retry}>Retry loading Sanctuary</Button>}<Link className="block underline" to="/worlds">See all worlds</Link></section></main>}
