import {useEffect,useState} from 'react';
import {Adaptive} from '../../worlds/living-earth/render/Adaptive';
import {LINES_1440,pixelRatio} from '../graphics/pace';

/** The window in CSS pixels, and how many screen pixels each one has. */
export const windowPixels=()=>({ratio:window.devicePixelRatio||1,width:window.innerWidth,height:window.innerHeight});
/** The same, kept up to date when the window changes its size or moves to another screen. */
export function useWindowPixels(){
 const[now,set]=useState(windowPixels);
 useEffect(()=>{const on=()=>set(was=>{const to=windowPixels();return was.ratio===to.ratio&&was.width===to.width&&was.height===to.height?was:to});window.addEventListener('resize',on);return()=>window.removeEventListener('resize',on)},[]);
 return now;
}

/** Where the last view ended up, so the next house does not have to find out again how fast this machine is. */
let found=1;
/** Phones and tablets aim for 30 pictures a second, everything else for 60. */
const touch=()=>{try{return matchMedia('(pointer: coarse)').matches}catch{return false}};

/** The pixels of a view that fills the screen. Under the old pages a house stood in a frame of 612 points; now it has the
 * whole window, about twice as many pixels. A machine that keeps up draws them all, up to 2560 x 1440 in one picture. One that
 * falls behind draws fewer, never less than `floor` a side, the way the Living Earth does it: then the picture is a little
 * softer and as quick as it was in its frame. Put `steady` inside the Canvas; not in a headset, which has its own size. */
export function useScreenPixels({most=1.5,floor=.6}:{most?:number;floor?:number}={}){
 const[scale,setScale]=useState(found),[fps]=useState(()=>touch()?30:60),shown=useWindowPixels(),on=(v:number)=>{found=v;setScale(v)};
 return{dpr:pixelRatio(shown,{dpr:most,pixels:LINES_1440})*scale,steady:<Adaptive scale={scale} floor={floor} fps={fps} onScale={on} soon/>};
}
