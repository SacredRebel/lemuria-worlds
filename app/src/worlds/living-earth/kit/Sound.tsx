// The walker's sound: footsteps by what is underfoot (surface.ts), a jump, and a landing thump scaled by the impact, from Kenney's
// CC0 recordings (scripts/assets/build-life-kit.mjs). The wind, birds, rain and the rest are the land's own soundscape
// (../sound.ts); both follow the one Sound level in Settings, and the side menu's sound button mutes that same level.
// Starts only after a user gesture and stops while the page is hidden.
import {useEffect} from 'react';
import {emitKit,kitSound,onKit,type KitEvent} from './events';
import type {Ground} from '../terrain';
import type {Channels} from '../scatter';
import {surfaceAt,type Surface} from './surface';

const ROOT='/assets/sound/';
const FILES=['steps-grass','steps-path','jump-a','jump-b','land','thud'] as const;
type Slice={at:number;len:number};
type Engine={ctx:AudioContext;master:GainNode;buffers:Partial<Record<typeof FILES[number],AudioBuffer>>;steps:{grass:Slice[];path:Slice[]}};
declare global{interface Window{__lifeSound?:{state:()=>string;buffers:()=>Record<string,number>;played:Record<string,number>;muted:()=>boolean;emit:(e:KitEvent)=>void}}}

let engine:Engine|null=null,level=0,ground:Ground|null=null,channels:Channels|null=null,noise:AudioBuffer|null=null;
const played:Record<string,number>={step:0,jump:0,land:0,reward:0};
const muted=()=>level<=0;
/** Runs only while sound is on and the page is shown; a muted or hidden page costs no audio work. */
function apply(){if(!engine)return;const on=!muted()&&!document.hidden;engine.master.gain.value=on?level:0;if(on)void engine.ctx.resume();else void engine.ctx.suspend()}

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
 const mine:Engine=engine={ctx,master,buffers:{},steps:{grass:[],path:[]}};apply();
 await Promise.all(FILES.map(async f=>{try{const r=await fetch(ROOT+f+'.ogg');if(!r.ok)throw Error(r.status+'');mine.buffers[f]=await ctx.decodeAudioData(await r.arrayBuffer())}catch(e){console.warn('Sound: '+f+' did not load',e)}}));
 if(engine!==mine)return;// the player left while the sounds were still on their way
 for(const s of['grass','path'] as const){const b=mine.buffers[s==='grass'?'steps-grass':'steps-path'];if(b)mine.steps[s]=onsets(b.getChannelData(0),b.sampleRate)}
 kitSound.steps=mine.steps.grass.length>0&&mine.steps.path.length>0;
}
function shot(buf:AudioBuffer|undefined,gain:number,rate=1,at=0,len?:number,low?:number){
 if(!engine||!buf||muted()||document.hidden)return false;const{ctx,master}=engine,src=ctx.createBufferSource(),g=ctx.createGain();
 src.buffer=buf;src.playbackRate.value=rate;g.gain.value=gain;let out:AudioNode=g;
 if(low){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=low;g.connect(f);out=f}
 src.connect(g);out.connect(master);src.start(ctx.currentTime,at,len);return true;
}
/** A soft bell made here, not a recording: two rising notes for a step, three for a finished mission. */
function chime(e:Engine,big:boolean){
 if(muted()||document.hidden)return false;const{ctx,master}=e,t0=ctx.currentTime;
 if(big){// the mission cue, about three seconds: C major pentatonic up to the octave, then a held C-E-G chord
  [523.25,587.33,659.25,783.99,1046.5].forEach((f,i)=>bell(ctx,master,f,t0+i*.16,.16));
  for(const f of[261.63,329.63,392]){const o=ctx.createOscillator(),g=ctx.createGain(),t=t0+.8;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.045,t+.35);g.gain.exponentialRampToValueAtTime(.0001,t+2.4);o.connect(g);g.connect(master);o.start(t);o.stop(t+2.5)}
  return true}
 (big?[659.25,783.99,1046.5]:[783.99,1046.5]).forEach((f,i)=>{const t=t0+i*.11;
  bell(ctx,master,f,t,.2)});
 return true;
}
/** One struck bell: three partials that ring out. */
function bell(ctx:AudioContext,master:GainNode,f:number,t:number,loud:number){
 for(const[m,a] of [[1,1],[2.76,.25],[5.4,.1]] as const){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f*m;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a*loud,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.3+1.4/m);o.connect(g);g.connect(master);o.start(t);o.stop(t+1.8)}
}
/** How each surface sounds: which recording carries it, how loud, how dull, how high; then grains (gravel, leaves), a hollow knock (wood) or a splash. */
export const VOICE:Record<Surface,{take:'grass'|'path';gain:number;low?:number;rate:number;grains?:[count:number,band:number,gain:number,spread:number];knock?:number;splash?:number}>={
 grass:{take:'grass',gain:.7,low:2600,rate:1},earth:{take:'grass',gain:.62,low:1100,rate:.86},leaves:{take:'grass',gain:.55,low:3200,rate:1.05,grains:[9,4200,.1,.16]},
 gravel:{take:'path',gain:.3,rate:.95,grains:[14,2500,.17,.12]},rock:{take:'path',gain:.45,rate:1.08},wood:{take:'path',gain:.4,low:1500,rate:.8,knock:.3},water:{take:'grass',gain:.18,low:700,rate:.8,splash:.3}};
/** Little sounds made here, not recordings: stones and leaves shifting, a board answering, water closing. */
function texture(e:Engine,v:typeof VOICE[Surface],loud:number){
 const{ctx,master}=e,t0=ctx.currentTime;if(!noise){noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const puff=(t:number,len:number,band:number,gain:number,to=band,q=1.4)=>{const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();n.buffer=noise;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(band,t);f.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(gain,t+len*.12);g.gain.exponentialRampToValueAtTime(.0001,t+len);n.connect(f);f.connect(g);g.connect(master);n.start(t,Math.random()*.8,len+.02)};
 if(v.grains){const[n,band,gain,spread]=v.grains;for(let i=0;i<n;i++)puff(t0+Math.random()**1.6*spread,.012+Math.random()*.03,band*(.6+Math.random()*.9),gain*loud*(.4+Math.random()*.8),undefined,3)}
 if(v.splash){puff(t0,.28,500,v.splash*loud,1700,1);puff(t0+.09,.34,1500,v.splash*.5*loud,600,1)}
 if(v.knock){const o=ctx.createOscillator(),g=ctx.createGain(),f=118+Math.random()*26;o.frequency.setValueAtTime(f*1.5,t0);o.frequency.exponentialRampToValueAtTime(f,t0+.03);g.gain.setValueAtTime(.0001,t0);g.gain.linearRampToValueAtTime(v.knock*loud,t0+.004);g.gain.exponentialRampToValueAtTime(.0001,t0+.13);o.connect(g);g.connect(master);o.start(t0);o.stop(t0+.15)}
}
const pick=<T,>(a:readonly T[])=>a[Math.floor(Math.random()*a.length)];
function hear(ev:KitEvent){
 const e=engine;if(!e)return;
 if(ev.type==='step'){
  const under=ground?surfaceAt(ground,channels,ev.x,ev.y,ev.z):'grass',v=VOICE[under],set=e.steps[v.take],s=set.length?pick(set):null,loud=Math.min(1,.45+ev.speed*.1);
  if(s&&shot(e.buffers[v.take==='path'?'steps-path':'steps-grass'],v.gain*loud,v.rate*(.9+Math.random()*.2),s.at,s.len,v.low)){texture(e,v,loud);played.step++;played[under]=(played[under]??0)+1}
 }else if(ev.type==='reward'){if(chime(e,ev.big))played.reward++}
 else if(ev.type==='jump'){if(shot(e.buffers[Math.random()<.5?'jump-a':'jump-b'],.3,.95+Math.random()*.1))played.jump++}
 else if(ev.type==='land'){
  const k=Math.min(1,Math.max(.15,(ev.impact-2)/10));
  if(shot(e.buffers.land,.35+.65*k,1.08-.25*k))played.land++;
  if(ev.impact>8)shot(e.buffers.thud,.5*k,.8);
 }
}

/** Mount once inside the world; it listens for the walker's kit events. */
export default function Sound({ground:g,channels:c,volume}:{ground:Ground;channels:Channels;volume:number}){
 useEffect(()=>{level=Math.max(0,Math.min(1,volume));apply()},[volume]);
 useEffect(()=>{
  ground=g;channels=c;const go=()=>{void start()};
  window.addEventListener('pointerdown',go);window.addEventListener('keydown',go);document.addEventListener('visibilitychange',apply);
  const off=onKit(hear);
  window.__lifeSound={state:()=>engine?.ctx.state??'not started',buffers:()=>({...Object.fromEntries(Object.entries(engine?.buffers??{}).map(([k,b])=>[k,Math.round(b!.duration*1000)/1000])),grassSteps:engine?.steps.grass.length??0,pathSteps:engine?.steps.path.length??0}),played,muted,emit:emitKit};// emit: lets a probe play the walker's events
  return()=>{off();window.removeEventListener('pointerdown',go);window.removeEventListener('keydown',go);document.removeEventListener('visibilitychange',apply);
   const e=engine;engine=null;noise=null;ground=null;channels=null;kitSound.steps=false;delete window.__lifeSound;void e?.ctx.close()};
 },[g,c]);
 return null;
}

