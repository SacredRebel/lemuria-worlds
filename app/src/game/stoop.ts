// Crouching in the worlds whose own hands never had it: Z goes down and comes up again, and whoever shows the
// Crouch button (Settings, Controls) has it under the thumb. The kit's hands (kit-walk.ts) read it.
import {useEffect} from 'react';
import {isWorldInputPaused} from '../plugs/world-input';
import {asMade} from '../avatar-pack/old-walker';
import {usualKey} from './shared-settings';

let low=false;
/** The first walkers of these worlds cannot crouch, so with "As this world was made" nobody does. */
export const stooping=()=>low&&!asMade();
export const stoop=(v=!low)=>{low=v};
export const STOOP_THUMB={id:'crouch',icon:'crouch',name:'Crouch'};
const typing=(t:EventTarget|null)=>t instanceof HTMLElement&&!!t.closest('input,select,textarea,[contenteditable=true]');
/** One world's ears for it. Leaving the world stands up. */
export function useStoop(on=true){
 useEffect(()=>{
  if(!on)return;const key=(e:KeyboardEvent)=>{if(e.repeat||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||usualKey(e.code)!=='KeyZ'||typing(e.target)||isWorldInputPaused())return;e.preventDefault();stoop()};
  window.addEventListener('keydown',key);return()=>{window.removeEventListener('keydown',key);low=false};
 },[on]);
}
