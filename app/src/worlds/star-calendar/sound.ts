// Every sound is made here from noise and simple tones. It is not, and does not claim to be, Maya music.
export type Place={water:number;under:number;fire:number;night:number};
export class Sound{
 private c:AudioContext|OfflineAudioContext|null=null;private out!:GainNode;private wet!:GainNode;private beds:Record<string,GainNode>={};private next=0;private air=0;on=true;private noise!:AudioBuffer;
 constructor(ctx?:OfflineAudioContext){if(ctx)this.begin(ctx)}
 start(){if(this.c){void(this.c as AudioContext).resume?.();return}const A=window.AudioContext;if(!A)return;try{this.begin(new A())}catch{/* no sound here */}}
 private begin(c:AudioContext|OfflineAudioContext){
  this.c=c;this.out=c.createGain();this.out.gain.value=this.on?.7:0;const lim=c.createDynamicsCompressor();this.out.connect(lim).connect(c.destination);
  const n=c.sampleRate*4,b=this.noise=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);let s=9;for(let i=0;i<n;i++){s=(s*16807)%2147483647;d[i]=s/1073741824-1}for(let i=0;i<4000;i++){const k=i/4000;d[i]=d[i]*k+d[n-4000+i]*(1-k)}
  const ir=c.createBuffer(2,c.sampleRate*3.2,c.sampleRate);for(let ch=0;ch<2;ch++){const q=ir.getChannelData(ch);for(let i=0;i<q.length;i++){s=(s*16807)%2147483647;q[i]=(s/1073741824-1)*Math.pow(1-i/q.length,3.2)}}const rv=c.createConvolver();rv.buffer=ir;this.wet=c.createGain();this.wet.gain.value=.12;this.wet.connect(rv).connect(this.out);
  const bed=(id:string,type:BiquadFilterType,f:number,q:number,wob:number)=>{const x=c.createBufferSource();x.buffer=b;x.loop=true;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=c.createGain();g.gain.value=0;x.connect(fl).connect(g).connect(this.out);if(wob){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=wob;lg.gain.value=f*.35;l.connect(lg).connect(fl.frequency);l.start()}x.start(0,Math.random()*3);this.beds[id]=g};
  bed('leaves','bandpass',900,.6,.09);bed('water','lowpass',1300,.4,.13);bed('deep','lowpass',140,.9,.05);bed('fire','bandpass',420,.9,3.1);bed('bugs','bandpass',5200,14,7);
 }
 set(on:boolean){this.on=on;if(this.c)this.out.gain.setTargetAtTime(on?.7:0,this.c.currentTime,.1)}
 mood(p:Place,dt:number){const c=this.c;if(!c)return;const t=c.currentTime,g=(k:string,v:number)=>this.beds[k].gain.setTargetAtTime(v,t,.5);g('leaves',.045*(1-p.under));g('water',.32*p.water);g('deep',.03+.16*p.under);g('fire',.05*p.fire);g('bugs',(.006+.02*p.night)*(1-p.under));this.wet.gain.setTargetAtTime(.10+.5*p.under,t,.4);
  if((this.next-=dt)<0){this.next=2.2+Math.random()*6;if(p.under>.5)this.drip();else if(p.night<.5)this.bird()}if((this.air-=dt)<0){this.air=11+Math.random()*10;this.pad(p.under>.5?0:1)}}
 private tone(f:number,to:number,dur:number,v:number,type:OscillatorType='sine',when=0,wet=.5){const c=this.c;if(!c)return;const t=c.currentTime+when,o=c.createOscillator(),g=c.createGain(),w=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+Math.min(.02,dur*.2));g.gain.exponentialRampToValueAtTime(.0001,t+dur);w.gain.value=wet*3;o.connect(g);g.connect(this.out);g.connect(w).connect(this.wet);o.start(t);o.stop(t+dur+.05)}
 private hiss(f:number,to:number,dur:number,v:number,q=1,when=0){const c=this.c;if(!c)return;const t=c.currentTime+when,x=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();x.buffer=this.noise;x.loop=true;fl.type='bandpass';fl.Q.value=q;fl.frequency.setValueAtTime(f,t);fl.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+Math.min(.05,dur*.2));g.gain.exponentialRampToValueAtTime(.0001,t+dur);x.connect(fl).connect(g);g.connect(this.out);g.connect(this.wet);x.start(t,Math.random()*2);x.stop(t+dur+.05)}
 bird(){const f=1500+Math.random()*1900,n=2+Math.floor(Math.random()*4);for(let i=0;i<n;i++)this.tone(f*(1+.12*(i%2)),f*(i%2?.8:1.25),.09+Math.random()*.08,.018,'sine',i*.15,.8)}
 drip(){this.tone(900+Math.random()*700,1900,.07,.05,'sine',0,1.6)}
 pad(k:number){const r=k?[196,293.7,392,440]:[98,146.8,220];r.forEach((f,i)=>{const c=this.c!;const t=c.currentTime+i*.7,o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.value=f*(1+Math.random()*.003);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.016,t+3);g.gain.linearRampToValueAtTime(0,t+9);o.connect(g);g.connect(this.out);g.connect(this.wet);o.start(t);o.stop(t+9.1)})}
 foot(kind:'stone'|'earth'|'water'){if(kind==='water')this.hiss(900,400,.22,.05,.7);else if(kind==='stone')this.hiss(1900,700,.06,.05,1.4);else this.hiss(600,260,.09,.05,.8)}
 click(){this.tone(320,240,.12,.09,'triangle');this.hiss(1400,500,.09,.12,1)}
 stone(){this.hiss(130,70,2.6,.9,1.2);this.hiss(420,190,2.2,.22,.8,.1);this.tone(58,40,2.4,.22,'triangle')}
 chime(i:number){const f=[392,440,523.3,587.3,698.5][i%5];[1,2.76,5.4].forEach((m,k)=>this.tone(f*m,f*m*.998,[3.2,1.6,.7][k],[.16,.05,.02][k],'sine',0,.9))}
 wrong(){this.tone(196,150,.5,.12,'triangle')}
 step(){[523.3,659.3,784].forEach((f,i)=>this.tone(f,f,.9,.07,'sine',i*.12,.8))}
 done(){[392,523.3,587.3,784,1046.5].forEach((f,i)=>this.tone(f,f,2.2,.085,'triangle',i*.17,1))}
 find(){[880,1174.7].forEach((f,i)=>this.tone(f,f,.8,.06,'sine',i*.1,1))}
 page(){this.hiss(2400,900,.28,.09,.7)}
 finale(){[98,146.8,196,293.7,392,587.3,784].forEach((f,i)=>{for(let k=0;k<3;k++)this.tone(f,f*1.002,7,.07,'triangle',i*1.4+k*8,1)});this.hiss(90,900,18,.12,.6)}
}
