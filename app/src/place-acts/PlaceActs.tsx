// The one bar of the spot, hung into the game once for every world: GameShell.tsx shows it, each world names its places (Side.place).
import {useEffect,useRef,type MutableRefObject} from 'react';
import {doing} from '../avatar-pack/doing';
import type {Menu,Side} from '../game/new-menu/side';
import {createPlaceBar} from './place-acts.mjs';
import './place-acts.css';
/** '#rrggbb' as the three numbers the menu's colours are made of. */
const three=(c?:string)=>{const m=/^#([0-9a-f]{6})$/i.exec(c??'');return m?[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16)).join(','):''};
/** The spot the menu keeps free for these buttons on a phone (menu.css, --actions-…). It stands inside the menu's own shadow, so its words are carried over; a menu without them leaves the bar where place-acts.css puts it. */
const FREE=['--actions-d','--actions-gap','--actions-right','--actions-bottom'];
function freeSpot(box:HTMLElement){
 const root=(window as unknown as {__lemuriaMenu?:Menu}).__lemuriaMenu?.root,s=root?getComputedStyle(root):null,v=FREE.map(k=>s?.getPropertyValue(k).trim()??''),all=v.every(Boolean);
 FREE.forEach((k,i)=>all?box.style.setProperty(k,v[i]):box.style.removeProperty(k));box.toggleAttribute('data-free',all);
}
export function PlaceActs({side,on}:{side:MutableRefObject<Side|null>;on:boolean}){
 const host=useRef<HTMLDivElement>(null),live=useRef(on);live.current=on;
 useEffect(()=>{const html=document.documentElement,bar=createPlaceBar({host:host.current!,place:()=>{const s=side.current,p=s?.place?.();if(!p||s?.hud?.().card)return null;
   for(const[k,v]of[['--c-gold',three(s?.wear?.gold)],['--c-ink',three(s?.wear?.ink)],['--c-glass',three(s?.wear?.glass)],['--w-round',s?.wear?.round??''],['--w-sans',s?.wear?.sans??'']])host.current?.style.setProperty(k,v);if(host.current)freeSpot(host.current);return p},
  hush:()=>!live.current||html.classList.contains('menu-open')||html.hasAttribute('data-speaking')||!!doing()||!!side.current?.busy?.()});
  return()=>bar.stop()},[side]);
 useEffect(()=>{if(!on)host.current?.querySelector<HTMLElement>('.place-bar')?.setAttribute('hidden','')},[on]);
 return <div ref={host} className="nm-place"/>;
}
