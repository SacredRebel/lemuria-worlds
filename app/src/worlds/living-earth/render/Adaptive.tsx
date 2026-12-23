// Keeps the frame rate by drawing fewer pixels when a machine falls behind, and gives them back slowly when it has time.
import {useRef} from 'react';
import {useFrame} from '@react-three/fiber';

/** The next share of full resolution, from the middle frame time in milliseconds. Falls fast, rises slowly, and holds in between so it never hunts. */
export function nextScale(now:number,ms:number,floor:number):number{
 if(ms>38)return Math.max(floor,now*.85);if(ms>24)return Math.max(floor,now*.93);if(ms<13.5)return Math.min(1,now*1.04);return now;
}
export function Adaptive({scale,floor,onScale}:{scale:number;floor:number;onScale:(v:number)=>void}){
 const times=useRef<number[]>([]),rest=useRef(3);
 useFrame((_,dt)=>{
  // Frames after a load or a hidden tab say nothing about the graphics card.
  if(dt>.4||document.hidden){times.current.length=0;rest.current=1.5;return}
  rest.current-=dt;if(rest.current>0)return;times.current.push(dt*1000);if(times.current.length<45)return;
  const mid=times.current.sort((a,b)=>a-b)[22],to=nextScale(scale,mid,floor);times.current=[];
  // A change of size clears every buffer, so small ones are not worth it.
  if(Math.abs(to-scale)>.03||(to!==scale&&(to===1||to===floor)))onScale(to);rest.current=to<scale?.6:4});
 return null;
}
