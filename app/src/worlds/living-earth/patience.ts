/** Waits for `ticks` separate turns of the clock, not for a moment on it. A device that freezes while it builds the
 * scene gets one tick for the whole freeze, so an answer that arrived meanwhile is always read first. A single long
 * timer would be due at the same moment as that answer, and won. Returns the cancel. */
export function afterTicks(ticks:number,ms:number,done:()=>void):()=>void{
 let n=0;const id=setInterval(()=>{if(++n<ticks)return;clearInterval(id);done()},ms);return()=>clearInterval(id);
}
const QUIET=6;
/** Asked once a tick whether to say a tip now. Every tip is said once. One that `stays`, the first step nobody has taken yet,
 * comes back after a few quiet ticks: it may have gone by while the land was still loading, or been wiped by an open page. */
export function tipTeller(stays:boolean,heard:boolean):(free:boolean,taken:boolean)=>boolean{
 let quiet=0;return(free,taken)=>{if(!free)return false;if(heard){if(taken)quiet=0;if(taken||!stays||++quiet<QUIET)return false}heard=true;quiet=0;return true};
}
