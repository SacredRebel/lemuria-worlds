// Keeps the frame rate by drawing fewer pixels when a machine falls behind, and gives them back slowly when it has time.
import {useRef} from 'react';
import {useFrame} from '@react-three/fiber';

/** The next share of full resolution, from the middle frame time in milliseconds. Falls fast, rises slowly, and holds in between so it never hunts. */
export function nextScale(now:number,ms:number,floor:number):number{
 if(ms>38)return Math.max(floor,now*.85);if(ms>24)return Math.max(floor,now*.93);if(ms<13.5)return Math.min(1,now*1.04);return now;
}
/** Whether the machine cannot hold this profile at all: already at its fewest pixels and still under about 22 frames a second. */
export const struggles=(now:number,ms:number,floor:number)=>now<=floor+.001&&ms>45;
/** `onGiveUp` is called once, after two such spells in a row (about ten seconds in all from the start of a slow visit). */
/** `soon`: a very slow machine is answered after three seconds instead of after 45 pictures. */
export function Adaptive({scale,floor,onScale,onGiveUp,soon}:{scale:number;floor:number;onScale:(v:number)=>void;onGiveUp?:()=>void;soon?:boolean}){
 const times=useRef<number[]>([]),rest=useRef(3),long=useRef(0),bad=useRef(0);
 useFrame((_,dt)=>{
  if(document.hidden){times.current.length=0;long.current=0;rest.current=1.5;return}
  // A few long frames are a load or a tab coming back; eight in a row are the machine.
  if(dt>.4){if(++long.current<8){times.current.length=0;rest.current=1.5;return}}else long.current=0;
  rest.current-=dt;if(rest.current>0)return;times.current.push(dt*1000);const enough=long.current>=8?4:soon&&times.current.length>5&&times.current.reduce((a,b)=>a+b,0)>3000?times.current.length:45;if(times.current.length<enough)return;
  const mid=times.current.sort((a,b)=>a-b)[enough>>1],to=nextScale(scale,mid,floor);times.current=[];
  bad.current=struggles(scale,mid,floor)?bad.current+1:0;if(bad.current===2)onGiveUp?.();
  // A change of size clears every buffer, so small ones are not worth it.
  if(Math.abs(to-scale)>.03||(to!==scale&&(to===1||to===floor)))onScale(to);rest.current=to<scale?.6:4});
 return null;
}
