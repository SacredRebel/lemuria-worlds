// Living Earth: one continuous, playable landscape on the recorded ground of the Black Mountain proposal, with the
// village's walk-in buildings, a regenerative garden, a personal sanctuary, a small simulated community and the Genesis missions. The design is in
// docs/design/LIVING-EARTH.md. Everything is practice on this device: no XP, tokens, land access or verified impact.
import {startScale} from '../../shared/spatial/screen-pixels';
import {fill,Ico} from '../../game/new-menu/look';
import {BEST,HAND,HandBar} from './HandBar';
import {advanceDelivery,available,communityAction,freshCommunity,greeting,meet as meetResident,recordHarvest,routeKey,type CommunityAction,type Community} from './kit/community.mjs';
import {createPopulation,onRoute,type Route} from './kit/district-life.mjs';
import {CommunityCourier} from './kit/CommunityCourier';
import {farmReach,beginWork} from './kit/farm-work';
import {kitchenStation} from './kit/kitchen-stations';
import {SteadyClock} from '../../shared/spatial/SteadyClock';
import {Component,lazy,memo,Suspense,useCallback,useContext,useEffect,useLayoutEffect,useMemo,useRef,useState,type ComponentProps,type MutableRefObject,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {Canvas,useThree} from '@react-three/fiber';
import {Vector3,type WebGLRenderer} from 'three';
import {Link,useLocation,useSearchParams} from 'react-router-dom';
import {Redo2,Undo2,Hand,X} from 'lucide-react';
import {useHigherSelf} from '../../avatar-pack/useHigherSelf';
import type {HigherSelf} from '../../avatar-pack/higher-self';
import {recordVisit,roomInsight,updatePlaceProgress} from '../../game/place-interactions';
import {ago,bearing,cardinal,writeStart} from '../../game/start-game';
import {onlineStatusText} from '../../multiplayer/online-gate';
import {useLive,useLiveState} from '../../multiplayer/live/LiveProvider';
import type {Live} from '../../multiplayer/live/live';
import {ACTIVITIES,EARTH,progress as liveProgress,stepDone as liveStepDone,stepHere} from '../../multiplayer/live/places';
import type {Act} from '../../multiplayer/live/protocol';
import {RemotePlayers} from '../../multiplayer/live/RemotePlayers';
import {useIdentity} from '../../plugs/identity';
import {backend} from '../../shared/client';
import {WorldXR,type WorldXRMode} from '../../shared/spatial/WorldXR';
import type {ComfortSettings} from '../../shared/spatial/xr-comfort';
import {XRComfortControls,useComfortSettings} from '../../shared/spatial/XRComfortControls';
import {useWorldInput} from '../../plugs/world-input';
import {WorldRest} from '../../game/world-rest';
import {getOff,getOn} from './kit/ride';
import {WalkStick} from '../../game/WalkStick';
import {WorldCanvasBoundary} from '../seven-worlds/WorldCanvasBoundary';
import {EarthMap,type Pin} from './EarthMap';
import {accountSaveLine,useAccountSave,useStartGuard} from '../../plugs/account-save';
import {addMarks,dropMarks,marksOf} from './account';
import {advice,balanced,catchUp,choose,shareIn,workOn,WORKS,type ChoiceId,type Choices,type WorkId} from './civic';
import {CivicThings} from './CivicThings';
import {commonsSolids,workSolids} from './civic-models';
import {people} from '../../avatar-pack/people';
import {hourOf,SUN_SECONDS} from './climate';
import {Community as CommunitySheet} from './Community';
import {browserTransport,farmOn,PARTS,Session,type Peer,type SharedBed,type SharedPatch} from './coop';
import {bedSpots,DAY_SECONDS,gather,nextDay,refill,ripe,share,soilLine,SPECIES,isSpecies,species,tick,TOOLS,work,type SpeciesId,type Tool} from './garden';
import {FIRST_STEPS,GUIDE_LABEL,GUIDE_NOTE,guideLine,ideas,nextLesson,type Topic} from './guide';
import {tipTeller} from './patience';
import {nextToast,type Toast} from './toast';
import {ACTIONS,actionFor,HELD,keyName,keysFrom,PAD_HELP,rebind,type Action} from './input';
import {ON_FOOT,standBy} from './arrive';
import {AREA_REACH,degrees,findTarget,inGarden,inPlot,noteTopics,whereIs,type Target} from './interact';
import {filmingAllowed} from './film-hook';
import {allowFullPictures} from '../../avatar-pack/full-pictures';
import {type Detail,LandView,LIGHT,RICH,ULTRA} from './Land';
import {Adaptive} from './render/Adaptive';
import {Daylight,newSun} from './render/Daylight';
import {drawnProfile,type Profile,type ProfileId} from './render/profiles';
import {off} from './render/parts';
import {Look} from './kit/Look';
import {Light} from './kit/Light';
import {emitKit,kitSound} from './kit/events';
import {autoQuality,setQuality} from './kit/quality';
import {Cinema} from './Cinema';
import {eligible,type SeedStage} from './seed-tomorrow.mjs';
import {SeedFieldPath} from './SeedFieldPath';
import {CAMPAIGN,CHAPTERS,current,doneCount,MISSIONS,missionDone,nextStep,QUESTION,record,skill,stepCount,stepDone,takeWish,THEMES,type Chapter,type Doing} from './missions';
import {lampsOn,railSolids} from './ways';
import {WaysView} from './WaysView';
import {MasterplanView,planSolids,useExplorers} from './masterplan/MasterplanView';
import {CraftView} from './craft/CraftView';
import {craftSolids} from './craft/site';
import {PlanSheet} from './masterplan/PlanSheet';
import {standing,type Solid} from './movement';
import {Play,type Report,type Sim,type Tuning} from './Play';
import type {KitMove} from '../../avatar-pack/motion-kit';
import {useAsMade} from '../../avatar-pack/old-walker';
import type {XRWords} from './XRPlay';
// The walker on the movement kit (src/movement), with camera-controls for the views. Loaded
// lazily; Play stands in while it loads, and on ?walker=classic. ?walker=old brings back the one from before (ecctrl on Rapier).
// Whoever chose "As this world was made" walks with that one too; they change places where the player stands.
const NewPlay=lazy(()=>import('./KitPlay')),OldPlay=lazy(()=>import('./OldKitPlay'));
const KitPlay=(q:ComponentProps<typeof NewPlay>)=>useAsMade()?<OldPlay {...q}/>:<NewPlay {...q}/>;
// The player in a headset: loaded when a VR session starts, in place of the walkers above.
const XRPlay=lazy(()=>import('./XRPlay'));
const Life=lazy(()=>import('./kit/Life'));// villagers and animals near the village (kit/Life.tsx)
const Sound=lazy(()=>import('./kit/Sound'));const ConceptWorlds=lazy(()=>import('./ConceptWorlds'));
const classicWalker=()=>typeof location!=='undefined'&&new URLSearchParams(location.search).get('walker')==='classic';
class KitGuard extends Component<{fallback:ReactNode;children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return{failed:true}}
 componentDidCatch(e:unknown){console.warn('The kit walker could not start; the classic walker carries on.',e)}
 render(){return this.state.failed?this.props.fallback:this.props.children}
}
import {useTale,type TaleGame} from './tale/useTale';
import {DestinationGuide,isSpeech,sheetIcon,sheetTitle,shownPlaces,TalePack,TaleSheetView} from './tale/TalePanels';
import {standing as whereAll,TalePeople} from './tale/TalePeople';
import {person} from './tale/places';
import {TaleThings} from './tale/TaleThings';
import {taleSolids} from './tale/models';
import {COMMONS,PEOPLE,SITES} from './tale/places';
import {ArrivalThings,type Ripple} from './tale/ArrivalThings';
import {Discoveries} from './tale/ArrivalPanels';
import {CAMPUS,hallAt,SIGHTS} from './tale/arrival';
import {countOf as taleCount,leading,nextOf as taleNext,QUESTS,questsDone} from './tale/quests';
import {finished as linesDone} from './tale/tale';
import {usePadMenu} from './tale/pad-menu';
import {ACCENTS,centre,cleanName,freshPlot,GROUNDS,isPiece,did as keepPast,fromCode,noPast,piece,PIECES,place,remove,shareCode,step as stepPlot,type Item,type PieceId,type Plot} from './plot';
import {wearChosen,tellChosen} from './same';
import {exportEarth,freshEarth,importEarth,keepCheckpoint,opened as openedPiece,readCheckpoints,readEarth,writeEarth,type Comfort,type Earth} from './save';
import {Channels,plantSolid,siteOf,type Plant} from './scatter';
import {loadGround,toWorld,type Ground} from './terrain';
import {GardenView,Goal,Markers,Meet,PeerView,PlotView,SharedBeds} from './Things';
import {Village} from './Buildings';
import {Rain,Sky} from './Sky';
import {Wildlife} from './Wildlife.tsx';
import {Waters} from './Water.tsx';
import {Farm} from './nature/Farm';
import {ACT_NAMES,cropsOf,crop as cropOf,farmSite,PLOT_NAMES,SPOTS,spotOf,stepFarm,workFarm,type Act as PlotAct,type Patch,type PlotId,type Suit} from './nature/plots';
import {suits} from './nature/ecology';
import {sharedSky} from './nature/shared-sky';
import {isTree,SPECIES_OF} from './nature/species';
import {litterAt} from './nature/floor';
const FieldLab=lazy(()=>import('./nature/FieldLab').then(m=>({default:m.FieldLab})));
import {depthAt,toShore} from './water';
import {FISH,type FishId} from './fish';
import {LIGHT_LIFE,RICH_LIFE,WILDLIFE,type Animal,type AnimalId} from './wildlife';
import {climateAt,type Climate} from './climate';
import {useAir} from './air';
import {areaAt,createSoundscape} from './sound';
import {nextView,VIEW_NAMES,VIEWS,type View} from './view';
import {outdoors,roomNameAt,type House} from './world-walk';
import {DOORS,callAt,doorFor,outOf} from '../skysea/tide-doors';
import {TideCard,TideDoorsView,TideJournal,useTides,type Tides} from './TideDoors';
import {isWorldGate,useWorldGates,WorldGatesView} from './WorldGates';
import {HereContext,askInGame,gleam,hearKey,slideIn,useDesk,useWorldSide} from '../../game/new-menu/side';
import {drawMini,earthSide,practise} from './EarthSide';
import './living-earth.css';

const LIVE_ACT:Record<Report['gait'],Act>={idle:'idle',crouch:'crouch',walk:'walk',jog:'run',sprint:'run',jump:'air',fall:'air',slide:'walk'};
type Sheet='vr'|'tale'|null;
/** Headsets that run this page in their own browser: smooth edges are worth it there, and the picture is drawn a little smaller. */
const HEADSET=typeof navigator!=='undefined'&&/OculusBrowser|Quest|PicoBrowser|VisionOS|AppleVision/i.test(navigator.userAgent);
/** Open dialogs a player can see. The VR panel stays in the page while it is closed (closing it for good would end the session). */
const dialogs=()=>[...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].filter(d=>!d.closest('[hidden]'));
const STATUS='Proposal: not surveyed, georeferenced, acquired or entitled';
const media=(q:string)=>{try{return window.matchMedia(q).matches}catch{return false}};
const start:Report={x:0,y:0,z:0,yaw:0,face:0,gait:'idle',speed:0,steep:0,house:null,room:null,interior:false,level:0,arrived:false,shown:'third',moved:0,turned:0,jumped:0,sprinted:0};

export default function LivingEarth(){
 const {session,loading}=useIdentity(),scope=session?.user.id??'guest';
 const [ground,setGround]=useState<Ground|null>(null),[failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0);
 useEffect(()=>{const c=new AbortController();setFailed(false);loadGround(c.signal).then(setGround,()=>{if(!c.signal.aborted)setFailed(true)});return()=>c.abort()},[attempt]);
 if(failed)return<main className="earth earth-wait"><div role="alert"><h2>The land did not load</h2><p>Check your connection and try again. Your saved game is safe on this device.</p><button type="button" onClick={()=>setAttempt(a=>a+1)}>Try again</button> <Link to="/worlds/village">Visit the village instead</Link></div></main>;
 if(!ground||loading)return<main className="earth earth-wait"><p role="status">Loading the land…</p></main>;
 // A change of account starts from that account's own save; nothing carries over.
 return<Game key={scope} scope={scope} ground={ground} signedIn={Boolean(session)}/>;
}

function Game({scope,ground,signedIn}:{scope:string;ground:Ground;signedIn:boolean}){
 const world=ground.world,{value:self}=useHigherSelf(),channels=useMemo(()=>new Channels(world.channels),[world]);
 const foodRoute=useMemo(()=>createPopulation(world).foodRoute,[world]);
 const [opened]=useState(()=>{try{return readEarth(localStorage,scope)}catch{return{earth:null,recovered:false,newer:false,damaged:false}}});
 const [earth,setEarth]=useState<Earth>(()=>wearChosen(opened.earth??freshEarth())),latest=useRef(earth);// `latest` leads and state follows: copying state back here could undo an action made during a render.
 const [playing,setPlaying]=useState(false),[sheet,setSheet]=useState<Sheet>(null),[view,setView]=useState<View>(earth.view),[report,setReport]=useState(start),[toast,setToast]=useState<Toast|null>(null);
 const [tool,setTool]=useState<Tool|null>(null),[seed,setSeed]=useState<SpeciesId>('clover'),[piecePick,setPiece]=useState<PieceId>('path'),[turn,setTurn]=useState<0|1|2|3>(0);
 const [saved,setSaved]=useState<boolean|null>(opened.earth?true:null),[landLate,setLandLate]=useState(false),[missing,setMissing]=useState(false),[houses,setHouses]=useState<House[]>([]),[directing,setDirecting]=useState(false),[crouched,setCrouch]=useState(false),[running,setRunning]=useState(false),[touch,setTouch]=useState(()=>media('(pointer: coarse)'));
 const [parts,setParts]=useState<string[]>([]),[past,setPast]=useState(noPast),account=useAccountSave(),[brought,setBrought]=useState(false),onAccount=signedIn&&account.state!=='off'&&account.state!=='unavailable';
 const [peers,setPeers]=useState<Peer[]>([]),[shared,setShared]=useState<SharedBed[]|null>(null),[sharedFarm,setSharedFarm]=useState<ReadonlyMap<number,SharedPatch>|null>(null),session=useRef<Session|null>(null);
 // In a live world the shared ground and beds come from the server; the player's own sanctuary waits untouched.
 const {live}=useLive();useLiveState(live);const liveWorld=live?.inside?live.snap.shared:null;
 const liveBeds=useMemo<SharedBed[]|null>(()=>liveWorld?sharedRow(liveWorld.beds):null,[liveWorld]),livePlot=useMemo(()=>liveWorld?{...freshPlot(),name:liveWorld.title,ground:'clover' as const,items:liveWorld.pieces.filter(q=>isPiece(q.piece)).map(q=>({piece:q.piece as PieceId,x:q.x,z:q.z,turn:q.turn}))}:null,[liveWorld]);
 // The regenerative plots: your own, or the ones a shared session works together on the shared sky's days.
 const [farmAct,setFarmAct]=useState<PlotAct|null>(null),[picks,setPicks]=useState<Record<PlotId,string>>({orchard:'olive',field:'fava',forest:'comfrey',herbs:'lavender',restore:'n-sage'});
 const suitOf=useMemo<Suit>(()=>{const site=farmSite(world,'restore'),known=new Map<string,number>();return(id,i)=>{const wild=cropOf(id).wild;if(!wild||!site)return 1;let v=known.get(id+i);if(v===undefined){const o=SPOTS.restore[i];known.set(id+i,v=.4+.6*Math.min(1,suits(wild,siteOf(ground,channels,site.x+o.x,site.z+o.z))*1.6))}return v}},[world,ground,channels]),suitNow=useRef(suitOf);suitNow.current=suitOf;
 const plot=livePlot??earth.plot,bedsShown=liveBeds??shared;
 const comfort=earth.comfort,reduced=comfort.reduced||media('(prefers-reduced-motion: reduce)'),desk=useDesk(),keys=useMemo(()=>keysFrom(earth.keys),[earth.keys]);
 // Low / High (saved as 'light' / 'rich'). Automatic is Low on phones, small or four-core machines and PCs without a graphics card,
 // and wherever High turns out too slow; a choice made by hand is always kept.
 const[tooSlow,setTooSlow]=useState(false),q=comfort.detail==='auto'?tooSlow?'low':autoQuality():comfort.detail==='light'?'low':'high',filmed=filmingAllowed(window.location);
 // In a headset the land is drawn twice, so it takes the light picture there, whatever is chosen for the screen. The glow and
 // soft shadows of High draw past the headset's own picture, so they step aside as soon as a session is asked for.
 const [xr,setXR]=useState<WorldXRMode|null>(null),[xrPending,setXRPending]=useState(false),[renderer,setRenderer]=useState<WebGLRenderer|null>(null),{comfort:xrComfort,setComfort:setXRComfort}=useComfortSettings(),immersive=xr!==null||xrPending;
 const drawn=immersive?'low':q;setQuality(drawn);const id:ProfileId=immersive?'xr':filmed&&new URLSearchParams(window.location.search).get('profile')==='cinematic'?'cinematic':comfort.detail==='ultra'?'ultra':q==='low'?'mobile':'desktop',profile=drawnProfile(id),detail=drawn==='low'?LIGHT:id==='desktop'?RICH:ULTRA;
 // Fewer pixels when the machine falls behind (Adaptive). A new profile starts at full size again.
 const sharp=Math.min(window.devicePixelRatio||1,profile.dpr),[size,setSize]=useState({id:'',scale:1}),scale=size.id===id?size.scale:startScale(sharp,profile.floor),dpr=filmed?1:sharp*scale;

 // A new game opens facing the first building of the first mission.
 const home=useMemo(()=>{const at={x:14,z:-21},to=whereIs(MISSIONS[0].steps[0].where,world,at,[],channels)??at;return{...at,yaw:Math.atan2(at.x-to.x,at.z-to.z)}},[world,channels]);
 const sim=useRef<Sim>(null as unknown as Sim);
 if(!sim.current){const w=earth.where&&ground.inside(earth.where.x,earth.where.z)?earth.where:home;sim.current={walker:outdoors(standing(w.x,ground.far(w.x,w.z),w.z,w.yaw+Math.PI)),yaw:w.yaw,pitch:-.16,zoom:4.6,held:new Set(),sprintOn:false,crouch:false,jump:false,stick:{x:0,z:0},look:{x:0,y:0},free:null,fly:0,goto:{...w,yaw:w.yaw+Math.PI},arrived:false,padHeld:0,moved:0,turned:0,jumped:0,sprinted:0,shared:[]}}
 sim.current.shared=bedsShown?.map(b=>b.crop)??[];
 const pausedNow=!playing||sheet!==null;
 // The side menu's sound button mutes the Settings level and gives back the level it had.
 const here=useContext(HereContext),resting=useContext(WorldRest)&&!xr;// a menu is open over the world; in a headset the world goes on
 // The settings that are the same in every world: taken on after a menu, and told to the others when they change here.
 useEffect(()=>{if(resting)return;const e=wearChosen(latest.current);if(e!==latest.current){latest.current=e;setEarth(e)}},[resting]);
 const told=useRef(earth);useEffect(()=>{tellChosen(told.current,earth);told.current=earth},[earth]);
 const tuning=useRef<Tuning>(null as unknown as Tuning);tuning.current={view:playing?view:'flyover',sensitivity:comfort.sensitivity,invert:comfort.invert,reduced,indoorFirst:comfort.indoorFirst,hold:comfort.hold,paused:resting||(playing&&sheet!==null)};

 // ---- Things that stop the player ----
 const houseList=useRef<House[]>([]);houseList.current=houses;
 const plants=useRef<ReadonlyMap<string,Plant[]>>(new Map());
 const pieces=useMemo<Solid[]>(()=>{const o=world.grounds.sanctuary;return plot.items.flatMap(i=>{const r=piece(i.piece).solid;if(!r)return[];const c=centre(i);return[{x:o.x+c.x,z:o.z+c.z,r}]})},[plot.items,world]);
 const raised=parts.length||(missionDone(earth.progress,MISSIONS.find(m=>m.id==='many-hands')!)?PARTS:0),works=earth.civic.works;
 const civicSolids=useMemo<Solid[]>(()=>(world.civic??[]).flatMap(q=>(q.id==='commons'?commonsSolids(raised):workSolids(q.id as WorkId,works[q.id as WorkId]?.stage??0)).map(v=>({...toWorld(v,q),r:v.r}))),[world,works,raised]);
 const taleSolid=useMemo(()=>taleSolids(earth.tale),[earth.tale.pavilion]);// eslint-disable-line react-hooks/exhaustive-deps -- only the pavilion changes what stands
 const solids=useRef<(x:number,z:number)=>Solid[]>(()=>[]),placeSolids=useRef<Solid[]>([]),onPlaceSolids=useCallback((s:Solid[])=>{placeSolids.current=s},[]);
 const waySolids=useMemo<Solid[]>(()=>[...railSolids(ground.ways),...lampsOn(ground).map(l=>({x:l.x,z:l.z,r:.14})),...(world.ways?.botanical?[{x:world.ways.botanical.x,z:world.ways.botanical.z,r:.6}]:[])],[ground,world]);
 const plan=useMemo(()=>planSolids(ground),[ground]),craft=useMemo(()=>craftSolids(world),[world]);
 solids.current=(x,z)=>{const out:Solid[]=[...plan(x,z),...craft(x,z)];for(const p of plants.current.get(ground.key(x,z))??[])if(Math.abs(p.x-x)<3&&Math.abs(p.z-z)<3){const s=plantSolid(p);if(s)out.push(s)}
  const g=world.grounds.garden;if(Math.hypot(x-g.x,z-g.z)<16)out.push({x:g.x-10,z:g.z,r:.9},{x:g.x+10,z:g.z-3,r:1},{x:g.x+10,z:g.z+4,r:.8});
  for(const p of pieces)if(Math.abs(p.x-x)<3&&Math.abs(p.z-z)<3)out.push(p);for(const s of civicSolids)if(Math.abs(s.x-x)<3&&Math.abs(s.z-z)<3)out.push(s);for(const s of taleSolid)if(Math.abs(s.x-x)<3&&Math.abs(s.z-z)<3)out.push(s);for(const s of waySolids)if(Math.abs(s.x-x)<3&&Math.abs(s.z-z)<3)out.push(s);for(const s of placeSolids.current)if(Math.abs(s.x-x)<3&&Math.abs(s.z-z)<3)out.push(s);for(const h of houseList.current)if(Math.hypot(h.at.x-x,h.at.z-z)<30)out.push(...h.solids);return out};

 // ---- Saving ----
 // One tab at a time owns the save. A second tab can play, but never writes over the first.
 const [elsewhere,setElsewhere]=useState(false),owner=useRef(true);
 useEffect(()=>{if(!navigator.locks)return;let done=false,release=()=>{};void navigator.locks.request('lemuria-living-earth-save:'+scope,{ifAvailable:true},lock=>{if(done)return;owner.current=Boolean(lock);setElsewhere(!lock);if(lock)return new Promise<void>(r=>{release=r})}).catch(()=>{/* locks blocked: save as usual */});return()=>{done=true;release()}},[scope]);
 const dirty=useRef(false);
 const change=useCallback((f:(e:Earth)=>Earth)=>{latest.current=f(latest.current);dirty.current=true;setEarth(latest.current)},[]);
 // What comes after a finished mission: shown until the player picks the next thing to do.
 const [next,setNext]=useState<{done:string;learned:string;title:string|null;step:string|null;note?:string;story?:boolean}|null>(null);
 const say=useCallback((text:string,aside=false)=>{const now=performance.now();setToast(t=>nextToast(t,text,now,aside))},[]);
 // Travelling to a friend is not moving house: while a shared world is open, the player's own saved place waits.
 const stood=useRef<Earth['where']|null>(null),sharing=useRef(false);sharing.current=Boolean(live?.inside);
 const save=useCallback(()=>{
  if(opened.newer||!owner.current){setSaved(false);return}
  const b=sim.current.walker.body;if(sim.current.arrived&&!sharing.current)stood.current={x:Math.round(b.x*100)/100,z:Math.round(b.z*100)/100,yaw:Math.round(sim.current.yaw*1000)/1000};
  const e={...latest.current,where:stood.current??latest.current.where};
  let ok=false;try{ok=writeEarth(localStorage,scope,e)}catch{/* storage blocked */}setSaved(ok);dirty.current=!ok;
 },[scope,opened.newer]);
 useEffect(()=>{if(!playing)return;const t=window.setInterval(()=>save(),5000),hide=()=>{if(document.visibilityState==='hidden')save()};document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',save);return()=>{window.clearInterval(t);document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',save);save()}},[playing,save]);
 // Anything chosen in a menu is saved as soon as the menu closes.
 useEffect(()=>{if(playing&&!sheet&&!resting&&dirty.current&&sim.current.arrived)save()},[playing,sheet,resting,save]);

 // A garden day is a day for the whole community.
 const newDay=useCallback((e:Earth):Earth=>{const n=e.garden.day===e.civic.day?e:{...e,civic:catchUp(e.civic,e.garden)};return n.farm.day<n.garden.day?{...n,farm:stepFarm(n.farm,n.garden.day,suitNow.current)}:n},[]);
 const told2=useRef<TaleGame|null>(null);
 const did=useCallback((d:Doing)=>{
  told2.current?.send(d);
  const quiet=latest.current.tale.follow!=='genesis';// while the story leads, the Genesis missions still count but do not interrupt
  const r=record(latest.current.progress,d);if(r.progress===latest.current.progress)return;
  change(e=>({...e,progress:r.progress}));
  if(quiet){if(r.finished.length)say('Genesis mission complete: '+r.finished[0].title+'.')}else if(r.finished.length){const m=r.finished[0],n=current(r.progress,latest.current.followed),s=nextStep(r.progress,n);setNext({done:m.title,learned:m.learned,title:n?.title??null,step:s?.text??null})}else if(r.stepped.length)say('Done: '+r.stepped[0].step.text+'.');
  if(r.finished.length||(r.stepped.length&&!quiet)){const b=sim.current?.walker.body;if(b)emitKit({type:'reward',x:b.x,y:b.y,z:b.z,big:r.finished.length>0});const m=desk?.menu.current;if(m)gleam(m,reduced)}
  save();
 },[change,say,save]);

 // ---- The story ----
 const reward=(big:boolean)=>{const b=sim.current?.walker.body;if(b)emitKit({type:'reward',x:b.x,y:b.y,z:b.z,big});const m=desk?.menu.current;if(m)gleam(m,reduced)};
 const ripple=useRef<Ripple|null>(null),travelNow=useRef<(x:number,z:number,name:string,to?:{x:number;z:number})=>void>(()=>undefined),sat=useRef<string|null>(null),[seat,setSeat]=useState<string|null>(null);
 const tale=useTale({earth,latest,change,say,save,go:(x,z,name,to)=>travelNow.current(x,z,name,to),fly:()=>goViewNow.current('flyover'),rest:seat=>{sat.current=seat;session.current?.sit(seat);setSeat(seat)},pose:m=>{const k=sim.current.kitAct;sim.current.kitAct={act:m,actId:(k?.actId??0)+1}},beside:peers.filter(p=>seat!==null&&p.seat===seat).length,ripple:(x,z)=>{ripple.current={x,z,at:performance.now()}},show:on=>setSheet(on?'tale':null),stepped:reward,headset:xr!==null,volume:comfort.volume,
  finished:(q,note)=>{const e=latest.current,w={learned:e.learned,areas:e.areas,seen:e.seen,day:e.garden.day,hour:hourOf(e.seconds),garden:e.garden},n=e.tale.follow==='genesis'?null:leading(e.tale);reward(true);
   setNext({done:q.title,learned:q.learned,title:n?.title??null,step:taleNext(e.tale,w,n)?.text??null,note,story:true});save();if(owner.current&&!opened.newer)try{keepCheckpoint(localStorage,scope,q.title,{...e,where:stood.current??e.where})}catch{/* storage blocked */}}});
 told2.current=tale;const taleNow=useRef(tale);taleNow.current=tale;
 useEffect(()=>{if(sheet==='tale'||!tale.sheet)return;if(tale.sheet.kind==='intro')tale.put(t=>({...t,intro:true}));tale.setSheet(null)},[sheet,tale]);
 // The last evening: look at the circle, not at whatever was last looked at.
 const evening=tale.sheet?.kind==='evening';useEffect(()=>{if(!evening)return;const s=sim.current,b=s.walker.body;s.yaw=Math.atan2(b.x-COMMONS.x,b.z-COMMONS.z);s.pitch=-.5;s.zoom=8;return()=>{s.pitch=-.16;s.zoom=4.6}},[evening]);
 usePadMenu(playing&&sheet!==null&&sheet!=='vr',()=>setSheet(null));

 // Finished missions and building stages from another device; and a journey started over elsewhere.
 // Before the next paint, so the start card never offers a new game while a saved one is arriving.
 useLayoutEffect(()=>{if(!signedIn)return;if(account.state==='cleared-elsewhere'){change(dropMarks);save();return}
  const stored=readEarth(localStorage,scope).earth;if(!stored)return;const marked=addMarks(latest.current,marksOf(stored));
  // The account can answer after this page opened: a device that has never stood here then starts where the player left off.
  const w=!playing&&!latest.current.where&&stored.where&&ground.inside(stored.where.x,stored.where.z)?stored.where:null;
  if(w){sim.current.yaw=w.yaw;sim.current.walker=outdoors(standing(w.x,ground.far(w.x,w.z),w.z,w.yaw+Math.PI));sim.current.goto={...w,yaw:w.yaw+Math.PI};sim.current.arrived=false}
  if(w||marked!==latest.current){change(()=>w?{...marked,where:w}:marked);setBrought(true);say(w?'Your account brought your place and progress from another device.':'Your account brought finished quests, missions and buildings from another device.')}
 },[account.revision,account.state,signedIn,scope,change,save,say]);

 const tides=useTides({scope,revision:account.revision,at:report,walking:playing&&!sheet&&report.arrived&&!report.house&&view!=='free'&&view!=='flyover',live,tabs:shared!==null,calls:linesDone(earth.tale,'story')>0,say,save});
 const explorers=useExplorers({ground,at:report,walking:playing&&!sheet&&report.arrived&&!report.house&&view!=='free'&&view!=='flyover',save});
 const lyra=useWorldGates({scope,at:report,walking:playing&&!sheet&&report.arrived&&!report.house&&view!=='free'&&view!=='flyover',tabs:shared!==null,save});
 // ---- What the player does ----
 const sharedDay=shared===null?0:sharedSky(Date.now()).day,farmNow=useMemo<readonly Patch[]>(()=>sharedFarm?farmOn(sharedFarm,sharedDay,suitOf):earth.farm.patches,[sharedFarm,sharedDay,suitOf,earth.farm.patches]);
 const where={x:report.x,z:report.z},filming=view==='free'||view==='flyover';
 const job=playing&&!sheet&&report.arrived&&!filming&&!report.house&&liveWorld?stepHere(liveWorld,{place:EARTH,...where}):null;
 const found:Target|null=playing&&!sheet&&report.arrived&&view!=='flyover'?findTarget({world,at:where,yaw:report.face,garden:earth.garden,plot,tool,seed,piece:piecePick,turn,free:view==='free',indoors:Boolean(report.house),shared:bedsShown!==null,civic:earth.civic,frame:session.current?{parts,me:session.current.id,others:peers.length}:null,farm:{patches:farmNow,tank:shared===null?earth.farm.tank:1,act:farmAct,pick:k=>picks[spotOf(k).plot]}}):null;
 const story=playing&&!sheet&&report.arrived&&!filming?tale.target(where,report.house?.at.id??hallAt(world,where)?.id):null,firm=found&&!['read','photo'].includes(found.kind)&&!(found.kind==='work'&&/^(Finished|Planted)/.test(found.detail))?found:null;
 // A job at this spot comes first. Meeting up waits until nothing else is in reach and someone is really here.
 const offer:Target|null=job?{kind:'live',activity:job.activity.id,step:job.step.step,label:job.step.label,detail:job.activity.title+(job.step.together?' · both of you need to be here':' · simulation')}:null,company=job?.step.together?live!.snap.peers.some(q=>q.place===EARTH&&Math.hypot(q.x-where.x,q.z-where.z)<30):true;
 // An animal in reach, and the horse under the player. An animal in front of you is nearer than the wide ground of a work site.
 const mounted=Boolean(sim.current.ride),riding:Target|null=playing&&!sheet&&view!=='flyover'?{kind:'animal',act:'off',label:'Get off',detail:''}:null,by=playing&&!sheet&&report.arrived&&!filming?sim.current.animal:null,beast:Target|null=by?{kind:'animal',act:by.ride?'ride':'greet',label:by.ride?'Ride':'Greet',detail:by.name}:null;
 const target:Target|null=mounted&&view!=='free'?riding:offer&&company&&(!job!.step.together||!found||found.kind==='read')?offer:tides.target??lyra.target??explorers.target??(story&&(!firm||story.id.startsWith('who:'))?story:firm&&firm.kind!=='work'?firm:beast??found);
 const targetNow=useRef<Target|null>(null);targetNow.current=target;
 const learn=useCallback((id:string)=>{if(!latest.current.learned.includes(id))change(e=>({...e,learned:[...e.learned,id]}))},[change]);
 const shot=useRef<(()=>Promise<void>)|null>(null);

 const community=earth.community??freshCommunity(),source=foodRoute?.points[0],atOrchard=Boolean(source&&!report.house&&Math.hypot(report.x-source.x,report.z-source.z)<3.5),atKitchen=Boolean(report.interior&&report.house&&/food hall/i.test(report.house.at.name)&&/kitchen|dining/i.test(report.room??'')),prepStation=atKitchen&&report.house?kitchenStation(report.house.at,report.room,report,'prepare'):null,cookStation=atKitchen&&report.house?kitchenStation(report.house.at,report.room,report,'cook'):null,serveStation=atKitchen&&report.house?kitchenStation(report.house.at,report.room,report,'serve'):null;
 const localCommunity=playing&&!sheet&&report.arrived&&!filming&&!mounted&&!shared&&!liveWorld&&!opened.newer&&owner.current;
 const remember=useCallback((id:string,name:string,role:string,x:number,z:number)=>{const p=sim.current.walker.body,c=latest.current.community??freshCommunity();if(session.current||sharing.current||!owner.current||opened.newer||Math.hypot(p.x-x,p.z-z)>3.2||!sim.current.arrived||sim.current.walker.inside)return greeting(c,id,name,role);const next=meetResident(c,id,latest.current.seconds);if(next!==c){change(e=>({...e,community:next}));save()}return greeting(next,id,name,role)},[change,save,opened.newer]);
 const doCommunity=(action:CommunityAction)=>{const p=sim.current.walker.body;if(!localCommunity||session.current||sharing.current||!owner.current||sim.current.work&&performance.now()<sim.current.work.until)return;if(action==='dispatch'||action==='recover'){if(action==='dispatch'&&(!source||Math.hypot(p.x-source.x,p.z-source.z)>3.5||sim.current.walker.inside))return;if(action==='recover'&&routeKey(foodRoute)===latest.current.community?.shipment?.route)return}else if(!atKitchen||!report.house||sim.current.walker.inside?.house!==report.house.at.id||!kitchenStation(report.house.at,report.room,p,action))return;
  const e=latest.current,r=communityAction(e.community??freshCommunity(),e.farm.baskets,action,foodRoute);say(r.text);if(!r.ok)return;change(s=>({...s,community:r.community,farm:{...s.farm,baskets:r.baskets}}));beginWork(sim.current,action==='dispatch'?'basket':action==='recover'?'basket':action==='prepare'?'utensil':action==='cook'?'utensil':'bowl',report.house?kitchenStation(report.house.at,report.room,p,action)??undefined:undefined);save()};
 const pastNow=useRef(past);pastNow.current=past;
 const setPlot=useCallback((plot:Plot)=>{setPast(pastNow.current=keepPast(pastNow.current,latest.current.plot));change(e=>({...e,plot}))},[change]);
 const undo=useCallback((way:'back'|'ahead')=>{const r=stepPlot(pastNow.current,latest.current.plot,way);if(!r){say(way==='back'?'Nothing to undo.':'Nothing to redo.');return}setPast(pastNow.current=r.past);change(e=>({...e,plot:r.plot}));say(way==='back'?'Undone.':'Redone.');save()},[change,save,say]);
 const enterExplorer=explorers.enter,enterTide=tides.enter,enterLyra=lyra.enter,tidesNow=useRef(tides);tidesNow.current=tides;
 const use=useCallback(()=>{
  const t=targetNow.current;if(!t){say('Nothing to use here. Walk up to a bed, a marker or your sanctuary.');return}learn('interact');
  if(t.kind==='animal'){const s=sim.current,b=s.walker.body,a=s.animal;
   if(t.act==='off'){const h=s.ride&&s.roam&&getOff(s.ride,s.roam,s.yaw);if(h)s.ride=h;else say('No room to get off here.');return}
   if(!a)return;if(t.act==='ride'){s.ride=getOn(a,b);s.crouch=false;setCrouch(false);say(touch?'Push the stick to ride, all the way to gallop.':keyName(keys.forward)+' to ride, '+keyName(keys.sprint)+' to gallop, '+keyName(keys.use)+' to get off.');return}
   s.greet=a.id;s.kitAct={act:'wave',actId:(s.kitAct?.actId??0)+1};say('The '+a.name+' looks up at you.');return}
  if(t.kind==='tide'){if(isWorldGate(t.id)){enterLyra(t.id);return}if(tidesNow.current.justCame())return;const d=doorFor(t.id);if(d)enterTide(d);return}if(t.kind==='explore'){enterExplorer(t.id);return}if(t.kind==='tale'){taleNow.current.use(t.id);return}const g=latest.current.garden;
  if(live&&liveWorld){
   if(t.kind==='live'){void live.run('step',()=>live.client.step(t.activity,t.step)).then(()=>{const a=ACTIVITIES.find(q=>q.id===t.activity),s=live.snap.shared,k=a?.steps.find(q=>q.step===t.step);if(a&&s&&k&&liveStepDone(s,a,k)){const p=liveProgress(s,a);if(!p.complete)say('Done: '+k.label+'. '+p.done+' of '+p.of+'.')}});return}
   if(t.kind==='shared'){void live.run('tend',()=>live.client.tend(t.bed,seed)).then(()=>{if(live.snap.peers.length)taleNow.current.send({kind:'with',what:'bed'});const b=live.snap.shared?.beds.find(q=>q.bed===t.bed);if(b&&isSpecies(b.crop))say(species(b.crop).name+(b.care?', tended '+b.care+(b.care===1?' time.':' times.'):' planted for everyone.'))});return}
   if(t.kind==='place'){if(!t.ok){say(t.detail);return}void live.run('place',async()=>{await live.client.place(t.item);say(piece(t.item.piece).label+' placed for everyone.')});return}
   if(t.kind==='remove'){const q=liveWorld.pieces.filter(z=>isPiece(z.piece))[t.index];if(!q)return;if(!q.mine&&!liveWorld.host){say('Someone else placed this. Only they or the host can take it back.');return}void live.run('take',async()=>{await live.client.take(q.id);say('Taken back.')});return}
  }
  if(t.kind==='bed'){const r=work(g,t.bed,t.tool,seed);say(r.text);if(r.ok){change(e=>({...e,garden:r.garden}));did({kind:'garden',act:t.tool,bed:t.bed,species:t.tool==='plant'?seed:null});if(t.tool!=='harvest'&&eligible(t.tool,r.garden.beds[t.bed]))did({kind:'seed-tomorrow',stage:t.tool,bed:t.bed})}}
  else if(t.kind==='station'){
   if(t.id==='bench'){change(e=>newDay({...e,garden:nextDay(e.garden)}));say('Day '+(g.day+1)+'. '+(latest.current.garden.stores.water>g.stores.water&&g.stores.water<12?'It rained in the night.':'A new morning in the garden.'));did({kind:'rest'});if(balanced(latest.current.civic))did({kind:'balance'})}
   else{const r=t.id==='tank'?refill(g):t.id==='heap'?gather(g):share(g);if(r.ok)change(e=>({...e,garden:r.garden}));say(r.text);if(r.ok&&t.id==='table'){change(e=>({...e,civic:shareIn(e.civic)}));did({kind:'share'})}}}
  else if(t.kind==='work'){const r=workOn(latest.current.civic,g,t.id);say(r.text);if(r.ok){change(e=>({...e,civic:r.civic,garden:r.garden}));did({kind:'work',id:t.id,stage:r.stage})}}
  else if(t.kind==='plot'){if(!t.act){say(t.label+'.');return}const pick=picks[spotOf(t.k).plot];
   if(session.current){const r=session.current.work(t.k,t.act,pick,sharedSky(Date.now()).day,suitNow.current);say(r.text);if(r.ok)taleNow.current.send({kind:'plot',plot:spotOf(t.k).plot,act:t.act,spot:t.k})}
   else{const before=latest.current.farm,r=workFarm(before,t.k,t.act,pick);say(r.text);if(r.ok){const contact=farmReach(ground,t.k,t.act,sim.current.walker.body,before.patches[t.k],detail.shadows);beginWork(sim.current,t.act==='water'?'can':t.act==='harvest'?'basket':t.act==='plant'?'seed':'utensil',contact);change(e=>({...e,farm:r.farm,community:sharing.current?e.community:recordHarvest(e.community??freshCommunity(),before.baskets,r.farm.baskets,spotOf(t.k).plot)}));taleNow.current.send({kind:'plot',plot:spotOf(t.k).plot,act:t.act,spot:t.k})}}}
  else if(t.kind==='raise'){if(!session.current?.raise())say(t.detail+'.')}
  else if(t.kind==='place'){if(!t.ok){say(t.detail);return}if(!openedPiece(latest.current.progress,t.item.piece)){say('This piece opens with more practice. The Pack says how.');return}setPlot(place(latest.current.plot,t.item));say(piece(t.item.piece).label+' placed.');did({kind:'place',piece:t.item.piece})}
  else if(t.kind==='remove'){setPlot(remove(latest.current.plot,t.index));say('Back in your pack.')}
  else if(t.kind==='read')say(t.area.name+' is a proposed '+t.area.type+' area. Nothing is built here, and the land is not acquired.');
  else if(t.kind==='shared'){session.current?.tend(t.bed,seed);if(session.current?.peers.size)taleNow.current.send({kind:'with',what:'bed'})}
  else if(t.kind==='photo'){const b=sim.current.walker.body;change(e=>({...e,photos:e.photos+1}));say('View framed. Use Save picture to keep it on your device.');did({kind:'photo',spot:'at '+Math.round(b.x/40)+','+Math.round(b.z/40)})}
  save();
 },[change,detail.shadows,did,enterExplorer,enterLyra,enterTide,ground,keys,learn,live,liveWorld,newDay,picks,save,say,seed,setPlot,touch]);

 const goViewNow=useRef<(v:View)=>void>(()=>undefined);
 const goView=useCallback((v:View)=>{setView(v);if(v!=='flyover'&&v!=='free')change(e=>({...e,view:v}));if(!desk?.menu.current?.open)say(VIEW_NAMES[v]+(v==='flyover'?'. Choose another View to land.':v==='free'?'. Move to fly the camera; choose another View to come down.':''))},[change,desk,say]);
 goViewNow.current=goView;
 const note=useCallback(()=>{const r=latest.current,b=sim.current.walker.body,g=ground.slope(b.x,b.z),steep=Math.hypot(g.x,g.z),found=sim.current.walker.inside?[]:noteTopics(steep,channels.near(b.x,b.z));
  const line='Slope about '+degrees(steep)+'°'+(found.includes('channel')?', beside a drainage line':'')+(found.includes('gentle')?', gentle ground':found.includes('steep')?', steep ground':'');
  if(sim.current.walker.inside){say('Field notes are for outdoors.');return}
  if(!r.notes.includes(line))change(e=>({...e,notes:[...e.notes,line].slice(-40)}));say('Field note: '+line+'.');for(const topic of found)did({kind:'note',topic});
  const garden=world.grounds.garden,near=bedSpots.map((q,bed)=>({bed,x:garden.x+q.x,z:garden.z+q.z})).map(q=>({...q,d:Math.hypot(q.x-b.x,q.z-b.z)})).sort((a,c)=>a.d-c.d)[0];
  if(near&&near.d<2.9){const bed=latest.current.garden.beds[near.bed],s=ground.slope(near.x,near.z),slope=Math.hypot(s.x,s.z),channel=channels.near(near.x,near.z),stage:SeedStage=bed.crop===null?'survey':'observe';
   say('Field note: practice bed '+(near.bed+1)+' · '+soilLine(bed)+' · growth '+Math.round(bed.growth*100)+'% · modeled slope '+degrees(slope)+'°'+(channel<9?' · near drainage':'')+'. '+(eligible(stage,bed,slope,channel)?'Field observation made.':'Choose gentle empty ground away from drainage, or return after growth.'));
   if(eligible(stage,bed,slope,channel))did({kind:'seed-tomorrow',stage,bed:near.bed});
  }
 },[change,channels,did,ground,say,world]);
 /** Plays a one-off move on the body (the kit walker reads it; the classic walker ignores it). */
 const move=useCallback((m:KitMove)=>{const k=sim.current.kitAct;sim.current.kitAct={act:m,actId:(k?.actId??0)+1};live?.showGesture(m)},[live]);
 const act=useCallback((a:Action)=>{
  if(a==='journal'||a==='map'||a==='pack'||a==='guide'||a==='emote'){const [part,tab,id]=a==='journal'?['journey','story']:a==='map'?['map','places']:a==='pack'?['character','pack']:a==='emote'?['character','moves']:['map','study','higher'];desk?.menu.current?.show(part,tab,id);return}
  if(a==='jump'){sim.current.jump=true;return}
  if(a==='crouch'){sim.current.crouch=!sim.current.crouch;setCrouch(sim.current.crouch);return}
  if(a==='sprint'){sim.current.sprintOn=!sim.current.sprintOn;setRunning(sim.current.sprintOn);return}
  if(a==='use'){use();return}if(a==='note'){note();return}
  if(a==='view'){goView(nextView(tuning.current.view));return}
  const at={x:sim.current.walker.body.x,z:sim.current.walker.body.z};
  if(a==='tool'){setTool(t=>{const all=[null,...TOOLS.map(q=>q.id)],n=all[(all.indexOf(t)+1)%all.length];say('Tool: '+(n?TOOLS.find(q=>q.id===n)!.label:'whatever helps most'));return n});return}
  if(a==='seed'){if(inPlot(world,at,2))setPiece(p=>{const own=PIECES.filter(q=>openedPiece(latest.current.progress,q.id)),n=own[(own.findIndex(q=>q.id===p)+1)%own.length];say(n.label);return n.id});else setSeed(s=>{const n=SPECIES[(SPECIES.findIndex(q=>q.id===s)+1)%SPECIES.length];say('Seed: '+n.name);return n.id});return}
  if(a==='turn'){setTurn(t=>((t+1)%4) as 0|1|2|3);return}
  if(a==='wave'){move('wave');say('You wave a welcome.');session.current?.wave();live?.gesture('wave');did({kind:'greet'});if(session.current?.peers.size||(live?.inside&&live.snap.peers.length))taleNow.current.send({kind:'with',what:'wave'})}
 },[desk,did,goView,live,move,note,say,use,world]);

 // ---- Keyboard ----
 const keysNow=useRef(keys);keysNow.current=keys;
 useWorldInput(()=>{sim.current.held.clear();sim.current.stick={x:0,z:0}},()=>true);
 // The first key on a touch screen changes what `act` is; listening anew for that would let go of the very key that is down.
 const actNow=useRef(act);actNow.current=act;
 useEffect(()=>{if(resting)return;let duck=0,slow=0;
  const s=sim.current,busy=(t:EventTarget|null)=>t instanceof HTMLElement&&Boolean(t.closest('input,select,textarea,[contenteditable]'));
  const down=(e:KeyboardEvent)=>{
   if(e.key==='Escape'&&document.querySelector('.earth-shade .earth-sheet')){e.preventDefault();setSheet(null);return}
   if(!playing||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||busy(e.target))return;const a=actionFor(keysNow.current,e.code);if(!a)return;
   if(dialogs().some(d=>!d.classList.contains('earth-sheet')&&!d.closest('.earth-vr')))return;
   if(document.querySelector('.earth-shade .earth-sheet'))return;
   if((e.code==='Space')&&e.target instanceof HTMLElement&&e.target.closest('button,a'))return;
   e.preventDefault();if(HELD.includes(a)||a==='jump'||a==='crouch')s.held.add(a);if(e.repeat)return;if(a==='sprint'){if(!tuning.current.hold)actNow.current(a)}else if(!HELD.includes(a))actNow.current(a);if(a==='crouch')duck=s.crouch?e.timeStamp:0;slow=a==='walk'?e.timeStamp:0;/* when the key moved, not when a busy device got round to it */setTouch(false)};
  // Escape frees the mouse and closes sheets; while playing it never leaves the game. The bar's own keys do that.
  const stay=(e:KeyboardEvent)=>{if(e.key==='Escape'&&playing&&!dialogs().length)e.preventDefault()};window.addEventListener('keydown',stay,true);
  // Crouch: a tap stays down until the next one, a held key only while it is held. V changed the view until 25 December 2026: a short tap of it still does.
  const up=(e:KeyboardEvent)=>{const a=actionFor(keysNow.current,e.code);if(!a)return;s.held.delete(a);const now=e.timeStamp;if(a==='crouch'){if(duck&&now-duck>350&&s.crouch)actNow.current(a);duck=0}if(a==='walk'){if(e.code==='KeyV'&&slow&&now-slow<250&&!s.held.size)actNow.current('view');slow=0}},clear=()=>{s.held.clear();s.stick={x:0,z:0}},typing=(e:Event)=>{if(busy(e.target))clear()};
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);window.addEventListener('focusin',typing);return()=>{window.removeEventListener('focusin',typing);window.removeEventListener('keydown',stay,true);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);clear()};
 },[playing,resting]);
 useEffect(()=>{if(sheet){sim.current.held.clear();if(document.pointerLockElement)document.exitPointerLock?.()}},[sheet]);

 // ---- Mouse and touch look ----
 const pointer=useRef<{id:number;x:number;y:number}|null>(null),tap=useRef<{x:number;y:number;t:number}|null>(null);
 const look=(dx:number,dy:number,k:number)=>{sim.current.look.x+=dx*k;sim.current.look.y+=dy*k};
 const viewPointer={
  onPointerDown:(e:ReactPointerEvent<HTMLDivElement>)=>{if(playing&&!sheet&&e.button===0&&e.pointerType==='mouse'&&(e.target as HTMLElement).tagName==='CANVAS')tap.current={x:e.clientX,y:e.clientY,t:performance.now()};if(playing&&!sheet&&e.button===0&&document.pointerLockElement===e.currentTarget){if(targetNow.current&&!sim.current.ride)act('use');return}if(!playing||pointer.current||(e.target as HTMLElement).tagName!=='CANVAS')return;if(e.pointerType==='touch')setTouch(true);(document.activeElement as HTMLElement|null)?.blur?.();pointer.current={id:e.pointerId,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId)},
  onPointerMove:(e:ReactPointerEvent<HTMLDivElement>)=>{if(document.pointerLockElement===e.currentTarget){look(e.movementX,e.movementY,.0024);return}const p=pointer.current;if(!p||p.id!==e.pointerId)return;look(e.clientX-p.x,e.clientY-p.y,e.pointerType==='touch'?.0062:.0044);p.x=e.clientX;p.y=e.clientY},
  onPointerUp:(e:ReactPointerEvent<HTMLDivElement>)=>{const t=tap.current;tap.current=null;if(t&&Math.hypot(e.clientX-t.x,e.clientY-t.y)<5&&performance.now()-t.t<260&&targetNow.current&&targetNow.current.kind!=='remove'&&!sim.current.ride)act('use')},
  onLostPointerCapture:(e:ReactPointerEvent<HTMLDivElement>)=>{if(pointer.current?.id===e.pointerId)pointer.current=null},
  onWheel:(e:{deltaY:number})=>{if(playing&&!sheet)sim.current.zoom=Math.max(2.4,Math.min(9,sim.current.zoom*Math.exp(e.deltaY*.001)))},
 };
 const viewport=useRef<HTMLDivElement>(null);

 // ---- What the world tells the player ----
 const seen=useRef({room:'',house:'',level:0}),clock=useRef(performance.now());
 const onReport=useCallback((r:Report)=>{
  setReport(r);const now=performance.now(),dt=Math.min(1,(now-clock.current)/1000);clock.current=now;if(tuning.current.view==='flyover'&&!r.arrived)return;
  if(tuning.current.paused||!inPlay.current)return;
  const dayWas=latest.current.garden.day;change(e=>{const next=newDay({...e,garden:tick(e.garden,dt),seconds:e.seconds+dt});if(!r.arrived||session.current||sharing.current||!owner.current||opened.newer||!foodRoute||!next.community?.shipment)return next;const c=advanceDelivery(next.community,foodRoute,dt,(from,to)=>{for(let d=from;d<=to+.001;d=Math.min(to,d+.25)){const q=onRoute(foodRoute,d);if(Math.hypot(q.x-r.x,q.z-r.z)<75&&(!ground.ready(q.x,q.z)||ground.ways.edge(q.x,q.z)>.1||solids.current(q.x,q.z).some(s=>Math.hypot(s.x-q.x,s.z-q.z)<s.r+.32)||Math.hypot(q.x-r.x,q.z-r.z)<.8))return false;if(d===to)break}return true});return c===next.community?next:{...next,community:c}});if(latest.current.garden.day!==dayWas&&balanced(latest.current.civic))did({kind:'balance'});
  if(!r.house){const h=hourOf(session.current||sharing.current?sharedSky(Date.now()).seconds:latest.current.seconds),part=h>=17.5&&h<20?'dusk':h>=20||h<5?'night':h<8?'dawn':null;if(part)did({kind:'hour',part})}
  if(r.moved>4)learn('move');if(r.turned>.7)learn('look');if(r.sprinted>6)learn('sprint');if(r.jumped)learn('jump');
  const s=seen.current,h=r.house;if(r.arrived)taleNow.current.notice({x:r.x,z:r.z},h?.at.id??hallAt(world,r)?.id??null,h?r.room:hallAt(world,r)?.room??null);
  if(h&&r.interior&&s.house!==h.at.id){s.house=h.at.id;did({kind:'enter',place:h.at.id,model:h.at.model,folder:h.at.folder})}if(!h)s.house='';
  if(h&&r.level>0&&s.level===0)did({kind:'upstairs',place:h.at.id});s.level=r.level;
  const room=h&&r.room?h.at.id+'/'+r.room:'';
  if(room!==s.room){s.room=room;if(h&&r.room&&r.interior){const info=h.ix.rooms.find(q=>q.name===r.room);const before=latest.current.progress;
    let fresh=false;updatePlaceProgress(scope,p=>{const v=recordVisit(p,h.at.model,{room:r.room,inside:true},h.ix.rooms);fresh=v.events.some(q=>q.kind!=='entered');return v.progress});
    did({kind:'room',place:h.at.id,room:r.room,folder:h.at.folder});if(fresh&&latest.current.progress===before)say('Discovered: '+r.room+'. '+(roomInsight(info)?.text??''))}}
  if(!h)for(const a of world.areas)if(!latest.current.areas.includes(a.id)&&Math.hypot(a.x-r.x,a.z-r.z)<AREA_REACH){change(e=>({...e,areas:[...e.areas,a.id]}));if(a.id!=='area-l')say('Reached '+a.name+': a proposed '+a.type+' area. You can now travel here from the map.');did({kind:'area',id:a.id})}
 },[change,did,foodRoute,ground,learn,newDay,opened.newer,say,scope,world]);
 const inPlay=useRef(false);inPlay.current=playing;

 // ---- Together ----
 const together=useCallback((on:boolean)=>{session.current?.close();session.current=null;setPeers([]);setShared(null);setSharedFarm(null);setParts([]);if(!on)return;
  try{const s=new Session(crypto.randomUUID(),browserTransport(),()=>{setPeers([...s.peers.values()]);setShared(s.beds);setParts(s.parts);setSharedFarm(s.farm);if(s.parts.length>=PARTS&&s.parts.includes(s.id))did({kind:'raise'})});session.current=s;setShared(s.beds);setSharedFarm(s.farm)}catch{say('This browser cannot open a shared session.')}},[did,say]);
 useEffect(()=>{if(shared===null)return;const t=window.setInterval(()=>{const s=session.current,b=sim.current.walker.body;if(!s)return;s.move({x:b.x,y:b.y,z:b.z,yaw:b.yaw,speed:Math.min(20,Math.hypot(b.vx,b.vz))});s.prune();setPeers([...s.peers.values()])},120);return()=>window.clearInterval(t)},[shared===null]);// eslint-disable-line react-hooks/exhaustive-deps -- only whether a session is open
 useEffect(()=>()=>{session.current?.close();session.current=null},[]);

 const travel=(x:number,z:number,name:string,to?:{x:number;z:number})=>{if(to)sim.current.yaw=Math.atan2(x-to.x,z-to.z);sim.current.walker=outdoors(standing(x,ground.far(x,z),z,sim.current.yaw+Math.PI));sim.current.goto={x,z,yaw:sim.current.yaw+Math.PI};sim.current.arrived=false;setSheet(null);if(filming)setView('third');live?.leapt();say('Travelling to '+name+'.')};
 // ?place=<building id> arrives in front of that building. Only ids in the land file count; anything else is ignored.
 const [asked]=useSearchParams(),linked=useMemo(()=>{const id=asked.get('place');/* the great temple belongs to the land itself */return(id===SIGHTS.find(v=>v.id==='temple')?.house?world.temple:world.buildings.find(b=>b.id===id))??null},[asked,world]);
 const visit=()=>{if(linked){const at=toWorld({x:0,z:linked.d/2+9},linked);travel(at.x,at.z,linked.name,linked);setView('third')}else if(asked.get('place')==='village')travel(14,-21,'Lemuria Village',{x:0,z:0})};// the village stop, as on the map
 // A place asked for while the player is already here (Places, On the land): the address alone moved nobody.
 useEffect(()=>{if(!playing||resting)return;const id=takeWish();if(id){change(e=>practise(e,id));toGoal.current=true}},[playing,resting,change]);
 const spot=useLocation(),came=useRef(spot.key);useEffect(()=>{if(came.current===spot.key)return;came.current=spot.key;if(playing&&asked.get('place'))visit()},[spot.key]);// eslint-disable-line react-hooks/exhaustive-deps -- once for each address
 const begin=(fresh:boolean)=>{
  if(fresh){stood.current=null;latest.current=addMarks({...freshEarth(),comfort,keys:earth.keys},onAccount?marksOf(latest.current):{});setPast(pastNow.current=noPast());setEarth(latest.current);sim.current.goto={...home,yaw:home.yaw+Math.PI};sim.current.arrived=false;sim.current.yaw=home.yaw;sim.current.walker=outdoors(standing(home.x,ground.far(home.x,home.z),home.z,home.yaw+Math.PI));setView('third')}
  try{writeStart(localStorage,scope,'living-earth')}catch{/* optional note */}setPlaying(true);viewport.current?.focus({preventScroll:true});visit();if(!latest.current.tale.intro&&latest.current.tale.follow!=='genesis'&&!live?.arrival)taleNow.current.open({kind:'intro'});
 };

 // ---- Live: where this player is, for everyone else ----
 /* A menu over the land takes nobody off it: friends go on seeing them where they stand. Only another place does. */useEffect(()=>{if(!live||!playing||!here)return;return live.enterScene({pose:()=>{const b=sim.current.walker.body,still=tuning.current.paused;return{place:EARTH,x:b.x,y:b.y,z:b.z,yaw:b.yaw,speed:still?0:Math.min(20,Math.hypot(b.vx,b.vz)),act:still&&/walk|run/.test(LIVE_ACT[b.gait])?'idle':LIVE_ACT[b.gait]}},yaw:()=>sim.current.yaw,room:q=>roomNameAt(q,houseList.current),pull:at=>travelNow.current(at.x,at.z,'where the others see you')})},[live,playing,here]);
 travelNow.current=travel;const toGoal=useRef(false);
 // The guide speaks once the ground of the next stop stands.
 useEffect(()=>{if(playing&&report.arrived&&!sheet)taleNow.current.visit.arrived()},[playing,report.arrived,sheet]);
 const beginNow=useRef(begin);beginNow.current=begin;
 useEffect(()=>{if(!live?.arrival||live.arrival.place!==EARTH)return;if(!playing){if(onAccount&&!account.known&&!opened.earth)return;beginNow.current(false);return}const a=live.takeArrival(EARTH);if(!a)return;const away=Math.random()*Math.PI*2;travelNow.current(a.x+Math.sin(away)*2.2,a.z+Math.cos(away)*2.2,a.label,a)},[live,live?.arrival,playing,onAccount,account.known,opened.earth]);
 // The game goes on where this player was, or begins at the village: no card in between. Only a save that needs a word first
 // (damaged, restored, from a newer version) and an account that has not answered yet are asked about.
 const asks=opened.damaged||opened.recovered||opened.newer||(onAccount&&!account.known&&!opened.earth);
 useEffect(()=>{if(!playing&&!asks)beginNow.current(false)},[playing,asks]);
 // Out of a tide door: back on the land in front of it, without the start card in between.
 useEffect(()=>{if(!tides.coming&&!lyra.coming)return;if(!playing){if(onAccount&&!account.known&&!opened.earth)return;beginNow.current(false);return}const b=tides.takeBack()??lyra.takeBack();if(!b)return;travelNow.current(b.x,b.z,lyra.coming?lyra.name:'the tide door',b.to);say(b.line);if(b.tabs)togetherNow.current(true)},[tides,lyra,playing,onAccount,account.known,opened.earth,say]);
 const togetherNow=useRef(together);togetherNow.current=together;
 const acting=useRef<string>('idle');acting.current=live?.inside?live.me().act:'idle';
 const meet=liveWorld?.waypoint?.place===EARTH?liveWorld.waypoint:null;
 const jobs=useMemo(()=>liveWorld?ACTIVITIES.flatMap(a=>a.steps.filter(k=>k.place===EARTH&&!liveStepDone(liveWorld,a,k))):[],[liveWorld]);

 const mission=earth.tale.follow==='free'?null:current(earth.progress,earth.followed),step=nextStep(earth.progress,mission),asked1=useMemo(()=>whereIs(step?.where??null,world,{x:Math.round(report.x/12)*12,z:Math.round(report.z/12)*12},earth.areas,channels),[step,world,report.x,report.z,earth.areas,channels]),lead=tale.quest,leadStep=tale.next,storyAt=useMemo(()=>leadStep?tale.where({x:Math.round(report.x/12)*12,z:Math.round(report.z/12)*12})??whereIs(leadStep.where,world,{x:Math.round(report.x/12)*12,z:Math.round(report.z/12)*12},earth.areas,channels):null,[leadStep,earth.tale,world,report.x,report.z,earth.areas,channels]),goal=tides.goal??(lead?storyAt:asked1);// eslint-disable-line react-hooks/exhaustive-deps -- `tale` is new each render; its state is earth.tale
 // Following a quest also brings the player to it: far away a few steps in front, near by a turn towards it. The goal is known once the choice is in the state.
 useEffect(()=>{if(!toGoal.current||!playing)return;toGoal.current=false;if(!goal)return;const b=sim.current.walker.body;
  if(Math.hypot(goal.x-b.x,goal.z-b.z)>ON_FOOT){const s=standBy(goal,b,ground);travelNow.current(s.x,s.z,goal.label,s.to)}else{sim.current.yaw=Math.atan2(b.x-goal.x,b.z-goal.z);b.yaw=sim.current.yaw+Math.PI}});
 const farmPlot=report.house?null:(world.farm??[]).find(q=>Math.hypot(q.x-where.x,q.z-where.z)<q.r+3)?.id??null;
 const near=inGarden(world,where)?'garden' as const:inPlot(world,where,1)?'sanctuary' as const:channels.near(where.x,where.z)<8?'channel' as const:null;
 const tip=guideLine({learned:earth.learned,inside:report.room&&report.house?'the '+report.room:null,near:report.house?null:near,project:target?.kind==='work'?advice(earth.civic,earth.garden):null,progress:earth.progress,followed:earth.followed,steep:!report.house&&report.steep>.6,dryBeds:earth.garden.beds.filter(b=>b.crop&&b.water<.3).length,ripeBeds:earth.garden.beds.filter(ripe).length,pieces:plot.items.length,view,touch}),line=lead&&tip.topic==='explore'&&!(!report.house&&report.steep>.6)?{topic:tip.topic,text:lead.why}:tip;
 const lesson=nextLesson(earth.learned),cinema=playing&&(view==='cinematic'||view==='flyover'||report.shown==='film'),bare=view==='free';
 const tourPoints=useMemo(()=>['area-c','area-f','area-r','area-p','area-j','area-o','area-m','area-a'].map(id=>world.areas.find(a=>a.id===id)!).filter(Boolean).flatMap(a=>a.id==='area-a'?[a,{...a,id:'temple',name:'Temple of Resonance',...CAMPUS.temple}]:[a]),[world]);
 const onHouse=useCallback((h:House)=>setHouses(l=>[...l.filter(q=>q.at.id!==h.at.id),h]),[]),onTiles=useCallback((p:ReadonlyMap<string,Plant[]>)=>{plants.current=p},[]),onMissing=useCallback(()=>setMissing(true),[]);
 const onGone=useCallback((id:string)=>setHouses(l=>l.filter(q=>q.at.id!==id)),[]);
 const onFish=useCallback((id:FishId)=>{const f=FISH.find(q=>q.id===id);if(f&&inPlay.current)say(f.name+' ('+f.latin+'). '+f.note)},[say]);
 const onSeen=useCallback((id:AnimalId)=>{if(!inPlay.current)return;if(!latest.current.seen.includes(id)){change(e=>({...e,seen:[...e.seen,id]}));say('Noticed: '+(WILDLIFE.find(w=>w.id===id)?.name??id)+'. It is in your field journal.',true)}did({kind:'seen',species:id})},[change,did,say]);
 const onShot=useCallback(()=>{change(e=>({...e,shots:e.shots+1}));did({kind:'film'})},[change,did]);
 const words:XRWords={title:lead?.title??(mission?mission.title:'Living Earth'),step:leadStep?.text??step?.text??'The land is yours to wander.',offer:target?.label??'',said:toast?.text??''};
 const ghost=target?.kind==='place'?{item:target.item,ok:target.ok}:null,bed=target?.kind==='bed'?target.bed:null;

 // ---- The one game menu: this world's pages are rows of its parts ----
 const hud=()=>desk?.menu.current?.show('hud'),go2=(x:number,z:number,name:string,to?:{x:number;z:number})=>{travel(x,z,name,to);hud()};
 useWorldSide(earthSide({playing,tide:Boolean(tides.shown),arriving:playing&&!report.arrived?landLate?'The land is slow to arrive':'Arriving':null,view,yaw:report.yaw,at:where,target,use,goView,act,hold:(a,down)=>{const h=sim.current.held;if(down)h.add(a);else h.delete(a)},running,crouched,riding:mounted,move,keys,comfort,change,tale,earth,hud,travel,toGoal:()=>{toGoal.current=true;hud()},
  lead:tides.goal&&!meet?{icon:'worlds',name:tides.goal.label,line:distance(where,tides.goal)}:lead?{icon:'journey',name:lead.title,line:[leadStep?.text+(leadStep&&leadStep.need>1?' · '+taleCount(earth.tale,tale.world,lead,leadStep)+' of '+leadStep.need:''),goal&&distance(where,goal)].filter(Boolean).join(' · ')}:mission?{icon:'leaf',name:mission.title,line:[step?.text,goal&&distance(where,goal)].filter(Boolean).join(' · ')}:null,
  goal:meet??goal??null,shoot:()=>void shot.current?.().catch(()=>say('This browser could not save the picture.')),film:()=>{setDirecting(true);goView('free')},together:live?()=>{hud();live.show()}:undefined,close:()=>{if(!sheet)return false;setSheet(null);return true},over:()=>void askInGame({name:'Start over?',text:'This replaces your garden, sanctuary and '+(onAccount?'unfinished steps. Finished quests and missions stay on your account.':'quests here.'),yes:'Start over',no:'Keep my game',icon:'leaf',careful:true}).then(ok=>{if(ok){hud();begin(true)}}),openVr:()=>{hud();setSheet('vr')},mini:c=>drawMini(c,ground,where,goal??null),
  sheets:{sights:<div className="earth earth-sheet earth-in"><Discoveries game={tale} go={go2}/></div>,map:<div className="earth earth-sheet earth-in"><MapSheet tale={tale} ground={ground} earth={earth} at={where} yaw={report.yaw} goal={goal} travel={go2} fly={()=>{goView('flyover');hud()}}/></div>,plan:<div className="earth earth-sheet earth-in"><PlanSheet ground={ground} at={where} travel={go2}/></div>,pack:<div className="earth earth-sheet earth-in"><Pack setPlot={setPlot} say={say} earth={earth} change={change} did={did} seed={seed} setSeed={setSeed} pick={piecePick} setPick={setPiece}/></div>,gathered:<div className="earth earth-sheet earth-in"><TalePack game={tale}/></div>,
   community:<div className="earth earth-sheet earth-in"><CommunitySheet civic={earth.civic} garden={earth.garden} choose={(k:ChoiceId,v)=>{change(e=>({...e,civic:choose(e.civic,k,v as Choices[typeof k])}));did({kind:'choice',about:k})}} go={id=>{const q=world.civic?.find(c=>c.id===id);if(q){const at=toWorld({x:0,z:q.r+1.5},q);go2(at.x,at.z,WORKS.find(w=>w.id===id)!.name,q)}}}/></div>,
   lab:<div className="earth earth-sheet earth-in"><FieldLab site={report.house||!report.arrived?null:siteOf(ground,channels,where.x,where.z)} grows={[...new Set((plants.current.get(ground.key(where.x,where.z))??[]).filter(q=>q.kind!=='rock'&&Math.hypot(q.x-where.x,q.z-where.z)<45).map(q=>SPECIES_OF[q.kind].name.toLowerCase()))]} patches={farmNow} tank={earth.farm.tank} baskets={earth.farm.baskets} settled={earth.farm.settled} shared={shared!==null} go={id=>{const q=farmSite(world,id);if(q)go2(q.x,q.z+q.r+1,PLOT_NAMES[id],q)}}/></div>,
   guide:<div className="earth earth-sheet earth-in"><GuideSheet earth={earth} line={line.text} on={comfort.guide} toggle={v=>change(e=>({...e,comfort:{...e.comfort,guide:v}}))}/></div>,
   journal:<div className="earth earth-sheet earth-in"><Journal signedIn={signedIn} sharedGarden={liveWorld?liveProgress(liveWorld,ACTIVITIES.find(a=>a.id==='garden')!):null} wait={until=>{change(e=>({...e,seconds:e.seconds+((until-hourOf(e.seconds)+24)%24)/24*SUN_SECONDS}));hud();say(until<20?'You rest until dusk.':'You rest until dark.')}} earth={earth} leading={lead===null} follow={id=>change(e=>({...e,followed:id,tale:{...e.tale,follow:'genesis'}}))} answer={right=>{if(right)did({kind:'answer',id:QUESTION.id})}}/><TideJournal tides={tides} close={hud}/></div>,
   together:<div className="earth earth-sheet earth-in"><p>Two tabs of this browser can share this land, wave, tend one row of eight shared beds, work one set of regenerative plots, stand under the same sky and weather, and raise the commons frame by taking turns. What the village builds and your journal are your own. Nothing leaves this device, and your own garden and missions stay yours.</p><button type="button" className="earth-main" onClick={()=>together(shared===null)}>{shared===null?'Start same-browser session':'Leave session'}</button><p role="status" data-testid="earth-peers">{shared===null?'Playing alone.':peers.length?peers.length+(peers.length===1?' other traveller':' other travellers')+' here now.':'Waiting. Open Living Earth in another tab and start a session there too.'}</p>{shared!==null&&<p data-testid="earth-parts">Commons frame: {parts.length} of {PARTS} parts raised.</p>}<p className="earth-dim">{onlineStatusText(import.meta.env.VITE_SOCIAL_WORLD_BETA,Boolean(backend),signedIn)}</p></div>,
   settings:<div className="earth earth-sheet earth-in"><Settings scope={scope} signedIn={signedIn} earth={earth} change={change} view={view} setView={v=>{goView(v);hud()}} lock={()=>{hud();viewport.current?.requestPointerLock?.()}} load={e=>{latest.current=e;setEarth(e);if(e.where&&ground.inside(e.where.x,e.where.z))go2(e.where.x,e.where.z,'your saved place');save()}} say={say}/></div>,vr:null}}));
 // One thing at a time: what the world says stands on the menu's one line, and waits while somebody talks, a sheet is open or a quest ends.
 const waits=Boolean(desk?.menu.current)&&(sheet!==null||next!==null||resting);
 useEffect(()=>{if(!toast||waits)return;const m=desk?.menu.current;let t=0;const show=()=>{if(m&&m.part!=='hud'){t=window.setTimeout(show,200);return}/* never over an open page of the menu */
  if(m){m.say(toast.text,5200);if(m.root.querySelector('.say:not([hidden])')?.textContent===toast.text)slideIn(m,'.say','translate(-50%,-8px)','translateX(-50%)',reduced)}t=window.setTimeout(()=>setToast(null),5200)};show();return()=>window.clearTimeout(t)},[toast,waits,desk,reduced]);
 useEffect(()=>{if(waits||resting)desk?.menu.current?.say('',0)},[waits,resting,desk]);
 // A quest begins (chosen in the Journey, or somebody met): its name once. After a finished quest the gold ring has already named the next one.
 const questNow=lead?.id??(mission?.id??''),questWas=useRef(earth.tale.intro?questNow:'');
 useEffect(()=>{if(!playing||!report.arrived||!earth.tale.intro||questNow===questWas.current)return;questWas.current=questNow;const title=lead?.title??mission?.title;if(title&&!next)say('New quest: '+title+'.')},[questNow,playing,report.arrived,earth.tale.intro,next]);// eslint-disable-line react-hooks/exhaustive-deps -- only a new quest
 // The goal at the top left slides in when the next step takes its place.
 const goalNow=lead?lead.id+leadStep?.id:mission?mission.id+step?.id:'';
 useEffect(()=>{const m=desk?.menu.current;if(m&&goalNow)slideIn(m,'.goal','translateX(-16px)','none',reduced,100)},[goalNow,desk,reduced]);
 // The Higher Self's tips and a quest's hint are said once each, on the menu's own line; Settings, Comfort switches them off.
 const spoken=comfort.guide&&!toast&&!next&&!resting&&playing&&report.arrived&&!cinema&&!bare&&!sheet?(lead&&tale.hint())||(mounted&&line.topic==='start'?'':line.text)+(lesson&&!mounted&&lesson.id!=='interact'?' ('+(touch?lesson.touch:keyLine(lesson.id,keys))+')':''):'',heardTip=useRef('');
 useEffect(()=>{const m=desk?.menu.current;const stays=lesson?.id==='move'&&!mounted&&spoken.startsWith(lesson.text);if(!m||!spoken||(!stays&&spoken===heardTip.current))return;const now=tipTeller(stays,spoken===heardTip.current);const t=window.setInterval(()=>{if(!now(m.part==='hud',Boolean(m.root.querySelector('.say:not([hidden])'))))return;if(!stays)window.clearInterval(t);heardTip.current=spoken;m.say(spoken,7000)},900);return()=>window.clearInterval(t)},[spoken,desk,lesson,mounted]);
 // A first step that is done, or that a rider cannot do, does not stand there any longer.
 const teaching=mounted?'':lesson?.id??'',taught=useRef(teaching);
 useEffect(()=>{if(taught.current&&taught.current!==teaching&&heardTip.current.startsWith(FIRST_STEPS.find(s=>s.id===taught.current)?.text??'\n'))desk?.menu.current?.say('',0);taught.current=teaching},[teaching,desk]);
 // A finished quest lights its note; a place or a room says its name once.
 useEffect(()=>{const m=desk?.menu.current;/* Somebody may still be talking, or a page may be open: the quest's end waits until the player stands on the land. */if(!m||!next||sheet||tale.sheet||resting)return;const n=linesDone(earth.tale,'story');void m.won({name:next.done,text:[next.learned,next.note,next.title?'Next: '+next.title+'.':'The land is yours to wander.'].filter(Boolean).join(' '),notes:Math.min(7,n),now:next.story?Math.max(0,Math.min(6,n-1)):undefined,icon:'journey',button:'Walk on',then:()=>setNext(null)})},[next,desk,sheet,Boolean(tale.sheet),resting]);// eslint-disable-line react-hooks/exhaustive-deps -- once for each finished quest
 const roomNow=playing&&report.house&&report.room?report.room:'',placeNow=playing&&report.arrived&&!report.house?shownPlaces(earth.tale).find(d=>Math.hypot(d.to.x-where.x,d.to.z-where.z)<34)?.name??'':'',named=useRef('');
 useEffect(()=>{const m=desk?.menu.current,name=roomNow||placeNow;if(!m||!name||next||sheet||resting||name===named.current)return;named.current=name;m.arrive(name,roomNow&&report.house?houseName(report.house):'Living Earth. Proposal')},[roomNow,placeNow,desk,next,sheet,resting]);// eslint-disable-line react-hooks/exhaustive-deps -- only a new name

 const other=tale.sheet?.kind==='talk'||tale.sheet?.kind==='gift'?tale.sheet.who:null;
 useEffect(()=>{const s=sim.current;s.talk=other?{...whereAll(latest.current.tale,false)[other],tall:person(other).height}:null;return()=>{s.talk=null}},[other]);
 const speaking=Boolean(desk?.menu.current&&sheet==='tale'&&tale.sheet&&isSpeech(tale.sheet));
 return<main className="earth" data-playing={playing||undefined} data-speaking={speaking||undefined} data-view={view} data-large={comfort.largeText||undefined} data-contrast={comfort.contrast||undefined} data-cinema={cinema||undefined} data-film={directing||undefined} data-tale={sheet==='tale'?tale.sheet?.kind:undefined} data-use={target?.kind} data-use-ok={target?(target.kind!=='place'||target.ok?'yes':'no'):undefined}>
  <h1 className="sr-only">Living Earth</h1>
  <div ref={viewport} className="earth-view" tabIndex={-1} data-testid="earth-view" {...viewPointer}>
   <WorldCanvasBoundary><Canvas frameloop={resting?'never':'always'} shadows={detail.shadows} dpr={dpr} camera={{fov:62,near:.12,far:9000,position:[0,40,60]}} gl={{antialias:HEADSET,stencil:false,powerPreference:'high-performance'}} onCreated={({gl})=>setRenderer(gl)}><SteadyClock/>
    {!filmed&&!immersive&&<Adaptive scale={scale} floor={profile.floor} onScale={v=>setSize({id,scale:v})} onGiveUp={comfort.detail==='auto'&&q==='high'?()=>setTooSlow(true):undefined}/>}
    <Scene tale={{state:earth.tale,evening:tale.sheet?.kind==='evening'||(linesDone(earth.tale,'story')===11&&tale.next?.id==='evening'),talking:tale.sheet?.kind==='talk'||tale.sheet?.kind==='gift'?tale.sheet.who:null,wants:tale.wants}} key={immersive&&q==='high'?'headset':comfort.detail+(tooSlow?'-low':'')} profile={profile} xr={xr==='immersive-vr'?{comfort:xrComfort,words}:null} {...{ground,channels,sim,tuning,houseList,solids,ripple,onPlaceSolids,detail,self,tourPoints,reduced,houses,ghost,bed,peers,shared:bedsShown,shot}} filming={report.shown==='film'} filmHour={report.filmHour??null} volume={playing&&!pausedNow&&!resting?comfort.volume:0} joint={shared!==null||Boolean(live?.inside)} farm={farmNow} community={community} foodRoute={foodRoute} onMeet={remember} privateCommunity={!shared&&!liveWorld} seconds={earth.seconds} onSeen={onSeen} onFish={onFish} onGone={onGone} civic={earth.civic} parts={raised} garden={earth.garden} plot={plot} areas={earth.areas} at={report} live={live} acting={acting} jobs={jobs} meet={meet} tides={tides.done} goal={playing&&!cinema&&!bare&&goal&&Math.hypot(goal.x-report.x,goal.z-report.z)<160?goal:null} onAction={act} onReport={onReport} onHouse={onHouse} onTiles={onTiles} onLate={setLandLate} onMissing={onMissing}/>
   </Canvas></WorldCanvasBoundary>
  </div>
  {!playing&&asks&&<StartCard kept={onAccount?accountSaveLine(account.state):null} earth={earth} opened={opened} scope={scope} signedIn={signedIn} brought={brought} onBegin={begin}/>}
  {playing&&<>
   {report.arrived&&landLate&&<p className="sr-only" role="status">Some of the land ahead has not loaded yet. Trying again.</p>}
   {missing&&<p className="sr-only" role="status">A building did not load. The land is still open to explore.</p>}
   <div className="earth-top">
    <p className="earth-status" data-testid="earth-save" data-saved={saved?'yes':'no'} hidden={!opened.newer&&!elsewhere&&saved!==false}>{opened.newer?'Not saving: this device has a newer save':elsewhere?'Not saving: open in another tab':saved===false?'Not saved: storage unavailable':'Saved on this device'}</p>
   </div>
   <Suspense fallback={null}><Sound ground={ground} channels={channels} volume={playing&&!pausedNow&&!resting?comfort.volume:0}/></Suspense>
   {!cinema&&!bare&&<TideCard tides={tides} useKey={touch?null:keyName(keys.use)}/>}
   <div className="earth-bottom">
    {report.house&&<p className="earth-place" data-testid="earth-room">{report.room??houseName(report.house)}{report.house.ix.levels[report.level]&&report.level>0?' · upstairs':''}</p>}
    {near==='sanctuary'&&!mounted&&!report.house&&!bare&&!cinema&&<HandBar label="Pieces" choice={{label:'Piece',value:piecePick,options:PIECES.filter(p=>Boolean(liveWorld)||openedPiece(earth.progress,p.id)).map(p=>({id:p.id,name:p.label,note:plot.items.filter(i=>i.piece===p.id).length+' of '+p.max})),set:v=>setPiece(v as PieceId)}}><button type="button" onClick={()=>act('turn')}><Ico name="compass"/><span>Turn{touch?'':' ('+keyName(keys.turn)+')'}</span></button>{!liveWorld&&<><button type="button" aria-label="Undo" title="Undo" disabled={!past.back.length} onClick={()=>undo('back')}><Undo2 size={18}/></button><button type="button" aria-label="Redo" title="Redo" disabled={!past.ahead.length} onClick={()=>undo('ahead')}><Redo2 size={18}/></button></>}</HandBar>}
    {farmPlot&&!bare&&!cinema&&<HandBar label="Plot tools" testid="earth-plot-tools" line={PLOT_NAMES[farmPlot]+(shared===null?' · tank '+earth.farm.tank+' · baskets '+earth.farm.baskets:' · shared')+' · simulation'} picked={farmAct} pick={setFarmAct} tools={[BEST,...(Object.keys(ACT_NAMES) as PlotAct[]).filter(a=>a!=='harvest'||farmPlot!=='restore').map(a=>({id:a,label:ACT_NAMES[a],icon:HAND[a]}))]} choice={{label:'Plant',value:picks[farmPlot],options:cropsOf(farmPlot).map(q=>({id:q.id,name:q.name})),set:v=>setPicks(p=>({...p,[farmPlot]:v}))}}/>}
    {localCommunity&&!bare&&!cinema&&(atOrchard||atKitchen||farmPlot==='orchard'||Boolean(community.shipment&&routeKey(foodRoute)!==community.shipment.route))&&<div className="earth-tools" role="group" aria-label="Community food practice" data-testid="community-food"><p className="earth-place">Orchard {available(community,earth.farm.baskets)} · Pantry {community.pantry} · Prepared {community.prepared} · Cooked {community.cooked} · Shared {community.served} · Compost material {community.compost} · simulation</p>{community.shipment&&<p className="earth-place">Delivery {foodRoute&&routeKey(foodRoute)===community.shipment.route?Math.floor(community.shipment.distance)+' / '+Math.round(foodRoute.length)+' m':'route changed'}</p>}{!foodRoute&&<p className="earth-place">No connected orchard-to-Food-Hall path in this build.</p>}{foodRoute&&!atOrchard&&farmPlot==='orchard'&&<p className="earth-place">Dispatch at the orchard path entrance, {Math.ceil(Math.hypot(report.x-foodRoute.points[0].x,report.z-foodRoute.points[0].z))} m away.</p>}{atOrchard&&<><button type="button" disabled={!available(community,earth.farm.baskets)||Boolean(community.shipment)} onClick={()=>doCommunity('dispatch')}>Send produce</button></>}{community.shipment&&routeKey(foodRoute)!==community.shipment.route&&<button type="button" onClick={()=>doCommunity('recover')}>Recover delivery</button>}{atKitchen&&<><p className="earth-place">Approach the work island to prepare, a cooking counter to cook, or a courtyard table to serve.</p><button type="button" disabled={!community.pantry||!prepStation} onClick={()=>doCommunity('prepare')}>Prepare produce</button><button type="button" disabled={!community.prepared||!cookStation} onClick={()=>doCommunity('cook')}>Cook meal</button><button type="button" disabled={!community.cooked||!serveStation} onClick={()=>doCommunity('serve')}>Share serving</button></>}</div>}
    {near==='garden'&&!mounted&&!report.house&&!bare&&!cinema&&<HandBar label="Garden tools" away={bed===null} line={'Garden day '+earth.garden.day+(bed!==null?' · '+soilLine(earth.garden.beds[bed]):'')} picked={tool} pick={setTool} tools={[BEST,...TOOLS.map(t=>({id:t.id,label:t.label,icon:HAND[t.id],count:t.id==='plant'?undefined:earth.garden.stores[t.id]}))]} choice={{label:'Seed',value:seed,options:SPECIES.map(s=>({id:s.id,name:s.name,note:String(earth.garden.stores.seeds[s.id])})),set:v=>setSeed(v as SpeciesId)}}/>}
   </div>
   {touch&&view!=='flyover'&&<div className="earth-touch"><WalkStick onMove={v=>{sim.current.stick=v}}/></div>}
   {touch&&lesson?.id==='look'&&!cinema&&!sheet&&<div className="earth-lookhint" aria-hidden="true" data-testid="earth-lookhint"><Hand size={22}/><span>Drag here to look around</span></div>}
   <p className="earth-toast" role="status" aria-live="polite" data-testid="earth-toast" data-on={toast?'':undefined}>{toast?.text}</p>
  </>}
  {sheet==='tale'&&tale.sheet&&(speaking?<TaleSheetView game={tale} sheet={tale.sheet} volume={comfort.volume} reduced={reduced}/>:<Panel title={sheetTitle(tale.sheet)} icon={sheetIcon(tale.sheet)} close={tale.close}><TaleSheetView game={tale} sheet={tale.sheet} volume={comfort.volume} reduced={reduced}/></Panel>)}
  {/* Kept in the page while closed: the session belongs to this panel, and taking it away would end VR. */}
  {playing&&<div className={sheet==='vr'?'earth-shade earth-vr':'earth-vr earth-vr-live'} hidden={sheet!=='vr'&&!xr}><section className={sheet==='vr'?'earth-sheet':undefined} role={sheet==='vr'?'dialog':'region'} aria-label="Virtual reality" data-testid="earth-vr">
   <header><Ico name="eye"/><h2>{xr?'You are in VR':'Enter VR'}</h2>{sheet==='vr'&&<button type="button" aria-label="Close virtual reality" onClick={()=>setSheet(null)}><X size={20}/></button>}</header><div>
   {!xr&&<><p>Step into this same land in a headset: your place, your missions and the buildings you can walk into. Open this page in the headset's own browser.</p><p className="earth-dim">Point at the ground and pull the trigger, or pinch, to move there. Point away from the ground and do the same to use what is in reach. A or X also uses, B or Y waves.</p></>}
   <WorldXR renderer={renderer} modes={['immersive-vr']} quality={HEADSET?'battery':'balanced'} onPendingChange={setXRPending} onMode={m=>{setXR(m);if(m){setSheet(null);if(filming||view==='cinematic')setView('third')}else{save();say('You are back on the screen, where you stood in VR.')}}}/>
   {sheet==='vr'&&!xr&&<XRComfortControls comfort={xrComfort} onChange={setXRComfort}/>}
   <p className="earth-dim">{STATUS}. Not yet tried on a real headset: tell us how it feels.</p></div></section></div>}
  {directing&&playing&&<Cinema sim={sim} report={report} canvas={()=>viewport.current?.querySelector('canvas')??null} picture={()=>shot.current?.()} say={say} played={onShot} close={()=>setDirecting(false)}/>}
  {pausedNow&&playing&&<span className="sr-only">Paused</span>}
 </main>;
}

const sharedRow=(beds:readonly{bed:number;crop:string;care:number}[]):SharedBed[]=>Array.from({length:8},(_,i)=>{const b=beds.find(q=>q.bed===i);return{rev:0,by:'',crop:b&&isSpecies(b.crop)?b.crop:null,care:b?.care??0}});
const houseName=(h:House)=>h.at.name??'Building';
const distance=(a:{x:number;z:number},b:{x:number;z:number})=>{const d=Math.hypot(a.x-b.x,a.z-b.z);return d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km'};
const keyLine=(id:string,k:ReturnType<typeof keysFrom>)=>id==='move'?[k.forward,k.left,k.back,k.right].map(keyName).join(' ')+' or arrows':id==='look'?'drag the view':id==='sprint'?'hold '+keyName(k.sprint):id==='jump'?keyName(k.jump):keyName(k.use);

type SceneProps={ripple:MutableRefObject<Ripple|null>;community:Community;foodRoute:Route|null;onMeet:(id:string,name:string,role:string,x:number,z:number)=>string;privateCommunity:boolean;tale:{state:Earth['tale'];evening:boolean;talking:Parameters<typeof TalePeople>[0]['talking'];wants:string};/** Playing with others: everyone takes the sky from the shared clock. */joint:boolean;farm:readonly Patch[];profile:Profile;xr:{comfort:ComfortSettings;words:XRWords}|null;onPlaceSolids:(s:Solid[])=>void;tides:Tides['done'];live:Live|null;acting:{readonly current:string};jobs:readonly{x:number;z:number;step:string}[];meet:{x:number;z:number}|null;volume:number;seconds:number;onSeen:(id:AnimalId)=>void;onFish:(id:FishId)=>void;onGone:(id:string)=>void;filming:boolean;filmHour:number|null;civic:Earth['civic'];parts:number;ground:Ground;channels:Channels;sim:MutableRefObject<Sim>;tuning:MutableRefObject<Tuning>;houseList:MutableRefObject<House[]>;solids:MutableRefObject<(x:number,z:number)=>Solid[]>;detail:Detail;self:HigherSelf;tourPoints:readonly{x:number;z:number}[];reduced:boolean;houses:House[];ghost:{item:Item;ok:boolean}|null;bed:number|null;peers:Peer[];shared:SharedBed[]|null;shot:MutableRefObject<(()=>Promise<void>)|null>;garden:Earth['garden'];plot:Earth['plot'];areas:string[];at:Report;goal:{x:number;z:number}|null;onAction:(a:Action)=>void;onReport:(r:Report)=>void;onHouse:(h:House)=>void;onTiles:(p:ReadonlyMap<string,Plant[]>)=>void;onLate:(v:boolean)=>void;onMissing:()=>void};
const MLand=memo(LandView),MVillage=memo(Village),MGarden=memo(GardenView,(a,b)=>a.active===b.active&&a.garden.beds===b.garden.beds),MPlot=memo(PlotView,(a,b)=>a.plot===b.plot&&JSON.stringify(a.ghost)===JSON.stringify(b.ghost)),MSky=memo(Sky),MDaylight=memo(Daylight),MRain=memo(Rain),MWild=memo(Wildlife),MMarkers=memo(Markers),MGoal=memo(Goal);
function Scene(p:SceneProps){
 const {gl,camera}=useThree(),advance=useThree(s=>s.advance),sun=useMemo(newSun,[]),finish=useMemo(()=>p.profile.physical?{maps:off('walls')?0:p.profile.maps,rooms:p.profile.rooms,sun}:null,[p.profile,sun]),where=useCallback(()=>p.sim.current.film&&p.sim.current.focus?p.sim.current.focus:p.tuning.current.view==='flyover'?{x:camera.position.x,y:camera.position.y,z:camera.position.z}:p.sim.current.goto??p.sim.current.walker.body,[p.tuning,p.sim,camera]) as()=>{x:number;y:number;z:number},walker=useCallback(()=>p.sim.current.walker,[p.sim]);
 // Near things first: what stands behind them is then not painted at all.
 useEffect(()=>{if(off('order'))return;gl.setOpaqueSort((a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||a.z-b.z||a.id-b.id);return()=>gl.setOpaqueSort(null as never)},[gl]);
 // A whole frame, so the picture has the same haze, exposure and glow as the game.
 p.shot.current=async()=>{advance(performance.now(),true);const blob=await new Promise<Blob|null>(r=>gl.domElement.toBlob(r,'image/png'));if(!blob)throw Error('No picture');const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='living-earth-view.png';a.click();window.setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
 const spot=useMemo(()=>({x:Math.round(p.at.x/15)*15,z:Math.round(p.at.z/15)*15}),[Math.round(p.at.x/15),Math.round(p.at.z/15)]);// eslint-disable-line react-hooks/exhaustive-deps -- moves in 15 m steps
 const now=useRef(p);now.current=p;const standHere=useMemo(()=>({get current(){return now.current.sim.current.walker.body as {x:number;z:number}}}),[]);
 const climate=useCallback(():Climate=>{const q=now.current,o=(window as unknown as{__earthClimate?:Partial<Climate>}).__earthClimate;const own=q.joint?sharedSky(Date.now()):{seconds:q.seconds,day:q.garden.day,part:q.garden.clock/DAY_SECONDS,life:Math.min(1,q.civic.life/100)};return{...climateAt({...own,...(q.filmHour===null?{}:{hour:q.filmHour})}),...o}},[]);
 const live=p.live,company=useCallback(()=>live?.bodies(EARTH)??[],[live]);
 const air=useAir(climate,p.reduced),indoors=useCallback(()=>Boolean(now.current.at.house),[]),planted=useRef<ReadonlyMap<string,Plant[]>>(new Map()),plants=useCallback(()=>planted.current,[]),onTiles=useCallback((m:ReadonlyMap<string,Plant[]>)=>{planted.current=m;now.current.onTiles(m)},[]);
 const watcher=useCallback(()=>{const b=where(),a=now.current.at;return{x:b.x,y:b.y,z:b.z,speed:a.speed,crouch:a.gait==='crouch'}},[where]);
 const g=p.ground.world.grounds.garden,beds=useMemo(()=>[{x:g.x-4,z:g.z},{x:g.x+4,z:g.z},{x:g.x,z:g.z+3}],[g]);
 const animals=useRef<readonly Animal[]>([]),heard=useCallback((all:readonly Animal[])=>{animals.current=all.map(a=>({...a}))},[]),sync=useCallback(()=>sharedSky(Date.now()).seconds,[]);
 const sound=useMemo(()=>createSoundscape(0),[]),walked=useRef(0),face=useMemo(()=>new Vector3(),[]);
 /** What the ground and the trees near the listener add to the sound. */
 const around=useCallback((b:{x:number;z:number})=>{const q=now.current,trees=(planted.current.get(q.ground.key(b.x,b.z))??[]).filter(t=>isTree(t.kind)&&Math.abs(t.x-b.x)<40&&Math.abs(t.z-b.z)<40);let tree:Plant|null=null,d=1e9;for(const t of trees){const e=Math.hypot(t.x-b.x,t.z-b.z);if(e<d){d=e;tree=t}}
  const c=q.channels.near(b.x,b.z)<34?q.channels.nearest(b.x,b.z):null,s=toShore(q.ground,b.x,b.z,30);let shoreAt:{x:number;z:number}|null=null;if(s>0&&s<30)for(let i=0;i<12&&!shoreAt;i++){const x=b.x+Math.cos(i*.5236)*(s+2),z=b.z+Math.sin(i*.5236)*(s+2);if(toShore(q.ground,x,z,30)<=0)shoreAt={x,z}}
  const w=shoreAt??c;return{trees:Math.min(1,trees.length/9),litter:litterAt(trees,b.x,b.z),treeAt:tree?{x:tree.x,y:tree.y+tree.size*.7,z:tree.z}:null,waterAt:w?{x:w.x,y:q.ground.height(w.x,w.z),z:w.z}:null}},[]);
 useEffect(()=>{const go=()=>sound.start();window.addEventListener('pointerdown',go);window.addEventListener('keydown',go);const t=window.setInterval(()=>{const q=now.current,b=where();walked.current+=q.at.speed*.1;camera.getWorldDirection(face);sound.update({...air.now,height:Number.isFinite(b.y)?b.y:q.ground.height(b.x,b.z),indoors:Boolean(q.at.house),gait:q.at.gait,speed:q.at.speed,moved:walked.current,channel:q.channels.near(b.x,b.z),...around(b),ears:{x:camera.position.x,y:camera.position.y,z:camera.position.z,fx:face.x,fy:face.y,fz:face.z},animals:animals.current,shore:toShore(q.ground,b.x,b.z,30),surface:q.at.house?'floor':depthAt(q.ground,b.x,b.z)>.03?'water':'grass',ownSteps:kitSound.steps,area:areaAt(q.ground.world.buildings,b.x,b.z)})},100);(window as unknown as{__earthSound?:unknown}).__earthSound=sound;return()=>{window.removeEventListener('pointerdown',go);window.removeEventListener('keydown',go);window.clearInterval(t);sound.dispose()}},[sound,air,where,around,camera,face]);
 const fullSkins=p.profile.maps>0,screen=useThree(s=>s.gl);useEffect(()=>{allowFullPictures(fullSkins?screen:null);return()=>allowFullPictures(null)},[fullSkins,screen]);
 useEffect(()=>sound.setVolume(p.volume),[sound,p.volume]);
 return<>
  <fog attach="fog" args={['#c5d6d8',900,7000]}/>
  {(()=>{if(p.xr)return<Suspense fallback={null}><XRPlay sim={p.sim} ground={p.ground} houses={p.houseList} solids={p.solids} comfort={p.xr.comfort} words={p.xr.words} onAction={p.onAction} onReport={p.onReport}/></Suspense>;const play=<Play sim={p.sim} ground={p.ground} houses={p.houseList} solids={p.solids} tuning={p.tuning} self={p.self} act={p.acting} tour={p.tourPoints} onAction={p.onAction} onReport={p.onReport}/>;
   return classicWalker()?play:<KitGuard fallback={play}><Suspense fallback={play}><KitPlay sim={p.sim} ground={p.ground} houses={p.houseList} solids={p.solids} tuning={p.tuning} self={p.self} act={p.acting} tour={p.tourPoints} onAction={p.onAction} onReport={p.onReport}/></Suspense></KitGuard>})()}
  {p.profile.physical?<MDaylight air={air} where={where} profile={p.profile} sun={sun}/>:<MSky air={air} where={where} shadow={p.detail.shadows} view={7600}/>}
  <MRain air={air} count={p.detail.shadows?1400:420} indoors={indoors}/>
  {!off('life')&&<MWild ground={p.ground} channels={p.channels} air={air} watcher={watcher} plants={plants} most={p.detail.shadows?RICH_LIFE:LIGHT_LIFE} beds={beds} indoors={indoors} onSeen={p.onSeen} shadow={p.detail.shadows} heard={heard} sync={p.joint?sync:undefined}/>}
  <MLand ground={p.ground} channels={p.channels} where={where} detail={p.detail} onTiles={onTiles} onError={p.onLate} air={air} maps={p.profile.maps}/>
  <Waters ground={p.ground} air={air} watcher={watcher} rich={p.detail.shadows} onFish={p.onFish} sky={p.profile.physical?sun:null} mirror={p.profile.mirror}/>
  {!off('houses')&&<MVillage buildings={p.ground.world.buildings} where={where} walker={walker} others={company} onReady={p.onHouse} onGone={p.onGone} onFail={p.onMissing} shadow={p.detail.shadows} finish={finish}/>}
  <Suspense fallback={null}><ConceptWorlds world={p.ground.world} where={where} onSolids={p.onPlaceSolids} finish={finish}/></Suspense>
  {!off('ways')&&<WaysView ground={p.ground} air={air} where={where} finish={finish} words={!p.filming}/>}
  {!off('craft')&&<CraftView ground={p.ground} where={where} finish={finish} words={!p.filming}/>}
  {!off('plan')&&<MasterplanView ground={p.ground} where={where} finish={finish} words={!p.filming}/>}
  <ArrivalThings ground={p.ground} last={p.ripple}/>
  <TaleThings ground={p.ground} tale={p.tale.state} day={p.garden.day} evening={p.tale.evening} at={spot}/>
  <TalePeople ground={p.ground} tale={p.tale.state} evening={p.tale.evening} at={spot} me={standHere} talking={p.tale.talking} wants={p.tale.wants}/>
  <CivicThings ground={p.ground} civic={p.civic} parts={p.parts} open={p.shared!==null&&!p.live?.inside} at={spot}/>
  <Farm maps={p.profile.maps} ground={p.ground} patches={p.farm} air={air} where={where} shadow={p.detail.shadows} label={!p.filming}/>
  <MGarden spot={p.ground.world.grounds.garden} garden={p.garden} active={p.bed}/>
  <MPlot spot={p.ground.world.grounds.sanctuary} plot={p.plot} ghost={p.ghost}/>
  {p.shared&&<SharedBeds spot={p.ground.world.grounds.garden} beds={p.shared}/>}
  {!p.filming&&<MMarkers areas={p.ground.world.areas} ground={p.ground} found={p.areas} at={spot}/>}
  <TideDoorsView ground={p.ground} at={spot} done={p.tides}/>
  <WorldGatesView ground={p.ground} at={spot} still={p.reduced}/>
  {p.goal&&<MGoal at={p.goal} ground={p.ground}/>}
  {p.live?.inside&&<RemotePlayers live={p.live} place={EARTH} rich={p.detail.shadows} ground={(x,z)=>p.ground.height(x,z)}/>}
  {p.jobs.filter(j=>Math.hypot(j.x-p.at.x,j.z-p.at.z)<160).map(j=><MGoal key={j.step} at={j} ground={p.ground}/>)}
  {p.meet&&<Meet at={p.meet} ground={p.ground}/>}
  {p.peers.map(q=><PeerView key={q.id} peer={q} ground={p.ground}/>)}
  <Look sim={p.sim} ground={p.ground} profile={p.profile} sun={sun}/>
  <KitGuard fallback={null}><Light reduced={p.reduced} linear={p.profile.physical}/></KitGuard>
  {!classicWalker()&&<KitGuard fallback={null}><Suspense fallback={null}><Life onMeet={p.privateCommunity?p.onMeet:undefined} hour={()=>climate().hour} rain={()=>climate().rain} ground={p.ground} houses={p.houseList} solids={p.solids} sim={p.sim} shadow={p.detail.shadows}/></Suspense></KitGuard>}
  {!classicWalker()&&p.privateCommunity&&p.foodRoute&&<CommunityCourier ground={p.ground} route={p.foodRoute} community={p.community} sim={p.sim} shadow={p.detail.shadows}/>}
 </>;
}


function Panel({title,icon,close,children}:{title:string;icon:string;close:()=>void;children:ReactNode}){
 const box=useRef<HTMLElement>(null),before=useRef(document.activeElement as HTMLElement|null);// read while drawing: a sheet's own first button may take the focus before this effect runs
 useEffect(()=>{const was=before.current;if(!box.current?.contains(document.activeElement))box.current?.focus();return()=>{if(was&&was!==document.body&&document.contains(was))was.focus?.();else document.querySelector<HTMLElement>('.earth-view')?.focus({preventScroll:true})}},[]);
 return<div className="earth-shade" onClick={e=>{if(e.target===e.currentTarget)close()}}><section ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="earth-sheet" onKeyDown={e=>{if(e.key!=='Tab')return;const all=[...(box.current?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input,select,summary')??[])].filter(q=>q.offsetParent),a=all[0],z=all[all.length-1];if(!a)return;if(e.shiftKey&&(document.activeElement===a||document.activeElement===box.current)){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}}>
  <header><Ico name={icon}/><h2>{title}</h2><button type="button" aria-label={'Close '+title.toLowerCase()} onClick={close}><X size={20}/></button></header><div>{children}</div></section></div>;
}

function StartCard({kept,earth,opened,scope,signedIn,brought,onBegin}:{brought:boolean;kept:string|null;earth:Earth;opened:{earth:Earth|null;recovered:boolean;newer:boolean;damaged:boolean};scope:string;signedIn:boolean;onBegin:(fresh:boolean)=>void}){
 const returning=Boolean(opened.earth)||brought,/* Starting now would replace a place the account may hold, so it is never the plain start button. */{waiting,blind}=useStartGuard(returning),tq=earth.tale.follow==='genesis'?null:leading(earth.tale),m=tq?null:current(earth.progress,earth.followed),s=tq?taleNext(earth.tale,{learned:earth.learned,areas:earth.areas,seen:earth.seen,day:earth.garden.day,hour:hourOf(earth.seconds),garden:earth.garden},tq):nextStep(earth.progress,m);
 return<section className="earth-start" aria-labelledby="earth-title" data-scope={scope==='guest'?'guest':'account'}>
  <h2 id="earth-title">Living Earth</h2>
  {opened.damaged&&<p role="status">The save on this device was damaged and had no earlier copy, so this is a fresh start.</p>}
  {opened.recovered&&<p role="status">Your last save was damaged, so the one before it was restored.</p>}
  {(waiting||blind)&&<p role="status">{blind?'Your account has not answered. If you start now, this device begins at the village and that becomes your saved place.':'Checking your account for where you left off…'}</p>}
  <button type="button" className="earth-main" disabled={waiting} onClick={()=>onBegin(false)}>{returning?'Continue Game':blind?'Start at the village anyway':'Start Game'}</button>
  <p data-testid="earth-resume">{opened.newer?'This device holds a save from a newer version. You can play, but nothing will be saved over it.':returning?(s?(tq??m)!.title+' · next: '+s.text.charAt(0).toLowerCase()+s.text.slice(1):'All '+MISSIONS.length+' missions complete')+' · '+questsDone(earth.tale)+' of '+QUESTS.length+' quests'+(earth.at?' · saved '+ago(earth.at):''):'Begins at the village with The Listening Land, a story in twelve quests.'}</p>
  <p className="earth-dim">{signedIn?'Signed in with Playground. '+(kept?kept+': finished quests and missions, community buildings and where you stood. Your pack, keepsakes, garden and sanctuary design stay on this device; a backup file can move them.':'This game saves on this device only.'):'Playing as a guest. Saves on this device only.'} {STATUS}.</p>
 </section>;
}

function Journal({leading:led,earth,follow,answer,wait,sharedGarden,signedIn}:{signedIn:boolean;sharedGarden:{done:number;of:number;complete:boolean}|null;leading:boolean;wait:(until:number)=>void;earth:Earth;follow:(id:string)=>void;answer:(right:boolean)=>void}){
 const [reply,setReply]=useState(''),followed=led?current(earth.progress,earth.followed)?.id:undefined;
 return<><h3>{CAMPAIGN}</h3><p>{doneCount(earth.progress)} of {MISSIONS.length} missions complete. These are practice, not verified work. Real projects and verified contribution are on Playground.</p>
  <ul className="earth-skills" aria-label="What you have practised">{THEMES.map(t=>{const q=skill(earth.progress,t);return<li key={t} data-theme={t}><b>{t}</b> {q.level}<small>{q.done} of {q.all}</small></li>})}</ul>
  {([1,2,3,4] as Chapter[]).map(n=><section key={n}><h3>{n}. {CHAPTERS[n].title}</h3><p className="earth-dim">{CHAPTERS[n].about}</p><ul className="earth-missions">{MISSIONS.filter(m=>m.chapter===n).map(m=>{const done=missionDone(earth.progress,m);return<li key={m.id} data-done={done||undefined} data-mission={m.id}><details open={m.id===followed}><summary><span aria-hidden="true">{done?'✓':'○'}</span> <b>{m.title}</b> <small>{m.theme}{done?' · complete':''}</small></summary><p>{m.why}</p><ol>{m.steps.map(s=><li key={s.id} data-done={stepDone(earth.progress,m,s)||undefined}>{s.text}{s.need>1?' ('+stepCount(earth.progress,m,s)+' of '+s.need+')':''}</li>)}</ol>
   {m.id==='read-slope'&&!stepDone(earth.progress,m,m.steps[2])&&<fieldset><legend>{QUESTION.ask}</legend>{QUESTION.options.map(o=><button key={o.text} type="button" onClick={()=>{setReply(o.reply);answer(o.right)}}>{o.text}</button>)}</fieldset>}{m.id==='read-slope'&&reply&&<p role="status">{reply}</p>}
   {m.id==='seed-of-tomorrow'&&<p className="earth-dim">{earth.progress[m.id]?.survey?.[0]?.startsWith('bed-')?'Selected practice bed '+(Number(earth.progress[m.id].survey[0].slice(4))+1)+'. ':''}For optional cooperation, open Together and use Grow a shared garden with another signed-in traveller. Shared garden progress is separate from this personal learning mission. {sharedGarden?('Shared garden: '+sharedGarden.done+' of '+sharedGarden.of+' beds cared for'+(sharedGarden.complete?' · shared activity complete.':'. Two travellers must contribute.')):'Join an authorized shared room to see its progress.'} For physical participation, use Playground’s reviewed missions on a permitted site only. No ranch access is authorized.</p>}{m.id==='seed-of-tomorrow'&&done&&<SeedFieldPath signedIn={signedIn}/>}{done?<p><i>{m.learned}</i></p>:<button type="button" aria-pressed={m.id===followed} onClick={()=>follow(m.id)}>{m.id===followed?'Following':'Follow this mission'}</button>}{m.id==='night-walk'&&!done&&<span className="earth-row"><button type="button" onClick={()=>wait(18)}>Rest until dusk</button><button type="button" onClick={()=>wait(21)}>Rest until dark</button></span>}</details></li>})}</ul></section>)}
  <h3>Wildlife</h3><p className="earth-dim">Noticed {earth.seen.length} of {WILDLIFE.length} kinds. Illustrative life of the California coast ranges, not a survey of this land.</p><ul className="earth-list">{WILDLIFE.map(w=>earth.seen.includes(w.id)?<li key={w.id} data-seen><span><b>{w.name}</b> <i>{w.latin}</i><br/>{w.note}</span></li>:<li key={w.id}><span>Not yet noticed <small>{w.where}, {w.when}</small></span></li>)}</ul>
  <h3>Field notes</h3>{earth.notes.length?<ul>{earth.notes.slice().reverse().map(n=><li key={n}>{n}</li>)}</ul>:<p className="earth-dim">None yet. Take one outdoors to record the slope under your feet.</p>}</>;
}

/** Map stops for what the land shows beyond the village: the Founders homes, the sacred and civic buildings, the concept yard and the seven concept worlds. */
/** Buildings to travel to. The temple hill and the hidden places appear once the player has found them. */
function showPlaces(w:Ground['world'],found:readonly string[]){
 const kept=new Set(SIGHTS.filter(s=>s.house&&!found.includes(s.id)&&(s.hidden||s.house.startsWith('s-l72-'))).map(s=>s.house));
 const at=(b:Ground['world']['buildings'][number],label:string)=>{const o=toWorld({x:0,z:b.d/2+6},b);return{id:'place-'+b.id,label,x:o.x,z:o.z,to:{x:b.x,z:b.z}}};
 const home=w.buildings.find(b=>b.folder==='residences'),sacred=w.buildings.filter(b=>(b.folder==='sacred'||b.folder==='resonance')&&!kept.has(b.id)),yard=w.buildings.filter(b=>b.id.startsWith('yard-')),resort=['resort-arrival-house','resort-international-healing-center','resort-retreat-villa'].flatMap(m=>w.buildings.filter(b=>b.model===m));
 return[...resort.map(b=>at(b,b.name+' (resort concept)')),...(home?[at(home,'Founders Estates (concept homes)')]:[]),...sacred.map(b=>at(b,b.name+' (concept)')),
  ...(yard.length?[{id:'yard',label:'Concept yard',x:yard.reduce((a,b)=>a+b.x,0)/yard.length,z:Math.max(...yard.map(b=>b.z+b.d/2))+8,to:{x:yard.reduce((a,b)=>a+b.x,0)/yard.length,z:yard.reduce((a,b)=>a+b.z,0)/yard.length}}]:[]),
  ...(w.worlds??[]).map(v=>({id:'world-'+v.id,label:v.title+' (concept world)',x:v.x,z:v.z+v.r+4,to:{x:v.x,z:v.z}}))];
}
function MapSheet({tale,ground,earth,at,yaw,goal,travel,fly}:{tale:TaleGame;ground:Ground;earth:Earth;at:{x:number;z:number};yaw:number;goal:{x:number;z:number;label:string}|null;travel:(x:number,z:number,name:string,to?:{x:number;z:number})=>void;fly:()=>void}){
 const w=ground.world,places=[{id:'village',label:'Lemuria Village',x:14,z:-21,to:{x:0,z:0}},...(w.farm??[]).map(q=>({id:'farm-'+q.id,label:PLOT_NAMES[q.id]+' (game concept)',x:q.x,z:q.z+q.r+1,to:{x:q.x,z:q.z}})),{id:'garden',label:'Garden',x:w.grounds.garden.x,z:w.grounds.garden.z+9,to:w.grounds.garden},{id:'sanctuary',label:'Your sanctuary: '+earth.plot.name,x:w.grounds.sanctuary.x,z:w.grounds.sanctuary.z+10,to:w.grounds.sanctuary},...DOORS.map(d=>{const o=outOf(d);return{id:'tide-'+d.id,label:'Tide door: '+callAt(d).title,x:o.x,z:o.z,to:{x:d.x,z:d.z}}}),...showPlaces(w,earth.tale.sights),...(w.waters??[]).map(q=>({id:q.id,label:q.name,x:q.bank.x,z:q.bank.z,to:{x:q.bank.x-Math.sin(q.bank.yaw),z:q.bank.z-Math.cos(q.bank.yaw)}}))],areas=w.areas.filter(a=>a.id!=='area-l').sort((a,b)=>Math.hypot(a.x-at.x,a.z-at.z)-Math.hypot(b.x-at.x,b.z-at.z));
 const [show,setShow]=useState({guide:true,who:true,site:true,area:true,place:false}),[picked,setPicked]=useState<Pin|null>(null),t=earth.tale;
 const all:Pin[]=[...areas.map(a=>({id:a.id,x:a.x,z:a.z,label:a.name,kind:earth.areas.includes(a.id)?'found' as const:'area' as const})),...(w.waters??[]).map(q=>({id:q.id,x:q.bank.x,z:q.bank.z,label:q.name,kind:'place' as const})),...showPlaces(w,earth.tale.sights).map(q=>({id:q.id,x:q.to.x,z:q.to.z,label:q.label,kind:'place' as const})),...(w.farm??[]).map(q=>({id:'farm-'+q.id,x:q.x,z:q.z,label:PLOT_NAMES[q.id],kind:'place' as const})),
  ...SITES.map(s=>({id:s.id,x:s.x,z:s.z,label:s.name+' · '+((t.sites[s.id]??0)>=3?'mended':(t.sites[s.id]??0)+' of 3'),kind:'site' as const})),...PEOPLE.filter(q=>t.met.includes(q.id)).map(q=>({id:q.id,x:q.at.x,z:q.at.z,label:q.name+', '+q.role.toLowerCase(),kind:'who' as const})),...shownPlaces(t).map(d=>({id:d.line,x:d.at.x,z:d.at.z,label:d.name,kind:'guide' as const}))];
 const pins=useMemo<Pin[]>(()=>[...all.filter(p=>show[p.kind==='found'?'area':p.kind as keyof typeof show]),...(w.farm??[]).map(q=>({id:'farm-'+q.id,x:q.x,z:q.z,label:PLOT_NAMES[q.id],kind:'place' as const})),...(goal?[{id:'goal',x:goal.x,z:goal.z,label:'Next: '+goal.label,kind:'goal' as const}]:[]),{id:'you',x:at.x,z:at.z,label:'You',kind:'you'}],[show,t,goal,at.x,at.z,earth.areas]);// eslint-disable-line react-hooks/exhaustive-deps -- `all` follows these
 const near=(p:Pin)=>[...shownPlaces(t)].sort((a,b)=>Math.hypot(a.at.x-p.x,a.at.z-p.z)-Math.hypot(b.at.x-p.x,b.at.z-p.z))[0],go=(p:Pin)=>{const a=areas.find(q=>q.id===p.id&&(p.kind==='found')),l=places.find(q=>q.id===p.id&&p.kind==='place'),d=p.kind==='guide'?shownPlaces(t).find(q=>q.line===p.id)!:near(p);if(a)travel(a.x+5,a.z+5,a.name,a);else if(l)travel(l.x,l.z,l.label,l.to);else travel(d.at.x,d.at.z,d.name,p.kind==='guide'?d.to:p)};
 return<><EarthMap ground={ground} pins={pins} yaw={yaw} pick={setPicked}/>
  <div className="earth-picked" aria-live="polite">{picked?<><span><b>{picked.label}</b><small className="earth-dim"> {distance(at,picked)} {cardinal(bearing(at,picked)??0)}</small></span>{picked.kind==='area'?<small>Walk there first</small>:<button type="button" data-testid="earth-pick-go" onClick={()=>go(picked)}>{picked.kind==='guide'||picked.kind==='place'||picked.kind==='found'?'Go here':'Go to '+near(picked).name}</button>}</>:<span className="earth-dim">Choose a mark to see what it is. Drag to move the map.</span>}</div>
  <div className="earth-row" role="group" aria-label="Show on the map">{([['guide','Destinations'],['who','Neighbours'],['site','Places to mend'],['area','Proposed areas'],['place','Buildings']] as const).map(([k,l])=><button key={k} type="button" aria-pressed={show[k]} onClick={()=>setShow({...show,[k]:!show[k]})}>{l}</button>)}</div>
  <p className="earth-dim">North is up. Contours every 40 m. {STATUS}. {w.credit}.{w.ways?' Dashed: footpaths. '+w.ways.note+' '+w.ways.credit:''}{(w.waters??[]).map(q=>' '+q.name+': '+q.note)}</p>
  <button type="button" onClick={fly}>Fly over the land</button><DestinationGuide game={tale} go={travel}/>
  <h3>All travel stops</h3><ul className="earth-list">{places.map(p=><li key={p.id}><span>{p.label}</span><button type="button" onClick={()=>travel(p.x,p.z,p.label,p.to)}>Go<span className="sr-only"> to {p.label}</span></button></li>)}
  {areas.map(a=>{const known=earth.areas.includes(a.id);return<li key={a.id}><span>{a.name}<small>Proposed {a.type} area · {distance(at,a)} {cardinal(bearing(at,a)??0)}</small></span>{known?<button type="button" onClick={()=>travel(a.x+5,a.z+5,a.name,a)}>Go<span className="sr-only"> to {a.name}</span></button>:<small>Walk there first</small>}</li>})}</ul></>;
}

function Pack({setPlot,say,earth,change,did,seed,setSeed,pick,setPick}:{setPlot:(p:Plot)=>void;say:(t:string)=>void;earth:Earth;change:(f:(e:Earth)=>Earth)=>void;did:(d:Doing)=>void;seed:SpeciesId;setSeed:(s:SpeciesId)=>void;pick:PieceId;setPick:(p:PieceId)=>void}){
 const g=earth.garden,[name,setName]=useState(earth.plot.name),[code,setCode]=useState(''),[msg,setMsg]=useState('');
 return<><h3>Garden stores</h3><p>Water {g.stores.water} · Compost {g.stores.compost} · Mulch {g.stores.mulch} · Harvest baskets {g.stores.harvest}</p>
  <h3>Seeds</h3><div className="earth-choices">{SPECIES.map(s=><button key={s.id} type="button" aria-pressed={seed===s.id} onClick={()=>setSeed(s.id)}><b>{s.name} × {g.stores.seeds[s.id]}</b><small>{species(s.id).why}</small></button>)}</div>
  <h3>Your sanctuary</h3><form onSubmit={e=>{e.preventDefault();const n=cleanName(name);setName(n);change(q=>({...q,plot:{...q.plot,name:n}}));did({kind:'style',what:'name'})}}><label>Name <input value={name} maxLength={32} onChange={e=>setName(e.target.value)}/></label><button type="submit">Save name</button></form>
  <div className="earth-row" role="group" aria-label="Ground">{GROUNDS.map(o=><button key={o.id} type="button" aria-pressed={earth.plot.ground===o.id} onClick={()=>{setPlot({...earth.plot,ground:o.id});did({kind:'style',what:'ground'})}}><i style={{background:o.colour}}/>{o.label}</button>)}</div>
  <div className="earth-row" role="group" aria-label="Accent colour">{ACCENTS.map(o=><button key={o.id} type="button" aria-pressed={earth.plot.accent===o.id} onClick={()=>{setPlot({...earth.plot,accent:o.id});did({kind:'style',what:'accent'})}}><i style={{background:o.colour}}/>{o.label}</button>)}</div>
  <h3>Pieces</h3><p className="earth-dim">Choose one, walk into your sanctuary and use it where the outline is green. It is a private design in a game: it claims no land and nothing is planned there.</p>
  <div className="earth-choices">{PIECES.map(p=>{const open=openedPiece(earth.progress,p.id);return<button key={p.id} type="button" disabled={!open} aria-pressed={pick===p.id} onClick={()=>setPick(p.id)}><b>{p.label}</b><small>{open?earth.plot.items.filter(i=>i.piece===p.id).length+' of '+p.max+' placed':'Opens after '+p.after!.done+' '+p.after!.theme.toLowerCase()+(p.after!.done===1?' mission':' missions')}</small></button>})}</div>
  <h3>Share a design</h3><p className="earth-dim">A code holds only pieces and colours: no name, account or place. Loading one replaces your design; Undo brings yours back.</p>
  <div className="earth-row"><button type="button" onClick={()=>{const c=shareCode(earth.plot);setCode(c);navigator.clipboard?.writeText(c).then(()=>setMsg('Code copied.'),()=>setMsg('Copy the code from the box.'));if(!navigator.clipboard)setMsg('Copy the code from the box.')}}>Make a code</button></div>
  <form onSubmit={e=>{e.preventDefault();const r=fromCode(code,earth.plot,id=>openedPiece(earth.progress,id));if(!r){setMsg('That is not a sanctuary code.');return}setPlot(r.plot);setMsg('');say('Design loaded: '+r.plot.items.length+' pieces'+(r.skipped?', '+r.skipped+' left out until you open them':'')+'.')}}><label>Design code <input value={code} maxLength={400} spellCheck={false} onChange={e=>setCode(e.target.value)}/></label><button type="submit" disabled={!code}>Load this design</button></form><p role="status">{msg}</p></>;
}

function GuideSheet({earth,line,on,toggle}:{earth:Earth;line:string;on:boolean;toggle:(v:boolean)=>void}){
 const [topic,setTopic]=useState<Topic>('explore');
 return<><p className="earth-note"><b>{GUIDE_LABEL}.</b> {GUIDE_NOTE}</p><p>{line}</p>
  <div className="earth-row" role="group" aria-label="Ask about">{([['start','Getting started'],['explore','Exploring'],['learn','Learning'],['create','Creating']] as const).map(([id,l])=><button key={id} type="button" aria-pressed={topic===id} onClick={()=>setTopic(id)}>{l}</button>)}</div>
  <ul>{ideas(topic,earth.progress).map(i=><li key={i}>{i}</li>)}</ul>{topic==='start'&&<ul>{FIRST_STEPS.map(s=><li key={s.id}>{earth.learned.includes(s.id)?'✓ ':''}{s.text}: {s.keys}; touch: {s.touch.toLowerCase()}; gamepad: {s.pad}</li>)}</ul>}
  <label className="earth-check"><input type="checkbox" checked={on} onChange={e=>toggle(e.target.checked)}/>Show tips while I play</label></>;
}

function Settings({scope,signedIn,earth,change,view,setView,lock,load,say}:{scope:string;signedIn:boolean;earth:Earth;change:(f:(e:Earth)=>Earth)=>void;view:View;setView:(v:View)=>void;lock:()=>void;load:(e:Earth)=>void;say:(t:string)=>void}){
 const c=earth.comfort,set=(p:Partial<Comfort>)=>change(e=>({...e,comfort:{...e.comfort,...p}})),keys=keysFrom(earth.keys),[wait,setWait]=useState<Action|null>(null),[msg,setMsg]=useState(''),[points]=useState(()=>{try{return readCheckpoints(localStorage,scope)}catch{return[]}});
 const check=(k:'invert'|'reduced'|'largeText'|'contrast'|'indoorFirst'|'hold',label:string)=><label className="earth-check"><input type="checkbox" checked={c[k]} onChange={e=>set({[k]:e.target.checked})}/>{label}</label>;
 useEffect(()=>{if(!wait)return;const on=(e:KeyboardEvent)=>{if(e.code!=='Escape'){const n=rebind(keysFrom(earth.keys),wait,e.code);if(n){change(q=>({...q,keys:n}));setMsg('')}else setMsg('That key is kept for the game screen. Choose another.')}setWait(null)};return hearKey(on)},[wait,earth.keys,change]);
 return<><h3>View</h3><div className="earth-row" role="group" aria-label="View">{VIEWS.map(v=><button key={v} type="button" aria-pressed={view===v} onClick={()=>setView(v)}>{VIEW_NAMES[v]}</button>)}<button type="button" onClick={lock}>Mouse look (Escape frees the mouse)</button></div>
  <label>Look speed <input type="range" style={fill(c.sensitivity,.3,2.5)} min={.3} max={2.5} step={.1} value={c.sensitivity} onChange={e=>set({sensitivity:Number(e.target.value)})}/></label>
  <label>Sound <input type="range" style={fill(c.volume,0,1)} min={0} max={1} step={.05} value={c.volume} onChange={e=>set({volume:Number(e.target.value)})}/> <small>{c.volume?Math.round(c.volume*100)+"%":"off"}</small></label>
  <label>Detail <select value={c.detail} onChange={e=>set({detail:e.target.value as Comfort['detail']})}><option value="auto">Automatic</option><option value="ultra">Ultra (needs a strong graphics card)</option><option value="rich">High</option><option value="light">Low</option></select></label>
  {check('invert','Invert up and down')}{check('indoorFirst','Your eyes indoors')}{check('hold','Hold to run (off: press once)')}{check('reduced','Reduce motion')}{check('largeText','Larger text')}{check('contrast','Stronger contrast')}
  <h3>Keys</h3><p className="earth-dim">Arrow keys always move. Choose a key to change it; two actions swap if they clash.</p><ul className="earth-list">{ACTIONS.map(a=><li key={a.id}><span>{a.label}</span><button type="button" aria-label={'Change key for '+a.label} onClick={()=>setWait(a.id)}>{wait===a.id?'Press a key…':keyName(keys[a.id])}</button></li>)}</ul><p role="status">{msg}</p><button type="button" onClick={()=>change(e=>({...e,keys:{}}))}>Restore keys</button>
  <h3>Gamepad</h3><ul>{PAD_HELP.map(([a,b])=><li key={a}>{a}: {b}</li>)}</ul>
  <h3>Your save</h3><p className="earth-dim">Kept on this device, separately for each account. A backup file lets you keep or move it.</p><div className="earth-row"><button type="button" onClick={()=>void exportEarth(earth).then(t=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'application/json'}));a.download='living-earth-backup.json';a.click();window.setTimeout(()=>URL.revokeObjectURL(a.href),4000)}).catch(()=>setMsg('This browser could not make a backup.'))}>Download backup</button>
  <label className="earth-file">Restore backup<input type="file" accept="application/json,.json" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void f.text().then(importEarth).then(q=>{load(q);setMsg('');say('Backup restored.')}).catch(x=>setMsg(x instanceof Error?x.message:'That backup could not be read.'))}}/></label></div>
  <h3>Checkpoints</h3><p className="earth-dim">The last three quests you finished. Going back restores the whole game on this device to that moment.{signedIn?' Quests your account already holds stay finished.':''}</p>{points.length?<ul className="earth-list" data-testid="earth-checkpoints">{points.map(c=><li key={c.at+c.title}><span>{c.title}<small>{ago(c.at)}</small></span><button type="button" onClick={()=>{load({...c.earth,comfort:earth.comfort,keys:earth.keys});say('Back to: '+c.title+'.')}}>Go back<span className="sr-only"> to {c.title}</span></button></li>)}</ul>:<p className="earth-dim">None yet.</p>}</>;
}

/** The dance wheel: four dances, picked by click, tap or the keys 1-4 while it is open (the game screen's number keys
 *  wait while any dialog is open). Esc closes it. */
