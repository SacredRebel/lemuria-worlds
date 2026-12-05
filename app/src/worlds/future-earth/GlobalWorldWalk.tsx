import type {PilotClip} from '../../avatar-pack/avatar-pilot.mjs';
import {onlineRoomsAvailable} from '../../multiplayer/realtime';
import {WorldCanvasBoundary} from '../seven-worlds/WorldCanvasBoundary';
import {SanctuaryCourtyard} from '../sanctuary/SanctuaryCourtyard';
import {moveInSanctuary} from '../sanctuary/sanctuary-movement';
import {useIdentity} from '../../plugs/identity';
import {useWorldGamepad} from '../../shared/hooks/useWorldGamepad';
import {campaignKey,decodeCampaign,readCampaign} from '../../game/sanctuary-campaign';
import {GameObjective} from '../../game/GameObjective';
import {backend} from '../../shared/client';
import {SanctuaryCampaign} from '../sanctuary/SanctuaryCampaign';
import {CooperativePanel,CooperativeModels} from '../../game/CooperativeWorld';
import {useCooperativeWorld} from '../../game/useCooperativeWorld';
import {GardenPlots} from '../../game/GardenPlots';
import {gardenResources,tendPlot,plots,type PlotId} from '../../game/garden-challenge';
import {ActivityPlayer} from '../../game/ActivityPlayer';
import {RegenerationStations} from '../../game/RegenerationStations';
import {activities,activityAt,canPlay,startActivity,type PlayState} from '../../game/world-activities';
import {SanctuaryAssetScene} from '../sanctuary/SanctuaryAssetScene';
import {Link} from 'react-router-dom';
import {plugConfig} from '../../plugs/playground-auth';
import {fieldPath} from '../../game/concept-journey';
import {useEffect,useRef,useState} from 'react';
import {PortalHUD} from '../../game/hud/PortalHUD';
import {PortraitCapture,PLAYER_NODE} from '../../game/hud/PortraitCapture';
import {readJourneyState,writeJourneyState,pushNotice,markNoticesRead,stepToward,isTypingTarget,type HudMode,type Notice} from '../../game/hud/hud-model';
import {Canvas} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import type {WebGLRenderer} from 'three';
import {RegionLandscape,JourneyCamera,type CameraCommand} from '../seven-worlds/RegionLandscape';
import {useHumanAvatar} from '../../avatar-pack/HumanAvatarContext';
import {Character,ProceduralCharacter} from '../../avatar-pack/Character';
import {useHigherSelf} from '../../avatar-pack/useHigherSelf';
import {useVerifiedProgress} from '../../shared/hooks/useVerifiedProgress';
import {useSocialWorld} from '../../multiplayer/useSocialWorld';
import {defaultSelf} from '../../avatar-pack/higher-self';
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
 return <WorldWalk key={saveKey ?? props.room} saveKey={saveKey} scope={session?.user.id ?? 'guest'} {...props}/>;
}

function WorldWalk({portals,color,onDiscover:notifyDiscovery,room='sandbox',sanctuary=false,immersive=false,startShared=false,onExit,saveKey,scope='guest'}:WorldWalkProps & {saveKey?:string;scope?:string}){
 const [initialCampaign]=useState(()=>saveKey?readCampaign(saveKey):decodeCampaign(null));
 // The World Portal restores the last valid courtyard position and HUD mode saved on this device.
 const journeyEnabled=immersive&&sanctuary;const [initialJourney]=useState(()=>{if(!journeyEnabled)return null;try{return readJourneyState(localStorage,scope)}catch{return null}});
 const {value}=useHigherSelf();const {model}=useHumanAvatar();const {data}=useVerifiedProgress();const [position,setPosition]=useState(()=>initialJourney?.position??{x:0,z:0}),[active,setActive]=useState(immersive),[follow,setFollow]=useState(immersive);
 const [social,setSocial]=useState(false),[online,setOnline]=useState(false),[selected,setSelected]=useState<string|null>(null),[renderer,setRenderer]=useState<WebGLRenderer|null>(null),[xr,setXR]=useState<WorldXRMode|null>(null);
 const {session,profile}=useIdentity();const [shared,setShared]=useState(()=>Boolean(startShared&&immersive&&onlineRoomsAvailable(Boolean(session))));const world=useSocialWorld(room,position,active&&!xr&&(shared||social),shared||(!immersive&&online));const coop=useCooperativeWorld(immersive&&shared&&world.connected);const peers=world.peers;const actual=(shared||online)&&world.connected?world.position:position;const close=nearest(actual.x,actual.z,portals);const [activityId,setActivityId]=useState<string|null>(null),[progress,setProgress]=useState<Record<string,PlayState>>(initialCampaign.activities);const [garden,setGarden]=useState(initialCampaign.garden),[tool,setTool]=useState<'seed'|'water'>('seed');const resources=gardenResources(garden);const nearbyPlot=plots.find(p=>canPlay(actual,p));const applyPlotTool=(id:PlotId)=>setGarden(s=>tendPlot(s,id,actual,tool));const currentActivity=activities.find(a=>a.id===activityId);const target=portals.find(p=>p.id===currentActivity?.portalId);const activeActivity=currentActivity&&target&&canPlay(actual,target)?currentActivity:null;
 const [worldAction,setWorldAction]=useState<PilotClip>('Idle');
 const [sprint,setSprint]=useState(false),[hud,setHud]=useState<HudMode>(()=>initialJourney?.hud==='minimal'?'minimal':'full'),[drawer,setDrawer]=useState<'none'|'controls'|'social'>('none'),[discovered,setDiscovered]=useState<Portal|null>(null),[economy,setEconomy]=useState(false),[socialView,setSocialView]=useState<'chat'|'people'|'portals'>('chat'),[socialRequest,setSocialRequest]=useState(0),[roomConsent,setRoomConsent]=useState(false);
 function showSocial(view:'chat'|'people'|'portals'){setHud('full');setDrawer('social');setSocialView(view);setSocialRequest(n=>n+1)}
 function onDiscover(portal:Portal){notifyDiscovery(portal);if(immersive){setDiscovered(portal);setHud('full');setDrawer('social');notify('discover:'+portal.id,'Discovered '+portal.title)}}
 function changeHud(next:typeof hud){setActivityId(null);setHud(next);setDrawer('none')}
 const [destination,setDestination]=useState<Portal|null>(null),[autoWalk,setAutoWalk]=useState(false),[portrait,setPortrait]=useState<string|null>(null),[menuOpen,setMenuOpen]=useState(false),[typing,setTyping]=useState(false),[cameraCommand,setCameraCommand]=useState<CameraCommand>(),[notices,setNotices]=useState<Notice[]>([]);
 const notify=(id:string,text:string)=>setNotices(list=>pushNotice(list,id,text));
 // Walking pauses while text is being typed or a HUD menu is open; the world itself keeps rendering.
 useEffect(()=>{if(!immersive)return;const update=()=>setTyping(isTypingTarget(document.activeElement));const later=()=>requestAnimationFrame(update);document.addEventListener('focusin',update);document.addEventListener('focusout',later);return()=>{document.removeEventListener('focusin',update);document.removeEventListener('focusout',later)}},[immersive]);
 const suspendedReason=immersive?(activeActivity?'Walking paused during the activity':menuOpen?'Walking paused while a menu is open':typing?'Walking paused while you type':null):null;
 const suspended=useRef(false);suspended.current=Boolean(suspendedReason);
 useEffect(()=>{if(immersive&&activeActivity){setHud('full');setDrawer('controls')}},[immersive,activeActivity]);
 useEffect(()=>{if(!immersive)return;function escape(e:KeyboardEvent){if(e.key==='Escape'){setActivityId(null);setHud('full');setDrawer('none')}}window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape)},[immersive]);
 const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const movePlayer=(x:number,z:number,running=false,auto=false)=>{if(xr||activeActivity||suspended.current)return;if(!auto)setAutoWalk(false);setWorldAction('Idle');setPosition(p=>sanctuary
  ?moveInSanctuary(p,x,z,running?1.65:1)
  :moveInWorld(p,x,z))};
 const [saved,setSaved]=useState(true);
 useEffect(()=>{
  if(!saveKey)return;
  try {
   localStorage.setItem(saveKey,JSON.stringify({garden,activities:progress}));
   setSaved(true);
  } catch {
   setSaved(false);
  }
 },[saveKey,garden,progress]);

 const positionRef=useRef(actual);positionRef.current=actual;
 const hudRef=useRef(hud);hudRef.current=hud;
 const saveJourney=()=>{if(!journeyEnabled)return;try{writeJourneyState(localStorage,scope,{world:'sanctuary-courtyard',position:positionRef.current,hud:hudRef.current})}catch{/* storage optional */}};
 useEffect(()=>{if(!journeyEnabled)return;const t=window.setTimeout(saveJourney,300);return()=>window.clearTimeout(t)},[journeyEnabled,scope,actual.x,actual.z,hud]); // eslint-disable-line react-hooks/exhaustive-deps
 // Exit, travel and reload all leave through unmount or pagehide: flush the latest state then.
 useEffect(()=>{if(!journeyEnabled)return;window.addEventListener('pagehide',saveJourney);return()=>{window.removeEventListener('pagehide',saveJourney);saveJourney()}},[journeyEnabled,scope]); // eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(!autoWalk||!destination)return;let stuck=0,last=positionRef.current;const timer=window.setInterval(()=>{const here=positionRef.current;const step=stepToward(here,destination,.3);if(!step){setAutoWalk(false);notify('arrive:'+destination.id+':'+Date.now(),'Arrived at '+destination.title);return}stuck=Math.hypot(here.x-last.x,here.z-last.z)<.01?stuck+1:0;last=here;if(stuck>8){setAutoWalk(false);notify('blocked:'+Date.now(),'Path to '+destination.title+' is blocked. Walk around the basin.');return}movePlayer(step.x,step.z,false,true)},70);return()=>window.clearInterval(timer)},[autoWalk,destination]); // eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(suspendedReason)setAutoWalk(false)},[suspendedReason]);
 // Notices record only what changes during this visit, not progress restored from an earlier one.
 const restoredAtEntry=useRef(resources.restored),finishedAtEntry=useRef(new Set(Object.keys(initialCampaign.activities).filter(id=>initialCampaign.activities[id]?.complete)));
 useEffect(()=>{if(immersive&&resources.restored>restoredAtEntry.current)notify('restored:'+resources.restored,'Virtual garden: '+resources.restored+' of 3 plots restored')},[immersive,resources.restored]); // eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(!immersive)return;for(const a of activities)if(progress[a.id]?.complete&&!finishedAtEntry.current.has(a.id))notify('activity:'+a.id,'Practice activity finished: '+a.title)},[immersive,progress]); // eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(immersive&&!saved)notify('unsaved','Progress could not be saved on this device.')},[immersive,saved]); // eslint-disable-line react-hooks/exhaustive-deps
 function interact(){
  if(xr||activeActivity)return;
  if(sanctuary&&nearbyPlot&&garden[nearbyPlot.id]<2){
   setGarden(s=>tendPlot(s,nearbyPlot.id,actual,s[nearbyPlot.id]===0?'seed':'water'));
   return;
  }
  if(!close)return;
  const activity=sanctuary?activityAt(close.id):undefined;
  if(activity)setActivityId(activity.id);
  else onDiscover(close);
 }
 useWorldGamepad(active&&!xr&&!activeActivity&&!suspendedReason,(x,z)=>{setSprint(false);movePlayer(x,z)},interact);

 useEffect(()=>{
  if(!active||xr||activeActivity)return;
  let lastStep=0;
  function key(e:KeyboardEvent){
   if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
   if(e.target instanceof HTMLElement&&e.target.closest('input,select,textarea,button,a,[contenteditable]'))return;
   if(suspended.current)return;
   const label=({arrowup:'Move north',w:'Move north',arrowleft:'Move west',a:'Move west',arrowdown:'Move south',s:'Move south',arrowright:'Move east',d:'Move east'} as Record<string,string>)[e.key.toLowerCase()];
   const direction=steps.find(step=>step[0]===label);
   if(!direction)return;
   e.preventDefault();
   const running=sanctuary&&!shared&&!online&&e.shiftKey;
   const now=performance.now();
   if(e.repeat&&now-lastStep<(running?175:245))return;
   lastStep=now;
   setSprint(running);setWorldAction('Idle');setAutoWalk(false);
   setPosition(p=>sanctuary?moveInSanctuary(p,direction[1],direction[2],running?1.65:1):moveInWorld(p,direction[1],direction[2]));
  }
  window.addEventListener('keydown',key);
  return()=>window.removeEventListener('keydown',key);
 },[active,xr,activeActivity,sanctuary,shared,online]);

 useEffect(()=>{
  if(!active||xr||activeActivity||!sanctuary)return;
  function onInteractKey(e:KeyboardEvent){
   if(e.key.toLowerCase()!=='e'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
   if(e.target instanceof HTMLElement&&e.target.closest('input,select,textarea,button,a,[contenteditable]'))return;
   if(!nearbyPlot&&!close||suspended.current)return;
   e.preventDefault();interact();
  }
  window.addEventListener('keydown',onInteractKey);
  return()=>window.removeEventListener('keydown',onInteractKey);
 });
 return <section data-hud={immersive?hud:undefined} data-drawer={immersive?drawer:undefined} data-activity={immersive&&activeActivity?'active':undefined} className={immersive?'immersive-world text-foreground':'rounded-2xl border bg-card p-3 sm:p-5 space-y-4'}>{!immersive&&<div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs uppercase tracking-widest text-muted-foreground">{sanctuary?'World 001 · Lemuria':'Lemuria · living worlds'}</p><h2 className="text-2xl font-semibold">{immersive?'Central Lemurian Sanctuary':'Explore in 3D'}</h2><p className="text-sm text-muted-foreground">Concept landscape · social and headset previews are experimental.</p></div><div className="flex items-center gap-2"><Button disabled={!!xr} onClick={()=>{if(immersive&&onExit){onExit();return}setActive(v=>!v);setSocial(false);setOnline(false);setSelected(null);setRenderer(null)}}>{immersive?'Exit world':active?'Close 3D world':'Enter 3D world'}</Button></div></div>}{active&&<div className={immersive?'world-hud-stage':'grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_310px]'}><div className={immersive?'world-hud-main':'min-w-0 space-y-3'}>
 <div id={immersive?'lemuria-world-scene':undefined} className={immersive?'world-hud-canvas relative overflow-hidden bg-muted':'relative h-[min(58dvh,520px)] min-h-64 overflow-hidden rounded-xl border bg-muted'}><WorldCanvasBoundary><Canvas dpr={economy?1:[1,1.25]} gl={{powerPreference:'low-power'}} camera={{position:immersive?[4.6,4.1,7.4]:[11,10,13],fov:immersive?60:45}} onCreated={({gl})=>setRenderer(gl)}><hemisphereLight args={sanctuary?['#e8f5e9','#4b5141',1.75]:['#f0f4ff','#45594e',1.5]}/><directionalLight position={[-5,9,4]} color={sanctuary?'#ffe0ad':'#ffffff'} intensity={sanctuary?2.35:2.1}/>{xr!=='immersive-ar'&&<color attach="background" args={['#a7b9bc']}/>}<group scale={xr==='immersive-ar'?.08:1} position={xr==='immersive-ar'?[0,-.4,-1.5]:xr==='immersive-vr'?[-actual.x,0,-actual.z-3]:[0,0,0]}><RegionLandscape color={color} sanctuary={sanctuary}/>{sanctuary&&<><SanctuaryCourtyard reducedMotion={reducedMotion}/><SanctuaryAssetScene/><RegenerationStations progress={progress}/><GardenPlots state={garden} onUse={applyPlotTool}/>{shared&&<CooperativeModels rows={coop.rows}/>}</>}{portals.map((p,i)=><group key={p.id} position={[p.x,0,p.z]}><mesh position={[0,.07,0]}><cylinderGeometry args={[.78,.92,.14,24]}/><meshStandardMaterial color={i%2?'#c5d5ca':'#d8c69b'} roughness={.7}/></mesh><mesh position={[0,.95,0]}><torusGeometry args={[.68,.065,12,36]}/><meshStandardMaterial color="#52b4a6" emissive="#3b9f91" emissiveIntensity={.5}/></mesh>{[-1,1].map(s=><mesh key={s} position={[s*.88,.75,0]}><cylinderGeometry args={[.13,.18,1.5,8]}/><meshStandardMaterial color="#b9ad90" roughness={.9}/></mesh>)}<mesh position={[0,1.52,0]}><boxGeometry args={[2.05,.12,.34]}/><meshStandardMaterial color="#cbb68b" roughness={.8}/></mesh></group>)}<group name={PLAYER_NODE}><Character appearance={value} position={actual} animated sprint={sprint&&!shared&&!online} evolution={data?.verifiedXp??0} worldAction={worldAction}/></group>{peers.map(p=><group key={p.id}><ProceduralCharacter appearance={{...defaultSelf,name:p.name,outfit:'#41867c'}} position={p} animated/>{!xr&&<Html position={[p.x,2.13,p.z]} center distanceFactor={12}><span className="whitespace-nowrap rounded-full bg-black/75 px-2 py-1 text-xs text-white">{p.name}</span>{<button type="button" aria-label={'Select '+p.name} onClick={()=>{setSelected(p.id);if(immersive)showSocial('people')}} className="mt-1 block w-full rounded-full bg-[#e6d4a1] px-2 py-1 text-[10px] text-[#173b32]">Connect</button>}</Html>}</group>)}</group>{!xr&&<JourneyCamera position={actual} follow={follow} immersive={immersive} command={cameraCommand}/>}{immersive&&<PortraitCapture enabled={!xr&&hud==='full'} interval={3} onImage={setPortrait}/>}</Canvas></WorldCanvasBoundary>{!immersive&&<div className="pointer-events-none absolute top-2 left-2 rounded-full bg-black/70 px-3 py-1 text-xs text-white">{social?world.status:'Solo exploration'}</div>}{!immersive&&<div className={'pointer-events-none absolute rounded-xl '+'bottom-3 left-3'+' bg-[#102d28]/90 p-2 text-[#f1ead7] shadow'}><p className="mb-1 flex items-center gap-1 text-[10px] uppercase tracking-wider"><Compass className="h-3 w-3"/> Local map</p><svg viewBox="0 0 100 86" className="h-[66px] w-[78px]" aria-label="Map of local portals and players" role="img">{immersive?<circle cx="50" cy="43" r="41" fill="#244b41" stroke="#74998a"/>:<rect x="1" y="1" width="98" height="84" rx="8" fill="#244b41" stroke="#74998a"/>}<path d={immersive?'M50 4V82M11 43H89':'M50 4V82M4 43H96'} stroke="#74998a" strokeDasharray="2 4"/>{portals.map(p=><circle key={p.id} cx={50+p.x*(immersive?3.2:5.5)} cy={43+p.z*(immersive?3.2:5.5)} r="3" fill="#d6be80"/>)}{peers.map(p=><circle key={p.id} cx={50+p.x*(immersive?3.2:5.5)} cy={43+p.z*(immersive?3.2:5.5)} r="2.6" fill="#8dd8cc"/>)}<circle cx={50+actual.x*(immersive?3.2:5.5)} cy={43+actual.z*(immersive?3.2:5.5)} r="4" fill="#fff" stroke="#0f4338" strokeWidth="1.5"/></svg></div>}</div>{immersive&&!xr&&<PortalHUD worldName="Central Lemurian Sanctuary" hud={hud} onHud={changeHud} onExit={()=>onExit?.()} drawer={drawer} onDrawer={setDrawer} onSocial={showSocial} name={value.name} portrait={portrait} progress={data} signedIn={Boolean(session)} humanModel={Boolean(model)} position={actual} portals={portals} destination={destination} onDestination={d=>{setDestination(d);setAutoWalk(false)}} autoWalking={autoWalk} onWalkTo={d=>{setDestination(d);setAutoWalk(true)}} onStopWalk={()=>setAutoWalk(false)} interactLabel={activeActivity?null:sanctuary&&nearbyPlot&&garden[nearbyPlot.id]<2?(garden[nearbyPlot.id]===0?'Plant ':'Water ')+nearbyPlot.id+' plot':close?(sanctuary&&activityAt(close.id)?'Play '+activityAt(close.id)!.title:'Discover '+close.title):null} onInteract={interact} suspended={suspendedReason} onMove={(x,z,m)=>{const run=sanctuary&&!shared&&!online&&m>.95;setSprint(run);movePlayer(x*.25,z*.25,run)}} onStep={(x,z)=>{setSprint(false);movePlayer(x,z)}} onRelease={()=>setSprint(false)} follow={follow} onFollow={()=>setFollow(v=>!v)} onCamera={kind=>setCameraCommand(c=>({kind,n:(c?.n??0)+1}))} gestures={model?(['Wave','Sit','Meditation','Smile','Dance'] as const).filter(a=>model?.animations.some(n=>n.toLowerCase()===a.toLowerCase())):[]} gesture={worldAction} onGesture={setWorldAction} peers={peers.length} sessionStatus={shared?world.status:social?world.status:'Solo exploration'} voice={{available:Boolean((shared||social)&&world.voiceAvailable),status:world.voiceStatus}} campaign={{garden,activities:progress}} notices={notices} onReadNotices={()=>setNotices(markNoticesRead)} economy={economy} onEconomy={()=>setEconomy(v=>!v)} playgroundOrigin={plugConfig?.playgroundOrigin??null} onMenuChange={setMenuOpen}/>}
 <div id={immersive?'world-hud-controls':undefined} className={immersive?'world-hud-controls space-y-3':''}>{immersive&&<div className="flex justify-between items-center gap-2"><h3 className="font-semibold">Exploration controls</h3><Button variant="outline" onClick={()=>{if(activeActivity)setActivityId(null);setDrawer('none')}}>Close controls</Button></div>}
 <div className="flex flex-wrap items-center justify-between gap-2"><div><p role="status" aria-label="Portal position">{value.name||'Your Higher Self'} · position {Number(actual.x.toFixed(2))}, {Number(actual.z.toFixed(2))}</p><p className="text-xs text-muted-foreground">{model?'Private human 3D model active':'Stylized Lemurian preview'}{sanctuary&&<> · <Link className="underline" to="/higher-self">Customize avatar</Link></>}</p></div><div className="flex gap-1">{steps.map(([label,x,z,Icon])=><Button key={label} aria-label={label} variant="outline" size="icon" onClick={()=>{setSprint(false);movePlayer(x,z)}}><Icon className="h-4 w-4"/></Button>)}</div>{immersive&&model&&<div className="flex flex-wrap gap-2 items-center"><label className="text-xs">Avatar action <select aria-label="Avatar action" value={worldAction} onChange={e=>setWorldAction(e.target.value as PilotClip)} disabled={!!xr||!!activeActivity} className="ml-1 min-h-11 rounded-lg border bg-background px-2 text-sm">{(['Idle','Wave','Sit','Meditation','Smile','Dance'] as const).filter(a=>a==='Idle'||model.animations.some(n=>n.toLowerCase()===a.toLowerCase())).map(a=><option key={a} value={a}>{a}</option>)}</select></label><span className="text-xs text-muted-foreground">Local animation only; movement returns to walking.</span></div>}{sanctuary&&<Button variant='outline' disabled={!!xr||!!activeActivity||(!nearbyPlot&&!close)} onClick={interact}>Interact (E)</Button>}<Button variant="outline" aria-pressed={follow} onClick={()=>setFollow(v=>!v)}>{follow?'Follow camera on':'Follow avatar'}</Button><Button variant="ghost" onClick={()=>(setWorldAction('Idle'),setPosition({x:0,z:0}))}>Return to center</Button></div>
 {close?<div className="flex flex-wrap gap-2"><Button onClick={()=>onDiscover(close)}>Discover {close.title}</Button>{sanctuary&&activityAt(close.id)&&<Button onClick={()=>setActivityId(activityAt(close.id)!.id)}>Play {activityAt(close.id)!.title}</Button>}</div>:<p className="text-sm text-muted-foreground">Walk near a portal with WASD, arrow keys, touch controls, or a gamepad.</p>}
 <p className="text-xs text-muted-foreground">{sanctuary&&"Hold Shift while walking to run in solo mode. "}Interact with a nearby plot or portal using E or the gamepad’s bottom face button (Cross / A).</p>
 <div className="flex items-center gap-2 rounded-xl border bg-muted/40 p-3 text-sm"><MapPin className="h-4 w-4 shrink-0 text-primary"/><span>{selected&&peers.some(p=>p.id===selected)?'Traveler selected · see People for voice and block controls':'Follow the golden portals to discover regenerative missions.'}</span></div>
 {sanctuary&&<section className="rounded-xl border bg-card p-3 space-y-2"><h3 className="font-semibold">Garden restoration challenge</h3><p className="text-sm">Walk west to the three marked plots, plant a seed and water each one. Your virtual garden changes as you play.</p><p role="status" className="text-sm">Seeds {resources.seeds} · Water {resources.water} · Plots restored {resources.restored}/3</p><div className="flex flex-wrap gap-2"><Button variant={tool==='seed'?'default':'outline'} aria-pressed={tool==='seed'} onClick={()=>setTool('seed')}>Seed tool</Button><Button variant={tool==='water'?'default':'outline'} aria-pressed={tool==='water'} onClick={()=>setTool('water')}>Water tool</Button><Button disabled={!nearbyPlot||resources.restored===3} onClick={()=>nearbyPlot&&applyPlotTool(nearbyPlot.id)}>{tool==='seed'?'Plant nearby plot':'Water nearby plot'}</Button></div>{nearbyPlot&&<p className="text-xs">Nearby plot: {nearbyPlot.id} · {['bare','seeded','watered'][garden[nearbyPlot.id]]}</p>}{resources.restored===3&&<div><p className="font-semibold">Virtual garden challenge complete.</p><Link className="text-sm underline" to={fieldPath('soil-01')!}>Prepare a real soil mission</Link></div>}<p className="text-xs text-muted-foreground">Local practice only. No actual seeds, water measurements, verified XP or physical restoration.</p></section>}{activeActivity&&<ActivityPlayer key={activeActivity.id} activity={activeActivity} state={progress[activeActivity.id]??startActivity()} onChange={s=>setProgress(old=>({...old,[activeActivity.id]:s}))} onClose={()=>setActivityId(null)}/>}{immersive&&<nav aria-label="More of Lemuria" className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[['/higher-self','My Higher Self','Identity · growth'],['/worlds/future-earth','Future Earth','Land · communities'],['/tools','Learning & tools','Learn · share'],['/world-builder','Create & Build','Projects · worlds']].map(([to,label,detail])=><Link key={to} to={to} className="rounded-xl border border-[#527a69] bg-[#153b35] p-4 text-[#f7f0df] hover:bg-[#285f57] focus-visible:outline focus-visible:outline-2"><strong className="block">{label}</strong><span className="text-xs text-[#c9dfd1]">{detail}</span></Link>)}</nav>}<div id="world-hud-xr"><WorldXR renderer={shared||online?null:renderer} onMode={mode=>{setXR(mode);if(mode){setWorldAction('Idle');setShared(false);setRoomConsent(false);setSocial(false);setOnline(false);setSelected(null)}}}/></div><p className="text-xs text-muted-foreground">Leave the online room before entering immersive preview. For tracked surface placement and teleportation, use the full-scale sanctuary preview.</p></div></div><div id={immersive?'lemuria-world-people':undefined} className={immersive?'world-hud-social space-y-3 min-w-0':'space-y-3 min-w-0'}>{immersive&&<><div className="flex items-center justify-between gap-2"><h3 className="font-semibold">Missions &amp; community</h3><Button variant="outline" onClick={()=>setDrawer('none')}>Close panel</Button></div>{discovered&&<section className="rounded-xl border bg-card p-3 space-y-2"><h3 className="font-semibold">{discovered.title}</h3><p className="text-sm">{discovered.description}</p><Link className="underline" to={'/missions?category='+discovered.category}>Explore related missions</Link></section>}</>}{immersive&&<section className="rounded-xl border border-[#b6a16d] bg-card p-3 space-y-2"><p className="text-xs uppercase tracking-widest text-muted-foreground">Today's focus</p><h3 className="font-semibold">Regenerate together</h3><p className="text-sm">Restore the virtual garden, meet travelers or discover approved real-world missions.</p><Link className="block rounded-lg border p-2 text-sm font-medium hover:bg-accent" to="/missions">Discover missions</Link><Link className="block rounded-lg border p-2 text-sm font-medium hover:bg-accent" to="/worlds/gallery">Explore seven worlds</Link>
 <div className="border-t pt-2"><h4 className="text-sm font-semibold">From practice to real impact</h4><p className="text-xs text-muted-foreground">Choose a published mission, obtain permission, submit evidence and request independent review.</p><Link className="mt-2 block text-sm underline" to="/my-missions">My accepted missions &amp; evidence</Link><Link className="mt-2 block text-sm underline" to="/communities">Find communities</Link><Link className="mt-2 block text-sm underline" to="/community-design#field-kit">Prepare a field contribution</Link></div></section>}{sanctuary&&<GameObjective campaign={{garden,activities:progress}} position={actual} portals={portals} shared={shared} connected={world.connected}/>}{immersive&&<section className="rounded-xl border bg-card p-3 space-y-2"><h3 className="font-semibold">Shared Lemuria</h3><p role="status" className="text-sm">{shared?world.status:'Enter with your Higher Self. Share your position and room alias only if you opt in.'}</p>{!shared&&world.onlineAvailable&&<label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={roomConsent} onChange={e=>setRoomConsent(e.target.checked)} disabled={!!xr}/>Share my alias and virtual position with approved room participants.</label>}
 <Button className="w-full" disabled={!shared&&(!!xr||!world.onlineAvailable||!roomConsent)} onClick={()=>{setShared(v=>!v);setRoomConsent(false);setSocial(false);setOnline(false);setSelected(null)}}>{shared?'Leave shared world':'Join multiplayer world'}</Button>{!world.onlineAvailable&&!shared&&<p className="text-xs text-muted-foreground">Online beta requires sign-in, approved room membership and server configuration. Local preview is available below.</p>}{shared&&<><p className='text-xs'>{world.connected?'Connected to an authorized room. Your private human model is not shared; other travelers use generic avatars.':'Waiting for server authorization or connection. No local fallback is presented as online.'}</p><p className="text-sm">{peers.length} other travelers visible</p><ul aria-label="Shared world travelers" className="space-y-1 text-xs">{peers.map(p=><li key={p.id}>{p.name} · position {Number(p.x.toFixed(2))}, {Number(p.z.toFixed(2))}</li>)}</ul></>}</section>}{shared&&world.connected&&<><CooperativePanel rows={coop.rows} position={actual} status={coop.status} busy={coop.busy} onAdvance={s=>void coop.advance(s)}/></>}<WorldSocialPanel requestedView={socialView} viewRequest={socialRequest} world={world} social={shared||social} online={shared||online} setSocial={v=>{if(v&&xr)return;if(shared&&!v)setShared(false);else setSocial(v);if(!v)setOnline(false)}} setOnline={v=>{if(!xr)setOnline(v)}} position={actual} portals={portals} onDiscover={onDiscover} selected={selected} onSelect={setSelected} allowOnline={!immersive&&!xr}/>{sanctuary&&<SanctuaryCampaign campaign={{garden,activities:progress}} saved={saved}/>}</div></div>}</section>
}
