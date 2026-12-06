import type {PilotClip} from '../../avatar-pack/avatar-pilot.mjs';
import {onlineRoomsAvailable} from '../../multiplayer/realtime';
import {WorldCanvasBoundary} from '../seven-worlds/WorldCanvasBoundary';
import {SanctuaryCourtyard} from '../sanctuary/SanctuaryCourtyard';
import {moveInSanctuary} from '../sanctuary/sanctuary-movement';
import {useIdentity} from '../../plugs/identity';
import {useWorldGamepad} from '../../shared/hooks/useWorldGamepad';
import {addOnce,campaignActivities,campaignKey,courtyardGates,decodeCampaign,encodeCampaign,readCampaign,type JourneyLog} from '../../game/sanctuary-campaign';
import {activityForGate,activitiesAtGate,gateForActivity,gateTitles,journeyChapters,fieldNoteTopics} from '../../game/game-start';
import {JourneyPanel,FieldNotes,ProgressLedger,CommunityBoard,ContributionBoard} from '../../game/JourneyPanel';
import {readLibrary} from '../../shared/world-library';
import {orchardComplete} from '../sanctuary/VillageStewardship';
import {GameObjective} from '../../game/GameObjective';
import {backend} from '../../shared/client';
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
import {playgroundOrigin} from '../../plugs/playground-auth';
import {isWorldInputPaused,useWorldInput} from '../../plugs/world-input';
import {useEffect,useRef,useState} from 'react';
import {Canvas} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import type {WebGLRenderer} from 'three';
import {RegionLandscape,JourneyCamera,ENTRY_OFFSET} from '../seven-worlds/RegionLandscape';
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
import {ArrowUp,ArrowDown,ArrowLeft,ArrowRight,Compass,MapPin} from 'lucide-react';
import {WorldSocialPanel} from '../../multiplayer/WorldSocialPanel';
const steps=[['Move north',0,-1,ArrowUp],['Move west',-1,0,ArrowLeft],['Move south',0,1,ArrowDown],['Move east',1,0,ArrowRight]] as const;
type WorldWalkProps = {portals:Portal[];color:string;onDiscover:(p:Portal)=>void;room?:string;sanctuary?:boolean;immersive?:boolean;startShared?:boolean;onExit?:()=>void};

export function GlobalWorldWalk(props: WorldWalkProps) {
 const {session,loading}=useIdentity();
 if(props.sanctuary && loading) return <p role="status">Loading sanctuary…</p>;
 const saveKey = props.sanctuary ? campaignKey(session?.user.id ?? 'guest') : undefined;
 return <WorldWalk key={saveKey ?? props.room} saveKey={saveKey} {...props}/>;
}

function WorldWalk({portals,color,onDiscover:notifyDiscovery,room='sandbox',sanctuary=false,immersive=false,startShared=false,onExit,saveKey}:WorldWalkProps & {saveKey?:string}){
 const [initialCampaign]=useState(()=>saveKey?readCampaign(saveKey):decodeCampaign(null));
 const {value}=useHigherSelf();const {model}=useHumanAvatar();const {data}=useVerifiedProgress();const [position,setPosition]=useState({x:0,z:0}),[active,setActive]=useState(immersive),[follow,setFollow]=useState(immersive);
 const [social,setSocial]=useState(false),[online,setOnline]=useState(false),[selected,setSelected]=useState<string|null>(null),[renderer,setRenderer]=useState<WebGLRenderer|null>(null),[xr,setXR]=useState<WorldXRMode|null>(null);
 const {session,profile}=useIdentity();const [shared,setShared]=useState(()=>Boolean(startShared&&immersive&&onlineRoomsAvailable(Boolean(session))));const world=useSocialWorld(room,position,active&&!xr&&(shared||social),shared||(!immersive&&online));const coop=useCooperativeWorld(immersive&&shared&&world.connected);const peers=world.peers;const actual=(shared||online)&&world.connected?world.position:position;const close=nearest(actual.x,actual.z,portals);const [activityId,setActivityId]=useState<string|null>(null),[progress,setProgress]=useState<Record<string,PlayState>>(initialCampaign.activities);const [garden,setGarden]=useState(initialCampaign.garden),[tool,setTool]=useState<'seed'|'water'>('seed');const resources=gardenResources(garden);const nearbyPlot=plots.find(p=>canPlay(actual,p)&&garden[p.id]<2)??plots.find(p=>canPlay(actual,p));const applyPlotTool=(id:PlotId)=>setGarden(s=>tendPlot(s,id,actual,tool));const currentActivity=campaignActivities.find(a=>a.id===activityId);const target=currentActivity&&portals.find(p=>p.id===gateForActivity(currentActivity.id));const activeActivity=currentActivity&&target&&canPlay(actual,target)?currentActivity:null;
 const [worldAction,setWorldAction]=useState<PilotClip>('Idle');
 useEffect(()=>{const g=world.myGesture;if(!g)return;setWorldAction(g.name);const timer=window.setTimeout(()=>setWorldAction('Idle'),GESTURE_MS);return()=>window.clearTimeout(timer)},[world.myGesture]);
 useEffect(()=>{if(selected&&!peers.some(p=>p.id===selected))setSelected(null)},[selected,peers]);
 useEffect(()=>{setSelected(null)},[room,session?.user.id,shared,online]);
 const [journey,setJourney]=useState<JourneyLog>(initialCampaign.journey);const campaign={garden,activities:progress,journey};const [createdWorld]=useState(()=>sanctuary&&readLibrary(session?.user.id??'preview').length>0);const journeyContext={createdWorld};const [orchardDone]=useState(()=>sanctuary&&orchardComplete());
 const [feedback,setFeedback]=useState(''),[board,setBoard]=useState<'community'|'contribution'>('community');
 const mark=(flag:'moved'|'camera'|'interacted'|'social'|'contribution')=>{if(sanctuary)setJourney(j=>j[flag]?j:({...j,[flag]:true} as JourneyLog))};
 useEffect(()=>{if(!feedback)return;const t=window.setTimeout(()=>setFeedback(''),4500);return()=>window.clearTimeout(t)},[feedback]);
 const chaptersDone=sanctuary?journeyChapters(campaign,journeyContext).filter(c=>c.done):[];const chapterCount=useRef(chaptersDone.length);
 useEffect(()=>{if(chaptersDone.length>chapterCount.current){const last=chaptersDone[chaptersDone.length-1];setFeedback('Chapter '+last.number+' complete: '+last.title+(chaptersDone.length===7?' · Journey complete':''))}chapterCount.current=chaptersDone.length},[chaptersDone.length]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(!sanctuary||!close||!(courtyardGates as readonly string[]).includes(close.id))return;if(journey.gates.includes(close.id))return;setFeedback('Discovered the '+gateTitles[close.id]+' gate · '+(journey.gates.length+1)+'/4');setJourney(j=>({...j,gates:addOnce(j.gates,close.id)}))},[sanctuary,close?.id]);// eslint-disable-line react-hooks/exhaustive-deps
 function openBoard(next:'community'|'contribution'){setBoard(next);setHud('full');setDrawer('social');mark(next==='community'?'social':'contribution')}
 const [sprint,setSprint]=useState(false),[hud,setHud]=useState<'full'|'minimal'|'cinematic'>('full'),[drawer,setDrawer]=useState<'none'|'controls'|'social'>('none'),[discovered,setDiscovered]=useState<Portal|null>(null),[economy,setEconomy]=useState(false),[socialView,setSocialView]=useState<'chat'|'people'|'portals'>('chat'),[socialRequest,setSocialRequest]=useState(0),[roomConsent,setRoomConsent]=useState(false);
 function showSocial(view:'chat'|'people'|'portals'){setHud('full');setDrawer('social');setBoard('community');setSocialView(view);setSocialRequest(n=>n+1);if(view!=='portals')mark('social')}
 function onDiscover(portal:Portal){notifyDiscovery(portal);if(immersive){setDiscovered(portal);setHud('full');setDrawer('social')}}
 function changeHud(next:typeof hud){setActivityId(null);setHud(next);setDrawer('none')}
 useEffect(()=>{if(immersive&&activeActivity){setHud('full');setDrawer('controls')}},[immersive,activeActivity]);
 useEffect(()=>{if(!immersive)return;function escape(e:KeyboardEvent){if(e.key==='Escape'){setActivityId(null);setHud('full');setDrawer('none')}}window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape)},[immersive]);
 const heldKeys=useRef(new Set<string>()),renderedPosition=useRef<{x:number;z:number}|null>(null);
 const inputPaused=useWorldInput(()=>{heldKeys.current.clear();setSprint(false);if(isWorldInputPaused()&&!xr&&!shared&&!online&&renderedPosition.current)setPosition({...renderedPosition.current})},()=>!xr&&!shared&&!online);
 const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const movePlayer=(x:number,z:number,running=false)=>{if(isWorldInputPaused()||xr||activeActivity)return;mark('moved');setWorldAction('Idle');setPosition(p=>sanctuary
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
 useWorldGamepad(active&&!xr&&!activeActivity,(x,z)=>{setSprint(false);movePlayer(x,z)},interact);

 useEffect(()=>{
  if(!active||xr||activeActivity)return;
  let lastStep=0;
  function key(e:KeyboardEvent){
   if(isWorldInputPaused()||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
   if(e.target instanceof HTMLElement&&e.target.closest('input,select,textarea,button,a,[contenteditable]'))return;
   const label=({arrowup:'Move north',w:'Move north',arrowleft:'Move west',a:'Move west',arrowdown:'Move south',s:'Move south',arrowright:'Move east',d:'Move east'} as Record<string,string>)[e.key.toLowerCase()];
   const direction=steps.find(step=>step[0]===label);
   if(!direction)return;
   const k=e.key.toLowerCase();if(e.repeat&&!heldKeys.current.has(k))return;heldKeys.current.add(k);
   e.preventDefault();
   const running=sanctuary&&!shared&&!online&&e.shiftKey;
   const now=performance.now();
   if(e.repeat&&now-lastStep<(running?175:245))return;
   lastStep=now;
   setSprint(running);setWorldAction('Idle');if(sanctuary)setJourney(j=>j.moved?j:{...j,moved:true});
   setPosition(p=>sanctuary?moveInSanctuary(p,direction[1],direction[2],running?1.65:1):moveInWorld(p,direction[1],direction[2]));
  }
  const up=(e:KeyboardEvent)=>heldKeys.current.delete(e.key.toLowerCase());const clear=()=>{heldKeys.current.clear();setSprint(false)};
  // Phones switching apps fire visibilitychange/pagehide, often with no window blur (always so inside a frame), so a
  // key held at that moment would otherwise be treated as still held on return. Same recovery as the Sanctuary walker.
  const visibility=()=>{if(document.hidden)clear()};
  window.addEventListener('keydown',key);window.addEventListener('keyup',up);window.addEventListener('blur',clear);window.addEventListener('pagehide',clear);document.addEventListener('visibilitychange',visibility);
  return()=>{clear();window.removeEventListener('keydown',key);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);window.removeEventListener('pagehide',clear);document.removeEventListener('visibilitychange',visibility)};
 },[active,xr,activeActivity,sanctuary,shared,online]);

 useEffect(()=>{
  if(!active||xr||activeActivity||!sanctuary)return;
  function onInteractKey(e:KeyboardEvent){
   if(e.key.toLowerCase()!=='e'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
   if(e.target instanceof HTMLElement&&e.target.closest('input,select,textarea,button,a,[contenteditable]'))return;
   if(!nearbyPlot&&!close)return;
   e.preventDefault();interact();
  }
  window.addEventListener('keydown',onInteractKey);
  return()=>window.removeEventListener('keydown',onInteractKey);
 });
 return <section data-world-input={inputPaused?'paused':'ready'} data-hud={immersive?hud:undefined} data-drawer={immersive?drawer:undefined} data-activity={immersive&&activeActivity?'active':undefined} className={immersive?'immersive-world text-foreground':'rounded-2xl border bg-card p-3 sm:p-5 space-y-4'}><div className={'flex flex-wrap items-center justify-between gap-3 '+(immersive?'world-hud-header':'')}><div><p className="text-xs uppercase tracking-widest text-muted-foreground">{sanctuary?'World 001 · Lemuria':'Lemuria · living worlds'}</p><h2 className="text-2xl font-semibold">{immersive?'Central Lemurian Sanctuary':'Explore in 3D'}</h2><p className="text-sm text-muted-foreground">Concept landscape · social and headset previews are experimental.</p></div><div className="flex items-center gap-2">{immersive&&playgroundOrigin&&<Button asChild variant="outline"><a href={playgroundOrigin} target={window.parent!==window?'_blank':undefined} rel="noopener noreferrer">Playground</a></Button>}<Button disabled={!!xr} onClick={()=>{if(immersive&&onExit){onExit();return}setActive(v=>!v);setSocial(false);setOnline(false);setSelected(null);setRenderer(null)}}>{immersive?'Exit world':active?'Close 3D world':'Enter 3D world'}</Button></div></div>{immersive&&<nav aria-label="World portal navigation" className="world-hud-nav flex items-center gap-2 rounded-2xl border border-[#527a69] bg-[#153b35] p-2 text-[#f7f0df]">
 <button type="button" aria-controls="world-hud-controls" aria-expanded={drawer==='controls'} onClick={()=>setDrawer(v=>v==='controls'?'none':'controls')} className="rounded-full bg-[#32695d] px-4 py-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2">Explore &amp; controls</button>
 <button type="button" onClick={()=>showSocial('people')} className="rounded-full px-4 py-3 text-sm hover:bg-[#32695d] focus-visible:outline focus-visible:outline-2">Meet</button>
 <button type="button" onClick={()=>showSocial('chat')} className="rounded-full px-4 py-3 text-sm hover:bg-[#32695d] focus-visible:outline focus-visible:outline-2">Chat</button>
 <button type="button" onClick={()=>showSocial('portals')} className="rounded-full px-4 py-3 text-sm hover:bg-[#32695d] focus-visible:outline focus-visible:outline-2">Portals</button>
 {sanctuary?<button type="button" onClick={()=>openBoard('contribution')} className="rounded-full px-4 py-3 text-sm hover:bg-[#32695d] focus-visible:outline focus-visible:outline-2">Missions</button>:<Link to="/missions" className="rounded-full px-4 py-3 text-sm hover:bg-[#32695d] focus-visible:outline focus-visible:outline-2">Missions</Link>}
 <Link to="/worlds/lemurian-sanctuary" className="rounded-full px-4 py-3 text-sm hover:bg-[#32695d] focus-visible:outline focus-visible:outline-2">AR / VR</Link>
 <Link to="/connect" className="ml-auto rounded-full px-4 py-3 text-sm hover:bg-[#32695d] focus-visible:outline focus-visible:outline-2">Connect inbox</Link>
 </nav>}{active&&<div className={immersive?'world-hud-stage':'grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_310px]'}><div className={immersive?'world-hud-main':'min-w-0 space-y-3'}>
 <div id={immersive?'lemuria-world-scene':undefined} className={immersive?'world-hud-canvas relative overflow-hidden bg-muted':'relative h-[min(58dvh,520px)] min-h-64 overflow-hidden rounded-xl border bg-muted'}><WorldCanvasBoundary><Canvas dpr={economy?1:[1,1.25]} gl={{powerPreference:'low-power'}} camera={{position:immersive?[ENTRY_OFFSET[0],1.35+ENTRY_OFFSET[1],ENTRY_OFFSET[2]]:[11,10,13],fov:immersive?52:45}} onCreated={({gl})=>setRenderer(gl)}><hemisphereLight args={sanctuary?['#e8f5e9','#4b5141',1.75]:['#f0f4ff','#45594e',1.5]}/><directionalLight position={[-5,9,4]} color={sanctuary?'#ffe0ad':'#ffffff'} intensity={sanctuary?2.35:2.1}/>{xr!=='immersive-ar'&&<color attach="background" args={['#a7b9bc']}/>}<group scale={xr==='immersive-ar'?.08:1} position={xr==='immersive-ar'?[0,-.4,-1.5]:xr==='immersive-vr'?[-actual.x,0,-actual.z-3]:[0,0,0]}><RegionLandscape color={color} sanctuary={sanctuary}/>{sanctuary&&<><SanctuaryCourtyard reducedMotion={reducedMotion}/><SanctuaryAssetScene/><RegenerationStations progress={progress}/><GardenPlots state={garden} onUse={applyPlotTool}/>{shared&&<CooperativeModels rows={coop.rows}/>}</>}{portals.map((p,i)=><group key={p.id} position={[p.x,0,p.z]}><mesh position={[0,.07,0]}><cylinderGeometry args={[.78,.92,.14,24]}/><meshStandardMaterial color={i%2?'#c5d5ca':'#d8c69b'} roughness={.7}/></mesh><mesh position={[0,.95,0]}><torusGeometry args={[.68,.065,12,36]}/><meshStandardMaterial color="#52b4a6" emissive="#3b9f91" emissiveIntensity={.5}/></mesh>{[-1,1].map(s=><mesh key={s} position={[s*.88,.75,0]}><cylinderGeometry args={[.13,.18,1.5,8]}/><meshStandardMaterial color="#b9ad90" roughness={.9}/></mesh>)}<mesh position={[0,1.52,0]}><boxGeometry args={[2.05,.12,.34]}/><meshStandardMaterial color="#cbb68b" roughness={.8}/></mesh></group>)}<Character controlledInput onRenderedPosition={p=>{renderedPosition.current=p}} appearance={value} position={actual} animated sprint={sprint&&!shared&&!online} evolution={data?.verifiedXp??0} worldAction={worldAction}/>{peers.map(p=><RemoteTraveler key={p.id} target={p}><RemoteFigure peer={p} selected={selected===p.id} line={xr?null:lastLineFrom(world.lines as readonly {from?:string;text:string;at:number}[],p.id)}/>{!xr&&<Html position={[0,2.13,0]} center distanceFactor={12}><button type="button" aria-label={'Select '+p.name} aria-pressed={selected===p.id} onPointerDown={e=>e.stopPropagation()} onClick={()=>{setSelected(p.id);if(immersive)showSocial('people')}} className={'min-h-11 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-medium focus-visible:ring-2 focus-visible:ring-ring '+(selected===p.id?'border-[#e6d4a1] bg-[#e6d4a1] text-[#173b32]':'border-[#8dd8cc] bg-[#133d35] text-white')}>{p.name} · {selected===p.id?'Selected':'Connect'}</button></Html>}</RemoteTraveler>)}</group>{!xr&&<JourneyCamera position={actual} follow={follow} immersive={immersive}/>}</Canvas></WorldCanvasBoundary><div className={'pointer-events-none absolute rounded-full bg-black/70 px-3 py-1 text-xs text-white '+(immersive?'world-hud-session':'top-2 left-2')}>{shared?world.status:social?world.status:'Solo exploration'}</div>{immersive&&!xr&&hud==='full'&&<aside aria-label="Higher Self status" className="world-hud-portrait absolute w-44 space-y-2 rounded-2xl border border-[#c6ad71]/60 bg-[#102d28]/90 p-3 text-[#f7f0df] shadow-lg backdrop-blur-sm">
 <div className="flex items-center gap-2">{profile?.avatar_url?<img src={profile.avatar_url} referrerPolicy="no-referrer" alt="" className="h-10 w-10 rounded-full border border-[#e3c689] object-cover"/>:<span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#e3c689] text-[#e3c689]" aria-hidden="true">✧</span>}<div className="min-w-0"><p className="text-[10px] uppercase tracking-wider text-[#c9dfd1]">Higher Self</p><p className="truncate font-semibold">{value.name||'Traveler'}</p></div></div>
 <p className="text-xs">{data?data.verifiedXp+' verified XP':session?'Progress unavailable':'Solo preview'}</p>
 <Link to="/higher-self" className="block rounded-lg border border-white/25 px-2 py-2 text-xs hover:bg-white/10">Edit Higher Self</Link>
 <Link to="/progress" className="block rounded-lg border border-white/25 px-2 py-2 text-xs hover:bg-white/10">My evolution</Link>
 </aside>}
 {immersive&&!xr&&<div className="world-hud-mode absolute flex flex-wrap gap-1">
 <button type="button" onClick={()=>changeHud(hud==='full'?'minimal':hud==='minimal'?'cinematic':'full')} className="min-h-11 rounded-full border border-white/30 bg-[#102d28]/95 px-3 text-xs text-white focus-visible:outline focus-visible:outline-2">{hud==='full'?'Minimal HUD':hud==='minimal'?'Cinematic mode':'Show interface'}</button>
 <button type="button" hidden={hud==='cinematic'} aria-pressed={economy} onClick={()=>setEconomy(v=>!v)} className="min-h-11 rounded-full border border-white/30 bg-[#102d28]/95 px-3 text-xs text-white focus-visible:outline focus-visible:outline-2">{economy?'Battery saver on':'Battery saver'}</button>
 </div>}
 <div className={'pointer-events-none absolute rounded-xl '+(immersive?'world-hud-map':'bottom-3 left-3')+' bg-[#102d28]/90 p-2 text-[#f1ead7] shadow'}><p className="mb-1 flex items-center gap-1 text-[10px] uppercase tracking-wider"><Compass className="h-3 w-3"/> Local map</p><svg viewBox="0 0 100 86" className="h-[66px] w-[78px]" aria-label="Map of local portals and players" role="img">{immersive?<circle cx="50" cy="43" r="41" fill="#244b41" stroke="#74998a"/>:<rect x="1" y="1" width="98" height="84" rx="8" fill="#244b41" stroke="#74998a"/>}<path d={immersive?'M50 4V82M11 43H89':'M50 4V82M4 43H96'} stroke="#74998a" strokeDasharray="2 4"/>{portals.map(p=><circle key={p.id} cx={50+p.x*(immersive?3.2:5.5)} cy={43+p.z*(immersive?3.2:5.5)} r="3" fill="#d6be80"/>)}{peers.map(p=><circle key={p.id} cx={50+p.x*(immersive?3.2:5.5)} cy={43+p.z*(immersive?3.2:5.5)} r="2.6" fill="#8dd8cc"/>)}<circle cx={50+actual.x*(immersive?3.2:5.5)} cy={43+actual.z*(immersive?3.2:5.5)} r="4" fill="#fff" stroke="#0f4338" strokeWidth="1.5"/></svg></div>
 {immersive&&!xr&&<div className="world-hud-movement absolute flex flex-wrap gap-1 rounded-2xl border border-white/30 bg-[#102d28]/90 p-2 text-[#f7f0df] shadow-lg">
 <div role="group" aria-label="World movement" className="grid grid-cols-3 gap-1">{[steps[0],steps[1],steps[2],steps[3]].map(([label,x,z,Icon],i)=><button key={label} type="button" aria-label={'HUD: '+label} disabled={inputPaused||!!activeActivity} onClick={()=>{setSprint(false);movePlayer(x,z)}} className={'grid h-11 w-11 place-items-center rounded-full border border-white/25 hover:bg-[#32695d] focus-visible:outline focus-visible:outline-2 disabled:opacity-40 '+(i===0?'col-start-2 row-start-1':i===1?'col-start-1 row-start-2':i===2?'col-start-2 row-start-2':'col-start-3 row-start-2')}><Icon className="h-5 w-5"/></button>)}</div>
 <div className="flex flex-col justify-end gap-1"><button type="button" disabled={inputPaused||!!activeActivity||(!nearbyPlot&&!close)} onClick={interact} className="min-h-11 rounded-xl bg-[#e3c689] px-3 text-sm font-semibold text-[#153b35] disabled:opacity-40">Interact</button><button type="button" aria-pressed={follow} onClick={()=>{if(!follow)mark('camera');setFeedback(follow?'Free camera · drag to look around, then press Camera again':'Follow camera on');setFollow(v=>!v)}} className="min-h-11 rounded-xl border border-white/25 px-3 text-xs">Camera</button></div>
 </div>}
 {immersive&&hud==='full'&&!xr&&<nav className="world-hud-destinations" aria-label="Nearby destinations">{portals.map(p=><button type="button" key={p.id} onClick={()=>onDiscover(p)} className="rounded-lg border border-[#d8c392]/60 bg-[#102d28]/95 px-3 py-2 text-left text-sm text-white"><span className="block font-semibold">{p.title}</span><span className="text-xs text-[#c9dfd1]">{Math.hypot(p.x-actual.x,p.z-actual.z).toFixed(1)} local units</span></button>)}<Link to="/sanctuary" className="rounded-lg border border-[#d8c392]/60 bg-[#102d28]/95 px-3 py-2 text-sm text-white"><strong className="block">Full Sanctuary &amp; village</strong><span className="text-xs text-[#c9dfd1]">Explore four districts</span></Link></nav>}
 {immersive&&sanctuary&&hud!=='cinematic'&&!xr&&<GameObjective compact campaign={campaign} context={journeyContext} position={actual} portals={portals} shared={shared} connected={world.connected} onOpen={()=>{setHud('full');setDrawer(v=>v==='controls'?'none':'controls')}} onAction={kind=>openBoard(kind==='social'?'community':'contribution')}/>}
 {immersive&&!xr&&feedback&&hud!=='cinematic'&&<p role="status" aria-live="polite" data-testid="world-feedback" className="world-hud-feedback pointer-events-none rounded-full bg-[#102d28]/95 px-4 py-2 text-center text-sm text-white shadow-lg">{feedback}</p>}
 </div>
 <div id={immersive?'world-hud-controls':undefined} className={immersive?'world-hud-controls space-y-3':''}>{immersive&&<div className="flex justify-between items-center gap-2"><h3 className="font-semibold">Exploration controls</h3><Button variant="outline" onClick={()=>{if(activeActivity)setActivityId(null);setDrawer('none')}}>Close controls</Button></div>}{activeActivity&&<ActivityPlayer key={activeActivity.id} activity={activeActivity} state={progress[activeActivity.id]??startActivity()} onChange={s=>{const was=progress[activeActivity.id]?.complete;setProgress(old=>({...old,[activeActivity.id]:s}));if(s.complete&&!was){const note=fieldNoteTopics.find(t=>t[2]===activeActivity.id);setFeedback(activeActivity.title+' complete'+(note?' · field note unlocked: '+note[1]:''))}}} onClose={()=>setActivityId(null)}/>}{sanctuary&&<JourneyPanel campaign={campaign} context={journeyContext}/>}
 <div className="flex flex-wrap items-center justify-between gap-2"><div><p role="status" aria-label="Portal position">{value.name||'Your Higher Self'} · position {Number(actual.x.toFixed(2))}, {Number(actual.z.toFixed(2))}</p><p className="text-xs text-muted-foreground">{model?'Private human 3D model active':'Stylized Lemurian preview'}{sanctuary&&<> · <Link className="underline" to="/higher-self">Customize avatar</Link></>}</p></div><div className="flex gap-1">{steps.map(([label,x,z,Icon])=><Button key={label} aria-label={label} variant="outline" size="icon" disabled={inputPaused} onClick={()=>{setSprint(false);movePlayer(x,z)}}><Icon className="h-4 w-4"/></Button>)}</div>{immersive&&model&&<div className="flex flex-wrap gap-2 items-center"><label className="text-xs">Avatar action <select aria-label="Avatar action" value={worldAction} onChange={e=>setWorldAction(e.target.value as PilotClip)} disabled={!!xr||!!activeActivity} className="ml-1 min-h-11 rounded-lg border bg-background px-2 text-sm">{(['Idle','Wave','Sit','Meditation','Smile','Dance'] as const).filter(a=>a==='Idle'||model.animations.some(n=>n.toLowerCase()===a.toLowerCase())).map(a=><option key={a} value={a}>{a}</option>)}</select></label><span className="text-xs text-muted-foreground">Local animation only; movement returns to walking.</span></div>}{sanctuary&&<Button variant='outline' disabled={!!xr||!!activeActivity||(!nearbyPlot&&!close)} onClick={interact}>Interact (E)</Button>}<Button variant="outline" aria-pressed={follow} onClick={()=>{if(!follow)mark('camera');setFollow(v=>!v)}}>{follow?'Follow camera on':'Follow avatar'}</Button><Button variant="ghost" disabled={inputPaused} onClick={()=>{if(!isWorldInputPaused()){setWorldAction('Idle');setPosition({x:0,z:0})}}}>Return to center</Button></div>
 {close?<div className="flex flex-wrap gap-2"><Button onClick={()=>onDiscover(close)}>Discover {close.title}</Button>{sanctuary&&activitiesAtGate(close.id).map(a=><Button key={a.id} variant={progress[a.id]?.complete?'outline':'default'} onClick={()=>{mark('interacted');setActivityId(a.id)}}>{progress[a.id]?.complete?'Replay':'Play'} {a.title}</Button>)}</div>:<p className="text-sm text-muted-foreground">Walk near a portal with WASD, arrow keys, touch controls, or a gamepad.</p>}
 <p className="text-xs text-muted-foreground">{sanctuary&&"Hold Shift while walking to run in solo mode. "}Interact with a nearby plot or portal using E or the gamepad’s bottom face button (Cross / A).</p>
 <div className="flex items-center gap-2 rounded-xl border bg-muted/40 p-3 text-sm"><MapPin className="h-4 w-4 shrink-0 text-primary"/><span>{selected&&peers.some(p=>p.id===selected)?'Traveler selected · see People for voice and block controls':'Follow the golden portals to discover regenerative missions.'}</span></div>
 {sanctuary&&<section className="rounded-xl border bg-card p-3 space-y-2"><h3 className="font-semibold">Garden restoration challenge</h3><p className="text-sm">Walk west to the three marked plots, plant a seed and water each one. Your virtual garden changes as you play.</p><p role="status" className="text-sm">Seeds {resources.seeds} · Water {resources.water} · Plots restored {resources.restored}/3</p><div className="flex flex-wrap gap-2"><Button variant={tool==='seed'?'default':'outline'} aria-pressed={tool==='seed'} onClick={()=>setTool('seed')}>Seed tool</Button><Button variant={tool==='water'?'default':'outline'} aria-pressed={tool==='water'} onClick={()=>setTool('water')}>Water tool</Button><Button disabled={!nearbyPlot||resources.restored===3} onClick={()=>nearbyPlot&&applyPlotTool(nearbyPlot.id)}>{tool==='seed'?'Plant nearby plot':'Water nearby plot'}</Button></div>{nearbyPlot&&<p className="text-xs">Nearby plot: {nearbyPlot.id} · {['bare','seeded','watered'][garden[nearbyPlot.id]]}</p>}{resources.restored===3&&<div><p className="font-semibold">Virtual garden challenge complete.</p><button type="button" className="text-sm underline" onClick={()=>openBoard('contribution')}>Find a real soil mission on Playground</button></div>}<p className="text-xs text-muted-foreground">Local practice only. No actual seeds, water measurements, verified XP or physical restoration.</p></section>}{sanctuary&&<FieldNotes campaign={campaign}/>}{immersive&&<nav aria-label="More of Lemuria" className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[['/higher-self','My Higher Self','Identity · growth'],['/worlds/future-earth','Future Earth','Land · communities'],['/tools','Learning & tools','Learn · share'],['/world-builder','Create & Build','Projects · worlds']].map(([to,label,detail])=><Link key={to} to={to} className="rounded-xl border border-[#527a69] bg-[#153b35] p-4 text-[#f7f0df] hover:bg-[#285f57] focus-visible:outline focus-visible:outline-2"><strong className="block">{label}</strong><span className="text-xs text-[#c9dfd1]">{detail}</span></Link>)}</nav>}<WorldXR renderer={shared||online?null:renderer} onMode={mode=>{setXR(mode);if(mode){setWorldAction('Idle');setShared(false);setRoomConsent(false);setSocial(false);setOnline(false);setSelected(null)}}}/><p className="text-xs text-muted-foreground">Leave the online room before entering immersive preview. For tracked surface placement and teleportation, use the full-scale sanctuary preview.</p></div></div><div id={immersive?'lemuria-world-people':undefined} className={immersive?'world-hud-social space-y-3 min-w-0':'space-y-3 min-w-0'}>{immersive&&<><div className="flex items-center justify-between gap-2"><h3 className="font-semibold">Missions &amp; community</h3><Button variant="outline" onClick={()=>setDrawer('none')}>Close panel</Button></div>{sanctuary&&(board==='contribution'?<ContributionBoard/>:<CommunityBoard onMeet={()=>showSocial('people')} onChat={()=>showSocial('chat')} localCount={social&&!online&&world.connected?world.peers.length:null} onlineConnected={shared&&world.connected}/>)}{sanctuary&&<div className="flex gap-2"><Button size="sm" variant={board==='community'?'default':'outline'} aria-pressed={board==='community'} onClick={()=>openBoard('community')}>Community board</Button><Button size="sm" variant={board==='contribution'?'default':'outline'} aria-pressed={board==='contribution'} onClick={()=>openBoard('contribution')}>Real contribution</Button></div>}{discovered&&<section className="rounded-xl border bg-card p-3 space-y-2"><h3 className="font-semibold">{discovered.title}</h3><p className="text-sm">{discovered.description}</p><Link className="underline" to={'/missions?category='+discovered.category}>Explore related missions</Link></section>}</>}{immersive&&<section className="rounded-xl border border-[#b6a16d] bg-card p-3 space-y-2"><p className="text-xs uppercase tracking-widest text-muted-foreground">Today's focus</p><h3 className="font-semibold">Regenerate together</h3><p className="text-sm">Restore the virtual garden, meet travelers or discover approved real-world missions.</p><Link className="block rounded-lg border p-2 text-sm font-medium hover:bg-accent" to="/missions">Discover missions</Link><Link className="block rounded-lg border p-2 text-sm font-medium hover:bg-accent" to="/worlds/gallery">Explore seven worlds</Link>
 <div className="border-t pt-2"><h4 className="text-sm font-semibold">From practice to real impact</h4><p className="text-xs text-muted-foreground">Choose a published mission, obtain permission, submit evidence and request independent review.</p><Link className="mt-2 block text-sm underline" to="/my-missions">My accepted missions &amp; evidence</Link><Link className="mt-2 block text-sm underline" to="/communities">Find communities</Link><Link className="mt-2 block text-sm underline" to="/community-design#field-kit">Prepare a field contribution</Link></div></section>}{sanctuary&&<GameObjective campaign={campaign} context={journeyContext} onAction={kind=>openBoard(kind==='social'?'community':'contribution')} position={actual} portals={portals} shared={shared} connected={world.connected}/>}{immersive&&<section className="rounded-xl border bg-card p-3 space-y-2"><h3 className="font-semibold">Shared Lemuria</h3><p role="status" className="text-sm">{shared?world.status:'Enter with your Higher Self. Share your position and room alias only if you opt in.'}</p>{!shared&&world.onlineAvailable&&<label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={roomConsent} onChange={e=>setRoomConsent(e.target.checked)} disabled={!!xr}/>Share my alias and virtual position with approved room participants.</label>}
 <Button className="w-full" disabled={!shared&&(!!xr||!world.onlineAvailable||!roomConsent)} onClick={()=>{setShared(v=>!v);setRoomConsent(false);setSocial(false);setOnline(false);setSelected(null)}}>{shared?'Leave shared world':'Join multiplayer world'}</Button>{!world.onlineAvailable&&!shared&&<p className="text-xs text-muted-foreground">Online beta requires sign-in, approved room membership and server configuration. Local preview is available below.</p>}{shared&&<><p className='text-xs'>{world.connected?'Connected to an authorized room. Your private human model is not shared; other travelers use generic avatars.':'Waiting for server authorization or connection. No local fallback is presented as online.'}</p><p className="text-sm">{peers.length} other travelers visible</p><ul aria-label="Shared world travelers" className="space-y-1 text-xs">{peers.map(p=><li key={p.id}>{p.name} · position {Number(p.x.toFixed(2))}, {Number(p.z.toFixed(2))}</li>)}</ul></>}</section>}{shared&&world.connected&&<><CooperativePanel rows={coop.rows} position={actual} status={coop.status} busy={coop.busy} onAdvance={s=>void coop.advance(s)}/></>}<WorldSocialPanel requestedView={socialView} viewRequest={socialRequest} world={world} social={shared||social} online={shared||online} setSocial={v=>{if(v&&xr)return;if(shared&&!v)setShared(false);else setSocial(v);if(!v)setOnline(false)}} setOnline={v=>{if(!xr)setOnline(v)}} position={actual} portals={portals} onDiscover={onDiscover} selected={selected} onSelect={setSelected} allowOnline={!immersive&&!xr}/>{sanctuary&&<SanctuaryCampaign campaign={campaign} saved={saved}/>}{sanctuary&&<ProgressLedger campaign={campaign} orchardDone={orchardDone} verifiedXp={data?.verifiedXp??null} signedIn={Boolean(session)}/>}</div></div>}</section>
}
