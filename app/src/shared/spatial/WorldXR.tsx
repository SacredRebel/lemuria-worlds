import {useEffect,useRef,useState} from 'react';
import type {WebGLRenderer} from 'three';
import {Button} from '../ui/button';
export type WorldXRMode='immersive-vr'|'immersive-ar';
export function WorldXR({renderer,onMode,placement=false,modes=['immersive-vr','immersive-ar'],overlay=null,arLabel='Place sanctuary in AR',onPendingChange}:{renderer:WebGLRenderer|null;onMode:(mode:WorldXRMode|null)=>void;placement?:boolean;modes?:WorldXRMode[];overlay?:HTMLElement|null;arLabel?:string;onPendingChange?:(pending:boolean)=>void}){
 const [inputStatus,setInputStatus]=useState('No immersive input detected');const [supported,setSupported]=useState<WorldXRMode[]>([]),[active,setActive]=useState<XRSession|null>(null),[error,setError]=useState(''),[pending,setPending]=useState(false);
 const sessionRef=useRef<XRSession|null>(null),busy=useRef(false),mounted=useRef(false);
 useEffect(()=>{mounted.current=true;const xr=navigator.xr;if(window.isSecureContext&&xr)void Promise.all((['immersive-vr','immersive-ar'] as const).map(async mode=>await xr.isSessionSupported(mode).catch(()=>false)?mode:null)).then(items=>{if(mounted.current)setSupported(items.filter((x):x is WorldXRMode=>x!==null))});return()=>{mounted.current=false;void sessionRef.current?.end().catch(()=>{})}},[]);
 useEffect(()=>{if(!overlay)return;const prevent=(e:Event)=>{if(e.target instanceof Element&&e.target.closest('button,input,select,label,a,textarea'))e.preventDefault()};overlay.addEventListener('beforexrselect',prevent);return()=>overlay.removeEventListener('beforexrselect',prevent)},[overlay]);
 async function enter(mode:WorldXRMode){
  if(!renderer||!navigator.xr||busy.current||sessionRef.current||!modes.includes(mode))return;
  busy.current=true;setPending(true);onPendingChange?.(true);setError('');let session:XRSession|null=null;
  try{
   const init:XRSessionInit={requiredFeatures:mode==='immersive-vr'?['local-floor']:placement?['local','hit-test']:['local'],optionalFeatures:mode==='immersive-vr'?['hand-tracking']:overlay?['dom-overlay']:[]};
   if(mode==='immersive-ar'&&overlay)Object.assign(init,{domOverlay:{root:overlay}});
   session=await navigator.xr.requestSession(mode,init);
   if(!mounted.current){await session.end();return}
   sessionRef.current=session;const current=session;const inputs=()=>{if(!mounted.current)return;const list=Array.from(current.inputSources);setInputStatus(list.some(i=>i.hand)?'Hand input detected · select/pinch experimental':list.some(i=>i.gamepad)?'Controller detected':list.length?'Pointer input detected':'No immersive input detected')};current.addEventListener('inputsourceschange',inputs);inputs();
   current.addEventListener('end',()=>{current.removeEventListener('inputsourceschange',inputs);if(sessionRef.current!==current)return;sessionRef.current=null;renderer.xr.enabled=false;if(mounted.current){setActive(null);onMode(null)}},{once:true});
   renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType(mode==='immersive-vr'?'local-floor':'local');
   await renderer.xr.setSession(current);
   if(mounted.current&&sessionRef.current===current){setActive(current);onMode(mode)}
  }catch(e){if(session)void session.end().catch(()=>{});renderer.xr.enabled=false;if(mounted.current)setError(e instanceof Error?e.message:'Immersive session unavailable')}
  finally{busy.current=false;if(mounted.current){setPending(false);onPendingChange?.(false)}}
 }
 return <div className="space-y-2"><div className="flex flex-wrap gap-2">{modes.map(mode=><Button key={mode} variant="outline" disabled={!renderer||pending||!!active||!supported.includes(mode)} onClick={()=>void enter(mode)}>{mode==='immersive-vr'?'VR preview':placement?arLabel:'AR tabletop preview'}</Button>)}{active&&<Button variant="outline" onClick={()=>void active.end().catch(()=>setError('Use device controls to exit.'))}>Exit immersive mode</Button>}</div><p className="text-xs text-muted-foreground">{placement?'Experimental headset and surface placement pilot. Requires compatible secure browser and device permission. No GPS registration.':'Experimental WebXR preview on compatible secure browsers. AR is not GPS-registered. In-headset locomotion and conversation UI are not validated.'} {!supported.length?'Immersive mode unavailable here; use the 3D controls instead.':'Use device controls to exit.'}</p>{active&&<p role="status" className="text-xs">{inputStatus}</p>}{error&&<p role="alert" className="text-sm">{error}</p>}</div>
}
