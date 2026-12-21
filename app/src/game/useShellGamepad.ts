import {useEffect,useRef} from 'react';
/** Shoulder buttons step along the bar, the right face button (Circle / B) goes back. Walking keeps the stick, the
 * D-pad and the bottom button (useWorldGamepad), so the two never share a control. */
export function useShellGamepad(act:{next:(by:1|-1)=>void;back:()=>void}){
 const latest=useRef(act);latest.current=act;
 useEffect(()=>{
  let timer=0,held='';
  const read=()=>{
   const pad=navigator.getGamepads?.().find(Boolean);if(!pad||document.hidden)return;
   const now=pad.buttons[4]?.pressed?'left':pad.buttons[5]?.pressed?'right':pad.buttons[1]?.pressed?'back':'';
   if(now!==held){held=now;if(now==='back')latest.current.back();else if(now)latest.current.next(now==='right'?1:-1)}
  };
  const start=()=>{if(!timer)timer=window.setInterval(read,80)};
  if(navigator.getGamepads?.().some(Boolean))start();
  window.addEventListener('gamepadconnected',start);
  return()=>{window.clearInterval(timer);window.removeEventListener('gamepadconnected',start)};
 },[]);
}
