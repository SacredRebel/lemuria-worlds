// Who calls, and from where. Sounds come from the animals actually drawn, the nearest water and the nearest tree, so you can
// turn toward a jay and find it. Pure choices only; sound.ts makes the noise.
import {daylight,type Climate} from '../climate';
import type {Animal,AnimalId} from '../wildlife';
export type Point={x:number;y:number;z:number};
/** Where the listener's head is and which way it faces. */
export type Ears=Point&{fx:number;fy:number;fz:number};
export type Call='twitter'|'quail'|'jay'|'drum'|'scream'|'hoot'|'howl'|'croak'|'buzz';
/** `reach`: metres it carries. `every`: seconds between calls when one such animal is about. `ref`: how near it is at full loudness. */
export const CALLS:Partial<Record<AnimalId,{call:Call;reach:number;ref:number;every:number;day:number;night:number}>>={
 finch:{call:'twitter',reach:70,ref:7,every:5,day:1,night:0},quail:{call:'quail',reach:120,ref:12,every:14,day:1,night:0},
 jay:{call:'jay',reach:150,ref:14,every:16,day:1,night:0},woodpecker:{call:'drum',reach:170,ref:16,every:15,day:1,night:0},
 hawk:{call:'scream',reach:420,ref:40,every:34,day:.8,night:0},owl:{call:'hoot',reach:260,ref:24,every:16,day:0,night:1},
 coyote:{call:'howl',reach:620,ref:60,every:42,day:.04,night:1},frog:{call:'croak',reach:120,ref:9,every:2.2,day:.08,night:1},
 bee:{call:'buzz',reach:7,ref:1.2,every:3,day:1,night:0}};
/** The next animal to call in a stretch of `dt` seconds, or null. `roll` gives numbers from 0 to 1. */
export function nextCall(all:readonly Animal[],ears:Point,sky:Pick<Climate,'hour'|'season'|'rain'>,dt:number,roll:()=>number):{animal:Animal;call:Call;ref:number}|null{
 const light=daylight(sky.hour,sky.season),dry=Math.max(0,1-sky.rain*1.6),near=new Map<AnimalId,Animal[]>();
 for(const a of all){const c=CALLS[a.species];if(!c||Math.hypot(a.x-ears.x,a.y-ears.y,a.z-ears.z)>c.reach)continue;const l=near.get(a.species);if(l)l.push(a);else near.set(a.species,[a])}
 let best:{animal:Animal;call:Call;ref:number}|null=null,first=1;
 for(const[id,l]of near){const c=CALLS[id]!,awake=(c.day*light+c.night*(1-light))*(id==='frog'?Math.min(1,dry+sky.rain*1.2):dry),rate=awake*Math.min(3,Math.sqrt(l.length))/c.every;
  // Whoever's waiting time is up first; most moments nobody calls.
  if(rate<=0)continue;const p=1-Math.exp(-rate*dt),r=roll();if(r<p&&r/p<first){first=r/p;best={animal:l[Math.min(l.length-1,Math.floor(roll()*l.length))],call:c.call,ref:c.ref}}}
 return best;
}
/** Loudness at a distance: the same curve as the browser's own `inverse` panner, for tests and for old browsers without one. */
export const fall=(d:number,ref:number)=>ref/Math.max(ref,d);
/** Left (−1) to right (1) of the listener, for browsers without a panner. */
export function side(e:Ears,p:Point){const x=p.x-e.x,z=p.z-e.z,d=Math.hypot(x,z)||1,f=Math.hypot(e.fx,e.fz)||1;return Math.max(-1,Math.min(1,(-e.fz*x+e.fx*z)/(d*f)))}
