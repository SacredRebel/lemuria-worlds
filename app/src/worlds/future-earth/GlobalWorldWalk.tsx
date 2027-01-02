import {SteadyClock} from '../../shared/spatial/SteadyClock';
import type {PilotClip} from '../../avatar-pack/avatar-pilot.mjs';
import {GameObjective} from '../../game/GameObjective';
import {onlineRoomsAvailable} from '../../multiplayer/realtime';
import {WorldCanvasBoundary} from '../seven-worlds/WorldCanvasBoundary';
import {SanctuaryCourtyard} from '../sanctuary/SanctuaryCourtyard';
import {moveInSanctuary} from '../sanctuary/sanctuary-movement';
import {CourtyardWalker,holdFrom,type Holds,type Place} from '../sanctuary/CourtyardWalker';
import {CourtyardNature,Contact,Pace,Shadowed,type Detail} from '../sanctuary/CourtyardNature';
import {CourtyardGates} from '../sanctuary/CourtyardDetails';
import {CourtyardLife} from '../sanctuary/CourtyardLife';
import {startCourtyardSound} from '../sanctuary/courtyard-sound';
import {sanctuaryBasin} from '../sanctuary/sanctuary-movement';
import {WalkStick} from '../../game/WalkStick';import {asMade,type KitMotion} from '../../game/kit-walk';import {runs} from '../../game/walk-thumb';
import {addStep,letGo,restingMotion,sliding} from '../sanctuary/courtyard-motion';
import {ExplorerBody} from '../sanctuary/ExploreRig';import {bend,controls} from '../sanctuary/explore';
import {useIdentity} from '../../plugs/identity';
import {useWorldGamepad} from '../../shared/hooks/useWorldGamepad';
import {CAMPAIGN_CHANGED,addOnce,campaignActivities,campaignKey,courtyardGates,joinJourney,decodeCampaign,encodeCampaign,readCampaign,type JourneyLog} from '../../game/sanctuary-campaign';
import {activityForGate,activitiesAtGate,gateForActivity,gateTitles,journeyChapters,fieldNoteTopics,JOURNEY_CHAPTERS,nextPracticeGoal,directionTo} from '../../game/game-start';
import {STOOP_THUMB,stoop,stooping,useStoop} from '../../game/stoop';
import {goLand,useWorldSide,type Side} from '../../game/new-menu/side';
import {JourneyPanel,FieldNotes,ProgressLedger,CommunityBoard,ContributionBoard} from '../../game/JourneyPanel';
import {readLibrary} from '../../shared/world-library';
import {orchardComplete} from '../sanctuary/VillageStewardship';
import {bearing} from '../../game/start-game';
import {SanctuaryCampaign} from '../sanctuary/SanctuaryCampaign';
import {CooperativePanel,CooperativeModels} from '../../game/CooperativeWorld';
import {useCooperativeWorld} from '../../game/useCooperativeWorld';
import {GardenPlots} from '../../game/GardenPlots';
import {gardenResources,tendPlot,plots,type PlotId} from '../../game/garden-challenge';
import {ActivityPlayer} from '../../game/ActivityPlayer';
import {RegenerationStations} from '../../game/RegenerationStations';
import {canPlay,startActivity,type PlayState} from '../../game/world-activities';
import {SanctuaryAssetScene} from '../sanctuary/SanctuaryAssetScene';
import {Link} from 'react-router-dom';
import {isWorldInputPaused,useWorldInput} from '../../plugs/world-input';
import {useEffect,useRef,useState,type PointerEvent as ReactPointerEvent} from 'react';
import {Canvas} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import type {WebGLRenderer} from 'three';
import {RegionLandscape,hill,JourneyCamera,ENTRY_OFFSET} from '../seven-worlds/RegionLandscape';
import {useHumanAvatar} from '../../avatar-pack/HumanAvatarContext';
import {Character} from '../../avatar-pack/Character';
import {RemoteTraveler,RemoteFigure} from '../../multiplayer/RemoteTraveler';
import {GESTURE_MS,lastLineFrom} from '../../multiplayer/social-world';
import {useHigherSelf} from '../../avatar-pack/useHigherSelf';
import {useVerifiedProgress} from '../../shared/hooks/useVerifiedProgress';
import {useSocialWorld} from '../../multiplayer/useSocialWorld';
import {Button} from '../../shared/ui/button';
import {moveInWorld,nearest,type Portal} from './global-world';
import {WorldXR,type WorldXRMode} from '../../shared/spatial/WorldXR';
import {ArrowUp,ArrowDown,ArrowLeft,ArrowRight,MapPin} from 'lucide-react';
import {WorldSocialPanel} from '../../multiplayer/WorldSocialPanel';
import {nothingComing} from '../../game/new-menu/loaded';
const steps=[['Move north',0,-1,ArrowUp],['Move west',-1,0,ArrowLeft],['Move south',0,1,ArrowDown],['Move east',1,0,ArrowRight]] as const;
type WorldWalkProps = {portals:Portal[];color:string;onDiscover:(p:Portal)=>void;room?:string;sanctuary?:boolean;startShared?:boolean;onExit?:()=>void;asleep?:boolean;/** Fully hidden by a page with its own 3D: keep the player's place, free the graphics memory. */stowed?:boolean;keysOff?:boolean;/** For the one game menu: the name of this place and the pages it brings along. */place?:string;rows?:Side['rows']};

export function GlobalWorldWalk(props: WorldWalkProps) {
 const {session,loading}=useIdentity();
 if(props.sanctuary && loading) return <p role="status">Loading sanctuary…</p>;
 const saveKey = props.sanctuary ? campaignKey(session?.user.id ?? 'guest') : undefined;
 return <WorldWalk key={saveKey ?? props.room} saveKey={saveKey} {...props}/>;
}

/** The open land of a region: nothing stands between the player and the camera but the hills at its edge. */
const region:Place={blockers:[],low:[],land:hill,back:4.3,pitch:.12};
function WorldWalk({portals,color,onDiscover:notifyDiscovery,room='sandbox',sanctuary=false,startShared=false,onExit,asleep=false,stowed=false,keysOff=false,place,rows:brought,saveKey}:WorldWalkProps & {saveKey?:string}){
 const [initialCampaign]=useState(()=>saveKey?readCampaign(saveKey):decodeCampaign(null));
 const {value}=useHigherSelf();const {model}=useHumanAvatar();const {data}=useVerifiedProgress();const [position,setPosition]=useState({x:0,z:0}),[follow,setFollow]=useState(true);
 const [social,setSocial]=useState(false),[online,setOnline]=useState(false),[selected,setSelected]=useState<string|null>(null),[renderer,setRenderer]=useState<WebGLRenderer|null>(null),[xr,setXR]=useState<WorldXRMode|null>(null);
 const {session}=useIdentity();const [shared,setShared]=useState(()=>Boolean(startShared&&onlineRoomsAvailable(Boolean(session))));const world=useSocialWorld(room,position,!xr&&(shared||social),shared);const coop=useCooperativeWorld(shared&&world.connected);const peers=world.peers;const actual=(shared||online)&&world.connected?world.position:position;const close=nearest(actual.x,actual.z,portals);const [activityId,setActivityId]=useState<string|null>(null),[progress,setProgress]=useState<Record<string,PlayState>>(initialCampaign.activities);const [garden,setGarden]=useState(initialCampaign.garden),[tool,setTool]=useState<'seed'|'water'>('seed');const resources=gardenResources(garden);const nearbyPlot=plots.find(p=>canPlay(actual,p)&&garden[p.id]<2)??plots.find(p=>canPlay(actual,p));const applyPlotTool=(id:PlotId)=>setGarden(s=>tendPlot(s,id,actual,tool));const currentActivity=campaignActivities.find(a=>a.id===activityId);const target=currentActivity&&portals.find(p=>p.id===gateForActivity(currentActivity.id));const activeActivity=currentActivity&&target&&canPlay(actual,target)?currentActivity:null;
 const [worldAction,setWorldAction]=useState<PilotClip>('Idle');
 useEffect(()=>{const g=world.myGesture;if(!g)return;setWorldAction(g.name);const timer=window.setTimeout(()=>setWorldAction('Idle'),GESTURE_MS);return()=>window.clearTimeout(timer)},[world.myGesture]);
 useEffect(()=>{if(selected&&!peers.some(p=>p.id===selected))setSelected(null)},[selected,peers]);
 useEffect(()=>{setSelected(null)},[room,session?.user.id,shared,online]);
 const [journey,setJourney]=useState<JourneyLog>(initialCampaign.journey);const campaign={garden,activities:progress,journey};const [createdWorld,setCreatedWorld]=useState(()=>sanctuary&&readLibrary(session?.user.id??'preview').length>0);const journeyContext={createdWorld};const [orchardDone,setOrchardDone]=useState(()=>sanctuary&&orchardComplete(session?.user.id??'guest'));
 // The world stays open behind every page: take in what those pages saved, or the next save here would undo it.
 useEffect(()=>{if(!saveKey)return;const join=()=>setJourney(j=>joinJourney(j,readCampaign(saveKey).journey));window.addEventListener(CAMPAIGN_CHANGED,join);return()=>window.removeEventListener(CAMPAIGN_CHANGED,join)},[saveKey]);
 useEffect(()=>{if(!sanctuary||asleep||keysOff)return;setCreatedWorld(readLibrary(session?.user.id??'preview').length>0);setOrchardDone(orchardComplete(session?.user.id??'guest'))},[sanctuary,asleep,keysOff,session?.user.id]);
 const [feedback,setFeedback]=useState(''),[board,setBoard]=useState<'community'|'contribution'>('community');
 const mark=(flag:'moved'|'camera'|'interacted'|'social'|'contribution')=>{if(sanctuary)setJourney(j=>j[flag]?j:({...j,[flag]:true} as JourneyLog))};
 useEffect(()=>{if(!feedback)return;const t=window.setTimeout(()=>setFeedback(''),4500);return()=>window.clearTimeout(t)},[feedback]);
 const chaptersDone=sanctuary?journeyChapters(campaign,journeyContext).filter(c=>c.done):[];const doneKey=chaptersDone.map(c=>c.id).join();const chaptersSeen=useRef(doneKey);
 // Announce the chapter that has just been finished (chapters can finish out of order), and the journey only at the last one.
 useEffect(()=>{const seen=chaptersSeen.current.split(',');const fresh=chaptersDone.filter(c=>!seen.includes(c.id));if(fresh.length){const last=fresh[fresh.length-1];setFeedback('Chapter '+last.number+' complete: '+last.title+(chaptersDone.length===JOURNEY_CHAPTERS?' · Journey complete':''))}chaptersSeen.current=doneKey},[doneKey]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(!sanctuary||!close||!(courtyardGates as readonly string[]).includes(close.id))return;if(journey.gates.includes(close.id))return;setFeedback('Discovered the '+gateTitles[close.id]+' gate · '+(journey.gates.length+1)+'/4');setJourney(j=>({...j,gates:addOnce(j.gates,close.id)}))},[sanctuary,close?.id]);// eslint-disable-line react-hooks/exhaustive-deps
 function openBoard(next:'community'|'contribution'){setBoard(next);setDrawer('social');mark(next==='community'?'social':'contribution')}
 const [sprint,setSprint]=useState(false),[drawer,setDrawer]=useState<'none'|'controls'|'social'>('none'),[discovered,setDiscovered]=useState<Portal|null>(null),[economy,setEconomy]=useState(false),[socialView,setSocialView]=useState<'chat'|'people'|'portals'>('chat'),[socialRequest,setSocialRequest]=useState(0),[roomConsent,setRoomConsent]=useState(false);
 function showSocial(view:'chat'|'people'|'portals'){setDrawer('social');setBoard('community');setSocialView(view);setSocialRequest(n=>n+1);if(view!=='portals')mark('social')}
 function onDiscover(portal:Portal){notifyDiscovery(portal);setDiscovered(portal);setDrawer('social')}
 useEffect(()=>{if(activeActivity)setDrawer('controls')},[activeActivity]);
 const heldKeys=useRef(new Set<string>()),renderedPosition=useRef<{x:number;z:number}|null>(null);
 const inputPaused=useWorldInput(()=>{heldKeys.current.clear();setSprint(false);if(isWorldInputPaused()&&!xr&&!shared&&!online&&renderedPosition.current)setPosition({...renderedPosition.current})},()=>!xr&&!shared&&!online);
 // Back on the land an exercise that was still open is put away; what was answered is kept.
 useEffect(()=>{if(!inputPaused)setActivityId(null)},[inputPaused]);
 const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 // Alone the player walks smoothly; shared rooms keep whole steps, because the server checks them.
 const smooth=!shared&&!online&&!xr;
 const [firstMotion]=useState(()=>restingMotion({x:0,z:0},sanctuary?undefined:sliding(moveInWorld))),motion=useRef(firstMotion),holds=useRef<Holds>(new Map()),running=useRef(false),longPress=useRef(false);
 // The thumbs: the jump of the village (../sanctuary), and Run stays on until it is pressed again, as there. Alone only: a shared room knows whole steps.
 const [body]=useState(()=>({...controls(),reduced:reducedMotion})),[runOn,setRunOn]=useState(false),keep=useRef(false),[run]=useState(()=>({get current(){return running.current||keep.current},get keep(){return keep.current}}));
 const hop=()=>{const now=performance.now();if(!isWorldInputPaused()&&now-body.jump>=800){setWorldAction('Idle');body.jump=now;if(!asMade()){(motion.current as KitMotion).jump=true;body.high=0}}};
 useStoop(!!smooth);
 const toggleRun=()=>{keep.current=!keep.current;setRunOn(keep.current)};
 // The full landscape is for the flat screen; AR and VR keep the light one.
 const landscape=sanctuary&&!xr;const [small]=useState(()=>window.matchMedia('(pointer: coarse), (max-width: 640px)').matches);const [lighter,setLighter]=useState(0);const detail:Detail=economy?'saver':(['full','phone','saver'] as const)[Math.min(2,lighter+(small?1:0))];
 const [sound,setSound]=useState(false);
 useEffect(()=>{if(!sound||!landscape||asleep)return;return startCourtyardSound(()=>Math.hypot(motion.current.x-sanctuaryBasin.x,motion.current.z-sanctuaryBasin.z))},[sound,landscape,asleep]);
 const [view,setView]=useState({quarter:0,heading:0});const quarter=smooth?view.quarter:0;
 const movePlayer=(x:number,z:number,running=false)=>{if(isWorldInputPaused()||xr||activeActivity)return;mark('moved');setWorldAction('Idle');if(smooth){setPosition(addStep(motion.current,x,z));return}setPosition(p=>sanctuary
  ?moveInSanctuary(p,x,z,running?1.65:1)
  :moveInWorld(p,x,z))};
 const [saved,setSaved]=useState(true);
 useEffect(()=>{
  if(!saveKey)return;
  try {
   localStorage.setItem(saveKey,encodeCampaign({garden,activities:progress,journey}));
   setSaved(true);
  } catch {
   setSaved(false);
  }
 },[saveKey,garden,progress,journey]);

 function interact(){
  if(isWorldInputPaused()||xr||activeActivity)return;
  if(sanctuary&&nearbyPlot&&garden[nearbyPlot.id]<2){
   const next=tendPlot(garden,nearbyPlot.id,actual,garden[nearbyPlot.id]===0?'seed':'water');
   if(next!==garden){mark('interacted');setGarden(next);const restored=gardenResources(next).restored;setFeedback(next[nearbyPlot.id]===1?'Seed planted in the '+nearbyPlot.id+' plot · interact again to water it':'The '+nearbyPlot.id+' plot is restored · '+restored+'/3'+(restored===3?' · garden complete':''))}
   return;
  }
  if(!close)return;
  mark('interacted');
  const activity=sanctuary?activityForGate(close.id,campaign):undefined;
  if(activity){setActivityId(activity.id);setFeedback(activity.title+' · choose an answer to continue')}
  else onDiscover(close);
 }
 useWorldGamepad(!xr&&!activeActivity,(x,z)=>{setSprint(false);if(!smooth){movePlayer(x,z);return}const now=performance.now();running.current=false;setWorldAction('Idle');holds.current.set('gamepad',{x,z,since:holds.current.get('gamepad')?.since??now,from:holdFrom(motion.current),until:now+240})},interact,()=>holds.current.delete('gamepad'));

 useEffect(()=>{
  if(keysOff||xr||activeActivity)return;
  let lastStep=0;
  function key(e:KeyboardEvent){
   if(isWorldInputPaused()||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
   if(e.target instanceof HTMLElement&&e.target.closest('input,select,textarea,button,a,[contenteditable]'))return;
   if(e.key===' '&&smooth&&!asMade()){e.preventDefault();if(!e.repeat)hop();return}
   const label=({arrowup:'Move north',w:'Move north',arrowleft:'Move west',a:'Move west',arrowdown:'Move south',s:'Move south',arrowright:'Move east',d:'Move east'} as Record<string,string>)[e.key.toLowerCase()];
   const direction=steps.find(step=>step[0]===label);
   if(!direction)return;
   const k=e.key.toLowerCase();if(e.repeat&&!heldKeys.current.has(k))return;heldKeys.current.add(k);
   e.preventDefault();
   if(smooth){if(e.repeat)return;holds.current.set(k,{x:direction[1],z:direction[2],since:e.timeStamp,from:holdFrom(motion.current)});running.current=e.shiftKey;setWorldAction('Idle');return}
   const sprinting=sanctuary&&!shared&&!online&&e.shiftKey;
   const now=performance.now();
   if(e.repeat&&now-lastStep<(sprinting?175:245))return;
   lastStep=now;
   setSprint(sprinting);setWorldAction('Idle');if(sanctuary)setJourney(j=>j.moved?j:{...j,moved:true});
   setPosition(p=>sanctuary?moveInSanctuary(p,direction[1],direction[2],sprinting?1.65:1):moveInWorld(p,direction[1],direction[2]));
  }
  const walked=holds.current;
  const up=(e:KeyboardEvent)=>{const k=e.key.toLowerCase();heldKeys.current.delete(k);if(k==='shift')running.current=false;const h=walked.get(k);walked.delete(k);
   // A quick tap is one whole step, the way the key points on screen.
   if(h&&!walked.size&&!isWorldInputPaused()&&letGo(motion.current,h,e.timeStamp))setJourney(j=>j.moved?j:{...j,moved:true})};
  const shift=(e:KeyboardEvent)=>{if(e.key==='Shift')running.current=true};
  const clear=()=>{heldKeys.current.clear();walked.clear();running.current=false;setSprint(false)};
  // Phones switching apps fire visibilitychange/pagehide, often with no window blur (always so inside a frame), so a
  // key held at that moment would otherwise be treated as still held on return. Same recovery as the Sanctuary walker.
  const visibility=()=>{if(document.hidden)clear()};
  window.addEventListener('keydown',key);window.addEventListener('keydown',shift);window.addEventListener('keyup',up);window.addEventListener('blur',clear);window.addEventListener('pagehide',clear);document.addEventListener('visibilitychange',visibility);
  return()=>{clear();window.removeEventListener('keydown',key);window.removeEventListener('keydown',shift);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);window.removeEventListener('pagehide',clear);document.removeEventListener('visibilitychange',visibility)};
 },[xr,activeActivity,sanctuary,shared,online,keysOff,smooth]);

 useEffect(()=>{
  if(keysOff||xr||activeActivity||!sanctuary)return;
  function onInteractKey(e:KeyboardEvent){
   if(e.key.toLowerCase()!=='e'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
   if(e.target instanceof HTMLElement&&e.target.closest('input,select,textarea,button,a,[contenteditable]'))return;
   if(!nearbyPlot&&!close)return;
   e.preventDefault();interact();
  }
  window.addEventListener('keydown',onInteractKey);
  return()=>window.removeEventListener('keydown',onInteractKey);
 });
 /** What moves the player from inside the menu: the menu closes first, then the world is awake again. */
 const outside=goLand;
 const controlsPage=<>{activeActivity&&<ActivityPlayer key={activeActivity.id} activity={activeActivity} state={progress[activeActivity.id]??startActivity()} onChange={s=>{const was=progress[activeActivity.id]?.complete;setProgress(old=>({...old,[activeActivity.id]:s}));if(s.complete&&!was){const note=fieldNoteTopics.find(t=>t[2]===activeActivity.id);setFeedback(activeActivity.title+' complete'+(note?' · field note unlocked: '+note[1]:''))}}} onClose={()=>setActivityId(null)}/>}{sanctuary&&<JourneyPanel campaign={campaign} context={journeyContext}/>}
 <div className="flex flex-wrap items-center justify-between gap-2"><div><p role="status" aria-label="Portal position">{value.name||'Your Higher Self'} · position {Number(actual.x.toFixed(2))}, {Number(actual.z.toFixed(2))}</p><p className="text-xs text-muted-foreground">{model?'Private human 3D model active':'Stylized Lemurian preview'}{sanctuary&&<> · <Link className="underline" to="/avatar">Customize avatar</Link></>}</p></div><Button variant="ghost" onClick={outside(()=>{if(!isWorldInputPaused()){setWorldAction('Idle');setPosition({x:0,z:0})}})}>Return to center</Button></div>
 {close?<div className="flex flex-wrap gap-2"><Button onClick={()=>onDiscover(close)}>Discover {close.title}</Button>{sanctuary&&activitiesAtGate(close.id).map(a=><Button key={a.id} variant={progress[a.id]?.complete?'outline':'default'} onClick={()=>{mark('interacted');setActivityId(a.id)}}>{progress[a.id]?.complete?'Replay':'Play'} {a.title}</Button>)}</div>:<p className="text-sm text-muted-foreground">Walk near a portal with WASD, arrow keys, touch controls, or a gamepad.</p>}
 <p className="text-xs text-muted-foreground">{sanctuary&&"Hold Shift while walking to run in solo mode. "}Interact with a nearby plot or portal using E or the gamepad’s bottom face button (Cross / A).</p>
 <div className="flex items-center gap-2 rounded-xl border bg-muted/40 p-3 text-sm"><MapPin className="h-4 w-4 shrink-0 text-primary"/><span>{selected&&peers.some(p=>p.id===selected)?'Traveler selected · see People for voice and block controls':'Follow the golden portals to discover regenerative missions.'}</span></div>
 {sanctuary&&<section className="rounded-xl border bg-card p-3 space-y-2"><h3 className="font-semibold">Garden restoration challenge</h3><p className="text-sm">Walk west to the three marked plots, plant a seed and water each one. Your virtual garden changes as you play.</p><p role="status" className="text-sm">Seeds {resources.seeds} · Water {resources.water} · Plots restored {resources.restored}/3</p><div className="flex flex-wrap gap-2"><Button variant={tool==='seed'?'default':'outline'} aria-pressed={tool==='seed'} onClick={()=>setTool('seed')}>Seed tool</Button><Button variant={tool==='water'?'default':'outline'} aria-pressed={tool==='water'} onClick={()=>setTool('water')}>Water tool</Button><Button disabled={!nearbyPlot||resources.restored===3} onClick={()=>nearbyPlot&&applyPlotTool(nearbyPlot.id)}>{tool==='seed'?'Plant nearby plot':'Water nearby plot'}</Button></div>{nearbyPlot&&<p className="text-xs">Nearby plot: {nearbyPlot.id} · {['bare','seeded','watered'][garden[nearbyPlot.id]]}</p>}{resources.restored===3&&<div><p className="font-semibold">Virtual garden challenge complete.</p><button type="button" className="text-sm underline" onClick={()=>openBoard('contribution')}>Find a real soil mission on Playground</button></div>}<p className="text-xs text-muted-foreground">Local practice only. No actual seeds, water measurements, verified XP or physical restoration.</p></section>}{sanctuary&&<FieldNotes campaign={campaign}/>}<WorldXR renderer={shared||online?null:renderer} onMode={mode=>{setXR(mode);if(mode){setWorldAction('Idle');setShared(false);setRoomConsent(false);setSocial(false);setOnline(false);setSelected(null)}}}/><p className="text-xs text-muted-foreground">Leave the online room before entering immersive preview. For tracked surface placement and teleportation, use the full-scale sanctuary preview.</p></>;
 const socialPage=<><>{sanctuary&&(board==='contribution'?<ContributionBoard/>:<CommunityBoard onMeet={()=>showSocial('people')} onChat={()=>showSocial('chat')} localCount={social&&!online&&world.connected?world.peers.length:null} onlineConnected={shared&&world.connected}/>)}{sanctuary&&<div className="flex gap-2"><Button size="sm" variant={board==='community'?'default':'outline'} aria-pressed={board==='community'} onClick={()=>openBoard('community')}>Community board</Button><Button size="sm" variant={board==='contribution'?'default':'outline'} aria-pressed={board==='contribution'} onClick={()=>openBoard('contribution')}>Real contribution</Button></div>}{discovered&&<section className="rounded-xl border bg-card p-3 space-y-2"><h3 className="font-semibold">{discovered.title}</h3><p className="text-sm">{discovered.description}</p><Link className="underline" to={'/missions?category='+discovered.category}>Explore related missions</Link></section>}</><section className="rounded-xl border border-[#b6a16d] bg-card p-3 space-y-2"><p className="text-[12px] uppercase tracking-widest text-muted-foreground">Today's focus</p><h3 className="font-semibold">Regenerate together</h3><p className="text-sm">Restore the virtual garden, meet travelers or discover approved real-world missions.</p><Link className="block rounded-lg border p-2 text-sm font-medium hover:bg-accent" to="/portal/missions">Discover missions</Link><Link className="block rounded-lg border p-2 text-sm font-medium hover:bg-accent" to="/worlds/gallery">Explore seven worlds</Link>
 <div className="border-t pt-2"><h4 className="text-sm font-semibold">From practice to real impact</h4><p className="text-xs text-muted-foreground">Choose a published mission, obtain permission, submit evidence and request independent review.</p><Link className="mt-2 block text-sm underline" to="/my-missions">My accepted missions &amp; evidence</Link><Link className="mt-2 block text-sm underline" to="/portal/communities">Find communities</Link><Link className="mt-2 block text-sm underline" to="/community-design#field-kit">Prepare a field contribution</Link></div></section>{sanctuary&&<GameObjective campaign={campaign} context={journeyContext} onAction={kind=>openBoard(kind==='social'?'community':'contribution')} position={actual} portals={portals} shared={shared} connected={world.connected}/>}<section className="rounded-xl border bg-card p-3 space-y-2"><h3 className="font-semibold">Shared Lemuria</h3><p role="status" className="text-sm">{shared?world.status:'Enter with your Higher Self. Share your position and room alias only if you opt in.'}</p>{!shared&&world.onlineAvailable&&<label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={roomConsent} onChange={e=>setRoomConsent(e.target.checked)} disabled={!!xr}/>Share my alias and virtual position with approved room participants.</label>}
 <Button className="w-full" disabled={!shared&&(!!xr||!world.onlineAvailable||!roomConsent)} onClick={()=>{setShared(v=>!v);setRoomConsent(false);setSocial(false);setOnline(false);setSelected(null)}}>{shared?'Leave shared world':'Join multiplayer world'}</Button>{!world.onlineAvailable&&!shared&&<p className="text-xs text-muted-foreground">Online beta requires sign-in, approved room membership and server configuration. Local preview is available below.</p>}{shared&&<><p className='text-xs'>{world.connected?'Connected to an authorized room. Your private human model is not shared; other travelers use generic avatars.':'Waiting for server authorization or connection. No local fallback is presented as online.'}</p><p className="text-sm">{peers.length} other travelers visible</p><ul aria-label="Shared world travelers" className="space-y-1 text-xs">{peers.map(p=><li key={p.id}>{p.name} · position {Number(p.x.toFixed(2))}, {Number(p.z.toFixed(2))}</li>)}</ul></>}</section>{shared&&world.connected&&<><CooperativePanel rows={coop.rows} position={actual} status={coop.status} busy={coop.busy} onAdvance={s=>void coop.advance(s)}/></>}<WorldSocialPanel requestedView={socialView} viewRequest={socialRequest} world={world} social={shared||social} online={shared||online} setSocial={v=>{if(v&&xr)return;if(shared&&!v)setShared(false);else setSocial(v);if(!v)setOnline(false)}} setOnline={v=>{if(!xr)setOnline(v)}} position={actual} portals={portals} onDiscover={onDiscover} selected={selected} onSelect={setSelected} allowOnline={false}/>{sanctuary&&<SanctuaryCampaign campaign={campaign} saved={saved}/>}{sanctuary&&<ProgressLedger campaign={campaign} orchardDone={orchardDone} verifiedXp={data?.verifiedXp??null} signedIn={Boolean(session)}/>}</>;
 // The courtyard hands over what stays on the screen, and its two drawers are rows of the Journey.
 const goal=sanctuary?nextPracticeGoal(campaign,journeyContext):null,goalAt=goal?goal.target??(goal.portalId?portals.find(p=>p.id===goal.portalId):undefined):undefined;
 const showRow=(part:string,tab:string,id:string)=>(window as unknown as {__lemuriaMenu?:{show:(p:string,t?:string,i?:string)=>void}}).__lemuriaMenu?.show(part,tab,id);
 useWorldSide({name:place??'Courtyard of the Sanctuary',drawn:nothingComing,
  hud:()=>({goal:!goal?{icon:'worlds',name:place??'Lemuria',line:close?close.title:'Walk up to a golden gate'}:goal?{icon:goal.kind==='garden'?'leaf':goal.kind==='gate'?'worlds':'journey',name:goal.title,line:goalAt?directionTo(actual.x,actual.z,goalAt)+' · '+Math.round(Math.hypot(goalAt.x-actual.x,goalAt.z-actual.z))+' m':goal.detail.length<80?goal.detail:'Chapter '+goal.chapter+' · '+goal.chapterTitle}:null,heading:smooth?(view.heading%360+360)%360:0,marks:goalAt?[{icon:'journey',at:bearing(actual,goalAt)??0,goal:true}]:[],
   act:sanctuary&&nearbyPlot&&garden[nearbyPlot.id]<2?{icon:garden[nearbyPlot.id]?'water':'leaf',name:garden[nearbyPlot.id]?'Water the '+nearbyPlot.id+' plot':'Plant a seed in the '+nearbyPlot.id+' plot',run:interact}:close?{icon:'worlds',name:close.title,run:interact}:null,extra:[...(sanctuary&&!saved?[{icon:'lock',name:'Your progress is not being saved on this device',live:true}]:[]),...(follow?[]:[{icon:'eye',name:'Drag to look around',live:true}]),...(shared?[{icon:'people',name:world.status,live:true}]:[])],hands:{run:{on:runOn},crouch:{on:stooping()}},idle:smooth&&!activeActivity?[]:['jump','run']}),
  thumbs:[{id:'jump',icon:'jump',name:'Jump'},{id:'run',icon:'run',name:'Run'},STOOP_THUMB],thumb:(id,down)=>{if(down)(id==='jump'?hop:id==='run'?toggleRun:stoop)()},
  views:[{icon:'character',name:'Behind'},{icon:'eye',name:'Look around freely'}],view:()=>follow?0:1,setView:i=>{mark('camera');setFollow(i===0)},
  moves:([['Wave','wave','Wave'],['Sit','sit','Sit down'],['Meditation','sit','Meditation'],['Smile','heart','Smile'],['Dance','dance','Dance']] as const).filter(([id])=>['Wave','Meditation','Dance'].includes(id)||model?.animations.some(n=>n.toLowerCase()===id.toLowerCase())).map(([id,icon,name])=>({id,icon,name})),move:id=>setWorldAction(id as PilotClip),
  ways:{made:'The steps of its first version'},...(smooth?{acts:{}}:{}),
  rows:{...brought,
   'journey/missions':sanctuary?[{id:'courtyard',icon:'leaf',name:'Courtyard: garden, lessons and notes',line:goal?'Next: '+goal.title:'',group:'The Sanctuary',slot:controlsPage}]:[{id:'courtyard',icon:'foot',name:'Walking and headset',line:'Position, camera, AR and VR',group:place,slot:controlsPage}],
   'journey/people':[{id:'courtyard-people',icon:'people',name:sanctuary?'Meet in the courtyard':'Meet other travellers',line:shared?world.status:sanctuary?'Boards, chat and the shared courtyard':'Chat and people here',group:'Community',slot:socialPage}],
   'journey/found':sanctuary?[{id:'gates',icon:'worlds',name:'The four gates of the courtyard',line:journey.gates.length+' of 4 found',text:'Walk up to a golden gate to find it.',tale:{finds:courtyardGates.map(g=>(journey.gates as readonly string[]).includes(g)?{got:true,name:gateTitles[g]}:{name:'Still to find'})}}]:brought?.['journey/found']??[],
   'journey/done':sanctuary?journeyChapters(campaign,journeyContext).map(c=>({id:'chapter-'+c.id,icon:c.done?'check':'sacred',name:c.title,line:'Chapter '+c.number+' of '+JOURNEY_CHAPTERS+' · '+c.objectives.filter(o=>o.done).length+' of '+c.objectives.length,group:'The practice journey of the Sanctuary',text:c.summary,tale:{steps:c.objectives.map(o=>({name:o.title,done:o.done})),hint:'Practice only, kept on this device.'}})):[]},
  options:{'settings/graphics':{rows:[{type:'pick',icon:'gem',name:'Battery saver',value:economy?'on':'off',options:[{id:'off',name:'Off'},{id:'on',name:'On'}],set:((v:string)=>setEconomy(v==='on')) as never}],reset:()=>setEconomy(false)},
   ...(landscape?{'settings/sound':{rows:[{type:'pick' as const,icon:'sound',name:'Nature sound',value:sound?'on':'off',options:[{id:'off',name:'Off'},{id:'on',name:'On'}],set:((v:string)=>setSound(v==='on')) as never}],reset:()=>setSound(false)}}:{}),
   'settings/controls':{hint:'These keys belong to this place.',rows:([['W A S D','Walk'],['Shift','Sprint'],['Space','Jump'],['Mouse','Drag to look']] as const).map(([k,name])=>({type:'text' as const,icon:'keys',name,value:k}))}},
  mini:c=>{const x=c.getContext('2d');if(!x)return;c.dataset.own='';const n=c.width,P=(q:{x:number;z:number}):[number,number]=>[n/2+q.x*n/26,n/2+q.z*n/26];x.fillStyle='#2f5a49';x.fillRect(0,0,n,n);x.strokeStyle='rgba(236,208,143,.35)';x.lineWidth=2;for(const r of [.18,.34,.48]){x.beginPath();x.arc(n/2,n/2,n*r,0,7);x.stroke()}
   const dot=(q:{x:number;z:number},col:string,r:number)=>{const [a,b]=P(q);x.fillStyle=col;x.beginPath();x.arc(a,b,r,0,7);x.fill()};portals.forEach(q=>dot(q,'#ecd08f',7));peers.forEach(q=>dot(q,'#8dd8cc',6));if(goalAt)dot(goalAt,'#ffd34a',9);dot(actual,'#fff',8)}});
 // A lesson or a board that opens in the courtyard opens on its page of the menu.
 useEffect(()=>{if(activeActivity)showRow('journey','missions','courtyard')},[activeActivity?.id]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(drawer==='none')return;const to=drawer;setDrawer('none');if(to==='social'&&brought&&discovered){setDiscovered(null);showRow('map','study','future-page')}else if(to==='social')showRow('journey','people','courtyard-people');else showRow('journey','missions','courtyard')},[drawer]);
 return <section data-world-input={inputPaused?'paused':'ready'} className="immersive-world text-foreground">
 <div id="lemuria-world-scene" className="world-hud-canvas bg-muted"><WorldCanvasBoundary>{!stowed&&<Canvas shadows={sanctuary} frameloop={asleep?'never':'always'} dpr={economy||landscape&&detail==='saver'?1:[1,1.25]} gl={{powerPreference:'low-power'}} camera={{position:[ENTRY_OFFSET[0],1.35+ENTRY_OFFSET[1],ENTRY_OFFSET[2]],fov:52}} onCreated={({gl})=>setRenderer(gl)}><SteadyClock/>{landscape?<CourtyardNature detail={detail} calm={reducedMotion} player={motion}/>:<><hemisphereLight args={sanctuary?['#e8f5e9','#4b5141',1.75]:['#f0f4ff','#45594e',1.5]}/><directionalLight position={[-5,9,4]} color={sanctuary?'#ffe0ad':'#ffffff'} intensity={sanctuary?2.35:2.1}/>{xr!=='immersive-ar'&&<color attach="background" args={['#a7b9bc']}/>}</>}<group scale={xr==='immersive-ar'?.08:1} position={xr==='immersive-ar'?[0,-.4,-1.5]:xr==='immersive-vr'?[-actual.x,0,-actual.z-3]:[0,0,0]}>{!landscape&&<RegionLandscape color={color} sanctuary={sanctuary}/>}<Shadowed>{sanctuary&&<><SanctuaryCourtyard natural={landscape} reducedMotion={reducedMotion}/><SanctuaryAssetScene natural={landscape}/><RegenerationStations progress={progress} natural={landscape}/><GardenPlots natural={landscape} state={garden} onUse={applyPlotTool}/>{shared&&<CooperativeModels rows={coop.rows}/>}</>}{landscape?<CourtyardGates places={portals} calm={reducedMotion}/>:portals.map((p,i)=><group key={p.id} position={[p.x,0,p.z]}><mesh position={[0,.07,0]}><cylinderGeometry args={[.78,.92,.14,24]}/><meshStandardMaterial color={i%2?'#c5d5ca':'#d8c69b'} roughness={.7}/></mesh><mesh position={[0,.95,0]}><torusGeometry args={[.68,.065,12,36]}/><meshStandardMaterial color="#52b4a6" emissive="#3b9f91" emissiveIntensity={.5}/></mesh>{[-1,1].map(s=><mesh key={s} position={[s*.88,.75,0]}><cylinderGeometry args={[.13,.18,1.5,8]}/><meshStandardMaterial color="#b9ad90" roughness={.9}/></mesh>)}<mesh position={[0,1.52,0]}><boxGeometry args={[2.05,.12,.34]}/><meshStandardMaterial color="#cbb68b" roughness={.8}/></mesh></group>)}<ExplorerBody c={smooth?body:null}><Character made bend={smooth?()=>bend(body,performance.now()):undefined} motion={smooth?motion:undefined} controlledInput onRenderedPosition={p=>{renderedPosition.current=p;if(!smooth)Object.assign(motion.current,p)}} appearance={value} position={actual} animated sprint={sprint&&!shared&&!online} evolution={data?.verifiedXp??0} worldAction={worldAction}/></ExplorerBody></Shadowed>{landscape&&<Pace level={detail} onSlow={()=>setLighter(n=>n+1)}/>}{landscape&&smooth&&<Contact at={motion}/>}{landscape&&!shared&&!online&&<CourtyardLife player={motion} detail={detail} calm={reducedMotion}/>}{peers.map(p=><RemoteTraveler key={p.id} target={p}><RemoteFigure peer={p} selected={selected===p.id} line={xr?null:lastLineFrom(world.lines as readonly {from?:string;text:string;at:number}[],p.id)}/>{!xr&&<Html position={[0,2.13,0]} center distanceFactor={12}><button type="button" aria-label={'Select '+p.name} aria-pressed={selected===p.id} onPointerDown={e=>e.stopPropagation()} onClick={()=>{setSelected(p.id);showSocial('people')}} className={'min-h-11 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-medium focus-visible:ring-2 focus-visible:ring-ring '+(selected===p.id?'border-[#e6d4a1] bg-[#e6d4a1] text-[#173b32]':'border-[#8dd8cc] bg-[#133d35] text-white')}>{p.name} · {selected===p.id?'Selected':'Connect'}</button></Html>}</RemoteTraveler>)}</group>{!xr&&(smooth?<CourtyardWalker place={sanctuary?undefined:region} motion={motion} holds={holds} run={run} enabled={!activeActivity&&!asleep} follow={follow} calm={reducedMotion} position={position} onMove={p=>{mark('moved');setPosition(p)}} onQuarter={(quarter,yaw)=>{const heading=Math.round(-yaw*180/Math.PI/5)*5;setView(v=>v.quarter===quarter&&v.heading===heading?v:{quarter,heading})}}/>:<JourneyCamera position={actual} follow={follow} immersive/>)}</Canvas>}</WorldCanvasBoundary></div>
 {!xr&&<WalkStick disabled={inputPaused||!!activeActivity} onStep={smooth?undefined:(x,z)=>{setSprint(false);movePlayer(x,z)}} onMove={smooth?v=>{if(!v.x&&!v.z){if(holds.current.delete('thumb'))running.current=false;return}
  if(isWorldInputPaused())return;const h=holds.current.get('thumb');if(!h)setWorldAction('Idle');running.current=runs(v);holds.current.set('thumb',{x:v.x,z:v.z,since:h?.since??performance.now(),from:h?.from??holdFrom(motion.current)})}:undefined}/>}
 {!xr&&<div className="world-hud-movement walk-steps">
 <div role="group" aria-label="World movement">{steps.map(([,sx,sz,Icon],i)=>{const [label,x,z]=steps[(i+quarter)%4];const release=(e:ReactPointerEvent)=>{const h=holds.current.get('pad');if(!h)return;holds.current.delete('pad');longPress.current=true;if(e.type==='pointerup'&&!isWorldInputPaused())letGo(motion.current,h,e.timeStamp)};return <button key={i} type="button" aria-label={'HUD: '+label} disabled={inputPaused||!!activeActivity} onPointerDown={e=>{longPress.current=false;if(smooth){running.current=false;setWorldAction('Idle');holds.current.set('pad',{x:sx,z:sz,since:e.timeStamp,from:holdFrom(motion.current)})}}} onPointerUp={release} onPointerCancel={release} onPointerLeave={release} onContextMenu={e=>e.preventDefault()} onClick={()=>{if(longPress.current){longPress.current=false;return}setSprint(false);movePlayer(x,z)}} className={'touch-none select-none grid h-11 w-11 place-items-center rounded-full border border-white/25 hover:bg-[#32695d] focus-visible:outline focus-visible:outline-2 disabled:opacity-40 '+(i===0?'col-start-2 row-start-1':i===1?'col-start-1 row-start-2':i===2?'col-start-2 row-start-2':'col-start-3 row-start-2')}><Icon className="h-5 w-5"/></button>})}</div>
 </div>}
 {!xr&&feedback&&<p role="status" aria-live="polite" data-testid="world-feedback" className="world-hud-feedback pointer-events-none bg-[#102d28]/95 px-4 py-2 text-center text-sm text-white shadow-lg">{feedback}</p>}
 </section>
}
