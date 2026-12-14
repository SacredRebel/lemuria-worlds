// Playground things (your character, your wallet) open in place, as a panel over the world or dashboard.
// Playground owns the code and data; this only frames its page. Nothing is sent into the frame: no session, token or personal data.
import {useEffect,useRef,useState,useSyncExternalStore,type ReactNode} from 'react';
import {ExternalLink,X} from 'lucide-react';
import {playgroundHome} from '../plugs/missions';
import {setLocalWorldInputPaused} from '../plugs/world-input';
import {useIdentity} from '../plugs/identity';
import './playground-panel.css';

export type PanelKind='character'|'wallet';
const KINDS:Record<PanelKind,{path:string;title:string;note?:string}>={
 character:{path:'/avatar',title:'Your character'},
 wallet:{path:'/wallet',title:'Your wallet',note:'Test network only. Nothing financial is live, and XP never turns into tokens or money.'},
};
/** The bare Playground page for a panel (`?panel=1` hides Playground's own menus). */
export const panelUrl=(kind:PanelKind,origin:string=playgroundHome)=>origin+KINDS[kind].path+'?panel=1';
/** Account stays a full Playground page, opened in a new tab. */
export const playgroundAccountUrl=playgroundHome+'/account';

let open:PanelKind|null=null,opener:Element|null=null,characterRevision=0;
const listeners=new Set<()=>void>();
const emit=()=>{for(const l of listeners)l()};
const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}};
export function openPlaygroundPanel(kind:PanelKind){if(open!==kind){opener=open?opener:document.activeElement;open=kind;emit()}}
export function closePlaygroundPanel(){if(!open)return;open=null;emit();const back=opener;opener=null;if(back instanceof HTMLElement&&back.isConnected)back.focus()}
/** Bumped when Playground says the character was saved; hooks that load the character re-read on change. */
export const useCharacterRevision=()=>useSyncExternalStore(subscribe,()=>characterRevision,()=>characterRevision);
const usePanel=()=>useSyncExternalStore(subscribe,()=>open,()=>open);

/** Exactly Playground's `{source:'playground',type:'character-saved'}` from the Playground origin; anything else is ignored. */
export function isCharacterSaved(event:{origin:string;data:unknown},origin:string){
 const d=event.data as Record<string,unknown>|null;
 return event.origin===origin&&!!d&&typeof d==='object'&&!Array.isArray(d)&&d.source==='playground'&&d.type==='character-saved';
}

/** A button that opens a panel; keeps the look of the place it sits in. */
export function PanelButton({kind,className,children,'aria-label':label}:{kind:PanelKind;className?:string;children:ReactNode;'aria-label'?:string}){
 return <button type="button" className={className} aria-label={label} aria-haspopup="dialog" onClick={()=>openPlaygroundPanel(kind)}>{children}</button>;
}

// shortcut: no focus trap inside the dialog (focus can tab out to the page behind); add one if testers get lost.
export function PlaygroundPanel(){
 const kind=usePanel();const {refresh}=useIdentity();const reload=useRef(refresh);reload.current=refresh;
 const frame=useRef<HTMLIFrameElement>(null),heading=useRef<HTMLHeadingElement>(null);
 const [state,setState]=useState<'loading'|'loaded'|'failed'>('loading');
 useEffect(()=>{
  if(!kind)return;
  setState(navigator.onLine?'loading':'failed');setLocalWorldInputPaused(true);heading.current?.focus();
  // A page blocked by its headers still fires load in most browsers, so the plain link below always stays visible.
  const slow=window.setTimeout(()=>setState(s=>s==='loading'?'failed':s),45000);
  const offline=()=>setState('failed');
  const esc=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closePlaygroundPanel()}};
  const message=(e:MessageEvent)=>{if(e.source===frame.current?.contentWindow&&isCharacterSaved(e,playgroundHome)){characterRevision++;emit();void reload.current()}};
  window.addEventListener('offline',offline);window.addEventListener('keydown',esc,true);window.addEventListener('message',message);
  return()=>{window.clearTimeout(slow);window.removeEventListener('offline',offline);window.removeEventListener('keydown',esc,true);window.removeEventListener('message',message);setLocalWorldInputPaused(false)};
 },[kind]);
 if(!kind)return null;
 const {title,note}=KINDS[kind],url=panelUrl(kind);
 return <div className="pg-panel-scrim" onClick={e=>{if(e.target===e.currentTarget)closePlaygroundPanel()}}>
  <section className="pg-panel" role="dialog" aria-modal="true" aria-labelledby="pg-panel-title" data-state={state}>
   <header><h2 id="pg-panel-title" ref={heading} tabIndex={-1}>{title}<small>On Playground</small></h2><button type="button" onClick={closePlaygroundPanel} aria-label={'Close '+title.toLowerCase()}><X size={22}/></button></header>
   {note&&<p className="pg-panel-note">{note}</p>}
   {state==='loading'&&<p className="pg-panel-note" role="status">Opening Playground…</p>}
   {state==='failed'
    ?<div className="pg-panel-fallback" role="status"><p>{navigator.onLine?'Playground did not open inside the world.':'You are offline, so Playground cannot open here.'}</p><p>You can open the same page on Playground in a new tab.</p></div>
    :<iframe ref={frame} key={url} src={url} title={title+' on Playground'} referrerPolicy="strict-origin" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox" onLoad={()=>setState('loaded')}/>}
   <a className="pg-panel-out" href={url.replace('?panel=1','')} target="_blank" rel="noopener noreferrer">{state==='failed'?'Open on Playground':'Not showing? Open on Playground'}<ExternalLink size={14}/></a>
  </section>
 </div>;
}

/** Account lives on Playground (new tab). Signing this browser out of Worlds stays here. */
export function AccountLinks({className='dash-link',signOut=true}:{className?:string;signOut?:boolean}){
 const {session,signOut:out}=useIdentity();
 return <><a className={className} href={playgroundAccountUrl} target="_blank" rel="noopener noreferrer">Account on Playground<ExternalLink size={13} aria-hidden="true" style={{display:'inline',marginLeft:4}}/></a>
  {signOut&&session&&<button type="button" className={className} onClick={()=>void out()}>Sign out of Worlds on this device</button>}</>;
}
