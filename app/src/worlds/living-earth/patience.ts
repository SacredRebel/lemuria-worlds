/** Waits for `ticks` separate turns of the clock, not for a moment on it. A device that freezes while it builds the
 * scene gets one tick for the whole freeze, so an answer that arrived meanwhile is always read first. A single long
 * timer would be due at the same moment as that answer, and won. Returns the cancel. */
export function afterTicks(ticks:number,ms:number,done:()=>void):()=>void{
 let n=0;const id=setInterval(()=>{if(++n<ticks)return;clearInterval(id);done()},ms);return()=>clearInterval(id);
}
