import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import type {WebGLRenderer} from 'three';
import {Button} from '../ui/button';
import {describeXRError,overlayStatus,permissionNotice,sessionInit,stillCurrent,type WorldXRMode} from './xr-session';
import {xrRenderSettings,type Quality} from './xr-performance';
import {detectPlatform,planSpatialAccess,recommended} from './xr-fallback';
export type {WorldXRMode} from './xr-session';

const label=(mode:WorldXRMode,placement:boolean,arLabel:string)=>mode==='immersive-vr'?'VR preview':placement?arLabel:'AR tabletop preview';

/**
 * The one WebXR session manager for every world. It requests a session only after the person
 * confirms what the browser will ask for, binds the session to the renderer that was current at
 * entry, and discards any session that is ended, replaced or orphaned while it is being set up.
 */
export function WorldXR({renderer,onMode,placement=false,modes=['immersive-vr','immersive-ar'],overlay=null,arLabel='Place sanctuary in AR',onPendingChange,quality='balanced'}:{renderer:WebGLRenderer|null;onMode:(mode:WorldXRMode|null)=>void;placement?:boolean;modes?:WorldXRMode[];overlay?:HTMLElement|null;arLabel?:string;onPendingChange?:(pending:boolean)=>void;quality?:Quality}){
 const [inputStatus,setInputStatus]=useState('No immersive input detected');
 const [supported,setSupported]=useState<WorldXRMode[]>([]),[checked,setChecked]=useState(false);
 const [active,setActive]=useState<XRSession|null>(null),[activeMode,setActiveMode]=useState<WorldXRMode|null>(null);
 const [error,setError]=useState(''),[pending,setPending]=useState(false),[confirm,setConfirm]=useState<WorldXRMode|null>(null);
 const [overlayNote,setOverlayNote]=useState(''),[notice,setNotice]=useState('');
 const sessionRef=useRef<XRSession|null>(null),owner=useRef<WebGLRenderer|null>(null),latest=useRef(renderer);latest.current=renderer;
 const generation=useRef(0),busy=useRef(false),mounted=useRef(false),root=useRef<HTMLDivElement>(null);
 const callbacks=useRef({onMode,onPendingChange});callbacks.current={onMode,onPendingChange};

 useEffect(()=>{
  mounted.current=true;const xr=typeof navigator==='undefined'?undefined:navigator.xr;
  if(window.isSecureContext&&xr)void Promise.all((['immersive-vr','immersive-ar'] as const).map(async mode=>await xr.isSessionSupported(mode).catch(()=>false)?mode:null)).then(items=>{if(mounted.current){setSupported(items.filter((x):x is WorldXRMode=>x!==null));setChecked(true)}});
  else setChecked(true);
  return()=>{mounted.current=false;generation.current++;const s=sessionRef.current;sessionRef.current=null;const r=owner.current;owner.current=null;if(r)r.xr.enabled=false;void s?.end().catch(()=>{})};
 },[]);

 // A renderer replaced or removed while a session is pending or running (world change, retry,
 // renderer failure, online room) invalidates that session: it would render into a dead context.
 useEffect(()=>{
  if(busy.current&&owner.current!==renderer)generation.current++;
  const s=sessionRef.current;
  if(s&&owner.current!==renderer){setNotice('The 3D view was replaced, so immersive mode ended.');void s.end().catch(()=>{})}
 },[renderer]);

 useEffect(()=>{if(!overlay)return;const prevent=(e:Event)=>{if(e.target instanceof Element&&e.target.closest('button,input,select,label,a,textarea'))e.preventDefault()};overlay.addEventListener('beforexrselect',prevent);return()=>overlay.removeEventListener('beforexrselect',prevent)},[overlay]);

 // A frame requested from session.end may fire before React has replaced
 // the exit button. Focus only after the idle controls are committed.
 const restoreFocus=useRef(false);
 useLayoutEffect(()=>{
  if(active||confirm){restoreFocus.current=true;return}
  if(!restoreFocus.current||pending)return;
  restoreFocus.current=false;
  root.current?.querySelector<HTMLButtonElement>('button:not([disabled])')?.focus({preventScroll:true});
 },[active,confirm,pending]);

 async function enter(mode:WorldXRMode){
  setConfirm(null);
  const r=renderer;
  if(!r||!navigator.xr||busy.current||sessionRef.current||!modes.includes(mode))return;
  const gen=++generation.current;busy.current=true;owner.current=r;setPending(true);callbacks.current.onPendingChange?.(true);setError('');setNotice('');setOverlayNote('');
  let session:XRSession|null=null;let ended=false,started=false;
  const current=()=>stillCurrent({mounted:mounted.current,generation:generation.current,owner:owner.current,renderer:latest.current,ended},gen);
  try{
   const init:XRSessionInit=sessionInit(mode,{placement,overlay:Boolean(overlay)}) as XRSessionInit;
   if(mode==='immersive-ar'&&overlay)Object.assign(init,{domOverlay:{root:overlay}});
   session=await navigator.xr.requestSession(mode,init);
   const s=session;
   const inputs=()=>{if(!mounted.current||sessionRef.current!==s)return;const list=Array.from(s.inputSources);setInputStatus(list.some(i=>i.hand)?'Hand input detected · select/pinch experimental':list.some(i=>i.gamepad)?'Controller detected':list.length?'Pointer input detected':'No immersive input detected')};
   s.addEventListener('end',()=>{
    ended=true;s.removeEventListener('inputsourceschange',inputs);
    if(sessionRef.current!==s)return;
    sessionRef.current=null;const o=owner.current;owner.current=null;if(o)o.xr.enabled=false;
    // A session that ends before it was shown is reported by the setup path, not as a normal exit.
    if(mounted.current&&started){setActive(null);setActiveMode(null);setOverlayNote('');callbacks.current.onMode(null);setNotice(n=>n||'Immersive mode ended. You are back in the browser view.')}
   },{once:true});
   if(!current()){await s.end().catch(()=>{});return}
   sessionRef.current=s;s.addEventListener('inputsourceschange',inputs);
   const settings=xrRenderSettings(quality);
   if(!r.xr.isPresenting)r.xr.setFramebufferScaleFactor(settings.framebufferScale);
   r.xr.setFoveation(settings.foveation);
   r.xr.enabled=true;r.xr.setReferenceSpaceType(mode==='immersive-vr'?'local-floor':'local');
   await r.xr.setSession(s);
   if(!current()){
    // Ended, unmounted or replaced during setup: release everything this attempt acquired.
    if(sessionRef.current===s){sessionRef.current=null;owner.current=null}
    r.xr.enabled=false;if(!ended)await s.end().catch(()=>{});
    if(mounted.current&&gen===generation.current)setError(describeXRError({name:'AbortError'}).message);
    return;
   }
   started=true;inputs();setActive(s);setActiveMode(mode);
   setOverlayNote(overlayStatus(mode,Boolean(overlay),(s as XRSession&{domOverlayState?:{type?:string}|null}).domOverlayState?.type));
   callbacks.current.onMode(mode);
  }catch(e){
   if(session&&sessionRef.current===session){sessionRef.current=null}
   if(owner.current===r&&!sessionRef.current)owner.current=null;
   if(session&&!ended)void session.end().catch(()=>{});
   r.xr.enabled=false;
   if(mounted.current&&gen===generation.current)setError(describeXRError(ended?{name:'AbortError'}:e).message);
  }finally{
   busy.current=false;
   if(mounted.current){setPending(false);callbacks.current.onPendingChange?.(false)}
  }
 }

 const access=useMemo(()=>{
  if(typeof navigator==='undefined')return null;
  let quickLook=false;try{quickLook=document.createElement('a').relList.supports('ar')}catch{quickLook=false}
  return planSpatialAccess({secure:window.isSecureContext,vr:supported.includes('immersive-vr'),ar:supported.includes('immersive-ar'),quickLook,webgl:Boolean(renderer),platform:detectPlatform(navigator.userAgent,navigator.maxTouchPoints??0,navigator.platform??'')});
 },[supported,renderer]);
 const best=access?recommended(access):null;

 return <div ref={root} className="space-y-2" data-xr-state={active?'active':pending?'pending':'idle'}>
  <div className="flex flex-wrap gap-2">
   {modes.map(mode=><Button key={mode} variant="outline" aria-haspopup="dialog" disabled={!renderer||pending||!!active||!supported.includes(mode)} onClick={()=>{setError('');setNotice('');setConfirm(mode)}}>{label(mode,placement,arLabel)}</Button>)}
   {active&&<Button variant="outline" onClick={()=>void active.end().catch(()=>setError('Use device controls to exit.'))}>Exit immersive mode</Button>}
  </div>
  {confirm&&!active&&<div role="dialog" aria-modal="false" aria-label={'Start '+label(confirm,placement,arLabel)} className="rounded-lg border p-3 space-y-2">
   <p className="text-sm">{permissionNotice(confirm,placement)}</p>
   <p className="text-xs text-muted-foreground">{confirm==='immersive-vr'?'Clear the space around you or stay seated. Teleport is the default; smooth movement and turning are optional comfort settings.':'Stay still in a permitted area away from traffic. Never use while driving. Keep other people out of view. Children should use the screen preview with a trusted adult. The model is not GPS-registered and the measurements are approximate.'}</p>
   <div className="flex flex-wrap gap-2"><Button disabled={!renderer||pending} onClick={()=>void enter(confirm)}>Allow and start</Button><Button variant="outline" onClick={()=>setConfirm(null)}>Cancel</Button></div>
  </div>}
  <p className="text-xs text-muted-foreground">{placement?'Experimental headset and surface placement pilot. Requires compatible secure browser and device permission. No GPS registration.':'Experimental WebXR preview on compatible secure browsers. AR is not GPS-registered. In-headset locomotion and conversation UI are not validated.'} {checked&&!supported.length?'Immersive mode unavailable here; use the 3D controls instead.':'Use device controls to exit.'}</p>
  {pending&&<p role="status" className="text-xs">Waiting for the browser to start immersive mode…</p>}
  {active&&<p role="status" className="text-xs">{inputStatus}</p>}
  {activeMode&&overlayNote&&<p role="status" aria-label="AR overlay status" className="text-xs">{overlayNote}</p>}
  {notice&&!active&&<p role="status" aria-label="Immersive session notice" className="text-xs">{notice}</p>}
  {error&&<p role="alert" className="text-sm">{error}</p>}
  {checked&&access&&best&&!active&&<details className="text-xs"><summary className="cursor-pointer">Ways to explore on this device · suggested: {best.label}</summary><ul aria-label="Spatial access options" className="mt-1 space-y-1">{access.map(o=><li key={o.id}><span className="font-medium">{o.label}</span>: {o.available?'available':'not available'}. {o.detail}</li>)}</ul></details>}
 </div>;
}
