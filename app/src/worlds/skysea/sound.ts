// All sound is made here with Web Audio: wind, hoof and foot falls, the hum of the Spire, whales and the tide bell.
import {clamp,mix,type Footing} from './plan';
export type SoundScape=ReturnType<typeof createSound>;
export function createSound(ctx:BaseAudioContext,volume:number){
 const master=ctx.createGain();master.gain.value=volume**1.6;const limit=ctx.createDynamicsCompressor();limit.threshold.value=-14;master.connect(limit);limit.connect(ctx.destination);
 const noiseBuf=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);{const d=noiseBuf.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=.97*b+.03*w;d[i]=b*3.2+w*.12}}
 // A simple long echo, as if the sky were water.
 const send=ctx.createGain(),d1=ctx.createDelay(2),d2=ctx.createDelay(2),fb=ctx.createGain(),lp=ctx.createBiquadFilter();d1.delayTime.value=.47;d2.delayTime.value=.71;fb.gain.value=.52;lp.type='lowpass';lp.frequency.value=1500;send.connect(d1);d1.connect(lp);lp.connect(d2);d2.connect(fb);fb.connect(d1);const wet=ctx.createGain();wet.gain.value=.55;d1.connect(wet);d2.connect(wet);wet.connect(master);
 const loop=(type:BiquadFilterType,f:number,q:number)=>{const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noiseBuf;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b);b.connect(g);g.connect(master);s.start(0,Math.random()*3);return{b,g}};
 const wind=loop('bandpass',360,.7),rush=loop('highpass',1500,.4),deep=loop('lowpass',150,.6);
 const hum=ctx.createGain();hum.gain.value=0;const humF=ctx.createBiquadFilter();humF.type='lowpass';humF.frequency.value=420;humF.connect(hum);hum.connect(master);hum.connect(send);
 for(const[f,a]of[[55,.5],[82.4,.34],[110.3,.26],[164.6,.13],[220.9,.07]]){const o=ctx.createOscillator(),g=ctx.createGain(),l=ctx.createOscillator(),lg=ctx.createGain();o.type=f<100?'triangle':'sine';o.frequency.value=f;g.gain.value=a;l.frequency.value=.05+f*.0007;lg.gain.value=a*.4;l.connect(lg);lg.connect(g.gain);o.connect(g);g.connect(humF);o.start();l.start()}
 const at=(p:AudioParam,v:number,t=.25)=>p.setTargetAtTime(v,ctx.currentTime,t);
 const burst=(when:number,type:BiquadFilterType,f:number,q:number,gain:number,len:number)=>{const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noiseBuf;b.type=type;b.frequency.value=f*(.9+Math.random()*.2);b.Q.value=q;g.gain.setValueAtTime(gain,when);g.gain.exponentialRampToValueAtTime(.0001,when+len);s.connect(b);b.connect(g);g.connect(master);s.start(when,Math.random()*3,len+.02)};
 const thump=(when:number,f:number,gain:number,len:number)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(f*1.6,when);o.frequency.exponentialRampToValueAtTime(f,when+len*.6);g.gain.setValueAtTime(gain,when);g.gain.exponentialRampToValueAtTime(.0001,when+len);o.connect(g);g.connect(master);o.start(when);o.stop(when+len+.02)};
 const tone=(when:number,f:number,gain:number,len:number,toSend=.7)=>{const o=ctx.createOscillator(),g=ctx.createGain(),s=ctx.createGain();o.frequency.value=f;g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(gain,when+.012);g.gain.exponentialRampToValueAtTime(.0001,when+len);s.gain.value=toSend;o.connect(g);g.connect(master);g.connect(s);s.connect(send);o.start(when);o.stop(when+len+.05)};
 return{ctx,
  volume(v:number){at(master.gain,v**1.6,.05)},
  /** One step. The sound follows what is underfoot. */
  step(ground:Footing,weight:number,hoofed:boolean){const t=ctx.currentTime,w=weight*(.85+Math.random()*.3);
   if(ground==='sand'){burst(t,'lowpass',hoofed?620:900,.6,.34*w,.13);if(hoofed)thump(t,62,.34*w,.13)}
   else if(ground==='grass'){burst(t,'bandpass',1700,.5,.2*w,.17);if(hoofed)thump(t,70,.24*w,.11)}
   else if(ground==='stone'){burst(t,'bandpass',hoofed?1500:2100,2.2,.3*w,.05);thump(t,hoofed?190:140,.26*w,.06)}
   else if(ground==='wood'){burst(t,'bandpass',700,2,.24*w,.07);thump(t,118,.36*w,.13)}
   else{burst(t,'bandpass',950,.8,.4*w,.3);burst(t+.05,'highpass',2600,.5,.12*w,.24)}},
  whale(gain=.2,low=1){let t=ctx.currentTime+.05;const n=2+Math.floor(Math.random()*2);for(let i=0;i<n;i++){const o=ctx.createOscillator(),v=ctx.createOscillator(),vg=ctx.createGain(),g=ctx.createGain(),f=(110+Math.random()*90)*low,len=1.7+Math.random()*1.8;o.type='triangle';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*(1.3+Math.random()*.9),t+len*.45);o.frequency.exponentialRampToValueAtTime(f*(.6+Math.random()*.3),t+len);v.frequency.value=4.5;vg.gain.value=f*.018;v.connect(vg);vg.connect(o.frequency);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+len*.3);g.gain.linearRampToValueAtTime(0,t+len);o.connect(g);g.connect(send);const dry=ctx.createGain();dry.gain.value=.35;g.connect(dry);dry.connect(master);o.start(t);v.start(t);o.stop(t+len+.1);v.stop(t+len+.1);t+=len*.8+Math.random()*.8}},
  bell(gain=.3,f=392){const t=ctx.currentTime;for(const[m,a,l]of[[1,1,4.5],[2.01,.5,3],[2.76,.36,2.2],[4.07,.2,1.4],[.5,.4,5]])tone(t,f*m,gain*a,l)},
  found(i:number){const t=ctx.currentTime,s=[0,2,4,7,9];for(let k=0;k<3;k++)tone(t+k*.16,440*2**((s[(i+k*2)%5]+(k===2?12:0))/12),.11,2.2,.9)},
  wings(){const t=ctx.currentTime;for(let i=0;i<9;i++)burst(t+i*.055+Math.random()*.03,'bandpass',1100,.9,.12,.07)},
  whistle(){const t=ctx.currentTime;for(const[a,f,g,l]of[[0,1150,1500,.16],[.2,1500,1150,.3]]){const o=ctx.createOscillator(),e=ctx.createGain();o.frequency.setValueAtTime(f,t+a);o.frequency.linearRampToValueAtTime(g,t+a+l);e.gain.setValueAtTime(0,t+a);e.gain.linearRampToValueAtTime(.09,t+a+.03);e.gain.linearRampToValueAtTime(0,t+a+l);o.connect(e);e.connect(master);e.connect(send);o.start(t+a);o.stop(t+a+l+.02)}},
  /** The ending: a slow chord that opens as the whales come down. */
  ending(){const t=ctx.currentTime;[[0,110],[0,164.8],[3,220],[5,277.2],[7.5,329.6],[10,440],[12.5,554.4],[14,659.3]].forEach(([d,f])=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(.075,t+d+3);g.gain.linearRampToValueAtTime(.05,t+16);g.gain.linearRampToValueAtTime(0,t+22);o.connect(g);g.connect(master);g.connect(send);o.start(t+d);o.stop(t+22.5)})},
  /** Beds that follow the player: open air, speed, distance to the Spire, and being inside the Shell or Spire. */
  air(time:number,speed:number,spire:number,inside:number,height:number){const gust=.5+.5*Math.sin(time*.31)*Math.sin(time*.17+1);at(wind.g.gain,(.1+.13*gust+height*.12)*(1-inside*.8));at(wind.b.frequency,300+260*gust+speed*18);at(rush.g.gain,clamp((speed-4)/10)*.05*(1-inside),.12);at(deep.g.gain,.1+inside*.32);at(hum.gain,mix(0,.2,clamp(1-(spire-10)/85)**2),.5)},
 };
}
