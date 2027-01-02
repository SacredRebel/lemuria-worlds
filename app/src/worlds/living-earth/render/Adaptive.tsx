// Keeps the frame rate by drawing fewer pixels when a machine falls behind, and gives them back when it has time.
// The rules are in ../../../shared/graphics/pace.ts.
import {useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {Pacer} from '../../../shared/graphics/pace';

/** `onGiveUp` is called once, after two spells far too slow with nothing left to take away (about ten seconds in all from the start of a slow visit). */
/** `soon`: a very slow machine is answered after three seconds instead of six; any other after 45 pictures. */
export function Adaptive({scale,floor,fps=60,onScale,onGiveUp,soon}:{scale:number;floor:number;/** Pictures a second to hold. */fps?:number;onScale:(v:number)=>void;onGiveUp?:()=>void;soon?:boolean}){
 const pacer=useRef<Pacer|null>(null),times=useRef<number[]>([]),rest=useRef(3),long=useRef(0),told=useRef(false);
 if(!pacer.current||pacer.current.aim.fps!==fps||pacer.current.aim.floor!==floor){pacer.current=new Pacer({fps,floor},scale);times.current=[];told.current=false}
 useFrame((_,dt)=>{
  if(document.hidden){times.current.length=0;long.current=0;rest.current=1.5;return}
  // A few long frames are a load or a tab coming back; eight in a row are the machine.
  if(dt>.4){if(++long.current<8){times.current.length=0;rest.current=1.5;return}}else long.current=0;
  rest.current-=dt;if(rest.current>0)return;times.current.push(dt*1000);const t=times.current,all=t.reduce((a,b)=>a+b,0),enough=long.current>=8?4:t.length>5&&all>(soon?3000:6000)?t.length:45;if(t.length<enough)return;
  const p=pacer.current!,late=t.filter(v=>v>1500/fps).length/t.length,mid=t.sort((a,b)=>a-b)[t.length>>1],to=p.feed({mid,late,seconds:all/1000});times.current=[];
  if(p.beaten&&!told.current){told.current=true;onGiveUp?.()}
  if(to!==scale)onScale(to);rest.current=.6});
 return null;
}
