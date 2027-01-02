// Live voice between travellers: one direct WebRTC connection per person, set up through the server, mixed here.
// The microphone opens only from a button the player pressed. Muting takes the track off every connection, so nothing
// is sent at all. Nothing is recorded or transcribed.
import type {Ice,Signal,SignalType} from './protocol';
import {micReason,type Mix} from './voice-rules';
export type TalkMode='open'|'push'|'auto';
export type MicOptions={device?:string;echo:boolean;noise:boolean;gain:boolean};
export type LinkState='connecting'|'connected'|'failed';
export type VoiceStats={id:string;state:LinkState;roundTrip:number|null;lost:number;relay:boolean;received:number;sent:number;delay:number|null};
type Link={id:string;gen:string;pc:RTCPeerConnection;caller:boolean;sender:RTCRtpSender|null;out:RTCIceCandidateInit[];flush:number|null;waiting:RTCIceCandidateInit[];remote:boolean;state:LinkState;born:number;lostAt:number;tries:number;chan:RTCDataChannel|null;
 el?:HTMLAudioElement;src?:MediaStreamAudioSourceNode;tone?:BiquadFilterNode;gain?:GainNode;pan?:StereoPannerNode;meter?:AnalyserNode};
const LONG=12000,GIVE_UP=4;
const loud=(a:AnalyserNode,buf:Float32Array)=>{a.getFloatTimeDomainData(buf as Parameters<AnalyserNode['getFloatTimeDomainData']>[0]);let s=0;for(const v of buf)s+=v*v;return Math.sqrt(s/buf.length)};
export class Voice{
 links=new Map<string,Link>();muted=false;talk:TalkMode='open';held=false;level=0;only:string|null=null;speaking=new Set<string>();problem='';outputId='';
 private ctx:AudioContext|null=null;private raw:MediaStream|null=null;private track:MediaStreamTrack|null=null;private ear:MediaStreamTrack|null=null;private meter:AnalyserNode|null=null;private master:GainNode|null=null;private loop:{src:MediaStreamAudioSourceNode;gain:GainNode}|null=null;
 private buf=new Float32Array(512);private lastLoud=new Map<string,number>();private heard=0;private timer:number|null=null;private me='';private want=new Set<string>();private sick=new Map<string,{tries:number;at:number}>();private mixes=new Map<string,Mix>();private request=0;
 constructor(private o:{send:(to:string,type:SignalType,data:Record<string,unknown>)=>Promise<unknown>;changed:()=>void;pose:(from:string,raw:unknown)=>void;ice:()=>Ice;lost:(why:string)=>void}){}
 get hasMic(){return Boolean(this.track&&this.track.readyState==='live')}
 /** The sound of one traveller, for moving their lips; null when they are not heard. */
 meterOf(id:string):AnalyserNode|null{return this.speaking.has(id)?this.links.get(id)?.meter??null:null}
 get settingUp(){return[...this.links.values()].some(l=>l.state==='connecting')}
 private audio(){if(!this.ctx){this.ctx=new AudioContext({latencyHint:'interactive'});this.master=this.ctx.createGain();this.master.connect(this.ctx.destination);if(this.outputId)void this.output(this.outputId)}void this.ctx.resume().catch(()=>{});return this.ctx}
 /** Call from a button press. Without `listen`, asks for the microphone. */
 async start(m:MicOptions|null):Promise<void>{
  this.problem='';this.audio();this.run();if(!m){this.dropMic();this.o.changed();return}
  const mine=++this.request;if(!navigator.mediaDevices?.getUserMedia)throw Error(micReason(null));let s:MediaStream;
  try{s=await navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:m.echo,noiseSuppression:m.noise,autoGainControl:m.gain,...(m.device?{deviceId:{exact:m.device}}:{})}})}catch(e){throw Error(micReason(e))}
  if(mine!==this.request){s.getTracks().forEach(t=>t.stop());return}
  this.dropMic();this.request=mine;this.raw=s;this.track=s.getAudioTracks()[0];this.ear=this.track.clone();
  this.track.addEventListener('ended',()=>{if(this.raw!==s)return;this.dropMic();this.problem='The microphone stopped. Others cannot hear you.';this.o.lost(this.problem);this.o.changed()});
  const c=this.audio();this.meter=c.createAnalyser();this.meter.fftSize=512;c.createMediaStreamSource(new MediaStream([this.ear])).connect(this.meter);this.apply();this.o.changed();
 }
 private dropMic(){this.request++;this.listenBack(false);this.track?.stop();this.ear?.stop();this.raw?.getTracks().forEach(t=>t.stop());this.raw=null;this.track=null;this.ear=null;this.meter?.disconnect();this.meter=null;this.level=0;for(const l of this.links.values())void l.sender?.replaceTrack(null).catch(()=>{})}
 /** Closes every connection and releases the microphone. */
 stop(){for(const id of[...this.links.keys()])this.drop(id);this.want.clear();this.sick.clear();this.dropMic();this.speaking.clear();this.held=false;this.only=null;if(this.timer!==null){window.clearInterval(this.timer);this.timer=null}void this.ctx?.close().catch(()=>{});this.ctx=null;this.master=null;this.o.changed()}
 setMuted(m:boolean){this.muted=m;this.apply();this.o.changed()}setTalk(t:TalkMode){this.talk=t;this.held=false;this.apply();this.o.changed()}push(down:boolean){if(this.held===down)return;this.held=down;this.apply();this.o.changed()}
 /** Is anything being sent right now? */
 get sending(){return this.hasMic&&!this.muted&&(this.talk==='open'||(this.talk==='push'?this.held:performance.now()-this.heard<450))}
 private apply(){if(this.ear)this.ear.enabled=!this.muted||Boolean(this.loop);if(!this.track)return;this.track.enabled=this.sending;for(const l of this.links.values()){const out=this.muted||(this.only!==null&&this.only!==l.id)?null:this.track;if(l.sender&&l.sender.track!==out)void l.sender.replaceTrack(out).catch(()=>{})}}
 /** Hear your own microphone, half a second late, to test it. Never sent anywhere. */
 listenBack(on:boolean){if(!on){this.loop?.gain.disconnect();this.loop?.src.disconnect();this.loop=null;this.apply();return}if(!this.ear||this.loop)return;const c=this.audio(),src=c.createMediaStreamSource(new MediaStream([this.ear])),d=c.createDelay(1),gain=c.createGain();d.delayTime.value=.5;src.connect(d).connect(gain).connect(this.master!);this.loop={src,gain};this.apply()}
 async output(id:string){this.outputId=id;const c=this.ctx as (AudioContext&{setSinkId?:(i:string)=>Promise<void>})|null;try{await c?.setSinkId?.(id)}catch{this.problem='That speaker is not available.';this.o.changed()}}
 static canChooseOutput=()=>typeof AudioContext!=='undefined'&&'setSinkId'in AudioContext.prototype;
 // ---- Who to be connected to ----
 partners(me:string,ids:readonly string[]){
  this.me=me;const next=new Set(ids);for(const id of[...this.links.keys()])if(!next.has(id))this.drop(id);for(const id of[...this.sick.keys()])if(!next.has(id))this.sick.delete(id);
  this.want=next;if(this.ctx)for(const id of next)if(!this.links.has(id)&&!this.sick.has(id))if(me<id)void this.dial(id);else if(!this.links.has(id))this.sick.set(id,{tries:0,at:performance.now()+3500});
 }
 private make(id:string,gen:string,caller:boolean):Link{
  this.drop(id);const i=this.o.ice(),pc=new RTCPeerConnection({bundlePolicy:'max-bundle',iceServers:[...(i.stun.length?[{urls:i.stun}]:[]),...(i.turn.length&&i.username&&i.credential?[{urls:i.turn,username:i.username,credential:i.credential}]:[])],...(this.relayOnly()?{iceTransportPolicy:'relay' as const}:{})});
  const l:Link={id,gen,pc,caller,sender:null,out:[],flush:null,waiting:[],remote:false,state:'connecting',born:performance.now(),lostAt:0,tries:this.sick.get(id)?.tries??0,chan:null};this.links.set(id,l);const live=()=>this.links.get(id)===l;
  pc.onicecandidate=e=>{if(!live()||!e.candidate)return;l.out.push(e.candidate.toJSON());if(l.flush===null)l.flush=window.setTimeout(()=>{l.flush=null;if(live())this.tell(id,'ice',{gen,c:l.out.splice(0,40)})},120)};
  pc.ontrack=e=>{if(live())this.play(l,e.track)};pc.ondatachannel=e=>{if(live()&&e.channel.label==='pose')this.wire(l,e.channel)};
  pc.onconnectionstatechange=()=>{if(!live())return;const s=pc.connectionState;if(s==='connected'){l.state='connected';l.lostAt=0;this.sick.delete(id);this.problem='';this.o.changed()}else if(s==='disconnected')l.lostAt=performance.now();else if(s==='failed')this.redo(id)};
  return l;
 }
 /** Loopback checks can force the relay path. Never set by the game. */
 private relayOnly(){return typeof location!=='undefined'&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&(window as unknown as {__liveRelayOnly?:boolean}).__liveRelayOnly===true}
 private wire(l:Link,c:RTCDataChannel){l.chan=c;c.onmessage=e=>{if(this.links.get(l.id)!==l||typeof e.data!=='string'||e.data.length>400)return;try{this.o.pose(l.id,JSON.parse(e.data))}catch{/* not a pose */}}}
 /** People who do not take a voice line from this player: no fault of any network. */private closed=new Set<string>();
 private tell(id:string,t:SignalType,d:Record<string,unknown>){void this.o.send(id,t,d).then(()=>this.closed.delete(id),e=>{if(/not open between/.test(e instanceof Error?e.message:''))this.closed.add(id);const l=this.links.get(id);if(l&&t!=='ice'&&l.state==='connecting')window.setTimeout(()=>{if(this.links.get(id)===l&&l.state==='connecting')this.redo(id)},700)})}
 private async dial(id:string){const l=this.make(id,crypto.randomUUID().slice(0,8),true);try{l.sender=l.pc.addTransceiver('audio',{direction:'sendrecv'}).sender;this.apply();this.wire(l,l.pc.createDataChannel('pose',{ordered:false,maxRetransmits:0}));const d=await l.pc.createOffer();if(this.links.get(id)!==l)return;await l.pc.setLocalDescription(d);if(this.links.get(id)===l)this.tell(id,'offer',{gen:l.gen,sdp:d.sdp})}catch{this.redo(id)}}
 async receive(s:Signal){
  const gen=s.data.gen;if(!this.ctx||!this.want.has(s.from)||typeof gen!=='string'||!/^[0-9a-f]{8}$/.test(gen))return;const id=s.from,caller=this.me<id;let l=this.links.get(id);
  try{
   if(s.type==='again'){if(caller&&(!l||performance.now()-l.born>1500))await this.dial(id);return}
   if(s.type==='offer'){
    if(caller||typeof s.data.sdp!=='string'||(l&&l.gen===gen))return;l=this.make(id,gen,false);await l.pc.setRemoteDescription({type:'offer',sdp:s.data.sdp});if(this.links.get(id)!==l)return;l.remote=true;
    const t=l.pc.getTransceivers().find(q=>q.receiver.track.kind==='audio');if(t){t.direction='sendrecv';l.sender=t.sender;this.apply()}
    const a=await l.pc.createAnswer();if(this.links.get(id)!==l)return;await l.pc.setLocalDescription(a);this.tell(id,'answer',{gen,sdp:a.sdp});await this.candidates(l);return}
   if(!l||l.gen!==gen)return;
   if(s.type==='answer'){if(!caller||l.remote||typeof s.data.sdp!=='string')return;await l.pc.setRemoteDescription({type:'answer',sdp:s.data.sdp});if(this.links.get(id)!==l)return;l.remote=true;await this.candidates(l);return}
   if(Array.isArray(s.data.c))for(const c of s.data.c.slice(0,40)as RTCIceCandidateInit[])if(c&&typeof c.candidate==='string'&&c.candidate.length<1024)l.waiting.push({candidate:c.candidate,sdpMid:typeof c.sdpMid==='string'?c.sdpMid:null,sdpMLineIndex:Number.isInteger(c.sdpMLineIndex)?c.sdpMLineIndex:null});
   if(l.remote)await this.candidates(l);
  }catch{if(l&&this.links.get(id)===l)this.redo(id)}
 }
 private async candidates(l:Link){for(const c of l.waiting.splice(0))await l.pc.addIceCandidate(c).catch(()=>{/* one bad route is not a failed call */})}
 private redo(id:string){const tries=(this.links.get(id)?.tries??0)+1;this.drop(id);if(!this.want.has(id))return;this.sick.set(id,{tries,at:performance.now()+(tries>=GIVE_UP?20000:500*tries)});if(tries>=GIVE_UP&&!this.closed.has(id)){this.problem='Voice could not connect. One of these networks may need a voice relay, which is not set up yet. Text chat still works.';if(tries===GIVE_UP)this.o.lost('Voice cannot connect on this network. Your text messages still arrive.')}this.o.changed()}
 private drop(id:string){const l=this.links.get(id);if(!l)return;this.links.delete(id);if(l.flush!==null)window.clearTimeout(l.flush);l.pc.onicecandidate=l.pc.ontrack=l.pc.ondatachannel=l.pc.onconnectionstatechange=null;l.chan?.close();l.pc.close();if(l.el){l.el.srcObject=null}for(const n of[l.src,l.tone,l.gain,l.pan,l.meter])n?.disconnect();this.speaking.delete(id);this.o.changed()}
 private play(l:Link,track:MediaStreamTrack){
  const c=this.audio(),s=new MediaStream([track]);// Chrome only feeds a remote stream into the mixer while a media element also holds it; that element stays silent.
  l.el=new Audio();l.el.muted=true;l.el.srcObject=s;void l.el.play().catch(()=>{});l.src=c.createMediaStreamSource(s);l.tone=c.createBiquadFilter();l.tone.type='lowpass';l.tone.frequency.value=18000;l.gain=c.createGain();l.gain.gain.value=0;l.pan=c.createStereoPanner();l.meter=c.createAnalyser();l.meter.fftSize=512;
  l.src.connect(l.meter);l.src.connect(l.tone).connect(l.gain).connect(l.pan).connect(this.master!);const m=this.mixes.get(l.id);if(m)this.mix(l.id,m);
 }
 mix(id:string,m:Mix){this.mixes.set(id,m);const l=this.links.get(id),c=this.ctx;if(!c||!l?.gain)return;const t=c.currentTime;l.gain.gain.setTargetAtTime(m.gain,t,.09);l.pan!.pan.setTargetAtTime(m.pan,t,.09);l.tone!.frequency.setTargetAtTime(m.dull?750:18000,t,.09)}
 loudnessOf(id:string){return this.links.get(id)?.gain?.gain.value??0}
 pose(p:unknown){const s=JSON.stringify(p);for(const l of this.links.values())if(l.chan?.readyState==='open'&&l.chan.bufferedAmount<2000)try{l.chan.send(s)}catch{/* closing */}}
 private run(){if(this.timer!==null)return;this.timer=window.setInterval(()=>this.tick(),100)}
 private tick(){
  const now=performance.now();let changed=false;
  if(this.meter){this.level=loud(this.meter,this.buf);if(this.level>.012)this.heard=now;if(this.talk==='auto'&&this.track&&this.track.enabled!==this.sending)this.apply()}
  const said=(id:string,now_:boolean)=>{if(now_)this.lastLoud.set(id,now);const on=now-(this.lastLoud.get(id)??-1e9)<350;if(on!==this.speaking.has(id)){if(on)this.speaking.add(id);else this.speaking.delete(id);changed=true}};
  said('me',this.sending&&this.level>.012);
  for(const l of[...this.links.values()]){if(l.meter)said(l.id,loud(l.meter,this.buf)>.008);if((l.state==='connecting'&&now-l.born>LONG)||(l.lostAt&&now-l.lostAt>3000))this.redo(l.id)}
  for(const[id,s]of this.sick)if(now>=s.at&&!this.links.has(id)&&this.want.has(id)){if(this.me<id){void this.dial(id);const l=this.links.get(id);if(l)l.tries=s.tries;s.at=now+LONG+2000}else{this.tell(id,'again',{gen:'00000000'});s.at=now+5000}}
  if(changed)this.o.changed();
 }
 async stats():Promise<VoiceStats[]>{
  return Promise.all([...this.links.values()].map(async l=>{const r:VoiceStats={id:l.id,state:l.state,roundTrip:null,lost:0,relay:false,received:0,sent:0,delay:null};try{const s=await l.pc.getStats(),all=new Map<string,Record<string,unknown>>();s.forEach((v:Record<string,unknown>)=>all.set(v.id as string,v));
   for(const v of all.values()){if(v.type==='candidate-pair'&&v.nominated&&v.state==='succeeded'){r.roundTrip=typeof v.currentRoundTripTime==='number'?v.currentRoundTripTime*1000:null;r.relay=[v.localCandidateId,v.remoteCandidateId].some(q=>all.get(q as string)?.candidateType==='relay')}
    if(v.type==='inbound-rtp'&&v.kind==='audio'){r.received=v.bytesReceived as number;r.lost=(v.packetsLost as number)/Math.max(1,(v.packetsReceived as number)+(v.packetsLost as number));if(v.jitterBufferEmittedCount)r.delay=(v.jitterBufferDelay as number)/(v.jitterBufferEmittedCount as number)*1000}
    if(v.type==='outbound-rtp'&&v.kind==='audio')r.sent=v.bytesSent as number}}catch{/* closing */}return r}));
 }
}
