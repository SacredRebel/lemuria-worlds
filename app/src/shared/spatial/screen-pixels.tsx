import {useState} from 'react';
import {Adaptive} from '../../worlds/living-earth/render/Adaptive';

/** Where the last view ended up, so the next house does not have to find out again how fast this machine is. */
let found=1;

/** The pixels of a view that fills the screen. Under the old pages a house stood in a frame of 612 points; now it has the
 * whole window, about twice as many pixels. A machine that keeps up draws them all. One that falls behind draws fewer,
 * in small steps and never less than `floor` a side, the way the Living Earth does it: then the picture is a little
 * softer and as quick as it was in its frame. Put `steady` inside the Canvas; not in a headset, which has its own size. */
/** `soft`: this device is known to be slow, so it begins with the fewest. `onGiveUp`: even the fewest are too many. */
export function useScreenPixels({most=1.5,floor=.6,soft=false,onGiveUp}:{most?:number;floor?:number;soft?:boolean;onGiveUp?:()=>void}={}){
 const[scale,setScale]=useState(()=>soft?Math.min(found,floor):found),on=(v:number)=>{found=v;setScale(v)};
 return{dpr:Math.max(1,Math.min(window.devicePixelRatio||1,most))*scale,steady:<Adaptive scale={scale} floor={floor} onScale={on} onGiveUp={onGiveUp} soon/>};
}
