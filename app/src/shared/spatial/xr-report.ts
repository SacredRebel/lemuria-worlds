// What one immersive session measured on the device it ran on. It stays on that device: the player can read and copy it.
// This is how real headset numbers are collected, so it also says when the browser's WebXR was not its own.
import type {FrameLog} from './xr-performance';
import type {WorldXRMode} from './xr-session';

export type XRReport={mode:WorldXRMode;/** False when WebXR came from a script (a test double or a polyfill). */native:boolean;frames:number;seconds:number;fps:number;medianMs:number;p95Ms:number;missedShare:number;refresh:number|null;rates:number[];foveation:number|null;scale:number;eyes:{width:number;height:number}[];inputs:string[];passthrough:string|null};

/** A browser's own function has no script source. */
export function isNative(f:unknown):boolean{try{return typeof f==='function'&&/\{\s*\[native code\]\s*\}\s*$/.test(Function.prototype.toString.call(f))}catch{return false}}

export function makeReport(log:FrameLog,rest:Omit<XRReport,'frames'|'seconds'|'fps'|'medianMs'|'p95Ms'|'missedShare'>):XRReport{return{...rest,...log.summary()}}

const n=(v:number,d=1)=>v.toFixed(d);
/** The report as plain lines, for the page and for copying. No account, address or location is in it. */
export function reportLines(r:XRReport):[string,string][]{
 return[
  ['Measured on',r.native?'this device’s own WebXR':'a scripted WebXR runtime, not a headset or phone'],
  ['Session',(r.mode==='immersive-vr'?'VR':'AR')+', '+n(r.seconds,0)+' s, '+r.frames+' frames'],
  ['Frame rate',n(r.fps)+' a second'+(r.refresh?' (display '+n(r.refresh,0)+' Hz)':' (display rate not reported)')],
  ['Frame time',n(r.medianMs)+' ms typical, '+n(r.p95Ms)+' ms slowest 5%'],
  ['Missed refreshes',n(r.missedShare*100)+'%'+(r.refresh?'':' (judged against 60 Hz)')],
  ['Picture',r.eyes.length?r.eyes.map(e=>e.width+' × '+e.height).join(' and ')+(r.eyes.length>1?' (one for each eye)':' (one view)'):'not reported'],
  ['Render scale',n(r.scale,2)+', foveation '+(r.foveation===null?'not offered':n(r.foveation,2))],
  ['Display rates offered',r.rates.length?r.rates.map(x=>n(x,0)).join(', ')+' Hz':'none; the device decides'],
  ['Input used',r.inputs.length?r.inputs.join(', '):'none'],
  ...(r.passthrough?[['See-through',r.passthrough] as [string,string]]:[]),
 ];
}
export const reportText=(r:XRReport,agent='')=>['Lemuria XR device report',...reportLines(r).map(([k,v])=>k+': '+v),...(agent?['Browser: '+agent]:[])].join('\n');
