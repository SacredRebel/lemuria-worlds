// The walker's sound: footsteps (grass or paved ground), a jump, a landing thump scaled by the impact, and a soft wind
// with birds. Footsteps, jump and landing are Kenney's CC0 recordings (scripts/assets/build-life-kit.mjs); the wind and
// the birds are made here with Web Audio (filtered noise, short sine chirps), so nothing large is downloaded.
// Quiet by default. Starts only after a user gesture, stops while the page is hidden, and the mute button remembers.
import {useEffect,useSyncExternalStore} from 'react';
import {Volume2,VolumeX} from 'lucide-react';
import {emitKit,onKit,type KitEvent} from './events';
import {padWeight,type Ground} from '../terrain';

const KEY='lemuria:living-earth:sound',LOUD=.35,ROOT='/assets/sound/';
const FILES=['steps-grass','steps-path','jump-a','jump-b','land','thud'] as const;
type Slice={at:number;len:number};
type Engine={ctx:AudioContext;master:GainNode;buffers:Partial<Record<typeof FILES[number],AudioBuffer>>;steps:{grass:Slice[];path:Slice[]};wind:GainNode|null};
declare global{interface Window{__lifeSound?:{state:()=>string;buffers:()=>Record<string,number>;played:Record<string,number>;muted:()=>boolean;emit:(e:KitEvent)=>void}}}

let engine:Engine|null=null,muted=readMuted(),ground:Ground|null=null;
const played:Record<string,number>={step:0,jump:0,land:0,bird:0};
const subs=new Set<()=>void>();
function readMuted(){try{return localStorage.getItem(KEY)==='off'}catch{return false}}
export function setMuted(v:boolean){muted=v;try{localStorage.setItem(KEY,v?'off':'on')}catch{/* storage blocked: lasts this visit */}apply();subs.forEach(f=>f())}
/** Runs only while sound is on and the page is shown; a muted or hidden page costs no audio work. */
function apply(){if(!engine)return;const on=!muted&&!document.hidden;engine.master.gain.value=on?LOUD:0;if(on)void engine.ctx.resume();else void engine.ctx.suspend()}

/** Where each footstep starts in a recording of several: a rise above a quarter of the loudest 10 ms after 0.18 s of calm. */
export function onsets(data:Float32Array,rate:number):Slice[]{
 const win=Math.round(rate/100),levels:number[]=[];for(let i=0;i+win<=data.length;i+=win){let s=0;for(let k=i;k<i+win;k++)s+=Math.abs(data[k]);levels.push(s/win)}
 const top=Math.max(...levels),out:number[]=[];let last=-1e9;
 levels.forEach((l,i)=>{if(l>top*.25&&i-last>18){out.push(i);}if(l>top*.12)last=i});
 return out.map((w,j)=>({at:Math.max(0,(w-1)/100),len:Math.min(.32,((out[j+1]??levels.length)-w)/100)}));
}

async function start(){
 if(engine)return;
 const ctx=new AudioContext(),master=ctx.createGain();master.connect(ctx.destination);
 engine={ctx,master,buffers:{},steps:{grass:[],path:[]},wind:null};apply();
 await Promise.all(FILES.map(async f=>{try{const r=await fetch(ROOT+f+'.ogg');if(!r.ok)throw Error(r.status+'');engine!.buffers[f]=await ctx.decodeAudioData(await r.arrayBuffer())}catch(e){console.warn('Sound: '+f+' did not load',e)}}));
 for(const s of['grass','path'] as const){const b=engine.buffers[s==='grass'?'steps-grass':'steps-path'];if(b)engine.steps[s]=onsets(b.getChannelData(0),b.sampleRate)}
 wind(engine);birds(engine);
}
function shot(buf:AudioBuffer|undefined,gain:number,rate=1,at=0,len?:number,low?:number){
 if(!engine||!buf||muted||document.hidden)return false;const{ctx,master}=engine,src=ctx.createBufferSource(),g=ctx.createGain();
 src.buffer=buf;src.playbackRate.value=rate;g.gain.value=gain;let out:AudioNode=g;
 if(low){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=low;g.connect(f);out=f}
 src.connect(g);out.connect(master);src.start(ctx.currentTime,at,len);return true;
}
/** A slow gust: looping filtered noise whose level wanders every few seconds. */
function wind(e:Engine){
 const{ctx}=e,n=ctx.sampleRate*3,buf=ctx.createBuffer(1,n,ctx.sampleRate),d=buf.getChannelData(0);let b=0;
 for(let i=0;i<n;i++){b=b*.985+(Math.random()*2-1)*.06;d[i]=b}
 const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=buf;src.loop=true;f.type='bandpass';f.frequency.value=420;f.Q.value=.6;g.gain.value=.12;
 src.connect(f).connect(g).connect(e.master);src.start();e.wind=g;
 const gust=()=>{if(engine!==e)return;const t=ctx.currentTime,s=4+Math.random()*6;g.gain.linearRampToValueAtTime(.06+Math.random()*.16,t+s);f.frequency.linearRampToValueAtTime(300+Math.random()*350,t+s);window.setTimeout(gust,s*1000)};gust();
}
/** Now and then a bird: two to five quick sine chirps, panned somewhere around the listener. */
function birds(e:Engine){
 const sing=()=>{
  if(engine!==e)return;window.setTimeout(sing,2500+Math.random()*7000);if(muted||document.hidden||e.ctx.state!=='running')return;
  const{ctx}=e,pan=ctx.createStereoPanner(),f0=2200+Math.random()*2200,notes=2+Math.floor(Math.random()*4);pan.pan.value=Math.random()*1.6-.8;pan.connect(e.master);
  for(let i=0;i<notes;i++){
   const t=ctx.currentTime+i*(.09+Math.random()*.08),o=ctx.createOscillator(),g=ctx.createGain(),f=f0*(.9+Math.random()*.3);
   o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*(Math.random()<.5?1.35:.75),t+.07);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.035,t+.012);g.gain.exponentialRampToValueAtTime(.0005,t+.09);
   o.connect(g).connect(pan);o.start(t);o.stop(t+.1);
  }
  played.bird++;
 };
 window.setTimeout(sing,1500);
}
const pick=<T,>(a:readonly T[])=>a[Math.floor(Math.random()*a.length)];
function hear(ev:KitEvent){
 const e=engine;if(!e)return;
 if(ev.type==='step'){
  // paved where a building's level pad lies under the foot, grass elsewhere
  const paved=Boolean(ground?.pads.some(p=>Math.abs(p.x-ev.x)<45&&Math.abs(p.z-ev.z)<45&&padWeight(p,ev.x,ev.z)>.6)),set=paved?e.steps.path:e.steps.grass,s=set.length?pick(set):null;
  if(s&&shot(e.buffers[paved?'steps-path':'steps-grass'],(paved?.45:.7)*Math.min(1,.45+ev.speed*.1),.88+Math.random()*.24,s.at,s.len,paved?undefined:2600))played.step++;
 }else if(ev.type==='jump'){if(shot(e.buffers[Math.random()<.5?'jump-a':'jump-b'],.3,.95+Math.random()*.1))played.jump++}
 else if(ev.type==='land'){
  const k=Math.min(1,Math.max(.15,(ev.impact-2)/10));
  if(shot(e.buffers.land,.35+.65*k,1.08-.25*k))played.land++;
  if(ev.impact>8)shot(e.buffers.thud,.5*k,.8);
 }
}

/** Mount once inside the world; it listens for the walker's kit events. */
export default function Sound({ground:g}:{ground:Ground}){
 useEffect(()=>{
  ground=g;const go=()=>{void start()};
  window.addEventListener('pointerdown',go);window.addEventListener('keydown',go);document.addEventListener('visibilitychange',apply);
  const off=onKit(hear);
  window.__lifeSound={state:()=>engine?.ctx.state??'not started',buffers:()=>({...Object.fromEntries(Object.entries(engine?.buffers??{}).map(([k,b])=>[k,Math.round(b!.duration*1000)/1000])),grassSteps:engine?.steps.grass.length??0,pathSteps:engine?.steps.path.length??0}),played,muted:()=>muted,emit:emitKit};// emit: lets a probe play the walker's events
  return()=>{off();window.removeEventListener('pointerdown',go);window.removeEventListener('keydown',go);document.removeEventListener('visibilitychange',apply);
   const e=engine;engine=null;ground=null;delete window.__lifeSound;void e?.ctx.close()};
 },[g]);
 return null;
}

/** The HUD's sound switch, the same button as the other side menu entries. */
export function SoundToggle(){
 const off=useSyncExternalStore(f=>{subs.add(f);return()=>{subs.delete(f)}},()=>muted);
 const label=off?'Sound off: turn on':'Sound on: turn off';
 return<button type="button" aria-label={label} title={label} onClick={e=>{e.currentTarget.blur();setMuted(!off);void start()}}>{off?<VolumeX size={20}/>:<Volume2 size={20}/>}</button>;
}
