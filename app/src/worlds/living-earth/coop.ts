// Cooperative contract for Living Earth. Rules first, transport second: the same strict messages work over any
// transport, and the only transport connected today is this browser (two tabs). Online rooms stay behind the shared
// acceptance gate (multiplayer/online-gate.ts); nothing here can switch them on.
import {createLimiter} from '../../multiplayer/netcode';
import {BEDS,isSpecies,type SpeciesId} from './garden';

export const COOP='lemuria.living-earth.coop.v1';
export type Pose={x:number;y:number;z:number;yaw:number;speed:number};
export type SharedBed={rev:number;by:string;crop:SpeciesId|null;care:number};
export type Message=
 |{v:typeof COOP;kind:'pose';id:string;seq:number;pose:Pose}
 |{v:typeof COOP;kind:'wave';id:string;seq:number}
 |{v:typeof COOP;kind:'beds';id:string;seq:number;beds:SharedBed[]}
 |{v:typeof COOP;kind:'leave';id:string;seq:number};
export const validId=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9-]{8,64}$/.test(v);
const near=(v:unknown,m:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=m;
const keys=(o:object,n:string)=>Object.keys(o).sort().join()===n;
export const CARE=9;
function bed(v:unknown):SharedBed|null{const b=v as SharedBed;return b&&typeof b==='object'&&keys(b,'by,care,crop,rev')&&Number.isInteger(b.rev)&&b.rev>=0&&b.rev<1e6&&(b.by===''||validId(b.by))&&(b.crop===null||isSpecies(b.crop))&&Number.isInteger(b.care)&&b.care>=0&&b.care<=CARE?{rev:b.rev,by:b.by,crop:b.crop,care:b.care}:null}
/** Accepts only exact, bounded messages. Anything else is dropped, never repaired. */
export function parse(raw:unknown):Message|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;const m=raw as Record<string,unknown>;
 if(m.v!==COOP||!validId(m.id)||typeof m.seq!=='number'||!Number.isSafeInteger(m.seq)||m.seq<1)return null;
 const base={v:COOP,id:m.id,seq:m.seq} as const;
 if(m.kind==='pose'){const p=m.pose as Pose;if(!keys(m,'id,kind,pose,seq,v')||!p||typeof p!=='object'||!keys(p,'speed,x,y,yaw,z')||!near(p.x,8000)||!near(p.z,8000)||!near(p.y,1500)||!near(p.yaw,1e4)||!near(p.speed,20)||p.speed<0)return null;return{...base,kind:'pose',pose:{x:p.x,y:p.y,z:p.z,yaw:p.yaw,speed:p.speed}}}
 if(m.kind==='beds'){if(!keys(m,'beds,id,kind,seq,v')||!Array.isArray(m.beds)||m.beds.length!==BEDS)return null;const beds=m.beds.map(bed);return beds.every(Boolean)?{...base,kind:'beds',beds:beds as SharedBed[]}:null}
 if((m.kind==='wave'||m.kind==='leave')&&keys(m,'id,kind,seq,v'))return{...base,kind:m.kind};
 return null;
}
export const freshBeds=():SharedBed[]=>Array.from({length:BEDS},()=>({rev:0,by:'',crop:null,care:0}));
/** Tend a shared bed: the first act plants it, later acts care for it. Everyone converges on the same beds. */
export function tend(beds:readonly SharedBed[],i:number,by:string,seed:SpeciesId):SharedBed[]{return beds.map((b,k)=>k!==i?b:b.crop?{rev:b.rev+1,by,crop:b.crop,care:Math.min(CARE,b.care+1)}:{rev:b.rev+1,by,crop:seed,care:0})}
/** Order-independent and repeat-safe: the higher revision wins, ties go to the larger care, then id. */
export function merge(a:readonly SharedBed[],b:readonly SharedBed[]):SharedBed[]{return a.map((p,i)=>{const q=b[i];if(q.rev!==p.rev)return q.rev>p.rev?q:p;if(q.care!==p.care)return q.care>p.care?q:p;return q.by+(q.crop??'')>p.by+(p.crop??'')?q:p})}

export type Transport={post:(m:Message)=>void;listen:(fn:(raw:unknown)=>void)=>()=>void;close:()=>void};
export type Peer={id:string;pose:Pose;seen:number;waved:number};
export const MAX_PEERS=7,GONE=6000;
/** One player's side of a shared session: sequence guard, flood limit, peer cap and time-out. */
export class Session{
 beds=freshBeds();peers=new Map<string,Peer>();private seq=0;private last=new Map<string,number>();private allow=createLimiter(40,25);private stop:()=>void;
 constructor(readonly id:string,private wire:Transport,private changed:()=>void,private clock:()=>number=Date.now){this.stop=wire.listen(raw=>this.receive(raw))}
 private post(m:{kind:'pose';pose:Pose}|{kind:'wave'}|{kind:'beds';beds:SharedBed[]}|{kind:'leave'}){this.wire.post({v:COOP,id:this.id,seq:++this.seq,...m} as Message)}
 receive(raw:unknown){
  const m=parse(raw),now=this.clock();if(!m||m.id===this.id||!this.allow(m.id,now)||m.seq<=(this.last.get(m.id)??0))return;
  if(m.kind==='leave'){this.last.set(m.id,m.seq);if(this.peers.delete(m.id))this.changed();return}
  const known=this.peers.get(m.id);if(!known&&this.peers.size>=MAX_PEERS)return;this.last.set(m.id,m.seq);if(this.last.size>256)this.last.delete(this.last.keys().next().value!);
  if(m.kind==='pose'){this.peers.set(m.id,{id:m.id,pose:m.pose,seen:now,waved:known?.waved??0});if(!known){this.post({kind:'beds',beds:this.beds});this.changed()}}
  else if(m.kind==='wave'){if(known){this.peers.set(m.id,{...known,waved:now,seen:now});this.changed()}}
  else{this.beds=merge(this.beds,m.beds);this.changed()}
 }
 move(pose:Pose){this.post({kind:'pose',pose})}
 wave(){this.post({kind:'wave'})}
 tend(i:number,seed:SpeciesId){this.beds=tend(this.beds,i,this.id,seed);this.post({kind:'beds',beds:this.beds});this.changed()}
 prune(){const now=this.clock();let gone=false;for(const p of this.peers.values())if(now-p.seen>GONE){this.peers.delete(p.id);gone=true}if(gone)this.changed()}
 close(){this.post({kind:'leave'});this.stop();this.wire.close();this.peers.clear()}
}
/** Two tabs of the same browser. Nothing leaves the device. */
export function browserTransport(room='same-browser'):Transport{
 const c=new BroadcastChannel('lemuria-living-earth:'+room);
 return{post:m=>c.postMessage(m),listen:fn=>{const on=(e:MessageEvent)=>fn(e.data);c.addEventListener('message',on);return()=>c.removeEventListener('message',on)},close:()=>c.close()};
}
