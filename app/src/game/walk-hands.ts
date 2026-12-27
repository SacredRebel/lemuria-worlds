// Keys, arrow buttons and gamepad of the worlds that walk with the courtyard's walker: each says which way is held.
import {useEffect,type MutableRefObject} from 'react';
import {isWorldInputPaused} from '../plugs/world-input';
import {addStep,cameraRelative,letGo,type Motion} from '../worlds/sanctuary/courtyard-motion';
import {runs} from './walk-thumb';
import {oldWalker,type KitMotion} from './kit-walk';
import {holdFrom,type Holds} from '../worlds/sanctuary/CourtyardWalker';

const WAYS:Record<string,readonly [number,number]>={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]};
type Key=Pick<KeyboardEvent,'code'|'timeStamp'|'repeat'|'altKey'|'ctrlKey'|'metaKey'|'target'|'defaultPrevented'|'preventDefault'>;
type At={timeStamp:number};
const elsewhere=(t:EventTarget|null)=>typeof HTMLElement!=='undefined'&&t instanceof HTMLElement&&Boolean(t.closest('input,select,textarea,button,a,[contenteditable]'));

export function walkHands(motion:MutableRefObject<Motion>){
 const holds:MutableRefObject<Holds>={current:new Map()},run:{current:boolean;keep:boolean}={current:false,keep:false};
 let finger=false;// the click that ends this touch has already walked
 const start=(name:string,x:number,z:number,since:number)=>{if(!isWorldInputPaused())holds.current.set(name,{x,z,since,from:holdFrom(motion.current)})};
 const end=(name:string,at:number)=>{const h=holds.current.get(name);if(h&&holds.current.delete(name)&&!holds.current.size&&!isWorldInputPaused())letGo(motion.current,h,at)};
 const shift=(e:Key)=>e.code==='ShiftLeft'||e.code==='ShiftRight';
 const jump=()=>{if(!isWorldInputPaused())(motion.current as KitMotion).jump=true};
 return{holds,run,jump,
  /** The Run button beside the stick: sprints until it is pressed again. */
  toggleRun(){run.keep=!run.keep;return run.keep},
  /** True when the key walks. */
  down(e:Key){
   if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||elsewhere(e.target))return false;
   if(shift(e)){run.current=true;return true}
   if(e.code==='Space'&&!oldWalker()){e.preventDefault();if(!e.repeat)jump();return true}
   const way=WAYS[e.code];if(!way)return false;
   e.preventDefault();if(!e.repeat)start(e.code,way[0],way[1],e.timeStamp);return true;
  },
  up(e:Key){if(shift(e))run.current=false;end(e.code,e.timeStamp)},
  clear(){holds.current.clear();run.current=false},
  /** The gamepad repeats itself while it is pushed; `clear` or 0.24 s of silence ends it. */
  stick(x:number,z:number){const now=performance.now(),h=holds.current.get('gamepad');start('gamepad',x,z,h?.since??now);const n=holds.current.get('gamepad');if(n)n.until=now+240},
  /** The thumb's stick: walks while it is pushed, runs past the ring. */
  thumb(v:{x:number;z:number}){
   if(!v.x&&!v.z){if(holds.current.delete('thumb'))run.current=false;return}
   start('thumb',v.x,v.z,holds.current.get('thumb')?.since??performance.now());run.current=runs(v)},
  /** One arrow button: held it walks, tapped (or pressed by keyboard) it makes one step. */
  pad(x:number,z:number){
   const name='pad'+x+z,off=()=>{holds.current.delete(name)};
   return{onPointerDown(e:At){finger=true;start(name,x,z,e.timeStamp)},onPointerUp(e:At){end(name,e.timeStamp)},onPointerCancel:off,onPointerLeave:off,onContextMenu(e:{preventDefault():void}){e.preventDefault()},
    onClick(){if(finger){finger=false;return}if(!isWorldInputPaused()){const d=cameraRelative(x,z,motion.current.view??0);addStep(motion.current,d.x,d.z)}}};
  }};
}

/** The keys of the whole page walk while `on`; everything held is let go when the page is left or hidden. */
export function useWalkKeys(hands:ReturnType<typeof walkHands>,on:boolean){
 useEffect(()=>{
  if(!on)return;
  const down=(e:KeyboardEvent)=>{hands.down(e)},up=(e:KeyboardEvent)=>hands.up(e),clear=()=>hands.clear();
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);window.addEventListener('pagehide',clear);document.addEventListener('visibilitychange',clear);
  return()=>{clear();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);window.removeEventListener('pagehide',clear);document.removeEventListener('visibilitychange',clear)};
 },[hands,on]);
}
