// The sound of the land, made entirely in the browser from noise and simple tones: no recordings, no files, nothing sent.
// Starts only from a tap or key press, goes quiet when the page is hidden, and does nothing where Web Audio is missing.
import {daylight,sunAt,type Climate} from './climate';
import type {Gait} from './movement';
import {fall,nextCall,side,type Call,type Ears,type Point} from './nature/spatial';
import type {Animal} from './wildlife';

export type Hearing=Climate&{/** The kind of place (areaAt); open land when missing. */area?:Area;/** Height above the village, metres. */height:number;indoors:boolean;gait:Gait;speed:number;/** Metres walked so far. */moved:number;/** Metres to the nearest drainage line. */channel:number;/** Metres to the shore of standing water; 0 in it. Left out where there is none. */shore?:number;/** 0 open to 1 wooded. */trees:number;/** Another layer plays the footsteps (the kit walker's recordings). */ownSteps?:boolean;surface:'grass'|'path'|'floor'|'water';
 /** With `ears`, sounds come from places: `animals` as drawn, the nearest point of water, the nearest tree. */ears?:Ears;animals?:readonly Animal[];waterAt?:Point|null;treeAt?:Point|null;/** Dry leaves and twigs underfoot, 0 to 1. */litter?:number};
export type Levels={wind:number;leaves:number;rain:number;water:number;crickets:number;birds:number;muffle:number;murmur:number;drone:number};
/** Which kind of place the walker stands in: it picks the area's own layer (a market murmur, the hearth's drone, chimes by the homes). */
export type Area='open'|'village'|'residences'|'sacred';
/** The folder of the nearest building within 40 m of its walls; open land otherwise. Pure. */
export function areaAt(buildings:readonly{folder:string;x:number;z:number;w:number;d:number}[],x:number,z:number):Area{
 let best:Area='open',near=40;for(const b of buildings){const gap=Math.hypot(b.x-x,b.z-z)-Math.max(b.w,b.d)/2;if(gap<near&&b.folder!=='drawn'&&b.folder!=='resort'&&b.folder!=='estates'){near=gap;best=b.folder==='resonance'?'sacred':b.folder as Area}}return best;
}
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
/** How loud each layer should be, before volume. Pure, so it can be tested without speakers. */
export function levels(h:Hearing):Levels{
 const day=daylight(h.hour,h.season),up=sunAt(h.hour,h.season).y,dry=1-clamp(h.rain*1.6),dawn=Math.exp(-(((up-.05)/.16)**2))*(h.hour<12?1:.35);
 const warm=h.season==='summer'?1:h.season==='autumn'?.8:h.season==='spring'?.45:.04;
 return{wind:.05+.5*clamp(h.wind)*(.7+.6*clamp((h.height+20)/260)),leaves:.4*clamp(h.wind)*(.25+.75*clamp(h.trees)),rain:clamp(h.rain*1.15),
  // Drainage lines are heard only while it rains: the map records no stream in them. The pond laps at its shore, more in wind.
  water:Math.max(clamp(h.rain*1.4)*clamp(1-h.channel/34),clamp(1-(h.shore??99)/26)**2*(.16+.3*clamp(h.wind))*(h.indoors?.4:1)),crickets:warm*(1-day)*dry*.55,birds:clamp(day*.55+dawn*.7)*dry*(.25+.75*h.life)*(h.season==='spring'?1:h.season==='winter'?.55:.75),muffle:h.indoors?700:19000,
  // the market is busier by day, the hearth's drone is always there but stays low
  murmur:h.area==='village'?(.035+.965*day)*(.4+.6*clamp(h.life))*(1-clamp(h.rain)*.6):0,drone:h.area==='sacred'?.6:0};
}
/** Metres between footfalls. */
export const stride=(g:Gait)=>g==='crouch'?.55:g==='walk'?.72:g==='jog'?1.15:g==='sprint'?1.7:Infinity;

/** A place in the air for a sound. The browser works out direction and distance from it (head-related, so front and back differ). */
const panner=(c:AudioContext,ref:number)=>{const p=c.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=ref;p.rolloffFactor=1;return p};
type Listener=Placed&{forwardX?:AudioParam;forwardY?:AudioParam;forwardZ?:AudioParam;setOrientation?:(a:number,b:number,c:number,d:number,e:number,f:number)=>void};
const c0=(v:Record<string,unknown>)=>v as unknown as Listener;
type Placed={positionX?:AudioParam;positionY?:AudioParam;positionZ?:AudioParam;setPosition?:(x:number,y:number,z:number)=>void};
/** Safari and Firefox had only the older call for years. */
const move=(n:unknown,q:Point,t:number)=>{const p=n as Placed;if(p.positionX&&p.positionY&&p.positionZ){p.positionX.setTargetAtTime(q.x,t,.08);p.positionY.setTargetAtTime(q.y,t,.08);p.positionZ.setTargetAtTime(q.z,t,.08)}else p.setPosition?.(q.x,q.y,q.z)};
export type Soundscape={start:()=>void;update:(h:Hearing)=>void;setVolume:(v:number)=>void;mute:(on:boolean)=>void;dispose:()=>void;readonly on:boolean};
export function createSoundscape(volume=.35):Soundscape{
 const Make=typeof window==='undefined'?undefined:window.AudioContext??(window as unknown as{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
 let ctx:AudioContext|null=null,loud=clamp(volume),muted=false,dead=false,graph:ReturnType<typeof wire>|null=null,step=0,nextBird=0,nextChirp=0,nextOwl=0,nextArea=0,gust=0,heardAt=0;
 function wire(c:AudioContext){
  const master=c.createGain(),muffle=c.createBiquadFilter(),limit=c.createDynamicsCompressor();muffle.type='lowpass';muffle.frequency.value=19000;master.gain.value=0;muffle.connect(master);master.connect(limit);limit.connect(c.destination);
  const noise=c.createBuffer(1,c.sampleRate*4,c.sampleRate),d=noise.getChannelData(0);let s=1234567;for(let i=0;i<d.length;i++){s=(Math.imul(s,1664525)+1013904223)|0;d[i]=s/2147483648}
  const soft=c.createBuffer(1,noise.length,c.sampleRate),b=soft.getChannelData(0);let y=0;for(let i=0;i<b.length;i++){y=y*.985+d[i]*.06;b[i]=y*2.2}
  const layer=(buffer:AudioBuffer,type:BiquadFilterType,hz:number,q:number,ref=0)=>{const src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();src.buffer=buffer;src.loop=true;f.type=type;f.frequency.value=hz;f.Q.value=q;g.gain.value=0;src.connect(f);f.connect(g);const p=ref&&c.createPanner?panner(c,ref):null;if(p){g.connect(p);p.connect(muffle)}else g.connect(muffle);src.start(0,Math.random()*3);return{g,f,p}};
  return{master,muffle,noise,wind:layer(soft,'lowpass',420,.4),leaves:layer(noise,'bandpass',3600,.5,9),rain:layer(noise,'highpass',1500,.3),drum:layer(soft,'lowpass',900,.3),water:layer(noise,'bandpass',760,1.1,12),murmur:layer(soft,'bandpass',520,.9),
   drone:(()=>{const g=c.createGain();g.gain.value=0;g.connect(muffle);for(const hz of[110,110.6,164.8]){const o=c.createOscillator();o.frequency.value=hz;o.connect(g);o.start()}return{g}})()};
 }
 const level=()=>muted||dead||document.hidden?0:loud,settle=()=>{if(ctx&&graph)graph.master.gain.setTargetAtTime(level(),ctx.currentTime,.12)};
 const hidden=()=>{if(!ctx||dead)return;settle();if(document.hidden)window.setTimeout(()=>{if(document.hidden&&ctx&&!dead)void ctx.suspend().catch(()=>{})},400);else void ctx.resume().catch(()=>{})};
 /** One short note that slides between two pitches. */
 const note=(at:number,from:number,to:number,long:number,gain:number,pan:number|AudioNode,type:OscillatorType='sine')=>{const c=ctx!,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(from,at);o.frequency.exponentialRampToValueAtTime(to,at+long);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(gain,at+Math.min(.02,long*.3));g.gain.exponentialRampToValueAtTime(.0001,at+long);o.connect(g);let last:AudioNode=g;if(typeof pan!=='number'){g.connect(pan);o.start(at);o.stop(at+long+.02);return}if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;g.connect(p);last=p}last.connect(graph!.muffle);o.start(at);o.stop(at+long+.02)};
 const thud=(surface:Hearing['surface'],gait:Gait)=>{const c=ctx!,t=c.currentTime,src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),hard=surface==='floor',power=gait==='sprint'?1:gait==='jog'?.75:gait==='walk'?.5:.22;src.buffer=graph!.noise;f.type=hard?'lowpass':'bandpass';f.frequency.value=(hard?320:surface==='path'?1500:surface==='water'?880:2300)*(.85+Math.random()*.3);f.Q.value=hard?1.4:.7;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(power*(hard?.5:surface==='water'?.42:surface==='path'?.2:.13),t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+(hard?.11:surface==='water'?.34:.16));src.connect(f);f.connect(g);g.connect(graph!.muffle);src.start(t,Math.random()*3,.2);if(!hard)note(t,95,55,.07,power*.12,0)};
 /** Twigs and dry leaves under a foot: a handful of tiny snaps. */
 const rustle=(much:number,gait:Gait)=>{const c=ctx!,power=(gait==='sprint'?1:gait==='jog'?.8:gait==='walk'?.55:.2)*much;for(let i=0,n=2+Math.floor(5*much);i<n;i++){const t=c.currentTime+.01+Math.random()*.13,src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();src.buffer=graph!.noise;f.type='bandpass';f.frequency.value=2600+Math.random()*4200;f.Q.value=2.2;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(power*(.05+.09*Math.random()),t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+.02+Math.random()*.04);src.connect(f);f.connect(g);g.connect(graph!.muffle);src.start(t,Math.random()*3,.09)}};
 /** An animal's voice, from where the animal is. */
 const speak=(call:Call,from:Point,ref:number,ears:Ears)=>{const c=ctx!,t=c.currentTime+.03,r=Math.random;let to:number|AudioNode,k=1;
  if(c.createPanner){const p=panner(c,ref);if(p.positionX){p.positionX.value=from.x;p.positionY.value=from.y;p.positionZ.value=from.z}else move(p,from,t);p.connect(graph!.muffle);to=p}else{to=side(ears,from);k=fall(Math.hypot(from.x-ears.x,from.y-ears.y,from.z-ears.z),ref)}
  const n=(at:number,a:number,b:number,long:number,g:number,type?:OscillatorType)=>note(t+at,a,b,long,g*k,to,type);
  if(call==='twitter'){const m=r();if(m<.5)for(let i=0,q=2+Math.floor(r()*4);i<q;i++)n(i*.13,4200+r()*900,3300+r()*600,.09,.09);else if(m<.8){const f=2300+r()*500;n(0,f,f*1.25,.16,.08);n(.2,f*1.2,f*.82,.26,.08)}else for(let i=0;i<9;i++)n(i*.055,2900-i*45,2500-i*45,.04,.07)}
  else if(call==='quail'){n(0,620,900,.16,.1,'triangle');n(.2,900,980,.2,.12,'triangle');n(.44,760,560,.22,.09,'triangle')}
  else if(call==='jay')for(let i=0,q=2+Math.floor(r()*2);i<q;i++){n(i*.24,1500+r()*200,2250,.17,.05,'sawtooth');n(i*.24,1530+r()*200,2310,.17,.045,'square')}
  else if(call==='drum')for(let i=0,q=9+Math.floor(r()*6);i<q;i++)n(i*.052,520-i*9,310,.035,.17,'triangle');
  else if(call==='scream'){n(0,2900,2500,.25,.06,'sawtooth');n(.22,2550,1500,.85,.055,'sawtooth')}
  else if(call==='hoot')for(const[i,w]of[[0,.28],[.5,.16],[.74,.16],[1.15,.34],[1.7,.34]])n(i,330,300,w,.12);
  else if(call==='howl'){const f=520+r()*160;n(0,f*.8,f*1.5,.5,.07,'triangle');n(.48,f*1.5,f*1.35,1.1,.08,'triangle');n(1.55,f*1.35,f*.8,.5,.06,'triangle');for(let i=0;i<4;i++)n(2.2+i*.19,900+r()*300,650,.12,.045,'triangle')}
  else if(call==='croak')for(let i=0;i<2;i++)for(let b=0;b<4;b++)n(i*.27+b*.022,i?1900:1500,i?2350:1700,.02,.05,'square');
  else{const f=190+r()*40;for(let i=0;i<4;i++)n(i*.11,f,f*(1.04-r()*.08),.13,.018,'sawtooth')}};
 return{
  start(){if(dead||!Make)return;try{if(!ctx){ctx=new Make();graph=wire(ctx);document.addEventListener('visibilitychange',hidden)}void ctx.resume().catch(()=>{});settle()}catch{ctx=null;graph=null}},
  update(h){
   if(!ctx||!graph||dead||ctx.state!=='running')return;const t=ctx.currentTime,l=levels(h),set=(g:GainNode,v:number)=>g.gain.setTargetAtTime(v,t,.5);
   const e=h.ears;
   if(e){const q=c0(ctx.listener as unknown as Record<string,unknown>);if(q.forwardX){move(q,e,t);q.forwardX.setTargetAtTime(e.fx,t,.06);q.forwardY!.setTargetAtTime(e.fy,t,.06);q.forwardZ!.setTargetAtTime(e.fz,t,.06)}else{q.setPosition?.(e.x,e.y,e.z);q.setOrientation?.(e.fx,e.fy,e.fz,0,1,0)}}
   // With nowhere named, a layer sits on the listener and is heard evenly.
   if(graph.water.p)move(graph.water.p,e?h.waterAt??e:{x:0,y:0,z:0},t);if(graph.leaves.p)move(graph.leaves.p,e?h.treeAt??e:{x:0,y:0,z:0},t);
   const called=Math.min(1,t-heardAt);heardAt=t;if(e&&h.animals&&!dead){const n=nextCall(h.animals,e,h,called,Math.random);if(n)speak(n.call,n.animal,n.ref,e)}
   gust=.55+.3*Math.sin(t*.37)+.22*Math.sin(t*.83+1);
   set(graph.wind.g,l.wind*gust*1.5);graph.wind.f.frequency.setTargetAtTime(240+420*h.wind*gust,t,.6);set(graph.leaves.g,l.leaves*gust*.09);set(graph.rain.g,l.rain*.13);set(graph.drum.g,l.rain*(h.indoors?1.1:.3));set(graph.water.g,l.water*.16);graph.water.f.frequency.setTargetAtTime(700+160*Math.sin(t*3.1)+90*Math.sin(t*7.7),t,.08);
   graph.muffle.frequency.setTargetAtTime(l.muffle,t,.25);
   set(graph.murmur.g,l.murmur*(.05+.03*Math.sin(t*1.3)*Math.sin(t*.47)));set(graph.drone.g,l.drone*.012);
   // now and then the area speaks: a tool knocking in the market, the hearth's bell, a wind chime by the homes
   if(t>nextArea&&!h.indoors){nextArea=t+4+Math.random()*7;const pan=Math.random()*1.4-.7;
    if(h.area==='village'&&l.murmur>.1)for(let i=0,n=2+Math.floor(Math.random()*3);i<n;i++)note(t+.05+i*.24,190,150,.07,.05,pan,'triangle');
    else if(h.area==='sacred'){note(t+.05,440,438,2.6,.03,pan);note(t+.05,1210,1205,1.4,.012,pan)}
    else if(h.area==='residences'&&h.wind>.15)for(let i=0,n=3+Math.floor(Math.random()*3);i<n;i++){const f=[1568,1760,2093,2349,2637][Math.floor(Math.random()*5)];note(t+.05+i*(.12+Math.random()*.2),f,f,.9,.012,pan,'triangle')}}
   // Birds too far to be drawn: a faint background behind the ones that are.
   if(l.birds>.03&&t>nextBird){nextBird=t+(.5+Math.random()*3.2)/(.25+l.birds);const kind=Math.random(),pan=Math.random()*1.6-.8,far=(.012+.03*Math.random()*l.birds)*(h.animals?.35:1),a=t+.03;
    if(kind<.45)for(let i=0,n=2+Math.floor(Math.random()*4);i<n;i++)note(a+i*.13,4200+Math.random()*900,3300+Math.random()*600,.09,far,pan);// a thin twitter
    else if(kind<.75){const f=2300+Math.random()*500;note(a,f,f*1.25,.16,far,pan);note(a+.2,f*1.2,f*.82,.26,far,pan)}// two notes, up and down
    else if(kind<.9)for(let i=0;i<9;i++)note(a+i*.055,2900-i*45,2500-i*45,.04,far*.8,pan);// a falling trill
    else{note(a,620,900,.16,far*.9,pan,'triangle');note(a+.2,900,980,.2,far,pan,'triangle');note(a+.44,760,560,.22,far*.8,pan,'triangle')}}// a quail-like three-part call
   if(l.crickets>.02&&t>nextChirp){nextChirp=t+.42+Math.random()*.5;const pan=Math.random()*1.8-.9,f=4300+Math.random()*500;for(let i=0;i<3;i++)note(t+.02+i*.052,f,f*.99,.036,.02*l.crickets*(.4+Math.random()*.6),pan)}
   if(daylight(h.hour,h.season)<.05&&h.rain<.2&&!h.animals&&t>nextOwl){if(nextOwl)for(const[i,w]of[[0,.28],[.5,.16],[.74,.16],[1.15,.34],[1.7,.34]])note(t+.05+i,330,300,w,.022,.5);nextOwl=t+18+Math.random()*30}
   if(h.moved<step)step=h.moved;const s=stride(h.gait);if(h.moved-step>=s){step=h.moved;if(Number.isFinite(s)){if(!h.ownSteps)thud(h.surface,h.gait);if((h.litter??0)>.15&&h.surface==='grass'&&!h.indoors)rustle(h.litter!,h.gait)}}else if(!Number.isFinite(s))step=h.moved;
  },
  setVolume(v){loud=clamp(Number.isFinite(v)?v:0);settle()},mute(on){muted=on;settle()},
  dispose(){dead=true;if(typeof document!=='undefined')document.removeEventListener('visibilitychange',hidden);const c=ctx;ctx=null;graph=null;if(c&&c.state!=='closed')void c.close().catch(()=>{})},
  get on(){return Boolean(ctx&&!muted&&!dead&&ctx.state==='running')},
 };
}
