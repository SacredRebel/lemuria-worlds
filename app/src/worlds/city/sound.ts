// What the city sounds like: the creek, the falls, leaves, birds and steps come from the soundscape of Living Earth (made in the browser,
// no recordings); the drum and the strings at the evening fire are played here. Nothing sounds before the first tap or key.
import {createSoundscape} from '../living-earth/sound';
import {readShared,writeShared} from '../../menu/shared.mjs';
import {CREEK,FIRE,toCreek,toPath,toPool,WISDOM,type P2} from './plan';
import {falls} from './far';
const BEAT=60/104,LOW=[1,0,0,1,0,1,0,0],HIGH=[0,0,1,0,1,0,1,1],TUNE=[0,2,4,2,5,4,2,1, 0,2,4,7,5,4,2,-1],SCALE=[220,246.9,277.2,329.6,370,440,493.9,554.4,659.3];
/** The little band: a hand drum and a plucked string, one bar after the other, never quite the same. */
function band(){let ctx:AudioContext|null=null,out:GainNode|null=null,pan:StereoPannerNode|null=null,next=0,step=0,dead=false;
 const start=()=>{if(ctx||dead||typeof AudioContext==='undefined')return;try{ctx=new AudioContext();out=ctx.createGain();out.gain.value=0;pan=ctx.createStereoPanner?.()??null;if(pan){out.connect(pan);pan.connect(ctx.destination)}else out.connect(ctx.destination)}catch{ctx=null}};
 const hit=(t:number,f:number,long:number,v:number)=>{const c=ctx!,o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(f*1.7,t);o.frequency.exponentialRampToValueAtTime(f,t+.05);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+long);o.connect(g);g.connect(out!);o.start(t);o.stop(t+long+.02)};
 const pluck=(t:number,f:number,v:number)=>{const c=ctx!;for(const[k,a,w]of[[1,1,'triangle'],[2,.35,'sine'],[3,.12,'sine']]as const){const o=c.createOscillator(),g=c.createGain();o.type=w;o.frequency.value=f*k;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*a,t+.008);g.gain.exponentialRampToValueAtTime(.0006,t+1.1/k);o.connect(g);g.connect(out!);o.start(t);o.stop(t+1.2)}};
 return{start,play(loud:number,side:number){if(loud>.002&&!ctx)return;if(!ctx||!out)return;const t=ctx.currentTime;out.gain.setTargetAtTime(loud,t,.25);pan?.pan.setTargetAtTime(Math.max(-.8,Math.min(.8,side)),t,.2);if(loud<=.002){next=0;if(ctx.state==='running'&&out.gain.value<.001)void ctx.suspend();return}if(ctx.state!=='running')void ctx.resume().catch(()=>{});
   if(next<t)next=t+.06;while(next<t+.35){const i=step%8,bar=Math.floor(step/8);if(LOW[i])hit(next,82,.34,.5);if(HIGH[i]&&(bar%4!==3||i<6))hit(next,210,.13,.2);if(bar%8>1&&(i%2===0||bar%3===1&&i===5)){const n=TUNE[(bar*4+(i>>1)+(bar%5))%TUNE.length];if(n>=0)pluck(next,SCALE[n],.16)}next+=BEAT/2*(i%2?.94:1.06);step++}},
  stop(){dead=true;void ctx?.close().catch(()=>{});ctx=null}}}
export type Ear={me:P2&{y:number;speed:number};eye:{x:number;y:number;z:number};to:{x:number;y:number;z:number};hour:number;dusk:number;feast:boolean;crouch:boolean;resting:boolean;calm:boolean};
export class CitySound{
 private land=createSoundscape(0);private music=band();private walked=0;private at=0;private wake=()=>{this.land.start();this.music.start()};
 constructor(){window.addEventListener('pointerdown',this.wake);window.addEventListener('keydown',this.wake)}
 static get volume(){return readShared().sound??35}
 static set volume(v:number){writeShared({sound:v})}
 /** Ten times a second is enough for an ear. */
 tick(dt:number,e:Ear){this.walked+=e.me.speed*dt;this.at-=dt;if(this.at>0)return;this.at=.1;const v=e.resting?0:CitySound.volume/100,{x,z}=e.me;
  this.land.setVolume(v);let near=Math.max(0,toCreek(x,z).d-CREEK.half),src={x,z};near=Math.min(near,Math.max(0,toPool(x,z)));for(const f of falls){const d=Math.max(0,Math.hypot(f.x-x,f.z-z)-14);if(d<near){near=d;src={x:f.x,z:f.z}}}
  const s=e.me.speed,path=toPath(x,z).d<.15;this.land.update({hour:e.hour,season:'spring',rain:0,wind:.22,cloud:.3,life:.8,height:8,indoors:false,gait:s<.15?'idle':e.crouch?'crouch':s<2.4?'walk':s<5?'jog':'sprint',speed:s,moved:this.walked,channel:99,shore:near*1.1,trees:.5,treeAt:null,waterAt:near<26?{x:src.x,y:1,z:src.z}:null,surface:path?'floor':'grass',area:Math.hypot(x-WISDOM.x,z-WISDOM.z)<14||Math.hypot(x,z)<13?'sacred':'open',ears:{...e.eye,fx:e.to.x,fy:e.to.y,fz:e.to.z}} as never);
  const dx=FIRE.x-e.eye.x,dz=FIRE.z-e.eye.z,d=Math.hypot(dx,dz),k=Math.max(0,1-d/46);this.music.play((e.feast?Math.max(.7,e.dusk):Math.max(0,e.dusk*1.6-.6))*k*k*v*1.1,d<1?0:(dx*-e.to.z+dz*e.to.x)/d*Math.min(1,d/6))}
 dispose(){window.removeEventListener('pointerdown',this.wake);window.removeEventListener('keydown',this.wake);this.land.dispose();this.music.stop()}
}
