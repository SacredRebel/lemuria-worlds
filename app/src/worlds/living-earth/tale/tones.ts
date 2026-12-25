// The seven notes, made in the browser: a soft wooden bar with a little air. No recording, nothing to load.
import {TONES,type Tone} from './places';
let ctx:AudioContext|null=null;
export function playTone(id:Tone,volume:number,after=0,long=1.6){
 if(!volume)return;try{ctx??=new AudioContext();if(ctx.state==='suspended')void ctx.resume();const t=ctx.currentTime+after,f=TONES.find(q=>q.id===id)!.pitch,out=ctx.createGain();out.connect(ctx.destination);
  for(const[k,g,l]of[[1,.2,1],[2,.07,.6],[4.02,.035,.25],[.5,.05,1]] as const){const o=ctx.createOscillator(),a=ctx.createGain();o.type='sine';o.frequency.value=f*k;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g*volume,t+.012);a.gain.exponentialRampToValueAtTime(.0001,t+long*l);o.connect(a).connect(out);o.start(t);o.stop(t+long*l+.05);o.onended=()=>a.disconnect()}
  window.setTimeout(()=>out.disconnect(),(after+long+.3)*1000)}catch{/* no sound here; the names on screen carry it */}
}
/** Gongs, bowls, chimes and water, made here too: partials that are slightly out of tune with each other beat slowly, as bronze does. */
const VOICES={gong:{long:9,soft:.09,parts:[[1,.3,1],[1.006,.22,.9],[1.48,.16,.7],[2.03,.14,.55],[2.74,.1,.4],[3.76,.06,.25]]},bowl:{long:6,soft:.02,parts:[[1,.24,1],[1.004,.2,1],[2.76,.09,.6],[2.78,.06,.55],[5.4,.03,.25]]},chime:{long:2.6,soft:.004,parts:[[1,.15,1],[2.76,.07,.45],[5.4,.03,.2]]},water:{long:1.5,soft:.01,parts:[[1,.18,.6],[1.5,.08,.35],[.5,.06,1]]}} as const;
export function strike(voice:keyof typeof VOICES,pitch:number,volume:number,after=0){
 if(!volume)return;try{ctx??=new AudioContext();if(ctx.state==='suspended')void ctx.resume();const v=VOICES[voice],t=ctx.currentTime+after,out=ctx.createGain();out.connect(ctx.destination);
  for(const[k,g,l]of v.parts){const o=ctx.createOscillator(),a=ctx.createGain(),end=t+v.long*l;o.type='sine';o.frequency.setValueAtTime(pitch*k*(voice==='water'?.82:1),t);if(voice==='water')o.frequency.exponentialRampToValueAtTime(pitch*k,t+.09);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g*volume,t+v.soft);a.gain.exponentialRampToValueAtTime(.0001,end);o.connect(a).connect(out);o.start(t);o.stop(end+.05);o.onended=()=>a.disconnect()}
  window.setTimeout(()=>out.disconnect(),(after+v.long+.3)*1000)}catch{/* no sound here; what is struck is also shown */}
}
export const BEAT=.52;
export const playSong=(song:readonly Tone[],volume:number)=>song.forEach((s,i)=>playTone(s,volume,i*BEAT,i===song.length-1?3.2:1.6));
