// Timers that keep their word on a slow computer. While keys are pressed and every picture takes long, a browser lets those go first
// and can hold timers back for many seconds: then nothing was sent, and the others saw somebody who was typing as gone. So what is due
// is also done while a picture is drawn. In a hidden tab nothing is drawn and the plain timer does it alone.
type Alarm={at:number;f:()=>void;t:ReturnType<typeof setTimeout>};
const due=new Set<Alarm>();let frame=0;
const draws=()=>typeof requestAnimationFrame==='function';
function look(){frame=0;const now=performance.now();for(const a of[...due])if(now>=a.at&&due.has(a))ring(a);watch()}
function watch(){if(!frame&&due.size&&draws())frame=requestAnimationFrame(look)}
function ring(a:Alarm){if(!due.delete(a))return;clearTimeout(a.t);a.f()}
export function alarm(f:()=>void,ms:number):unknown{const a:Alarm={at:performance.now()+ms,f,t:0 as unknown as Alarm['t']};a.t=setTimeout(()=>ring(a),ms);due.add(a);watch();return a}
export function silence(a:unknown){const x=a as Alarm|null;if(x&&due.delete(x))clearTimeout(x.t)}
/** Again and again, until the answer is called. */
export function every(f:()=>void,ms:number):()=>void{let on=true,a:unknown;const go=()=>{if(!on)return;a=alarm(go,ms);f()};a=alarm(go,ms);return()=>{on=false;silence(a)}}
