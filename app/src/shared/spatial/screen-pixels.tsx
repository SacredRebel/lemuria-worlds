import {useState} from 'react';
import {Adaptive} from '../../worlds/living-earth/render/Adaptive';

/** Where the last view ended up, so the next house does not have to find out again how fast this machine is. */
let found:number|null=null;
/** A wide screen starts with fewer: no more than about 2.3 million pixels, and never fewer than the floor. */
export const startScale=(ratio:number,floor:number)=>Math.max(floor,Math.min(1,Math.sqrt(2.3e6/Math.max(1,innerWidth*innerHeight*ratio*ratio))));

/** The pixels of a view that fills the screen. Under the old pages a house stood in a frame of 612 points; now it has the
 * whole window, about twice as many pixels. A machine that keeps up draws them all. One that falls behind draws fewer,
 * in small steps and never less than `floor` a side, the way the Living Earth does it: then the picture is a little
 * softer and as quick as it was in its frame. Put `steady` inside the Canvas; not in a headset, which has its own size. */
/** `soft`: this device is known to be slow, so it begins with the fewest. `onGiveUp`: even the fewest are too many. */
export function useScreenPixels({most=1.5,floor=.6,soft=false,onGiveUp}:{most?:number;floor?:number;soft?:boolean;onGiveUp?:()=>void}={}){
 const full=Math.max(1,Math.min(window.devicePixelRatio||1,most)),[scale,setScale]=useState(()=>{const s=found??startScale(full,floor);return soft?Math.min(s,floor):s}),on=(v:number)=>{found=v;setScale(v)};
 return{dpr:full*scale,steady:<Adaptive scale={scale} floor={floor} onScale={on} onGiveUp={onGiveUp} soon/>};
}
