// The one walking control for thumbs, the same in every world: it waits in the lower left corner, comes to wherever the thumb
// lands beside it, and springs back. Looking around is a drag anywhere else on the picture.
import {useCallback,useEffect,useRef,type PointerEvent} from 'react';
import type {Point} from '../worlds/sanctuary/sanctuary';
import {quarterStep,runs,thumb,TRAVEL} from './walk-thumb';
import './walk-stick.css';

const PETALS=[0,60,120,180,240,300].map(a=>[Math.cos(a*Math.PI/180)*20,Math.sin(a*Math.PI/180)*20] as const);
const STEP_MS=260;

/** `onMove` hears every movement of the thumb; `onStep` instead, where everybody moves in whole steps, one step at a time. */
export function WalkStick({onMove,onStep,disabled=false}:{onMove?:(v:Point)=>void;onStep?:(x:number,z:number)=>void;disabled?:boolean}){
 const base=useRef<HTMLDivElement>(null),knob=useRef<HTMLSpanElement>(null),held=useRef<{id:number;x:number;y:number}|null>(null),way=useRef<Point>({x:0,z:0}),timer=useRef(0);
 const out=useRef({onMove,onStep});useEffect(()=>{out.current={onMove,onStep}});
 const say=useCallback((v:Point)=>{
  way.current=v;out.current.onMove?.(v);
  const on=Boolean(v.x||v.z)&&Boolean(out.current.onStep);
  if(on&&!timer.current){const step=()=>{const [x,z]=quarterStep(way.current);out.current.onStep?.(x,z)};step();timer.current=window.setInterval(step,STEP_MS)}
  if(!on&&timer.current){window.clearInterval(timer.current);timer.current=0}
 },[]);
 const end=useCallback(()=>{
  if(!held.current)return;held.current=null;say({x:0,z:0});
  const b=base.current,k=knob.current;if(b){b.style.transform='';delete b.dataset.on;delete b.dataset.run}if(k)k.style.transform='';
 },[say]);
 // A menu, another tab or a call takes the thumb away without a pointerup.
 useEffect(()=>{if(disabled)end()},[disabled,end]);
 useEffect(()=>{window.addEventListener('blur',end);document.addEventListener('visibilitychange',end);return()=>{window.removeEventListener('blur',end);document.removeEventListener('visibilitychange',end);end()}},[end]);
 const move=(e:PointerEvent)=>{
  const h=held.current;if(!h||h.id!==e.pointerId)return;
  const dx=e.clientX-h.x,dy=e.clientY-h.y,r=Math.hypot(dx,dy),k=r>TRAVEL?TRAVEL/r:1,v=thumb(dx,dy);
  if(knob.current)knob.current.style.transform=`translate3d(${dx*k}px,${dy*k}px,0)`;
  if(base.current)base.current.toggleAttribute('data-run',runs(v));
  say(v);
 };
 const down=(e:PointerEvent<HTMLDivElement>)=>{
  if(held.current||disabled||e.button>0)return;e.preventDefault();e.stopPropagation();
  try{e.currentTarget.setPointerCapture(e.pointerId)}catch{/* synthetic pointer */}
  const b=base.current!,r=b.getBoundingClientRect(),z=e.currentTarget.getBoundingClientRect(),half=r.width/2;
  // The ring comes under the thumb, but never over the edge of the screen.
  const x=Math.max(z.left+half,e.clientX),y=Math.min(z.bottom-half,e.clientY);
  held.current={id:e.pointerId,x,y};b.dataset.on='';b.style.transform=`translate3d(${x-r.left-half}px,${y-r.top-half}px,0)`;move(e);
 };
 const lift=(e:PointerEvent)=>{if(held.current?.id===e.pointerId)end()};
 return <div className="walk-zone" onPointerDown={down} onPointerMove={move} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift} onContextMenu={e=>e.preventDefault()}>
  <div ref={base} role="group" aria-label="Move stick" className="walk-ring">
   <svg viewBox="-62 -62 124 124" aria-hidden="true"><circle r="60"/><circle r="46" className="soft"/>{PETALS.map(([x,y])=><circle key={x+','+y} cx={x} cy={y} r="20" className="soft"/>)}<path d="M0-55l4 6h-8zM0 55l4-6h-8zM-55 0l6 4v-8zM55 0l-6 4v-8z"/></svg>
   <span ref={knob} className="walk-knob"/>
  </div>
 </div>;
}
