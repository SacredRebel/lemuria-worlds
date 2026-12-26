// The sound of the Lyran worlds, made here with Web Audio: plucked strings, reed flute, frame drum, glass, voices of air.
// Music is composed as it plays from each world's own mode; it thickens as a traveller walks and opens up in company.
import type {RealmId} from './plan';
type Mode={root:number;scale:readonly number[];pace:number;lead:'harp'|'flute'|'glass'|'voice';drum:number};
/** Scales in half tones. Original phrases; no melody here is taken from an existing piece or a living tradition. */
const MODES:Record<RealmId,Mode>={aurelia:{root:146.8,scale:[0,1,4,5,7,8,11],pace:.44,lead:'harp',drum:.8},arcturus:{root:164.8,scale:[0,2,4,6,7,9,11],pace:.5,lead:'glass',drum:0},pleiades:{root:174.6,scale:[0,2,4,7,9],pace:.4,lead:'harp',drum:.25},aerie:{root:196,scale:[0,2,3,5,7,9,10],pace:.42,lead:'flute',drum:.45},sirius:{root:130.8,scale:[0,2,3,7,8],pace:.58,lead:'glass',drum:.15},moon:{root:110,scale:[0,3,5,6,7,10],pace:.95,lead:'flute',drum:0},sun:{root:146.8,scale:[0,2,4,5,7,9,11],pace:.46,lead:'voice',drum:.5}};
/** Deepest tone of a hall between hard walls that stand `m` metres apart. */
export const roomTone=(m:number)=>343/(2*m);
/** Seconds for a sound to fade by sixty decibels in a stone room (Sabine), kept to what stays pleasant. */
export const fade=(w:number,d:number,h:number,soak=.06)=>Math.min(7,Math.max(.4,.161*w*d*h/((2*(w*d+w*h+d*h))*soak)));
export type Sound=ReturnType<typeof createSound>;
export function createSound(ctx:BaseAudioContext,volume:number,music:number){
 const G=(v:number,to?:AudioNode|AudioParam)=>{const g=ctx.createGain();g.gain.value=v;if(to instanceof AudioParam)g.connect(to);else if(to)g.connect(to);return g},master=G(volume**1.6),limit=ctx.createDynamicsCompressor();limit.threshold.value=-12;master.connect(limit);limit.connect(ctx.destination);
 const noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);{const d=noise.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=.96*b+.04*w;d[i]=b*2.6+w*.1}}
 // One echo that changes with the room: two impulse halls, open air and stone, crossfaded.
 const hall=(sec:number,dark:number)=>{const n=Math.floor(ctx.sampleRate*sec),b=ctx.createBuffer(2,n,ctx.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let l=0;for(let i=0;i<n;i++){const t=i/n;l+=(Math.random()*2-1-l)*(1-dark*t);d[i]=l*Math.exp(-6.9*t)*(i<200?i/200:1)}}return b};
 const send=G(1),open=ctx.createConvolver(),stone=ctx.createConvolver(),gOpen=G(.35,master),gStone=G(0,master);open.buffer=hall(1.6,.8);stone.buffer=hall(5.2,.72);send.connect(open);send.connect(stone);open.connect(gOpen);stone.connect(gStone);
 const tune=G(music,master),tuneSend=G(.55*music,send);
 const loop=(type:BiquadFilterType,f:number,q:number)=>{const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=G(0,master);s.buffer=noise;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;s.connect(b);b.connect(g);s.start(0,Math.random()*2);return{g,b}};
 const wind=loop('bandpass',340,.6),water=loop('bandpass',1500,.4),under=loop('lowpass',180,.8);
 const drone=G(0,tune),droneSend=G(.4,tuneSend);drone.connect(droneSend);const strings=[1,1.5,2,3].map((m,i)=>{const o=ctx.createOscillator(),f=ctx.createBiquadFilter(),g=G([.3,.16,.12,.05][i],drone);o.type=i?'sine':'triangle';f.type='lowpass';f.frequency.value=600;o.connect(f);f.connect(g);const l=ctx.createOscillator(),lg=G(.05*g.gain.value,g.gain);l.frequency.value=.07+i*.031;l.connect(lg);l.start();o.start();return{o,m}});
 const at=(p:AudioParam,v:number,t=.3)=>p.setTargetAtTime(v,ctx.currentTime,t);
 const env=(g:GainNode,t:number,a:number,peak:number,len:number)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0004,t+len)};
 const partial=(t:number,f:number,peak:number,len:number,a:number,out:AudioNode,type:OscillatorType='sine')=>{const o=ctx.createOscillator(),g=G(0,out);o.type=type;o.frequency.value=f;env(g,t,a,peak,len);o.connect(g);o.start(t);o.stop(t+len+.05);return o};
 /** `out` pairs a dry and a sung path. */
 const both=(wet:number,dry:AudioNode,sung:AudioNode)=>{const g=G(1,dry);g.connect(G(wet,sung));return g};
 const harp=(t:number,f:number,v:number,o:AudioNode)=>{partial(t,f,.32*v,1.9,.004,o,'triangle');partial(t,f*2.003,.14*v,1.1,.003,o);partial(t,f*3.01,.07*v,.6,.002,o);partial(t,f*5.02,.03*v,.25,.002,o)};
 const glass=(t:number,f:number,v:number,o:AudioNode)=>{for(const[m,a,l]of[[1,.26,3.4],[2.76,.1,2.1],[5.4,.045,1.1],[8.93,.02,.6]])partial(t,f*m,a*v,l,.006,o)};
 const flute=(t:number,f:number,v:number,len:number,o:AudioNode)=>{const a=partial(t,f,.24*v,len,.12,o),l=ctx.createOscillator(),lg=G(f*.007,a.frequency);l.frequency.value=5.1;l.connect(lg);l.start(t+.2);l.stop(t+len);partial(t,f*2,.05*v,len*.9,.14,o);const n=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=G(0,o);n.buffer=noise;b.type='bandpass';b.frequency.value=f*2;b.Q.value=3;env(g,t,.06,.1*v,len*.8);n.connect(b);b.connect(g);n.start(t,Math.random());n.stop(t+len)};
 const voice=(t:number,f:number,v:number,len:number,o:AudioNode)=>{const s=ctx.createOscillator(),g=G(0,o);s.type='sawtooth';s.frequency.value=f;for(const[F,q,a]of[[620,8,.5],[1080,10,.22],[2500,10,.06]]){const b=ctx.createBiquadFilter(),k=G(a);b.type='bandpass';b.frequency.value=F;b.Q.value=q;s.connect(b);b.connect(k);k.connect(g)}env(g,t,.35,.5*v,len);s.start(t);s.stop(t+len+.05)};
 const drum=(t:number,v:number,high:boolean,o:AudioNode)=>{const a=ctx.createOscillator(),g=G(0,o);a.frequency.setValueAtTime(high?210:120,t);a.frequency.exponentialRampToValueAtTime(high?150:58,t+.12);env(g,t,.003,(high?.2:.5)*v,high?.16:.5);a.connect(g);a.start(t);a.stop(t+.6);const n=ctx.createBufferSource(),b=ctx.createBiquadFilter(),k=G(0,o);n.buffer=noise;b.type='bandpass';b.frequency.value=high?2600:500;env(k,t,.002,(high?.16:.1)*v,.08);n.connect(b);b.connect(k);n.start(t,Math.random());n.stop(t+.12)};
 const dry=both(.8,tune,tuneSend),fx=both(.7,master,send);
 let mode=MODES.aurelia,beat=0,next=ctx.currentTime+1.2,degree=0,energy=0,company=0,phrase:number[]=[],stop=false;
 const note=(d:number,oct=0)=>{const n=mode.scale.length,o=Math.floor(d/n);return mode.root*2**(o+oct+mode.scale[((d%n)+n)%n]/12)};
 const write=()=>{const len=5+Math.floor(Math.random()*4);phrase=[];for(let i=0;i<len;i++){degree+=[-2,-1,-1,1,1,2,3,-3][Math.floor(Math.random()*8)];degree=Math.max(-2,Math.min(mode.scale.length+3,degree));phrase.push(Math.random()<.24?NaN:degree)}phrase.push(0,NaN,NaN)};
 return{ctx,
  volume(v:number,m:number){at(master.gain,v**1.6,.05);at(tune.gain,m,.2);at(tuneSend.gain,.55*m,.2)},
  realm(r:RealmId){mode=MODES[r];degree=0;phrase=[];beat=0;for(const s of strings)at(s.o.frequency,mode.root/2*s.m,.8);at(drone.gain,.16,2);at(droneSend.gain,.4,2)},
  /** Called every frame: composes a little ahead, and lets air, water and echo follow the place. */
  tick(o:{speed:number;indoor:number;water:number;under:boolean;height:number;mates:number;time:number;quiet:boolean}){
   energy+=(Math.min(1,o.speed/5)-energy)*.01;company+=(Math.min(1,o.mates/2)-company)*.01;const gust=.5+.5*Math.sin(o.time*.27)*Math.sin(o.time*.13+1);at(wind.g.gain,o.under?0:(.05+.06*gust+Math.min(.22,o.height*.004)+Math.min(.12,o.speed*.008))*(1-o.indoor*.85));at(wind.b.frequency,280+gust*180+o.speed*18);at(water.g.gain,o.under?0:.15*o.water*(1-o.indoor*.7));at(under.g.gain,o.under?.5:0,.6);at(gOpen.gain,.35*(1-o.indoor),.6);at(gStone.gain,.62*o.indoor+(o.under?.3:0),.6);
   const now=ctx.currentTime;if(stop||next>now+.3)return;if(next<now-1)next=now+.05;const p=mode.pace*(1-energy*.12);if(!phrase.length)write();
   if(beat%2===0||energy>.4){const n=phrase.shift()!;if(!Number.isNaN(n)){const v=(.5+.25*energy)*(o.quiet?.45:1),f=note(n);if(mode.lead==='harp')harp(next,f,v,dry);else if(mode.lead==='glass')glass(next,f*2,v*.8,dry);else if(mode.lead==='flute')flute(next,f*2,v*.7,p*3.2,dry);else voice(next,f*2,v*.5,p*4,dry);if(company>.3&&Math.random()<.5)harp(next+p*.5,note(n+2,1),v*.45*company,dry);if(energy>.35&&mode.lead!=='harp'&&beat%4===0)harp(next,note(n-mode.scale.length),v*.5,dry)}}
   if(beat%16===0&&Math.random()<.6)voice(next,note(0),.13,p*13,dry);
   if(mode.drum&&energy>.12){const k=beat%8,v=mode.drum*energy;if(k===0||k===3||(k===6&&energy>.5))drum(next,v*.8,false,dry);if([2,5,7].includes(k)&&Math.random()<.75)drum(next,v*.6,true,dry)}
   beat++;next+=p},
  step(kind:'stone'|'sand'|'water',v:number){const t=ctx.currentTime,s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=G(0,fx);s.buffer=noise;b.type=kind==='stone'?'bandpass':'lowpass';b.frequency.value=(kind==='stone'?1900:kind==='water'?1100:800)*(.85+Math.random()*.3);b.Q.value=kind==='stone'?2:.6;env(g,t,.003,.3*v,kind==='water'?.3:.09);s.connect(b);b.connect(g);s.start(t,Math.random()*2);s.stop(t+.35)},
  /** The bells of a song: glass in this world's own mode. */
  bell(i:number,v=1){glass(ctx.currentTime+.01,note(i,1),v,fx)},
  wrong(){const t=ctx.currentTime;partial(t,196,.12,.5,.01,fx,'triangle');partial(t+.12,185,.12,.6,.01,fx,'triangle')},
  tick1(){partial(ctx.currentTime,880,.07,.12,.002,fx)},
  touch(){const t=ctx.currentTime;[0,2,4].forEach((d,i)=>glass(t+i*.07,note(d,1),.55,fx))},
  won(){const t=ctx.currentTime;[0,2,4,7,9].forEach((d,i)=>{harp(t+i*.13,note(d,1),.9,fx);if(i>2)voice(t+i*.13,note(d),.3,3,fx)});drum(t,.9,false,fx)},
  key(){const t=ctx.currentTime;[0,4,2,6,4,8,7,9].forEach((d,i)=>glass(t+i*.19,note(d,1),.8,fx));[0,2,4,7].forEach((d,i)=>voice(t+1.1+i*.12,note(d),.42,6,fx));for(const k of[0,.9,1.8])drum(t+k,1,false,fx)},
  gate(){const t=ctx.currentTime,o=partial(t,70,.4,3,.7,fx,'triangle');o.frequency.exponentialRampToValueAtTime(420,t+2.4);const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=G(0,fx);s.buffer=noise;s.loop=true;b.type='bandpass';b.Q.value=2;b.frequency.setValueAtTime(200,t);b.frequency.exponentialRampToValueAtTime(3800,t+2);env(g,t,.8,.4,2.8);s.connect(b);b.connect(g);s.start(t);s.stop(t+3)},
  wing(){const t=ctx.currentTime,s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=G(0,fx);s.buffer=noise;b.type='lowpass';b.frequency.value=620;env(g,t,.07,.24,.3);s.connect(b);b.connect(g);s.start(t,Math.random());s.stop(t+.35)},
  /** Someone speaks: a few syllables that belong to their people, never real words. */
  speak(people:string,n:number){const t=ctx.currentTime,low=/king|dragon|guard/.test(people)?.5:1;for(let i=0;i<Math.min(7,2+Math.floor(n/28));i++){const f=(people==='crystal'?note(Math.floor(Math.random()*7),1):(210+Math.random()*90)*low);if(people==='crystal')glass(t+i*.2,f,.5,fx);else voice(t+i*.15,f,.16,.2,fx)}},
  stop(){stop=true}};
}
