// Footsteps made in code: a short burst of filtered noise for every foot the kit says has landed. No samples.
// @ts-ignore the kit's own files have no types of their own
import {heard} from '../movement/person.mjs';

export type Surface='grass'|'stone'|'wood'|'sand'|'water';
/** Calls play once for every foot contact (and for a landing or a splash), with what is underfoot. */
export function hear(body:object,m:{speed:number;events?:string[]},surface:()=>Surface,play:(s:Surface,loud:number)=>void){
 heard(body,m,(e:string)=>{if(e==='step')play(surface(),m.speed>3?1:.65);else if(e==='land')play(surface(),1.5);else if(e==='splash'||e==='wade')play('water',e==='splash'?2:1)})}

/** The player's sound switch, the one of the live panel (multiplayer/live/live.ts keeps it). */
export function soundOn(store:{getItem:(k:string)=>string|null}=localStorage){try{return JSON.parse(store.getItem('lemuria:live-choices:v1')??'{}').sounds!==false}catch{return true}}

/** Filter, its pitch (Hz), how sharp, how long (s), how loud. */
const HOW:Record<Surface,[BiquadFilterType,number,number,number,number]>={grass:['bandpass',2600,.7,.11,.16],stone:['bandpass',1500,1.4,.055,.3],wood:['bandpass',420,3.5,.09,.55],sand:['lowpass',1100,.6,.14,.2],water:['lowpass',1800,1.2,.3,.3]};
let ctx:AudioContext|null=null,noise:AudioBuffer|null=null;
export function stepSound(s:Surface,loud=1){
 if(!soundOn())return;try{ctx??=new AudioContext();void ctx.resume().catch(()=>{});if(!noise){noise=ctx.createBuffer(1,ctx.sampleRate/2,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const[type,hz,q,long,vol]=HOW[s],t=ctx.currentTime,vary=()=>.85+Math.random()*.3,src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),end=long*vary();
  src.buffer=noise;f.type=type;f.frequency.setValueAtTime(hz*vary(),t);if(s==='water')f.frequency.exponentialRampToValueAtTime(350,t+end);f.Q.value=q;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol*loud*vary(),t+.006);g.gain.exponentialRampToValueAtTime(.001,t+end);
  src.connect(f).connect(g).connect(ctx.destination);src.start(t,Math.random()*.2);src.stop(t+end+.02)}catch{/* silent is fine */}}

/** What a world calls once a frame, after body.update: footsteps(person.kit.body, mover, () => what is underfoot). */
export const footsteps=(body:object,m:{speed:number;events?:string[]},surface:()=>Surface)=>hear(body,m,surface,stepSound);
