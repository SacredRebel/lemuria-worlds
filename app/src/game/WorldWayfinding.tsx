// L61-07 in-world wayfinding: a compass toward the current objective, save status and a world map (M).
// It sits inside the objective card so the HUD layout is unchanged. The map shows only this device's own
// position in the concept Sanctuary; nothing here is a real-world location and nothing is sent anywhere.
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Link} from 'react-router-dom';
import {Map as MapIcon,X} from 'lucide-react';
import {plots} from './garden-challenge';
import {DESTINATIONS,bearing,cardinal,firstSteps,toMap} from './start-game';
import {isWorldInputPaused} from '../plugs/world-input';
import type {Campaign} from './sanctuary-campaign';
import {useAccountSave} from '../plugs/account-save';
import type {Portal} from '../worlds/future-earth/global-world';

type P={x:number;z:number};
export function CompassTape({position,target,label,heading=0}:{position:P;target?:P;label?:string;heading?:number}){
 const deg=target?bearing(position,target):null;const dist=target?Math.hypot(target.x-position.x,target.z-position.z):0;
 // The middle of the tape is where the camera looks (north when it does not turn).
 const at=(d:number)=>(((d-heading+180)%360+360)%360)/360*100;
 return <div className="mt-1" data-testid="compass" data-bearing={deg===null?'':Math.round(deg)}>
  <div role="img" aria-label={deg===null?'Compass: you are at the objective':'Compass: objective '+cardinal(deg)+', '+dist.toFixed(1)+' units'} className="relative h-5 overflow-hidden rounded border border-white/25 bg-black/25 text-[12px] leading-5">
   {([['S',at(180)],['W',at(270)],['N',at(0)],['E',at(90)],...(heading===0?[['S',100]] as const:[])] as const).map(([c,l],i)=><span key={i} aria-hidden="true" className={'absolute -translate-x-1/2 '+(c==='N'?'font-bold text-[#e3c689]':'text-[#c9dfd1]')} style={{left:l+'%'}}>{c}</span>)}
   {deg!==null&&<span aria-hidden="true" className="absolute top-0 h-full w-1.5 -translate-x-1/2 rounded bg-[#8dd8cc]" style={{left:at(deg)+'%'}}/>}
  </div>
  {deg!==null&&<p className="hidden text-[12px] text-[#c9dfd1] sm:block">{label?label+' · ':''}{cardinal(deg)} · {dist.toFixed(1)} units</p>}
 </div>;
}

export function WorldWayfinding({heading,position,target,targetLabel,portals,campaign,saved,signedIn,hasSelf,keysOff}:{heading?:number;position:P;target?:P;targetLabel?:string;portals:Portal[];campaign:Campaign;saved:boolean;signedIn:boolean;hasSelf:boolean;keysOff?:boolean}){
 const account=useAccountSave();const [open,setOpen]=useState(false);const opener=useRef<HTMLButtonElement>(null),close=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(keysOff)return;const key=(e:KeyboardEvent)=>{
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
  if(e.target instanceof HTMLElement&&e.target.closest('input,select,textarea,[contenteditable]'))return;
  if(e.key==='Escape'&&open){setOpen(false);return}
  if(e.key.toLowerCase()==='m'&&(open||!isWorldInputPaused())){e.preventDefault();setOpen(o=>!o)}
 };window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[keysOff,open]);
 const wasOpen=useRef(false);
 useEffect(()=>{if(open)close.current?.focus();else if(wasOpen.current)opener.current?.focus();wasOpen.current=open},[open]);
 const steps=firstSteps({signedIn,hasSelf,started:true,campaign,saved});const me=toMap(position);
 return <>
  <CompassTape heading={heading} position={position} target={target} label={targetLabel}/>
  <div className="mt-1 flex items-center justify-between gap-2 text-[12px]">
   <span role="status" aria-label="Save status" data-testid="save-status" data-saved={saved?'yes':'no'} className={saved?'text-[#8dd8cc]':'text-[#ffb4a2]'}>{saved?'✓ Saved':'Not saved'}<span className="sr-only sm:not-sr-only">{saved?(account.state==='saved'?' to your account':' on this device'):' · storage unavailable'}</span></span>
   <button ref={opener} type="button" aria-label="Map (M)" aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)} className="flex items-center gap-1 rounded-lg border border-white/30 px-2 py-1"><MapIcon className="h-3 w-3"/>Map<span aria-hidden="true" className="hidden sm:inline"> · M</span></button>
  </div>
  {open&&createPortal(<div className="fixed inset-0 z-[80] grid place-items-center bg-black/55 p-3" onClick={e=>{if(e.target===e.currentTarget)setOpen(false)}}>
   <section role="dialog" aria-modal="true" aria-labelledby="world-map-title" className="max-h-[92dvh] w-full max-w-3xl overflow-auto rounded-2xl border border-[#d8c392]/60 bg-[#102d28] p-4 text-[#f7f0df] shadow-2xl">
    <header className="flex items-center justify-between gap-2"><h2 id="world-map-title" className="text-lg font-semibold">World map · Central Lemurian Sanctuary</h2><button ref={close} type="button" aria-label="Close map" onClick={()=>setOpen(false)} className="rounded-full border border-white/30 p-2"><X className="h-4 w-4"/></button></header>
    <p className="text-xs text-[#c9dfd1]">Concept world, not a surveyed or real place. North is up. Only you see your position here.</p>
    <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
     <div className="relative aspect-[16/14] w-full overflow-hidden rounded-xl border border-[#74998a] bg-[#244b41]" role="img" aria-label="Map of the Sanctuary: gates, garden plots, your position and the current objective" data-testid="world-map">
      <span aria-hidden="true" className="absolute left-1/2 top-1 -translate-x-1/2 text-xs font-bold text-[#e3c689]">N</span>
      <span aria-hidden="true" className="absolute rounded-full border border-[#74998a] bg-[#2f6a73]" style={{...pos(toMap({x:0,z:0})),width:'9%',height:'10%',transform:'translate(-50%,-50%)'}}/>
      {portals.map(p=><Marker key={p.id} at={toMap(p)} className="h-3 w-3 rounded-full bg-[#d6be80]" label={p.title}/>)}
      {plots.map(p=><Marker key={p.id} at={toMap(p)} className={'h-2.5 w-2.5 rounded-sm '+(campaign.garden[p.id]===2?'bg-[#7fc47f]':'bg-[#8a6f4a]')} label={'Plot '+p.id} quiet/>)}
      {target&&<Marker at={toMap(target)} className="h-4 w-4 rotate-45 border-2 border-[#8dd8cc]" label="Objective" quiet/>}
      <span data-testid="map-player" aria-hidden="true" className="absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#0f4338] bg-white" style={pos(me)}/>
     </div>
     <div className="space-y-3 text-sm">
      <section aria-labelledby="first-journey"><h3 id="first-journey" className="font-semibold">Your first journey</h3>
       <ol className="mt-1 space-y-1">{steps.map(s=><li key={s.id} data-step={s.id} data-done={s.done?'yes':'no'} className="flex gap-2"><span aria-hidden="true">{s.done?'✓':'○'}</span><span className={s.done?'text-[#c9dfd1]':''}>{s.title}<span className="sr-only">{s.done?' (done)':' (to do)'}</span></span></li>)}</ol></section>
      <section aria-labelledby="map-legend"><h3 id="map-legend" className="font-semibold">Legend</h3><ul className="mt-1 grid grid-cols-2 gap-1 text-xs"><li>● Gate</li><li>■ Garden plot</li><li>◇ Objective</li><li>○ You</li></ul></section>
      <nav aria-label="Other destinations"><h3 className="font-semibold">Travel elsewhere</h3><ul className="mt-1 space-y-1">{DESTINATIONS.filter(d=>d.id!=='sanctuary').map(d=><li key={d.id}><Link className="underline" to={d.href}>{d.title}</Link> <span className="text-xs text-[#c9dfd1]">· {d.status}</span></li>)}</ul></nav>
     </div>
    </div>
   </section>
  </div>,document.body)}
 </>;
}
const pos=(m:{left:number;top:number})=>({left:m.left+'%',top:m.top+'%'});
function Marker({at,className,label,quiet}:{at:{left:number;top:number};className:string;label:string;quiet?:boolean}){
 // Gates are labelled; plots and the objective are told apart by the legend, so labels never overlap.
 return <span className="absolute -translate-x-1/2 -translate-y-1/2" style={pos(at)} title={label}><span aria-hidden="true" className={'block '+className}/>{!quiet&&<span className="absolute left-1/2 top-full mt-0.5 -translate-x-1/2 whitespace-nowrap text-[12px] text-[#f1ead7]">{label}</span>}</span>;
}
