// The switch between the two sets of recorded moves (movement/real.mjs), to compare them on the same person while he walks: the chosen
// ones, which every world plays, and the ones made only from free recordings. It lives on the practice pages alone; `?with=free` opens
// with the free ones, and whoever leaves these pages has the standard again.
import {useEffect,useState} from 'react';
import {SET,SETS,STANDARD,useSet as wear} from '../movement/index.mjs';

export const SET_NAMES:Record<string,string>=Object.fromEntries([['chosen','Chosen moves'],['free','Free moves']].filter(([id])=>SETS.includes(id)));
/** The set that is worn now, and a way to change it. key: a key of the keyboard that changes it too, unless somebody is typing. */
export function useMoveSet(key='KeyM'){
 const [now,setNow]=useState(SET.now),[busy,setBusy]=useState(false);
 const change=(to:string)=>{setBusy(true);wear(to).then(()=>setNow(SET.now),(e:Error)=>console.warn(e.message)).finally(()=>setBusy(false))};
 useEffect(()=>{const q=new URLSearchParams(window.location.search).get('with');if(q&&q in SET_NAMES)change(q);return()=>{void wear(STANDARD)}},[]);
 useEffect(()=>{const on=(e:KeyboardEvent)=>{if(SETS.length<2||e.code!==key||e.repeat||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName))return;change(SET.now==='free'?'chosen':'free')};window.addEventListener('keydown',on);return()=>window.removeEventListener('keydown',on)},[key]);
 return{now,busy,change};
}
export function MoveSets({now,busy,change,className=''}:ReturnType<typeof useMoveSet>&{className?:string}){
 if(SETS.length<2)return null;// a release may hold one set only
 return<div role="group" aria-label="Which movements" data-testid="move-sets" className={'flex overflow-hidden rounded-lg border bg-white/90 text-sm text-stone-900 '+className}>
  {Object.entries(SET_NAMES).map(([id,name])=><button key={id} type="button" aria-pressed={now===id} disabled={busy&&now!==id} onMouseDown={e=>e.preventDefault()/* the keys stay with the walker */} onClick={()=>change(id)} className="min-h-11 select-none px-3 aria-pressed:bg-stone-800 aria-pressed:text-white">{name}</button>)}</div>;
}
