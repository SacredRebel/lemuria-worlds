// The walker's sound: footsteps (grass or paved ground), a jump, and a landing thump scaled by the impact, from Kenney's
// CC0 recordings (scripts/assets/build-life-kit.mjs). The wind, birds, rain and the rest are the land's own soundscape
// (../sound.ts); both follow the one Sound level in Settings, and the side menu's sound button mutes that same level.
// Starts only after a user gesture and stops while the page is hidden.
import {useEffect} from 'react';
import {emitKit,kitSound,onKit,type KitEvent} from './events';
import {padWeight,type Ground} from '../terrain';

const ROOT='/assets/sound/';
const FILES=['steps-grass','steps-path','jump-a','jump-b','land','thud'] as const;
type Slice={at:number;len:number};
type Engine={ctx:AudioContext;master:GainNode;buffers:Partial<Record<typeof FILES[number],AudioBuffer>>;steps:{grass:Slice[];path:Slice[]}};
declare global{interface Window{__lifeSound?:{state:()=>string;buffers:()=>Record<string,number>;played:Record<string,number>;muted:()=>boolean;emit:(e:KitEvent)=>void}}}

let engine:Engine|null=null,level=0,ground:Ground|null=null;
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
 engine={ctx,master,buffers:{},steps:{grass:[],path:[]}};apply();
 await Promise.all(FILES.map(async f=>{try{const r=await fetch(ROOT+f+'.ogg');if(!r.ok)throw Error(r.status+'');engine!.buffers[f]=await ctx.decodeAudioData(await r.arrayBuffer())}catch(e){console.warn('Sound: '+f+' did not load',e)}}));
 for(const s of['grass','path'] as const){const b=engine.buffers[s==='grass'?'steps-grass':'steps-path'];if(b)engine.steps[s]=onsets(b.getChannelData(0),b.sampleRate)}
 kitSound.steps=engine.steps.grass.length>0&&engine.steps.path.length>0;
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
const pick=<T,>(a:readonly T[])=>a[Math.floor(Math.random()*a.length)];
function hear(ev:KitEvent){
 const e=engine;if(!e)return;
 if(ev.type==='step'){
  // paved where a building's level pad lies under the foot, grass elsewhere
  const paved=Boolean(ground?.pads.some(p=>Math.abs(p.x-ev.x)<45&&Math.abs(p.z-ev.z)<45&&padWeight(p,ev.x,ev.z)>.6)),set=paved?e.steps.path:e.steps.grass,s=set.length?pick(set):null;
  if(s&&shot(e.buffers[paved?'steps-path':'steps-grass'],(paved?.45:.7)*Math.min(1,.45+ev.speed*.1),.88+Math.random()*.24,s.at,s.len,paved?undefined:2600))played.step++;
 }else if(ev.type==='reward'){if(chime(e,ev.big))played.reward++}
 else if(ev.type==='jump'){if(shot(e.buffers[Math.random()<.5?'jump-a':'jump-b'],.3,.95+Math.random()*.1))played.jump++}
 else if(ev.type==='land'){
  const k=Math.min(1,Math.max(.15,(ev.impact-2)/10));
  if(shot(e.buffers.land,.35+.65*k,1.08-.25*k))played.land++;
  if(ev.impact>8)shot(e.buffers.thud,.5*k,.8);
 }
}

/** Mount once inside the world; it listens for the walker's kit events. */
export default function Sound({ground:g,volume}:{ground:Ground;volume:number}){
 useEffect(()=>{level=Math.max(0,Math.min(1,volume));apply()},[volume]);
 useEffect(()=>{
  ground=g;const go=()=>{void start()};
  window.addEventListener('pointerdown',go);window.addEventListener('keydown',go);document.addEventListener('visibilitychange',apply);
  const off=onKit(hear);
  window.__lifeSound={state:()=>engine?.ctx.state??'not started',buffers:()=>({...Object.fromEntries(Object.entries(engine?.buffers??{}).map(([k,b])=>[k,Math.round(b!.duration*1000)/1000])),grassSteps:engine?.steps.grass.length??0,pathSteps:engine?.steps.path.length??0}),played,muted,emit:emitKit};// emit: lets a probe play the walker's events
  return()=>{off();window.removeEventListener('pointerdown',go);window.removeEventListener('keydown',go);document.removeEventListener('visibilitychange',apply);
   const e=engine;engine=null;ground=null;kitSound.steps=false;delete window.__lifeSound;void e?.ctx.close()};
 },[g]);
 return null;
}

