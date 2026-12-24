// The seven notes, made in the browser: a soft wooden bar with a little air. No recording, nothing to load.
import {TONES,type Tone} from './places';
let ctx:AudioContext|null=null;
export function playTone(id:Tone,volume:number,after=0,long=1.6){
 if(!volume)return;try{ctx??=new AudioContext();if(ctx.state==='suspended')void ctx.resume();const t=ctx.currentTime+after,f=TONES.find(q=>q.id===id)!.pitch,out=ctx.createGain();out.connect(ctx.destination);
  for(const[k,g,l]of[[1,.2,1],[2,.07,.6],[4.02,.035,.25],[.5,.05,1]] as const){const o=ctx.createOscillator(),a=ctx.createGain();o.type='sine';o.frequency.value=f*k;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g*volume,t+.012);a.gain.exponentialRampToValueAtTime(.0001,t+long*l);o.connect(a).connect(out);o.start(t);o.stop(t+long*l+.05);o.onended=()=>a.disconnect()}
  window.setTimeout(()=>out.disconnect(),(after+long+.3)*1000)}catch{/* no sound here; the names on screen carry it */}
}
export const BEAT=.52;
export const playSong=(song:readonly Tone[],volume:number)=>song.forEach((s,i)=>playTone(s,volume,i*BEAT,i===song.length-1?3.2:1.6));
